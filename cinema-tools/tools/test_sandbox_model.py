import asyncio
import hashlib
import json
import struct
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from isolation import DEFAULT_TARGET, TARGETS
from sandbox_model import ModelInspectionError, asset_details, inspect_model


class ExportTests(unittest.TestCase):
    def test_glb_identity_uses_scene_path_and_hashes_export_bytes(self):
        gltf = {
            'asset': {'version': '2.0'},
            'scenes': [{'nodes': [0, 1]}],
            'nodes': [
                {'name': 'east', 'children': [2]},
                {'name': 'west', 'children': [3]},
                {'name': 'prop', 'mesh': 0, 'extras': {'source': 'scene prop'}},
                {'name': 'prop'},
            ],
            'meshes': [{'primitives': [{'attributes': {'POSITION': 0}}]}],
            'accessors': [{'min': [0, 0, 0], 'max': [1, 2, 1], 'count': 3}],
        }
        payload = json.dumps(gltf).encode('ascii')
        payload += b' ' * (-len(payload) % 4)
        content = struct.pack('<4sIII4s', b'glTF', 2, len(payload) + 20, len(payload), b'JSON') + payload
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / 'fixture.glb').write_bytes(content)
            request = {'decodedBytes': len(content), 'status': 200}
            detail = asset_details(root, 'fixture.glb', ['east', 'prop'], [request])
            self.assertEqual(detail['sha256'], hashlib.sha256(content).hexdigest())
            self.assertEqual(detail['node']['index'], 2)
            self.assertEqual(detail['node']['source'], 'scene prop')
            self.assertEqual(detail['node']['primitives'][0]['positionAccessor']['max'], [1, 2, 1])
            self.assertTrue(detail['matchingResourceSize'])
            other = asset_details(root, 'fixture.glb', ['west', 'prop'], [])
            self.assertEqual(other['node']['index'], 3)
            self.assertFalse(other['matchingResourceSize'])
            with self.assertRaisesRegex(ModelInspectionError, 'unique node'):
                asset_details(root, 'fixture.glb', ['prop'], [request])
            with self.assertRaisesRegex(ModelInspectionError, 'outside'):
                asset_details(root, '../fixture.glb', ['east', 'prop'], [request])


class ModelSession:
    def __init__(self):
        self.actions = []
        self.model = {'visible': True, 'source': None, 'assetPath': 'fixture.glb',
                      'exportNames': ['prop'], 'assetRequests': [],
                      'worldBounds': {'center': [1, 2, 3]}}

    async def evaluate_handle(self, script, args):
        self.actions.append('open')
        return self

    async def evaluate(self, script, arg=None):
        if 'state.model' in script:
            return self.model
        if 'state.view' in script:
            self.actions.append(arg)
            return {'name': arg}
        if 'state.displace(true)' in script:
            return {'visible': False}
        if 'state.displace' in script:
            self.actions.append('displace')
            return {'worldBounds': {'center': [1, 3, 3]}, 'offsetWorld': [0, 1, 0]}
        if 'state.restore' in script:
            self.actions.append('restore')
            return {'camera': True, 'placement': True, 'model': {'visible': True}}
        raise AssertionError(script)

    async def dispose(self):
        self.actions.append('dispose')


class InspectionTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.session = ModelSession()
        self.result = {'checks': {}, 'errors': [], 'room': 'lobby'}
        self.snaps = []
        export = patch('sandbox_model.asset_details', return_value={
            'node': {'source': None}, 'matchingResourceSize': True,
        })
        self.export = export.start()
        self.addCleanup(export.stop)

    async def snap(self, label):
        self.snaps.append(label)

    async def test_displaced_run_uses_comparable_views_and_restores(self):
        await inspect_model(self.session, self.result, self.snap, None, ['normal', 'front', 'side'], True)
        self.assertEqual(self.result['errors'], [])
        self.assertEqual(self.snaps, [
            'model-baseline', 'model-normal', 'model-front', 'model-side', 'model-restored',
        ])
        self.assertEqual(self.session.actions, [
            'open', 'normal', 'displace', 'normal', 'front', 'side', 'restore', 'normal', 'dispose',
        ])
        self.assertEqual(self.result['checks']['model_displacement_detected'], 'passed')
        self.assertEqual(self.result['checks']['model_normal_recovery'], 'passed')
        self.assertEqual(self.export.call_args.args[0], TARGETS[DEFAULT_TARGET])

    async def test_hidden_prop_restored(self):
        self.result['target'] = 'next-sdk'
        await inspect_model(self.session, self.result, self.snap, None, ['normal'], hide=True)
        self.assertEqual(self.result['errors'], [])
        self.assertEqual(self.result['checks']['model_hidden_detected'], 'passed')
        self.assertEqual(self.session.actions[-3:], ['restore', 'normal', 'dispose'])
        self.assertEqual(self.export.call_args.args[0], TARGETS['next-sdk'])

    async def test_capture_failure_preserves_evidence_and_restores(self):
        async def broken(label):
            await self.snap(label)
            if label == 'model-front':
                raise TimeoutError('screenshot timed out')

        await inspect_model(self.session, self.result, broken, None, ['normal', 'front'])
        self.assertEqual(self.result['checks']['model_inspection'], 'failed')
        self.assertEqual(self.result['checks']['model_camera_restored'], 'passed')
        self.assertIn('screenshot timed out', self.result['errors'][0])
        self.assertEqual(self.session.actions[-2:], ['restore', 'dispose'])

    async def test_cancelled_capture_restores_before_propagating(self):
        reached_capture = asyncio.Event()

        async def blocked(_):
            reached_capture.set()
            await asyncio.Future()

        task = asyncio.create_task(inspect_model(self.session, self.result, blocked, None, ['side']))
        await asyncio.wait_for(reached_capture.wait(), timeout=2)
        task.cancel()
        with self.assertRaises(asyncio.CancelledError):
            await task
        self.assertEqual(self.result['checks']['model_inspection'], 'blocked')
        self.assertEqual(self.result['checks']['model_placement_restored'], 'passed')
        self.assertEqual(self.session.actions[-2:], ['restore', 'dispose'])


if __name__ == '__main__':
    unittest.main()
