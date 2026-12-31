"""Offline tests for the external rehearsal adapter. No browser or room server."""

import copy
import shutil
import subprocess
import unittest

from driver import FIXTURE_ANCHOR, FIXTURE_SCRIPT, RehearsalError, fixture_source, status_for


class FixtureTest(unittest.TestCase):
    SEAT = 'function seatNow(m) {}'
    KISS_POOL = 'availableAudience().filter(w=>!w.labExtra).map(w=>[w.seat,w])'

    def test_fill_is_added_and_kiss_pool_accepts_only_fixture_extras(self):
        tail = f"{FIXTURE_ANCHOR}\n        break;\n      }}"
        body = f"{self.SEAT}\n{self.KISS_POOL};\n{tail}"
        adapted = fixture_source(body, 12, 42, 'edge')
        self.assertTrue(adapted.startswith(self.SEAT))
        self.assertTrue(adapted.endswith(tail))
        self.assertIn("case 'qaFixtureFill':", adapted)
        self.assertIn("case 'qaFixtureClear':", adapted)
        self.assertIn('rehearsalFixture(open, rows, 12, 42, "edge")', adapted)
        self.assertIn('seatNow({ nick, seed, emote', adapted)
        self.assertIn('actor.labExtra = actor.qaGuest = true', adapted)
        self.assertIn(self.KISS_POOL.replace('!w.labExtra', '!w.labExtra||w.qaGuest'), adapted)

    def test_changed_or_ambiguous_source_stops_the_fixture(self):
        for source in ('new handler', self.SEAT + FIXTURE_ANCHOR * 2):
            with self.subTest(source=source), self.assertRaisesRegex(RehearsalError, 'seating adapter changed'):
                fixture_source(source, 12, 42)
        with self.assertRaisesRegex(RehearsalError, 'Kiss Cam guest filter'):
            fixture_source(self.SEAT + FIXTURE_ANCHOR, 12, 42)

    @unittest.skipUnless(shutil.which('node'), 'The offline fixture script requires Node.js.')
    def test_seeded_fixture_keeps_real_seats_and_emotes(self):
        script = FIXTURE_SCRIPT.read_text(encoding='utf-8') + """
        import assert from 'node:assert/strict';
        const rows = [{name: 'B'}, {name: 'C'}];
        const open = rows.flatMap((row, v) => Array.from({length: 15}, (_, u) => ({
          j: v * 15 + u, seat: {row, u, v},
        })));
        const sample = rehearsalFixture(open, rows, 12, 42, 'standard');
        assert.deepEqual(sample, rehearsalFixture(open, rows, 12, 42, 'standard'));
        assert.notDeepEqual(sample, rehearsalFixture(open, rows, 12, 43, 'standard'));
        assert.equal(sample.length, 12);
        assert.equal(new Set(sample.map(x => x.seed)).size, 12);
        assert.equal(new Set(sample.map(x => x.emote)).size, 6);
        assert(sample.every(x => x.seat === open[x.j].seat && x.seat.row === rows[1]));
        assert.equal(rehearsalFixture(open, rows, 2, 42, 'edge')[0].seat.u, 0);
        assert.deepEqual(rehearsalFixture(open, rows, 0, 42, 'standard'), []);
        assert.equal(rehearsalFixture(open, rows, 30, 42, 'standard').length, 30);
        """
        completed = subprocess.run(['node', '--input-type=module'], input=script, text=True,
                                   capture_output=True, timeout=10)
        self.assertEqual(completed.returncode, 0, completed.stderr)


class StatusTest(unittest.TestCase):
    def setUp(self):
        self.result = {'schema': 1, 'session': 's1', 'run': 'r2', 'build': 'base+diff', 'event': 'kiss'}
        self.viewer = {'atMs': 9000, 'room': 'aud', 'state': {'preload': {'state': 'idle'}}, 'timing': {}}
        self.panel = {'canRun': True}
        self.host = {'world': {'id': 'renderer'}, 'ts': 8000, 'agents': {'phase': 'seating'}}
        self.tokens = {'owned-request'}

    def status(self):
        return status_for(self.result, self.viewer, self.panel, self.host, self.tokens, None)

    def active(self, request='owned-request', state='playing', note='Playing'):
        self.viewer['state'] = {'preload': {'state': state, 'request': request}, 'active': True, 'note': note}
        self.viewer['timing'] = {'elapsed': 7, 'duration': 20}
        self.panel['canRun'] = False

    def test_owned_playing_reports_time_and_stop(self):
        self.active()
        result = self.status()
        self.assertEqual((result['state'], result['reason'], result['owned']), ('playing', 'EVENT_PLAYING', True))
        self.assertEqual(result['remainingSec'], 13)
        self.assertEqual(result['actions'], ['stop'])

    def test_foreign_playing_never_suggests_stop(self):
        self.active(request='foreign-request')
        self.assertEqual(self.status()['reason'], 'FOREIGN_REQUEST')
        self.assertEqual(self.status()['actions'], [])

    def test_fading_disables_second_stop(self):
        self.active(note='Fading out…')
        self.assertEqual(self.status()['reason'], 'EVENT_FADING')
        self.assertEqual(self.status()['actions'], [])

    def test_prepare_cancel_only_for_owned_idle_lease(self):
        self.viewer['state']['preload'] = {'state': 'preparing', 'request': 'owned-request'}
        self.assertEqual(self.status()['actions'], ['cancel'])
        self.viewer['state']['preload']['request'] = 'foreign-request'
        self.assertEqual(self.status()['reason'], 'FOREIGN_PRELOAD')
        self.assertEqual(self.status()['actions'], [])

    def test_host_pending_and_cleanup_remain_distinct_from_renderer_idle(self):
        self.panel.update(pending=True, canRun=False)
        self.assertEqual(self.status()['reason'], 'HOST_PENDING')
        self.panel.update(stopping=True, stopVisible=True)
        self.assertEqual(self.status()['reason'], 'EVENT_CLEANUP')

    def test_heist_supports_dim_without_changing_other_events(self):
        self.host['agents']['phase'] = 'dim'
        self.assertEqual(self.status()['reason'], 'WRONG_PHASE')
        self.result['event'] = 'heist'
        self.assertEqual(self.status()['reason'], 'IDLE')

    def test_applicable_blocks_preserve_the_observed_viewer_state(self):
        base_host = copy.deepcopy(self.host)
        base_viewer = copy.deepcopy(self.viewer)
        cases = [
            ('VIEWER_MISSING', {}, {}, {}),
            ('STALE_ACK', {'ts': 100}, {}, {}),
            ('WRONG_ROOM', {}, {'room': 'lobby'}, {}),
            ('ROOM_BLOCKED', {}, {}, {'roomBlocked': 'Wait for repairs to finish'}),
            ('NO_ELIGIBLE_CAST', {}, {}, {'canRun': False, 'hint': 'Needs two seated guests'}),
            ('ROOM_BUSY', {}, {}, {'canRun': False, 'hint': 'Wait for camera move'}),
            ('UNKNOWN_BLOCK', {}, {}, {'canRun': False}),
        ]
        for expected, host, viewer, panel in cases:
            with self.subTest(reason=expected):
                self.host = {} if expected == 'VIEWER_MISSING' else {**base_host, **host}
                self.viewer = {**base_viewer, **viewer}
                self.panel = {'canRun': True, **panel}
                status = self.status()
                self.assertEqual(status['reason'], expected)
                self.assertEqual(status['state'], 'idle')
                self.assertIsNone(status['remainingSec'])

    def test_asset_failure_keeps_error_detail(self):
        self.viewer['state']['preload'] = {'state': 'error', 'message': 'Could not load the prop'}
        self.assertEqual(self.status()['reason'], 'EVENT_FAILED')
        self.assertEqual(self.status()['message'], 'Could not load the prop')


if __name__ == '__main__':
    unittest.main()
