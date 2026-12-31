"""Inspect exported room meshes in an owned, idle Cinema Next viewer."""

import asyncio
import hashlib
import json
import struct
from pathlib import Path

from isolation import DEFAULT_TARGET, PORTS, TARGETS


SCRIPT = Path(__file__).with_name('sandbox-model.js')
VIEWS = {'normal', 'front', 'side'}


class ModelInspectionError(RuntimeError):
    pass


def asset_details(root, relative_path, names, requests):
    """Tie a renderer node path to its GLB node and hash the exact checkout file."""
    path = (root / relative_path).resolve()
    if not path.is_relative_to(root.resolve()) or path.suffix.lower() != '.glb':
        raise ModelInspectionError('Model export path is outside the selected checkout')
    with path.open('rb') as file:
        header = file.read(20)
        if len(header) != 20:
            raise ModelInspectionError('Model export has an incomplete GLB header')
        magic, version, total, chunk_size, chunk_type = struct.unpack('<4sIII4s', header)
        size = path.stat().st_size
        if magic != b'glTF' or version != 2 or chunk_type != b'JSON' or total != size or chunk_size > size - 20:
            raise ModelInspectionError('Model export is not a complete GLB 2.0 file')
        metadata = json.loads(file.read(chunk_size))
        file.seek(0)
        sha256 = hashlib.file_digest(file, 'sha256').hexdigest()

    nodes = metadata['nodes']
    scene = metadata['scenes'][metadata.get('scene', 0)]
    candidates = scene.get('nodes', [])
    for name in names:
        matches = [index for index in candidates if nodes[index].get('name', '') == name]
        candidates = [child for index in matches for child in nodes[index].get('children', [])]
    if not names or len(matches) != 1:
        raise ModelInspectionError('Runtime scene path does not identify a unique node in ' + relative_path)
    index = matches[0]
    node = nodes[index]
    exported = {
        'index': index,
        'name': node.get('name'),
        'source': node.get('extras', {}).get('source'),
        'transform': {key: node[key] for key in ('translation', 'rotation', 'scale', 'matrix') if key in node},
        'primitives': [],
    }
    mesh_id = node.get('mesh')
    if mesh_id is not None:
        accessors = metadata.get('accessors', [])
        materials = metadata.get('materials', [])
        for item in metadata['meshes'][mesh_id]['primitives']:
            position = accessors[item['attributes']['POSITION']]
            material = materials[item['material']] if 'material' in item else {}
            exported['primitives'].append({
                'positionAccessor': {key: position[key] for key in ('min', 'max', 'count', 'componentType')
                                     if key in position},
                'normals': 'NORMAL' in item['attributes'],
                'material': material.get('name'),
                'alphaMode': material.get('alphaMode', 'OPAQUE'),
                'mode': item.get('mode', 4),
            })
    observed = any(request['decodedBytes'] == size and request['status'] in (None, 200, 304)
                   for request in requests)
    return {
        'path': relative_path, 'sha256': sha256, 'bytes': size,
        'generator': metadata['asset'].get('generator'),
        'animations': [animation.get('name') for animation in metadata.get('animations', [])
                       if any(channel['target'].get('node') == index for channel in animation['channels'])],
        'node': exported, 'runtimeRequests': requests, 'matchingResourceSize': observed,
    }


async def list_models(viewer):
    """Return the current room's inspectable scene paths as a JSON-compatible list."""
    return await viewer.evaluate(SCRIPT.read_text(encoding='utf-8'), {'operation': 'list'})


async def inspect_model(viewer, result, snap, object_name, views, displace=False, hide=False):
    """Capture and restore a production renderer scene without modifying any asset."""
    checks = result['checks']
    if not views or any(view not in VIEWS for view in views) or len(set(views)) != len(views):
        raise ValueError('Model views must be one or more of normal, front and side without duplicates')
    frames = result['modelViews'] = {}
    session = None
    restored = False

    async def view_frame(name, slug):
        frames[slug] = await session.evaluate('(state, name) => state.view(name)', name)
        await snap(slug)

    async def restore():
        state = await session.evaluate('state => state.restore()')
        checks['model_camera_restored'] = 'passed' if state['camera'] else 'failed'
        checks['model_placement_restored'] = 'passed' if state['placement'] else 'failed'
        result['model']['restored'] = state['model']
        result['model']['restoreCamera'] = {'mismatches': state.get('cameraMismatches', []),
                                            'originalDrawRestored': state.get('originalDrawRestored')}
        if not state['camera'] or not state['placement']:
            raise ModelInspectionError('Temporary model or camera state could not be verified as restored')

    try:
        session = await viewer.evaluate_handle(SCRIPT.read_text(encoding='utf-8'), {
            'operation': 'inspect', 'objectName': object_name, 'room': result.get('room'), 'ports': PORTS,
        })
        model = await session.evaluate('state => state.model')
        result['model'] = model
        checks['model_found'] = 'passed'
        if not model['visible']:
            raise ModelInspectionError('The selected node is hidden in the requested room')
        asset = await asyncio.to_thread(asset_details, TARGETS[result.get('target', DEFAULT_TARGET)],
                                        model['assetPath'], model['exportNames'], model['assetRequests'])
        model['asset'] = asset
        if asset['node']['source'] and asset['node']['source'] != model['source']:
            raise ModelInspectionError('The runtime source label differs from the GLB node')
        checks['model_export'] = 'passed' if asset['matchingResourceSize'] else 'untested'
        if hide:
            await view_frame('normal', 'model-baseline')
            model['hidden'] = await session.evaluate('state => state.displace(true)')
            if model['hidden']['visible']:
                raise ModelInspectionError('The temporary removal did not hide the model')
            checks['model_hidden_detected'] = 'passed'
        elif displace:
            await view_frame('normal', 'model-baseline')
            model['displaced'] = await session.evaluate('state => state.displace()')
            before = model['worldBounds']['center']
            after = model['displaced']['worldBounds']['center']
            delta = model['displaced']['offsetWorld']
            matches = all(abs((end - start) - move) < 1e-6 for start, end, move in zip(before, after, delta))
            checks['model_displacement_detected'] = 'passed' if matches else 'failed'
            if not matches:
                raise ModelInspectionError('Observed model bounds did not move by the injected displacement')
        for name in views:
            await view_frame(name, 'model-' + name)
        await restore()
        restored = True
        await view_frame('normal', 'model-restored')
        checks['model_normal_recovery'] = 'passed'
        checks['model_inspection'] = 'passed'
    except asyncio.CancelledError:
        checks['model_inspection'] = 'blocked'
        raise
    except Exception as exc:
        checks['model_inspection'] = 'failed'
        if 'model' not in result:
            checks['model_found'] = 'failed'
        result['modelError'] = str(exc)
        result['errors'].append('Model inspection: ' + str(exc))
    finally:
        if session is not None:
            try:
                if not restored and 'model' in result:
                    await asyncio.wait_for(restore(), timeout=6)
            except Exception as exc:
                checks['model_cleanup'] = 'failed'
                result['errors'].append('Model inspection cleanup: ' + str(exc))
            finally:
                await session.dispose()
