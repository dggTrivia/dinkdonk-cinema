const RATTED = new URL('../../avatar-4x/images/67ebde3eea7da.png', import.meta.url);

const polygon = (context, points) => {
  context.beginPath();
  points.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
  context.closePath();
  context.fill();
};

// Transform only the source costume pixels. The original face, dark microphone,
// alpha and lower silhouette remain those of the installed RATTED portrait.
export async function prepareWhite(win, signal) {
  const response = await fetch(RATTED, {signal});
  if (!response.ok) throw Error('The original RATTED texture is missing.');
  const original = await win.createImageBitmap(await response.blob());
  try {
    signal.throwIfAborted();
    const [width, height] = [original.width, original.height];
    const paint = win.document.createElement('canvas');
    paint.width = width;
    paint.height = height;
    const context = paint.getContext('2d', {willReadFrequently:true});
    context.drawImage(original, 0, 0);
    const pixels = context.getImageData(0, 0, width, height);

    context.clearRect(0, 0, width, height);
    context.fillStyle = '#fff';
    context.filter = 'blur(1.4px)';
    polygon(context, [[0,0],[140,0],[140,64],[128,72],[111,72],[105,67],[94,66],[81,74],[63,83],[50,88],[33,91],[0,87]]);
    polygon(context, [[0,91],[28,88],[43,92],[56,102],[67,115],[68,140],[0,140]]);
    polygon(context, [[100,106],[116,103],[140,105],[140,140],[95,140],[100,126]]);
    const mask = context.getImageData(0, 0, width, height).data;
    for (let i = 0; i < pixels.data.length; i += 4) {
      const [r, g, b, a] = pixels.data.subarray(i, i + 4);
      if (!a || !mask[i + 3]) continue;
      const y = (i / 4 / width) | 0;
      const luminance = .2126*r + .7152*g + .0722*b;
      const warmSkin = r - b > 27 && r - g > 15 && luminance > 45;
      const strength = mask[i + 3] / 255 * (warmSkin && y > 68 ? .01 : 1);
      const cloth = y > 90;
      const value = Math.min(250, (cloth ? 110 : 126) + luminance * (cloth ? 1.34 : .91));
      pixels.data[i] = r + (value - r) * strength;
      pixels.data[i + 1] = g + (value - 3 - g) * strength;
      pixels.data[i + 2] = b + (value - 13 - b) * strength;
    }
    context.filter = 'none';
    context.putImageData(pixels, 0, 0);
    const white = await win.createImageBitmap(paint);
    if (signal.aborted) {
      white.close();
      signal.throwIfAborted();
    }
    return white;
  } finally {
    original.close();
  }
}
