"""Exercise the actual local Fill 90% control on an isolated room only."""
import asyncio,json,sys
from pathlib import Path
from isolation import Room, Lease, check_movie, EVIDENCE
from sandbox_target import identify
from driver import Driver, authenticate_room

async def main():
    check_movie()
    info=identify('next',sys.argv[1])
    room=Room(info['build'],'next')
    folder=EVIDENCE/'fill'/room.build/room.id
    folder.mkdir(parents=True)
    print(folder,flush=True)
    result=dict(schema=1,session=room.id,run='check-fill',build=room.build,event='agent',
        fixture=dict(guests=6,layout='standard',seed=42),options=dict(music=True,sound=True,track=None,stopAt=3),
        checks={},trace=[],errors=[],markers=[])
    with Lease('gpu',room.id,room.build) as gpu:
        room.gpu=gpu
        async with room,room.browser('quick',False) as context:
            viewer=await context.new_page()
            panel=await context.new_page()
            for page in [panel,viewer]:
                page.on('pageerror',lambda e:print('Page error',str(e)[:240],flush=True))
            await authenticate_room(panel,room.base,result)
            d=Driver(panel,viewer,room.base,result,lambda:None)
            await d.setup()
            await panel.locator('[aria-label="QA guest fixture"]').evaluate('el=>el.hidden=true')
            await panel.set_viewport_size({'width':1600,'height':1000})
            await panel.evaluate('window.scrollTo(0,0)')
            async def capture(label):
                await panel.locator('header.top').screenshot(path=folder/(label+'-panel.png'))
                await viewer.screenshot(path=folder/(label+'.jpg'))
            async def wait_count(count):
                v,p,h,s=await d.wait('test audience '+str(count),lambda v,p,h,s:
                    (h.get('agents') or {}).get('occupied')==count and len(v['cast'])==count
                    and not p.get('feedback'),timeout=35)
                return h['agents']
            await capture('before')
            before=await wait_count(6)
            first={a[0] for a in before['players']}
            for cycle in [1,2]:
                await d.click('#test-fill')
                try:
                    a=await wait_count(122)
                except Exception:
                    print('diagnostic',await panel.locator('#test-note').inner_text(),flush=True)
                    await capture('error')
                    raise
                await panel.wait_for_selector('#test-clear:enabled',timeout=12000)
                print('Filled',a['occupied'],a['capacity'],a['fillCount'],flush=True)
                assert a['fillCount']==116 and a['capacity']==135
                assert await panel.locator('#test-fill').is_disabled()
                assert first.issubset(x[0] for x in a['players'])
                rows={}
                for nick,row,em,*_ in a['players']:
                    rows.setdefault(row,[]).append(em)
                print('Rows',[(k,len(v)) for k,v in rows.items()],flush=True)
                front=rows['B']
                print('Front',front,flush=True)
                assert front and set(front)<=set('YEE YeeSmug YEEHAW YeeLaugh YeeMODS nathanYee TeddYEE ComfYEE'.split())
                assert len({x[2] for x in a['players']})>=55 and a['kissSeats']
                (folder/f'cast-{cycle}.json').write_text(json.dumps(rows))
                await capture('filled'+str(cycle))
                await d.click('#test-clear')
                after=await wait_count(6)
                assert first=={x[0] for x in after['players']}
                await panel.wait_for_selector('#test-fill:enabled',timeout=12000)
            await capture('after')
            print('PASS two fill and clear cycles with six existing occupants',flush=True)
asyncio.run(main())
