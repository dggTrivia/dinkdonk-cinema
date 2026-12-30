import {createWallFinish, DADO_HEIGHTS} from './auditorium-wall-finish.js';
import {addWallTrim} from './auditorium-wall-trim.js';
import {disposeOwned} from './event-dispose.js';

// Same room dimensions as the baked auditorium. The two shows own separate
// instances so an overhead opening or a color cue stays local to its show.
export async function createNeutralShell(T, signal) {
  const shell = new T.Group();
  shell.name = 'Auditorium lining';
  shell.visible = false;

  async function wall(name, width, x, z, yaw, options) {
    const material = await createWallFinish(T, width, 7.1, options, signal);
    const mesh = new T.Mesh(new T.PlaneGeometry(width, 7.1), material);
    mesh.name = name;
    mesh.position.set(x, 3.35, z);
    mesh.rotation.y = yaw;
    shell.add(mesh);
  }

  try {
    await wall('Rear', 17.96, 8.75, 15.24, Math.PI, {dadoHeight:DADO_HEIGHTS.at(-1)});
    await wall('Right', 15.65, 17.63, 7.55, -Math.PI/2, {});
    await wall('Left backing', 15.65, -.13, 7.55, Math.PI/2, {reverse:true});
    await wall('Screen backing', 17.96, 8.75, -.16, 0, {dadoHeight:DADO_HEIGHTS[0]});
    addWallTrim(T, shell);
    return shell;
  } catch (error) {
    disposeOwned(shell);
    throw error;
  }
}
