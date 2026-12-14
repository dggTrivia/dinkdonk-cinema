// Keep OBS room state warm while spending render time only where it is visible.
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const port = params.get('renderbridge') || (location.port === '19070' ? '19090' : '');
  const listeners = new Set();
  const movementPulses = new Set();
  const mode = { value: 'full' };
  let presented = null;

  function setMode(next) {
    if (next === mode.value) return;
    mode.value = next;
    document.documentElement.dataset.cinemaRender = next;
    for (const change of listeners) change(next);
  }

  function start(draw, resetClock) {
    let raf = 0;
    let timer = 0;
    let lastDraw = 0;
    let lastEffects = -Infinity;
    function drawSafely(now, effects = mode.value === 'full' || (mode.value === 'background' && now - lastEffects >= 250)) {
      lastDraw = performance.now();
      if (effects) lastEffects = now;
      try { draw(now, effects); }
      catch (error) { console.error('[cinema] room frame', error); }
    }
    function schedule() {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      resetClock(performance.now());
      if (mode.value === 'sleep') return;
      if (mode.value === 'reduced') {
        const tick = () => {
          timer = setTimeout(tick, 100);
          drawSafely(performance.now());
        };
        tick();
        return;
      }
      const frame = now => {
        raf = requestAnimationFrame(frame);
        drawSafely(now);
      };
      const watchdog = () => {
        timer = setTimeout(watchdog, 80);
        if (performance.now() - lastDraw > 150) drawSafely(performance.now());
      };
      raf = requestAnimationFrame(frame);
      timer = setTimeout(watchdog, 80);
    }
    // An OBS-hidden page can throttle both animation frames and timers. The bridge's socket can still deliver movement ticks.
    movementPulses.add(() => {
      const now = performance.now();
      if (mode.value !== 'sleep' && now - lastDraw > 150) drawSafely(now, false);
    });
    listeners.add(schedule);
    schedule();
  }

  function observe() {
    if (!window.obsstudio || !/^\d{2,5}$/.test(port) || params.get('roomrender') === '0') return;
    const page = window.DD_ROOM_PAGE;
    const style = document.createElement('style');
    style.textContent = 'html[data-cinema-render="sleep"] *, html[data-cinema-render="sleep"] *::before, html[data-cinema-render="sleep"] *::after { animation-play-state: paused !important; }';
    document.head.append(style);
    let visibleAt = -Infinity;
    let observed = 'full';
    const apply = () => setMode(performance.now() - visibleAt < 1200 ? 'full' : observed);
    window.addEventListener('obsSourceVisibleChanged', event => {
      if (event.detail?.visible) {
        visibleAt = performance.now();
        setMode('full');
        setTimeout(apply, 1200);
      } else if (event.detail?.visible === false) {
        visibleAt = -Infinity;
        apply();
      }
    });
    async function connect() {
      const authority = `${location.hostname}:${port}`;
      try {
        const response = await fetch(`http://${authority}/room-render/capability`, { signal: AbortSignal.timeout(2000) });
        if (!(await response.json()).roomRender) throw new Error('Render modes unavailable');
      } catch {
        // An older bridge would mistake this observer for the projector's control socket.
        setTimeout(connect, 5000);
        return;
      }
      const ws = new WebSocket(`ws://${authority}/room-render?page=${page}`);
      ws.onmessage = event => {
        try {
          const update = JSON.parse(event.data);
          const { renderMode: next, movementPulse } = update;
          presented = update.presented ?? null;
          if (next === 'full' || next === 'background' || next === 'reduced' || next === 'sleep') {
            observed = next;
            apply();
          }
          if (movementPulse === true) for (const pulse of movementPulses) pulse();
        } catch { /* Older bridges do not send render modes. */ }
      };
      ws.onclose = () => {
        presented = null;
        observed = 'full';
        apply();
        setTimeout(connect, 3000);
      };
    }
    connect();
  }

  window.CinemaRoomRender = {
    get presented() { return presented; },
    get full() { return mode.value === 'full'; },
    get sleeping() { return mode.value === 'sleep'; },
    onChange: listener => listeners.add(listener),
    start,
  };
  observe();
})();
