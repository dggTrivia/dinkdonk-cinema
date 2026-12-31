() => {
  const canvas = document.createElement("canvas");
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  canvas.style.cssText = "position:fixed;inset:0";
  const label = document.createElement("div");
  label.style.cssText = "position:fixed;left:16px;top:16px;width:48px;height:48px;background:#102030";
  const frame = document.createElement("iframe");
  frame.style.display = "none";
  document.body.replaceChildren(canvas, label, frame);
  const room = frame.contentDocument;
  room.open();
  room.write("<!doctype html><title>Calibration audio</title>");
  room.close();
  const graphics = canvas.getContext("2d");
  let animation;
  function paint(t) {
    graphics.fillStyle = "#102030";
    graphics.fillRect(0, 0, canvas.width, canvas.height);
    graphics.fillStyle = "#41758a";
    graphics.fillRect(t / 4 % canvas.width, 110, 120, 120);
    animation = requestAnimationFrame(paint);
  }
  animation = requestAnimationFrame(paint);
  let audio;
  window.__cinemaCalibration = {
    async run() {
      audio = new frame.contentWindow.AudioContext();
      const volume = audio.createGain();
      volume.gain.value = 0;
      volume.connect(audio.destination);
      const oscillator = audio.createOscillator();
      oscillator.frequency.value = 997;
      oscillator.connect(volume);
      oscillator.start();
      await audio.resume();
      const start = performance.now();
      const cueTimes = [];
      const beats = [1000, 2800, 4600];
      return new Promise(resolve => {
        function tick(time) {
          const elapsed = time - start;
          if (time >= start + beats[cueTimes.length]) {
            label.style.background = "#ff00ff";
            volume.gain.setValueAtTime(.3, audio.currentTime);
            volume.gain.setValueAtTime(0, audio.currentTime + .2);
            cueTimes.push(performance.timeOrigin + performance.now());
          }
          if (elapsed - beats[cueTimes.length - 1] >= 200) label.style.background = "#102030";
          if (elapsed >= 5250) resolve(cueTimes);
          else requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    },
    async close() {
      cancelAnimationFrame(animation);
      if (audio && audio.state !== "closed") await audio.close();
    }
  };
}
