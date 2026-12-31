"""Offline tests for the V2 room acceptance checks."""

import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock

from driver import RehearsalError
from sandbox_room import SandboxRoom, event_command, paired_reports


def report(page, viewer_id='owned', ts=9500):
    return {'page': page, 'world': {'id': viewer_id}, 'ts': ts}


def fixture_result(count):
    return {'schema': 2, 'event': None, 'fixture': {'guests': count, 'seed': 42}, 'checks': {}, 'trace': []}


def room_state(count, *, room='auditorium'):
    return {'room': room, 'phase': 'seating', 'occupied': count, 'capacity': 135, 'testCount': count,
            'guests': [{'nick': f'Rehearsal{index}'} for index in range(count)], 'atMs': 10000, 'state': 'idle',
            'viewerVisible': room == 'auditorium', 'direction': None, 'destination': None,
            'lobby': {'world': {'room': 'aud' if room == 'auditorium' else 'lobby', 'visible': True}},
            'hall': {}, 'panel': {'count': count, 'fillFeedback': ''}}


class RoomReportTest(unittest.TestCase):
    def test_scene_cut_needs_matching_direct_and_server_observations(self):
        state = room_state(0)
        self.assertTrue(SandboxRoom._in_room(state, 'auditorium'))
        state['lobby']['world']['room'] = 'lobby'
        self.assertFalse(SandboxRoom._in_room(state, 'auditorium'))
        state['lobby']['world']['room'] = 'aud'
        state['destination'] = 'lobby'
        self.assertFalse(SandboxRoom._in_room(state, 'auditorium'))

    def test_reports_need_matching_viewer_and_fresh_timestamps(self):
        lobby, hall = report('lobby'), report('auditorium')
        self.assertEqual(paired_reports([lobby, hall], 10000), {'lobby': lobby, 'auditorium': hall})
        self.assertEqual(paired_reports([lobby, report('auditorium', 'foreign')], 10000), {})
        self.assertEqual(paired_reports([lobby, report('auditorium', ts=2999)], 10000), {})
        with self.assertRaisesRegex(RehearsalError, 'More than one viewer'):
            paired_reports([lobby, hall, report('lobby', 'other'), report('auditorium', 'other')], 10000)

    def test_event_start_and_prepare_are_distinct_from_fixture_and_stop(self):
        for cmd in ('labPrepare', 'labFeature', 'labKiss', 'labDig', 'runEvent'):
            with self.subTest(cmd=cmd):
                self.assertTrue(event_command({'cmd': cmd}))
        self.assertTrue(event_command({'cmd': 'labAgents', 'value': 'run'}))
        self.assertFalse(event_command({'cmd': 'labAgents', 'value': 'stop'}))
        self.assertFalse(event_command({'cmd': 'qaFixtureFill'}))
        self.assertFalse(event_command({'cmd': 'qaFixtureClear'}))

    def test_preview_cover_and_room_dependencies_are_distinct_from_factory_import(self):
        room = SandboxRoom(None, None, 'http://127.0.0.1:18785', fixture_result(0))
        for path in ('/special-events/kiss/cover.webp', '/special-events/agent/cat.glb', '/special-events/kiss/event.js'):
            room._observe_request(SimpleNamespace(url=room.base + path, method='GET'))
        self.assertEqual(room.event_requests, ['/special-events/kiss/event.js'])


class RoomFlowTest(unittest.IsolatedAsyncioTestCase):
    def room(self, count):
        room = SandboxRoom(None, None, 'http://127.0.0.1:18785', fixture_result(count))
        room._sample = AsyncMock(return_value=room_state(count))
        room._click_command = AsyncMock()
        return room

    async def test_zero_still_checks_empty_seats_without_fill_request(self):
        room = self.room(0)
        await room.fill()
        room._click_command.assert_not_called()
        self.assertEqual(room.fixture['cast'], [])
        self.assertEqual(room.result['checks']['fixture_count'], 'passed')

    async def test_nonzero_fill_records_observed_cast(self):
        room = self.room(12)
        await room.fill()
        room._click_command.assert_awaited_once_with('#lab-fill', 'qaFixtureFill', page='auditorium')
        self.assertEqual(len(room.fixture['cast']), 12)

    async def test_capacity_violation_sends_no_command(self):
        room = self.room(136)
        with self.assertRaisesRegex(RehearsalError, 'between zero and 135'):
            await room.fill()
        room._click_command.assert_not_called()

    async def test_signal_from_unrelated_scene_cannot_complete_return(self):
        room = self.room(0)
        with self.assertRaisesRegex(RehearsalError, 'idle lobby'):
            await room.verify()
        self.assertNotIn('no_event', room.result['checks'])


if __name__ == '__main__':
    unittest.main()
