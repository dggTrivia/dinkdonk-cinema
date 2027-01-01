// Cast once per event sprite. Keep the centre of the shot clear for the pit and mop.
function witnesses(win,cast,X,Z){
 const choices=win.DD_AUD.figures().filter(f=>f.back&&f.seen&&!f.asleep&&f.nick!==cast.nick)
  .map(({key,pos:[x,z]})=>({key,x,z}))
  .filter(({x,z})=>z>Z&&z-Z<6&&Math.abs(x-X)<3.3)
  .sort((a,b)=>a.z-b.z||Math.abs(a.x-X)-Math.abs(b.x-X));
 const pair=[];
 for(const dir of [-1,1]){
  const seat=choices.find(({x,z})=>dir*(x-X)>.35&&
   (z>3.8||(dir<0?x>X-1.5:x>X+1.2&&x<X+2.1)));
  if(seat)pair.push(seat);
 }
 return pair;
}

export function react({T,jan,s,t,X,Z,win,cast,audience,ref}){
 if(t<32.4||t>=43.7)return;
 const ease=(a,b)=>T.MathUtils.smoothstep(t,a,b);
 // Pivot from the feet. Peer down, snap upright to face the room, then check again.
 if(t>34.3&&t<37.13){
  const inspect=ease(34.3,34.92)-ease(35.23,35.52);
  const glance=ease(35.27,35.57)-ease(36.24,36.51);
  const check=ease(36.25,36.51)-ease(36.77,37.13);
  const lean=inspect+.77*check;
  jan.position.x+=-.19*lean+.06*glance;
  jan.position.y+=.068*Math.sin(Math.PI*ease(35.26,35.62));
  jan.material.rotation=.37*lean-.135*glance;
  jan.scale.set(1.22*(1-.16*lean),1.09*(1-.125*lean),1);
 }

 // The travelling camera normally hides the front row. Ease in just the witnesses
 // during the return shot, using their pre-camera opacity. Keep normal depth tests.
 const pair=jan.userData.witnesses??=witnesses(win,cast,X,Z);
 if(!pair.length)return;
 s.sprites=s.sprites.map((card,i)=>{
  if(!card.anchor||card.kind===1||card.digActor)return card;
  const j=pair.findIndex(p=>p.key===card.actorKey);
  if(j<0)return card;
  const [x,z,h,u,v]=card.anchor;
  if(Math.abs(x-pair[j].x)+Math.abs(z-pair[j].z)>.025)return card;
  const dir=Math.sign(X-x),delay=.29*j;
  const peek=z<3.8?ease(33.32+delay,34.15+delay)-ease(37.14+delay,37.8+delay):0;
  const follow=ease(39.7+delay,41.55+delay)-ease(42.58+delay,43.7);
  const lean=peek+.84*follow;
  const out={...card};
  if(z<3.8&&audience?.[i]?.actorKey===card.actorKey)
   out.alpha=Math.max(card.alpha??1,(audience[i].alpha??1)*ease(32.4,33.37));
  if(lean>0){
   out.anchor=[x+dir*.115*lean,z-.145*lean,h+4*lean,u,v];
   const a=dir*.205*lean,c=Math.cos(a),r=Math.sin(a);
   out.quad=card.quad.map(([px,py])=>[u+(px-u)*c-(py-v)*r,v+(px-u)*r+(py-v)*c]);
  }
  // The steep repair shot foreshortens upright seat cards. Face the lens
  // around the seat anchor, then blend back to normal as we pull out.
  if(z<3.8&&t<41.6){
   // The auditorium's diagonal seat mask is authored for the wide shot.
   // At this angle the physical seat already supplies the occlusion.
   out.clip=null;
   const blend=1-ease(39.58,41.6),m=ref.matrix.elements;
   const [ax,az,ah]=out.anchor,unit=Math.sqrt(5400);
   const side=new T.Vector3(m[0],0,m[2]).normalize();
   const up=new T.Vector3(m[4],m[5],m[6]);
   out.cctvCorners=out.quad.map(([px,py])=>{
    const dx=(px-u)/60,dy=(v-py)/(unit*s.layout.camera.k);
    const base=new T.Vector3(ax,ah/unit,az);
    const facing=base.clone().addScaledVector(side,.78*dx).addScaledVector(up,.78*dy);
    base.y+=dy;
    return base.addScaledVector(side,dx).lerp(facing,blend);
   });
  }
  return out;
 });
}
