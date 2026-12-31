import contextlib
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import isolation
import stage_candidate
from sandbox_target import manifest_paths


class Staging(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.parent = Path(folder.name).resolve()
        self.source = self.parent / 'source'
        self.source.mkdir()
        self.git('init', '--quiet')
        self.write('shared/local-scores.json', '["shared/local-score.webm"]')
        self.write('shared/local-clips.json', '[]')
        self.write('avatar-4x/manifest.json',
                   '[{"name":"Test","file":"test.png","sourceSize":[1,1],"size":[4,4]}]')
        self.write('avatar-4x/test.png', 'fixture')
        self.write('.gitignore', '.private/\n/shared/local-score.webm\n')
        self.write('cinema-tools/example.py', 'fixture')
        self.write('runtime.js', 'tracked')
        self.git('add', '.')
        self.git('-c', 'user.name=Tester', '-c', 'user.email=tester@example.invalid',
                 'commit', '--quiet', '-m', 'Fixture')

    def git(self, *args):
        return subprocess.check_output(['git', *args], cwd=self.source)

    def write(self, relative, content):
        target = self.source / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(content, encoding='utf8')

    def test_inventory_filters_private_inputs_and_tooling(self):
        self.write('.private/media.json', '{}')
        self.write('.private/unrelated.webm', 'private')
        self.write('.private/originals/shared/horizon-tv.webm', 'authorized')
        self.write('shared/local-score.webm', 'authorized')
        self.write('local-carryover/media/test.mp4', 'private')
        self.write('candidate.js', 'local edit')
        self.git('add', '-f', '.private/unrelated.webm')
        files = stage_candidate.inventory(self.source)
        self.assertIn('.private/media.json', files)
        self.assertIn('.private/originals/shared/horizon-tv.webm', files)
        self.assertIn('shared/local-score.webm', files)
        self.assertIn('candidate.js', files)
        self.assertNotIn('cinema-tools/example.py', files)
        self.assertNotIn('local-carryover/media/test.mp4', files)
        self.assertNotIn('.private/unrelated.webm', files)

    def test_media_list_cannot_authorize_private_or_redirected_path(self):
        for relative in ('.private/unrelated.webm', 'shared/../other.webm', 'cinema-tools/file.webm'):
            with self.subTest(relative=relative):
                self.write('shared/local-scores.json', f'["{relative}"]')
                with self.assertRaises(ValueError):
                    manifest_paths(self.source)

    def test_workspace_is_separate(self):
        for home in (self.source, self.source / 'nested', self.source.parent):
            with self.subTest(home=home), patch.multiple(isolation, SOURCE=self.source, WORKSPACE=home):
                with self.assertRaisesRegex(ValueError, 'separate'):
                    isolation.validate_workspace()

    def test_linked_worktree_can_be_snapshotted_and_failed_restage_restores_it(self):
        worktree = self.parent / 'linked worktree'
        self.git('worktree', 'add', '--quiet', '--detach', str(worktree), 'HEAD')
        self.source = worktree
        (worktree / 'runtime.js').unlink()
        self.write('shared/local-score.webm', 'authorized')
        self.write('candidate.js', 'local edit')
        self.assertTrue((worktree / '.git').is_file())
        stage = self.parent / 'work' / 'stage'
        target = stage / 'next'
        with patch.multiple(stage_candidate, SOURCE=worktree, STAGE=stage, TARGETS={'next': target},
                            Lease=lambda *_: contextlib.nullcontext(), available=lambda _: True,
                            preflight=lambda _: {'build': 'example', 'media': {}}):
            result = stage_candidate.snapshot('next')
            self.assertEqual(result['revision'], self.git('rev-parse', 'HEAD').decode().strip())
            self.assertEqual((target / 'candidate.js').read_text(encoding='utf8'), 'local edit')
            self.assertEqual((target / 'shared/local-score.webm').read_text(encoding='utf8'), 'authorized')
            self.assertFalse((target / 'cinema-tools').exists())
            deleted = subprocess.check_output(['git','ls-files','-d'],cwd=target,text=True).splitlines()
            self.assertEqual(deleted, ['runtime.js'])
            self.write('candidate.js', 'later edit')
            with patch.object(stage_candidate, 'preflight', side_effect=ValueError('preflight failed')):
                with self.assertRaisesRegex(ValueError, 'preflight failed'):
                    stage_candidate.snapshot('next')
            self.assertEqual((target / 'candidate.js').read_text(encoding='utf8'), 'local edit')
            self.assertEqual((worktree / 'candidate.js').read_text(encoding='utf8'), 'later edit')


if __name__ == '__main__':
    unittest.main()
