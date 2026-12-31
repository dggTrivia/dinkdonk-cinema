const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require('node:path');
const root = path.resolve(__dirname,'../..');
const home = process.env.CINEMA_TOOLS_HOME || root+'-lab';
const src = fs.readFileSync(path.join(home,'stage/next/shared/three-aud-life.js'), 'utf8');
const start = src.indexOf("      case 'labTestFill':");
const end = src.indexOf("      case 'labDig':",start);
assert(start>0 && end>start);
const run = new Function('cmd','seats','rows','walkers','arrivals','agentReady','window','seatId','seatNow','removeWalker','YEE_EMOTES', 'switch(cmd){'+src.slice(start,end)+'}');
for(const size of [135,200,76]){
 const rows=[{},{}];
 const seats=Array.from({length:size},(_,id)=>({id,row:rows[+(id>15)]}));
 const walkers=new Map(), arrivals=[{seat:0}];
 const sit=({nick,seat,emote})=>{
   assert(!seats[seat].taken);
   seats[seat].taken=true;
   walkers.set(nick.toLowerCase(),{nick,seat:seats[seat],emote});
   return true;
 };
 sit({nick:'Rehearsal2',seat:22,emote:'PEPE'});
 walkers.get('rehearsal2').pendingSeat=seats[1];
 walkers.get('rehearsal2').fallbackSeat=seats[2];
 const yee=new Set('YEE YeeSmug YEEHAW YeeLaugh YeeMODS nathanYee TeddYEE ComfYEE'.split(' '));
 const command=(cmd,active=false)=>run(cmd,seats,rows,walkers,arrivals,()=>true,{worldHall:{agents:{status:()=>({active})}}},s=>s.id,sit,w=>{w.seat.taken=false;walkers.delete(w.nick.toLowerCase())},yee);
 command('labTestFill',true);
 assert.equal(walkers.size,1);
 for(let round=0;round<10;round++){
   command('labTestFill');command('labTestFill');
   assert.equal(walkers.size,Math.round(size*.9));
   assert(!seats.slice(0,3).some(s=>s.taken));
   assert(seats.slice(3,16).every(s=>s.taken));
   for(const w of walkers.values())assert.equal(w.seat.row===rows[0],yee.has(w.emote));
   command('labCrowdClear',true);
   assert.equal(walkers.size,Math.round(size*.9));
   command('labCrowdClear');
   assert.equal(walkers.size,1);
   assert(walkers.has('rehearsal2'));
 }
 console.log('PASS',size,'seats',Math.round(size*.9),'occupied, 10 cycles with reservations, occupied seats and show locks');
}
