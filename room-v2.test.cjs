'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createRoom } = require('./shared/room');
const { join } = require('node:path');

function setup(t, options = {}) {
  t.mock.timers.enable({ apis: ['Date', 'setInterval'], now: 1_000_000 });
  const layoutFile = join(__dirname, 'roxy3d/qa11/cinema_layout_16.json');
  const room = createRoom({ layoutFile, lobbyQueue: true, ...options });
  t.after(() => room.close());
  return room;
}

test('a rush preserves the Lab queue, new signups, and seat reservations', t => {
  const room = setup(t);
  room.subscribe('lobby', 'lobby', () => {}, { caps: ['handoff'] });
  const report = () => room.screenState({ page: 'lobby', id: 'lobby', roomReady: true, chatters: [] });
  room.command({ cmd: 'who', value: 'cinema' });
  room.command({ cmd: 'lobbyQueue', target: 'entrance', on: true });
  room.command({ cmd: 'add', nick: 'First' });
  const seat = room.summary(false, true).auditorium.audience.seats[0];
  assert.equal(room.command({ cmd: 'lobbyQueue', target: 'reserve', nick: 'First', seat }).error, undefined);
  room.rush();
  room.chatFrame('MSG {"nick":"Second","data":"!cinema"}');
  report();
  t.mock.timers.tick(9900);
  assert.equal(room.snapshot('lobby').roster.length, 0);
  assert.equal(room.summary().lobby.queue.waiting, 2);
  report();
  t.mock.timers.tick(100);
  assert.equal(room.snapshot('lobby').roster[0]?.heldSeat, seat);
  assert.equal(room.summary().lobby.queue.waiting, 1);
});

test('ending Everyone leaves early restores only guests still in the room and preserves waiting guests', t => {
  const room = setup(t);
  const events = [];
  room.subscribe('auditorium', 'hall', line => events.push(JSON.parse(line)));
  const [a, b] = room.summary(false, true).auditorium.audience.seats;
  const hall = room.state.pages.auditorium;
  hall.roster.push(
    { nick: 'Stay', key: 'stay', seed: 1, seat: a },
    { nick: 'Gone', key: 'gone', seed: 2, seat: b },
    { nick: 'Waiting', key: 'waiting', seed: 3, seat: null },
  );
  const everyoneLeaves = on => room.command({ page: 'auditorium', cmd: 'houseOut', on });
  everyoneLeaves(true);
  assert.deepEqual(hall.roster.map(e => e.key), ['waiting']);
  room.screenState({ page: 'auditorium', id: 'hall', chatters: [
    { nick: 'Stay', status: 'seat B' },
    { nick: 'Waiting', status: 'waiting outside' },
  ] });
  everyoneLeaves(false);
  assert.deepEqual(hall.roster.map(e => e.key), ['stay', 'waiting']);
  assert.equal(hall.roster[0].seat, a);
  assert.equal(events.findLast(e => e.t === 'snapshot').show.houseOut, false);
});

test('a cataclysm waits for a show, Reset all never does, and reset restores the gates', t => {
  let playing = true;
  const room = setup(t, { specialActive: () => playing });
  const events = [];
  room.subscribe('auditorium', 'hall', line => events.push(JSON.parse(line)));
  const quake = on => room.command({ cmd: 'cataclysm', on });
  assert.match(quake(true).error, /playing show/);
  playing = false;
  assert.equal(quake(true).ok, true);
  assert.equal(room.snapshot('lobby').cataclysm.at, 1_001_200);
  assert.equal(events.at(-1).t, 'cataclysm');
  t.mock.timers.tick(56_200);
  room.command({ cmd: 'cataclysm-hall', page: 'auditorium' });
  assert.equal(room.summary().cataclysm.hall, 1_058_800);
  playing = true;
  assert.equal(quake(false).ok, true);
  assert.equal(room.summary().cataclysm.repair, 1_056_200);
  t.mock.timers.tick(7001);
  assert.equal(room.summary().cataclysm, null);
  playing = false;
  room.command({ cmd: 'lobbyQueue', target: 'entrance', on: true });
  room.command({ cmd: 'add', nick: 'Waiting' });
  playing = true;
  room.startOver();   // (the screens stop the show themselves on 'clear')
  assert.deepEqual(room.summary().lobby.queue, {
    waiting: 0, intakeOpen: true, entranceOpen: false, fastFill: false, joinOverlay: false, lobbyConnected: false,
  });
});

test('idle reset is disabled by default and opt-in sleep ends when a screen opens', t => {
  const manual = setup(t);
  const automatic = createRoom({ lobbyQueue: true, idleMs: 2000 });
  t.after(() => automatic.close());
  manual.command({ cmd: 'add', nick: 'Manual' });
  automatic.command({ cmd: 'add', nick: 'Automatic' });
  t.mock.timers.tick(1000);   // (the first look at the clock starts the idle time)
  t.mock.timers.tick(3000);
  assert.equal(manual.summary().lobby.queue.waiting, 1);
  assert.equal(automatic.summary().lobby.queue.waiting, 0);
  assert.equal(automatic.summary().asleep, true);
  automatic.subscribe('lobby', 'lobby', () => {});
  t.mock.timers.tick(1000);
  assert.equal(automatic.summary().asleep, false);
});

// Astra's review of the port, 29 Dec 2026 (roxy3d/NOTES-155)
const fs = require('node:fs'), os = require('node:os');
test('a late exit of an earlier visit never removes the newer one, with the queue off', t => {
  const room = createRoom({ layoutFile: join(__dirname, 'roxy3d/qa11/cinema_layout_16.json') });
  t.after(() => room.close());
  room.command({ cmd: 'add', page: 'auditorium', nick: 'Guest' });
  const visit = room.snapshot('auditorium').roster[0];
  assert.ok(visit);
  room.command({ cmd: 'kicked', page: 'auditorium', nick: 'Guest', seed: visit.seed + 1, why: 'kicked' });
  assert.equal(room.snapshot('auditorium').roster.length, 1);
  room.command({ cmd: 'kicked', page: 'auditorium', nick: 'Guest', seed: visit.seed, why: 'kicked' });
  assert.equal(room.snapshot('auditorium').roster.length, 0);
});
test('switching the queue starts an empty room, and the old one never writes again', () => {
  const dir = fs.mkdtempSync(join(os.tmpdir(), 'cinema-switch-')), file = join(dir, 'room.json');
  const make = lobbyQueue => createRoom({ file, lobbyQueue, layoutFile: join(__dirname, 'roxy3d/qa11/cinema_layout_16.json') });
  const first = make(false);
  first.command({ cmd: 'add', page: 'auditorium', nick: 'Old' });
  first.command({ cmd: 'houseOut', page: 'auditorium', on: true });
  first.empty(); first.close();
  const second = make(true);
  first.command({ cmd: 'add', page: 'auditorium', nick: 'Late' });
  first.flush();
  second.command({ cmd: 'who', value: 'cinema' });
  assert.equal(second.summary().auditorium.show.houseOut, false);
  second.empty(); second.close();
  const third = make(false);
  assert.equal(third.snapshot('auditorium').roster.length, 0);
  assert.equal(third.summary().joinCommand, false);
  third.close();
  fs.unlinkSync(file); fs.rmdirSync(dir);
});

test('Everyone leaves cancelled: a talker still in the seat keeps seat, visit and avatar', t => {
  const names = new Set(['YEE', 'PEPE']);
  const room = createRoom({ emoteNames: () => names, layoutFile: join(__dirname, 'roxy3d/qa11/cinema_layout_16.json') });
  t.after(() => room.close());
  room.command({ cmd: 'who', page: 'lobby', value: 'everyone' });
  room.subscribe('auditorium', 'hall', () => {});
  room.command({ cmd: 'add', page: 'auditorium', nick: 'Front', emote: 'YEE' });
  const before = { ...room.snapshot('auditorium').roster[0] };
  room.command({ cmd: 'houseOut', page: 'auditorium', on: true });
  room.chatFrame('MSG ' + JSON.stringify({ nick: 'Front', data: 'hello PEPE', features: [] }));
  const again = room.snapshot('auditorium').roster.find(e => e.key === 'front');
  assert.notEqual(again.seed, before.seed);
  room.screenState({ id: 'hall', page: 'auditorium', chatters: [{ nick: 'Front', seed: before.seed, status: 'seat ' + before.seat }, { nick: 'Front', seed: again.seed, status: 'waiting outside' }] });
  room.command({ cmd: 'houseOut', page: 'auditorium', on: false });
  const after = room.snapshot('auditorium').roster.filter(e => e.key === 'front');
  assert.equal(after.length, 1);
  assert.deepEqual([after[0].seat, after[0].seed, after[0].emote], [before.seat, before.seed, before.emote]);
});
