"""Extra exercises for the isolated dashboard, in the explicit regression scenario."""

import asyncio
import re
from contextlib import asynccontextmanager

from driver import RehearsalError, START_COMMANDS


def passed(driver, key):
    driver.result['checks'][key] = 'passed'
    driver.publish()


@asynccontextmanager
async def delay_kiss_asset(driver):
    pattern = re.compile(re.escape(driver.base) + r'/shared/kiss-pass\.webm(?:\?.*)?$')
    requested = asyncio.Event()
    release = asyncio.Event()
    finished = asyncio.Event()

    async def delay(route):
        requested.set()
        try:
            await release.wait()
            await route.continue_()
        finally:
            finished.set()

    await driver.viewer.route(pattern, delay)
    try:
        yield requested
    finally:
        release.set()
        try:
            if requested.is_set():
                await asyncio.wait_for(finished.wait(), timeout=6)
        finally:
            await driver.viewer.unroute(pattern, delay)


async def queue_during_preload(driver, request):
    await driver.click('#pg-lobby')
    await driver.click('#queue-entrance')
    await driver.panel.wait_for_function("document.getElementById('queue-entrance').textContent === 'Pause arrivals'", timeout=12000)
    await driver.click('#queue-entrance')
    await driver.panel.wait_for_function("document.getElementById('queue-entrance').textContent === 'Release queue'", timeout=12000)
    await driver.click('#pg-auditorium')
    await driver.wait('Same preparation after release and pause of the empty queue',
                      lambda v, p, h, s: s['state'] == 'preparing' and s['request'] == request and not v['state']['active'])
    passed(driver, 'queue_controls_during_preload')


async def check_kiss_loading(driver):
    async with delay_kiss_asset(driver) as requested:
        start = len(driver.commands)
        await driver.click('#sp-prep')
        await asyncio.wait_for(requested.wait(), timeout=25)
        _, _, _, state = await driver.wait('Owned Kiss Cam preparation while its FX is delayed',
                                          lambda v, p, h, s: s['state'] == 'preparing' and s['owned'] and not v['state']['active'])
        request = state['request']
        await queue_during_preload(driver, request)
        await driver.panel.locator('#sp-load[data-state=preparing] #sp-prep').click(timeout=12000)
        await driver.wait('Cancel cleared the delayed preload', lambda v, p, h, s: s['state'] == 'idle')
        if not any(c['cmd'] == 'labUnload' and c.get('preloadRequest') == request for c in driver.commands[start:]):
            raise RehearsalError('Cancel did not target the delayed preparation token.')
    passed(driver, 'cancel_during_preload')

    async with delay_kiss_asset(driver) as requested:
        await driver.choose_cast()
        start = len(driver.commands)
        await driver.click('#' + driver.run_button)
        await asyncio.wait_for(requested.wait(), timeout=25)
        _, _, _, state = await driver.wait('Owned cold Run preparing with the Stop control visible',
                                          lambda v, p, h, s: s['state'] == 'preparing' and s['owned'] and p['stopVisible'] and v['state']['active'])
        request = state['request']
        await driver.panel.locator('#sp-live-stop:visible, #sp-end:visible').first.click(timeout=12000)
        await driver.wait('Stop cleared the cold Run before playback', lambda v, p, h, s: s['state'] == 'idle')
        if not any(c['cmd'] == 'labAgents' and c.get('value') == 'stop' and c.get('runRequest') == request for c in driver.commands[start:]):
            raise RehearsalError('Stop during preparation did not target the cold Run token.')
    await driver.wait('The host and renderer stayed idle after releasing the delayed response',
                      lambda v, p, h, s: s['state'] == 'idle' and p['canRun'] and not p['stopVisible']
                      and (h.get('agents') or {}).get('preload', {}).get('state') == 'idle')
    passed(driver, 'stop_during_cold_preparation')

    pattern = re.compile(re.escape(driver.base) + r'/shared/kiss-pass\.webm(?:\?.*)?$')

    async def missing(route):
        await route.fulfill(status=404, body='Deliberately missing isolated rehearsal effect')

    await driver.viewer.route(pattern, missing)
    try:
        await driver.click('#sp-prep')
        _, _, _, error = await driver.wait('The deliberate missing asset surfaced in the renderer',
                                          lambda v, p, h, s: s['reason'] == 'EVENT_FAILED' and s['owned'])
        if 'kiss-pass.webm' not in (error['message'] or ''):
            raise RehearsalError(f"The renderer error did not identify the deliberately missing effect. {error['message']}")
        await driver.panel.locator('#sp-load[data-state=error] #sp-prep').wait_for(timeout=12000)
    finally:
        await driver.viewer.unroute(pattern, missing)
    await driver.click('#sp-prep')
    await driver.wait('Explicit Retry prepared the repaired assets',
                      lambda v, p, h, s: s['state'] == 'ready' and s['request'] != error['request'] and s['owned'], timeout=48)
    passed(driver, 'controlled_missing_asset_retry')


async def unload(driver):
    _, _, _, state = await driver.wait('Owned Ready before Unload',
                                      lambda v, p, h, s: s['state'] == 'ready' and s['owned'])
    previous = len(driver.commands)
    await driver.panel.locator('#sp-load[data-state=ready] #sp-prep').click(timeout=12000)
    await driver.wait('Unload returned the viewer to idle', lambda v, p, h, s: s['state'] == 'idle')
    if not any(c['cmd'] == 'labUnload' and c.get('preloadRequest') == state['request'] for c in driver.commands[previous:]):
        raise RehearsalError('Unload did not target the owned Ready token.')
    passed(driver, 'explicit_unload')


async def rapid_selection(driver):
    previous = len(driver.commands)
    await driver.panel.evaluate("""() => {
        document.getElementById('sp-next').click();
        document.getElementById('sp-prev').click();
    }""")
    viewer, _, _, state = await driver.wait('Rapid switch prepared the final selection',
                                            lambda v, p, h, s: s['state'] == 'ready' and s['owned'] and p['picker'] == driver.event,
                                            timeout=48, reject_failure=True)
    commands = [c for c in driver.commands[previous:] if c['cmd'] == 'labPrepare']
    if [(c.get('show'), c.get('request')) for c in commands] != [(driver.event, state['request'])]:
        raise RehearsalError('Rapid event navigation did not produce exactly one final preparation.')
    passed(driver, 'rapid_selection_debounce')
    return viewer['atMs'], state['request']


async def duplicate_panel(driver, ready_at, request):
    second = await driver.panel.context.new_page()
    commands = []

    def observe(sent):
        if sent.url == driver.base + '/ctl/cmd' and sent.method == 'POST':
            commands.append(sent.post_data_json)

    second.on('request', observe)
    try:
        await second.goto(driver.base + '/control.html', wait_until='domcontentloaded', timeout=30000)
        await second.locator('#pg-auditorium').click(timeout=12000)
        await second.locator('#sp-load[data-state=ready]:visible').wait_for(timeout=15000)
        if await second.locator('#sp-pick').input_value() != driver.event:
            raise RehearsalError('The second panel did not show the restored selected event.')
        passed(driver, 'reconnected_panel_ready')
        view, _, _, _ = await driver.wait('Ready lease expired without a dashboard command',
                                         lambda v, p, h, s: s['state'] == 'idle', timeout=68)
        if view['atMs'] - ready_at < 57000:
            raise RehearsalError('The Ready lease went idle before its expected expiry.')
        if any(c.get('preloadRequest') == request for c in driver.commands):
            raise RehearsalError('A host Unload interfered with the expiry observation.')
        await second.locator('#sp-load[data-state=idle]:visible').wait_for(timeout=15000)
        passed(driver, 'ready_lease_expiry')

        async def observe_playing(run_request):
            await second.locator('#sp-live-stop:visible, #sp-end:visible').first.wait_for(timeout=14000)
            if not await second.locator('#' + driver.run_button).is_disabled():
                raise RehearsalError('The second dashboard enabled Run while our renderer was active.')
            await second.locator('#' + driver.run_button).evaluate('button => button.click()')
            if any(c['cmd'] in START_COMMANDS for c in commands):
                raise RehearsalError(f'The second dashboard sent another command during {run_request}.')
            if not await second.locator('#quake-go').is_disabled():
                raise RehearsalError('The dashboard offered Cataclysm during an active show.')
            passed(driver, 'second_panel_playing_guard')
            passed(driver, 'cataclysm_blocked_during_show')

        await driver.play(stopped=True, double_click=True, escape=True, observer=observe_playing)
        if any(c['cmd'] == 'labPrepare' for c in commands):
            raise RehearsalError('Opening the second dashboard sent another preparation.')
        await second.locator('#sp-load[data-state=idle]:visible').wait_for(timeout=15000)
    finally:
        await second.close()


async def verify_cataclysm(driver):
    await driver.click('#quake-go')
    await driver.wait('Cataclysm blocked Run and Preload', lambda v, p, h, s: s['reason'] == 'ROOM_BLOCKED' and p['canRun'] is False)
    if not await driver.panel.locator('#sp-prep').is_disabled():
        raise RehearsalError('Preload remained enabled during Cataclysm.')
    passed(driver, 'room_blocked_by_cataclysm')
    await driver.click('#quake-fix')
    await driver.wait('Repair allowed the idle show to run again',
                      lambda v, p, h, s: s['reason'] == 'IDLE' and p['canRun'] and s['room'] == 'auditorium', timeout=25)
    passed(driver, 'repair_unlock')


async def verify_lost_ack(driver):
    url = driver.base + '/ctl/cmd'
    discarded = []

    async def drop_response(route):
        request = route.request.post_data_json if route.request.method == 'POST' else {}
        if discarded or request.get('cmd') not in START_COMMANDS or request.get('value') == 'stop':
            await route.fallback()
            return
        delivered = await route.fetch(max_redirects=0, timeout=5000)
        response = await delivered.json()
        if not delivered.ok or not response.get('screens'):
            await route.fulfill(response=delivered)
            return
        discarded.append(request['request'])
        await route.abort()

    before = len(driver.commands)
    await driver.panel.route(url, drop_response)
    try:
        await driver.play(stopped=True)
    finally:
        await driver.panel.unroute(url, drop_response)
    starts = [c['request'] for c in driver.commands[before:] if c['cmd'] in START_COMMANDS and c.get('value') != 'stop']
    if not discarded or starts != discarded:
        raise RehearsalError('The lost-acknowledgement test did not reconcile exactly one delivered Run.')
    passed(driver, 'lost_ack_reconciled_without_retry')


async def run_regressions(driver):
    """Use real handlers and acknowledgements, with narrow owned network faults for Kiss Cam."""
    if driver.event == 'kiss':
        await driver.click('[data-phase=dim]')
        await driver.wait('Pre-show disables Kiss Cam',
                          lambda v, p, h, s: s['phase'] == 'dim' and s['reason'] == 'WRONG_PHASE' and p['canRun'] is False)
        passed(driver, 'wrong_phase_guard')
        await driver.click('[data-phase=seating]')
        await driver.wait('Seating restored before the regression checks', lambda v, p, h, s: s['phase'] == 'seating' and p['canRun'])
        await check_kiss_loading(driver)
    else:
        await driver.preload()
    await unload(driver)
    ready_at, request = await rapid_selection(driver)
    await duplicate_panel(driver, ready_at, request)
    await verify_cataclysm(driver)
    await verify_lost_ack(driver)
