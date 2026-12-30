const WALL_BOTTOM = -0.2;
const SIDE_WALL_START = -0.275;
const ACOUSTIC_RIB_PITCH = 14.9 / 210;
export const DADO_BREAKS = [5.2, 6.6, 8, 9.4, 10.8, 12.2, 13.6];
export const DADO_HEIGHTS = [136, 176, 192, 208, 224, 240, 256, 272]
  .map(height => height / Math.sqrt(5400));

function smoothstep(start, end, value) {
  const x = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return x * x * (3 - 2 * x);
}

async function createWallTexture(T, width, height, reverse, dadoHeight, signal) {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = Math.round(canvas.width * height / width);
  const context = canvas.getContext('2d', { alpha: false });
  const image = context.createImageData(canvas.width, canvas.height);
  const pixels = image.data;

  // The original auditorium uses vertical acoustic ribs over an oxblood dado.
  // Sample the ribs in wall units so the end walls and mirrored sides agree.
  let seed = 1729;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const cove = dadoHeight ? [.135, .83] : [.16, .58, .92];
  const columns = Array.from({ length: canvas.width }, (_, index) => {
    const u = (index + 0.5) / canvas.width;
    const along = (reverse ? 1 - u : u) * width;
    const z = SIDE_WALL_START + along;
    let step = 0;
    while (step < DADO_BREAKS.length && z >= DADO_BREAKS[step]) step++;

    const rib = along / ACOUSTIC_RIB_PITCH;
    const phase = rib % 1;
    const shoulder = smoothstep(0, .25, phase) * (1 - smoothstep(.82, 1, phase));
    const spill = cove.reduce((sum, anchor) => sum + Math.exp(-((u - anchor) ** 2) / .011), 0);
    const edge = Math.min(along, width - along);
    return {
      rail: dadoHeight ?? DADO_HEIGHTS[step],
      rib: .78 + .22 * shoulder,
      groove: 1 - smoothstep(.04, .145, Math.abs(phase - .19)),
      offset: (Math.floor(rib) % 4) * .24,
      edge: 0.62 + 0.38 * smoothstep(0, 0.95, edge),
      wash: .43 + .57 * spill,
      thread: random() - 0.5
    };
  });

  for (let py = 0; py < canvas.height; py++) {
    if (py % 128 === 0) {
      await new Promise(resolve => setTimeout(resolve, 0));
      signal?.throwIfAborted();
    }
    const y = WALL_BOTTOM + height * (1 - (py + 0.5) / canvas.height);
    const fromCeiling = WALL_BOTTOM + height - y;
    const upperWash = smoothstep(0.05, 1.4, fromCeiling)
      * (1 - 0.63 * smoothstep(1.6, 5.5, fromCeiling));
    const baseShade = 0.61 + 0.39 * smoothstep(0.05, 1.07, y - WALL_BOTTOM);

    for (let px = 0; px < canvas.width; px++) {
      const { rail, rib, edge, wash, thread, groove, offset } = columns[px];
      const aboveRail = y - rail;
      const grain = (random() - 0.5) * 5 + thread * 2.5;
      const index = (py * canvas.width + px) * 4;

      if (aboveRail > 0) {
        // The original pleats are split by short, staggered dark grooves.
        const slot = (y / .34 + offset) % 1;
        const slat = rib * (1 - .67 * groove * smoothstep(.02,.13,slot) * (1-smoothstep(.74,.94,slot)));
        const reflected = upperWash * wash * smoothstep(.28, .88, fromCeiling);
        const lipShade = .68 + .32 * smoothstep(0, .32, aboveRail);
        const value = slat * edge * lipShade;
        pixels[index] = (43 + 93 * reflected) * value + grain;
        pixels[index + 1] = (17 + 62 * reflected) * value + grain;
        pixels[index + 2] = (20 + 31 * reflected) * value + grain;
      } else {
        const receive = 0.85 + 0.15 * wash;
        const lipShade = 0.68 + 0.32 * smoothstep(0.015, 0.14, -aboveRail);
        const value = edge * baseShade * receive * lipShade;
        pixels[index] = 54 * value + grain;
        pixels[index + 1] = 19 * value + grain;
        pixels[index + 2] = 21 * value + grain;
      }
      pixels[index + 3] = 255;
    }
  }

  context.putImageData(image, 0, 0);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// Plane UVs run toward the rear on the east wall and toward the screen on the
// west wall. End walls have a single dado height to close each corner.
export async function createWallFinish(T, width, height, {
  reverse = false,
  dadoHeight = width === 17.96 ? DADO_HEIGHTS[0] : undefined
} = {}, signal) {
  const map = await createWallTexture(T, width, height, reverse, dadoHeight, signal);
  return new T.MeshBasicMaterial({map});
}
