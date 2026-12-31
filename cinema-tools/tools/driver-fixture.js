// Injected only into the existing Fill handler in the owned rehearsal viewer.
function rehearsalFixture(open, rows, count, seed, layout) {
  const emotes = ['PEPE', 'YEE', 'PepoPunch', 'ALARMA', 'Askers', 'SHROOMSTINY'];
  let randomState = seed >>> 0;
  const next = () => randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
  const order = layout === 'edge'
    ? (a, b) => a.seat.v - b.seat.v || a.seat.u - b.seat.u
    : (a, b) => a.seat.v - b.seat.v || b.seat.u - a.seat.u;
  // Start with regular seats so the fixture works with ordinary and role-based shows.
  // Keep adjacent seats together for Kiss Cam and other neighbor eligibility checks.
  const regular = open.filter(entry => entry.seat.row !== rows[0]).sort(order);
  const front = open.filter(entry => entry.seat.row === rows[0]).sort(order);
  const rotation = next() % emotes.length;
  return regular.concat(front).slice(0, count).map(({seat, j}, index) => ({
    seat,
    j,
    seed: next(),
    emote: seat.row === rows[0] ? 'YEE' : emotes[(rotation + index) % emotes.length],
  }));
}
