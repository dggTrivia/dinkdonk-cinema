const avatarPack = new URL('../../avatar-4x/', import.meta.url);
let avatars;

function avatarCatalog(){
  avatars ??= fetch(new URL('manifest.json',avatarPack)).then(response => {
    if(!response.ok) throw Error('Avatar catalog unavailable');
    return response.json();
  }).then(entries => new Map(entries.flatMap(entry => [entry.name,...entry.aliases]
    .map(name => [name.toLowerCase(),entry])))).catch(() => new Map());
  return avatars;
}

function thumbnail(doc,emote,entry){
  const box = doc.createElement('span');
  box.className = 'dementors-avatar';
  box.setAttribute('aria-hidden','true');
  if(!entry){
    if(!doc.querySelector('link[data-dementors-emotes]')){
      const link = doc.createElement('link');
      link.rel = 'stylesheet';
      link.href = '/dgg/emotes.css';
      link.dataset.dementorsEmotes = '';
      doc.head.append(link);
    }
    const fallback = box.appendChild(doc.createElement('span'));
    fallback.className = `emote ${emote}`;
    return box;
  }
  const [w,h] = entry.sourceSize, frameWidth = entry.spriteWidths?.[0] || w;
  const scale = Math.min(33 / frameWidth, 30 / h);
  const crop = box.appendChild(doc.createElement('span'));
  crop.style.width = `${frameWidth * scale}px`;
  const img = crop.appendChild(doc.createElement('img'));
  img.alt = '';
  img.loading = 'lazy';
  img.decoding = 'async';
  img.width = Math.ceil(w * scale);
  img.height = Math.ceil(h * scale);
  img.src = new URL(entry.file,avatarPack);
  return box;
}

const style = `
  .dementors-picker{min-width:0;margin:12px 0 7px;padding:0;border:0}
  .dementors-picker summary{cursor:pointer;padding:7px 10px;border:1px solid #45586d;border-radius:7px}
  .dementors-picker summary:focus-visible,.dementors-picker button:focus-visible{outline:2px solid #cce9ff;outline-offset:1px}
  .dementors-picker:disabled summary{opacity:.55;cursor:default}
  .dementors-picker input{box-sizing:border-box;width:100%;margin:8px 0;padding:7px 9px}
  .dementors-victims{display:grid;gap:4px;max-height:235px;overflow:auto;padding:2px}
  .dementors-victims button{display:flex;align-items:center;width:100%;gap:8px;text-align:left;min-height:32px}
  .dementors-victims button[aria-pressed=true]{border-color:#a8d7ef;background:#203e50;color:#eaffff}
  .dementors-victims small{display:block;color:#bec9d4;font-size:.83em}
  .dementors-victims p{margin:6px 0;color:#bec9d4}
  .dementors-avatar{display:grid;place-items:center;flex:0 0 33px;height:30px;overflow:hidden}
  .dementors-avatar span{display:block;overflow:hidden;max-height:30px}
  .dementors-avatar img{display:block;max-width:none}
`;

export function createDementorsPicker(host,onChange){
  const doc = host.ownerDocument;
  const css = doc.createElement('style');
  css.textContent = style;
  host.append(css);
  const field = host.appendChild(doc.createElement('fieldset'));
  field.className = 'dementors-picker';
  const details = field.appendChild(doc.createElement('details'));
  const summary = details.appendChild(doc.createElement('summary'));
  const search = details.appendChild(doc.createElement('input'));
  search.id = 'dementors-victim-search';
  search.type = 'search';
  search.setAttribute('aria-label','Find a victim');
  search.placeholder = 'Search chatter, emote or row';
  const results = details.appendChild(doc.createElement('div'));
  results.id = 'dementors-victims';
  results.className = 'dementors-victims';
  const sameGuest = (a,b) => a?.nick === b?.nick && a?.seed === b?.seed;
  let roster = {}, catalog, selected, signature, loading;

  function matchesChoice(guest){
    const text = `${guest.nick} ${guest.emote} Row ${guest.row}`.toLowerCase();
    return search.value.toLowerCase().trim().split(/\s+/).every(term => text.includes(term));
  }
  function choose(guest){
    selected = guest;
    details.open = false;
    search.value = '';
    summary.focus();
    refresh();
    onChange();
  }
  function option(guest){
    const button = doc.createElement('button');
    button.type = 'button';
    button.dataset.victim = guest?.nick || '';
    button.setAttribute('aria-pressed',String(sameGuest(guest,selected)));
    if(!guest) button.textContent = 'Auto';
    else {
      button.append(thumbnail(doc,guest.emote,catalog?.get(guest.emote.toLowerCase())));
      const text = button.appendChild(doc.createElement('span'));
      text.textContent = guest.nick;
      text.appendChild(doc.createElement('small')).textContent = `${guest.emote} · Row ${guest.row}`;
    }
    button.onclick = () => choose(guest);
    return button;
  }
  function refresh(){
    const current = roster.victims?.find(guest => sameGuest(guest,selected));
    const title = selected ? `Victim · ${selected.nick}${current ? '' : ' (unavailable)'}` : 'Victim · Auto';
    if(summary.textContent !== title) summary.textContent = title;
    if(!details.open) return;
    if(!catalog){
      loading ??= avatarCatalog().then(loaded => {catalog = loaded; refresh()});
      return;
    }
    const guests = (roster.victims || []).filter(guest => (!roster.moderators?.length || guest.eligible) &&
      matchesChoice(guest)).sort((a,b) =>
      a.row.localeCompare(b.row) || a.nick.localeCompare(b.nick,undefined,{numeric:true}));
    const focused = results.contains(doc.activeElement) ? doc.activeElement.dataset.victim : undefined;
    const scroll = results.scrollTop;
    results.replaceChildren(option(),...guests.map(option));
    results.scrollTop = scroll;
    if(focused !== undefined){
      const button = [...results.children].find(child => child.dataset.victim === focused);
      (button || search).focus({preventScroll:true});
    }
    if(!guests.length) results.appendChild(doc.createElement('p')).textContent = 'No matching seated chatters.';
  }
  search.oninput = refresh;
  details.ontoggle = () => {
    if(!details.open) return;
    if(field.disabled){details.open = false; return;}
    refresh();
    search.focus();
  };
  refresh();
  return {
    get selection(){return selected;},
    update(next = {},busy = false){
      field.disabled = busy;
      if(busy) details.open = false;
      const key = JSON.stringify(next.victims);
      roster = next;
      if(key === signature) return;
      signature = key;
      refresh();
    }
  };
}

export function dementorsCastingIssue(roster,selection){
  if(!roster?.moderators.length) return 'Wait for a moderator janitor to start mopping on the front floor.';
  if(selection && !roster.victims.some(guest => guest.nick === selection.nick && guest.seed === selection.seed && guest.eligible))
    return 'The selected victim is unavailable. Choose another seated chatter or Auto.';
  if(!roster.victims.some(guest => guest.eligible)) return 'Needs an eligible seated chatter behind the moderator janitor.';
  return '';
}
