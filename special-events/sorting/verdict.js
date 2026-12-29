export const VERDICT_AT = 15.94;
export const VERDICT_DURATION = 2.7;

// The canonical DGG portraits are both stills in the room's local 4× pack.
const avatars = {
  YEE: '5fc6379283054.png',
  PEPE: '61aa01936f872.png',
};

const appearance = `
  .sorting-verdict {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
    color: #fff6dd;
    isolation: isolate;
  }
  .sorting-verdict[data-house="YEE"] {
    --ink: #211005;
    --light: #ffdb87;
    --spark: #ffbd60;
    --smoke: #59310b;
  }
  .sorting-verdict[data-house="PEPE"] {
    --ink: #041812;
    --light: #bfffe0;
    --spark: #76f2c3;
    --smoke: #124135;
  }
  .sorting-verdict-shade {
    position: absolute;
    inset: 0;
    background: radial-gradient(ellipse at 50% 58%, transparent 7%, var(--ink) 75%),
      linear-gradient(0deg, var(--ink), transparent 45%);
  }
  .sorting-verdict-burst {
    position: absolute;
    inset: 0;
    background: radial-gradient(ellipse 45% 61% at 77% 58%, var(--light), transparent 82%);
    mix-blend-mode: screen;
  }
  .sorting-verdict-crest {
    position: absolute;
    left: 77%;
    top: 60%;
    width: 324px;
    height: 324px;
    display: grid;
    place-items: center;
  }
  /* Reuse the painted crest and masked ring during the reveal and spin. */
  .sorting-verdict-crest,
  .sorting-verdict-ticks,
  .sorting-verdict-halo,
  .sorting-verdict-type {
    will-change: transform;
  }
  .sorting-verdict-disc {
    position: absolute;
    inset: 23px;
    border-radius: 50%;
    border: 2px solid var(--light);
    outline: 1px solid var(--spark);
    outline-offset: 12px;
    background: radial-gradient(circle at 50% 60%, var(--smoke), var(--ink) 72%);
    box-shadow: inset 0 0 45px var(--smoke), 0 0 40px var(--smoke), 0 15px 35px #000a;
  }
  .sorting-verdict-halo {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    border: 2px solid var(--spark);
    box-shadow: 0 0 44px var(--spark);
  }
  .sorting-verdict-ticks {
    position: absolute;
    inset: 5px;
    border-radius: 50%;
    background: repeating-conic-gradient(from 0deg, var(--light) 0deg 1deg, transparent 1deg 15deg);
    -webkit-mask: radial-gradient(transparent 66%, #000 67% 69%, transparent 70%);
    mask: radial-gradient(transparent 66%, #000 67% 69%, transparent 70%);
  }
  .sorting-verdict-avatar {
    position: relative;
    width: 218px;
    height: 203px;
    object-fit: contain;
    image-rendering: auto;
    filter: drop-shadow(0 8px 10px #000) drop-shadow(0 0 13px var(--spark));
  }
  .sorting-verdict-motes {
    position: absolute;
    left: 77%;
    top: 60%;
    width: 0;
    height: 0;
  }
  .sorting-verdict-motes i {
    position: absolute;
    width: 9px;
    height: 9px;
    background: var(--light);
    box-shadow: 0 0 18px var(--spark);
  }
  .sorting-verdict-type {
    position: absolute;
    left: 77%;
    top: 73%;
    width: 830px;
    text-align: center;
    text-shadow: 0 4px 5px #000, 0 0 32px var(--ink);
  }
  .sorting-verdict-house {
    margin: 0 auto;
    width: max-content;
    min-width: 520px;
    box-sizing: border-box;
    padding: 14px 90px 18px;
    color: var(--light);
    font: 700 83px/1 Georgia, serif;
    letter-spacing: .06em;
    white-space: nowrap;
    background:
      linear-gradient(90deg, transparent, var(--spark) 23% 77%, transparent) top / 100% 1px no-repeat,
      linear-gradient(90deg, transparent, var(--spark) 23% 77%, transparent) bottom / 100% 1px no-repeat,
      linear-gradient(90deg, transparent, var(--ink) 18% 82%, transparent);
  }
  .sorting-verdict-guest {
    margin: 16px auto 0;
    width: max-content;
    max-width: 700px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    padding: 3px 48px 5px;
    color: #fff6dd;
    font: 650 38px/1.15 system-ui, sans-serif;
    background: linear-gradient(90deg, transparent, var(--ink) 18% 82%, transparent);
  }
`;

const clamp = value => Math.max(0, Math.min(value, 1));
const smooth = value => {
  const p = clamp(value);
  return p * p * (3 - 2 * p);
};

export function createVerdict(win, marks, signal) {
  const doc = win.document;
  const pictures = new Map();
  let el, shade, burst, crest, halo, ticks, motes, type, houseText, guestText;
  let currentHouse = null;

  function node(tag, className, parent) {
    const item = doc.createElement(tag);
    item.className = className;
    parent?.append(item);
    return item;
  }

  async function prepare() {
    signal?.throwIfAborted();
    await Promise.all(Object.entries(avatars).map(async ([house, filename]) => {
      const img = node('img', 'sorting-verdict-avatar');
      img.alt = '';
      const abort = () => img.removeAttribute('src');
      signal?.addEventListener('abort', abort, {once: true});
      img.src = '/dgg/emote-img?u=' + encodeURIComponent('https://r2cdn.destiny.gg/emotes/' + filename);
      try {
        await img.decode();
        signal?.throwIfAborted();
        pictures.set(house, img);
      } catch {
        signal?.throwIfAborted();
        // The verdict remains legible if a local portrait is missing.
      } finally {
        signal?.removeEventListener('abort', abort);
      }
    }));
  }

  function attach() {
    el = node('div', 'sorting-verdict');
    el.hidden = true;
    el.setAttribute('aria-live', 'polite');
    node('style', '', el).textContent = appearance;
    shade = node('div', 'sorting-verdict-shade', el);
    burst = node('div', 'sorting-verdict-burst', el);
    const particles = node('div', 'sorting-verdict-motes', el);
    motes = Array.from({length: 27}, (_, i) => ({
      element: node('i', '', particles),
      angle: i * 2.399963,
      radius: 155 + i * 119 % 363,
      size: .28 + i * 31 % 17 / 23,
      delay: i % 5 * .038,
    }));
    crest = node('div', 'sorting-verdict-crest', el);
    halo = node('div', 'sorting-verdict-halo', crest);
    node('div', 'sorting-verdict-disc', crest);
    ticks = node('div', 'sorting-verdict-ticks', crest);
    type = node('div', 'sorting-verdict-type', el);
    houseText = node('div', 'sorting-verdict-house', type);
    guestText = node('div', 'sorting-verdict-guest', type);
    marks.append(el);
  }

  function frame(seconds, house, guest) {
    const t = seconds - VERDICT_AT;
    el.hidden = t < 0 || t >= VERDICT_DURATION;
    if (el.hidden) return;
    if (currentHouse !== house) {
      pictures.get(currentHouse)?.remove();
      const img = pictures.get(house);
      if (img) crest.append(img);
      el.dataset.house = house;
      houseText.textContent = 'HOUSE ' + house;
      currentHouse = house;
    }
    if (guestText.textContent !== guest) guestText.textContent = guest;

    const appear = smooth(t / .16);
    const exit = smooth((t - 2.18) / (VERDICT_DURATION - 2.18));
    const impact = Math.exp(-t * 7);
    const shove = .28 * (1 - Math.exp(-t * 30)) * Math.exp(-t * 5.5);
    const scale = .42 + .46 * smooth(t / .17) + shove;
    el.style.opacity = appear * (1 - exit);
    shade.style.opacity = .47 + impact * .14;
    burst.style.opacity = (1 - Math.exp(-t * 45)) * impact * .48;
    crest.style.transform = `translate(-50%, ${-50 - exit * 10}%) scale(${scale})`;
    halo.style.transform = `scale(${1 + .75 * smooth(t / .63)})`;
    halo.style.opacity = (1 - smooth(t / .76)) * .78;
    ticks.style.transform = `rotate(${-24 + 24 * smooth(t / .72) + t * 4}deg)`;
    const titleIn = smooth((t - .065) / .19);
    type.style.opacity = titleIn;
    type.style.transform = `translate(-50%, ${(1 - titleIn) * 30 - exit * 17}px) scale(${.78 + .12 * titleIn + .22 * shove})`;
    for (const {element, angle, radius, size, delay} of motes) {
      const time = Math.max(0, t - delay);
      const travel = .20 + .85 * (1 - Math.exp(-time * 2.8));
      const x = Math.cos(angle) * radius * travel * 1.24;
      const y = Math.sin(angle) * radius * travel - time * 22;
      element.style.opacity = smooth(time / .12) * (1 - smooth((time - .42) / 1.68)) * size;
      element.style.transform = `translate(${x}px, ${y}px) rotate(${45 + time * 28}deg) scale(${size})`;
    }
  }

  function close() {
    el?.remove();
    el = shade = burst = crest = halo = ticks = motes = type = houseText = guestText = null;
    currentHouse = null;
  }

  return {prepare, attach, frame, close, dispose() { close(); pictures.clear(); }};
}
