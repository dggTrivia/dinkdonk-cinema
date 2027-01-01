import {wetStreak} from './streak.js';
const UNIT = Math.sqrt(5400);
const JANITOR_W = 144;
const JANITOR_H = 128;
const FEET_Y = 106.5;
const BUCKET_BASE_Y = 111.5;
function paintedLayer(T, document, frame, box, trace) {
  const canvas = document.createElement('canvas');
  const density = frame.sw / JANITOR_W;
  const [x, y, w, h] = box;
  canvas.width = Math.round(w * density);
  canvas.height = Math.round(h * density);
  const g = canvas.getContext('2d');
  g.setTransform(density, 0, 0, density, -x * density, -y * density);
  const draw = (source, mask) => {
    g.save();
    g.beginPath();
    mask.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py));
    g.closePath();
    g.clip();
    // Replace the clipped pixels, including transparent pixels at the outline.
    g.globalCompositeOperation = 'copy';
    g.drawImage(source.src, source.sx, source.sy, source.sw, source.sh, 0, 0, JANITOR_W, JANITOR_H);
    g.restore();
  };
  trace(draw);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

export function createProps({T, stage, win, signal}) {
  const smooth = T.MathUtils.smoothstep;
  const lerp = T.MathUtils.lerp;
  const axis = new T.Vector3(0, 0, 1);
  const up = new T.Vector3(0, 1, 0);
  const right = new T.Vector3();
  const towardLens = new T.Vector3();
  const grip = new T.Vector3();
  const handle = new T.Vector3();
  const wandTip = new T.Vector3();
  const raisedShaft = new T.Vector3();
  const dropTurn = new T.Quaternion();
  const shaftTurn = new T.Quaternion();

  const janitor = new T.Group();
  janitor.name = 'Penguin · mop and bucket';
  const parts = new T.PlaneGeometry(1, 1);
  const layer = box => {
    const material = new T.MeshBasicMaterial({transparent: true, alphaTest: .02,
      toneMapped: false, side: T.DoubleSide});
    const mesh = new T.Mesh(parts, material);
    janitor.add(mesh);
    return {mesh, box};
  };
  const body = layer([0, 0, JANITOR_W, JANITOR_H]);
  const bucket = layer([110, 68, 34, 47]);
  const flipper = layer([79, 48, 32, 24]);
  const mopHead = layer([10, 102, 49, 26]);
  body.mesh.renderOrder = 11;
  flipper.mesh.renderOrder = 12;
  mopHead.mesh.renderOrder = 10;
  bucket.mesh.renderOrder = 10;
  const streak = wetStreak(T,win.document);
  janitor.add(streak);

  const shaft = new T.Mesh(new T.CylinderGeometry(.014, .019, 1, 11),
    new T.MeshStandardMaterial({color: 0x88704c, roughness: .87, emissive: 0x423823, emissiveIntensity: .53}));
  const shaftCap = new T.Mesh(new T.SphereGeometry(.016, 10, 8), shaft.material);
  const sleeve = new T.Mesh(new T.CylinderGeometry(.021, .025, .046, 10),
    new T.MeshStandardMaterial({color: 0x777f83, metalness: .46, roughness: .36, emissive: 0x252b2a}));
  janitor.add(shaft, shaftCap, sleeve);

  const guest = new T.Group();
  guest.name = 'Guest · cup and straw';
  const cup = new T.Group();
  const shellMaterial = new T.MeshStandardMaterial({color: 0x693446, emissive: 0x523341,
    emissiveIntensity: .78, roughness: .62});
  const wax = new T.MeshStandardMaterial({color: 0xd3bda5, emissive: 0x77676a, emissiveIntensity: .51,
    roughness: .42});
  const cupProfile = [[0,-.184], [.059,-.184], [.066,-.166], [.083,-.027], [.091,-.02],
    [.092,-.012], [.087,0], [.01,0], [0,0]].map(point => new T.Vector2(...point));
  const shell = new T.Mesh(new T.LatheGeometry(cupProfile, 22), shellMaterial);
  const band = new T.Mesh(new T.CylinderGeometry(.075, .071, .027, 22, 1, true), wax);
  band.position.y = -.102;
  const lid = new T.Mesh(new T.CylinderGeometry(.087, .092, .014, 24), wax);
  lid.position.y = .001;
  const ice = new T.Mesh(new T.CylinderGeometry(.085, .076, .059, 20, 1, true),
    new T.MeshBasicMaterial({color: 0x92cef0, opacity: 0, transparent: true, depthWrite: false}));
  ice.position.y = -.048;
  const iceRing = new T.Mesh(new T.TorusGeometry(.087, .005, 7, 35, Math.PI * 1.73), ice.material);
  iceRing.rotation.x = -Math.PI / 2;
  iceRing.position.y = .012;
  cup.add(shell, band, lid, ice, iceRing);
  const straw = new T.Group();
  const paper = new T.MeshStandardMaterial({color: 0xc9d4cd, emissive: 0x5c797e,
    emissiveIntensity: .79, roughness: .56});
  const long = new T.Mesh(new T.CylinderGeometry(.008, .008, .135, 10), paper);
  long.position.y = .0675;
  const tip = new T.Mesh(new T.CylinderGeometry(.009, .009, .062, 10), paper);
  tip.position.set(.015, .159, 0);
  tip.rotation.z = -.53;
  straw.add(long, tip);
  cup.add(straw);
  guest.add(cup);

  const wand = new T.Group();
  wand.name = 'Caster wand';
  const wood = new T.MeshStandardMaterial({color: 0x412a27, emissive: 0x7c6354, emissiveIntensity: .83,
    roughness: .62});
  const copper = new T.MeshStandardMaterial({color: 0xa17e66, emissive: 0x8c6354, emissiveIntensity: .6,
    roughness: .43, metalness: .51});
  const rod = new T.Mesh(new T.LatheGeometry([[0,-.5],[.017,-.5],[.021,-.42],[.019,-.24],
    [.013,-.17],[.008,.20],[.004,.485],[0,.5]].map(point=>new T.Vector2(...point)),12), wood);
  const collar = new T.Mesh(new T.CylinderGeometry(.021,.021,.039,12), copper);
  collar.position.y = -.27;
  wand.add(rod, collar);
  wand.scale.x=wand.scale.z=.90;
  stage.add(janitor, guest, wand);

  let flip = 1;
  let headBase, headOffset, handleOffset, bucketOffset;
  let floor = 0;

  function prepare() {
    // GLEmotes has already decoded the same 4× art that the live card uses.
    return win.GLEmotes.emoteFrames('cpMOP').then(job => {
      signal.throwIfAborted();
      if (!job?.frames?.length) throw new Error('The cpMOP prop art is unavailable.');
      const [base] = job.frames;
      // Each patch comes from a pose with the handle clear of that part of the body.
      const clearRight = job.frames[12] ?? base;
      const clearLeft = job.frames[5] ?? base;
      body.mesh.material.map = paintedLayer(T, win.document, base, body.box, draw => {
        draw(base, [[0,0],[110,0],[110,109],[66,109],[62,106],[46,106],[0,104]]);
        draw(clearRight, [[90,30],[105,30],[102,48],[89,65],[78,82],[65,82],[78,61],[86,48]]);
        draw(clearLeft, [[66,78],[80,78],[72,92],[68,103],[65,109],[52,109],[48,105],[55,98],[61,87]]);
      });
      bucket.mesh.material.map = paintedLayer(T, win.document, base, bucket.box, draw =>
        draw(base, [[110,68],[144,68],[144,115],[110,115]]));
      flipper.mesh.material.map = paintedLayer(T, win.document, base, flipper.box, draw =>
        draw(clearRight, [[91,51],[104,49],[111,52],[109,57],[101,63],[92,65],[87,61]]));
      mopHead.mesh.material.map = paintedLayer(T, win.document, base, mopHead.box, draw =>
        draw(base, [[10,105],[19,102],[38,104],[51,104],[55,110],[56,114],[54,125],[42,128],[10,128]]));
    });
  }

  function begin(c) {
    flip = c.cast[1].em?.dataset.flip === 'true' ? -1 : 1;
    floor = c.cast[1].pos[2] / UNIT;
    // Freeze the prop placement from the floor insert's side of the mark.
    const scale = c.heights[1] / JANITOR_H;
    const w = JANITOR_W * scale * Math.sqrt(1.5);
    const across = flip * -w / JANITOR_W;
    c.mopContact = new T.Vector3(c.caster.x+(37-72)*across,floor+.021,c.caster.z-.042);
    c.guestCupTop = c.caster.clone().add(new T.Vector3(c.side*.27,-.14,-.16));
    c.guestCupTop.y = Math.max(floor+.26,c.guestCupTop.y);
    headBase = c.mopContact.clone();
    headOffset = new T.Vector3((51-37)*across, .055, .008);
    handleOffset = new T.Vector3((96-37)*across, (128-37)*scale, .014);
    raisedShaft.subVectors(handleOffset,headOffset);
    // Keep the rounded cap on the visible carpet, clear of the screen cutaway.
    const length=raisedShaft.length();
    const forward=Math.min(.22,.78*length);
    const rest=new T.Vector3(Math.sign(raisedShaft.x)*Math.sqrt(length*length-forward*forward),0,-forward).normalize();
    dropTurn.setFromUnitVectors(raisedShaft.clone().normalize(),rest);
    bucketOffset = new T.Vector3((127-72)*across,floor+.003,c.caster.z+.035);
  }

  function panel(part, cx, cy, width, height, roll, x, y, z) {
    const [sx, sy, sw, sh] = part.box;
    const mesh = part.mesh;
    const dx = (sx+sw/2-cx)*width/JANITOR_W*flip;
    const dy = (cy-sy-sh/2)*height/JANITOR_H;
    const c = Math.cos(roll), s = Math.sin(roll);
    mesh.position.set(x, y+c*dy+s*dx, z).addScaledVector(right, c*dx-s*dy);
    mesh.rotation.set(0, Math.atan2(towardLens.x,towardLens.z), roll, 'YXZ');
    mesh.scale.set(sw*width/JANITOR_W*flip, sh*height/JANITOR_H, 1);
  }

  function setSegment(mesh, a, b) {
    mesh.position.copy(a).lerp(b, .5);
    const length = a.distanceTo(b);
    handle.subVectors(b, a).multiplyScalar(1/Math.max(.001,length));
    mesh.quaternion.setFromUnitVectors(up, handle);
    mesh.scale.y = length;
  }

  function frame(t, c, s, face) {
    const step = (a,b) => smooth(t,a,b);
    const sight = step(59.9,62.3)*(1-step(64.38,65.1));
    const set = step(65.8,67.35)*(1-step(77.4,79));
    const thaw = step(100.35,104.8);
    // Keep the feet planted through the last swipe. Hand back to the
    // running atlas only as the camera pulls away from the floor.
    const cross = smooth(c.approach??1,.74,.92);
    const swipe = (a,b,d) => step(a,b)*(1-step(b,d));
    const push = swipe(3.12,4.04,4.91)+swipe(105.78,106.79,107.54)+swipe(107.55,108.35,109.22);
    const sweep = -Math.sign(handleOffset.x)*.136*push;
    const roll = c.side*(-.104*sight+.066*set+.117*c.brace)+.46*sweep;
    towardLens.subVectors(c.eye,c.focus).setY(0).normalize();
    right.crossVectors(up,towardLens);
    janitor.visible = c.janitor;
    guest.visible = !c.janitor;

    if (c.janitor && face) {
      face.alpha = (face.alpha??1)*(1-cross);
      const [x,z,h,screenX,screenY] = face.anchor;
      const a = face.quad;
      const width = Math.abs(a[1][0]-a[0][0])/(60*(1+2*face.face.mx));
      const height = Math.abs(a[2][1]-a[0][1])/(UNIT*s.layout.camera.k*(1+face.face.mt));
      const lit = face.bright ?? 1;
      const breath = .009*Math.sin(t*2.9)*step(5.25,8);
      const shift = c.side*(.029*sight+.018*set+.018*c.brace);
      const feet = lerp(h/UNIT+(JANITOR_H-FEET_Y)*height/JANITOR_H,floor+.003,cross);
      const poseHeight = height*(1+breath+.035*sight);
      const headLift = feet+poseHeight*FEET_Y/JANITOR_H-(h/UNIT+height);
      panel(body,72,FEET_Y,width,poseHeight,roll,x+shift,feet,z);
      panel(flipper,72,FEET_Y,width,poseHeight,roll+(.032*set+.057*c.wrist)*flip,x+shift,feet,z);
      flipper.mesh.position.addScaledVector(towardLens,.009);
      panel(bucket,127,BUCKET_BASE_Y,width,height,0,x+bucketOffset.x,bucketOffset.y,bucketOffset.z);
      panel(mopHead,37,128,width,height,-.15*flip*step(64.3,65)*(1-thaw),headBase.x+sweep,floor+.008,headBase.z);
      for (const {mesh} of [body, flipper, bucket, mopHead]) {
        mesh.visible = cross>.001;
        mesh.material.opacity = cross;
        // The room's contact pass must sample prop depth once the swap is complete.
        mesh.material.depthWrite = cross>.999;
        mesh.material.alphaTest = cross>.999 ? .4 : .02;
        mesh.material.color.setRGB(lit*(.95+.05*thaw),lit,lit*(1.04-.04*thaw));
      }
      // The holiday hat is a separate native atlas card. It follows the head
      // pivot while the mop and floor bucket keep their own marks.
      for (const card of s.sprites) {
        if (card===face || card.actorKey!==c.cast[1].key || card.kind || !card.uv) continue;
        const cs=Math.cos(roll), sn=Math.sin(roll), rise=headLift*UNIT*s.layout.camera.k;
        if (card.anchor) {
          const [ax,az,...rest] = card.anchor;
          card.anchor = [ax+towardLens.x*.012*cross,az+towardLens.z*.012*cross,...rest];
        }
        card.quad = card.quad.map(([px,py])=>[
          screenX+cs*(px-screenX)+sn*(py-screenY)+shift*right.x*60,
          screenY-sn*(px-screenX)+cs*(py-screenY)-rise
        ]);
      }

      const fall = Math.min(1,Math.max(0,(t-64.14)/.86));
      const drop = fall*fall*(1-step(101.45,104.03));
      const rebound = t>=65&&t<=65.255 ? .084*Math.sin(Math.PI*(t-65)/.255) : 0;
      grip.copy(headBase).add(headOffset);
      grip.x+=sweep;
      grip.y = lerp(grip.y,floor+.033,drop);
      shaftTurn.identity().slerp(dropTurn,drop-rebound);
      wandTip.copy(raisedShaft).applyQuaternion(shaftTurn).applyAxisAngle(axis,sweep*1.64).add(grip);
      setSegment(shaft,grip,wandTip);
      shaftCap.position.copy(wandTip);
      sleeve.quaternion.copy(shaft.quaternion);
      sleeve.position.copy(grip).addScaledVector(handle,.019);
      shaft.visible = shaftCap.visible = sleeve.visible = cross>.68;
      shaft.material.emissiveIntensity = (.56+.47*c.silverPower)*(1-.39*step(5,9));

      streak.position.copy(headBase).add(new T.Vector3(-handleOffset.x*.76,-.010,.012));
      streak.visible=cross>.5;
      streak.rotation.z = -.095*flip;
      streak.scale.x = Math.sign(handleOffset.x);
      streak.material.uniforms.time.value = t;
      streak.material.uniforms.silver.value = c.silverPower;
    } else if (c.janitor) {
      janitor.visible = false;
    } else {
      const sip = step(106.77,107.24)*(1-step(109.10,110.3));
      const release = step(64.2,65.0)*(1-step(101.02,104.3));
      const frozen = step(4.89,7.5)*(1-thaw);
      cup.position.copy(c.guestCupTop);
      cup.position.x -= c.side*.18*sip;
      cup.position.y += .13*sip;
      cup.position.z -= .039*sip;
      cup.rotation.z = c.side*.34*sip;
      straw.position.set(-.047*c.side*release,.009+.028*release,0);
      straw.rotation.z = c.side*(.13+1.34*release);
      if (t>=65 && t<=65.255) straw.rotation.z-=c.side*.16*Math.sin(Math.PI*(t-65)/.255);
      ice.material.opacity = frozen*.51;
      iceRing.scale.setScalar(.80+.20*frozen);
    }

    const draw = step(66.19,68.1)*(1-step(76.6,78.7));
    wand.visible = draw>.025;
    if (wand.visible) {
      grip.copy(c.grip);
      wandTip.copy(c.wand);
      if (t>=76.6) wandTip.lerp(grip,step(76.6,78.7));
      setSegment(wand,grip,wandTip);
      wood.emissiveIntensity = .51+.72*c.silverPower;
    }
  }

  function close() {
    janitor.visible = guest.visible = wand.visible = false;
  }

  return {prepare, begin, frame, close};
}
