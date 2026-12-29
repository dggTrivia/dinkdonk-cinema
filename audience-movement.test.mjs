import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('./shared/three-aud-life.js', import.meta.url), 'utf8');
const methods = [
  'isSpecialActor', 'stopForRemovedActor', 'availableGuest', 'onPurge', 'returnFromPass',
  'waitOutside', 'stepOut', 'applyPass', 'clearExtra', 'moveSeat', 'spotVisit', 'tellRoom',
];
const scripts = methods.map(name => {
  const method = source.match(new RegExp(`^  function ${name}\\([^\\n]*\\n[\\s\\S]*?^  }`, 'm'));
  assert.ok(method, name);
  return method[0];
});
const pauseExpression = [/^  const optionalMovesPaused = .*;$/m, /^  const beingKicked = .*$/m].map(re => source.match(re)[0]).join('\n');

function fixture() {
  const actions = [];
  const seat = { u: 1, v: 2, z: 3, taken: true };
  const seatNode = { classList: { remove() {} } };
  const walker = { key: 'guest', nick: 'Guest', seat, el: seatNode, nm: {}, pending: [], sitting: true, visitSeed: 718 };
  const walkers = new Map([[walker.key, walker]]);
  const agents = { active: false, castLocked: false, stop() { actions.push('stop'); this.active = this.castLocked = false; } };
  const arrivals = [{ nick: 'Guest' }, { nick: 'Other' }];
  const context = {
    window: { worldHall: { agents } },
    hall: {}, houseOut: false, walkers, arrivals,
    modActs: new Map(), director: {},
    performance, AbortSignal,
    specialActors: new Set(),
    L: { walk_route: { rear_portal_to_cross_aisle: [[0, 0, 0]] } },
    LEG_DV: 0.1, rowLight() {}, placeItem() {}, doze() {}, dropBubble() {},
    routeTo() { return [[0, 0, 0], [1, 1, 2]]; },
    markHeld(w) { w.passCard = {}; },
    go(w, path, onArrive) { w.path = path; w.onArrive = onArrive; },
    enterVia(w) { actions.push('return'); w.entered = true; },
    standUp(w) { actions.push('stand'); w.sitting = false; },
    forgetSnapshotMember(key) { actions.push(`forget:${key}`); },
    escort(w) { actions.push(`escort:${w.key}`); },
    removeNick(key) { actions.push(`remove:${key}`); },
    inRoom() { return true; },
    fetch(path, options) { actions.push([path, JSON.parse(options.body)]); return Promise.resolve(); },
  };
  vm.runInNewContext([pauseExpression, ...scripts].join('\n'), context);
  return { actions, walker, agents, context };
}

test('cold Run defers a pass start and continuing an outward walk can finish at the held seat', () => {
  const { actions, walker, agents, context } = fixture();
  agents.active = true;
  context.applyPass(walker, true);
  assert.equal(walker.passWanted, true);
  assert.equal(walker.sitting, true);
  assert.equal(context.availableGuest(walker), false);
  assert.deepEqual(actions, []);

  agents.active = false;
  context.stepOut(walker);
  assert.equal(walker.passStage, 'leaving');
  assert.equal(walker.sitting, false);
  agents.active = agents.castLocked = true;
  context.applyPass(walker, false);
  walker.onArrive(walker);
  assert.equal(walker.passStage, 'outside');
  assert.equal(walker.passWanted, false);
  assert.deepEqual(actions, ['stand']);
  agents.active = false;
  context.applyPass(walker, false);
  assert.equal(walker.passStage, 'returning');
  assert.deepEqual(actions, ['stand', 'return']);
});

test('seat moves wait for a show', () => {
  const { walker, agents, context } = fixture();
  const original = walker.seat;
  const next = { u: 3, v: 4, z: 5, taken: false };
  agents.active = agents.castLocked = true;
  assert.equal(context.moveSeat(walker, next), false);
  assert.equal(walker.seat, original);
  assert.equal(next.taken, false);
  agents.active = agents.castLocked = false;
  assert.equal(context.moveSeat(walker, next), true);
  assert.equal(walker.seat, next);
  assert.equal(next.taken, true);
  assert.equal(original.taken, false);
});

test('guests with pending movement cannot be cast', () => {
  const { walker, context } = fixture();
  assert.equal(context.availableGuest(walker), true);
  for (const flag of ['leaving', 'passWanted', 'passStage', 'pendingSeat', 'pendingReeducation', 'pendingReeduMove', 'reeduOpen']) {
    walker[flag] = true;
    assert.equal(context.availableGuest(walker), false, flag);
    delete walker[flag];
  }
  walker.sitting = false;
  assert.equal(context.availableGuest(walker), false);
});

test('purging an early-stage cast member stops the event and clears stale arrival data', () => {
  const { actions, walker, agents, context } = fixture();
  agents.active = agents.castLocked = true;
  context.specialActors.add(walker);
  context.onPurge('Guest');
  assert.deepEqual(actions, ['forget:guest', 'stop', 'escort:guest']);
  assert.deepEqual(context.arrivals, [{ nick: 'Other' }]);
});

test('optional departures carry the visit seed', () => {
  const { actions, walker, context } = fixture();
  context.tellRoom('kicked', walker, 'home');
  assert.deepEqual(actions, [['/ctl/cmd', { cmd: 'kicked', page: 'auditorium', nick: 'Guest', seed: 718, why: 'home' }]]);
});

test('a delayed usher visit cannot kick during a show or after the guest rejoins', () => {
  const { actions, walker, agents, context } = fixture();
  const usher = {};
  Object.assign(context, {
    dark: () => true,
    faceToward() {},
    visitPath: () => [],
    hold: (staff, seconds, next) => { staff.onArrive = next; },
    returnFromVisit: () => actions.push('back'),
  });
  context.spotVisit(usher, walker);
  usher.onArrive(usher);
  agents.active = agents.castLocked = true;
  usher.onArrive(usher);
  assert.deepEqual(actions, ['back']);

  agents.active = agents.castLocked = false;
  context.spotVisit(usher, walker);
  usher.onArrive(usher);
  context.walkers.set(walker.key, { ...walker, visitSeed: walker.visitSeed + 1 });
  usher.onArrive(usher);
  assert.deepEqual(actions, ['back', 'back']);
});

test('MovieCritic gives his seat to a real guest, and a Reeducate victim always leaves', () => {
  const { walker, context } = fixture();
  const seat = { u: 3, v: 4, z: 5, taken: true };
  context.removeWalker = w => { context.walkers.delete(w.key); w.seat.taken = false; };
  context.walkers.set('#moviecritic', { key: '#moviecritic', labExtra: true, sitting: true, seat });
  assert.equal(context.moveSeat(walker, seat), true);
  assert.equal(walker.seat, seat);
  assert.equal(context.walkers.has('#moviecritic'), false);
  context.walkers.set('pepe', { key: 'pepe', reeduOpen: { kick: 'Guest' } });
  walker.sitting = true;
  assert.equal(context.availableGuest(walker), false);
});
