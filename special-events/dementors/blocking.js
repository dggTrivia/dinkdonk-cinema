import {blockFlight} from './flight.js';

// Time-parametrized cubic Hermite curves. Velocities on either side of a
// mark match even when successive intervals have different durations.
function path(keys){
  const velocity=keys.map(([t,p],i)=>{
    const [a,A]=keys[Math.max(0,i-1)], [b,B]=keys[Math.min(i+1,keys.length-1)];
    return B.clone().sub(A).multiplyScalar(1/(b-a));
  });
  return (t,out)=>{
    if(t<=keys[0][0])return out.copy(keys[0][1]);
    const j=keys.findIndex(([time])=>time>t);
    if(j<0)return out.copy(keys.at(-1)[1]);
    const [a,A]=keys[j-1], [b,B]=keys[j], d=b-a, u=(t-a)/d;
    return out.copy(A).lerp(B,u*u*(3-2*u))
      .addScaledVector(velocity[j-1],u*(1-u)**2*d)
      .addScaledVector(velocity[j],u*u*(u-1)*d);
  };
}

export function blocking(T,c){
  const {victim:v,caster:k,side:d}=c;
  const {smoothstep:sm,clamp}=T.MathUtils;
  const xyz=(...p)=>new T.Vector3(...p), plus=(p,...delta)=>xyz(...delta).add(p);
  const safe=p=>{p.x=clamp(p.x,1.18,16.3);p.z=clamp(p.z,2.1,13.8);return p};
  // Flip the attack on the outside seats, keeping the body inside the shell.
  const h=c.hook=v.x<3?1:v.x>14.55?-1:d;
  const perch=c.perch=v.x<1.51?1:v.x>15.99?-1:-h;
  const hood=plus(v,1.22*h,1.46,-.29);
  const breakPoint=plus(v,.69*h,1.81,-.38);
  const lane=(u,dx,dy,dz)=>safe(k.clone().lerp(v,u).add(xyz(d*dx,dy,dz)));
  const first=lane(.39,-1.6,2.45,.25),second=lane(.72,1.47,2.12,-.12);
  // Keep two clear stages even if the caster sits only one row downhill.
  const centre=clamp(k.x*.44+v.x*.56,5.96,11.54);
  first.x=centre-2.16*d;
  second.x=centre+2.16*d;
  first.y=clamp(first.y,3.7,4.43);
  second.y=clamp(second.y,4.62,5.18);
  first.z=clamp(first.z,4.85,8.7);
  second.z=clamp(second.z,6.3,10.8);
  const moveFlight=blockFlight(T,c,{hood,safe,first,second});
  // All casting light, the tip and the first sample of the wake share one
  // endpoint. Shorten around the flipper, even during the lift.
  const grip=c.grip=xyz();
  const raisedGrip=plus(k,.19*d,0,-.045);
  const oldTip=plus(k,d*.64,.63,-.1);
  const wandLength=.595; // 70% of the V3 wand, measured from the grip.
  const wandRest=raisedGrip.clone().lerp(oldTip,wandLength);
  const shaft=wandRest.clone().sub(raisedGrip);
  const liftAngle=Math.atan2(shaft.y,Math.abs(shaft.x));
  const reach=Math.hypot(shaft.x,shaft.y);
  const silver=path([[72,wandRest],[72.7,plus(wandRest,.32*d,.36,.1)],[74,lane(.16,.35,1.99,-.11)],
    [76.65,safe(plus(first,-1.94*d,-.87,-1.65))],[78.6,safe(plus(first,-1.52*d,-.47,-.92))],
    [80,first],[81.03,safe(plus(first,1.12*d,.87,.28))],[82.1,safe(plus(second,-1.67*d,-.32,-.13))],
    [83,second],[84.4,safe(plus(second,.34*d,.21,.47))],
    [85.87,perch===h?plus(breakPoint,1.04*h,.84,-.24):plus(breakPoint,-1.62*h,.49,-.22)],
    [87,breakPoint],[87.95,plus(breakPoint,.3*h,.89,.05)],[90,plus(v,.86*perch,1.48,.01)],
    [93.4,plus(v,.82*perch,.44,-.12)],[96,plus(v,.74*perch,.31,-.17)],[98,plus(v,.71*perch,.38,-.17)],
    [99.8,plus(v,.68*perch,-.56,-.14)]]);
  // One stroke has a brief catch, a forceful push and a long glide. Vary
  // the intervals and land the three contacts exactly on the sound cues.
  // Analytic samples also drive the ribbons, droplets and the tracking shot.
  const strokes=[72,73.54,75.82,78.35,80,81.38,83,85.29,87,88.87,91.41,94.40];
  function phase(t){
    let i=1;
    while(i<strokes.length && strokes[i]<t)i++;
    if(t<72||i>=strokes.length)return 1;
    return (t-strokes[i-1])/(strokes[i]-strokes[i-1]);
  }
  c.strokeAt=t=>{
    const u=phase(t);
    return sm(u,.09,.28)*(1-sm(u,.28,.63))*(1-sm(t,88,94));
  };
  c.silverAt=(t,p)=>{
    if(t<=72)return p.copy(wandRest);
    const u=phase(t), fade=1-sm(t,87.5,94.4);
    const dip=sm(u,0,.15)*(1-sm(u,.15,.36));
    const crest=sm(u,.15,.43)*(1-sm(u,.43,1));
    silver(t+(.094*crest-.042*dip)*fade,p);
    p.y+=(.12*crest-.065*dip)*fade;
    // After coasting to a stop, lean toward the seat and wait for a reply.
    const check=sm(t,94.24,95.64)*(1-sm(t,96.18,97.68));
    p.x-=.085*perch*check;
    p.y+=.045*sm(t,93,94.3)-.084*check-.045*sm(t,96.65,98.3);
    return p;
  };
  return t=>{
    const step=(a,b)=>sm(t,a,b);
    moveFlight(t);
    const pull=(.13*step(45.7,48.6)+.53*step(48.2,53.8)+.34*step(54,59.6))*(1-step(89.15,92.79));
    c.soul.copy(v);
    c.soul.x+=pull*h*(.59+.064*Math.sin(t*1.64));
    c.soul.y+=pull*(1.1+.047*Math.cos(t*1.86))-.055*Math.sin(Math.PI*step(92.57,93));
    c.soul.z-=pull*.225;
    // Catch the mop's bounce, reach down, draw in an arc, then snap the
    // wrist forward. Every pose is clock-driven so cue jumps match playback.
    const reachDown=step(65.26,65.95)*(1-step(66,67.14));
    const wind=step(69.28,71.22)*(1-step(71.22,71.87));
    const flick=step(71.47,71.83)*(1-step(71.83,72));
    c.brace=.67*reachDown-.8*wind+.48*flick;
    c.wrist=step(66.2,68.61)*(1-step(76.6,78.7))+.51*wind-.45*flick;
    const set=step(65.8,67.35)*(1-step(77.4,79));
    grip.copy(k);grip.x+=d*(.12+.07*set+.027*c.brace);
    grip.y-=.18*(1-set)+.036*reachDown+.021*wind-.012*flick;grip.z-=.045;
    const raise=step(66.19,68.92);
    const angle=liftAngle-1.51*(1-raise)+.13*Math.sin(Math.PI*raise)+.36*wind-.11*flick;
    const draw=step(66.19,67.1);
    c.wand.set(d*reach*Math.cos(angle),reach*Math.sin(angle),shaft.z).multiplyScalar(draw).add(grip);
    if(t<=72)c.silver.copy(c.wand);else c.silverAt(t,c.silver);
    if(t>=98)c.silver.y-=.34*step(98.85,99.9);
    c.silverPower=step(67.6,71.95)*(1-.5*step(89,94)-.5*step(98.5,100));
    if(t>=100 && t<101.25){
      const fall=Math.min(1,(t-100)/.66);
      c.silver.copy(c.janitor?c.mopContact:c.guestCupTop);
      c.silver.y+=.31*(1-fall*fall);
      c.silverPower=(.22+.3*Math.exp(-((t-100.66)**2)/.009))*(1-step(100.71,101.25));
    }
  };
}

