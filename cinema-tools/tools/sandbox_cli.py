"""Run a general Cinema Next scenario in a fresh owned local room."""
import argparse, asyncio, contextlib, json, re, secrets, subprocess, sys, time, traceback
from urllib.parse import urlsplit
from isolation import Room, Lease, Busy, EVIDENCE, TARGETS, DEFAULT_TARGET, check_movie, write_json
from sandbox_target import SCENARIOS, preflight, identify
from operator_cli import lookup, read

def uid():
    return 'r'+time.strftime('%Y%m%d-%H%M%S')+'-'+secrets.token_hex(3)[:5]

def stamp(data):
    return json.dumps(data,ensure_ascii=True,indent=2)

def note(*args):
    print(*args,file=sys.stderr,flush=True)

def parser():
    p=argparse.ArgumentParser(prog='python cinema.py sandbox',description=__doc__)
    commands=p.add_subparsers(dest='op',required=True)
    commands.add_parser('list',help='Show scenarios and checkout choices')
    rep=commands.add_parser('repeat',help='Replay one saved sandbox fixture, checking the build by default')
    rep.add_argument('run')
    rep.add_argument('--current',action='store_true',help='Test a newer candidate on the same target')
    rep.add_argument('--record',action='store_true')
    diff=commands.add_parser('compare',help='Create a local comparison of two run IDs')
    diff.add_argument('before')
    diff.add_argument('after')
    for name in ('preflight','run','inspect','models'):
        q=commands.add_parser(name)
        q.add_argument('--target',choices=TARGETS,default=DEFAULT_TARGET)
        q.add_argument('--expect-build',help='Require this exact preflight build ID')
        if name=='preflight':continue
        if name=='run':
            q.add_argument('scenario',choices=SCENARIOS[:4])
            q.add_argument('--block-switch',action='store_true',help='Prove a disabled switch fails safely')
        else:
            q.add_argument('room',choices=['lobby','auditorium'],nargs='?',default='lobby')
        if name=='inspect':
            q.add_argument('--object',default='Dressing6994')
            q.add_argument('--views',default='normal,front,side')
            fault=q.add_mutually_exclusive_group()
            fault.add_argument('--hide',action='store_true',help='Temporarily hide a prop in the owned viewer')
            fault.add_argument('--displace',action='store_true',help='Temporary in-viewer regression fixture')
        q.add_argument('--record',action='store_true')
        q.add_argument('--json',action='store_true')
        q.add_argument('--quality',choices=['quick','review'],default='review')
        q.add_argument('--seed',type=int,default=42)
        q.add_argument('--layout',choices=['standard','edge'],default='standard')
        q.add_argument('--guests',type=int,default=12 if name=='run' else 0)
    return p

def recipe(r,current=False,record=False):
    # Never execute a command string from a report. Only reconstruct limited typed options.
    if r.get('schema')!=2 or not r.get('run') or r.get('scenario') not in SCENARIOS:
        raise ValueError('Choose one saved sandbox run')
    scenario=r['scenario']
    o=r['options']
    if o.get('displace') or o.get('hide') or o.get('blockedSwitch'):raise ValueError('Fault injection requires an explicit command')
    args=[scenario,r['room']] if scenario in ('inspect','models') else ['run',scenario]
    if scenario=='inspect':
        args+=['--object='+o['object'],'--views='+','.join(o['views'])]
    args+=['--target',r['target'],'--quality',r['quality']]
    for key in ('guests','layout','seed'):args+=['--'+key,str(r['fixture'][key])]
    if not current:args+=['--expect-build',r['build']]
    if record or 'video' in r['artifacts']:args.append('--record')
    return args

def main(argv):
    p=parser()
    a=p.parse_args(argv)
    if a.op=='repeat':
        return main(recipe(read(lookup(a.run)/'result.json'),a.current,a.record))
    if a.op=='list':
        print(stamp({'scenarios':SCENARIOS,'targets':list(TARGETS),'default':DEFAULT_TARGET}))
        return 0
    if a.op=='preflight':
        print(stamp(preflight(a.target,a.expect_build)))
        return 0
    if a.op=='compare':
        from sandbox_review import compare
        before,after=lookup(a.before),lookup(a.after)
        for source in (before,after):
            data=read(source/'result.json')
            if data.get('schema')!=2 or not data.get('run'):raise ValueError('Compare two sandbox runs')
        out=EVIDENCE/'sandbox'/'comparisons'/uid()
        out.mkdir(parents=True)
        d=compare(before,after,out)
        print(out/'index.html')
        return int('failed' in d['checks'].values() or d['state']=='incomplete')
    if not 0<=a.guests<=135 or not 0<=a.seed<=4294967295:p.error('Use 0-135 guests and a 32-bit unsigned seed')
    if a.op!='run' and a.room=='lobby' and a.guests:p.error('Lobby inspection has no auditorium guests')
    if a.op=='inspect':
        a.views=a.views.split(',')
        if len(set(a.views))!=len(a.views) or set(a.views)-{'normal','front','side'}:p.error('Use unique normal,front,side views')
        if not a.object.strip():p.error('Choose a model from sandbox models')
    return asyncio.run(execute(a,argv))

def scenario_rejection(r):
    return (r['scenario']=='controls' and r['checks'].get('dashboard_rejected')=='passed'
            and [400,'/ctl/cmd'] in r['httpErrors']
            and any(ack.get('command')=='lobbyQueue' and ack.get('httpStatus')==400
                    for ack in r.get('acknowledgements',[])))

async def exercise(a,ctx,room,folder,r,save):
    from sandbox_room import SandboxRoom
    from recorder import Recorder
    await ctx.add_init_script('performance.setResourceTimingBufferSize(2000)')
    viewer=await ctx.new_page()
    panel=await ctx.new_page()
    for page in (viewer,panel):
        page.on('pageerror',lambda error:r['pageErrors'].append(str(error)[:300]))
        page.on('response',lambda res:r['httpErrors'].append([res.status,urlsplit(res.url).path]) if res.status>=400 else None)
    driver=SandboxRoom(panel,viewer,room.base,r)
    recording=Recorder(viewer,folder,r) if a.record else None
    origin=None
    async def snap(label,panel=False):
        if not re.fullmatch('[A-Za-z0-9_-]{1,90}',label):raise ValueError('Unsafe snapshot label')
        page=driver.panel if panel else viewer
        file=f"frame-{len(r['frames']):02d}-{label}.jpg"
        state=await driver.observe()
        meta=await viewer.evaluate("""()=>{
            const {renderer:{info:i},camera:c}=window.__threeRoom
            const camera={position:c.position.toArray(),quaternion:c.quaternion.toArray(),projection:c.projectionMatrix.toArray()}
            return {camera,epoch:performance.timeOrigin+performance.now(),renderer:{...i.memory,programs:i.programs.length}}
        }""")
        elapsed=max(0,round((meta.pop('epoch')-origin)/1000,3))
        if recording and not panel:
            # Use a presented frame after the observed action. A second capture request
            # here would stall the compositor and timestamp the wrong scene.
            deadline=time.monotonic()+5
            while recording.frames[-1].at_ms < origin+elapsed*1000+80:
                if time.monotonic()>deadline:raise TimeoutError('No presented frame for '+label)
                await asyncio.sleep(.02)
            frame=recording.frames[-1]
            elapsed=round((frame.at_ms-origin)/1000,3)
            recording.spool.flush()
            with open(recording.spool.name,'rb') as stream:
                stream.seek(frame.offset)
                (folder/file).write_bytes(stream.read(frame.size))
        else:
            await page.screenshot(path=folder/file,quality=94,timeout=12000)
        camera=None if panel else r.get('modelViews',{}).get(label,meta['camera'])
        r['frames'].append(dict(label=label,file=file,time=elapsed,panel=bool(panel),camera=camera))
        r['observations'].append({**state,**meta,'label':label})
        r['markers'].append(dict(id=f"shot-{len(r['frames'])}",label=label,seconds=elapsed,mediaSec=elapsed))
        save()
        note(label,elapsed)
    try:
        await driver.boot()
        await viewer.locator('#room-loading').wait_for(state='detached',timeout=30000)
        # Let the native ten-second Alt+C control hint leave the stream image.
        await viewer.wait_for_function("""()=>![...document.links].some(a=>a.textContent.includes('Open control panel'))""",timeout=16000)
        if recording:await recording.start()
        origin=r['capture']['startMs'] if recording else await viewer.evaluate('performance.timeOrigin+performance.now()')
        await snap('lobby')
        if r['room']=='auditorium':
            if getattr(a,'block_switch',False):
                await panel.locator('#cutwarm').evaluate("b=>{b.disabled=true;new MutationObserver(()=>{if(!b.disabled)b.disabled=true}).observe(b,{attributes:true,attributeFilter:['disabled']})}")
            await driver.auditorium()
            await snap('seating')
            await driver.fill()
            await snap('audience' if a.guests else 'empty')
        if a.op=='inspect':
            from sandbox_model import inspect_model
            await inspect_model(viewer,r,snap,a.object,a.views,a.displace,a.hide)
        elif a.op=='models':
            from sandbox_model import list_models
            items=await list_models(viewer)
            write_json(folder/'models.json',items)
            r['artifacts']['models']='models.json'
            r['modelCount']=len(items)
        elif a.scenario!='room-tour':
            await driver.exercise(a.scenario,snap)
        if r['room']=='auditorium':
            await driver.lobby()
            await snap('returned')
        await driver.verify()
        if recording:
            await viewer.wait_for_function('t=>performance.now()>=t+700',arg=await viewer.evaluate('performance.now()'),timeout=6000)
            await recording.stop()
        if scenario_rejection(r):
            r['httpErrors'].remove([400,'/ctl/cmd'])
            r['expectedHttp']=[[400,'/ctl/cmd','invalid reservation rejected']]
        if 'failed' in r['checks'].values():raise ValueError('Inspection failed. See the individual checks.')
        r['checks']['scenario']='passed'
    except BaseException:
        r['checks']['scenario']='failed'
        for name,page in [('viewer',viewer),('panel',panel)]:
            with contextlib.suppress(Exception):await page.screenshot(path=folder/(name+'-failure.jpg'),timeout=3000)
        if recording:await recording.abort()
        raise
    return recording

async def execute(a,argv):
    check_movie()
    info=preflight(a.target,a.expect_build)
    if info['freeGiB']<1:raise Busy('Insufficient disk space for sandbox evidence')
    scenario=getattr(a,'scenario',a.op)
    room=Room(info['build'],target=a.target)
    folder=EVIDENCE/'sandbox'/info['build']/uid()
    folder.mkdir(parents=True)
    note(folder)
    r=dict(**info,schema=2,session=room.id,run=folder.name,event=None,scenario=scenario,
        room=getattr(a,'room','auditorium'),quality=a.quality,fixture=dict(guests=a.guests,seed=a.seed,layout=a.layout),
        options=dict(sound=False,object=getattr(a,'object',None),views=getattr(a,'views',[]),
                     displace=getattr(a,'displace',False),hide=getattr(a,'hide',False),blockedSwitch=getattr(a,'block_switch',False)),
        command=subprocess.list2cmdline(['python','cinema.py','sandbox',*argv]),
        trace=[],checks={},observations=[],errors=[],artifacts={},frames=[],markers=[],state='starting',
        pageErrors=[],httpErrors=[],timingScope='observational',reviewMedia=[])
    def save():write_json(folder/'result.json',r)
    save()
    code=1
    try:
        with Lease('gpu',room.id,r['build']) as gpu:
            room.gpu=gpu
            async with room,room.browser(a.quality,a.record) as ctx:
                gpu.beat(port=room.port,run=folder.name)
                r.update(port=room.port,state='running')
                save()
                recording=await asyncio.wait_for(exercise(a,ctx,room,folder,r,save),timeout=240)
        if recording:
            r['state']='encoding'
            save()
            await recording.finish()
        identify(a.target,r['build'])
        r['checks']['sameBuild']='passed'
        r['state']='complete'
        code=0
    except BaseException as e:
        code=3 if isinstance(e,Busy) else 1
        r['errors'].append(str(e)[:1000] or type(e).__name__)
        note('Sandbox',r['errors'][-1])
        (folder/'error.txt').write_text(traceback.format_exc(),encoding='utf8')
        r['state']='incomplete'
    finally:
        r['blocked']=sorted(room.blocked)
        r['checks']['teardown']='passed' if not hasattr(room,'child') or room.child.poll()!=None else 'failed'
        r['checks']['pageErrors']='failed' if r['pageErrors'] or r['httpErrors'] else 'passed' if not code else 'untested'
        media=room.dir/'review-media.txt'
        if media.exists():r['reviewMedia']=sorted(set(media.read_text().splitlines()))
        write_json(folder/'trace.json',r['trace'])
        r['artifacts']['trace']='trace.json'
        save()
    if r['frames']:
        try:
            from sandbox_review import render
            render(folder,r)
        except Exception as e:
            r['errors'].append(str(e)[:400])
            r['checks']['review']='failed'
            r['state']='incomplete'
            note('Report error',e)
        save()
    print(stamp(r) if a.json else folder/('index.html' if (folder/'index.html').exists() else 'result.json'))
    return code or int('failed' in r['checks'].values())
