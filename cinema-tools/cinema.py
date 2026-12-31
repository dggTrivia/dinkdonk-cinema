"""nuddel Cinema rehearsal tools for Windows."""
import sys, argparse, asyncio, json, re, subprocess, time, traceback, uuid
from pathlib import Path
from urllib.parse import urlsplit
sys.path.insert(0,str(Path(__file__).resolve().parent/'tools'))
from isolation import Room, Lease, Busy, DEV, EVIDENCE, check_movie, write_json, TARGETS, DEFAULT_TARGET
from contract import validate

def revision():
    from sandbox_target import identify
    info = identify(DEFAULT_TARGET)
    return info['revision'], info['diff']

def slug(value):
    if not re.fullmatch('[a-z][a-z0-9-]{0,60}',value):raise argparse.ArgumentTypeError('Invalid name')
    return value

def log(*words):
    print(*words,file=sys.stderr,flush=True)

def uid():
    return 'r'+time.strftime('%Y%m%d-%H%M%S')+'-'+uuid.uuid4().hex[:5]

async def run(args):
    import driver
    from sandbox_target import identify
    target = TARGETS[args.target]
    if not (target/'special-events'/args.event/'event.js').is_file():raise ValueError('No such event in the staged target')
    if args.record and args.scenario=='quick':raise ValueError('Use recovery or full for a recording')
    check_movie()
    info = identify(args.target, args.expect_build)
    build = info['build']
    room=Room(build, args.target)
    folder=EVIDENCE/args.event/build/uid()
    folder.mkdir(parents=True)
    result=dict(schema=1,session=room.id,run=folder.name,build=build,revision=info['revision'],diff=info['diff'],target=args.target,
        command=subprocess.list2cmdline(['python','cinema.py',*sys.argv[1:]]),event=args.event,quality=args.quality,
        fixture=dict(seed=args.seed,guests=args.guests,layout=args.layout),
        options=dict(music=args.music,sound=not args.no_fx,stopAt=args.stop_at,track=args.track),
        checks={},trace=[],errors=[],artifacts={},markers=[],state='starting',network=[],pageErrors=[])
    log(folder)
    last=None
    def publish():
        nonlocal last
        write_json(folder/'result.json',result)
        if result['trace']:
            status=result['trace'][-1]
            if status!=last:
                log(status['room'],status['state'],status['reason'],status.get('note'))
                last=status
    publish()
    success=False
    try:
        with Lease('gpu',room.id,build) as gpu:
            room.gpu=gpu
            async with room,room.browser(args.quality,args.record) as context:
                gpu.beat(port=room.port,run=folder.name)
                viewer=await context.new_page()
                panel=await context.new_page()
                result['rendererMessages']=[]
                def renderer_message(message):
                    if message.type in ('warning','error') and len(result['rendererMessages'])<80:
                        result['rendererMessages'].append(message.text[:320])
                viewer.on('console',renderer_message)
                def shader_report(source, report):
                    output = folder / 'shader-failures.jsonl'
                    with output.open('a', encoding='utf8') as stream:
                        stream.write(json.dumps(report) + '\n')
                await viewer.expose_binding('__recordFailedShader', shader_report)
                await viewer.add_init_script("""(() => {
                  const p = WebGL2RenderingContext.prototype;
                  const info = p.getProgramInfoLog;
                  p.getProgramInfoLog = function(program) {
                    const log = info.call(this,program);
                    if (log && !this.getProgramParameter(program,this.LINK_STATUS)) {
                      const shaders = (this.getAttachedShaders(program) || []).map(s => ({
                        log:this.getShaderInfoLog(s), source:this.getShaderSource(s)
                      }));
                      window.__recordFailedShader({log,shaders}).catch(()=>{});
                    }
                    return log;
                  };
                })()""")
                if args.event == "lotr":
                    await viewer.add_init_script("""(() => {
                        new PerformanceObserver(list => {
                          for (const t of list.getEntries()) if(t.duration>400)
                            console.warn('Long viewer task',t.startTime,t.duration,location.pathname);
                        }).observe({type:'longtask'});
                    })()""")
                result.update(port=room.port,state='rehearsing')
                record=None
                if args.record:
                    from recorder import Recorder
                    record=Recorder(viewer,folder,result)
                for page in (viewer,panel):
                    page.on('pageerror',lambda error:result['pageErrors'].append(str(error)[:500]))
                def response(r):
                    path=urlsplit(r.url).path
                    if r.status>=400 or path.startswith('/special-events/'):
                        result['network'].append([r.status,path])
                context.on('response',response)
                try:
                    await driver.drive(panel,viewer,room.base,result,record,args.scenario,args.repeat,publish)
                    result['avatars']=await viewer.evaluate("()=>({main:window.avatarPlaybackQA,hall:window.__threeRoom?.hall?.win?.avatarPlaybackQA})")
                    if record:
                        result['state']='encoding'
                        publish()
                        await record.finish()
                    success=True
                except BaseException:
                    if record:await record.abort()
                    for page,label in [(panel,'panel'),(viewer,'viewer')]:
                        try:await page.screenshot(path=folder/(label+'.jpg'),timeout=3500)
                        except Exception:pass
                    raise
                finally:
                    result['blocked']=sorted(room.blocked)
        result['checks']['teardown']='passed' if room.child.poll() is not None else 'failed'
    except BaseException as exc:
        result['errors'].append(dict(stage=result['state'],message=str(exc)[:1500] or type(exc).__name__))
        (folder/'error.txt').write_text(traceback.format_exc(),encoding='utf8')
        log(str(exc))
        success=False
    finally:
        media=room.dir/'review-media.txt'
        result['reviewMedia']=sorted(set(media.read_text().splitlines())) if media.exists() else []
        source=room.dir/'source-media.txt'
        result['sourceMedia']=sorted(set(source.read_text().splitlines())) if source.exists() else []
        if result['reviewMedia']:
            result['checks']['originalMedia']='failed'
        result['state']=('reviewing' if args.record else 'complete') if success else 'incomplete'
        result['checks']['pageErrors']='failed' if result['pageErrors'] else 'passed' if success else 'untested'
        write_json(folder/'trace.json',result['trace'])
        publish()
    try:
        validate(result)
        if args.record and success:
            from review import report
            if args.event=='kiss' and args.music:
                result['checks']['scheduledFx']='untested'
            if args.event=='kiss' and not args.no_fx and not args.music:
                from check_kiss import check
                result['checks']['scheduledFx']=check(folder,target/'shared')['state']
                result['artifacts']['alignment']='kiss-sync.json'
            result['state']='complete' if result['capture']['state']=='complete' else 'incomplete'
            report(folder,result,args.section,args.handles)
    except Exception as exc:
        success=False
        result['state']='incomplete'
        result['checks']['review']='failed'
        result['errors'].append(dict(stage='review',message=str(exc)))
        log('Review error',exc)
    publish()
    print(json.dumps(result,ensure_ascii=True) if args.json else str(folder/'result.json'))
    return int(not success or 'failed' in result['checks'].values())

def main():
    from isolation import validate_workspace
    validate_workspace()
    if sys.argv[1:2]==['sandbox']:
        from sandbox_cli import main as sandbox
        return sandbox(sys.argv[2:])
    if sys.argv[1:2]==['create-event']:
        return subprocess.call([sys.executable,str(DEV/'tools/generate.py'),*sys.argv[2:]])
    if sys.argv[1:2]==['stage']:
        from stage_candidate import command
        return command(sys.argv[2:])
    parser=argparse.ArgumentParser(description=__doc__)
    commands=parser.add_subparsers(dest='command',required=True)
    commands.add_parser('sandbox',help='Isolated world scenarios, models and comparison. See sandbox --help')
    commands.add_parser('create-event',help='Dry-run generator by default. See create-event --help')
    commands.add_parser('stage',help='Snapshot the current Cinema checkout into the QA workspace')
    import operator_cli
    operator_cli.options(commands)
    for cmd in ['rehearse','test','record']:
        p=commands.add_parser(cmd)
        p.add_argument('event',type=slug)
        p.add_argument('--scenario',choices=['quick','recovery','full','regression'],default='recovery' if cmd=='rehearse' else 'full')
        p.add_argument('--guests',type=int,default=12)
        p.add_argument('--seed',type=int,default=42)
        p.add_argument('--layout',choices=['standard','edge'],default='standard')
        p.add_argument('--record',action='store_true',default=cmd=='record')
        p.add_argument('--stop-at',type=float,help='Stop at this event-clock second on the first quick or recovery play')
        p.add_argument('--no-fx',action='store_true')
        p.add_argument('--target',choices=TARGETS,default=DEFAULT_TARGET)
        p.add_argument('--expect-build',help='Require this exact preflight build ID')
        p.add_argument('--music',action='store_true',help='Run with the selected music option')
        p.add_argument('--track',help='Select an exact Tunnel track option value')
        p.add_argument('--section',type=slug)
        p.add_argument('--handles',type=float,default=2)
        p.add_argument('--repeat',type=int,default=1)
        p.add_argument('--quality',choices=['quick','review'],default='review')
        p.add_argument('--json',action='store_true')
    args=parser.parse_args()
    if args.command not in ('rehearse','record','test'):
        return operator_cli.command(args)
    if args.stop_at is not None and (args.scenario not in ('quick','recovery') or not 0<=args.stop_at<=240):parser.error('Target Stop requires quick or recovery and 0–240 seconds')
    if args.track and (args.event != 'tunnel' or not args.music):parser.error('Tunnel track selection requires tunnel --music')
    if not 0<=args.handles<=60 or (args.section and not args.record):parser.error('Sections require --record and handles between 0 and 60 seconds')
    if not 0<=args.guests<=135 or not 1<=args.repeat<=10:parser.error('Use 0–135 guests and 1–10 plays')
    return asyncio.run(run(args))

if __name__=='__main__':
    try:sys.exit(main())
    except Busy as e:log(e);sys.exit(3)
    except (ValueError,FileNotFoundError) as e:log(e);sys.exit(2)
