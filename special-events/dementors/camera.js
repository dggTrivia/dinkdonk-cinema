export function approachWeight(T,t){
  const smooth=T.MathUtils.smoothstep;
  return t<5?smooth(t,.4,3.8):1-smooth(t,108.8,111.7);
}

// All dolly marks live in the auditorium's native coordinate system.
// "half" is the half-height in meters at the focal plane.
export function expose(T,travel,ref,t,c,s){
  const {eye,focus:a,caster:k,victim:v,side:d,hook:h,mouth:m,silver:l,janitor:j}=c;
  const {smoothstep:sm,clamp}=T.MathUtils, step=(x,y)=>sm(t,x,y);
  const p=new T.Vector3(),ofs=(q,r,x,y,z)=>q.copy(r).add(p.set(x,y,z));
  let half,apron=0;
  if(t<5||t>=105){
    // The same lens on the last stroke. The diagonal runs from low near
    // screen left to the victim in the bank above, mirrored for the far aisle.
    ofs(eye,k,-d*.6,j?.47:.83,-3.14);
    eye.x=clamp(eye.x,1.91,15.59);
    const near=k.clone().sub(eye).normalize(),far=v.clone().sub(eye).normalize();
    const spread=near.angleTo(far);
    apron=j?sm(Math.abs(v.x-k.x),7,11)*sm(spread,.50,.92):0;
    // For a cast across the full house, keep the mop stroke in the center
    // of the shot as the far seat approaches the edge.
    a.copy(near).lerp(far,.44-.31*apron).multiplyScalar(4).add(eye);
    half=1.13+spread*.99*(1-.73*apron);
  }else if(t<8.35||(t>=100&&t<105)){
    const u=t<9?step(5,8.35):1-step(100,105);
    if(j){
      const target=c.mopContact;
      const side=Math.sign(k.x-target.x)||1;
      ofs(eye,target,-side*(.64-.38*u),.24+.38*u,-1.13+.33*u);
      ofs(a,target,-side*(.29-.14*u),.077,-.028);
      half=.27-.056*u;
    }else{
      ofs(eye,k,-d*.29,.41,-1.18);
    ofs(a,k,.23*d,-.062,-.14);
    half=.56-.052*u;
    }
  }else if(t<11.25){
    const u=step(8.35,11.25);
    eye.set(15.13+.17*u,1.58+.44*u,3.80+.41*u);
    a.set(13.85-.23*u,1.42+.11*u,5.87+.44*u);
    half=.68+.11*u;
  }else if(t<19){
    const up=step(11.25,13.5),follow=step(16.26,19);
    eye.set(9.25+.11*up-.40*follow,2.17+.51*up,5.86+.79*up-.95*follow);
    a.set(8.27-.43*up,3.80+3.89*up,10.07-.90*up).lerp(m,follow*.86);
    half=2.74+.61*up-.52*follow;
  }else if(t<24.4){
    const u=step(19,24.4);
    eye.set(8.66-1.73*u,1.76-.56*u,3.81-2.38*u);
    a.copy(m).addScaledVector(c.fliers[0].dir,-.77-.23*u);
    a.y-=.16+.28*u;
    half=3.62-1.89*u;
  }else if(t<26.9){
    const u=step(24.4,26.9);
    eye.set(4.65+2.59*u,1.36+.43*u,.94+.46*u);
    a.copy(m).addScaledVector(c.fliers[0].dir,-1.35);
    a.y-=.43;
    half=1.41+.67*u;
  }else if(t<30){
    const u=step(26.9,30);
    eye.set(9.76+2.93*u,6.53,3.06+2.31*u);
    a.copy(m).addScaledVector(c.fliers[0].dir,-1.62);
    a.y-=.46;
    half=1.92+.67*u;
  }else if(t<38){
    const u=step(30,38);
    eye.set(13.27-6.53*u,1.82+.34*u,5.49+1.52*u);
    a.copy(m).addScaledVector(c.fliers[0].dir,-1.25);
    a.y-=.15;
    half=2.50-.44*Math.sin(u*Math.PI)+.48*u;
  }else if(t<44.15){
    const u=step(38,44.15);
    ofs(eye,v,-h*(1.51-1.00*u),.96-.28*u,-4.66+1.37*u);
    a.copy(v).lerp(m,.47+.09*u);
    a.y-=.04*u;
    half=2.76-1.20*u+.57*(1-step(38,41.4));
  }else if(t>=47.5&&t<51.8){
    const u=step(47.5,51.8);
    // Keep the near jaw in profile as the inhaled mist finds the aperture.
    ofs(eye,v,-h*(1.13-.37*u),.37+.31*u,-1.67+.31*u);
    ofs(a,m,-.17*h,-.12+.047*u,-.02);
    half=.72-.15*u;
  }else if(t<60){
    const u=step(44,55);
    ofs(eye,v,-h*(.34+.32*u),.83+.14*u,-2.47+.22*u);
    ofs(a,v,h*(.62+.04*u),.78+.18*u,-.08);
    half=1.63-.106*u;
  }else if(t<64){
    // Stay beside the caster and see the soul above the seat crests.
    const u=step(60,64);
    apron=j?sm(Math.abs(v.x-k.x),7,11):0;
    ofs(eye,k,d*(.53+1.14*apron),.14+.04*apron,-1.45-1.5*apron);
    const low=k.clone().sub(eye).normalize(),high=c.soul.clone().sub(eye).normalize();
    const lead=T.MathUtils.lerp(.42+.13*u,.46+.06*u,apron);
    a.copy(low).lerp(high,lead).multiplyScalar(2+1.55*apron).add(eye);
    half=.64+low.angleTo(high)*.69+.13*apron;
    if(apron>0){
      const forward=a.clone().sub(eye),distance=forward.length();
      forward.divideScalar(distance);
      const right=new T.Vector3(-forward.z,0,forward.x).normalize();
      const up=new T.Vector3().crossVectors(right,forward);
      for(const [subject,radius] of [[k,.27],[c.soul,.12]]){
        const rel=p.subVectors(subject,eye);
        const width=(Math.abs(rel.dot(right))+radius)*9/16;
        const height=Math.abs(rel.dot(up))+radius;
        const edge=Math.max(width,height)*distance/Math.max(.1,rel.dot(forward));
        half=Math.max(half,edge*(1+.10*apron));
      }
    }
  }else if(t<67){
    ofs(eye,k,.13*d,j?.14:.38,-1.35);
    ofs(a,k,.16*d,j?-.058:-.06,-.04);
    half=Math.max(.54,c.heights[1]*.61+.07);
  }else if(t<72){
    const u=step(67,71);
    ofs(eye,k,d*(.36+.22*u),.11,-1.77);
    ofs(a,k,d*(.16+.16*u),.155+.074*u,-.072);
    half=.697+.025*u;
  }else if(t<74.9){
    const u=step(72,74.9);
    ofs(eye,l,d*(.28+.75*u),-.59-.63*u,-2.43-.48*u);
    ofs(a,l,-.14*d,.06,0);
    half=.86+.29*u;
  }else if(t<77){
    const u=step(74.9,77);
    // Follow the banking turn from inside the room. The screen-side
    // reverse would expose the cutaway at the two outer mop marks.
    ofs(eye,l,-d*(.23+.44*u),-.61-.53*u,-3.41-.9*u);
    eye.x=clamp(eye.x,1.08,16.42);
    ofs(a,l,d*.39,.28+.44*u,.36);
    half=1.71+.32*u;
  }else if(t<79.4){
    const u=step(77,79.4);
    ofs(eye,l,-d*(.63-.37*u),-.85,-2.7);
    ofs(a,l,(.18+.62*u)*d,.1+.25*u,.07);
    half=1.05+.53*u;
  }else if(t<84){
    const u=step(79.4,84);
    ofs(eye,l,d*(.64-1.36*u),-.86,-5.13);
    eye.x=clamp(eye.x,.56,16.94);
    const lead=1-step(82.8,84);
    ofs(a,l,d*(.18+.82*lead),.68+.16*u,.1);
    half=1.95+.25*u;
  }else if(t<89){
    const u=step(84,86.7),release=step(87,89);
    ofs(eye,v,-h*1.34,1.12,-4.54);
    ofs(a,v,h*.57,1.22+release*.84,-.08);
    a.lerp(l,.38*(1-u));
    half=2.61-.62*u+1.04*release;
  }else if(t<95){
    // Track the soul down to its seat. Include the guardian on the other
    // side of the shot, ready for the matching close two-shot.
    const u=step(89,94.98);
    ofs(eye,v,c.perch*(.23+.28*u),1.21-.2*u,-3.22+1.56*u);
    ofs(a,v,c.perch*(-.09+.41*u),1.19-1.02*u,-.08);
    half=1.58-.75*u;
  }else{
    const fall=step(98,100);
    ofs(eye,v,c.perch*(.51-.26*fall),1.01,-1.66);
    ofs(a,v,.32*c.perch,.17-.22*fall,-.08);
    half=.83;
  }
  // A hanging garland and wall returns protrude into the two rear aisles.
  // Keep the lens on the seat side of those decorations even at the rail.
  const bank=(t>=38&&t<60)||(t>=84&&t<100);
  const margin=bank?1.47:.76;
  eye.x=clamp(eye.x,margin,17.5-margin);
  const distance=eye.distanceTo(a);
  const progress=approachWeight(T,t);
  const perspective=sm(progress,.08,.94);
  const framing=sm(progress,0,1);
  const dolly=progress<1?(home,position,homePivot,pivot)=>{
    // Arc around the open right side of the room. Modulate the orbit by
    // azimuth and elevation independently to avoid swinging over the nadir.
    const start=p.subVectors(home,homePivot);
    const heading=Math.atan2(start.x,start.z);
    const end=new T.Vector3().subVectors(eye,a);
    const endHeading=Math.atan2(end.x,end.z);
    const turn=T.MathUtils.euclideanModulo(endHeading-heading,2*Math.PI);
    const angle=heading+turn*progress;
    const radius=T.MathUtils.lerp(Math.hypot(start.x,start.z),Math.hypot(end.x,end.z),progress);
    const lift=T.MathUtils.lerp(start.y,end.y,progress)+1.8*Math.sin(Math.PI*progress);
    position.set(pivot.x+Math.sin(angle)*radius,pivot.y+lift,pivot.z+Math.cos(angle)*radius);
  }:undefined;
  travel(s,a,eye,Math.atan(half/distance)*360/Math.PI,perspective,framing,dolly);
  if(progress<1){
    eye.setFromMatrixPosition(ref.matrix);
    a.setFromMatrixColumn(ref.matrix,2).multiplyScalar(-distance).add(eye);
  }
  if(progress===0)return;
  // Keep the virtual dolly's near plane beyond the keyed screen.
  const floorShot=j&&(t<8.35||(t>=60&&t<77)||t>=100);
  const wideSightline=t>=60&&t<64;
  const shotNearZ=floorShot?Math.min(1.57,k.z-.29)-(wideSightline?.37*apron:0):1.29;
  const turningNearZ=T.MathUtils.lerp(.47,1.22,sm(progress,.48,.68));
  const nearZ=T.MathUtils.lerp(turningNearZ,shotNearZ,sm(progress,.76,.96));
  // Start clearing the screen while still looking in from above so the
  // backing passes out of view before the descent lines up with it.
  const pastScreen=1-sm(eye.z,-.46,.40);
  const turningCutaway=sm(progress,.19,.32)*pastScreen;
  const frontCutaway=eye.z<nearZ-.04?T.MathUtils.lerp(turningCutaway,1,sm(progress,.87,1)):0;
  // While outside the right aisle, hold the plane inside the wall. Hand
  // it off to the front plane as the orbit moves around the front corner.
  const sideCutaway=sm(progress,.22,.35)*sm(eye.x,17.4,18)*(1-pastScreen)*(1-sm(progress,.72,1));
  const cutaway=Math.min(1,frontCutaway+sideCutaway);
  if(cutaway>0){
    const mat=ref.matrix.elements,proj=ref.projectionMatrix.elements;
    const aroundCorner=sideCutaway/(frontCutaway+sideCutaway);
    for(let i=0;i<16;i+=4){
      const front=mat[i+2]-(i===12?nearZ:0);
      const side=(i===12?17.4:0)-mat[i];
      const clip=.48/distance*T.MathUtils.lerp(front,side,aroundCorner)-proj[i+3];
      proj[i+2]+=(clip-proj[i+2])*cutaway;
    }
    ref.projectionMatrixInverse.copy(ref.projectionMatrix).invert();
  }
  // Cards are drawn in a separate pass after the real seat depth buffer.
  // Preserve all other rows except those directly between the lens and subject.
  s.sortByCamera=progress>.28;
  const onVictim=bank;
  const onCaster=t<8.35||(t>=60&&t<72)||t>=100;
  const guardian=t>=72&&t<84;
  const subject=onVictim?v:onCaster?k:guardian?l:a;
  const forward=p.subVectors(subject,eye);
  const depth=forward.length();
  forward.normalize();
  const rel=new T.Vector3();
  // Translucent effects leave no depth. Feather the few audience cards
  // behind the plume that could paint a hard rectangle across the breath.
  const breathing=(t>=38&&t<60)||(t>=84&&t<88.5);
  const projected=new T.Vector3(),axis=new T.Vector3();
  if(breathing){
    axis.subVectors(m,eye);
    axis.multiplyScalar(depth/Math.max(.1,axis.dot(forward))).addScaledVector(forward,-depth);
  }
  for(const o of s.sprites){
    if(!o.anchor)continue;
    // The fixed isometric seat mask is invalid on a perspective dolly.
    if(c.cast.some(w=>o.actorKey===w.key)){
      if(o.face&&s.sortByCamera){o.pixelX=o.pixelY=0}
      continue;
    }
    const [x,z,y]=o.anchor;
    if(t>=19&&t<38){
      // At floor level a card adjacent to the virtual lens would fill the
      // frame. Leave an aisle for the lens, feathered across the next row.
      const proximity=Math.hypot(x-eye.x,z-eye.z);
      o.alpha=(o.alpha??1)*sm(proximity,1.19,2.45);
      const dx=x-m.x,dz=z-m.z;
      const shade=1-.67*Math.exp(-.39*(dx*dx+dz*dz));
      o.bright=(o.bright??1)*shade*.79;
    }
    if(t>=8.35&&t<11.25)o.bright=(o.bright??1)*(.28+.32*sm(z,6.4,12));
    if(onVictim||onCaster||guardian){
      const isolation=onVictim?.48:guardian?.56:.62;
      const strength=t<5?0:t<8.35?step(5,6.8):1-step(100.25,105);
      o.bright=(o.bright??1)*(1-(1-isolation)*strength);
    }
    rel.set(x,y/Math.sqrt(5400)+.36,z).sub(eye);
    const along=rel.dot(forward);
    if(breathing&&along>depth-.05){
      projected.copy(rel).multiplyScalar(depth/along).addScaledVector(forward,-depth);
      const u=clamp(projected.dot(axis)/Math.max(.01,axis.lengthSq()),0,1);
      const gap=projected.addScaledVector(axis,-u).length();
      const radius=.16+.43*depth/along;
      o.alpha=(o.alpha??1)*sm(gap,radius,radius+.26);
    }
    if(along>0&&along<depth+.42){
      const radius=rel.addScaledVector(forward,-along).length();
      const foreground=sm(depth-along,.06,.58);
      const clearance=onCaster||onVictim||guardian
        ?(guardian?.72:.58)+foreground*(.62+Math.min(1.68,half*along/distance))
        :.34;
      o.alpha=(o.alpha??1)*(1-framing*(1-sm(radius,clearance,clearance+.5)));
    }
  }
}
