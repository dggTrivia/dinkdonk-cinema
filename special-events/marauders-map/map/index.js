import {atelier} from './atelier.js';
import {camera, friends, firstSteps, professors} from './choreography.js';
import {ground, buried, walls} from './plan.js';
import {walker, wallName} from './wall.js';

export {mapPortraits} from './choreography.js';

// No independent clock. The same image becomes a 3D texture on the hinged
// sheet during the bookends, and fills the viewport throughout the reading.
export function createMap(){
  const materials=atelier();
  let assets=null,lastContext=null,blank=false;
  return {
    async prepare(signal){
      assets=await materials.prepare(signal);
      signal.throwIfAborted();
    },
    // Only the first four shoes move on the 3D leaf. Crop in 1920×1080
    // sheet coordinates, keeping the same rotation as the flat close-up.
    drawTrail(ctx,t,cast){
      const cam=camera(t,cast),k=1920/cam.width;
      ctx.clearRect(0,0,640,256);
      ctx.save();
      try{
        ctx.translate(960-192,540-544);
        ctx.rotate(cam.angle);ctx.scale(k,k);ctx.translate(-cam.x,-cam.y);
        firstSteps(ctx,assets,Math.min(t,13.72),cast);
      }finally{ctx.restore()}
    },
    draw(ctx,t,cast){
      if(!assets||!cast?.seat)return;
      const empty=t<12.2||t>=56;
      if(empty&&blank&&lastContext===ctx)return;
      materials.install(ctx.canvas.ownerDocument);
      lastContext=ctx;blank=empty;
      const W=ctx.canvas.width,H=ctx.canvas.height;
      const cam=camera(t,cast),k=W/cam.width;
      const bing=cast.variant==='Bing';
      ctx.save();
      try{
        ctx.resetTransform();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
        ctx.translate(W*.5,H*.5);ctx.rotate(cam.angle);ctx.scale(k,k);ctx.translate(-cam.x,-cam.y);
        ground(ctx,assets,cam,cast.seat);
        if(t>12.1&&t<56){
          buried(ctx,assets,t);
          walker(ctx,assets,t,bing);
          walls(ctx,assets,t,cam,cast.rows||[]);
          firstSteps(ctx,assets,t,cast);
          friends(ctx,t,cast);
          professors(ctx,assets,t,cast);
          wallName(ctx,assets,t,bing);
        }
        ctx.resetTransform();
        // A subdued lamp falloff. Apply it to drawing and page together.
        const light=ctx.createRadialGradient(W*.53,H*.42,W*.08,W*.53,H*.42,W*.651);
        light.addColorStop(0,'#fffbd906');light.addColorStop(.46,'#3a290719');
        light.addColorStop(.79,'#30160055');light.addColorStop(1,'#2a13008b');
        ctx.fillStyle=light;ctx.fillRect(0,0,W,H);
      }finally{ctx.restore()}
    },
    dispose(){assets=null;lastContext=null;materials.dispose()}
  };
}

