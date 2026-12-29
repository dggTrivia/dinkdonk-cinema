const assetBase = new URL('../../shared/', import.meta.url);
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { disposeOwned } from '../../shared/event-dispose.js';

const WINDOW = '#bad6ed';
const modelURL = new URL('../tools/dune-training/caladan-room.glb', assetBase);

export async function createTrainingRoom(signal,rigScale=1) {
  const response = await fetch(modelURL.href,{signal});
  if (!response.ok) throw new Error('Training room model unavailable');
  const bytes = await response.arrayBuffer();
  signal?.throwIfAborted();
  const {scene: roomArt,cameras} = await new GLTFLoader().parseAsync(bytes,new URL('.',modelURL).href);
  if (signal?.aborted || cameras.length < 7) {
    disposeOwned(roomArt);
    signal?.throwIfAborted();
    throw new Error('Training room is missing its camera views');
  }
  const room = new T.Scene();
  room.background = new T.Color(0x101014);
  room.add(roomArt);
  const sky = room.getObjectByName('Sky_card');
  if (sky) sky.castShadow = false;
  room.traverse(object => {
    if (!object.isMesh) return;
    object.receiveShadow = true;
    object.castShadow = object !== sky;
    const wood = /oak|wood panel/i.test(object.material.name);
    if (wood && !object.material.userData.trainingGrain) {
      const floor = object.name.startsWith('Long_oak') || /floor/i.test(object.name);
      object.material.userData.trainingGrain = true;
      object.material.customProgramCacheKey = () => floor ? 'training-floor-grain' : 'training-oak-grain';
      object.material.onBeforeCompile = shader => {
        shader.vertexShader = 'varying vec3 trainingPosition;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\ntrainingPosition=position;'
        );
        const axial = floor ? 'trainingPosition.xz' : 'trainingPosition.xy';
        shader.fragmentShader = 'varying vec3 trainingPosition;\n' + shader.fragmentShader.replace(
          '#include <color_fragment>', `#include <color_fragment>
          vec2 grain=${axial};
          float ribbon=sin(grain.x*${floor?'3.0':'43.0'}+grain.y*${floor?'41.0':'3.0'}
            +.48*sin(grain.x*8.2+grain.y*3.3));
          diffuseColor.rgb*=.97+.065*ribbon+.027*sin(ribbon*7.+grain.x*57.+grain.y*21.);`
        );
      };
    }
  });
  room.add(new T.HemisphereLight(0xd5e6fc, 0x322015, 1.12));
  const windowLight = new T.DirectionalLight(WINDOW, 2.6);
  windowLight.position.set(-4.1, 6.2, -7.6);
  windowLight.target.position.set(-1, .5, -1.6);
  windowLight.castShadow = true;
  windowLight.shadow.mapSize.set(2048, 2048);
  Object.assign(windowLight.shadow.camera, { left: -11, right: 11, top: 10, bottom: -10, near: .3, far: 30 });
  windowLight.shadow.normalBias = .035;
  windowLight.shadow.bias = -.00016;
  room.add(windowLight, windowLight.target);
  const warm = new T.PointLight(0xffb769, 12, 10);
  warm.position.set(3.62, 2.35, -4.18);
  room.add(warm);
  const doorwayBounce = new T.PointLight(0xb9d0ed, 14, 7);
  doorwayBounce.position.set(-6.5, 2.5, 5.35);
  room.add(doorwayBounce);
  const floorBounce = new T.PointLight(0xc5b49e, 18, 9, 2);
  floorBounce.position.set(0, 2.1, 3.1);
  room.add(floorBounce);

  const roomCameras = cameras.map(camera => {
    camera.updateMatrixWorld();
    const c = camera.clone();
    camera.matrixWorld.decompose(c.position, c.quaternion, c.scale);
    // Preserve the Blender scope framing; fit it inside the existing 16:9 stage.
    c.aspect = 1280 / 518;
    c.updateProjectionMatrix();
    return c;
  }).sort((a, b) => a.name.localeCompare(b.name));
  const [entry,,,insert]=roomCameras;
  entry.position.set(-5.45,1.68,2.12);
  entry.lookAt(-7.85,.91*rigScale,6.14);
  entry.fov=33;
  entry.updateProjectionMatrix();
  insert.fov=32;
  insert.lookAt(-.03,.85*rigScale,.02);
  roomCameras[2].lookAt(-.20,.94*rigScale,-.28);
  insert.updateProjectionMatrix();
  const flank = roomCameras[2].clone();
  flank.name='Sparring from the equipment wall';
  flank.position.set(4.65,2.0,6.15);
  flank.fov=33;
  flank.lookAt(.1,rigScale,-.48);
  flank.updateProjectionMatrix();
  return {room, roomCameras, flank};
}

export function disposeTrainingRoom(room) {
  disposeOwned(room);
  room.clear();
}

export function trainingRenderer(three = T){
  const renderer = new three.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setSize(1280, 518, false);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  return renderer;
}
