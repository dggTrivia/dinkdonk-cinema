"""Identify an isolated Cinema Next snapshot and its materialized assets."""

import hashlib
import json
import shutil
import stat
import subprocess
from pathlib import Path

from isolation import WORKSPACE, PORTS, TARGETS, available, validate_workspace

SCENARIOS = ('room-tour', 'audience', 'controls', 'environment', 'inspect', 'models')
TOOLS = Path(__file__).parent
REQUIRED = (
    'standby-server.js', 'control.html', 'cinema-3d.html', 'dinkdonk.js',
    'shared/room.js', 'shared/settings.js', 'shared/three-aud-life.js',
    'shared/three-model.js', 'shared/core.js', 'shared/event-manager.js',
    'shared/local-scores.json', 'shared/local-clips.json', 'shared/review-silence.webm',
    'shared/review-clip.mp4', 'roxy3d/three/p63/lobby.glb', 'avatar-4x/manifest.json',
)
PRIVATE_OVERRIDES = ('shared/horizon-tv.webm', 'special-events/tunnel/plate.mp4')
PUBLIC_MEDIA = ('shared/review-silence.webm', 'shared/review-clip.mp4', *PRIVATE_OVERRIDES)


def digest(file):
    with file.open('rb') as fp:
        return hashlib.file_digest(fp, 'sha256').hexdigest()


def git(root, *args):
    return subprocess.check_output(['git', '--no-optional-locks', *args], cwd=root)


def names(raw):
    return {name for name in raw.decode().split('\0') if name}


def checked(root, relative):
    if not isinstance(relative, str) or '\\' in relative or ':' in relative:
        raise ValueError(f'Invalid snapshot path: {relative}')
    if any(part in ('', '.', '..') or part.endswith((' ', '.')) for part in relative.split('/')):
        raise ValueError(f'Invalid snapshot path: {relative}')
    file = root / relative
    if not file.absolute().is_relative_to(root) or not file.resolve().is_relative_to(root):
        raise ValueError(f'Path outside snapshot: {relative}')
    for part in (file, *file.parents):
        if part == root:
            break
        if part.is_symlink() or (part.exists() and
                               getattr(part.lstat(), 'st_file_attributes', 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT):
            raise ValueError(f'Redirected snapshot input: {relative}')
    return file


def manifest_paths(root):
    lists = {}
    for kind in ('scores', 'clips'):
        file = checked(root, f'shared/local-{kind}.json')
        entries = json.loads(file.read_text(encoding='utf8'))
        if not isinstance(entries, list):
            raise ValueError(f'Invalid {kind} media list')
        for name in entries:
            checked(root, name)
            if name.split('/')[0].lower() in {'.git', '.private', 'cinema-tools'}:
                raise ValueError(f'Invalid {kind} media path: {name}')
        lists[kind] = tuple(entries)
    return lists


def avatar_paths(root):
    manifest = checked(root, 'avatar-4x/manifest.json')
    entries = json.loads(manifest.read_text(encoding='utf8'))
    if not entries:
        raise ValueError('Empty avatar manifest')
    paths = {'avatar-4x/manifest.json'}
    for entry in entries:
        if entry['size'] != [value * 4 for value in entry['sourceSize']]:
            raise ValueError('Invalid avatar scale for ' + entry['name'])
        relative = 'avatar-4x/' + entry['file']
        image = checked(root, relative)
        if not image.is_file():
            raise ValueError('Missing avatar ' + relative)
        paths.add(relative)
        poster = image.with_suffix('.poster.png')
        if poster.is_file():
            paths.add(poster.relative_to(root).as_posix())
    return paths


def private_media_paths(root):
    manifest = checked(root, '.private/media.json')
    originals = {f'.private/originals/{name}' for name in PRIVATE_OVERRIDES}
    if manifest.is_file():
        return {'.private/media.json', *originals}
    return {name for name in originals if checked(root, name).is_file()}


def verify_build(build, expected):
    if expected and build != expected:
        raise ValueError(f'Candidate changed. Expected {expected}, found {build}. Recheck the snapshot.')


def identify(name, expected=None):
    validate_workspace()
    root = TARGETS[name]
    if root.resolve() != root.absolute() or not (root / '.git').is_dir():
        raise ValueError(f'Missing or redirected snapshot at {root}. Run cinema.py stage --target {name}.')
    rev = git(root, 'rev-parse', 'HEAD').decode().strip()
    changed = names(git(root, 'ls-files', '-z', '-m', '-d', '-o', '--exclude-standard'))
    changed |= names(git(root, 'diff', '--cached', '--no-renames', '--name-only', '-z', 'HEAD'))
    media = manifest_paths(root)
    media_paths = set(media['scores'] + media['clips'])
    lfs = set(git(root, 'lfs', 'ls-files', '--name-only').decode().splitlines())
    assets = {}
    private_paths = private_media_paths(root)
    required = set(REQUIRED) | set(PUBLIC_MEDIA)
    for relative in sorted(required | changed | avatar_paths(root) | media_paths | lfs | private_paths):
        file = checked(root, relative)
        if relative in required or relative in lfs:
            if not file.is_file():
                raise ValueError('Missing ' + relative)
        if file.is_file() and (relative in lfs or relative in media_paths or
                               relative in PUBLIC_MEDIA or relative in private_paths):
            with file.open('rb') as fp:
                prefix = fp.read(42)
                if not prefix:
                    raise ValueError('Empty media or asset: ' + relative)
                if prefix.startswith(b'version https://git-lfs.github.com/spec/'):
                    raise ValueError('LFS object not materialized: ' + relative)
        assets[relative] = digest(file) if file.is_file() else None
    supported = json.loads((TOOLS / 'supported-servers.json').read_text(encoding='utf8'))
    server = (root / 'standby-server.js').read_bytes()
    normalized_hash = hashlib.sha256(server.replace(b'\r\n', b'\n')).hexdigest()
    if assets['standby-server.js'] not in supported and normalized_hash not in supported:
        raise ValueError('Unknown server SHA-256 ' + assets['standby-server.js'] + '. Review the isolation adapter first.')
    from driver import fixture_source
    fixture_source((root / 'shared/three-aud-life.js').read_text(encoding='utf8'), 12, 42)
    control = (root / 'control.html').read_text(encoding='utf8')
    for key in ('cutwarm', 'cutlobby', 'pg-auditorium', 'sp-pick'):
        if f'id="{key}"' not in control:
            raise ValueError('Missing panel control ' + key)
    fingerprint = hashlib.sha256(json.dumps(assets, sort_keys=True).encode()).hexdigest()
    build = rev[:10] + '-' + fingerprint[:12]
    verify_build(build, expected)
    missing = sorted(name for name in media_paths if assets[name] is None)
    if '.private/media.json' in private_paths:
        pinned = json.loads((root / '.private/media.json').read_text(encoding='utf8'))
        for media_name in sorted(media_paths | set(PRIVATE_OVERRIDES)):
            file = f'.private/originals/{media_name}' if media_name in PRIVATE_OVERRIDES else media_name
            if assets[file] is None or assets[file] != pinned.get(media_name):
                raise ValueError('Private source media missing or hash mismatch: ' + media_name)
        media_paths.update(PRIVATE_OVERRIDES)
    return dict(target=name, revision=rev, build=build, diff=fingerprint, assets=assets,
                changed=sorted(changed), adapter='isolated-next', capabilities=list(SCENARIOS),
                media=dict(present=len(media_paths)-len(missing), expected=len(media_paths), missing=missing))


def preflight(name, expected=None):
    for executable in ('node', 'git', 'ffmpeg', 'ffprobe'):
        if not shutil.which(executable):
            raise ValueError('Missing ' + executable)
    if int(subprocess.check_output(['node', '-v']).decode().strip()[1:].split('.')[0]) < 24:
        raise ValueError('Node 24+ required')
    info = identify(name, expected)
    info['ports'] = {str(port): available(port) for port in PORTS}
    info['freeGiB'] = round(shutil.disk_usage(WORKSPACE).free / 2**30, 1)
    return info
