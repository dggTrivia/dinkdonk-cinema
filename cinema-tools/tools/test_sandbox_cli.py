import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from sandbox_cli import main,parser,scenario_rejection,recipe
from sandbox_target import REQUIRED,PUBLIC_MEDIA,digest,verify_build,identify
from isolation import Room

class SandboxTests(unittest.TestCase):
    def test_drift(self):
        verify_build('a','a')
        with self.assertRaisesRegex(ValueError,'Candidate changed'):
            verify_build('b','a')

    def test_saved_recipe(self):
        run=dict(schema=2,scenario='room-tour',run='r',fixture=dict(guests=2,seed=42,layout='edge'),
                 command='ignore this field',options={},target='next-sdk',quality='quick',build='old',artifacts={'video':'playback.mp4'})
        self.assertEqual(parser().parse_args(recipe(run)).target,'next-sdk')
        self.assertIn('--expect-build',recipe(run))
        self.assertNotIn('--expect-build',recipe(run,current=True))
        self.assertNotIn('ignore this field',recipe(run))
        self.assertIn('--record',recipe(run))
        run['options']['displace']=True
        with self.assertRaises(ValueError):recipe(run)

    def test_unsupported(self):
        with self.assertRaises(ValueError):Room(target='stable')

    def test_no_live_targets_or_untrusted_scenarios(self):
        from contextlib import redirect_stderr
        from io import StringIO
        for args in [['run','room-tour','--target','stable'],['run','../file'],['inspect','lobby','--views','side,side'],
                     ['run','room-tour','--guests','136'],['inspect','lobby','--guests','3']]:
            with self.assertRaises(SystemExit),redirect_stderr(StringIO()):main(args)

    def test_only_correlated_rejection(self):
        r=dict(scenario='controls',checks={'dashboard_rejected':'passed'},httpErrors=[[400,'/ctl/cmd']])
        self.assertFalse(scenario_rejection(r))
        r['acknowledgements']=[dict(command='lobbyQueue',httpStatus=400)]
        self.assertTrue(scenario_rejection(r))
        r['scenario']='audience'
        self.assertFalse(scenario_rejection(r))

    def test_fingerprint_and_server_guard(self):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder).resolve()
            (root/'.git').mkdir()
            for name in REQUIRED + PUBLIC_MEDIA:
                path=root/name
                path.parent.mkdir(parents=True,exist_ok=True)
                path.write_bytes(b'fixture')
            for kind in ('scores','clips'):
                (root/f'shared/local-{kind}.json').write_text('[]',encoding='utf8')
            (root/'avatar-4x/manifest.json').write_text(json.dumps([
                dict(name='PEPE',file='emote.webp',sourceSize=[2,2],size=[8,8]),
            ]),encoding='utf8')
            (root/'avatar-4x/emote.webp').write_bytes(b'avatar')
            (root/'control.html').write_text(''.join(
                f'<div id="{key}"></div>' for key in ('cutwarm','cutlobby','pg-auditorium','sp-pick')
            ),encoding='utf8')
            allowlist=root/'supported-servers.json'
            server=root/'standby-server.js'
            allowlist.write_text(json.dumps([digest(server)]),encoding='utf8')
            revision=b'fa0123456789ab\n'
            with (patch.dict('sandbox_target.TARGETS',next=root),
                  patch('sandbox_target.TOOLS',root),
                  patch('sandbox_target.git',side_effect=[revision,b'',b'',b'']*3),
                  patch('driver.fixture_source') as fixture):
                data=identify('next')
                self.assertIn('roxy3d/three/p63/lobby.glb',data['assets'])
                self.assertTrue(data['build'].startswith('fa01234567-'))
                fixture.assert_called_once_with('fixture',12,42)
                (root/'control.html').write_bytes((root/'control.html').read_bytes()+b'\n')
                with self.assertRaisesRegex(ValueError,'Candidate changed'):
                    identify('next',data['build'])
                server.write_bytes(b'changed server')
                with self.assertRaisesRegex(ValueError,'Unknown server SHA-256'):
                    identify('next')

if __name__=='__main__':unittest.main()
