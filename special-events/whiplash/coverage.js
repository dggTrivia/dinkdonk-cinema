// Edit cut => lens height in metres, resting face center, near player's center.
// Keep to the marks during the dialogue so the lens never chases an emote's recoil.
const teacherMarks={
  27:[.467,.285,.502,1.036,.39],31:[.475,.30,.512,1.027,.425],
  33:[.472,.362,.516,1.045,.414],37:[.482,.351,.487,.965,.454],
  39:[.493,.397,.507,.948,.475],41:[.474,.306,.507,.979,.53],
  43:[.469,.302,.513,.97,.49],45:[.481,.303,.53,.985,.45],
  47:[.488,.323,.515,.995,.451],49:[.476,.326,.521,.964,.48],
  51:[.48,.315,.526,.95,.474],53:[.481,.355,.528,.928,.482],
  55:[.471,.307,.511,.97,.455],59:[.465,.365,.532,.939,.466],
  61:[.527,.235,.466,.913,.436]
};
const drummerMarks={
  26:[.574,.674,.517,.05,.71],28:[.508,.714,.501,-.006,.794],
  30:[.554,.504,.514,-.088,.785],32:[.524,.683,.501,-.04,.812],
  34:[.512,.70,.5,.014,.79],36:[.54,.69,.49,-.002,.794],
  38:[.528,.392,.535],40:[.492,.597,.531],42:[.488,.61,.511],
  44:[.65,.627,.486,-.073,.832],46:[.666,.65,.461,-.076,.811],
  48:[.658,.585,.443,-.065,.80],50:[.554,.534,.5],52:[.578,.518,.49],
  54:[.567,.551,.494,-.137,.8],60:[.511,.623,.537,-.099,.72],
  62:[.598,.536,.475]
};
export function makeCoverage(T,scene,objects,cast){
  const up=new T.Vector3(0,1,0), right=new T.Vector3(), vertical=new T.Vector3();
  const axis=new T.Vector3(), ref=new T.Vector3(), target=new T.Vector3(), offset=new T.Vector3();
  const throne=objects.get('DrumThrone');
  const cymbal=objects.get('CrashBronze')?.clone();
  if(cymbal)scene.add(cymbal);
  // Keep a low black support under the two portraits in the side-on hold.
  // The bright brass trim and wheels stay out of these shallow close angles.
  const velvet=new T.MeshStandardMaterial({color:0x251b19,roughness:.81,metalness:.09});
  const pad=(r)=>{
    const m=new T.Mesh(new T.CylinderGeometry(r,r+.007,.079,36),velvet);
    scene.add(m);return m;
  };
  const perch=pad(.289),seat=pad(.224);
  const stem=new T.Mesh(new T.CylinderGeometry(.025,.031,.95,20),velvet);
  scene.add(stem);
  const {student,teacher}=cast;
  const smooth=T.MathUtils.smoothstep;
  function aim(camera,x,y,z,height,cx,cy){
    ref.set(x,y,z);
    axis.subVectors(ref,camera.position).normalize();
    right.crossVectors(axis,up).normalize();
    vertical.crossVectors(right,axis).normalize();
    target.copy(ref).addScaledVector(right,(.5-cx)*2.4*height).addScaledVector(vertical,(.5-cy)*height);
    camera.lookAt(target);
    camera.focus=camera.position.distanceTo(ref);
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(height/(2*camera.focus)));
  }
  function setLens(camera,n,t,u){
    perch.visible=seat.visible=stem.visible=false;
    cast.alternate.visible=true;
    if(cymbal)cymbal.visible=false;
    if(throne)throne.visible=!(n>=26&&n<=62);
    const head=teacherMarks[n],kid=drummerMarks[n];
    if(head){
      let [h,x,y]=head;
      const close=n===41?smooth(u,0,.51):n===49?smooth(u,.18,.63)*.49:0;
      h*=1-.053*close;
      camera.position.set(1.30,1.397,1.35);
      aim(camera,-.697,1.37,.194,h,x+.018*close,y);
      camera.userData.stop=.74;
    }else if(kid){
      const [h,x,y]=kid;
      if(n===62)camera.position.set(-.61,1.395,2.94);
      else if(n<=36)camera.position.set(-1.09,1.43,1.99);
      else camera.position.set(.57,1.4,2.11);
      const rest=n<=42?1.25:n===60?1.292:n===62?1.16:1.19;
      aim(camera,.024,rest,0,h,x,y);
      camera.userData.stop=.76;
    }else if(n===29||n===35){
      camera.position.set(-.54,1.31,-2.18);
      aim(camera,-.333,1.303,.088,n===29?.608:.65,.5,.513);
      camera.userData.stop=1.59;
    }else if(n===58){
      camera.position.set(.11,1.34,2.79);
      aim(camera,.01,1.176,0,.707,.615,.46);
      camera.userData.stop=1.36;
    }else if(n===63){
      const settle=smooth(t,154.6,156.62);
      camera.position.set(-2.07-.31*settle,1.279+.043*settle,3.87+.15*settle);
      const swap=smooth(t,152.16,153.11)*(1-smooth(t,153.54,154.68));
      aim(camera,.46-.29*settle,1.059-.048*settle+.211*swap,.037,1.7-.212*settle+.083*swap,.5,.5);
      camera.userData.stop=1.76;
    }
  }
  // The director's reverse-angle marks are reset by pose() on every draw.
  function block(camera,n,t,u){
    const head=teacherMarks[n],kid=drummerMarks[n];
    if(n===58){
      // The conductor stoops into the side of frame. Clip the bottom of the
      // foreground shirt, leaving the student's three rises fully readable.
      teacher.position.y-=.154;
      teacher.position.x+=.019;
      teacher.position.z+=.264;
      teacher.scale.setScalar(1.17);
      student.position.y+=.04;
    }
    if(n===61)teacher.position.y-=.117;
    if(n===58||n===61){
      perch.visible=true;
      perch.position.copy(teacher.position);
      perch.position.y-=.227*teacher.scale.y+.036;
      if(n===58){
        seat.visible=true;
        stem.visible=true;
        // Keep the seat planted on each rising response. On the final fold
        // the camera sees the player over the front of the cushion.
        // Reserve enough space for the far corner of the angled card as
        // it turns. The cushion's nearest point stays behind that corner.
        seat.position.set(0,.898,-.473);
        stem.position.set(0,.421,-.473);
        student.position.z+=.054*smooth(t,129.53,132.62);
      }
    }
    if(n===60)student.position.y-=.056;
    if(n===56)cast.anchors.get('Bass').visible=false;
    if(head||kid){
      const [, , ,x,y]=head||kid;
      const near=head?student:teacher;
      if(n<=38)cast.alternate.visible=false;
      if(x===undefined){near.visible=false;return;}
      near.visible=true;
      if(head)ref.set(.027,n<=42?1.25:n===61?1.17:1.186,0);
      else ref.set(-.695,1.37,.194);
      offset.subVectors(near.position,ref);
      const depth=camera.focus*(head?.754:.703);
      const h=2*depth*Math.tan(T.MathUtils.degToRad(camera.fov)*.5);
      near.position.set((x-.5)*h*2.4,(y-.5)*h,-depth).applyQuaternion(camera.quaternion)
        .add(camera.position).addScaledVector(offset,head?.72:.82);
      if(!head)teacher.userData.base=teacher.position.y;
    }
    if(cymbal&&(n===58||n===29||n===35)){
      const shared=n===58;
      cymbal.visible=true;
      cymbal.position.set(shared?.395:.318,shared?.037:-.126,-1.067)
        .applyQuaternion(camera.quaternion).add(camera.position);
      cymbal.quaternion.copy(camera.quaternion);
      cymbal.rotateZ(shared?-.377:.24);
      cymbal.rotateX(shared?.81:.375);
      cymbal.scale.setScalar(shared?.807:.748);
    }
  }
  return {setLens,block};
}
