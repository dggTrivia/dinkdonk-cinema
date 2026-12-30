const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {createRoom, seatsFromLayout} = require('./shared/room.js');
const layoutFile = path.join(__dirname,'roxy3d/qa11/cinema_layout_16.json');
const page = 'auditorium';

function fixture(t) {
  let now = Date.now(), starting = false;
  const ticks = new Map();
  t.mock.method(Date,'now',()=>now);
  t.mock.method(global,'setInterval',(fn,ms)=>{
    ticks.set(ms,fn);
    return {unref(){}};
  });
  const room = createRoom({layoutFile, lobbyQueue:true, emoteNames:()=>new Set(["YEE","PEPE"]), specialActive:()=>starting});
  t.after(()=>room.close());
  const events = [];
  for (const id of ['lobby',page]) room.subscribe(id,id,row=>events.push(JSON.parse(row)),{caps:['handoff']});
  const report = (active=false,chatters=[])=>{
    room.screenState({page:'lobby',id:'lobby',roomReady:true,chatters:[]});
    room.screenState({page,id:page,roomReady:true,reportsSleep:true,agents:{active},chatters});
  };
  const queue = (target,opts)=>room.command({cmd:'lobbyQueue',target,...opts});
  const hall = room.state.pages.auditorium.roster;
  const lobby = room.state.pages.lobby.roster;
  const add = nick=>room.command({cmd:'add',nick});
  const advance = ms=>{now+=ms; ticks.get(100)()};
  report();
  queue('entrance',{on:true});
  return {room,events,hall,lobby,report,queue,add,advance,starting:on=>{starting=on}};
}

test('an exit belongs to one visit, including after a return with the same name',t=>{
  const {room,hall,lobby,events,add,advance} = fixture(t);
  const nick='Guest';
  add(nick); advance(0);
  const seed=lobby[0].seed;
  room.command({cmd:'left',screen:'lobby',entered:true,nick,seed});
  const exit={cmd:'kicked',page,nick,seed};
  room.command(exit);
  assert.equal(hall.length,0);
  assert.equal(events.at(-1).seed,seed);
  add(nick); advance(7000);
  const next=lobby[0].seed;
  room.command({cmd:'left',screen:'lobby',entered:true,nick,seed:next});
  room.command(exit);
  room.command({...exit,seed:undefined});
  assert.equal(hall[0].seed,next);
  room.command({...exit,seed:next});
  assert.equal(hall.length,0);
});

test('refill waits through Run delivery and playback, then frees only one regular seat',t=>{
  const {room,hall,lobby,queue,add,advance,report,starting} = fixture(t);
  const seats=seatsFromLayout(layoutFile).filter(s=>s.ri);
  for(const [i,s] of seats.entries())hall.push({key:'g'+i,nick:'g'+i,seed:i,seat:s.id,at:Date.now()-150000,last:Date.now()-130000});
  const sleepers=hall.map(({nick})=>({nick,dozingSince:Date.now()-120000}));
  queue('refill',{minutes:1});
  add('next');
  report(false,sleepers);
  starting(true);advance(0);
  assert.equal(hall.length,seats.length);
  starting(false);report(true,sleepers);advance(100);
  assert.equal(room.summary(false,true).auditorium.audience.refillPaused,true);
  assert.equal(hall.length,seats.length);
  report(false,sleepers);advance(100);
  assert.equal(hall.length,seats.length-1);
  advance(100);
  assert.equal(lobby.length,1);
  assert.ok(!hall.some(h=>h.seat===lobby[0].heldSeat));
});

test('a backed up doorway slows admissions without blocking them or counting stale reports',t=>{
  const {room,report,add,lobby,advance} = fixture(t);
  const rows=['leaving','walking','away','waiting','waiting','waiting','waiting'].map(movement=>({movement}));
  report(false,rows);
  const summary=()=>room.summary(false,true).auditorium.audience.traffic;
  assert.deepEqual(summary(),{walking:1,leaving:1,away:1,waiting:4});
  add('one');add('two');advance(0);
  assert.equal(lobby.length,1);
  advance(6200);
  assert.equal(lobby.length,1);
  advance(6000);
  assert.equal(summary(),null);
  report();advance(100);
  assert.equal(lobby.length,2);
});

test('all 18 front seats fill past a regular queue on the production layout',t=>{
  const {room,hall,lobby,report,advance} = fixture(t);
  const layout=seatsFromLayout(layoutFile);
  const regular=layout.filter(s=>s.ri),front=layout.filter(s=>!s.ri);
  for(const [i,s] of regular.entries())hall.push({key:'guest'+i,nick:'guest'+i,seed:i,seat:s.id});
  room.command({cmd:'who',value:'cinema'});
  const chat=(nick,data)=>room.chatFrame('MSG '+JSON.stringify({nick,data}));
  for (let i=0;i<50;i++)chat('waiting'+i,'!cinema PEPE');
  for (let i=0;i<front.length;i++)chat('yee'+i,'!cinema YEE');
  for (let i=0;i<front.length;i++){
    report();advance(7000);
    assert.equal(lobby.length,1);
    const {nick,seed,heldSeat}=lobby[0];
    assert.equal(nick,'yee'+i);
    assert.ok(front.some(s=>s.id===heldSeat));
    assert.equal(room.command({cmd:'left',nick,seed,screen:'lobby',entered:true}),'accepted');
  }
  assert.equal(new Set(hall.map(e=>e.seat)).size,layout.length);
  assert.equal(room.summary().lobby.queue.waiting,50);
  assert.equal(room.summary().auditorium.full,true);
});
