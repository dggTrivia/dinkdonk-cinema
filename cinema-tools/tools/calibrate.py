from isolation import Room, Lease, check_movie, EVIDENCE
from recorder import calibrate
import asyncio, time, json

async def probe():
    check_movie()
    room=Room()
    folder=EVIDENCE/'calibration'/time.strftime('%Y%m%d-%H%M%S')
    with Lease('gpu',room.id,'calibration'):
        async with room,room.browser('review',True) as ctx:
            page=await ctx.new_page()
            await page.goto(room.base+'/__calibration')
            stats=await calibrate(page,folder)
            print(folder,json.dumps(stats.get('alignment')),stats['checks'])
            return int(stats['checks']['captureAlignment']!='passed' or stats['checks']['captureAudio']!='passed')

if __name__=='__main__':raise SystemExit(asyncio.run(probe()))
