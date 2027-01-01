"""Observe local media in the owned renderer. Results cover measured cues only."""
import argparse
import asyncio
import hashlib
import json
import re
from pathlib import Path

from driver import Driver, RehearsalError, START_COMMANDS, authenticate_room
from isolation import EVIDENCE, LAB, Room, Lease, check_movie, validate_workspace
from portable_music import MANIFEST, inspect
from sandbox_target import identify

TRACKS = {
    'agent': ('special-events/agent/men-in-black.webm', 0),
    'dig': ('shared/dig-music.mp3', 46),
    'kernel': ('kernel/le-festin.webm', 19),
    'kiss': ('shared/kiss-slow.webm', None),
    'dune-training': ('tools/dune-training/kiss-the-ring.webm', 0),
    'tunnel': ('special-events/tunnel/time.webm', None),
    'nope': ('special-events/nope/arena-attack.webm', 0),
    'oz': ('oz/rainbow.webm', 0),
    'cctv': ('special-events/cctv/paranormal-theme.mp4', 0),
    'horizon': ('shared/sky-continuous.webm', 0),
    'western': ('shared/western-cue.mp4', 0),
    'sorting': ('special-events/sorting/audio/hedwigs-theme.webm', 0),
    'whiplash': ('special-events/whiplash/audio/performance.webm', 0),
    'lotr': ('special-events/lotr/audio/departure.webm', 0),
    'heist': ('special-events/heist/audio/foley.webm', 0),
    'marauders-map': ('special-events/marauders-map/audio/score.webm', 0),
    'dementors': ('special-events/dementors/audio/converge.webm', 0),
    'ufo': (None, None),
}

EVENT_DURATIONS = {'marauders-map': 66, 'dementors': 112}

SCHEMA = 2
IMPORT = re.compile(r'''['"]((?:\.{1,2}/)[^"'\s]+\.m?js)(?:\?[^"']*)?['"]''')
UI_BLOCK = re.compile(rb'<!-- music-check -->.*?<!-- /music-check -->', re.DOTALL)
SERVER_BLOCK = re.compile(rb'(?m)^ *// MUSIC-CHECK-BEGIN\r?\n.*?^ *// MUSIC-CHECK-END\r?\n', re.DOTALL)


def checker_version():
    digest = hashlib.sha256()
    for filename in ('check_cues.py', 'driver.py', 'driver-fixture.js', 'panel-fixture.js', 'recorder-audio.js'):
        digest.update(Path(__file__).with_name(filename).read_bytes())
    return digest.hexdigest()


def event_inputs(root, event):
    root = root.resolve()
    entry = json.loads(MANIFEST.read_text(encoding='utf-8'))['events'][event]
    dependencies = set(entry['tracks']) | set(entry.get('dependencies', []))
    if TRACKS[event][0]:
        dependencies.add(TRACKS[event][0])
    dependencies.update(entry.get('cueInputs', []))
    paths = {
        'control.html', 'cinema-3d.html', 'dinkdonk.js', 'standby-server.js',
        'shared/local-scores.json', 'shared/local-clips.json',
        'music-sync/music-manifest.json',
    }
    if (root / '.private/media.json').is_file():
        paths.add('.private/media.json')
    scripts = set((root / 'shared').glob('*.js'))
    scripts.update((root / 'special-events' / event).rglob('*.js'))
    visited = set()
    while scripts:
        script = scripts.pop().resolve()
        if script in visited or not script.is_relative_to(root):
            continue
        rel = script.relative_to(root)
        if rel.parts[0] == 'special-events' and rel.parts[1] != event:
            continue
        visited.add(script)
        paths.add(rel.as_posix())
        if script.is_file():
            scripts.update(script.parent / path for path in IMPORT.findall(script.read_text(encoding='utf-8')))
    return sorted(paths | dependencies)


def event_fingerprint(root, event):
    entry = json.loads(MANIFEST.read_text(encoding='utf-8'))['events'][event]
    digest = hashlib.sha256(checker_version().encode())
    digest.update(json.dumps(entry, sort_keys=True).encode())
    for relative in event_inputs(root, event):
        digest.update(relative.encode())
        path = root / relative
        if not path.is_file():
            digest.update(b'\0missing')
        elif relative == 'control.html':
            digest.update(hashlib.sha256(UI_BLOCK.sub(b'', path.read_bytes())).digest())
        elif relative == 'standby-server.js':
            digest.update(hashlib.sha256(SERVER_BLOCK.sub(b'', path.read_bytes())).digest())
        else:
            with path.open('rb') as source:
                digest.update(hashlib.file_digest(source, 'sha256').digest())
    return digest.hexdigest()


PROBE = r"""(() => {
    if (window === top) {
        window.cueList = [];
        window.cueOscillators = [];
    }
    const proto = HTMLMediaElement.prototype, play = proto.play;
    const routed = new WeakSet();
    const context = window.AudioContext?.prototype;
    if (context) {
        const source = context.createMediaElementSource;
        context.createMediaElementSource = function (element) {
            const node = source.call(this, element);
            routed.add(element);
            return node;
        };
    }
    const atMs = () => performance.timeOrigin + performance.now();
    if (window.OscillatorNode) {
        const oscillator = OscillatorNode.prototype, start = oscillator.start;
        oscillator.start = function (when = 0) {
            const value = start.call(this, when);
            top.cueOscillators.push({
                atMs: atMs(), delay: Math.max(0, when - this.context.currentTime),
                state: this.context.state
            });
            return value;
        };
    }
    proto.play = function (...args) {
        const element = this;
        const src = element.currentSrc || element.src;
        const url = src && new URL(src);
        if (!url || url.origin !== location.origin) return play.apply(element, args);
        const item = {
            path: element.dataset.platePath || url.pathname,
            url: url.href,
            requestedAtMs: atMs(), requestedPosition: element.currentTime,
            initialMuted: element.muted, initialVolume: element.volume, webAudio: routed.has(element)
        };
        if (item.path.endsWith('/tunnel/plate.mp4')) {
            item.scoresAtPlateRequest = top.cueList
                .filter(row => /\/tunnel\/.*\.webm$/.test(row.path))
                .map(row => ({path: row.path, ...row.sample()}));
        }
        const snapshot = () => ({
            atMs: atMs(), position: element.currentTime, muted: element.muted,
            volume: element.volume, paused: element.paused, ended: element.ended,
            effectiveElementGain: routed.has(element) ? null : element.muted ? 0 : element.volume
        });
        Object.defineProperty(item, 'sample', {value: snapshot});
        top.cueList.push(item);
        element.addEventListener('playing', () => item.playing = snapshot(), {once:true});
        const pending = play.apply(element, args);
        pending.catch(error => item.error = String(error));
        return pending;
    };
})()"""
SAMPLE = "() => cueList.map(row => ({...row, current: row.sample()}))"


class DefaultDriver(Driver):
    async def configure(self):
        pass

    async def resize_fixture(self, guests):
        if await self.panel.locator('#qa-fixture-clear').is_enabled():
            await self.click('#qa-fixture-clear')
            await self.wait('QA guest clear acknowledgement',
                            lambda v,p,h,s: not v['cast'] and (h.get('agents') or {}).get('testCount') == 0,
                            timeout=15)
        await self.viewer.evaluate(
            "count => { window.__threeRoom.hall.win.__cueFixtureGuestCount = count; }", guests)
        await self.click('#lab-fill')
        await self.wait(f'{guests} awake QA guests',
                        lambda v,p,h,s: len(v['cast']) == guests and
                        (h.get('agents') or {}).get('testCount') == guests, timeout=25)

    async def choose_kiss_pair(self, pair_count):
        _, _, host, _ = await self.sample()
        edges = [seat for seat in (host.get('agents') or {}).get('kissSeats', []) if seat.get('right')]
        for edge in edges:
            used = {edge['nick'], edge['right']}
            for candidate in edges:
                if candidate['nick'] not in used and candidate['right'] not in used:
                    used.update((candidate['nick'], candidate['right']))
            if len(used) >= 2 * pair_count:
                await self.panel.locator('#kiss-seat').select_option(edge['nick'])
                await self.click('#kiss-right')
                return
        raise RehearsalError(f'QA fixture did not create {pair_count} neighboring Kiss Cam pairs')


MUSIC_TOGGLE = {
    'agent': 'agent-music', 'dig': 'dig-music', 'kernel': 'kernel-music', 'kiss': 'kiss-music',
    'dune-training': 'dune-music', 'tunnel': 'tunnel-music', 'nope': 'nope-music',
    'oz': 'oz-music', 'cctv': 'night-bed', 'horizon': 'sky-music', 'western': 'western-music',
    'whiplash': 'feature-fx', 'lotr': 'lotr-music', 'heist': 'feature-fx', 'ufo': 'feature-fx',
    'marauders-map': 'map-score', 'dementors': 'dementors-music',
}
CHECKPOINTS = {
    'nope': (2, 52.5, 67, 69, 77, 80, 93),
    'agent': (2, 36.5),
    'dune-training': (2, 62.9),
    'tunnel': (2, 18),
    'dig': (2, 51, 53.5),
    'oz': (2, 86.5, 89.5),
    'cctv': (2, 34, 37),
    'horizon': (2, 96, 107, 115, 129),
    'heist': (13,),
    'lotr': (3,),
}
LATE_CUES = {
    'agent': 'End fade and absence of a second cue',
    'dig': 'Fade from 50.8 to 53.97',
    'kernel': 'Dialogue and film dips, iris recovery and return fade',
    'kiss': 'All three pair counts and ending at song 22.30',
    'dune-training': '62.9s swell and speech ducking',
    'tunnel': 'Initial route alignment, buffering and return fade',
    'nope': 'Ducks, pause at 68s, resume at 78s from song 68, and silence at 92s',
    'oz': 'Prelude and fade from 86 to 90',
    'cctv': 'Staged gain changes and silence by 36.6',
    'horizon': 'Voice dips and private TV audio',
    'western': '75s cut',
    'sorting': 'Fade at cast-specific end',
    'whiplash': 'Recording-driven animation alignment',
    'lotr': 'Opening music, door alignment, plate starts and return loop',
}


def cases(event):
    if event == 'tunnel':
        return ({'track': 'time'}, {'track': 'destabilization'})
    if event == 'sorting':
        return tuple({'castSize': size} for size in (1, 2, 3))
    if event == 'marauders-map':
        return tuple({'mapVariant': walker, 'mapRoute': route}
                     for walker in ('4THOT', 'Bing')
                     for route in ('screen', 'stairs'))
    if event == 'kiss':
        return tuple({'pairCount': count} for count in (1, 2, 3))
    return ({},)


async def measure(driver, event, variant):
    panel, viewer = driver.panel, driver.viewer
    driver.event = driver.result['event'] = event
    driver.event_panel = event if event in ('agent', 'dig', 'kiss') else 'feature'
    driver.run_button = driver.event_panel + '-run'
    await viewer.evaluate("""() => {
        window.cueList=[];
        window.cueOscillators=[];
        window.__threeRoom.hall.win.__cuePlannedWalkSeconds = null;
    }""")
    if await panel.locator('#sp-pick').input_value() != event:
        row = panel.locator(f'.sp-row[data-keywords$=" {event}"]')
        if not await row.is_visible():
            await driver.click('#sp-browse')
        await row.click(timeout=8000)
    if event == 'dementors':
        await driver.ensure_dementors_moderator()
    if 'track' in variant:
        await panel.locator('#tunnel-track').select_option(variant['track'], timeout=5000)
    if event == 'marauders-map':
        await panel.locator('#map-variant').select_option(variant['mapVariant'], timeout=5000)
        await panel.locator('#map-route').select_option(variant['mapRoute'], timeout=5000)
    if 'castSize' in variant:
        await panel.locator('#sort-count').select_option(str(variant['castSize']), timeout=5000)
    if 'pairCount' in variant:
        await driver.resize_fixture(variant['pairCount'] * 2)
        await driver.choose_kiss_pair(variant['pairCount'])
    else:
        await driver.choose_cast()
    await driver.wait('Selected event ready after picker debounce',
                      lambda v,p,h,s: p['picker'] == event and p['canRun']
                      and s['reason'] in ('READY', 'IDLE'), timeout=28)
    preload = await viewer.evaluate(SAMPLE)
    preload_oscillators = await viewer.evaluate('() => cueOscillators')
    defaults = await panel.evaluate("""() => Object.fromEntries(
        [...document.querySelectorAll('input[id$="-music"],#night-bed,#feature-fx,#map-score')]
            .map(e => [e.id,e.checked]))""")
    toggle = MUSIC_TOGGLE.get(event)
    if variant.get('musicOff'):
        await panel.locator('#' + toggle).uncheck()
    before = len(driver.commands)
    await driver.click('#' + driver.run_button)
    issued = lambda: any(c.get('cmd') in START_COMMANDS for c in driver.commands[before:])
    try:
        await driver.wait('Dashboard issued Run', lambda *_: issued(), timeout=5)
    except RehearsalError:
        await driver.wait('Original selection still ready without a Run command',
                          lambda v,p,h,s: issued() or (p['canRun'] and p['picker'] == event
                                                      and s['reason'] in ('READY', 'IDLE')), timeout=12)
        if not issued():
            await panel.locator('#' + driver.run_button).press('Enter')
    view, _, _, status = await driver.wait(
        'Original Run token playing in viewer',
        lambda v,p,h,s: s['state'] == 'playing' and (s['elapsedSec'] or 0) > 0
        and any(c.get('cmd') in START_COMMANDS and c.get('request') == s['request']
                for c in driver.commands[before:]), timeout=35, reject_failure=True)
    token = status['request']
    start_ms = view['atMs'] - status['elapsedSec'] * 1000
    checkpoints = CHECKPOINTS.get(event, (2,))
    if not variant.get('deep') or variant.get('musicOff'):
        checkpoints = checkpoints[:1]
    samples = []
    previous = 0
    for target in checkpoints:
        _, _, _, sampled = await driver.wait(
            f'Playback checkpoint at show {target:g}s',
            lambda v,p,h,s: s['request'] == token and (s['elapsedSec'] or 0) >= target,
            timeout=target - previous + 8, reject_failure=True)
        samples.append(dict(showTime=sampled['elapsedSec'], media=await viewer.evaluate(SAMPLE)))
        previous = target
    await panel.locator('#sp-live-stop:visible, #sp-end:visible').first.click(timeout=8000)
    await driver.wait('Stop released the viewer',
                      lambda v,p,h,s: s['state'] == 'idle' and not p['stopVisible'], timeout=18)
    stopped = await viewer.evaluate(SAMPLE)
    oscillators, planned_walk = await viewer.evaluate(
        '() => [cueOscillators, window.__threeRoom.hall.win.__cuePlannedWalkSeconds]')
    if variant.get('musicOff') and defaults[toggle]:
        await panel.locator('#' + toggle).check()
    return evaluate(event, variant, dict(defaults=defaults, token=token,
        estimatedStartMs=start_ms, firstPlayingFrameMs=view['atMs'], duration=view['timing'].get('duration'),
        plannedWalk=planned_walk, preloadOscillators=preload_oscillators, oscillators=oscillators,
        preload=preload, observed=samples[0]['media'], checkpoints=samples, stopped=stopped))


def evaluate(event, variant, evidence):
    path, expected = TRACKS[event]
    if variant.get('track') == 'destabilization':
        path = 'special-events/tunnel/destabilization.webm'
    if event == 'kiss':
        expected = {1: 10.30, 2: 5.15, 3: 0}[variant['pairCount']]
    matches = [row for row in evidence['observed'] if row['path'] == '/' + path] if path else []
    if path is None:
        if evidence['preloadOscillators']:
            return dict(evidence, status='failed', reason='Synthesized effects were scheduled before Run')
        scheduled = len(evidence['oscillators'])
        okay = (scheduled == 0) if variant.get('musicOff') else (scheduled > 0)
        return dict(evidence, status='verified' if okay else 'failed',
                    openingVerified=okay, oscillatorStarts=scheduled,
                    reason='Scheduled oscillator count matched Sound setting' if okay else
                           'Scheduled oscillator count differed from Sound setting')
    if any(row['path'] == '/' + path for row in evidence['preload']):
        return dict(evidence, status='failed', reason='Expected track played before Run')
    if variant.get('musicOff'):
        blocked = any(not row['current']['muted'] and row['current']['volume'] > 0 for row in matches)
        return dict(evidence, status='failed' if blocked else 'verified',
                    reason='Media stayed silent with sound disabled' if not blocked else 'Media played with sound disabled')
    duration = ({1: 12, 2: 17.15, 3: 22.30}[variant['pairCount']] if event == 'kiss' else
                {1: 54, 2: 73.5, 3: 93}[variant['castSize']] if event == 'sorting' else
                EVENT_DURATIONS.get(event))
    if duration is not None and (evidence['duration'] is None or abs(evidence['duration'] - duration) > .1):
        return dict(evidence, status='failed', reason='Cast duration differed', expectedDuration=duration)
    if not matches:
        return dict(evidence, status='failed', reason='Expected media did not play')
    match = matches[0]
    playing, current = match.get('playing'), match['current']
    if not playing or current['position'] - playing['position'] < .05 or current['muted']:
        return dict(evidence, status='failed', reason='Expected media did not advance unmuted')
    if any(row['path'] == '/' + path and not row['current']['paused']
           and not row['current']['ended'] for row in evidence['stopped']):
        return dict(evidence, status='failed', reason='Expected media kept playing after Stop')
    if event == 'tunnel':
        plate = next((row for sample in evidence['checkpoints'] for row in sample['media']
                      if row['path'].endswith('/tunnel/plate.mp4')), None)
        if plate and plate.get('scoresAtPlateRequest') and evidence.get('plannedWalk') is not None:
            at_entry = plate['scoresAtPlateRequest'][-1]['position']
            observed_walk = (plate['requestedAtMs'] - evidence['estimatedStartMs']) / 1000 - 3
            expected_lead = max(0, 17 - evidence['plannedWalk'])
            lead_delta = match['requestedPosition'] - expected_lead
            okay = abs(at_entry - 20) <= .45 and abs(lead_delta) <= .25
            return dict(evidence, status='partial' if okay else 'failed', openingVerified=okay,
                        platePositionDelta=at_entry - 20, plateTolerance=.45,
                        observedWalk=observed_walk, expectedLead=expected_lead,
                        leadDelta=lead_delta, leadTolerance=.25,
                        remaining='Buffering and return fade', reason=None if okay else 'Tunnel score alignment differed')
    if expected is None:
        return dict(evidence, status='partial', openingVerified=False,
                    reason='Source position needs an independent alignment measurement')
    delta = match['requestedPosition'] - expected
    onset = (match['requestedAtMs'] - evidence['estimatedStartMs']) / 1000
    expected_onset = 11 if event == 'heist' else 0
    tolerance = .35 if event == 'heist' else .45
    playing_onset = (playing['atMs'] - evidence['estimatedStartMs']) / 1000
    outcome = dict(expectedPosition=expected, positionDelta=delta, tolerance=.25,
                   estimatedPlayRequestShowTime=onset, playRequestDelta=onset - expected_onset,
                   estimatedPlayingShowTime=playing_onset, playingDelay=playing_onset - onset,
                   playRequestTolerance=tolerance, scope='Opening source position, playback and Stop')
    if abs(delta) > .25 or abs(onset - expected_onset) > tolerance:
        return dict(evidence, **outcome, status='failed', reason='Opening source position or request timing differed')
    remaining = LATE_CUES.get(event)
    if event == 'nope' and variant.get('deep'):
        checks = nope_checkpoints(path, evidence['checkpoints'], evidence['estimatedStartMs'])
        outcome['lateCueChecks'] = checks
        if not all(checks.values()):
            return dict(evidence, **outcome, status='failed', reason='NOPE late checkpoint differed')
        remaining = 'Precise duck and ramp shape'
    return dict(evidence, **outcome, status='partial' if remaining else 'verified', openingVerified=True,
                remaining=remaining)


def nope_checkpoints(path, checkpoints, start_ms):
    def media(index):
        return [row for row in checkpoints[index]['media'] if row['path'] == '/' + path]

    paused = all(media(i) and media(i)[0]['current']['paused'] for i in (3, 4))
    resumed = media(5)[1:]
    return {
        'dip': bool(media(1)) and media(1)[0]['current']['volume'] < .20,
        'pause': paused,
        'resume': bool(resumed) and abs(resumed[0]['requestedPosition'] - 68) <= .25
                  and abs((resumed[0]['requestedAtMs'] - start_ms) / 1000 - 78) <= .45,
        'silence': bool(media(6)) and media(6)[0]['current']['volume'] == 0,
    }


def save(path, report):
    if path:
        path.parent.mkdir(parents=True, exist_ok=True)
        pending = path.with_suffix(path.suffix + '.tmp')
        pending.write_text(json.dumps(report, indent=2), encoding='utf-8')
        pending.replace(path)


async def run(args):
    validate_workspace()
    check_movie()
    info = identify('next')
    resume = args.resume and args.output and args.output.exists()
    report = json.loads(args.output.read_text(encoding='utf-8')) if resume else {}
    if resume and report.get('schema') != SCHEMA:
        raise SystemExit('Saved results do not match the checker schema')
    report.update(schema=SCHEMA, build=info['build'], checkerVersion=checker_version())
    reports = report.setdefault('events', {})
    events = args.events or list(TRACKS)
    fingerprints = {event: event_fingerprint(LAB, event) for event in events}
    pending = [event for event in events if not resume or
               reports.get(event, {}).get('fingerprint') != fingerprints[event] or
               reports.get(event, {}).get('status') not in ('verified', 'effects-only', 'partial') or
               not reports.get(event, {}).get('completed') or
               reports.get(event, {}).get('deep') != (args.deep or event in ('nope', 'tunnel')) or
               reports.get(event, {}).get('switches') != args.switches]
    catalog = json.loads(MANIFEST.read_text(encoding='utf-8'))['events']
    inspection = inspect(LAB)
    media = {row['path']: row['status'] for row in inspection['files'] + inspection['dependencies']}
    for event in events:
        entry = catalog[event]
        required = entry['tracks'] + entry.get('dependencies', [])
        unavailable = {path: media[path] for path in required if media[path] != 'matched'}
        if not unavailable:
            continue
        if event in pending:
            pending.remove(event)
        reports[event] = dict(
            status='untested', completed=False, fingerprint=fingerprints[event],
            reason='Required private media did not match approved fingerprints',
            media=unavailable,
        )
        print(event, 'untested', unavailable, flush=True)
    save(args.output, report)
    if not pending:
        return int(any(reports[event]['status'] == 'untested' for event in events))
    room = Room(info['build'], 'next')
    result = dict(schema=1, session=room.id, run='audio', build=room.build,
                  event=pending[0], fixture=dict(guests=24, layout='standard', seed=42, adjustable=True),
                  options={}, checks={}, trace=[], errors=[], markers=[])
    print(room.build, flush=True)
    with Lease('gpu', room.id, room.build) as gpu:
        room.gpu = gpu
        async with room, room.browser('quick', False) as ctx:
            await ctx.add_init_script(PROBE)
            viewer, panel = await ctx.new_page(), await ctx.new_page()
            await authenticate_room(panel, room.base, result)
            driver = DefaultDriver(panel, viewer, room.base, result, lambda: None)
            await driver.setup()
            for event in pending:
                runs = []
                deep = args.deep or event in ('nope', 'tunnel')
                variants = [dict(case, deep=deep) for case in cases(event)]
                if args.switches and event in MUSIC_TOGGLE:
                    variants.append(dict(variants[0], musicOff=True))
                for variant in variants:
                    try:
                        run_result = await measure(driver, event, variant)
                    except Exception as error:
                        run_result = dict(status='untested', reason=str(error))
                        stop = panel.locator('#sp-live-stop:visible, #sp-end:visible').first
                        if await stop.is_visible():
                            try:
                                await stop.click(timeout=4000)
                                await driver.wait('Recovery Stop', lambda v,p,h,s:
                                                  s['state'] == 'idle' and not p['stopVisible'], timeout=15)
                            except Exception as recovery_error:
                                run_result['recoveryError'] = str(recovery_error)
                    runs.append(dict(variant=variant, **run_result))
                if event == 'kiss' and event != pending[-1]:
                    await driver.resize_fixture(24)
                statuses = {run['status'] for run in runs}
                status = ('failed' if 'failed' in statuses else 'partial' if 'partial' in statuses or
                          ('untested' in statuses and 'verified' in statuses) else
                          'untested' if 'untested' in statuses else 'verified')
                if event == 'heist' and status == 'verified':
                    status = 'effects-only'
                if event == 'ufo' and status == 'verified':
                    status = 'effects-only'
                reports[event] = dict(status=status, runs=runs, build=info['build'],
                                      openingVerified=all(run.get('openingVerified') for run in runs
                                                          if not run['variant'].get('musicOff')),
                                      completed='untested' not in statuses,
                                      fingerprint=fingerprints[event], deep=deep, switches=args.switches,
                                      captureScope='Browser media telemetry', captureWarnings=[])
                save(args.output, report)
                print(event, status, [(run['variant'], run.get('reason', run.get('positionDelta'))) for run in runs], flush=True)
    return int(any(reports[event]['status'] in ('failed', 'untested') for event in events))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('events', nargs='*', metavar='EVENT')
    parser.add_argument('--output', type=Path, default=EVIDENCE / 'music-sync/cues.json',
                        help='Report path inside the evidence directory')
    parser.add_argument('--resume', action='store_true', help='Skip complete checks matching this cue fingerprint')
    parser.add_argument('--deep', action='store_true', help='Collect designated late media checkpoints in real time')
    parser.add_argument('--switches', action='store_true', help='Also exercise Music or Sound off')
    args = parser.parse_args()
    args.output = args.output.resolve()
    if not args.output.is_relative_to(EVIDENCE.resolve()):
        parser.error('--output must be inside the evidence directory: ' + str(EVIDENCE))
    unknown = set(args.events) - TRACKS.keys()
    if unknown:
        parser.error('Unknown event IDs: ' + ', '.join(sorted(unknown)))
    return asyncio.run(run(args))


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except (OSError, ValueError, RuntimeError) as error:
        raise SystemExit('Cue check: ' + str(error)) from None
