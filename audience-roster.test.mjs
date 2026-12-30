import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('./shared/three-aud-life.js', import.meta.url), 'utf8');
function section(start, end) {
  const first = source.indexOf(start);
  const last = source.indexOf(end, first);
  assert(first >= 0 && last > first, `Missing source section ${start}`);
  return source.slice(first, last);
}

function hall({ starting = false } = {}) {
  const rows = [{ name: 'A' }, { name: 'B' }];
  const seats = [1, 2, 3].map(u => ({ row: rows[1], block: 'main', u, v: 2, z: 0, taken: false }));
  const walkers = new Map(), arrivals = [];
  const layout = { walk_route: { rear_portal_to_cross_aisle: [[0, 0, 0]] } };
  const seatId = s => `${s.row.name}:${s.block}:${s.u}`;
  const agents = { castLocked: false, status: () => ({ feature: 'western' }), stop() { this.castLocked = false; } };
  const state = vm.createContext({
    rows, seats: starting ? [] : seats, walkers, arrivals, L: starting ? null : layout,
    window: { worldHall: { agents } },
    optionalMovesPaused: () => agents.castLocked,
    CORRIDOR: [], WALK_GAP: 0.6, MAX_QUEUE: 200, HALL_ON: false, SIT_DV: 0.2, SIT_Z: 1,
    Cinema: { onRoom(fn) { state.receive = fn; }, defaultEmote: () => 'normal' },
    performance: { now: () => 1000 },
    hall: {}, quakeHall: {}, hurryOut() {}, director: {}, show: {}, houseOut: false, dutyCheck: 0,
    routeTo: () => [[0, 0, 0]], guests: () => walkers.size, shortTokens: t => t || [], seatId,
    makeWalker: m => ({ key: m.nick.toLowerCase(), nick: m.nick, visitSeed: m.seed, pos: [5, 0, 0],
      el: { classList: { add() {} } } }),
    isSpecialActor: w => agents.castLocked && w?.labCast,
    stopForRemovedActor: w => { if (agents.castLocked && w?.labCast) agents.stop(); },
    removeWalker: w => { if (w.seat) w.seat.taken = false; walkers.delete(w.key); },
    moveSeat: (w, s) => {
      if (!w.sitting || s.taken || w.out || w.leaving) return false;
      w.seat.taken = false;
      s.taken = true;
      w.seat = s;
      return true;
    },
    enterVia() {}, pendingSpeech() {}, directorArrival() {}, nameStyle() {}, say() {},
    dropBubble() {}, doze() {}, standUp(w) { w.sitting = false; w.leaving = true; },
    rowLight() {}, placeItem() {}, audience() {}, waitOutside() {}, SB: { faceEmote() {} },
    applyPass(w, away) { w.passWanted = away; },
    closeReentryPasses() {}, applyPhase() {}, roomShow() {}, reeducate() {},
  });
  const run = code => vm.runInContext(code, state);
  run(section('  const YEE_EMOTES', '  // tunnel -> cross-aisle'));
  run(section('  function spawn(m)', '  function removeWalker(w,'));
  run(section('  const shortMsg', "  // the room's screen picker"));
  run(section('  let pendingSnapshot', '  const pageId'));
  run(section('  function syncRoomSeat', '  // ---------- show over'));
  run(section('  function stepDuty', '    const on = dutyActive()') + '}');
  run('globalThis.audit = {onMessage, spawn, seatNow, stepDuty, forgetSnapshotMember, ' +
      'flush: () => afterSpecial.splice(0).forEach(applyRoomEvent), ' +
      'layoutReady: () => { if (pendingSnapshot) applySnapshot(pendingSnapshot); }}');
  const id = n => `B:main:${n}`;
  const m = (nick, seed, seat) => ({ nick, seed, emote: 'normal', room: true, seat: seat ? id(seat) : null, tokens: [] });
  const ready = () => { state.L = layout; state.seats = seats; state.audit.layoutReady(); };
  return { state, ...state.audit, agents, seats, walkers, arrivals, receive: state.receive, id, m, ready };
}

test('replaying a reconnect snapshot preserves new seated arrivals, waiting visits and cast', () => {
  const h = hall();
  const actor = h.m('Actor', 1, 1);
  h.seatNow(actor);
  const cast = h.walkers.get('actor');
  cast.labCast = h.agents.castLocked = true;
  h.receive({ t: 'snapshot', roster: [actor] });
  h.onMessage(h.m('New', 2, 2));
  assert(h.spawn(h.arrivals.shift()));
  const arrived = h.walkers.get('new');
  arrived.sitting = true;
  h.onMessage(h.m('Waiting', 3));
  h.receive({ t: 'seat', nick: 'Waiting', seat: h.id(3) });
  h.agents.stop();
  h.flush();
  assert.equal(h.walkers.get('actor'), cast);
  assert.equal(h.walkers.get('new'), arrived);
  assert.equal(h.arrivals[0].seat, h.id(3));
});

test('a delayed removal for an old seed spares the new visit and its snapshot row', () => {
  const h = hall();
  const old = h.m('Guest', 10, 1);
  h.seatNow(old);
  h.agents.castLocked = true;
  h.receive({ t: 'snapshot', roster: [old] });
  h.onMessage(h.m('Guest', 11, 2));
  assert(h.spawn(h.arrivals.shift()));
  const newer = h.walkers.get('guest');
  newer.labCast = true;
  h.receive({ t: 'remove', nick: 'Guest', seed: 10, why: 'kicked' });
  assert.equal(h.agents.castLocked, true);
  h.agents.stop();
  h.flush();
  assert.equal(h.walkers.get('guest'), newer);
  assert.equal(newer.seat, h.seats[1]);
});

test('a fresh visit waits outside while the old same-nick actor is still protected', () => {
  const h = hall();
  const old = h.m('Cast', 5, 1);
  h.seatNow(old);
  const cast = h.walkers.get('cast');
  cast.labCast = h.agents.castLocked = true;
  h.receive({ t: 'snapshot', roster: [old] });
  h.onMessage(h.m('Cast', 6, 1));
  assert.equal(h.spawn(h.arrivals[0]), false);
  assert.equal(h.walkers.get('cast'), cast);
  h.agents.stop();
  h.flush();
  assert(h.spawn(h.arrivals.shift()));
  assert.equal(h.walkers.get('cast').visitSeed, 6);
});

test('startup snapshot keeps newer arrival, seat and pass state without restoring removed guests', () => {
  const h = hall({ starting: true });
  h.receive({ t: 'snapshot', roster: [h.m('Assigned', 1), h.m('Departed', 2, 2), h.m('Purged', 3, 3)] });
  h.receive({ t: 'seat', nick: 'Assigned', seat: h.id(1) });
  h.receive({ t: 'reentryPass', nick: 'Assigned', away: true });
  h.receive({ t: 'remove', nick: 'Departed', seed: 2, why: 'panel' });
  h.forgetSnapshotMember('purged');
  h.onMessage(h.m('New', 4, 2));
  h.ready();
  assert.equal(h.walkers.get('assigned').seat, h.seats[0]);
  assert.equal(h.walkers.get('assigned').passWanted, true);
  assert.deepEqual([...h.walkers.keys()], ['assigned']);
  assert.equal(h.arrivals[0].nick, 'New');
});

test('an arriving visit waits for a temporarily occupied server seat', () => {
  const h = hall();
  h.seatNow(h.m('Old', 5, 1));
  h.receive({ t: 'remove', nick: 'Old', seed: 5, why: 'depart' });
  h.onMessage(h.m('New', 6, 1));
  assert.equal(h.spawn(h.arrivals[0]), false);
  h.state.removeWalker(h.walkers.get('old'));
  assert(h.spawn(h.arrivals.shift()));
  assert.equal(h.walkers.get('new').seat, h.seats[0]);
});

test('genuine seat conflicts use an available fallback and retry when the server seat is free', () => {
  const h = hall();
  h.seatNow(h.m('Extra', 5, 1));
  h.onMessage(h.m('New', 6, 1));
  h.onMessage(h.m('Reserved', 7, 2));
  assert(h.spawn(h.arrivals.shift()));
  const guest = h.walkers.get('new');
  assert.equal(guest.seat, h.seats[2]);
  guest.sitting = true;
  h.stepDuty(1000);
  assert.equal(guest.seat, h.seats[2]);
  h.state.removeWalker(h.walkers.get('extra'));
  h.stepDuty(2000);
  assert.equal(guest.seat, h.seats[0]);
  assert.equal(guest.fallbackSeat, null);
});
