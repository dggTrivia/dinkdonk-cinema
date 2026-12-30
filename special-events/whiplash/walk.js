import {createLeftDoor} from '../../shared/auditorium-left-door.js';
import {disposeOwned} from '../../shared/event-dispose.js';

export const ROOM_ENTER = 5.8;
export const ROOM_EXIT = 177.15;
export const DURATION = 180.05;
export const TICKET_TAP = .88;

const TICKET_BEATS = [TICKET_TAP, 1.07, 1.26];

const TO_DOOR_SHOT = 3.23;
const TO_SEAT_SHOT = 178.21;
const SEATED_AGAIN = 179.56;
const UNIT = Math.sqrt(5400);

export function createWhiplashWalk({T, root, travel, world, win}) {
  const stage = new T.Group();
  const doorState = {sprites: []};
  // Reuse Dune's geometry, route and hinge. Whiplash cuts across much of
  // the walk, so it supplies its own framing and redraws the live card.
  const door = createLeftDoor({
    T, root: stage, enter: ROOM_ENTER, back: ROOM_EXIT, duration: DURATION,
    travel() {}, exitGap: 0,
  });
  door.mount();
  const ticket = new T.Group();
  const paper = new T.Mesh(
    new T.BoxGeometry(.17, .007, .094),
    new T.MeshStandardMaterial({color: 0xe7bb70, roughness: .87}),
  );
  paper.position.x = .071;
  const stamp = new T.Mesh(
    new T.BoxGeometry(.064, .001, .037),
    new T.MeshStandardMaterial({color: 0x835543, roughness: 1}),
  );
  stamp.position.set(.109, .004, 0);
  ticket.add(paper, stamp);
  stage.add(ticket);
  const jamb = new T.Mesh(
    new T.PlaneGeometry(.018, 1.61),
    new T.MeshBasicMaterial({color: 0xe9924f, transparent: true, depthWrite: false, side: T.DoubleSide}),
  );
  jamb.rotation.y = Math.PI / 2;
  jamb.position.set(.097, 1.16, 2.056);
  stage.add(jamb);
  const wipe = win.document.createElement('div');
  wipe.setAttribute('aria-hidden', 'true');
  wipe.style.cssText = 'position:absolute;top:-35%;height:170%;width:138%;left:0;pointer-events:none;display:none;z-index:99998;background:linear-gradient(90deg,#1d1018ee,#241522 9%,#211222 80%,#1a0f19ee);';
  const reduced = win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const V = T.Vector3;
  const clamp = T.MathUtils.clamp;
  const smooth = T.MathUtils.smoothstep;
  const lerp = T.MathUtils.lerp;
  const position = new V();
  const focus = new V();
  const eye = new V();
  const home = new V();
  const ticketAt = new V();
  const viewAxis = new V();
  const subject = new V();
  const cardDelta = new V();
  const doorWide = new V(3.45, 1.55, 2.72);
  const doorTight = new V(2.19, 1.30, 2.26);
  const threshold = new V(.11, .73, 1.65);
  let student, neighbor, path, length, seatStride, doorStride, cast, paths;
  let disposed = false;

  async function prepare(signal) {
    signal?.throwIfAborted();
    await world.compileEvent(stage);
    signal?.throwIfAborted();
  }

  function begin(options) {
    [student] = options.cast;
    neighbor = options.neighborKey;
    const [x,z,y] = student.pos;
    home.set(x,y / UNIT,z);
    path = door.route(student, options.paths[0]);
    length = path.getLength();
    seatStride = Math.min(2.5, (length - .65) * .51);
    doorStride = Math.min(2.45, length - seatStride - .12);
    cast = [student];
    paths = [path];
    const toward = x < 8.85 ? 1 : -1;
    // Armrest cap measured on the auditorium's chair mesh. The ticket
    // pivots on its near edge at that surface on every one of the three beats.
    ticketAt.set(x + toward * .24, student.seat.z / UNIT + .565, student.seat.v - .07);
    ticket.position.copy(ticketAt);
    ticket.visible = true;
    jamb.visible = false;
    door.hide();
    root.add(stage);
    win.document.querySelector('#stage').append(wipe);
  }

  function sample(distance, amount) {
    path.getPoint(clamp(distance / length, 0, 1), position);
    if (!reduced) {
      const rise = Math.abs(Math.sin(distance * Math.PI / .49)) * .038 * amount;
      position.y += rise;
    }
  }

  function portraitMark(state, walking) {
    const height = student.emH / (UNIT * state.layout.camera.k);
    subject.copy(position);
    subject.y += clamp(height * lerp(.69, .55, walking), .20, .53);
  }

  function seatCamera(state, blend, walking) {
    const spacing = student.emW / Math.max(student.emH, 1);
    const toward = home.x < 8.85 ? 1 : -1;
    portraitMark(state, walking);
    focus.copy(subject);
    focus.y -= .055;
    focus.x += toward * .065;
    // Look down on the actual legroom so the lower rows stay beneath the face.
    eye.set(position.x + toward * 1.06, position.y + 2.28, Math.max(.57, position.z - 1.47));
    travel(state, focus, eye, clamp(36 + (spacing - 1.1) * 6 + walking * 10, 35, 54), blend, blend);
  }

  function doorCamera(state, closeness) {
    portraitMark(state, 1);
    focus.copy(subject).lerp(threshold, .13 + closeness * .24);
    eye.copy(doorWide).lerp(doorTight, closeness);
    // Keep some space above the student for the illuminated jamb and handle.
    travel(state, focus, eye, lerp(49, 44, closeness), 1, 1);
  }

  function foregroundOpacity(card) {
    const [x,z,y] = card.anchor;
    cardDelta.set(x, y / UNIT + .36, z).sub(subject);
    const along = cardDelta.dot(viewAxis);
    const perpendicular = Math.sqrt(Math.max(0, cardDelta.lengthSq() - along * along));
    const coversStudent = smooth(along, .08, .54) * (1 - smooth(perpendicular, .27, 1.04));
    return 1 - .78 * coversStudent;
  }

  function seatWipe(t) {
    const center = t < ROOM_EXIT ? TO_DOOR_SHOT : TO_SEAT_SHOT;
    const u = (t - center) / .115;
    wipe.style.display = Math.abs(u) < 1 ? 'block' : 'none';
    if (Math.abs(u) >= 1) return;
    wipe.style.opacity = String(reduced ? 1 - Math.abs(u) : .98);
    wipe.style.transform = reduced ? 'translateX(-14%)' :
      'translateX(' + (t < ROOM_EXIT ? u * 110 - 14 : -u * 110 - 14) + '%) skewX(-11deg)';
  }

  function frame(t, state) {
    if (!student) return;
    const returning = t >= ROOM_EXIT;
    if (t >= ROOM_ENTER && !returning) {
      door.hide();
      ticket.visible = jamb.visible = false;
      wipe.style.display = 'none';
      state.sprites = state.sprites.filter(card => card.actorKey !== student.key);
      return;
    }

    seatWipe(t);
    const byDoor = returning ? t < TO_SEAT_SHOT : t >= TO_DOOR_SHOT;
    const opening = returning ? 1 - smooth(t, ROOM_EXIT + .66, TO_SEAT_SHOT) :
      smooth(t, 1.78, 3.32);
    jamb.visible = opening > .005;
    jamb.material.opacity = opening * .86;
    door.frame(t, doorState, cast, paths);

    let walking, blend = 1, fade = 1;
    if (byDoor) {
      const walk = returning ? clamp((t - ROOM_EXIT) / (TO_SEAT_SHOT - ROOM_EXIT), 0, 1) :
        clamp((t - TO_DOOR_SHOT) / (ROOM_ENTER - TO_DOOR_SHOT), 0, 1);
      // Put the crossing of the actual jamb under the room wipe. End just
      // past the wall so wide portraits only intersect it during the fade.
      const jambOffset = .18;
      const offset = returning ? lerp(jambOffset, Math.min(1.52, doorStride), walk) :
        lerp(doorStride, jambOffset, walk);
      sample(length - offset, smooth(offset, .18, .3));
      fade = returning ? smooth(t, ROOM_EXIT, ROOM_EXIT + .25) :
        1 - smooth(t, ROOM_ENTER - .25, ROOM_ENTER);
      walking = 1;
      doorCamera(state, returning ? 1 - smooth(walk, 0, .75) : smooth(walk, .27, .99));
    } else {
      const progress = returning ? 1 - smooth(t, TO_SEAT_SHOT, SEATED_AGAIN) :
        smooth(t, 1.41, TO_DOOR_SHOT);
      const stride = returning ? Math.min(1.35, seatStride) : seatStride;
      sample(progress * stride, smooth(progress, 0, .18));
      walking = smooth(progress, 0, .33);
      // A small hop clears the seat-back from the bodyless portrait as they stand.
      position.y += .15 * walking;
      if (!reduced) position.y += Math.sin(Math.PI * walking) * .105;
      blend = returning ? 1 - smooth(t, SEATED_AGAIN, DURATION - .045) : smooth(t, 0, .54);
      seatCamera(state, blend, walking);
    }

    ticket.visible = !byDoor && walking < .16;
    if (ticket.visible) {
      const gap = Math.min(...TICKET_BEATS.map(beat => Math.abs(t - beat)));
      const readyToTap = smooth(t, .57, .78) * (1 - smooth(t, 1.26, 1.39));
      const lift = returning ? 1 - smooth(t, 179.39, 179.63) :
        readyToTap * smooth(gap, 0, .09);
      ticket.position.y = ticketAt.y + .115 * lift;
      ticket.rotation.set(.08 + .27 * lift, (home.x < 8.85 ? 0 : Math.PI) - .12, .86 * lift);
    }

    viewAxis.copy(eye).sub(subject).normalize();
    const flinch = !neighbor || returning ? 0 :
      (.38 * smooth(t, .92, 1.05) + .62 * smooth(t, 1.10, 1.27)) * (1 - smooth(t, 1.48, 2.08));
    const others = [];
    const face = [];
    for (const source of state.sprites) {
      // The diagonal seat mask is authored only for the home camera.
      // From the event camera the actual 3D seats supply the occlusion.
      const card = source.face && source.clip && blend > .37 ? {...source, clip: null} : source;
      if (card.actorKey === student.key && card.anchor) {
        if (!walking) {
          const held = !card.face && !card.local && (card.kind === 2 || (!card.kind && card.uv));
          others.push(held ? {...card, alpha: (card.alpha ?? 1) * (1 - .62 * blend)} : card);
        } else if (card.face && fade > .004) {
          const [,,, x, y] = card.anchor;
          const scale = 1 - .12 * walking;
          face.push({...card,
            anchor: [position.x, position.z, position.y * UNIT, x, y],
            quad: card.quad.map(([px,py]) => [x + (px - x) * scale, y + (py - y) * scale]),
            bright: Math.max(.93, card.bright ?? 1), alpha: (card.alpha ?? 1) * fade,
            clip: null,
          });
        }
      } else if (card.anchor && card.actorKey) {
        if (flinch && card.actorKey === neighbor && card.face) {
          const [x,z,,, y] = card.anchor;
          const direction = Math.sign((x - home.x) * viewAxis.z - (z - home.z) * viewAxis.x);
          // The real neighbor recoils on the taps, preserving their native animation.
          const quad = card.quad.map(([px,py]) => [
            px + (y - py) * direction * .26 * flinch, py - 5 * flinch
          ]);
          others.push({...card, quad});
        } else {
          const opacity = lerp(1, foregroundOpacity(card), blend);
          others.push(opacity < .995 ? {...card, alpha: (card.alpha ?? 1) * opacity} : card);
        }
      } else others.push(card);
    }
    state.sprites = others.concat(face);
  }

  function close() {
    stage.removeFromParent();
    wipe.remove();
    student = neighbor = path = cast = paths = null;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    close();
    door.unmount();
    door.dispose();
    disposeOwned(stage);
  }

  return {prepare, begin, frame, close, dispose};
}
