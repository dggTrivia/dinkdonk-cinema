// All cues are absolute on the V2 edit clock, including the held pose between words.
const bump=(t,at,width)=>Math.exp(-(((t-at)/width)**2));
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=(t,a,b)=>{const x=clamp((t-a)/(b-a)); return x*x*(3-2*x);};
const blinks=[4.51,7.33,15.83,23.11,32.43,41.84,50.66,56.77,66.66,73.73,84.94,92.99,106.93,115.7,126.8,135.34,144.4,150.37];
const outbursts=[
  [41.12,.35,.91],[69.39,.28,.72],[73.19,.59,.8],[76.53,.52,.88],[83.08,.58,.91],
  [89.91,.51,1],[96.58,.36,.52],[104.5,.43,.68],[116.52,.55,.65],
  [123.96,.5,.58],[127.46,.63,.86],[130.93,1.1,1],[133.42,.46,.84],
  [136.08,1.1,1],[138.05,.69,.87],[140.73,.66,1],[144.43,.46,.89],[145.30,.46,.90],[148.4,.69,.86]
];
// Trace only the original eye whites. The emote's contour, brows and cheek lines stay intact.
const eyes=[
  {edge:'M82 181 Q119 147 170 146 Q245 135 302 197 Q293 219 269 228 Q209 254 140 218 Q104 203 82 181Z',
    x:193,y:187,rx:58,ry:46,inner:303,outer:81,white:'#fffdfa'},
  {edge:'M307 201 Q325 181 371 168 Q441 145 505 159 Q531 167 539 195 Q547 214 522 231 Q490 248 425 241 Q359 236 327 222 Q310 215 307 201Z',
    x:432,y:201,rx:55,ry:44,inner:307,outer:540,white:'#fffdfb'}
];
function expressionEyes(c,image,press,blink,gaze) {
  for(const eye of eyes){
    const {edge,x,y,rx,ry,inner,outer,white}=eye;
    c.save();
    c.clip(new Path2D(edge));
    c.fillStyle=white;
    c.fillRect(76,139,471,109);

    // Re-use the irregular source pupils and catchlights inside their new aperture.
    const size=1-.19*press;
    c.save();
    c.translate(x+gaze,y+6*press);
    c.scale(size,size);
    c.beginPath();
    c.ellipse(0,0,rx,ry,0,0,Math.PI*2);
    c.clip();
    c.drawImage(image,-x,-y,592,512);
    c.restore();

    if(press+blink>.025){
      const low=blink*115;
      const outerY=169+low-6*press;
      const innerY=197+low+25*press;
      const middle=(inner+outer)*.5;
      c.beginPath();
      c.moveTo(outer,132);
      c.lineTo(outer,outerY);
      c.bezierCurveTo(middle,143+low+12*press,middle,177+low+35*press,inner,innerY);
      c.lineTo(inner,130);
      c.closePath();
      c.fillStyle='#5e8a38';c.fill();
      c.strokeStyle='#17190b';c.lineWidth=5;c.stroke();
      if(press>.20){
        c.beginPath();
        c.moveTo(outer,246);
        c.quadraticCurveTo(middle,251-17*press,inner,216);
        c.lineTo(inner,252);c.lineTo(outer,252);c.closePath();
        c.fillStyle='#608b39';c.fill();
      }
    }
    c.restore();
  }
}

function expressionMouth(c,gape,anger) {
  // The corners bear down as the jaw opens. The upper lip stays scowled in projection.
  const spread=36*anger;
  const left=130+spread, right=486-spread*.81;
  const corner=325+anger*(5+.15*gape);
  const top=304-17*anger;
  const jaw=325+gape;
  c.lineJoin='round';
  c.lineWidth=5.5;
  c.strokeStyle='#281510';
  const lip=c.createLinearGradient(0,282,0,jaw+23);
  lip.addColorStop(0,'#ad7c65');lip.addColorStop(.52,'#a46b55');lip.addColorStop(1,'#875544');
  c.beginPath();
  c.moveTo(120,322);
  c.bezierCurveTo(132,277,194,306,248,290);
  c.bezierCurveTo(314,260,365,291,417,295);
  c.bezierCurveTo(455,299,476,272,491,286);
  c.bezierCurveTo(506,290,505,340,475,347);
  c.bezierCurveTo(438,jaw+15,385,jaw+24,313,jaw+19);
  c.bezierCurveTo(231,jaw+11,135,364,120,340);
  c.quadraticCurveTo(115,331,120,322);c.closePath();
  c.fillStyle=lip;c.fill();c.stroke();

  c.beginPath();
  c.moveTo(left,corner);
  c.bezierCurveTo(left+34,corner-5,245,top-12,311,top-3);
  c.bezierCurveTo(360,top-5,right-24,corner-4,right,corner-7);
  c.bezierCurveTo(right-6,jaw+4,383,jaw+14,316,jaw+11);
  c.bezierCurveTo(251,jaw+7,left+18,jaw-8,left,corner);
  c.closePath();
  c.fillStyle='#341511';c.fill();c.stroke();

  if(gape>15){
    c.save();
    c.clip();
    c.fillStyle='#d2ad87';
    c.beginPath();
    c.moveTo(217,282);
    c.quadraticCurveTo(313,267,408,286);
    c.lineTo(401,top+8);
    c.quadraticCurveTo(309,top+16,221,top+7);
    c.closePath();c.fill();

    if(gape>44){
      c.fillStyle='#7f372d';
      c.beginPath();c.ellipse(309,jaw+5,59,13,-.035,0,Math.PI*2);c.fill();
    }
    c.restore();
  }
}

export function directStare(actor,image,t,voice,reduced) {
  if(reduced)return 0;
  const anger=outbursts.reduce((m,[at,w,weight])=>Math.max(m,weight*bump(t,at,w)),0);
  const blink=blinks.reduce((m,at)=>Math.max(m,bump(t,at,.07)),0);
  const tension=.25*ease(t,45,62)+.17*ease(t,81,111)+.16*ease(t,121,138);
  const press=Math.round(clamp(tension+.53*anger)*30)/30;
  const gaze=Math.round(3+13*ease(t,61.55,63.8)+5*anger-18*bump(t,144.06,.4)-13*ease(t,148.6,149.55));
  const strength=clamp((voice-.018)*1.81);
  const gape=Math.round(strength*(19+75*anger));
  const key=[press,Math.round(blink*24),gaze,gape,Math.round(anger*24)].join('/');
  const force=anger*strength;
  if(actor.pose===key)return force;
  actor.pose=key;
  const c=actor.ctx;
  c.save();
  c.setTransform(actor.canvas.width/592,0,0,actor.canvas.height/512,0,0);
  c.clearRect(0,0,592,512);
  c.drawImage(image,0,0,592,512);
  if(press>.025||blink>.025||Math.abs(gaze)>4)expressionEyes(c,image,press,blink,gaze);
  if(gape>=3)expressionMouth(c,gape,anger);
  c.restore();
  actor.map.needsUpdate=true;
  return force;
}

// Footfalls land on the wood every .39s. The last stride pivots into the spring.
export function travel(T,sm,student,time,shot,half) {
  const floor=.044+half, p=student.position;
  if(time<12.012){
    const steps=(time-6.47)/.39;
    const step=Math.min(11,steps);
    const airborne=sm(time,10.86,11.54);
    const spring=Math.max(0,Math.min(1,(time-10.86)/.68));
    const pivot=sm(time,9.54,10.86);
    const z=7.49-7.58*Math.min(1,Math.max(0,(time-5.91)/4.58));
    const bounce=.049*Math.abs(Math.sin(Math.PI*step))*(1-sm(time,10.59,10.77));
    const landing=.983+half-.033*bump(time,11.56,.074)+.023*bump(time,11.705,.073);
    p.set((-1.56+.85*pivot)*(1-airborne)+.033*Math.sin(step*Math.PI)*(1-airborne),
      T.MathUtils.lerp(floor+bounce,landing,airborne)+.64*Math.sin(spring*Math.PI),z);
    p.z+=.09*airborne;
    return .094*Math.sin(step*Math.PI)*(1-airborne)-.18*Math.sin(spring*Math.PI)+.067*bump(time,11.57,.071);
  }
  const steps=(time-175.61)/.35, elapsed=time-175.0415;
  const down=sm(time,175.06,175.61);
  const y=floor+.058*Math.abs(Math.sin(steps*Math.PI));
  if(shot==='14 change')p.set(1.28-1.6*down,T.MathUtils.lerp(.963+half,y,down)+.26*Math.sin(Math.PI*down),-.3-.62*down);
  else if(shot==='04 floor')p.set(-1.43,y,2.5+1.74*(elapsed-.49));
  else p.set(-1.54,y,6.32+1.95*(elapsed-1.44));
  return -.102*Math.sin(steps*Math.PI);
}
