// Work in eight-pixel cells. Leave the center 768 pixels clear for the hotbar.
const colors = ['#d83a0b', '#ff7b10', '#ffcb39', '#fff2ab'];

export function flames(g, t) {
  if (t <= 25.42 || t >= 27.82) return;
  const age = t - 25.42;
  const strength = Math.min(1, age / .24, (27.82 - t) / .18);
  const tick = Math.floor(age * 12);
  g.save();
  g.globalAlpha *= .68 * strength;
  for (let side = 0; side < 2; side++) {
    g.save();
    g.translate(side ? 1280 : 0, 720);
    g.scale(side ? -8 : 8, -8);
    const phase = tick * .56 + side * 4.2;
    for (let x = 0; x < 32; x++) {
      const taper = (1 - x / 32) ** 1.35;
      const peak = 16 + 7 * Math.sin(.59*x + phase) +
        5 * Math.sin(1.04*x - .63*phase) + 3 * Math.sin(.31*x - phase);
      const height = taper * peak * (.45 + .55 * strength);
      // Separate moving ridges of orange and yellow within the outer silhouette.
      let top = Math.round(height);
      for (let k = 0; k < colors.length && top > 0; k++) {
        const next = k === 3 ? 0 : Math.max(0, Math.min(top - 1,
          Math.round(height * (.73 - .26*k) + taper * 3 * Math.sin(x*.85 + k*1.9 - phase))));
        g.fillStyle = colors[k];
        g.fillRect(x, next, 1, top - next);
        top = next;
      }
    }
    for (let i = 0; i < 5; i++) {
      const lift = (tick + 7*i + 3*side) % 11;
      const x = 2 + 5*i + Math.round(1.5 * Math.sin(phase + i));
      const y = Math.round((16 + lift * 1.5) * (1 - x / 32));
      g.fillStyle = lift < 5 ? colors[2] : colors[1];
      g.fillRect(x, y, 1, lift < 5 ? 2 : 1);
    }
    g.restore();
  }
  g.restore();
}
