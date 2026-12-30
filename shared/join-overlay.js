(() => {
  'use strict';

  let card, headline, instructions, capacity, seatCount, queueCount;

  function createOverlay() {
    const style = document.createElement('style');
    style.textContent = `
      #cinema-join-overlay, #cinema-seat-meter {
        position: fixed; z-index: 1000000; pointer-events: none;
        bottom: 3vh;
        box-sizing: border-box;
        padding: .42em .75em; border: 1px solid #c48c65; border-radius: .55em;
        border-inline: .28em dotted #c48c65;
        background: radial-gradient(ellipse at top, #45242e, #19131e 78%); color: #fff3de; text-align: center;
        box-shadow: 0 .2em 1em #0008; font: 600 clamp(12px, 1vw, 23px)/1.2 system-ui, sans-serif;
      }
      #cinema-join-overlay {
        inset-inline-end: 2vw; max-width: min(25em, calc(100vw - 17em));
      }
      #cinema-join-overlay strong { display: block; font: 700 1.1em/1.2 Georgia, serif; }
      #cinema-join-overlay div { margin-top: .18em; }
      #cinema-seat-meter {
        inset-inline-start: 2vw;
        font-size: clamp(13px, 1.12vw, 24px);
        display: grid; gap: .24em;
        text-align: start; padding: .38em .56em;
        border: 1px solid #b8c8cc80; border-radius: .4em;
        background: #10252bec; color: #f1f7f7;
        box-shadow: 0 .2em .65em #0009;
      }
      #cinema-seat-meter .seat-count { font-variant-numeric: tabular-nums; }
      #cinema-seat-meter .claimed-label { margin-inline-start: .4em; color: #c1d2d6; font-size: .9em; }
      #cinema-seat-meter .queue-count { color: #f3ddac; font-size: .94em; }
      #cinema-join-overlay div { white-space: pre-line; }
      @media (max-width: 420px) {
        #cinema-join-overlay { max-width: calc(100vw - 9.5em); }
      }
      #cinema-join-overlay[hidden], #cinema-seat-meter[hidden], #cinema-join-overlay [hidden] { display: none; }
    `;
    document.head.append(style);
    card = document.createElement('aside');
    card.id = 'cinema-join-overlay';
    card.setAttribute('aria-live', 'polite');
    headline = document.createElement('strong');
    instructions = document.createElement('div');
    capacity = document.createElement('div');
    capacity.id = 'cinema-seat-meter';
    seatCount = document.createElement('small');
    const claimedCount = document.createElement('div');
    claimedCount.className = 'seat-count claimed-count';
    const claimedLabel = document.createElement('small');
    claimedLabel.className = 'claimed-label';
    claimedLabel.textContent = 'claimed';
    claimedCount.append(seatCount, claimedLabel);
    queueCount = document.createElement('small');
    queueCount.className = 'seat-count queue-count';
    capacity.append(claimedCount, queueCount);
    card.append(headline, instructions);
    document.body.append(card, capacity);
  }

  window.Cinema.onRoom(event => {
    if (event.t !== 'snapshot' && event.t !== 'joinInfo') return;
    const info = event.joinInfo;
    if (!info?.enabled) {
      if (card) card.hidden = capacity.hidden = true;
      return;
    }
    if (!card) createOverlay();
    card.hidden = false;
    const seats = info.capacity;
    const total = seats?.total || 0;
    const claimed = total ? seats.assigned + seats.held : 0;
    const queueLength = seats?.queued || 0;
    const shownQueue = Math.min(seats?.unclaimedQueued ?? queueLength, Math.max(0, total - claimed));
    const projected = claimed + shownQueue;
    const soldOut = total > 0 && projected >= total;
    const regularFull = total > 0 && seats.regularFree === 0;
    capacity.hidden = !total;
    if (total) {
      queueCount.textContent = `${queueLength} waiting`;
      seatCount.textContent = `${claimed}/${total}`;

    }
    headline.textContent = soldOut ? 'House full' : regularFull ? 'Regular seats full'
      : !info.intakeOpen ? 'Signups paused' : info.entranceOpen ? 'Join the cinema' : 'Doors opening soon';
    instructions.hidden = !info.intakeOpen && !soldOut && !regularFull;
    if (soldOut || regularFull) {
      const stopJoining = info.joinCommand ? (info.tag ? 'Stop using !cinema or tagging.' : 'Stop using !cinema.')
        : info.tag ? 'Stop tagging to join.' : 'Stop joining.';
      instructions.textContent = regularFull && !soldOut ? 'Front row only. ' + stopJoining : stopJoining;
      return;
    }
    if (!info.intakeOpen) return;
    instructions.textContent = info.joinCommand ? ('!cinema [avatar emote]' + (info.tag ? `\nor @${info.tag} [avatar emote]` : ''))
      : info.tag ? `@${info.tag} [avatar emote]` : 'Chat to join.';
  });
})();
