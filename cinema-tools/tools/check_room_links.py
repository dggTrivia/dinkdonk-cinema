import asyncio
from isolation import Room, Lease, check_movie, EVIDENCE
from sandbox_target import preflight

async def run():
    check_movie()
    info = preflight("next")
    room = Room(info['build'],'next')
    with Lease("gpu",room.id,room.build) as gpu:
        room.gpu=gpu
        async with room,room.browser("quick",False) as context:
            panel=await context.new_page()
            await panel.goto(room.base+'/control.html',wait_until='domcontentloaded')
            await panel.locator('#room-links').wait_for()
            await panel.locator('.room-switch').screenshot(path=EVIDENCE/'music-sync/room-links.png')
            for ix,expected in enumerate(('lobby','aud')):
                async with context.expect_page(timeout=9000) as popup:
                    await panel.locator('#room-links a').nth(ix).click()
                tab=await popup.value
                await tab.wait_for_load_state('domcontentloaded')
                print(tab.url,flush=True)
                assert tab.url==room.base+'/cinema-3d.html?everyone=1'+('&room=aud' if ix else '')
                assert await tab.evaluate("!window.opener")
                await tab.wait_for_function("target=>window.__threeRoom?.hall?.room()===target",arg=expected,timeout=60000)
                print('Viewer confirmed:',expected,flush=True)
                await tab.close()
            assert panel.url==room.base+'/control.html'
            await panel.locator('#pg-auditorium').click()
            await panel.locator('#music-check').click()
            await panel.wait_for_function("!document.querySelector('#music-check').disabled")
            print(await panel.locator('#music-summary').inner_text())
asyncio.run(run())
