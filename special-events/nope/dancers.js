import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {disposeOwned} from '../../shared/event-dispose.js';
import {loadEventGltf} from '../../shared/event-model.js';

const MODEL = new URL('./models/dancer.glb', import.meta.url).href;
const HEIGHT_UNIT = Math.sqrt(5400);
const COLLAR = .194;

// [x, z, floor rise, size, yaw, fabric, phase, speed]. Stair z positions
// are centered in 0.7 m treads of the current auditorium geometry.
const MARKS = [
  [4.65, 1.43, 24, .86, 2.76, '#ff7937', 1.4, .85],
  [7.05, 1.38, 24, 1.05, 3.07, '#ffd846', 4.3, .95],
  [9.30, 1.38, 24, 1.12, 3.25, '#f44c36', .2, .88],
  [11.65, 1.38, 24, 1.04, 3.36, '#38bea8', 2.8, 1.02],
  [14.05, 1.52, 24, .91, 3.55, '#9e86ee', 5.8, .85],
  [3.475, 6.25, 72, .87, 2.53, '#3caee3', 2.1, .91],
  [3.475, 9.05, 104, .94, 2.40, '#a8db50', 6.5, 1.04],
  [3.475, 11.85, 136, .82, 2.45, '#ff8d34', 3.6, .82],
  [15.15, 7.65, 88, .89, 3.64, '#f67aab', 1.7, .98],
  [15.15, 10.45, 120, .94, 3.87, '#39c5a4', 5.1, .88],
  [15.15, 12.55, 144, .84, 3.75, '#f8c342', 4.6, .94],
];

function dancerMaterial(T, color) {
  const material = new T.MeshBasicMaterial({
    color, vertexColors: true, side: T.DoubleSide,
  });
  // The auditorium is baked. Shade the moving nylon in world space so
  // folds pick up the room-colored fill during both static and moving shots.
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 dancerNormal;\n' + shader.vertexShader.replace(
      '#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )', '#if 1',
    ).replace('#include <defaultnormal_vertex>', `
      #include <defaultnormal_vertex>
      dancerNormal = transformNormalByInverseViewMatrix(transformedNormal, viewMatrix);
    `);
    shader.fragmentShader = 'varying vec3 dancerNormal;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', `
      #include <color_fragment>
      vec3 n = normalize(dancerNormal) * (gl_FrontFacing ? 1. : -1.);
      vec3 key = normalize(vec3(-.32, .80, -.51));
      float daylight = max(0., dot(n, key));
      float bounce = max(0., dot(n, normalize(vec3(.38, -.62, -.63))));
      float edge = max(0., dot(n, normalize(vec3(.15, .52, .85))));
      diffuseColor.rgb *= vec3(.43, .43, .47)
        + vec3(.58, .54, .47) * daylight + vec3(.14, .078, .061) * bounce
        + vec3(.055, .08, .15) * edge;
    `,
    );
  };
  return material;
}

function makeShadows(T) {
  const geometry = new T.CircleGeometry(.193, 24);
  geometry.rotateX(-Math.PI / 2);
  const colors = new Float32Array(geometry.attributes.position.count * 4);
  colors.set([.042, .025, .022, .75]);
  for (let i = 1; i < geometry.attributes.position.count; i++) {
    colors.set([.042, .025, .022, 0], i * 4);
  }
  geometry.setAttribute('color', new T.BufferAttribute(colors, 4));
  const material = new T.MeshBasicMaterial({
    vertexColors: true, depthWrite: false, transparent: true, polygonOffset: true,
    polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  return {geometry, material};
}

export async function createDancers(T, signal) {
  const gltf = await loadEventGltf(MODEL, signal, 'air dancer');
  if (signal?.aborted) {
    disposeOwned(gltf.scene);
    signal.throwIfAborted();
  }
  const [wave, aisleWave, folded] = ['Wave', 'AisleWave', 'Deflated']
    .map(name => T.AnimationClip.findByName(gltf.animations, name));
  const source = gltf.scene;
  if (!wave || !aisleWave || !folded || !source.getObjectByName('InflatableMotion')) {
    disposeOwned(source);
    throw new Error('Air dancer model is missing its motion rig');
  }
  const object = new T.Group();
  object.name = 'Air dancers';
  const hardware = dancerMaterial(T, 0xffffff);
  const shadow = makeShadows(T);
  const originalMaterials = new Set();
  const models = MARKS.map((mark, index) => index === 0 ? source : clone(source));
  const dancers = models.map((model, index) => {
    const [x, z, floor, size, yaw, tint, phase, speed] = MARKS[index];
    const vinyl = dancerMaterial(T, tint);
    model.traverse(part => {
      if (!part.isMesh) return;
      originalMaterials.add(part.material);
      part.material = part.material.name === 'Nylon panels' ? vinyl : hardware;
      // Dynamic skinned bounds can be wider than their undeformed boxes.
      if (part.isSkinnedMesh) part.frustumCulled = false;
    });
    const contact = new T.Mesh(shadow.geometry, shadow.material);
    contact.position.y = .003;
    model.add(contact);
    model.position.set(x, floor / HEIGHT_UNIT, z);
    model.scale.setScalar(size);
    model.rotation.y = yaw;
    object.add(model);
    const mixer = new T.AnimationMixer(model);
    const clip = floor === 24 ? wave : aisleWave;
    const moving = mixer.clipAction(clip).play();
    const resting = mixer.clipAction(folded).play();
    const cloth = model.getObjectByName('InflatableMotion');
    const arms=[];
    model.traverse(child=>{if(child.isBone&&child.name.startsWith('Arm_'))arms.push({child,pose:child.quaternion.clone()})});
    return {mixer,moving,resting,cloth,phase,speed,duration:clip.duration,x,z,index,arms,base:cloth.quaternion.clone(),vinyl,tint:new T.Color(tint)};
  });
  disposeOwned(...originalMaterials);

  function update(time, mouth) {
    const sm=(a,b)=>T.MathUtils.smoothstep(time,a,b);
    const suction=sm(42.8,48.3)*(1-sm(51.4,53.8));
    for(const {mixer,moving,resting,cloth,phase,speed,duration,x,z,index,base,arms,vinyl,tint} of dancers){
      const delay=.134*(x-3.47)+.095*(z-1.38);
      const last=index===3;
      const loss=23.24+delay+(last?1.17:0);
      const residual=last?.33*sm(25.56,25.94)*(1-sm(26,26.43)):0;
      const recover=87.76+.73*delay+(last?2.76:0);
      const p=T.MathUtils.clamp(1-sm(loss,loss+(last?.81:1.31))+residual+sm(recover,recover+2.25),0,1);
      const live=T.MathUtils.smoothstep(p,.09,.88);
      const flutter=sm(loss,loss+1)*(1-sm(loss+1.1,loss+2.4));
      moving.time=T.MathUtils.euclideanModulo(time*speed+phase,duration);
      moving.setEffectiveWeight(live);
      resting.setEffectiveWeight(1-live);
      for(const {child,pose} of arms)child.quaternion.copy(pose);
      mixer.update(0);
      for(const {child,pose} of arms)pose.copy(child.quaternion);
      const height=.085+.915*p**1.28+.06*flutter+suction*(.22+.045*Math.sin(time*6+phase));
      const breadth=.46+.54*Math.sqrt(p)+.26*suction;
      cloth.scale.set(breadth,height,breadth);
      cloth.position.y=COLLAR*(1-height);
      cloth.quaternion.copy(base);
      if(suction&&mouth){
        cloth.rotateZ(-.048*suction*(mouth.x-x)*Math.cos(MARKS[index][4]));
        cloth.rotateX(.048*suction*(mouth.z-z)*Math.cos(MARKS[index][4]));
      }
      const wobble=flutter*.53+suction*.24;
      if(wobble)for(let i=0;i<arms.length;i++){
        const arm=arms[i].child;
        arm.rotateZ(wobble*Math.sin(time*10.4+phase+i*.51));
      }
      vinyl.color.copy(tint).multiplyScalar(.54+.46*p);
    }
  }
  update(0);
  return {object,update};
}
