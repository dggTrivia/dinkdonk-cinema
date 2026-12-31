"""Read-only review and cooperative session controls for the private runner."""
import asyncio, json, mimetypes, os, re, secrets, shutil, subprocess, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from isolation import EVIDENCE, RUNTIME, LAB, DEV, PORTS, available, check_movie, identity, Room, Lease, Busy

def read(path):return json.loads(path.read_text(encoding='utf8'))

def lookup(run):
    if not re.fullmatch(r'r\d{8}-\d{6}-[a-f0-9]{5}',run):raise ValueError('Use the complete run ID.')
    found=list(EVIDENCE.glob('*/*/'+run+'/result.json'))
    if len(found)!=1 or not found[0].resolve().is_relative_to(EVIDENCE):raise ValueError('No unique recording with this run ID')
    return found[0].parent

def preview_server(folder):
    allowed={p.name for p in folder.iterdir() if p.suffix in {'.mp4','.m4a','.html','.json','.jpg'}
             and p.is_file() and p.resolve().parent==folder.resolve()}
    prefix='/'+secrets.token_hex(12)+'/'
    class Review(BaseHTTPRequestHandler):
        def log_message(self,*_):pass
        def do_HEAD(self):self.do_GET()
        def do_GET(self):
            path=urlsplit(self.path).path
            name=path[len(prefix):] or 'index.html'
            if self.headers.get('Host')!='127.0.0.1:'+str(self.server.server_port) or not path.startswith(prefix) or name not in allowed:
                self.send_error(404)
                return
            file=folder/name
            if file.resolve().parent!=folder.resolve():return self.send_error(403)
            size=file.stat().st_size
            start,end=0,size-1
            partial=self.headers.get('Range')
            if partial:
                match=re.fullmatch(r'bytes=(\d+)-(\d*)',partial)
                if not match:return self.send_error(416)
                start=int(match[1])
                end=min(end,int(match[2] or end))
                if start>end:return self.send_error(416)
            self.send_response(206 if partial else 200)
            if partial:self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
            self.send_header('Accept-Ranges','bytes')
            self.send_header('Referrer-Policy','no-referrer')
            self.send_header('Content-Type',mimetypes.guess_type(name)[0] or 'application/octet-stream')
            self.send_header('Content-Length',str(end-start+1))
            self.end_headers()
            if self.command=='HEAD':return
            with file.open('rb') as fp:
                fp.seek(start)
                try:
                    left=end-start+1
                    while left:
                        block=fp.read(min(128*1024,left))
                        if not block:break
                        self.wfile.write(block)
                        left-=len(block)
                except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError):pass
    server=ThreadingHTTPServer(('127.0.0.1',0),Review)
    return server,f'http://127.0.0.1:{server.server_port}'+prefix

def options(commands):
    for op in ('status','close'):
        p=commands.add_parser(op,help='Inspect or cooperatively cancel an owned session')
        p.add_argument('--session',required=op=='close')
        p.add_argument('--json',action='store_true')
    commands.add_parser('calibrate',help='Measure three same-page picture and sound cues')
    commands.add_parser('doctor',help='Check dependencies, local assets and a private WebGL2 context')
    for op in ('preview','clip'):
        p=commands.add_parser(op)
        p.add_argument('--run',required=True)
        if op=='preview':p.add_argument('--serve',action='store_true',help='Serve just this review on loopback until Ctrl+C')
        else:
            p.add_argument('--section',required=True)
            p.add_argument('--handles',type=float,default=2)

async def doctor():
    check_movie()
    for tool in ('node','git','ffmpeg','ffprobe'):
        if not shutil.which(tool):raise ValueError('Missing '+tool)
    version=subprocess.check_output(['node','-v'],text=True).strip()
    if int(version[1:].split('.')[0])<24:raise ValueError('Use Node 24+')
    print(version,subprocess.check_output(['git','lfs','version'],text=True).strip())
    import PIL, numpy
    pack=read(LAB/'avatar-4x/manifest.json')
    if not all((LAB/'avatar-4x'/a['file']).is_file() and a['size']==[x*4 for x in a['sourceSize']] for a in pack):
        raise ValueError('Invalid 4x pack')
    print(len(pack),'4x entries.')
    print('QA ports', {p:available(p) for p in PORTS})
    from sandbox_target import preflight
    info = preflight('next')
    print('Cinema snapshot', info['build'], 'media', info['media'])
    room=Room(info['build'])
    with Lease('gpu',room.id,'doctor'):
        async with room,room.browser() as ctx:
            page=await ctx.new_page()
            await page.goto(room.base+'/__calibration')
            if not await page.evaluate("!!document.createElement('canvas').getContext('webgl2')"):raise ValueError('WebGL2 unavailable')
            print('Isolated Next child and muted Edge WebGL2 ready.')

def command(args):
    op=args.command
    if op=='doctor':return asyncio.run(doctor())
    if op=='calibrate':
        from calibrate import probe
        return asyncio.run(probe())
    if op in ('preview','clip'):
        folder=lookup(args.run)
        if op=='clip':
            result=read(folder/'result.json')
            if result.get('schema')==2:
                from sandbox_review import checkpoint_clip
                checkpoint_clip(folder,result,args.section,args.handles)
            elif result.get('schema')==1:
                from review import report
                report(folder,result,args.section,args.handles)
            else:raise ValueError('Unknown recording format')
            print(folder/('clip-'+args.section+'.mp4'))
            return
        if not (folder/'index.html').exists():raise ValueError('No completed review for this run')
        if not args.serve:
            print((folder/'index.html').as_uri())
            return
        server,url=preview_server(folder)
        print(url,flush=True)
        with server:
            try:server.serve_forever()
            except KeyboardInterrupt:pass
        return
    if args.session and not re.fullmatch('s[a-f0-9]{12}',args.session):raise ValueError('Invalid session ID')
    listings=[]
    for port in PORTS:
        info=RUNTIME/f'{port}.json'
        if not info.exists():continue
        lease=read(info)
        sid=lease['session']
        if args.session and args.session!=sid or lease.get('closed'):continue
        try:live=identity(lease['owner']['pid'])==lease['owner'] and time.time()<lease['expires']
        except Exception:live=False
        if not live:continue
        if op=='close':
            (RUNTIME/sid/'cancel').touch()
        listings.append(dict(session=sid,port=port,closing=op=='close',build=lease['build']))
    for file in EVIDENCE.glob('*/*/*/result.json'):
        if not listings:break
        status=read(file)
        for row in listings:
            if status.get('session')==row['session']:
                row.update(run=status['run'],state=status['state'],status=(status['trace'] or [None])[-1])
    if args.json:print(json.dumps(listings))
    elif not listings:print('No matching active rehearsal.')
    else:
        for row in listings:print(row['session'],row.get('run',''),row.get('state','starting'),(row.get('status') or {}).get('reason',''), 'cancellation requested' if row['closing'] else '')
    return int(op=='close' and not listings)
