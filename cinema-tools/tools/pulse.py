"""Owned Next loopback test. Measure live request timings and immediate warm replay."""
import asyncio,time,json,sys
from urllib.parse import urlsplit
from isolation import Room, Lease, check_movie
from sandbox_target import identify
from driver import Driver, authenticate_room
async def probe(event,count):
    check_movie()
    info=identify('next',None)
    room=Room(info['build'],'next')
    result=dict(schema=1,session=room.id,run='pulse',build=info['build'],event=event,fixture=dict(guests=24,layout='standard',seed=42),
       options=dict(music=True,sound=True,track=None,stopAt=None),checks={},trace=[],errors=[],markers=[])
    with Lease('gpu',room.id,room.build) as gpu:
        room.gpu=gpu
        async with room,room.browser('quick',False) as context:
            viewer=await context.new_page()
            panel=await context.new_page()
            await authenticate_room(panel,room.base,result)
            start=time.perf_counter()
            active={}
            def log(*v):print(round(time.perf_counter()-start,3),*v,flush=True)
            def begin(r):
                path=urlsplit(r.url).path
                if path in ['/ctl/cmd','/ctl/events'] or path.endswith(('.webm','.mp4')):
                    active[r]=time.perf_counter()
                    log('start',path,r.post_data_json.get('cmd') if path=='/ctl/cmd' else '', 'active', [urlsplit(a.url).path.split('/')[-1] for a in active])
            def end(r):
                if r in active:log('end',urlsplit(r.url).path,round(time.perf_counter()-active.pop(r),3),r.failure,r.timing.get('requestStart'))
            for name,fn in [('request',begin),('requestfinished',end),('requestfailed',end)]:context.on(name,fn)
            viewer.on('console',lambda m:log('console',m.text[:250]) if 'shader' in m.text.lower() or 'reloading' in m.text else None)
            def publish():
                if result['trace']:
                    s=result['trace'][-1];log(s['state'],s['reason'],s['note'])
            d=Driver(panel,viewer,room.base,result,publish)
            await d.setup()
            await d.play(stopped=True)
            for i in range(count):
                await d.preload()
                log('preloaded')
                await d.play(stopped=True)
                log('warm stop passed',i+1)
            log('PASS',d.epoch,result.get('settled'))
if __name__=='__main__':asyncio.run(probe(sys.argv[1],int(sys.argv[2])))
