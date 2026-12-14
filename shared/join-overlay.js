(() => {
  'use strict';

  let card, headline, instructions, hint;

  function createOverlay() {
    const style = document.createElement('style');
    style.textContent = `
      #cinema-join-overlay {
        position: fixed; z-index: 1000000; pointer-events: none;
        inset-inline-start: 50%; bottom: 3vh; transform: translateX(-50%);
        box-sizing: border-box; max-width: 94vw;
        padding: .8em 1.25em; border: 1px solid #c48c65; border-radius: .55em;
        background: #16141ff5; color: #fff3de; text-align: center;
        box-shadow: 0 .2em 1em #0008; font: 600 clamp(13px, 1.25vw, 32px)/1.2 system-ui, sans-serif;
      }
      #cinema-join-overlay strong { display: block; font: 700 1.2em/1.25 Georgia, serif; }
      #cinema-join-overlay div { margin-top: .26em; }
      #cinema-join-overlay small { display: block; margin-top: .25em; color: #dfcbb7; }
      #cinema-join-overlay [hidden] { display: none; }
    `;
    document.head.append(style);
    card = document.createElement('aside');
    card.id = 'cinema-join-overlay';
    card.setAttribute('aria-live', 'polite');
    headline = document.createElement('strong');
    instructions = document.createElement('div');
    hint = document.createElement('small');
    card.append(headline, instructions, hint);
    document.body.append(card);
  }

  window.Cinema.onRoom(event => {
    if (event.t !== 'snapshot' && event.t !== 'joinInfo') return;
    const info = event.joinInfo;
    if (!info?.enabled) {
      if (card) card.hidden = true;
      return;
    }
    if (!card) createOverlay();
    card.hidden = false;
    headline.textContent = !info.intakeOpen ? 'Cinema signups paused' : info.entranceOpen ? 'Join the cinema' : 'Doors opening soon';
    instructions.hidden = !info.intakeOpen;
    hint.hidden = !info.intakeOpen || !info.tag;
    if (!info.intakeOpen) return;
    instructions.textContent = !info.tag ? 'Chat to join the queue.'
      : info.joinCommand ? `Type !cinema or tag @${info.tag} in chat.` : `Tag @${info.tag} in chat to join.`;
    if (info.tag) hint.textContent = 'Add an eligible emote to choose your avatar.';
  });
})();
