export async function render(name, tile) {
  const job = await window.GLEmotes.emoteFrames(name);
  const frame = job?.frames[0];
  if (!frame) return;
  const scale = Math.min(tile.width / job.w, tile.height / job.h);
  const width = job.w * scale, height = job.h * scale;
  const context = tile.getContext('2d');
  context.clearRect(0, 0, tile.width, tile.height);
  context.drawImage(frame.src, frame.sx, frame.sy, frame.sw, frame.sh,
    (tile.width - width) / 2, (tile.height - height) / 2, width, height);
}
