// Tools-owned controls. All seating and acknowledgements use the real auditorium.
document.addEventListener('DOMContentLoaded', () => {
  const tools = document.createElement('div');
  tools.className = 'scene';
  tools.setAttribute('aria-label', 'QA guest fixture');
  tools.innerHTML = '<strong>QA guests <span id="lab-count">0</span></strong>' +
    '<button type="button" id="lab-fill" disabled>Fill</button>' +
    '<button type="button" id="qa-fixture-clear" disabled>Clear</button>' +
    '<span id="lab-feedback" role="status"></span>';
  const host = document.querySelector('header .top-in');
  if (!host) throw Error('QA fixture needs the control header');
  host.append(tools);
  const fill = tools.querySelector('#lab-fill');
  const clear = tools.querySelector('#qa-fixture-clear');
  const count = tools.querySelector('#lab-count');
  const feedback = tools.querySelector('#lab-feedback');
  let screen, pending = false;
  async function poll() {
    try {
      const response = await fetch('/ctl/state', { signal: AbortSignal.timeout(3500) });
      const reports = (await response.json()).screens.filter(view =>
        view.page === 'auditorium' && view.roomReady && Date.now() - view.ts < 7000);
      screen = reports.length === 1 ? reports[0] : undefined;
      const agents = screen?.agents;
      count.textContent = agents?.testCount ?? 0;
      fill.disabled = pending || !agents?.canPlay || agents.active || agents.phase !== 'seating';
      clear.disabled = pending || !agents?.testCount || agents.active;
    } catch {
      fill.disabled = clear.disabled = true;
    } finally {
      setTimeout(poll, 750);
    }
  }
  async function command(cmd) {
    if (pending || !screen?.id) return;
    pending = fill.disabled = clear.disabled = true;
    feedback.textContent = cmd === 'qaFixtureFill' ? 'Filling empty seats…' : 'Clearing QA guests…';
    try {
      const response = await fetch('/ctl/cmd', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(3500),
        body: JSON.stringify({ cmd, page: 'auditorium', id: screen.id }),
      });
      const ack = await response.json();
      feedback.textContent = response.ok && ack.screens === 1 ? '' : 'QA command did not reach the owned viewer';
    } catch (error) {
      feedback.textContent = error.message;
    } finally {
      pending = false;
    }
  }
  fill.onclick = () => command('qaFixtureFill');
  clear.onclick = () => command('qaFixtureClear');
  poll();
}, { once: true });
