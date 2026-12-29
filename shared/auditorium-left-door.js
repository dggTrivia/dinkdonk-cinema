import {disposeOwned} from './event-dispose.js';

// The screen-side exit can lead to a different set for each auditorium event.
const UNIT = Math.sqrt(5400);
const DOOR = { x: .064, y: .327, z: 1.65, height: 1.72, width: .84 };

export function createLeftDoor({T, root, travel, enter, back, duration, exitGap=1.30}) {
  const ENTER=enter, RETURN=back, TOTAL=duration;
  const V=T.Vector3;
  const sm=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
  const cameraTarget=new V();
  const cameraEye=new V();

  const hallPortal = new T.Group();
  hallPortal.position.set(DOOR.x, DOOR.y, DOOR.z);
  const aperture = new T.Mesh(
    new T.PlaneGeometry(DOOR.width, DOOR.height),
    new T.MeshBasicMaterial({ color: 0x09080a })
  );
  aperture.position.y = DOOR.height / 2;
  aperture.rotation.y = Math.PI / 2;
  hallPortal.add(aperture);
  const hinge = new T.Group();
  hinge.position.set(.014, 0, -DOOR.width / 2);
  hallPortal.add(hinge);
  const doorMaterial = new T.MeshStandardMaterial({ color: 0x36241d, roughness: .84 });
  const leaf = new T.Mesh(new T.BoxGeometry(.052, DOOR.height, DOOR.width), doorMaterial);
  leaf.position.set(0, DOOR.height / 2, DOOR.width / 2);
  hinge.add(leaf);
  const panel = new T.Mesh(
    new T.BoxGeometry(.018, 1.33, .64),
    new T.MeshStandardMaterial({ color: 0x503526, roughness: .75 })
  );
  panel.position.copy(leaf.position).x += .033;
  hinge.add(panel);
  const knob = new T.Mesh(new T.SphereGeometry(.041, 16, 8),
    new T.MeshStandardMaterial({ color: 0xa98853, roughness: .32, metalness: .58 }));
  knob.position.set(.081, .86, DOOR.width - .11);
  hinge.add(knob);

  function route(actor, source) {
    const asRoom = ([x, z, y]) => new V(x, y / UNIT, z);
    const points = [asRoom(actor.pos)];
    // The existing exit route returns through the open cross-aisle. Peel off there
    // for the screen-side door instead of following it to the rear entrance.
    const cross = source.findIndex(([x,z]) => Math.abs(x-3.475)<.02 && Math.abs(z-4.15)<.02);
    if (actor.jan) {
      // The front floor already leads directly to the exit. Else retrace
      // the janitor's own route to the junction, without inventing a seat.
      if(actor.pos[1]>=2.3)points.push(...source.map(asRoom),new V(1.66,DOOR.y,3.64));
    } else if (cross < 0) throw new Error('Could not find the auditorium cross-aisle');
    else if (actor.pos[1] < 4.12) {
      points.push(asRoom(source[0]), new V(source[1][0], DOOR.y, 2.43));
    } else {
      points.push(...source.slice(0, cross+1).map(asRoom), new V(1.66, DOOR.y, 3.64));
    }
    points.push(new V(.91, DOOR.y, DOOR.z), new V(-.19, DOOR.y, DOOR.z));
    const curve = new T.CurvePath();
    for (let i=1; i<points.length; i++) {
      if (points[i-1].distanceToSquared(points[i])>.0001)
        curve.add(new T.LineCurve3(points[i-1], points[i]));
    }
    return curve;
  }

  function frame(t, state, cast, paths) {
    const returned = t >= RETURN;
    // Stretch the camera follow and door closure along with the walk back.
    const returnTime = seconds => RETURN + seconds * (TOTAL - RETURN) / 8;
    const w = returned ? 1-sm(t, TOTAL-2, TOTAL-.06) : sm(t, 1.05, 3.55);
    // Ease out of the seat but keep walking at the threshold. A symmetric
    // smoothstep left the actors practically stationary inside the door.
    const stride = (time, a, b) => {
      const u = T.MathUtils.clamp((time-a)/(b-a),0,1);
      return u*u*(2-u);
    };
    const p = cast.map((actor,i) => {
      // Offset the full trip, including the slower approach to the seat.
      const clock=t-i*exitGap;
      const step = returned ? stride(-clock, -TOTAL+1.08+exitGap, -RETURN-.25)
        : stride(clock, .8, ENTER-.22-exitGap);
      const pos = paths[i].getPointAt(step);
      if (step > 0 && step < 1) pos.y += Math.abs(Math.sin(step*paths[i].getLength()*8))*.063;
      return { pos, step };
    });
    const keys = cast.map(actor => actor.key);
    const focus = p[0].pos.clone().lerp(p[1]?.pos ?? p[0].pos, .5);
    const ease = returned ? 1-sm(t, returnTime(1), returnTime(4.6)) : sm(t, 3.15, ENTER-2.3);
    cameraTarget.copy(focus).add(new V(0,.71,0)).lerp(new V(.48,1.08,1.7),ease);
    cameraEye.copy(focus).add(new V(3.8,3.12,2.45)).lerp(new V(3.95,2.77,1.24),ease);
    cameraEye.x = Math.min(16.99, cameraEye.x);
    cameraEye.z = Math.min(13.4, cameraEye.z);
    travel(state,cameraTarget,cameraEye,49+8*(1-ease),w,w);

    const opening = returned ? 1-sm(t, returnTime(1.95), returnTime(2.88)) : sm(t,ENTER-4.15,ENTER-2.47);
    hallPortal.visible = opening > .005;
    hinge.rotation.y = 1.64*opening;
    state.sprites = state.sprites.flatMap(card => {
      const i = keys.indexOf(card.actorKey);
      if (i < 0 || !card.anchor || p[i].step === 0) return [card];
      if (!card.face) return [];
      const {pos,step} = p[i];
      const [,,,x,y] = card.anchor;
      return [{...card, anchor:[pos.x,pos.z,pos.y*UNIT,x,y], clip:null, digActor:true,
        alpha:(card.alpha ?? 1)*(1-sm(step,.986,1)), bright: Math.max(.95,card.bright ?? 1)}];
    });
  }

  return {
    route,
    frame,
    mount() { root.add(hallPortal); },
    hide() { hallPortal.visible=false; },
    unmount() { hallPortal.removeFromParent(); },
    dispose() { disposeOwned(hallPortal); }
  };
}
