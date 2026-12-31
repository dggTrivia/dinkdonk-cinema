"""Drive Cinema Next through its dashboard controls."""

import asyncio
import math
import time
from urllib.parse import urlsplit

from driver import RehearsalError, VIEWER_PROBE, authenticate_room, install_fixture, install_panel_fixture, open_room_pages


PANEL_ROOM = """() => {
    const get = id => document.getElementById(id);
    return {tab: get('page')?.value, phase: document.querySelector('[data-phase].on')?.dataset.phase,
        view: get('worldstate')?.textContent, count: Number(get('lab-count')?.textContent),
        fillFeedback: get('lab-feedback')?.textContent,
        returnDisabled: get('cutlobby')?.disabled, auditoriumDisabled: get('cutwarm')?.disabled};
}"""
WALK_POSITION = """nick => window.__threeRoom?.hall?.win?.__audWalkStats?.who()
    .find(row => row[0] === nick)?.slice(1) ?? null"""
LOBBY_POSITION = 'nick => window.__quakePeople?.().find(row => row[0] === nick)?.slice(1) ?? null'
ROOMS = {'lobby': 'lobby', 'aud': 'auditorium'}
ARRIVAL = 'qa_sandbox_guest'
LOBBY_INTERIOR = {'ticket line', 'buying a ticket', 'snack bar', 'usher gate', 'restroom', 'claw machine',
                  'jukebox', 'bench', 'talking to the janitor', 'chatting', 'corridor', 'lobby'}
ROOM_DEPENDENCIES = {'/special-events/tunnel/cast.js', '/special-events/agent/cat.js', '/special-events/agent/cat.glb'}


def event_command(command):
    return command.get('cmd') in {'labPrepare', 'labFeature', 'labKiss', 'labDig', 'runEvent', 'gag'} or (
        command.get('cmd') == 'labAgents' and command.get('value') == 'run')


def paired_reports(screens, now):
    """Use only a fresh lobby and auditorium pair from the same viewer."""
    reports = {}
    for screen in screens:
        page = screen.get('page')
        screen_id = (screen.get('world') or {}).get('id')
        if page in ROOMS.values() and screen_id and 0 <= now - screen.get('ts', 0) <= 7000:
            reports.setdefault(screen_id, {})[page] = screen
    pairs = [pair for pair in reports.values() if len(pair) == 2]
    if len(pairs) > 1:
        raise RehearsalError('More than one viewer reported both rooms in the owned session.')
    return pairs[0] if pairs else {}


class SandboxRoom:
    def __init__(self, panel, viewer, base, result):
        self.panel = panel
        self.viewer = viewer
        self.base = base
        self.result = result
        self.fixture = result['fixture']
        self.commands = result.setdefault('hostCommands', [])
        self.acks = result.setdefault('acknowledgements', [])
        self.event_requests = result.setdefault('eventRequests', [])
        self.event_commands = result.setdefault('eventCommands', [])
        self.screens = []
        self.last = {}

    def _is_command(self, request):
        return request.url == self.base + '/ctl/cmd' and request.method == 'POST'

    def _observe_request(self, request, *, panel=False):
        path = urlsplit(request.url).path
        if path.startswith('/special-events/') and not path.endswith('/cover.webp') and path not in ROOM_DEPENDENCIES:
            self.event_requests.append(path)
        if self._is_command(request):
            command = request.post_data_json
            if panel:
                self.commands.append(command)
            if event_command(command):
                self.event_commands.append(command)

    async def _panel_response(self, response):
        if response.url == self.base + '/ctl/state' and response.request.method == 'GET' and response.ok:
            try:
                self.screens = (await response.json()).get('screens', [])
            except Exception:
                pass  # Freshness expires even if a state poll fails.

    async def _sample(self):
        view, panel = await asyncio.gather(self.viewer.evaluate(VIEWER_PROBE), self.panel.evaluate(PANEL_ROOM))
        reports = paired_reports(self.screens, view['atMs'])
        lobby, hall = reports.get('lobby', {}), reports.get('auditorium', {})
        agents = hall.get('agents') or {}
        state = view.get('state') or {}
        preload = (state.get('preload') or {}).get('state')
        timed = any((report.get('timedShow') or {}).get('event') for report in reports.values())
        if self.event_requests or self.event_commands or state.get('active') or timed or preload not in (None, 'idle'):
            self.result['checks']['no_event'] = 'failed'
            raise RehearsalError(f'Unexpected event activity in the room sandbox (preload {preload}).')
        if view.get('contextLost'):
            raise RehearsalError('The sandbox viewer lost its WebGL context.')
        self.last = {
            'room': ROOMS.get(view['room']), 'phase': agents.get('phase'), 'occupied': agents.get('occupied'),
            'capacity': agents.get('capacity'), 'testCount': agents.get('testCount'), 'guests': view['cast'],
            'viewerVisible': view['visible'], 'destination': view['destination'], 'direction': view['direction'],
            'state': preload, 'atMs': view['atMs'], 'panel': panel, 'lobby': lobby, 'hall': hall,
        }
        return self.last

    async def _wait(self, description, predicate, timeout=25):
        deadline = time.monotonic() + timeout
        while (remaining := deadline - time.monotonic()) > 0:
            try:
                state = await asyncio.wait_for(self._sample(), timeout=remaining)
            except TimeoutError:
                break
            if predicate(state):
                return state
            await asyncio.sleep(min(.15, max(0, deadline - time.monotonic())))
        detail = {key: self.last.get(key) for key in ('room', 'phase', 'occupied', 'testCount', 'panel')}
        raise RehearsalError(f'{description} was not observed within {timeout:g}s. Last observation {detail}.')

    @staticmethod
    def _in_room(state, room):
        wire_room = 'aud' if room == 'auditorium' else 'lobby'
        world = state['lobby'].get('world') or {}
        return (state['room'] == room and state['viewerVisible'] == (room == 'auditorium')
                and not state['direction'] and not state['destination'] and world.get('room') == wire_room
                and world.get('visible') is True and not world.get('direction') and not world.get('destination'))

    async def _click(self, selector):
        await self.panel.locator(selector).click(timeout=12000, no_wait_after=True)

    async def _tab(self, room):
        await self._click(f'#pg-{room}')
        await self._wait(f'The {room} control tab', lambda state: state['panel']['tab'] == room)

    async def _command(self, action, cmd, *, expected_status=200, require_screen=True, **fields):
        def match(response):
            if not self._is_command(response.request):
                return False
            command = response.request.post_data_json
            return command.get('cmd') == cmd and all(command.get(key) == value for key, value in fields.items())

        try:
            async with self.panel.expect_response(match, timeout=18000) as response_info:
                await action()
            response = await response_info.value
            payload = await response.json()
        except Exception as error:
            raise RehearsalError(f'The dashboard action {cmd} did not return its expected response. {error}') from error
        command = response.request.post_data_json
        ack = {'command': cmd, 'httpStatus': response.status, 'screens': payload.get('screens'),
               'error': payload.get('error'), 'atMs': time.time_ns() // 1_000_000,
               'page': command.get('page'), 'response': payload}
        if command.get('request'):
            ack['request'] = command['request']
        self.acks.append(ack)
        if response.status != expected_status or (require_screen and not ack['screens']):
            raise RehearsalError(f'{cmd} was rejected or reached no screens. Acknowledgement {ack}.')
        return payload

    async def _click_command(self, selector, cmd, **fields):
        return await self._command(lambda: self._click(selector), cmd, **fields)

    def _record(self, check, state, **details):
        self.result['checks'][check] = 'passed'
        self.result['trace'].append({
            'action': check, **{key: state[key] for key in ('atMs', 'room', 'phase', 'occupied', 'testCount', 'state')},
            **details,
        })

    async def observe(self):
        state = await self._sample()
        guests = state['guests'] + ([arrival] if (arrival := self._guest(state['hall'])) else [])
        return {key: state[key] for key in ('room', 'phase', 'occupied', 'capacity', 'testCount')} | {'guests': guests}

    async def boot(self):
        if self.result.get('schema') != 2 or self.result.get('event') is not None:
            raise RehearsalError('Room rehearsal requires a schema 2 result without a show.')
        await authenticate_room(self.panel, self.base, self.result)
        self.panel.on('request', lambda request: self._observe_request(request, panel=True))
        self.viewer.on('request', self._observe_request)
        self.panel.on('response', self._panel_response)
        await install_fixture(self.viewer, self.base, self.fixture)
        await install_panel_fixture(self.panel, self.base)
        await open_room_pages(self.panel, self.viewer, self.base)
        state = await self._wait('Fresh reports for both rooms and an idle, ready lobby', lambda s: (
            self._in_room(s, 'lobby') and s['state'] == 'idle' and s['lobby'].get('roomReady')
            and s['hall'].get('roomReady') and s['panel']['auditoriumDisabled'] is False), timeout=95)
        self._record('lobby_ready', state)

    async def _cut(self, room, selector, cmd):
        current = 'lobby' if room == 'auditorium' else 'auditorium'
        await self._tab(current)
        if not await self.panel.locator(selector).is_visible():
            await self._tab(room)
        await self._click_command(selector, cmd, page='lobby')
        state = await self._wait(f'The viewer and room report to acknowledge the cut to {room}',
                                 lambda s: self._in_room(s, room), timeout=50)
        return state

    async def _phase(self, phase):
        await self._tab('auditorium')
        await self._click_command(f'[data-phase={phase}]', 'phase', page='auditorium', value=phase)
        return await self._wait(f'The auditorium and dashboard to acknowledge {phase}', lambda s: (
            self._in_room(s, 'auditorium') and s['phase'] == s['panel']['phase'] == phase))

    async def auditorium(self):
        state = await self._cut('auditorium', '#cutwarm', 'cut-to-cinema')
        self._record('auditorium_cut', state)
        state = await self._phase('seating')
        self._record('seating', state)

    async def fill(self):
        guests = self.fixture['guests']
        state = await self._wait('Seat capacity in the ready auditorium', lambda s: (
            self._in_room(s, 'auditorium') and s['phase'] == 'seating' and isinstance(s['capacity'], int)))
        if type(guests) is not int or not 0 <= guests <= state['capacity']:
            raise RehearsalError(f'Guest count {guests!r} must be between zero and {state["capacity"]}.')
        if guests:
            await self._click_command('#lab-fill', 'qaFixtureFill', page='auditorium')
        state = await self._wait(f'{guests} seated fixture guests in the viewer and reports', lambda s: (
            len(s['guests']) == s['testCount'] == s['occupied'] == s['panel']['count'] == guests
            and 'Filling empty seats' not in (s['panel']['fillFeedback'] or '')), timeout=40)
        self.fixture['cast'] = state['guests']
        self.fixture['method'] = 'seeded Next QA fixture using the auditorium seat allocator' if guests else 'fresh empty room'
        self._record('fixture_count', state, panelFeedback=state['panel']['fillFeedback'])

    async def lobby(self):
        state = self.last
        if state.get('room') != 'lobby':
            state = await self._cut('lobby', '#cutlobby', 'cut-to-lobby')
        await self._tab('lobby')
        state = await self._wait('The lobby return with travel controls unlocked', lambda s: (
            self._in_room(s, 'lobby') and s['panel']['auditoriumDisabled'] is False
            and s['panel']['returnDisabled'] is True))
        self._record('lobby_return', state)

    async def verify(self):
        state = await self._sample()
        if not self._in_room(state, 'lobby') or state['state'] != 'idle':
            raise RehearsalError('The room rehearsal did not end in the idle lobby.')
        self._record('no_event', state)

    async def exercise(self, name, snap):
        if name == 'room-tour':
            return
        scenarios = {'controls': self._controls, 'audience': self._audience, 'environment': self._environment}
        if name not in scenarios:
            raise RehearsalError(f'Unknown Next room scenario {name!r}.')
        await scenarios[name](snap)

    async def _ensure_queue(self):
        await self._tab('lobby')
        toggle = self.panel.locator('#queue-toggle')
        await toggle.wait_for(state='visible', timeout=12000)
        if await toggle.get_attribute('aria-pressed') != 'true':
            self.panel.once('dialog', lambda dialog: dialog.accept())
            await self._click_command('#queue-toggle', 'setting', key='queue', value=True)
        await self.panel.locator('#lobby-queue').wait_for(state='visible', timeout=20000)

    @staticmethod
    def _guest(report):
        return next((guest for guest in report.get('chatters', []) if guest.get('nick') == ARRIVAL), None)

    async def _seat_assignment(self):
        response = await self.panel.context.request.get(self.base + '/ctl/room-roster?page=auditorium',
                                                        max_redirects=0, timeout=4000)
        if not response.ok:
            raise RehearsalError(f'The room roster rejected its read-only audit with HTTP {response.status}.')
        payload = await response.json()
        return next(((entry['seed'], entry['seat']) for entry in payload['roster']
                     if entry.get('nick') == ARRIVAL and entry.get('seat')), None)

    async def _controls(self, snap):
        state = await self._phase('dim')
        self._record('dashboard_phase_changed', state)
        await self.panel.reload(wait_until='domcontentloaded', timeout=30000)
        await self._tab('auditorium')
        state = await self._wait('Pre-show displayed after dashboard reload', lambda s: (
            self._in_room(s, 'auditorium') and s['phase'] == s['panel']['phase'] == 'dim'))
        self._record('dashboard_reload', state)
        await snap('controls-reloaded', panel=True)

        await self._ensure_queue()

        details = self.panel.locator('#guest-tools details')
        await details.locator('summary').click(timeout=12000)
        await self.panel.locator('#guest-name').fill('invalid name')
        seats = self.panel.locator('#seat-choice option[value]:not([value=""])')
        await seats.first.wait_for(state='attached', timeout=12000)
        seat = await seats.first.get_attribute('value')
        await self.panel.locator('#seat-choice').select_option(seat)
        bookings = self.panel.locator('#bookings button')
        original_count = await bookings.count()
        rejected = await self._click_command('#reserve-guest', 'lobbyQueue', expected_status=400,
                                             require_screen=False, target='reserve', seat=seat)
        if not rejected.get('error'):
            raise RehearsalError('The rejected reservation did not return a validation message.')
        await self.panel.wait_for_function("text => document.querySelector('#guest-feedback')?.textContent === text",
                                           arg=rejected['error'], timeout=12000)
        if await bookings.count() != original_count:
            raise RehearsalError('The rejected reservation changed dashboard bookings.')
        self._record('dashboard_rejected', await self._sample(), message=rejected['error'])
        await snap('controls-rejected', panel=True)
        await self._phase('seating')

    async def _queue_guest(self, nick):
        await self.panel.locator('#nick').fill(nick)
        await self.panel.locator('#look').fill('PEPE')
        await self.panel.locator('#text').fill('PEPE')
        await self._click_command('#addform button[type=submit]', 'say', nick=nick)

    async def _queue_status(self, text):
        await self.panel.wait_for_function("text => document.querySelector('#queue-status')?.textContent.includes(text)",
                                           arg=text, timeout=15000)

    async def _walking_positions(self):
        first = None
        deadline = time.monotonic() + 110
        while (remaining := deadline - time.monotonic()) > 0:
            position = await asyncio.wait_for(self.viewer.evaluate(WALK_POSITION, ARRIVAL), timeout=remaining)
            if position:
                if first is None:
                    first = position
                elif math.dist(first, position) > 0.05:
                    return first, position
            await asyncio.sleep(.15)
        reports = paired_reports(self.screens, time.time_ns() // 1_000_000)
        lobby = self._guest(reports.get('lobby', {}))
        hall = self._guest(reports.get('auditorium', {}))
        raise RehearsalError(f'The auditorium did not render the queued guest walking on two distinct positions. '
                             f'Last lobby observation {lobby}. Last auditorium observation {hall}.')

    async def _audience(self, snap):
        # Separate the walking fixture from Fill so the room can assign a real seat.
        if self.fixture['guests']:
            await self._click_command('#qa-fixture-clear', 'qaFixtureClear', page='auditorium')
            clear = await self._wait('All Fill fixture guests removed', lambda s: s['testCount'] == s['occupied'] == 0)
            self._record('fixture_cleared', clear)
        await self._cut('lobby', '#cutlobby', 'cut-to-lobby')
        await self._ensure_queue()
        await self._queue_status('entrances held')
        await self._queue_guest(ARRIVAL)
        await self._queue_status('1 waiting')
        self._record('arrival_queued', await self._sample())
        await snap('arrival-queued', panel=True)

        release = await self._click_command('#queue-entrance', 'lobbyQueue', target='entrance', on=True, require_screen=False)
        if release.get('entranceOpen') is not True:
            raise RehearsalError('The real queue did not acknowledge opening its entrance.')
        state = await self._wait('The queued guest to appear in the lobby report', lambda s: self._guest(s['lobby']), timeout=50)
        self._record('arrival_in_lobby', state, guest=self._guest(state['lobby']))
        state = await self._wait('The guest to walk inside the lobby', lambda s: (
            (self._guest(s['lobby']) or {}).get('status') in LOBBY_INTERIOR), timeout=90)
        position = await self.viewer.wait_for_function(LOBBY_POSITION, arg=ARRIVAL, timeout=12000)
        self._record('arrival_lobby_interior', state, guest=self._guest(state['lobby']), position=await position.json_value())
        await snap('arrival-lobby')

        await self._cut('auditorium', '#cutwarm', 'cut-to-cinema')
        await self._tab('auditorium')
        first, second = await self._walking_positions()
        state = await self._sample()
        self._record('arrival_walking', state, fromPosition=first, toPosition=second)
        await snap('arrival-walking')
        state = await self._wait('The walked guest seated in the auditorium', lambda s: (
            (self._guest(s['hall']) or {}).get('status', '').startswith('seat ') and s['occupied'] == 1), timeout=75)
        guest = self._guest(state['hall'])
        assignment = await self._seat_assignment()
        if not assignment or assignment[0] != guest.get('seed'):
            raise RehearsalError('The seated guest did not match their auditorium roster assignment.')
        self._record('arrival_seated', state, guest=guest, seat=assignment[1])
        await snap('arrival-seated')

        await self._tab('lobby')
        held = await self._click_command('#queue-entrance', 'lobbyQueue', target='entrance', on=False, require_screen=False)
        if held.get('entranceOpen') is not False:
            raise RehearsalError('The real queue did not acknowledge closing its entrance.')
        await self._queue_guest('qa_sandbox_pending')
        await self._queue_status('1 waiting')
        self.panel.once('dialog', lambda dialog: dialog.accept())
        await self._click_command('#clearlobby', 'reset', page='lobby')
        await self._queue_status('0 waiting')
        reset_at = await self.viewer.evaluate('Date.now()')

        def preserved(state):
            current = self._guest(state['hall']) or {}
            return (state['hall'].get('ts', 0) >= reset_at and state['occupied'] == 1
                    and current.get('seed') == assignment[0] and current.get('status', '').startswith('seat '))

        state = await self._wait('A fresh auditorium report preserving the seated guest after the lobby reset', preserved)
        if await self._seat_assignment() != assignment:
            raise RehearsalError('The lobby reset changed the auditorium guest’s seat assignment.')
        self._record('lobby_reset_preserved_auditorium', state, guest=self._guest(state['hall']), seat=assignment[1])

    async def _environment(self, snap):
        await self._phase('dim')
        fade = '() => window.__threeRoom?.hall?.win?.worldHall?.fade()'
        await self.viewer.wait_for_function(f'() => ({fade})() >= 0.99', timeout=20000)
        state = await self._wait('Dimmed house lights in the auditorium report', lambda s: (
            (s['hall'].get('preshow') or {}).get('lightsDown') is True))
        self._record('environment_dim', state, lights=state['hall']['preshow'], fade=await self.viewer.evaluate(fade))
        await snap('environment-dim')
        await self._phase('seating')
        await self.viewer.wait_for_function(f'() => ({fade})() <= 0.01', timeout=20000)
        state = await self._wait('Restored house lights in the auditorium report', lambda s: (
            (s['hall'].get('preshow') or {}).get('lightsDown') is False))
        self._record('environment_lights_restored', state, lights=state['hall']['preshow'], fade=await self.viewer.evaluate(fade))
        await snap('environment-restored')

        await self._cut('lobby', '#cutlobby', 'cut-to-lobby')
        await self._tab('lobby')
        state = await self._wait('Lobby snowfall setting from its viewer', lambda s: (
            s['lobby'].get('settings', {}).get('morerain') in (2, 4, 6)))
        original = state['lobby']['settings']['morerain']
        target = 4 if original != 4 else 6
        details = self.panel.locator('#setcard')
        if await details.get_attribute('open') is None:
            await details.locator('summary').click(timeout=12000)
        snowfall = '#sets .lab:text-is("Snowfall") + div'
        await self._command(lambda: self.panel.locator(snowfall + ' select').select_option(str(target), timeout=12000),
                            'setting', page='lobby', key='morerain', value=str(target))
        state = await self._wait('Changed snowfall in the lobby viewer', lambda s: (
            s['lobby'].get('settings', {}).get('morerain') == target))
        self._record('environment_snow_changed', state, snowfall=target)
        await asyncio.sleep(3.2)  # V2 blends the live weather over three seconds.
        await snap('environment-snowstorm' if target == 4 else 'environment-blizzard')

        await self._click_command(snowfall + ' .undo', 'setting', page='lobby', key='morerain', value=None)
        state = await self._wait('Original snowfall in the lobby viewer', lambda s: (
            s['lobby'].get('settings', {}).get('morerain') == original))
        self._record('environment_snow_restored', state, snowfall=original)
        await asyncio.sleep(3.2)
        await snap('environment-snow-restored')
