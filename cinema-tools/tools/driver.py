"""Run the production dashboard and viewer using an owned local rehearsal session."""

import asyncio
import json
import re
import time
from pathlib import Path
from urllib.parse import urlsplit
from isolation import PORTS


class RehearsalError(RuntimeError):
    pass


VIEWER_PROBE = """event => {
    const room = window.__threeRoom;
    const hall = room?.hall;
    const hallState = hall?.status();
    const agents = hall?.win?.worldHall?.agents;
    const state = agents?.status();
    const atMs = performance.timeOrigin + performance.now();
    const timing = agents?.timing();
    const cast = (hall?.win?.DD_AUD?.figures() || [])
        .filter(f => f.nick.startsWith('Rehearsal') && f.back && f.seen && !f.asleep)
        .map(({nick, em, seed, pos}) => ({nick, emote: em, seed, position: pos.slice(0, 2)}));
    const renderer = room?.renderer;
    const html = hall?.win?.document.documentElement;
    let dementors = null;
    if (event === 'dementors') {
        const aud = hallState?.room === 'aud' && hallState.layoutReady ? hall.win.DD_AUD : undefined;
        const roster = aud?.dementorsRoster?.();
        const moderator = aud?.jan?.().list.find(j => j.nick === 'FixtureMop');
        dementors = {
            ready: !!(roster?.canRun && roster.moderators.length && roster.victims.some(v => v.eligible)),
            moderatorMoving: !!(moderator && !moderator.leaving && !moderator.mopping),
            lightingActive: !!room?.scene?.userData.eventLight,
        };
    }
    return {atMs,
        room: hallState?.room ?? null, destination: hallState?.destination ?? null,
        direction: hallState?.direction ?? null, state, timing, cast, dementors,
        overlay: html ? html.classList.contains('agents') || html.classList.contains('dementors-dolly') : null,
        visible: document.documentElement.classList.contains('hall-on'),
        contextLost: renderer?.getContext()?.isContextLost() ?? null};
}"""

PANEL_PROBE = """button => {
    const get = id => document.getElementById(id);
    const key = button.replace('-run', '');
    const note = get(key === 'feature' ? 'feature-info' : key + '-note');
    return {canRun: get(button) ? !get(button).disabled : null,
        picker: get('sp-pick')?.value, pending: get('sp-phase')?.textContent === 'Starting event…'
            && !get('sp-current')?.hidden,
        stopVisible: !get('sp-current')?.hidden, stopping: get('sp-live-stop')?.disabled,
        feedback: get('sp-feedback')?.textContent, hint: note?.textContent,
        fillFeedback: get('lab-feedback')?.textContent, view: get('worldstate')?.textContent,
        screens: get('screens')?.textContent, phase: document.querySelector('[data-phase].on')?.dataset.phase,
        roomBlocked: get('sp-load-state')?.textContent,
        preload: get('sp-load')?.hidden ? null : get('sp-load')?.dataset.state,
        preloadEnabled: get('sp-prep') ? !get('sp-prep').disabled : null,
        preloadLabel: get('sp-prep')?.textContent,
        capacity: get('lab-seats')?.textContent};
}"""

DEMENTORS_CAST_TIMEOUT = 75
START_COMMANDS = {'labKiss', 'labDig', 'labFeature', 'labAgents'}
FIXTURE_SCRIPT = Path(__file__).with_name('driver-fixture.js')
PANEL_FIXTURE = Path(__file__).with_name('panel-fixture.js')
FIXTURE_ANCHOR = "      case 'labTestClear': {"


def fixture_source(source, guests, seed, layout='standard', *, adjustable=False):
    if source.count(FIXTURE_ANCHOR) != 1 or 'function seatNow(m)' not in source:
        raise RehearsalError('The auditorium seating adapter changed. Review the fixture before running.')
    count = (f'Math.max(0, Math.min({guests}, window.__cueFixtureGuestCount ?? {guests}))'
             if adjustable else str(guests))
    arguments = f'{count}, {json.dumps(seed)}, {json.dumps(layout)}'
    fixture = FIXTURE_SCRIPT.read_text(encoding='utf-8')
    fragment = f"""      case 'qaFixtureFill': {{
        if (!agentReady() || window.worldHall.agents?.status().active) break;
        {fixture}
        const open = seats.map((seat, j) => ({{ seat, j }}))
          .filter(({{ seat }}) => !seat.taken && !arrivals.some(guest => guest.seat === seatId(seat)));
        for (const {{ seat, j, seed, emote }} of rehearsalFixture(open, rows, {arguments})) {{
          const nick = 'Rehearsal' + (j + 1);
          if (seatNow({{ nick, seed, emote, color: '#fff', tokens: [], seat: seatId(seat) }})) {{
            const actor = walkers.get(nick.toLowerCase());
            actor.labExtra = actor.qaGuest = true;
            actor.testSeat = true;  // Match dashboard Fill seats for moderator casting.
          }}
        }}
        break;
      }}
      case 'qaFixtureClear': {{
        if (!window.worldHall.agents?.status().active)
          for (const guest of [...walkers.values()]) if (guest.labExtra) removeWalker(guest);
        break;
      }}
"""
    # Production excludes its MovieCritic extra. Only synthetic QA guests may
    # enter this pool without a live chat visit.
    gate = 'availableAudience().filter(w=>!w.labExtra).map(w=>[w.seat,w])'
    if gate not in source:
        gate = gate.replace('!w.labExtra', '!w.labExtra||w.testSeat')
    if source.count(gate) != 1:
        raise RehearsalError('Review the Next Kiss Cam guest filter.')
    if adjustable:
        walk_anchor = '    const shot = { w, lotr };'
        if source.count(walk_anchor) != 1:
            raise RehearsalError('The Next walk timing probe no longer matches the route setup.')
        source = source.replace(walk_anchor,
                                '    window.__cuePlannedWalkSeconds = walkSeconds;\n' + walk_anchor)
    return source.replace(gate, gate.replace('!w.labExtra', '!w.labExtra||w.qaGuest')).replace(FIXTURE_ANCHOR, fragment + FIXTURE_ANCHOR)


async def install_panel_fixture(panel, base):
    source = PANEL_FIXTURE.read_text(encoding='utf8')
    await panel.add_init_script(f"""if (location.origin === {json.dumps(base)}
        && location.pathname === '/control.html') {{ {source} }}""")


async def install_fixture(viewer, base, fixture):
    path = re.compile(re.escape(base) + r'/shared/three-aud-life\.js(?:\?.*)?$')

    async def serve_fixture(route):
        response = await route.fetch(max_redirects=0, timeout=15000)
        if not response.ok:
            await route.fulfill(response=response)
            return
        source = fixture_source(await response.text(), fixture['guests'], fixture['seed'],
                                fixture.get('layout', 'standard'), adjustable=fixture.get('adjustable', False))
        await route.fulfill(response=response, body=source)

    await viewer.route(path, serve_fixture)


async def open_room_pages(panel, viewer, base):
    await asyncio.gather(
        panel.goto(base + '/control.html', wait_until='domcontentloaded', timeout=60000),
        viewer.goto(base + '/cinema-3d.html?everyone=1&avatarqa=1&doze=7200&streamhost=0&fps=30&director=0&bridge=0',
                    wait_until='domcontentloaded', timeout=60000),
    )


async def authenticate_room(panel, base, result):
    parsed = urlsplit(base)
    if ((parsed.scheme, parsed.hostname) not in (('http', '127.0.0.1'), ('http', 'localhost'))
            or parsed.port not in PORTS or parsed.username or parsed.password
            or parsed.path or parsed.query or parsed.fragment):
        raise RehearsalError('The driver requires an isolated Next loopback rehearsal origin on a dedicated QA port.')
    if not result.get('session') or not result.get('run') or not result.get('build'):
        raise RehearsalError('The driver requires the owned session, run and build identifiers.')
    ownership = await panel.context.request.get(base + '/__owned', max_redirects=0, timeout=4000)
    identity = await ownership.json() if ownership.ok else {}
    if identity.get('port') != parsed.port or not isinstance(identity.get('pid'), int) or identity['pid'] <= 0:
        raise RehearsalError('The browser context did not authenticate against the owned rehearsal server.')


def status_for(result, viewer, panel, host, owned_tokens, ack):
    """Map renderer, host and server observations without inferring ownership."""
    status = viewer.get('state') or {}
    timing = viewer.get('timing') or {}
    preload = status.get('preload') or {}
    world = host.get('world') or {}
    agents = host.get('agents') or {}
    room = {'aud': 'auditorium', 'lobby': 'lobby'}.get(viewer.get('room'))
    state = preload.get('state')
    request = preload.get('request')
    owned = request in owned_tokens
    elapsed = timing.get('elapsed')
    duration = timing.get('duration') or None
    phase = agents.get('phase')
    disabled = panel.get('canRun') is False
    hint = (panel.get('hint') or '').lower()
    block = (panel.get('roomBlocked') or '').lower()
    if not room and (viewer.get('direction') or viewer.get('destination')):
        reason = 'ROOM_TRANSITION'
    elif not host or not state or not room or not world.get('id'):
        reason = 'VIEWER_MISSING'
    elif state == 'error':
        reason = 'EVENT_FAILED'
    elif status.get('active') and not owned:
        reason = 'FOREIGN_REQUEST'
    elif state in ('preparing', 'ready') and request and not owned:
        reason = 'FOREIGN_PRELOAD'
    elif status.get('note') == 'Fading out…':
        state, reason = 'fading', 'EVENT_FADING'
    elif state == 'playing':
        reason = 'EVENT_PLAYING'
    elif state in ('preparing', 'starting'):
        reason = 'EVENT_PREPARING' if state == 'preparing' else 'EVENT_STARTING'
    elif panel.get('stopping') and panel.get('stopVisible'):
        reason = 'EVENT_CLEANUP'
    elif panel.get('pending'):
        reason = 'HOST_PENDING'
    elif state == 'idle' and panel.get('stopVisible') and agents.get('active'):
        reason = 'EVENT_CLEANUP'
    elif viewer['atMs'] - host.get('ts', 0) > 7000:
        reason = 'STALE_ACK'
    elif room != 'auditorium':
        reason = 'WRONG_ROOM'
    elif phase not in ({'seating', 'dim'} if result['event'] == 'heist' else {'seating'}):
        reason = 'WRONG_PHASE'
    elif 'repair' in block or 'cataclysm' in block or 'repair' in hint or 'cataclysm' in hint:
        reason = 'ROOM_BLOCKED'
    elif (result['event'] == 'dementors' and disabled
          and hint == 'wait for a moderator janitor to start mopping on the front floor.'):
        reason = 'WAITING_MODERATOR'
    elif disabled and any(text in hint for text in ('seat', 'guest', 'participant', 'eligible', 'choose another chatter')):
        reason = 'NO_ELIGIBLE_CAST'
    elif disabled and ('camera' in hint or world.get('direction')):
        reason = 'ROOM_BUSY'
    elif disabled:
        reason = 'UNKNOWN_BLOCK'
    else:
        reason = 'READY' if state == 'ready' else 'IDLE'
    actions = []
    if owned and status.get('active') and reason not in ('EVENT_FADING', 'EVENT_CLEANUP'):
        actions = ['stop']
    elif owned and state == 'preparing':
        actions = ['cancel']
    elif reason in ('READY', 'IDLE') and panel.get('canRun'):
        actions = ['run', 'unload' if state == 'ready' and owned else 'preload']
    return {
        **{key: result[key] for key in ('schema', 'session', 'run', 'build', 'event')},
        'atMs': round(viewer['atMs'], 2), 'request': request, 'room': room,
        'phase': phase, 'state': state, 'canRun': panel.get('canRun'), 'reason': reason,
        'elapsedSec': elapsed, 'remainingSec': max(0, duration - elapsed) if duration is not None and elapsed is not None else None,
        'remainingEstimated': duration is not None,
        'owned': owned, 'actions': actions, 'lastAcknowledgement': ack,
        'note': status.get('note'), 'message': preload.get('message'),
        'panelHint': panel.get('hint'), 'feedback': panel.get('feedback'),
    }


class Driver:
    def __init__(self, panel, viewer, base, result, publish):
        self.panel = panel
        self.viewer = viewer
        self.base = base
        self.result = result
        self.publish = publish
        self.event = result['event']
        self.event_panel = self.event if self.event in ('kiss', 'dig', 'agent') else 'feature'
        self.run_button = self.event_panel + '-run'
        self.commands = []
        self.acks = {}
        self.tokens = set()
        self.screens = []
        self.epoch = 0
        self.last_trace = None
        self.last_sample = None
        self.name = ''
        self.boot_requests = []
        self.panel.on('request', self.command_sent)
        self.panel.on('response', self.response_received)
        self.panel.on('requestfailed', self.command_failed)

    def command_sent(self, request):
        if request.url != self.base + '/ctl/cmd' or request.method != 'POST':
            return
        body = request.post_data_json
        self.commands.append(body)
        if body.get('request') and body.get('cmd') in START_COMMANDS | {'labPrepare'}:
            self.tokens.add(body['request'])

    def command_failed(self, request):
        if request.url != self.base + '/ctl/cmd' or request.method != 'POST':
            return
        command = request.post_data_json
        self.acks[command.get('request') or command.get('runRequest') or command['cmd']] = {
            'command': command['cmd'], 'httpStatus': None, 'screens': None,
            'error': request.failure, 'atMs': time.time_ns() // 1_000_000,
        }

    async def response_received(self, response):
        if response.url == self.base + '/ctl/state' and response.request.method == 'GET':
            try:
                payload = await response.json()
            except Exception:
                return  # A transient failed poll is recognized by the report timestamp.
            self.screens = payload.get('screens', [])
        if response.url == self.base + '/ctl/cmd' and response.request.method == 'POST':
            command = response.request.post_data_json
            try:
                payload = await response.json()
            except Exception:
                payload = {}
            self.acks[command.get('request') or command.get('runRequest') or command['cmd']] = {
                'command': command['cmd'], 'httpStatus': response.status, 'screens': payload.get('screens'),
                'error': payload.get('error'), 'atMs': time.time_ns() // 1_000_000,
            }

    async def sample(self):
        viewer, panel = await asyncio.gather(
            self.viewer.evaluate(VIEWER_PROBE, self.event), self.panel.evaluate(PANEL_PROBE, self.run_button),
        )
        lobby = next((s for s in self.screens if s.get('page') == 'lobby'), None)
        host = next((s for s in self.screens if s.get('page') == 'auditorium'), {})
        if lobby and (lobby.get('world') or {}).get('id') != (host.get('world') or {}).get('id'):
            host = {}
        token = (viewer.get('state') or {}).get('preload', {}).get('request')
        ack = self.acks.get(token) or (list(self.acks.values())[-1] if self.acks else None)
        status = status_for(self.result, viewer, panel, host, self.tokens, ack)
        status['attempt'] = self.epoch
        key = tuple(status[field] for field in ('attempt', 'request', 'room', 'phase', 'state', 'canRun', 'reason', 'note', 'feedback'))
        self.last_sample = (viewer, panel, host, status)
        if key != self.last_trace:
            self.result['trace'].append(status)
            self.last_trace = key
            self.publish()
        return self.last_sample

    async def wait(self, description, predicate, timeout=25, *, reject_failure=False):
        deadline = time.monotonic() + timeout
        while True:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                break
            try:
                snapshot = await asyncio.wait_for(self.sample(), timeout=remaining)
            except TimeoutError:
                break
            viewer, panel, host, status = snapshot
            if reject_failure and status['reason'] in ('EVENT_FAILED', 'FOREIGN_REQUEST'):
                raise RehearsalError(f"{status['reason']}: {status['message'] or status['note']}")
            if predicate(viewer, panel, host, status):
                return snapshot
            await asyncio.sleep(min(.15, max(0, deadline - time.monotonic())))
        status = self.last_sample[3] if self.last_sample else {}
        detail = {key: status.get(key) for key in ('state', 'reason', 'room', 'phase', 'feedback', 'panelHint', 'lastAcknowledgement')}
        raise RehearsalError(f'{description} was not observed within {timeout:g}s. {json.dumps(detail, ensure_ascii=False)}')

    async def click(self, selector, timeout=12000):
        await self.panel.locator(selector).click(timeout=timeout, no_wait_after=True)

    async def setup(self, *, regression=False):
        fixture = self.result['fixture']
        guests = fixture['guests']
        await install_fixture(self.viewer, self.base, fixture)
        await install_panel_fixture(self.panel, self.base)
        await self.panel.add_init_script(f"""if (location.origin === {json.dumps(self.base)}
          && location.pathname === '/control.html') localStorage.setItem('lab.show', {json.dumps(self.event)});""")
        def boot(req):
            path = urlsplit(req.url).path
            if path.startswith('/special-events/') and not path.endswith('/cover.webp'):
                self.boot_requests.append(path)
        self.viewer.on('request', boot)
        await open_room_pages(self.panel, self.viewer, self.base)
        await self.wait('Both room reports with the lobby visible and the event idle',
                        lambda v, p, h, s: s['room'] == 'lobby' and s['state'] == 'idle' and h.get('roomReady')
                        and any(x.get('page') == 'lobby' and x.get('roomReady') for x in self.screens)
                        and p['picker'] == self.event, timeout=95)
        self.viewer.remove_listener('request', boot)
        self.result['bootEventRequests'] = self.boot_requests
        if any(c['cmd'] == 'labPrepare' for c in self.commands):
            raise RehearsalError('The restored selection issued a preparation request during startup.')
        self.result['checks']['restored_selection_idle'] = 'passed'
        self.result['checks']['noStartupFactory'] = 'failed' if any(p.endswith('/event.js') for p in self.boot_requests) else 'passed'
        self.result['checks']['lobby_report'] = 'passed'
        # Keep the isolated manual rehearsal independent of house cues that
        # may take the camera as soon as a long performance releases it.
        toggle = '[data-timed-events="auditorium"]'
        await self.panel.wait_for_selector(toggle + ':enabled', state='attached', timeout=15000)
        await self.panel.locator(toggle).evaluate('el => { if (el.checked) el.click() }')
        await self.panel.wait_for_selector(toggle + ':enabled:not(:checked)', state='attached', timeout=15000)
        self.result['checks']['automatic_house_events_off'] = 'passed'
        await self.click('#cutwarm')
        await self.click('#pg-auditorium')
        await self.wait('The live auditorium view', lambda v, p, h, s: s['room'] == 'auditorium' and v['visible'], timeout=50)
        await self.click('[data-phase=seating]')
        await self.wait('Seating phase', lambda v, p, h, s: s['phase'] == p['phase'] == 'seating'
                        and s['state'] == 'idle' and (h.get('agents') or {}).get('canPlay'), timeout=45)
        self.result['checks']['seating'] = 'passed'
        if regression and self.event == 'kiss':
            await self.wait('Kiss Cam blocked without eligible neighbors',
                            lambda v, p, h, s: s['reason'] == 'NO_ELIGIBLE_CAST' and p['canRun'] is False and not v['cast'])
            self.result['checks']['empty_cast_guard'] = 'passed'
        if guests:
            await self.click('#lab-fill')
            viewer, panel, host, status = await self.wait(
                f'{guests} awake synthetic guests',
                lambda v, p, h, s: len(v['cast']) == guests and (h.get('agents') or {}).get('testCount') == guests,
                timeout=40,
            )
            fixture['cast'] = viewer['cast']
            fixture['method'] = 'seeded bounded Lab Fill with original guest renderer'
        else:
            fixture['cast'] = []
            fixture['method'] = 'fresh empty room'
        self.result['checks']['fixture_count'] = 'passed'
        await self.wait('The Fill command to finish', lambda v, p, h, s: 'Filling empty seats' not in (p.get('fillFeedback') or ''))
        if self.event == 'dementors':
            await self.ensure_dementors_moderator()
        self.name = await self.panel.locator('#sp-name').inner_text()
        await self.configure()
        self.publish()

    async def ensure_dementors_moderator(self):
        if not getattr(self, '_moderator_sent', False):
            # Feed the isolated viewer one moderator visit. Let normal room logic
            # move the janitor to the apron and decide when a pairing is valid.
            await self.viewer.evaluate("""() => window.__threeRoom.hall.win.SB.emit('msg', {
                nick:'FixtureMop', features:['moderator'], data:'', text:'', emotes:[], tags:[], time:Date.now()
            })""")
            self._moderator_sent = True

    async def configure(self):
        music_fields = {
            'lotr': 'lotr-music',
            'kiss': 'kiss-music', 'agent': 'agent-music', 'dig': 'dig-music', 'tunnel': 'tunnel-music',
            'oz': 'oz-music', 'western': 'western-music', 'cctv': 'night-bed', 'horizon': 'sky-music',
            'nope': 'nope-music', 'dune-training': 'dune-music',
            'marauders-map': 'map-score', 'dementors': 'dementors-music',
        }
        sound_fields = {'kiss': 'kiss-fx', 'agent': 'agent-sound', 'dig': 'dig-sound'}
        sound = self.result.setdefault('options', {}).get('sound', True)
        music = self.result['options'].get('music', False)
        track = self.result['options'].get('track')
        if track:
            await self.panel.locator('#tunnel-track').select_option(track, timeout=5000)
        # Some shows share a hidden fallback music flag, read by the real Run handler.
        # Keep these exact form inputs in sync even when their control is hidden.
        await self.panel.evaluate("""([music, sound, enabled, dig, musicEnabled]) => {
            document.getElementById('kernel-music').checked = false;
            document.getElementById(music).checked = musicEnabled;
            document.getElementById(sound).checked = enabled;
            if (dig) document.getElementById('dig-respawn').checked = true;
        }""", [music_fields.get(self.event, 'kernel-music'), sound_fields.get(self.event, 'feature-fx'),
                sound, self.event == 'dig', music])
        self.result['options'].update(music=music, sound=sound)

    def run_ready(self, viewer, panel, host, status):
        return (panel['canRun'] and panel['picker'] == self.event and status['reason'] in ('READY', 'IDLE')
                and (self.event != 'dementors' or viewer['dementors']['ready']))

    async def choose_cast(self):
        if self.event == 'kiss':
            _, _, host, _ = await self.sample()
            seats = (host.get('agents') or {}).get('kissSeats') or []
            pairs = [seat for seat in seats if seat.get('right')]
            if pairs:
                pick = pairs[self.result['fixture']['seed'] % len(pairs)]
                await self.panel.locator('#kiss-seat').select_option(pick['nick'], timeout=10000)
                await self.click('#kiss-right')
                self.result['options']['cast'] = [pick['nick'], pick['right']]
                self.result['fixture']['castScope'] = 'Fixture identities and spotlight pair are seeded. The show selects and orders its own teaser pairs.'
            return
        if self.event == 'dementors':
            # Leave Auto selected and let the room rotate janitors naturally.
            await self.wait('Moderator mopping with an eligible seated guest',
                            self.run_ready, timeout=DEMENTORS_CAST_TIMEOUT)
            return
        if self.event == 'dig':
            fields = ['dig-guest']
        elif self.event == 'sorting':
            fields = ['sort-guest0']
        elif self.event in ('western', 'heist', 'dune-training'):
            fields = ['feature-a', 'feature-b']
        elif self.event in ('agent', 'kernel'):
            fields = []
        else:
            fields = ['feature-a']
        chosen = []
        for offset, field in enumerate(fields):
            locator = self.panel.locator('#' + field)
            choices = await locator.evaluate("el => [...el.options].filter(o => !o.disabled).map(o => o.value)")
            candidates = [value for value in choices if value.startswith('Rehearsal') and value not in chosen]
            if self.event == 'miniature':
                cast = self.result['fixture'].get('cast', [])
                animated = [f['nick'] for f in cast if f['emote'] == 'PepoPunch' and f['nick'] in candidates]
                candidates = animated or candidates
            if candidates:
                pick = candidates[(self.result['fixture']['seed'] + offset) % len(candidates)]
                await locator.select_option(pick, timeout=10000)
                chosen.append(pick)
        if chosen:
            self.result['options']['cast'] = chosen

    async def preload(self):
        def ready_for_preload(v, p, h, s):
            host_preload = (h.get('agents') or {}).get('preload') or {}
            return (s['state'] == p['preload'] == host_preload.get('state') == 'idle'
                    and p['preloadLabel'] == 'Preload' and p['preloadEnabled'] and not p['stopVisible']
                    and p['picker'] == self.event and s['reason'] not in ('VIEWER_MISSING', 'STALE_ACK'))

        await self.wait('Host and viewer both idle with Preload available', ready_for_preload)
        previous = len(self.commands)
        button = self.panel.get_by_role('button', name='Preload', exact=True)
        await button.click(timeout=12000, no_wait_after=True)

        def command_sent():
            return any(c['cmd'] == 'labPrepare' and c.get('show') == self.event for c in self.commands[previous:])

        try:
            await self.wait('The panel sent its explicit Preload command', lambda v, p, h, s: command_sent(), timeout=4)
        except RehearsalError:
            if not command_sent():
                # Reload only when no operation was sent. An acknowledged or ambiguous
                # preparation continues under its original token.
                await self.panel.reload(wait_until='domcontentloaded', timeout=30000)
                await self.click('#pg-auditorium')
                await self.wait('Refreshed dashboard and renderer both idle', ready_for_preload)
                await self.configure()
                if not command_sent():
                    await button.click(timeout=12000, no_wait_after=True)
                    self.result.setdefault('observations', []).append(
                        'Refreshed the idle dashboard after its initial Preload click sent no command.')
        await self.wait('Explicit preload acknowledged as ready', lambda v, p, h, s: s['state'] == 'ready'
                        and any(c['cmd'] == 'labPrepare' and c.get('request') == s['request'] for c in self.commands[previous:]),
                        timeout=48, reject_failure=True)
        self.result['checks']['preload'] = 'passed'

    async def assert_restored(self, before, *, stopped):
        # Completed shows may release a guest. Dig can lose its miner to lava.
        expected_cast_outcome = not stopped and self.event in ('ufo', 'nope', 'horizon', 'dig')

        def restored(v, p, h, s):
            if (s['state'] != 'idle' or s['room'] != 'auditorium' or p['stopVisible']
                    or v['overlay'] or not v['visible'] or not h.get('id')):
                return False
            if self.event == 'dementors':
                check = v['dementors']
                if check['lightingActive'] or (h.get('agents') or {}).get('active'):
                    return False
                # The released janitor may leave the mop mark for another spot immediately.
                return (p['canRun'] and check['ready']
                        or s['reason'] == 'WAITING_MODERATOR' and check['moderatorMoving'])
            return p['canRun'] or (expected_cast_outcome and s['reason'] == 'NO_ELIGIBLE_CAST')

        viewer, _, _, _ = await self.wait(
            'Renderer idle, auditorium visible, host lock released and event overlay removed',
            restored,
            timeout=18,
        )
        if viewer['contextLost']:
            raise RehearsalError('The viewer reported a lost WebGL context after playback.')
        expected = before
        if self.event == 'heist' and not stopped:
            # Only the named thief keeps Golden Glorp after a successful heist.
            thief = self.result['options']['cast'][0]
            expected = [dict(actor, emote='glorp') if actor['nick'] == thief else actor for actor in before]
        if self.event in ('kiss', 'heist', 'tunnel', 'miniature', 'marauders-map', 'dementors', 'lotr') and viewer['cast'] != expected:
            self.result['castMismatch'] = {'expected': expected, 'actual': viewer['cast']}
            raise RehearsalError('The seated fixture changed after an event expected to restore its guests.')
        metrics = await self.viewer.evaluate("""() => {
            const info=window.__threeRoom.renderer.info;
            return {...info.memory,programs:info.programs?.length,
                canvases:document.querySelectorAll('canvas').length+
                    window.__threeRoom.hall.win.document.querySelectorAll('canvas').length};
        }""")
        self.result.setdefault('settled', []).append(metrics)
        self.result['checks']['restored'] = 'passed'
        return viewer

    async def play(self, *, stopped=False, record=None, double_click=False, escape=False, observer=None):
        self.epoch += 1
        await self.choose_cast()

        ready_timeout = DEMENTORS_CAST_TIMEOUT if self.event == 'dementors' else 25
        viewer, panel, host, status = await self.wait(
            'Run event enabled for the intended selection', self.run_ready, timeout=ready_timeout,
        )
        before = len(self.commands)
        if record is not None:
            await record.start()
            capture_start = self.result.get('capture', {}).get('startMs')
            if capture_start is None:
                capture_start = await self.viewer.evaluate('() => performance.timeOrigin + performance.now()')
            await self.viewer.wait_for_function('start => performance.timeOrigin + performance.now() >= start + 600', arg=capture_start, timeout=6000)
            if self.event == 'dementors':
                # The moderator may have moved while the recorder initialized.
                viewer, _, _, status = await self.wait(
                    'Dementors Run still eligible after the recording lead-in', self.run_ready, timeout=ready_timeout,
                )
        cast_before = viewer['cast']
        warm = status['state'] == 'ready'
        if double_click:
            await self.panel.locator('#' + self.run_button).evaluate('button => {button.click(); button.click();}')
        else:
            await self.click('#' + self.run_button)
            issued = lambda: any(c.get('cmd') in START_COMMANDS for c in self.commands[before:])
            try:
                await self.wait('Dashboard issued Run', lambda *_: issued(), timeout=5)
            except RehearsalError:
                if not issued():
                    await self.wait('Original selection still ready without a Run command',
                                    lambda v,p,h,s: issued() or (s['state'] == status['state']
                                    and self.run_ready(v,p,h,s)),
                                    timeout=DEMENTORS_CAST_TIMEOUT if self.event == 'dementors' else 15)
                    if not issued():
                        self.result.setdefault('observations', []).append(
                            'Retried Run with keyboard after click issued no request.')
                        await self.panel.locator('#' + self.run_button).press('Enter')
        def started(v, p, h, s):
            delivered = any(c.get('request') == s['request'] for c in self.commands[before:])
            return delivered and s['state'] == 'playing' and s['elapsedSec'] is not None and s['elapsedSec'] > 0

        view, panel, host, status = await self.wait('The original Run token playing in the viewer', started, timeout=52, reject_failure=True)
        request = status['request']
        start = view['atMs'] - status['elapsedSec'] * 1000
        timing = view['timing']
        music = self.result['options']['music']
        expected_music = 'local' if self.event == 'dig' and music else music
        if self.event in ('whiplash', 'lotr'):
            # Validate the sound setting even when music has a separate control.
            if not any(c.get('request') == request and c.get('sound') is self.result['options']['sound']
                       for c in self.commands[before:]):
                raise RehearsalError('The original Run command did not carry the requested Sound setting.')
        if self.event != 'whiplash' and not any(c.get('request') == request and c.get('music') == expected_music for c in self.commands[before:]):
            raise RehearsalError('The original Run command did not carry the requested music setting.')
        self.result['checks']['warm_play' if warm else 'cold_play'] = 'passed'
        if not stopped:
            self.result['startMs'] = round(start, 2)
            self.result['markers'] = [{'id': 'start', 'label': 'First playable shot', 'seconds': 0}]
            cues = {
                'dementors': [('wand', 'Wand launch', 72), ('home', 'Camera return', 109)],
                'marauders-map': [('ink', 'First footprints', 13.8), ('floor', 'Return to floor', 56.25)],
                'dig': [('damage', 'First impact', 25.42), ('last', 'Last impact', 27.82)],
            }
            for key, label, second in cues.get(self.event, ()):
                self.result['markers'].append(dict(id=key, label=label, seconds=second))
            if self.event == 'kiss' and timing.get('duration'):
                lead = timing['duration'] - 12
                if lead > 0:
                    self.result['markers'].append({'id': 'final-pair', 'label': 'Spotlight pair', 'seconds': round(lead, 3)})
                self.result['markers'] += [
                    {'id': 'contact', 'label': 'Kiss', 'seconds': round(lead + 5.15, 3)},
                    {'id': 'cheers', 'label': 'Stands react', 'seconds': round(lead + 5.46, 3)},
                ]
            self.publish()
        if stopped:
            await self.wait('Host busy and Stop available for our playing request',
                            lambda v, p, h, s: p['canRun'] is False and p['stopVisible'] and s['reason'] == 'EVENT_PLAYING'
                            and s['request'] == request and (h.get('agents') or {}).get('preload', {}).get('request') == request,
                            timeout=15, reject_failure=True)
            self.result['checks']['busy_explanation'] = 'passed'
            if double_click:
                starts = [c for c in self.commands[before:] if c['cmd'] in START_COMMANDS and c.get('value') != 'stop']
                if len(starts) != 1:
                    raise RehearsalError(f'One double-click issued {len(starts)} Run commands.')
                self.result['checks']['double_run_guard'] = 'passed'
            stop_at = self.result.get('options',{}).get('stopAt')
            if stop_at is not None and self.epoch == 1:
                await self.wait('Targeted manual Stop checkpoint',
                      lambda v,p,h,s: s['request']==request and s['state']=='playing' and s['elapsedSec']>=stop_at,
                      timeout=stop_at+5, reject_failure=True)
            if observer is not None:
                await observer(request)
            if escape:
                await self.panel.keyboard.press('Escape')
            else:
                await self.panel.locator('#sp-live-stop:visible, #sp-end:visible').first.click(timeout=12000, no_wait_after=True)
        view, _, _, status = await self.wait(
            'Viewer cleanup after ' + ('Stop' if stopped else 'natural completion'),
            lambda v, p, h, s: s['state'] == 'idle' and v['overlay'] is False,
            timeout=18 if stopped else max(20, (timing.get('duration') or 240) + 15),
            reject_failure=True,
        )
        end = view['atMs']
        if stopped and not any(c.get('runRequest') == request and c.get('value') == 'stop' for c in self.commands[before:]):
            raise RehearsalError('The dashboard Stop command was not directed to the original Run token.')
        duration = timing.get('duration')
        if not stopped and duration and (end - start) / 1000 < duration - 0.45:
            raise RehearsalError('The event returned to idle early without an acknowledged Stop.')
        restored_view = await self.assert_restored(cast_before, stopped=stopped)
        if record is not None:
            await self.viewer.wait_for_function('end => performance.timeOrigin + performance.now() >= end + 700', arg=restored_view['atMs'], timeout=6000)
            await record.stop()
        if not stopped:
            self.result['endMs'] = round(end, 2)
            if self.event == 'tunnel':
                beats = {'Walking to the rear door':'walk', 'Behind the closed doors':'doors',
                         'In the rotating corridor':'corridor', 'Returning to the seat':'return'}
                seen = set()
                for row in self.result['trace']:
                    label = row.get('note')
                    if row['request']==request and label in beats and label not in seen and row['state']=='playing':
                        self.result['markers'].append({'id':beats[label], 'label':label,
                            'seconds':row['elapsedSec'], 'observedMs':row['atMs']})
                        seen.add(label)
                self.result['checks']['runtimeCues'] = 'passed' if len(seen)==len(beats) else 'failed'
            self.result['markers'].append({'id': 'restored', 'label': 'Auditorium restored', 'seconds': round((end-start)/1000, 3)})
        self.result.setdefault('attempts', []).append({
            'request': request, 'kind': 'warm' if warm else 'cold', 'outcome': 'stopped' if stopped else 'completed',
            'startMs': round(start, 2), 'endMs': round(end, 2), 'restoredMs': round(restored_view['atMs'], 2),
        })
        self.result['checks']['stop' if stopped else 'completion'] = 'passed'
        if escape:
            self.result['checks']['escape_stop'] = 'passed'
        self.publish()


async def drive(panel, viewer, base, result, record, scenario, repeat, publish):
    """Exercise the dashboard. The coordinator supplies blank pages and the isolated server."""
    if scenario not in ('recovery', 'full', 'quick', 'regression') or repeat < 1:
        raise RehearsalError('Use recovery, full, quick or regression with a positive repeat count.')
    await authenticate_room(panel, base, result)
    driver = Driver(panel, viewer, base, result, publish)
    try:
        await driver.setup(regression=scenario == 'regression')
        if scenario == 'regression':
            from driver_regression import run_regressions
            await run_regressions(driver)
        if scenario in ('recovery', 'quick'):
            await driver.play(stopped=True)
        if scenario != 'quick':
            for index in range(repeat):
                if scenario != 'full' or index > 0:
                    await driver.preload()
                await driver.play(record=record if index == repeat - 1 else None)
    except Exception as error:
        result['checks']['driver'] = 'failed'
        result['errors'].append({'stage': 'driver', 'message': str(error)})
        raise
    else:
        result['checks']['driver'] = 'passed'
    finally:
        result['hostCommands'] = driver.commands
        result['acknowledgements'] = list(driver.acks.values())
        publish()
