"""Take a read-only snapshot of Cinema Next into a separate local QA checkout."""

import argparse
import contextlib
import datetime
import json
import os
import shutil
import subprocess
import uuid
from pathlib import Path

from isolation import DEFAULT_TARGET, SOURCE, Lease, PORTS, STAGE, TARGETS, available, validate_workspace, check_movie
from sandbox_target import avatar_paths, checked, git, manifest_paths, names, preflight, private_media_paths


def excluded(relative,private):
    parts = relative.lower().split('/')
    if parts[0] in {'.git', 'cinema-tools', 'cache', 'audit', 'backup', 'backups'}:
        return True
    if parts[:2] == ['local-carryover', 'media']:
        return True
    if parts[0] == '.private' and relative not in private:
        return True
    return False


def inventory(root):
    tracked = names(git(root, 'ls-files', '-z', '--cached'))
    untracked = names(git(root, 'ls-files', '-z', '--others', '--exclude-standard'))
    media = manifest_paths(root)
    permitted_private_media = set(media['scores'] + media['clips'])
    private = private_media_paths(root)
    result = {}
    for relative in sorted(tracked | untracked | permitted_private_media | avatar_paths(root) | private):
        if excluded(relative,private):
            continue
        file = checked(root, relative)
        if file.is_file():
            st = file.stat()
            result[relative] = st.st_size, st.st_mtime_ns, st.st_ctime_ns
    return result


def snapshot(name):
    source = SOURCE.absolute()
    if source.resolve() != source or not (source / '.git').exists():
        raise ValueError('Missing or redirected Cinema source: ' + str(source))
    if checked(source, '.git').resolve() != source / '.git':
        raise ValueError('Redirected Cinema Git metadata: ' + str(source))
    checkout = Path(git(source, 'rev-parse', '--show-toplevel').decode().strip()).resolve()
    if checkout != source:
        raise ValueError(f'Expected the root of the Cinema Git checkout at {source}')
    validate_workspace()
    dest = TARGETS[name]
    if dest.resolve() != dest or (dest.exists() and not dest.is_dir()):
        raise ValueError('Redirected QA staging directory')
    STAGE.mkdir(parents=True, exist_ok=True)
    session = 'staging-' + uuid.uuid4().hex[:10]
    with contextlib.ExitStack() as stack:
        for lock in ('gpu', *(str(port) for port in PORTS)):
            stack.enter_context(Lease(lock, session, 'snapshot'))
        if not all(available(port) for port in PORTS):
            raise ValueError('A Next QA port is occupied. Wait for the owned run to close.')
        revision = git(source, 'rev-parse', 'HEAD').decode().strip()
        files = inventory(source)
        partial = STAGE / session
        subprocess.run(['git', 'clone', '--no-hardlinks', '--no-checkout', '--quiet', str(source), str(partial)],
                       check=True)
        git(partial, 'remote', 'remove', 'origin')
        git(partial, 'update-ref', '--no-deref', 'HEAD', revision)
        git(partial, 'read-tree', revision)
        for relative in files:
            target = checked(partial, relative)
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(checked(source, relative), target)
        # The QA worktree omits the tooling and local-only integrations. Keep Git
        # from reporting deliberately omitted files as event edits.
        private = private_media_paths(source)
        omitted = sorted(name for name in names(git(partial, 'ls-files', '-z')) if excluded(name, private))
        if omitted:
            subprocess.run(['git', 'update-index', '--skip-worktree', '-z', '--stdin'],
                           cwd=partial, check=True, input=('\0'.join(omitted)+'\0').encode())
        # Populate the stat cache once. Candidate edits legitimately return 1.
        refresh = subprocess.run(['git','update-index','-q','--refresh'],cwd=partial)
        if refresh.returncode not in (0,1):
            refresh.check_returncode()
        if git(source, 'rev-parse', 'HEAD').decode().strip() != revision or inventory(source) != files:
            raise ValueError(f'Candidate changed during staging. Partial snapshot retained at {partial}.')
        old = None
        if dest.exists():
            stamp = datetime.datetime.now(datetime.UTC).strftime('%Y%m%d-%H%M%S')
            old = STAGE / f'{name}-previous-{stamp}-{session[-5:]}'
            os.rename(dest, old)
        installed = False
        try:
            os.rename(partial, dest)
            installed = True
            result = preflight(name)
        except BaseException:
            if installed:
                os.rename(dest, partial)
            if old:
                os.rename(old, dest)
            raise
        return dict(target=name, root=str(dest), build=result['build'], revision=revision,
                    fileCount=len(files), media=result['media'], formerSnapshot=str(old) if old else None)


def command(argv):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--target', choices=TARGETS, default=DEFAULT_TARGET)
    args = parser.parse_args(argv)
    check_movie()
    print(json.dumps(snapshot(args.target), indent=2))
    return 0
