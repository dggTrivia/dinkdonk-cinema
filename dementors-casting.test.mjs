import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';

const room = readFileSync(new URL('./shared/three-aud-life.js',import.meta.url),'utf8');
const layout = JSON.parse(readFileSync(new URL('./roxy3d/qa11/cinema_layout_16.json',import.meta.url),'utf8'));
const casting = room.slice(room.indexOf('  const recentDementorsVictims'),room.indexOf('  const tunnelReady'));
const rows = layout.rows.map(row => ({name:row.row,v:row.v,z:row.floor_zpx_world}));

function setup(){
  const walkers = new Map(), jannies = new Map(), seenMods = new Map();
  const state = {seating:true,random:0};
  const context = runInNewContext(`${casting}\n({startDementors,dementorsRoster})`,{
    walkers,jannies,seenMods,rows,SIT_SCALE:1,K:1,
    Math:Object.assign(Object.create(Math),{random:() => state.random}),
    agentReady:show => show === 'dementors' && state.seating,
    availableGuest:guest => guest.sitting && guest.seat && !guest.jan && !guest.dozing && !guest.leaving,
    freeJanny:janitor => !janitor.labCast && !janitor.leaving && !janitor.task && !janitor.queued && janitor.seen
  });
  function addGuest(row,index){
    const nick = `Guest${index}`, seat = {row,taken:true,z:row.z};
    const guest = {key:nick.toLowerCase(),nick,visitSeed:index,sitting:true,seat,seen:true,
      em:{},emName:'YEE',emH:40,pos:[7,row.v+.2,row.z+48]};
    walkers.set(guest.key,guest);
    return guest;
  }
  function addJanitor(nick,moderator = true){
    const janitor = {key:nick.toLowerCase(),nick,jan:true,onDuty:true,seen:true,zone:'front',mopUntil:400,
      pos:[1.4,1.8,rows[0].z],emName:'cpMOP',emH:44};
    walkers.set(janitor.key,janitor);
    jannies.set(janitor.key,janitor);
    if(moderator) seenMods.set(janitor.key,nick);
    return janitor;
  }
  function run(request = {}){
    let launched;
    context.startDementors(request,{run(gentle,react,valid,sound,music,miner,couple,options){
      assert.equal(valid(),true);
      launched = {valid,...options};
    }});
    return launched;
  }
  return {state,walkers,roster:context.dementorsRoster,run,addGuest,addJanitor};
}

test('keeps the front row on the apron floor and draws Auto from every row',() => {
  const {state,roster,run,addGuest,addJanitor} = setup();
  const moderator = addJanitor('Moderator');
  const guests = rows.map(addGuest);
  assert.deepEqual(Array.from(roster().victims.filter(guest => guest.eligible),guest => guest.row),rows.map(row => row.name));
  for(const [index,guest] of guests.entries()){
    state.random = (index+.5)/guests.length;
    const {cast} = run();
    assert.equal(cast[0],guest);
    assert.equal(cast[1],moderator);
  }
});

test('keeps the selected chatter and their avatar when emotes are duplicated',() => {
  const {run,addGuest,addJanitor} = setup();
  const moderator = addJanitor('Moderator');
  const other = addGuest(rows[0],0), intended = addGuest(rows[0],1), emote = intended.em;
  const {cast,valid} = run({first:intended.nick,victimSeed:intended.visitSeed,second:other.nick});
  assert.equal(cast[0],intended);
  assert.equal(cast[0].em,emote);
  assert.equal(cast[1],moderator);
  moderator.pos[1] = 2.08;
  assert.equal(valid(),false);
});

test('rechecks the visit and avatar while assets are loading',() => {
  const {run,addGuest,addJanitor} = setup();
  addJanitor('Moderator');
  const guest = addGuest(rows[0],0);
  for(const change of [{emName:'catJAM'},{emH:65},{visitSeed:12},{kernelFace:'mhm'}]){
    const {valid} = run({first:guest.nick,victimSeed:guest.visitSeed});
    Object.assign(guest,change);
    assert.equal(valid(),false);
  }
});

test('requires an eligible front-floor moderator and rejects a departed visit',() => {
  const {walkers,roster,run,addGuest,addJanitor} = setup();
  const guest = addGuest(rows[0],0);
  const requested = {first:guest.nick,victimSeed:guest.visitSeed};
  addJanitor('PanelMopping',false);
  assert.equal(roster().moderators.length,0);
  assert.throws(() => run(requested),/moderator janitor/);

  const moderator = addJanitor('Moderator');
  moderator.pos[2] = 0;
  assert.throws(() => run(requested),/moderator janitor/);
  moderator.pos[2] = rows[0].z;
  const {valid} = run(requested);
  walkers.set(guest.key,{...guest,visitSeed:1000});
  assert.equal(valid(),false);
  assert.throws(() => run(requested),/selected victim is unavailable/);
});

test('skips the three most recently completed victims and relaxes in a sparse room',() => {
  const {walkers,run,addGuest,addJanitor} = setup();
  addJanitor('Moderator');
  const guests = rows.slice(0,4).map(addGuest);
  assert.equal(run().cast[0],guests[0]);
  for(const guest of guests){
    const cut = run();
    assert.equal(cut.cast[0],guest);
    cut.onComplete();
  }
  assert.equal(run().cast[0],guests[0]);
  walkers.delete(guests[0].key);
  walkers.delete(guests[1].key);
  assert.equal(run().cast[0],guests[2]);
  walkers.delete(guests[2].key);
  assert.equal(run().cast[0],guests[3]);
});

test('accepts dashboard test seats and excludes other lab extras',() => {
  const {state,roster,run,addGuest,addJanitor} = setup();
  const mod = addJanitor('Moderator');
  const extra = Object.assign(addGuest(rows[0],0),{labExtra:true});
  const dashboard = Object.assign(addGuest(rows[0],1),{labExtra:true,testSeat:true});
  assert.deepEqual(Array.from(roster().victims,guest => guest.nick),[dashboard.nick]);
  assert.equal(run().cast[0],dashboard);
  assert.throws(() => run({first:extra.nick,victimSeed:extra.visitSeed}),/selected victim is unavailable/);
  assert.throws(() => run({first:dashboard.nick}),/selected victim is unavailable/);
  state.seating=false;
  assert.equal(roster().canRun,false);
  assert.throws(() => run(),/auditorium seating/);
  state.seating=true;
  mod.mopUntil=0;
  assert.equal(roster().moderators.length,0);
  assert.throws(() => run(),/moderator janitor/);
});

test('rechecks the same reserved seat and mopping moderator before playback',() => {
  const {roster,run,addGuest,addJanitor} = setup();
  const mod = addJanitor('Moderator');
  const guest = addGuest(rows[0],0);
  const cut = run({first:guest.nick,victimSeed:guest.visitSeed,sound:false,music:true});
  assert.equal(cut.sound,false);
  assert.equal(cut.music,true);
  const seat = guest.seat;
  guest.seat={...seat};
  assert.equal(cut.valid(),false);
  guest.seat=seat;
  mod.mopUntil=0;
  assert.equal(roster().moderators.length,0);
  assert.equal(cut.valid(),false);
});
