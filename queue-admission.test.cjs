'use strict';

const assert = require('node:assert/strict');
const { mkdtempSync, rmdirSync, unlinkSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');
const { createRoom } = require('./shared/room');

function setup(t, front, regular) {
  t.mock.timers.enable({ apis: ['Date', 'setInterval'], now: 1_000_000 });
  const dir = mkdtempSync(join(tmpdir(), 'cinema-admission-'));
  const layoutFile = join(dir, 'layout.json');
  writeFileSync(layoutFile, JSON.stringify({ rows: [
    { row: 'A', seat_u_by_block: { main: front } },
    { row: 'B', seat_u_by_block: { main: regular } },
  ] }));
  const emotes = new Set(['PEPE', 'YEE', 'YeeLaugh']);
  const room = createRoom({ layoutFile, lobbyQueue: true, emoteNames: () => emotes });
  t.after(() => {
    room.close();
    unlinkSync(layoutFile);
    rmdirSync(dir);
  });
  room.subscribe('lobby', 'test-screen', () => {}, { caps: ['handoff'] });
  room.command({ cmd: 'who', value: 'cinema' });
  return {
    room,
    chat(nick, data) { room.chatFrame(`MSG ${JSON.stringify({ nick, data })}`); },
    entrance(on) { room.command({ cmd: 'lobbyQueue', target: 'entrance', on }); },
    reserve(nick, seat) {
      const result = room.command({ cmd: 'lobbyQueue', target: 'reserve', nick, seat });
      assert.equal(result.error, undefined);
    },
    walkers() { return room.snapshot('lobby').roster; },
    queue() {
      return room.summary(false, true).auditorium.audience.guests
        .filter(([, page]) => page === 'queue').map(([nick]) => nick);
    },
    step(ms = 100, seen = room.snapshot('lobby').roster) {
      room.screenState({ page: 'lobby', id: 'test-screen', roomReady: true,
        chatters: seen.map(({ nick, seed }) => ({ nick, seed, status: 'lobby' })) });
      t.mock.timers.tick(ms);
    },
  };
}

test('the oldest signup walks first while regular seats are plentiful', t => {
  const { room, chat, entrance, step, walkers, queue } = setup(t, [6], [6, 7, 8]);
  chat('first', '!cinema PEPE');
  assert.equal(room.summary(false, true).auditorium.audience.yeePriority, false);
  chat('yee', '!cinema YEE');
  chat('first', '!cinema PEPE');
  entrance(true);
  step();
  assert.deepEqual(walkers().map(e => e.nick), ['first']);
  assert.deepEqual(queue(), ['yee']);
});

test('near capacity, Yee guests walk in FIFO order and holds and bookings stay assigned', t => {
  const { room, chat, entrance, reserve, step, walkers, queue } = setup(t, [6, 7], [6, 7, 8, 9]);
  room.state.pages.auditorium.roster.push({ key: 'seated', nick: 'seated', seat: 'B:main:6' });
  reserve('holder', 'B:main:7');
  chat('holder', '!cinema PEPE');
  entrance(true);
  step();
  assert.equal(walkers()[0].heldSeat, 'B:main:7');

  reserve('reserved', 'B:main:8');
  chat('plain', '!cinema PEPE');
  chat('firstYee', '!cinema YEE');
  chat('reserved', '!cinema YEE');
  chat('laterYee', '!cinema YeeLaugh');
  assert.equal(room.summary(false, true).auditorium.audience.yeePriority, true);
  for (let i = 0; i < 4; i++) step(6500);

  assert.deepEqual(walkers().map(e => e.nick), ['holder', 'firstYee', 'laterYee', 'plain', 'reserved']);
  assert.ok(walkers().slice(1, 3).every(e => e.heldSeat.startsWith('A:')));
  assert.deepEqual(walkers().slice(3).map(e => e.heldSeat), ['B:main:9', 'B:main:8']);
  assert.deepEqual(queue(), []);
});

test('with the front row filled, Yee guests wait their turn for a regular seat', t => {
  const { room, chat, entrance, step, walkers, queue } = setup(t, [6], [6]);
  room.state.pages.auditorium.roster.push({ key: 'seated', nick: 'seated', seat: 'A:main:6' });
  chat('first', '!cinema PEPE');
  chat('yee', '!cinema YEE');
  assert.equal(room.summary(false, true).auditorium.audience.yeePriority, false);
  entrance(true);
  step();
  assert.deepEqual(walkers().map(e => [e.nick, e.heldSeat]), [['first', 'B:main:6']]);
  assert.deepEqual(queue(), ['yee']);
});

test('a front-only room admits a Yee behind a waiting guest whose selected avatar is Pepe', t => {
  const { room, chat, reserve, entrance, step, walkers, queue } = setup(t, [6], [6]);
  reserve('owner', 'B:main:6');
  chat('plain', '!cinema PEPE');
  chat('plain', 'YEE');
  entrance(true);
  step();
  assert.deepEqual(walkers(), []);
  assert.equal(room.summary(false, true).auditorium.audience.reason, 'Only restricted front seats left');

  chat('yee', 'YeeLaugh');
  chat('yee', '!cinema');
  step();
  assert.deepEqual(walkers().map(e => [e.nick, e.emote, e.heldSeat]), [['yee', 'YeeLaugh', 'A:main:6']]);
  assert.deepEqual(queue(), ['plain']);
});

test('a lost visit restores signup order, seating preference and chosen avatar', t => {
  const { room, chat, reserve, entrance, step, walkers, queue } = setup(t, [6], [6, 7, 10]);
  reserve('friend', 'B:main:6');
  chat('first', '!cinema PEPE');
  chat('first', '!sitwith @Friend');
  chat('second', '!cinema PEPE');
  entrance(true);
  step();
  assert.equal(walkers()[0].heldSeat, 'B:main:7');
  entrance(false);
  chat('first', 'YEE');
  for (let i = 0; i < 61; i++) step(1000, []);
  assert.deepEqual(walkers(), []);
  assert.deepEqual(queue(), ['first', 'second']);

  entrance(true);
  step();
  const [recovered] = walkers();
  assert.deepEqual([recovered.nick, recovered.emote, recovered.sitWith, recovered.heldSeat],
    ['first', 'PEPE', 'friend', 'B:main:7']);
  const result = room.command({ cmd: 'left', nick: 'first', screen: 'test-screen', seed: recovered.seed, entered: true, emote: 'YEE' });
  assert.equal(result, 'accepted');
  const [seated] = room.snapshot('auditorium').roster;
  assert.deepEqual([seated.nick, seated.emote, seated.seat], ['first', 'PEPE', 'B:main:7']);
});
