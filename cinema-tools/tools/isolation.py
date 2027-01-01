"""Private, one-shot Windows room sessions. The OS, not the lease timestamp, owns locks."""
import asyncio, contextlib, json, msvcrt, os, secrets, socket, subprocess, time, uuid
from pathlib import Path
from urllib.request import build_opener, ProxyHandler, Request
from urllib.parse import urlsplit
import psutil
from playwright.async_api import async_playwright

DEV = Path(__file__).resolve().parents[1]
SOURCE = DEV.parent
WORKSPACE = Path(os.environ.get('CINEMA_TOOLS_HOME', SOURCE.parent / (SOURCE.name + '-lab'))).absolute()
STAGE = WORKSPACE / 'stage'
RUNTIME = WORKSPACE / 'runtime'
EVIDENCE = WORKSPACE / 'evidence'
DEFAULT_TARGET = 'next'
LAB = STAGE / DEFAULT_TARGET
PORTS = (18891, 18892)
TARGETS = {DEFAULT_TARGET: LAB, 'next-sdk': STAGE / 'next-sdk'}

def validate_workspace():
    if WORKSPACE.is_relative_to(SOURCE) or SOURCE.is_relative_to(WORKSPACE):
        raise ValueError('CINEMA_TOOLS_HOME must be separate from the Cinema checkout')
    for root in (WORKSPACE, STAGE, RUNTIME, EVIDENCE):
        if root.resolve() != root or (root.exists() and not root.is_dir()):
            raise ValueError(f'Redirected or invalid Cinema tools directory: {root}')

def write_json(file, data):
    tmp = file.with_suffix('.tmp')
    tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False, allow_nan=False), encoding='utf8')
    os.replace(tmp,file)

def identity(pid):
    return dict(pid=pid,created=psutil.Process(pid).create_time())

class Busy(RuntimeError):
    pass

class Lease:
    def __init__(self, name, session, build):
        self.name = name
        self.details = dict(session=session,build=build,owner=identity(os.getpid()))
    def __enter__(self):
        validate_workspace()
        RUNTIME.mkdir(parents=True, exist_ok=True)
        self.fp = (RUNTIME / (self.name+'.lock')).open('a+b')
        self.fp.seek(0)
        try:
            msvcrt.locking(self.fp.fileno(),msvcrt.LK_NBLCK,1)
        except OSError as exc:
            self.fp.close()
            raise Busy('LEASE_BUSY '+self.name) from exc
        try:
            self.beat()
        except BaseException:
            self.fp.close()
            raise
        return self
    def beat(self, **values):
        self.details.update(heartbeat=time.time(),expires=time.time()+30,**values)
        write_json(RUNTIME/(self.name+'.json'),self.details)
    def __exit__(self,*_):
        try:
            self.beat(closed=True)
        finally:
            self.fp.close()

def check_movie():
    # Read process and socket metadata only. Do not talk to any OBS service.
    import ipaddress
    obs={p.pid for p in psutil.process_iter(['name']) if (p.info['name'] or '').lower() in ('obs64.exe','obs32.exe')}
    for c in psutil.net_connections('tcp'):
        if c.pid in obs and c.status=='ESTABLISHED' and not ipaddress.ip_address(c.raddr.ip).is_loopback:
            raise Busy('MOVIE_CHECK: OBS has an external connection. Pause for a live check.')

def available(port):
    with socket.socket() as sock:
        try:
            sock.bind(('127.0.0.1',port))
            return True
        except OSError:
            return False

class Room:
    def __init__(self,build=None,target=DEFAULT_TARGET):
        if target not in TARGETS:raise ValueError('Unknown QA checkout')
        self.target=target
        self.id = 's'+uuid.uuid4().hex[:12]
        self.dir = RUNTIME/self.id
        self.key = secrets.token_hex(24)
        self.build=build
        self.blocked=set()
        self.headers={'X-Rehearsal':self.key}
    def read(self, path):
        with build_opener(ProxyHandler({})).open(Request(self.base+path,headers=self.headers),timeout=2) as res:
            return res.read()
    async def _heartbeat(self):
        while True:
            await asyncio.sleep(5)
            self.lease.beat()
            if getattr(self,'gpu',None):
                self.gpu.beat()
            if (self.dir/'cancel').exists():
                if self.owner and not self.owner.done():
                    self.owner.cancel('Owned rehearsal cancelled')
                return
            if self.child.poll() is not None:
                self.lease.beat(error='SERVER_EXITED')
                return
    def _stop_child(self):
        if self.child.poll() is None:
            self.child.stdin.close()
            try:
                self.child.wait(timeout=3)
            except subprocess.TimeoutExpired:
                self.child.terminate()  # Popen keeps a process handle, never look up a port's owner
                self.child.wait(timeout=5)
        self.child.stdin.close()
    async def __aenter__(self):
        validate_workspace()
        (self.dir/'cache').mkdir(parents=True)
        for port in PORTS:
            resources=contextlib.ExitStack()
            try:
                self.lease=resources.enter_context(Lease(str(port),self.id,self.build))
            except Busy:
                continue
            try:
                if not available(port):
                    resources.close()
                    continue
                self.port=port
                self.base=f'http://127.0.0.1:{port}'
                env={k:v for k,v in os.environ.items() if k.upper() in ('SYSTEMROOT','WINDIR','PATH','TEMP','TMP','PATHEXT')}
                from sandbox_target import identify
                self.build = identify(self.target, self.build)['build']
                env.update(STANDBY_PORT=str(port),REHEARSAL_TARGET=self.target,REHEARSAL_KEY=self.key,DGG_RELAY='disabled',
                           CINEMA_TOOLS_HOME=str(WORKSPACE),
                           CINEMA_SPECIAL_EVENTS='1',
                           POLL_DRAFT_FILE=str(self.dir/'cache/poll.json'),DINKDONK_CACHE=str(self.dir/'cache/dd.json'))
                log=resources.enter_context((self.dir/'node.log').open('ab'))
                self.child=subprocess.Popen(['node','--permission','--allow-fs-read='+str(DEV/'tools'),
                    '--allow-fs-read='+str(TARGETS[self.target]),'--allow-fs-read='+str(self.dir),
                    '--allow-fs-write='+str(self.dir),str(DEV/'tools/isolated.cjs')],
                    cwd=self.dir,env=env,stdin=subprocess.PIPE,stdout=log,stderr=log,
                    creationflags=subprocess.CREATE_NO_WINDOW)
                resources.callback(self._stop_child)
                self.lease.beat(child=identity(self.child.pid))
                deadline=time.monotonic()+10
                while self.child.poll() is None and time.monotonic()<deadline:
                    if (self.dir/'ready').exists() and (self.dir/'ready').read_text()==str(self.child.pid):
                        if json.loads(self.read('/__owned'))!={'pid':self.child.pid,'port':port}:
                            raise RuntimeError('Server identity mismatch')
                        self.resources=resources
                        self.owner=asyncio.current_task()
                        self.task=asyncio.create_task(self._heartbeat())
                        return self
                    await asyncio.sleep(.05)
                resources.close()
                log=(self.dir/'node.log').read_text(errors='replace')
                if 'already in use' not in log:
                    raise RuntimeError('QA child failed: '+log[-1200:])
            except BaseException:
                resources.close()
                raise
        raise Busy('LEASE_BUSY: no free QA port, retry after another session closes')
    async def __aexit__(self,*_):
        self.task.cancel()
        try:
            with contextlib.suppress(asyncio.CancelledError):
                await self.task
        finally:
            self.resources.close()

    @contextlib.asynccontextmanager
    async def browser(self,quality='review',capture=False):
        async with async_playwright() as pw:
            browser=await pw.chromium.launch(channel='msedge',headless=True,args=[
                *(['--disable-accelerated-video-decode'] if os.getenv('CINEMA_QA_SOFTWARE_VIDEO') == '1' else []),
                '--mute-audio','--autoplay-policy=no-user-gesture-required','--enable-gpu','--use-angle=d3d11',
                '--disable-background-networking','--disable-renderer-backgrounding','--disable-background-timer-throttling',
                '--disable-backgrounding-occluded-windows','--disable-features=MediaRouter','--no-proxy-server',
                '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
            try:
                viewport=dict(width=1920,height=1080) if quality=='review' else dict(width=1280,height=720)
                context=await browser.new_context(viewport=viewport,device_scale_factor=1,
                    service_workers='block',extra_http_headers=self.headers)
                async def fence(route):
                    url=urlsplit(route.request.url)
                    if url.scheme=='http' and url.netloc==self.base[7:]:
                        await route.continue_()
                    else:
                        self.blocked.add(url.scheme+':'+str(url.hostname))
                        await route.abort()
                await context.route('**/*',fence)
                await context.add_init_script("""window.WebSocket=class extends EventTarget{static OPEN=1;readyState=3;send(){}close(){}};
                    // OS speech can bypass --mute-audio. Keep recorded dialogue on Web Audio.
                    Object.defineProperty(window, 'speechSynthesis', {value: undefined});
                    for(const key of ['getDisplayMedia','getUserMedia']) if(navigator.mediaDevices)
                        navigator.mediaDevices[key]=()=>Promise.reject(new Error('QA offline'));""")
                if capture:
                    from recorder import install
                    await install(context)
                yield context
                await context.close()
            finally:
                await browser.close()

if __name__=='__main__':
    async def smoke():
        check_movie()
        async with Room() as a, Room() as b:
            print(a.id,b.id,a.port,b.port)
            for room in (a,b):
                print(room.read('/__owned'),room.read('/ctl/state')[:100],len(room.read('/dgg/emotes.css')))
    asyncio.run(smoke())
