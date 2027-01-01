import {disposeOwned} from '../../shared/event-dispose.js';
import {primeEventTextures} from '../../shared/event-model.js';
import {createCharacters} from './characters.js';
import {createCreatures} from './creature.js';
import {createEffects} from './effects.js';
import {blocking} from './blocking.js';
import {approachWeight,expose} from './camera.js';
import {createSilver} from './silver.js';
import {createSound} from './sound.js';

export function createEvent({T,root,world,win,signal,travel,ref}){
  const stage=new T.Group();
  stage.name='Dementors · One wet streak';
  const parts=[];
  const V=T.Vector3;
  const light={night:new T.Vector4(),keyPoint:new T.Vector4(),fillPoint:new T.Vector4(),toLocal:new T.Matrix4()};
  let savedLight,soundPart;
  let disposed=false,active=false,c,move;
  function release(method){
    const errors=[];
    for(let i=parts.length-1;i>=0;i--)try{parts[i][method]?.()}catch(e){errors.push(e)}
    if(errors.length)throw new AggregateError(errors,'Dementors '+method);
  }
  function close(){
    if(!active)return;
    active=false;
    stage.removeFromParent();
    if(world.scene.userData.eventLight===light){
      if(savedLight===undefined)delete world.scene.userData.eventLight;
      else world.scene.userData.eventLight=savedLight;
    }
    c=move=null;
    release('close');
  }
  return {
    duration:112,
    async prepare(){
      signal.throwIfAborted();
      soundPart=createSound(win,signal);
      for(const make of [createCreatures,createEffects,createCharacters,createSilver,()=>soundPart]){
        const part=make({T,stage,root,world,win,signal});
        parts.push(part);
        await part.prepare?.();
        signal.throwIfAborted();
      }
      await primeEventTextures(world.renderer,signal,stage);
      signal.throwIfAborted();
      await world.compileEvent(stage);
      signal.throwIfAborted();
    },
    begin({cast,sound,music=true,heights}){
      signal.throwIfAborted();
      const [victim,caster]=cast.map(({pos:[x,z,y]},i)=>new V(x,y/Math.sqrt(5400)+heights[i]*.5,z));
      // Give the mop and bucket a clear mark on the apron, beyond the
      // Christmas planters. Only the event's drawing moves. The moderator
      // keeps their actual spot, task and home coordinates throughout.
      const offset=new V();
      if(cast[1].jan){
        offset.copy(caster);
        caster.x=T.MathUtils.clamp(caster.x,2.45,15.05);
        caster.z=Math.max(1.91,caster.z);
        offset.subVectors(caster,offset);
      }
      const fliers=Array.from({length:3},()=>({pos:new V(),dir:new V()}));
      c={cast,sound,music,heights,victim,caster,offset,janitor:!!cast[1].jan,side:Math.sign(victim.x-caster.x)||1,
        eye:new V(),focus:new V(),mouth:fliers[0].pos,soul:new V(),silver:new V(),wand:new V(),fliers};
      move=blocking(T,c);
      move(0);
      active=true;
      stage.visible=false;
      root.add(stage);
      root.updateWorldMatrix(true,false);
      light.toLocal.copy(root.matrixWorld).invert();
      savedLight=world.scene.userData.eventLight;
      world.scene.userData.eventLight=light;
      for(const part of parts)part.begin?.(c);
    },
    frame(t,s){
      const smooth=T.MathUtils.smoothstep;
      const progress=approachWeight(T,t);
      c.approach=progress;
      stage.visible=progress>0;
      move(t);
      if(!stage.visible){
        expose(T,travel,ref,t,c,s);
        soundPart.frame(t);
        light.night.setScalar(0);
        return;
      }
      const mark=smooth(progress,.20,.87);
      if(c.janitor)for(const sprite of s.sprites){
        if(sprite.actorKey!==c.cast[1].key||!sprite.anchor)continue;
        const [x,z,...other]=sprite.anchor;
        sprite.anchor=[x+c.offset.x*mark,z+c.offset.z*mark,...other];
      }
      expose(T,travel,ref,t,c,s);
      for(const part of parts)part.frame?.(t,c,s);
      const step=(a,b)=>smooth(t,a,b);
      const dark=step(4.7,8.7)*(1-.16*step(87.1,93))*(1-step(99.2,105.1));
      s.cool=dark;
      const key=c.silver;
      const byMop=t<11.25||(t>=60&&t<74.9)||t>=100;
      const hunt=step(14,19)*(1-step(57,60));
      const hold=step(35,41)*(1-step(57.9,60));
      light.night.set(dark,.72+.2*Math.sin(t*.86)+hunt*.28+hold*.28,byMop?.54:0,0);
      const accent=byMop?(c.janitor?c.mopContact:c.guestCupTop):t<41?c.mouth:c.soul;
      const casting=step(72,73)*(1-step(88.5,90.3));
      light.keyPoint.set(key.x,key.y,key.z,c.silverPower*(1.41-.72*casting));
      // Before the wand is lit, use its empty lighting slot for an off-axis
      // reflection from the frost. Follow the shoulder on approach.
      if(hunt>0){
        const head=c.jaw||c.mouth;
        light.keyPoint.set(head.x+.07*c.hook,head.y+.79,head.z-.23,
          hunt*(.068+.108*hold+.055*step(44,49)));
      }
      light.fillPoint.set(accent.x,accent.y,accent.z,
        byMop?1.19:t<41?.32:(.52+.52*step(44,55))*(1-step(89,95)));
    },
    status(t){
      return t<9?'The first frost':t<38?'Over the rows':t<60?'The stolen breath':
        t<72?'The caster':t<89?'PepoTurtle':t<100?'A soul returns':'The thaw';
    },
    close,
    dispose(){
      if(disposed)return;
      disposed=true;
      try{close()}finally{
        try{release('dispose')}finally{disposeOwned(stage);stage.clear();parts.length=0}
      }
    }
  };
}
