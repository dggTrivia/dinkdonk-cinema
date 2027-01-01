import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

// Exercise the real controller closures without loading the browser or a chat relay.
const read = path => readFileSync(new URL('../../../' + path, import.meta.url), 'utf8');
function section(path, start, end) {
  const text = read(path), at = text.indexOf(start), stop = text.indexOf(end, at);
  assert(at >= 0 && stop > at, 'Controller section missing: ' + start);
  return text.slice(at, stop);
}
const lobbyCode = section('cinema-3d.html', 'hall.api.mapLobbyRoster =', "import('./shared/double-exposure.js')");
const castCode = section('shared/three-aud-life.js', '  function mapRoster()', '  function tunnelPlayers()');
test('an opaque map skips hidden card packing but its first return frame is current',()=>{
  const worldHall={};
  let builds=0;
  const readRoom=section('shared/three-aud-life.js','window.worldHall.read = () => {','})();');
  vm.runInNewContext(readRoom,{window:{worldHall},cam:{x:960,y:540,z:1},
    dimFade:{level:1},filmOnScreen:()=>false,doorAngle:()=>0,door:null,
    L:{},glMiss:new Set(),quakeHall:{shift:[0,0]},readDust:()=>null,
    performance:{now:()=>1},glBuildFast:()=>[++builds]});
  worldHall.read();
  assert.equal(builds,1);
  worldHall.deferCards={};
  for(let i=0;i<120;i++)worldHall.read();
  assert.equal(builds,1);
  const transition=worldHall.read();
  delete worldHall.deferCards;
  assert.equal(transition.sprites[0],2);
  transition.sprites=transition.sprites.filter(Boolean);
  assert.equal(builds,2);
  assert.equal(worldHall.read().sprites[0],3);
});
function fixture() {
  const layout = JSON.parse(read('roxy3d/three/aud/seats.json'));
  const rows = layout.rows.map(r => ({name:r.row, v:r.v, flat:r.floor_zpx_world <= 24}));
  const seats = layout.rows.flatMap((r,i) => Object.entries(r.seat_u_by_block).flatMap(([block, us]) =>
    us.map(u => ({row:rows[i],u,block,v:r.v,z:r.floor_zpx_world,taken:false}))));
  const walkers = new Map(), arrivals = [], lobby = new Map(), jannies = new Map(), queue = [];
  const hall = {api:{agents:{active:false},onAir:()=>''}};
  vm.runInNewContext(lobbyCode, {hall,walkers:lobby,queue,jannies});
  const state = {L:layout,rows,seats,walkers,arrivals,window:{worldHall:hall.api},
    agentReady:()=>!hall.api.onAir(), seatId:s=>s.row.name+':'+s.block+':'+s.u};
  vm.runInNewContext(castCode, state);
  const add = (nick, seat, more={}) => {
    const key = nick.toLowerCase();
    const p = {nick,key,seat,sitting:!!seat,emName:'PepoPunch',...more};
    if(seat) seat.taken = true;
    walkers.set(key,p);
    return p;
  };
  function run(options={}) {
    let result;
    state.startMap(options,{run(...args){result={valid:args[2],cast:args[7]};}});
    assert(result.valid());
    return result;
  }
  return {seats,walkers,arrivals,lobby,jannies,queue,hall,state,add,run,status:state.mapStatus};
}

test('picker reads all live sources once per person when special events are installed', () => {
  const h=fixture();
  h.add('InSeat',h.seats[0],{dozing:true});
  h.add('Mop',null,{jan:true,emName:'cpMOP'});
  h.add('Leaving',null,{leaving:true});
  h.arrivals.push({nick:'Arrival',emote:'Askers'});
  h.lobby.set('inseat',{nick:'INSEAT',emName:'Askers'});
  h.lobby.set('arrival',{nick:'Arrival',emName:'PEPE'});
  const atDoor={nick:'Ticket',emName:'YEE'};
  h.queue.push(atDoor);
  h.lobby.set('ticket',atDoor);
  h.lobby.set('lounge',{nick:'Lounge',emName:'Klappa'});
  h.lobby.set('gone',{nick:'Gone',emName:'Klappa',gone:true});
  h.jannies.set('jan',{nick:'Jan',emName:'cpMOP',jan:true});
  const ui=h.status();
  assert.equal(ui.mapSeats.length,135);
  assert.equal(ui.mapPlayers.length,6);
  assert.equal(ui.canMap,true);
  const people=new Map(ui.mapPlayers.map(([nick,place,emote])=>[nick,place+'/'+emote]));
  assert.equal(people.get('InSeat'),'Seat B18/PepoPunch');
  assert.equal(people.get('Arrival'),'Queue/Askers');
  assert.equal(people.get('Mop'),'Janitor/cpMOP');
  assert.equal(people.get('Ticket'),'Lobby queue/YEE');
  assert.equal(people.get('Lounge'),'Lobby/Klappa');
  assert.equal(people.get('Jan'),'Lobby janitor/cpMOP');
  h.hall.api.agents.active=true;
  assert.equal(h.status().canMap,false);
  delete h.hall.api.agents;
  assert.equal(Object.keys(h.status()).length,0);
});

test('the finder and occupied target appear once without changing the real room', () => {
  const h=fixture(), center=h.seats.find(s=>s.row.name==='F'&&s.u===9.3);
  const owner=h.add('Owner',center);
  const finder=h.add('RiN_LuX',h.seats.at(-1),{kernelFace:'fishEZ',dozing:true});
  h.add('Bing',h.seats[0]);
  const before=JSON.stringify([...h.walkers.values()]);
  const {cast,valid}=h.run({first:'rIN_Lux',mapSeat:'F:9.3',route:'stairs',variant:'Bing',sound:false});
  assert.equal(cast.finder.nick,'RiN_LuX');
  assert.equal(cast.finder.emote,'fishEZ');
  assert.equal(cast.displaced,owner.key);
  assert.equal(cast.seat.u,9.3);
  assert.equal(cast.seat.bank,'main');
  assert.equal(cast.guests.length,1);
  assert.equal(cast.guests[0].nick,'Bing');
  assert.equal(cast.sound,false);
  assert.equal(cast.music,true);
  assert.equal(cast.route,'stairs');
  assert.equal(cast.variant,'Bing');
  assert.equal(cast.cast,undefined);
  assert.equal(JSON.stringify([...h.walkers.values()]),before);
  assert.equal(finder.dozing,true);
  cast.rows[0].seat_u_by_block.main.length=0;
  assert.equal(h.state.L.rows[0].seat_u_by_block.main.length,13);
  h.walkers.delete(owner.key);
  assert.equal(valid(),false);
});

test('unavailable guests, stale targets, camera changes and empty rooms fail explicitly', () => {
  const h=fixture();
  assert.equal(h.status().mapPlayers.length,0);
  assert.throws(()=>h.run(),/needs a guest/);
  h.add('Present',h.seats[0]);
  assert.throws(()=>h.run({first:'Gone'}),/has left/);
  assert.throws(()=>h.run({mapSeat:'X:4'}),/chair/);
  const {valid}=h.run();
  h.hall.api.onAir=()=>'the auditorium is off air';
  assert.equal(valid(),false);
  assert.throws(()=>h.run(),/auditorium/);
  h.hall.api.onAir=()=>'';
  h.walkers.clear();
  assert.equal(valid(),false);
});

test('a front janitor can stay on the floor or stage at a requested chair', () => {
  const h=fixture();
  const jan=h.add('Mop',null,{jan:true,emName:'cpMOP',pos:[10.2,1.55,24],mopUntil:500});
  const here=h.run({first:'Mop'}).cast;
  assert.equal(here.finder.floor,true);
  assert.equal(here.finder.u,10.2);
  assert.equal(here.finder.v,1.55);
  assert.equal(here.seat.row,'B');
  assert.equal(here.seat.u,10.1);
  const away=h.run({first:'Mop',mapSeat:'H:16.9'}).cast;
  assert.equal(away.finder.floor,false);
  assert.equal(away.seat.row,'H');
  assert.equal(away.seat.bank,'right');
  assert.equal(jan.mopUntil,500);
  assert.equal(jan.seat,null);
  assert(!h.seats.some(s=>s.taken));
});

test('queue and lobby guests stage in a full room without borrowing a real seat', () => {
  const h=fixture();
  h.seats.forEach((s,i)=>h.add('Seat'+i,s));
  h.arrivals.push({nick:'Queued',emote:'Askers'});
  h.lobby.set('lounge',{nick:'Lounge',emName:'YEE'});
  for(const first of ['Lounge','Queued']){
    const {cast}=h.run({first});
    assert.equal(cast.finder.nick,first);
    assert(cast.displaced);
    assert.equal(cast.guests.length,134);
    assert.equal(cast.variant,'4THOT');
    assert.equal(cast.route,'screen');
  }
  assert.equal(h.arrivals.length,1);
  assert.equal(h.lobby.size,1);
  assert.equal(h.walkers.size,135);
  assert(h.seats.every(s=>s.taken));
  assert.equal(h.run().cast.displaced,null);
});

test('explicit auto chooses another free place and avoids pending seat claims', () => {
  const h=fixture();
  const finder=h.add('Finder',h.seats[0]);
  h.seats.forEach(s=>{s.taken=true;});
  h.seats.at(-1).taken=h.seats.at(-2).taken=h.seats.at(-3).taken=false;
  h.arrivals.push({nick:'Pending',emote:'Askers',seat:h.state.seatId(h.seats.at(-1))});
  h.add('Waiting',null,{pendingSeat:h.seats.at(-2)});
  const here=h.run({first:'Finder'}).cast;
  assert.equal(here.seat.u,finder.seat.u);
  assert.equal(here.seat.row,'B');
  const {cast}=h.run({first:'Finder',mapSeat:'auto'});
  assert.equal(cast.seat.row,'I');
  assert.equal(cast.seat.u,h.seats.at(-3).u);
  assert.equal(finder.seat,h.seats[0]);
  assert.equal(h.seats.at(-3).taken,false);
});

function withSignups(guests) {
  const h=fixture();
  const requests=[];
  Object.assign(h.state,{
    AbortSignal,
    Cinema:{defaultEmote:()=> 'PepoPunch'},
    SB:{emotes:{names:new Set(['PepoPunch'])}},
    fetch:async (url,options)=>{
      requests.push(url);
      options.signal.throwIfAborted();
      return {ok:true,json:async()=>({auditorium:{audience:{guests}}})};
    }
  });
  return {...h,requests};
}

test('admission-only finder uses a verified queue identity and the standard cinema avatar',async()=>{
  const h=withSignups([['Signup','queue','Waiting']]);
  assert.equal(h.status().canMap,true);
  const {cast}=h.run({first:'signup',mapSignup:true});
  assert.equal(h.requests.length,0);
  await cast.checkSignup(new AbortController().signal);
  assert.deepEqual(h.requests,['/ctl/room-state?sleepers=1']);
  assert.equal(cast.finder.nick,'Signup');
  assert.equal(cast.finder.emote,'PepoPunch');
  assert.equal(h.walkers.size,0);
  assert.equal(h.arrivals.length,0);
  assert(!h.seats.some(s=>s.taken));
  h.state.SB.emotes.names.clear();
  await assert.rejects(cast.checkSignup(new AbortController().signal),/portrait unavailable/);
});

test('an outdated queue selection cannot invent attendance or silently recast',async()=>{
  const h=withSignups([['SomebodyElse','queue','Waiting']]);
  const {cast}=h.run({first:'Signup',mapSignup:true});
  await assert.rejects(cast.checkSignup(new AbortController().signal),/left the signup queue/);
  await assert.rejects(cast.checkSignup(AbortSignal.abort()),{name:'AbortError'});
  h.lobby.set('signup',{nick:'Signup',emName:'Askers'});
  await cast.checkSignup(new AbortController().signal);
  assert.equal(cast.finder.emote,'Askers');
  assert(!h.run({first:'Signup',mapSignup:true}).cast.checkSignup);
});

test('professor emotes are borrowed only from people currently in the cinema',()=>{
  const h=fixture();
  h.add('Viewer',h.seats[0]);
  assert.equal(h.run({first:'Viewer'}).cast.professors.length,0);
  h.lobby.set('rin_lux',{nick:'RiN_LuX',emName:'Askers'});
  h.arrivals.push({nick:'RightToBearArmsLOL',emote:'PepoPunch'});
  const {cast}=h.run({first:'Viewer'});
  assert.equal(cast.professors.length,2);
  assert.equal(cast.professors.find(p=>p.nick==='RiN_LuX').emote,'Askers');
  assert.equal(cast.professors.find(p=>p.nick==='RightToBearArmsLOL').emote,'PepoPunch');
});
