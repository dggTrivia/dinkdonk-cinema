from unittest.mock import patch
import asyncio, json, os, socket, subprocess, sys, unittest
from urllib.request import Request, build_opener, ProxyHandler
from urllib.error import HTTPError
from isolation import Room, Busy, available, DEV, EVIDENCE, check_movie, write_json, PORTS

def command(room, body):
    req=Request(room.base+'/ctl/cmd',json.dumps(body).encode(),
        headers={**room.headers,'Content-Type':'application/json'})
    with build_opener(ProxyHandler({})).open(req,timeout=3) as response:
        return json.load(response)

class Sessions(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        check_movie()

    async def test_foreign_and_exit(self):
        with socket.socket() as foreign:
            foreign.bind(('127.0.0.1',PORTS[0]))
            foreign.listen()
            async with Room() as room:
                self.assertEqual(room.port,PORTS[1])
                with self.assertRaises(HTTPError) as caught:
                    build_opener(ProxyHandler({})).open(room.base+'/lab-id',timeout=2)
                self.assertEqual(caught.exception.code,403)
                room.child.terminate()
                room.child.wait(timeout=5)
            self.assertEqual(foreign.getsockname()[1],PORTS[0])
            self.assertTrue(available(PORTS[1]))
        with self.assertRaisesRegex(ValueError,'injected'):
            async with Room() as own:
                raise ValueError('injected')
        self.assertTrue(available(own.port))

    async def test_crash(self):
        script="""import os,asyncio
from isolation import Room
async def crash():
 async with Room() as a:
    print(a.port, a.child.pid, flush=True)
    os._exit(9)
asyncio.run(crash())"""
        proc=subprocess.run([sys.executable,'-c',script],cwd=DEV/'tools',
                            capture_output=True,text=True,timeout=20)
        self.assertEqual(proc.returncode,9,proc.stderr)
        port,pid=map(int,proc.stdout.split())
        for _ in range(60):
            if available(port):break
            await asyncio.sleep(.1)
        self.assertTrue(available(port))
        with patch('isolation.PORTS', (port,)):
            async with Room() as after:
                self.assertEqual(after.port,port)
                self.assertNotEqual(after.child.pid,pid)

    async def test_two(self):
        async with Room() as a, Room() as b:
            self.assertNotEqual(a.port,b.port)
            self.assertNotEqual(a.dir,b.dir)
            with self.assertRaises(Busy):
                async with Room(): pass
            async with a.browser('quick') as ca,b.browser('quick') as cb:
                panel1,panel2=await ca.new_page(),await cb.new_page()
                out=[]
                for room,panel,show,nick in ((a,panel1,'kiss','TestAlpha'),(b,panel2,'ufo','TestBeta')):
                    await panel.goto(room.base+'/__calibration')
                    await panel.evaluate("show=>localStorage.setItem('lab.show',show)",show)
                    await panel.goto(room.base+'/control.html',wait_until='domcontentloaded')
                    await panel.wait_for_function("show=>document.getElementById('sp-pick').value===show",arg=show,timeout=12000)
                    command(room,dict(page='lobby',cmd='add',nick=nick))
                    out.append([room.id,room.port,show,nick])
                def state(room):return room.read('/ctl/room-state?sleepers=1').decode()
                self.assertIn('TestAlpha',state(a))
                self.assertIn('TestBeta',state(b))
                self.assertNotIn('TestAlpha',state(b))
                command(a,dict(cmd='resetAll',page='lobby'))
                self.assertNotIn('TestAlpha',state(a))
                self.assertIn('TestBeta',state(b))
                self.assertEqual(await panel2.locator('#sp-pick').input_value(),'ufo')
                EVIDENCE.mkdir(exist_ok=True)
                write_json(EVIDENCE/'sessions.json',{'independent':out,'secondAfterReset':'TestBeta, ufo'})
        self.assertTrue(all(available(p) for p in PORTS))

if __name__=='__main__':unittest.main(verbosity=2)
