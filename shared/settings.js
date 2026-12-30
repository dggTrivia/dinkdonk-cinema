'use strict';

// Scene settings the control panel changes live (7 Nov 2026; owner: "migrate the url modifiers to the control panel").
// Used by standby-server.js (server side only). The screens' URL options stay the defaults: a setting the panel
// changes is remembered here (cache/ctl-settings.json, survives a server restart) and sent to every screen of that
// scene, right after it connects too, so a reloaded OBS source keeps it. Clearing a setting gives the URL value back.
// Setup options that need a reload (artdir, maxres, draft, layout, ...) stay URL-only.
//
// Protocol (POST /ctl/cmd, then the usual /ctl/events stream):
//   {cmd:'setting', page, key, value}   value null = back to the URL value; the server sends the page
//   {cmd:'settingsReset', page}         {cmd:'settings', page, values:{...every override}} instead
// GET /ctl/settings -> { schema, values: { lobby: {...}, auditorium: {...} } } for the panel.

const fs = require('node:fs');
const path = require('node:path');

const num = (key, label, min, max, step, def, group, hint = '') => ({ key, label, kind: 'num', min, max, step, def, group, hint });
const pick = (key, label, options, def, group, hint = '') => ({ key, label, kind: 'select', options, def, group, hint });
const bool = (key, label, def, group, hint = '') => ({ key, label, kind: 'bool', def, group, hint });
// free text, at most `max` characters; an empty field clears the setting
const text = (key, label, max, group, hint = '') => ({ key, label, kind: 'text', max, def: '', group, hint });

// where a chat bubble sits (owner, 18 Nov 2026): static = right above its chatter, newer ones may cover older ones
// (the default); leash = moves aside to stay free but at most ~170 px away, with a line to the chatter; stack = the old
// free layout (bubbles could end up far from their chatter)
const BUBMODE = pick('bubmode', 'Where chat bubbles sit', [['static', 'Right above the chatter (bubbles may overlap)'], ['leash', 'Moved aside to stay readable, with a line to the chatter'], ['stack', 'Old free layout (can end up far from the chatter)']], 'static', 'Look');
const BUBSTYLE = pick('bubstyle', 'Chat bubble style', [[0, 'Old dialog box'], [1, 'Marquee'], [2, 'Ticket stub'], [3, 'Neon'], [4, 'Comic'], [5, 'RPG window']], 3, 'Look');
// how long a chat bubble stays on screen (owner, 17 Dec 2026); a hidden or waiting bubble keeps its time
const bubtime = (def) => num('bubtime', 'How long a chat bubble stays', 2, 30, 0.5, def, 'Look', 'seconds on screen');
const JANIDLE = num('janidle', 'A janny (mod) goes home after', 20, 3600, 10, 600, 'People', 'seconds without chatting');
// the wide shot's own zoom (owner, 11 Nov 2026): the camera's resting view; follows and the film push are not changed
const WIDEZOOM = num('widezoom', 'Wide shot zoom', 1, 1.6, 0.01, 1, 'Look', '1 = the whole room fits; higher = a little closer');
// City view (owner, 20 Dec 2026, queue 109): the lobby camera pulls back so the city fills the screen, until switched off
// On the Camera card (owner, 21 Dec 2026, queue 124, 126: "it should be on the camera zoom section"; slower moves, own speed).
const CITYVIEW = { ...bool('cityview', 'City view', false, 'Look', 'zoomed far out over the city; follows pause while it is on'), card: 'camera' };
const CITYZ = { ...num('cityz', 'City view zoom', 0.08, 0.5, 0.01, 0.14, 'Look', 'how far City view pulls out: smaller = farther out (1 = the wide shot)'), card: 'camera' };
const CITYTIME = { ...num('citytime', 'City view move time', 2, 20, 0.5, 8, 'Look', 'seconds the camera takes to pull out to the city and to come back in'), card: 'camera' };
// (owner, 22 Dec 2026: the thirteen old color looks are gone. A saved panel still holding one of them falls back to Off.)
const FILTER_OPTIONS = [['off', 'Off'], ...Object.entries(require('./look-director.js').looks)];
function cinemaFilters(initial) {
  return [
    pick('cinemaFilter', 'Filter', FILTER_OPTIONS, initial, 'Cinema filters'),
    bool('filterDirector', 'Change automatically', false, 'Cinema filters'),
    num('filterSeconds', 'Change every (seconds)', 5, 600, 1, 30, 'Cinema filters'),
  ].map(def => ({ ...def, card: 'filters' }));
}

// which chatters wear their name (owner, 7 Dec 2026, from a chatter's suggestion): names that would overlap take turns
const names = (def) => pick('names', 'Name tags', [['always', 'Everyone (overlapping names take turns)'], ['recent', 'Only right after arriving or chatting'],
  ['off', 'Off (only jannies and the followed chatter)']], def, 'People');
const QUAKE_SHAKE = num('quakeshake', 'Cataclysm: how hard it shakes', 0, 1.5, 0.05, 1, 'Director', '1 = normal, 0 = the picture stays still');
// (owner, 25 Dec 2026: the cataclysm's ambient sound. One page plays it for both rooms, so it is one setting, on the Events card)
const QUAKE_SOUND = { ...num('quakesound', 'Cataclysm: sound volume', 0, 1, 0.05, 0.7, 'Director', '0 = no sound'), card: 'events' };
const TIMED_EVENTS = { ...bool('timedEvents', 'Timed events', true, 'Director'), card: 'events' };
// the page's frame rate cap (owner, 15 Dec 2026: "a default 30fps cap, just like the anything else scene", 60 and
// uncapped on the panel; "global, on the top like the ones to empty the rooms"): one choice in the panel's top bar,
// saved for both rooms (card 'top' keeps it out of Scene settings); shared/fps-cap.js paces the page, ?fps= wins
const FPS = { ...pick('fps', 'Frame rate', [[30, '30 fps (steady, the default)'], [60, '60 fps'], [0, 'Uncapped (as fast as the PC can)']], 30,
  'Performance', 'how often the room draws; OBS\'s own browser-source fps still applies on top'), card: 'top' };

// owner, 23 Dec 2026: how fast everyone walks, each room on its own
const WALKSPEED = num('walkspeed', 'Walking speed', 0.5, 2, 0.05, 1, 'People', '1 = normal, 0.5 = half as fast, 2 = twice as fast; slow emotes such as the turtle stay slower than the rest');
const BASE_SCHEMA = {
  lobby: [
    FPS,
    // the street marquee's letterboard (cinema-3d.html showMarquee): empty = the automatic film text, "-" = a blank line
    text('marquee1', 'Marquee line 1', 40, 'Marquee', 'leave empty for tonight\'s film ("NOW SHOWING · title"); type - for a blank line'),
    text('marquee2', 'Marquee line 2', 40, 'Marquee', 'leave empty for the screen and rating; type - for a blank line'),
    // (owner, 28 Nov 2026: the 'look' setting, Normal or Moody lobby, is retired; the moody lobby is the only lobby. A
    // stored 'look' value is ignored by the pages.)
    TIMED_EVENTS,
    QUAKE_SHAKE,
    QUAKE_SOUND,
    ...cinemaFilters('off'),   // owner, 17 Dec 2026: filters off by default
    BUBSTYLE,
    BUBMODE,
    bubtime(5.5),
    num('bubbles', 'Most chat bubbles at once', 2, 14, 1, 8, 'Look', 'when full, the oldest bubble fades out for a new one'),
    WIDEZOOM,
    CITYVIEW,
    CITYZ,
    CITYTIME,
    num('seethru', 'Front fades when zoomed in', 0, 1, 0.05, 0.75, 'Look', 'how much the street marquee and front glass fade so you see inside: 0 = not at all, 1 = fully gone'),
    bool('pollscreen', 'Poll screen on the back wall', true, 'Look', 'off hides the screen; the Poll screen buttons still lower and raise it'),
    // owner, 15 Nov 2026: "zoom in into the poll screen a little bit more" (cinema-3d.html pollZoom; 1 = as before)
    num('pollzoomx', 'Poll screen zoom', 0.5, 2.5, 0.05, 1, 'Look', 'how close "Zoom to the poll" goes, on top of the camera Zoom: 1 = normal, 2 = twice as close'),
    names('always'),
    num('crowd', 'Crowd limit outside', 0, 60, 1, 40, 'People', 'once this many people are outside or in the ticket line, fewer new chatters walk in; 0 = no limit'),
    WALKSPEED,
    num('quit', 'Chance to give up in the ticket line', 0, 1, 0.01, 0.06, 'People', '0 = nobody, 1 = everyone; 0.06 = about 6 in 100 who join the line walk off'),
    pick('janitor', 'Who mops the lobby', [['none', 'Only mods (jannies)'], ['always', 'Always the cpMOP penguin'], ['3d', 'The 3D janitor']], 'none', 'People'),
    JANIDLE,
    // owner, 20 Dec 2026: only three weather effects: the normal snow, the snowstorm and the blizzard (queue 120);
    // a saved panel holding a removed choice falls back to Snow
    pick('morerain', 'Snowfall', [[2, 'Snow'], [4, 'Snowstorm'], [6, 'Blizzard']], 2, 'Weather'),
    num('moreraingain', 'Snow brightness', 0.1, 4, 0.1, 1, 'Weather'),
    // owner, 25 Dec 2026: "can i get a setting to control the blizzard snow speed?" (fall speed alone hardly shows in a storm: most of it is wind)
    num('stormspeed', 'Blizzard and snowstorm speed', 0.1, 2, 0.05, 1, 'Weather', '1 = normal, 0.5 = half as fast, 2 = twice as fast; plain snow is not changed'),
    num('rainspeed', 'Snow fall speed', 0, 2, 0.02, 0, 'Weather', 'how fast it falls; 0 = set by the weather'),
    pick('mist', 'Splash mist', [[0, 'Off'], [1, 'Sparkle'], [2, 'Edge spray'], [3, 'Lamp-lit mist'], [4, 'Wind sheets']], 0, 'Weather'),
    num('mistgain', 'Mist brightness', 0.1, 4, 0.1, 1, 'Weather'),
  ],
  auditorium: [
    FPS,
    TIMED_EVENTS,
    QUAKE_SHAKE,
    ...cinemaFilters('off'),
    BUBSTYLE,
    BUBMODE,
    bubtime(6),
    bool('screen', 'Screen always green', false, 'Look', 'a plain green screen all the time, never the pre-show slides'),
    pick('slidefade', 'How pre-show slides change', [['cross', 'Cross-fade'], ['seq', 'Fade out, then in']], 'cross', 'Look'),
    num('sitscale', 'Seated emote size', 0.5, 2, 0.05, 1.2, 'Look'),
    num('sitz', 'Seated emote height', 0, 120, 1, 48, 'Look', 'pixels above the seat'),
    WIDEZOOM,
    names('recent'),
    WALKSPEED,
    num('leave', 'Sleepers give up their seat when the cinema is full', 0, 240, 1, 0, 'People', 'when every seat is taken and people wait outside, someone asleep (silent) this many minutes goes home; 0 = never'),
    num('doze', 'Fall asleep after', 10, 7200, 10, 600, 'People', 'seconds without chatting (each person varies: 0.8 to 1.6 times this)'),
    num('chatty', 'Phone comes out in the dark after', 2, 20, 1, 3, 'People', 'this many chat messages within one minute'),
    num('phones', 'How many people carry a phone', 0, 1, 0.05, 0.3, 'People', '0 = nobody, 1 = everyone; 0.3 = about 3 in 10 new arrivals'),
    num('kick', 'Chance an usher visit ends in a kick', 0, 1, 0.05, 0.5, 'People', '0 = never, 1 = always'),
    JANIDLE,
    // where the mopping mods work (owner, 15 Nov 2026); the panel's status line shows where they are now
    pick('janarea', 'Where the jannies mop', [['auto', 'Auto: by the screen while the lights are down, the film or a shot plays; otherwise the front floor'],
      ['screen', 'Around the screen'], ['front', 'Front floor'], ['all', 'Whole cinema and the hallway']], 'auto', 'People'),
  ],
};

// What changes the scene itself rather than how somebody likes it: Reset all and a long unwatched room take these back
// (owner, 25 Dec 2026). Looks of bubbles and names, limits, volumes, speeds and the frame rate stay.
const SCENE = ['cinemaFilter', 'filterDirector', 'cityview', 'morerain', 'mist', 'marquee1', 'marquee2'];

// a panel value -> the stored value, or undefined when it is not valid for that setting
function normalize(def, value) {
  if (def.kind === 'bool') return typeof value === 'boolean' ? value : value === 1 || value === '1' ? true : value === 0 || value === '0' ? false : undefined;
  if (def.kind === 'select') return def.options.map((o) => o[0]).find((o) => String(o) === String(value));
  if (def.kind === 'text') {
    if (typeof value !== 'string') return undefined;
    // control characters become spaces, runs of spaces collapse, then the length limit
    const clean = Array.from(value, (c) => (c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127 ? ' ' : c)).join('')
      .split(' ').filter(Boolean).join(' ').slice(0, def.max);
    return clean || undefined;
  }
  const n = Number(value);
  if (value === '' || value === null || !Number.isFinite(n)) return undefined;
  const stepped = Number((Math.round(n / def.step) * def.step).toFixed(4));   // on the slider's steps
  return Math.min(def.max, Math.max(def.min, stepped));
}

// The arrivals queue with its join overlay and guest tools (nuddel's Cinema Lab, 29 Dec 2026): the local server only.
const QUEUE = { ...bool('queue', 'Arrivals queue', false, 'People', 'guests sign up and wait until you let them in; off = everybody walks in on their own'), card: 'queue' };

function createSettings({ file = null, log = () => {}, queue = false, queueDefault = false } = {}) {
  const SCHEMA = queue ? { ...BASE_SCHEMA, lobby: [...BASE_SCHEMA.lobby, QUEUE] } : BASE_SCHEMA;
  const values = { lobby: queue && queueDefault ? { queue: true } : {}, auditorium: {} };
  if (file) {
    try {
      const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
      for (const page of Object.keys(values)) {
        for (const def of SCHEMA[page]) {
          const v = saved?.[page]?.[def.key];
          if (v !== undefined && normalize(def, v) !== undefined) values[page][def.key] = normalize(def, v);
        }
      }
    } catch { /* first start, or a broken file: no overrides */ }
  }
  let again = null, wait = 0;
  const save = () => {
    clearTimeout(again);
    if (!file) return;
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(`${file}.tmp`, JSON.stringify(values));
      fs.renameSync(`${file}.tmp`, file);
      wait = 0;
    } catch (e) {
      // Windows: a virus scanner can hold the file for a moment
      if (!wait) log(`settings: not saved (${e.message}), trying again`);
      wait = Math.min(60000, wait * 2 || 3000);
      again = setTimeout(save, wait);
      again.unref?.();
    }
  };
  return {
    schema: SCHEMA,
    get: (page) => ({ ...values[page] }),
    all: () => ({ lobby: { ...values.lobby }, auditorium: { ...values.auditorium } }),
    startOver() {
      for (const page of Object.keys(values)) for (const key of SCENE) delete values[page][key];
      save();
      log('settings: weather, filters, City view and marquee text back to normal');
    },
    // a /ctl/cmd 'setting' or 'settingsReset': true when it was one (handled), with the page's values changed
    command(c) {
      const page = c.page === 'auditorium' ? 'auditorium' : 'lobby';
      if (c.cmd === 'settingsReset') {
        // the Scene settings card only: the frame rate, filters, timed events and City view have their own places
        for (const def of SCHEMA[page]) if (!def.card) delete values[page][def.key];
        save();
        log(`settings: ${page} back to the screen links`);
        return true;
      }
      if (c.cmd !== 'setting') return false;
      const def = SCHEMA[page].find((d) => d.key === c.key);
      if (!def) return true;
      if (c.value === null || c.value === undefined || (def.kind === 'text' && normalize(def, c.value) === undefined)) delete values[page][def.key];
      else {
        const v = normalize(def, c.value);
        if (v === undefined) return true;
        values[page][def.key] = v;
        // One persisted change and one settings broadcast for a manual choice.
        if (def.key === 'cinemaFilter') values[page].filterDirector = false;
      }
      save();
      log(`settings: ${page} ${def.key} = ${values[page][def.key] ?? '(screen link)'}`);
      return true;
    },
    // the message every screen of the page gets (after a change, and when it connects)
    message: (page) => ({ cmd: 'settings', page, serverTime: Date.now(), values: { ...values[page] } }),
  };
}

module.exports = { createSettings, SCHEMA: BASE_SCHEMA };
