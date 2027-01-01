import * as T from 'three';
import {dusk,ember,holes,hallQuake} from './three-cataclysm.js';
import {torchScreen,torchPicture,aimTorches} from './three-torches.js';

// Resolve the HDR scene and its depth before drawing display-referred cards.
export function roomPass(renderer,agx=null,lights=null){
  if(agx){
    agx.flipY=false;
    agx.generateMipmaps=false;
    agx.minFilter=agx.magFilter=T.LinearFilter;
  }
  // Gather only the model's light. The screen-space pass has no reference inputs.
  const hdr=new T.WebGLRenderTarget(1920,1080,{type:T.HalfFloatType,samples:4,
   depthTexture:new T.DepthTexture(1920,1080),resolveStencilBuffer:false,
   generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  const post=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
  // The six separable passes double their tap spacing and retain the compact filament core.
  const buffer=()=>new T.WebGLRenderTarget(1920,1080,{type:T.HalfFloatType,depthBuffer:false});
  // The wide halo (radii 4-32) runs at half resolution: the filament core (radii 1-2) stays on the full pixel grid, the
  // soft halo loses nothing visible and the glow costs ~1.3 ms less per lobby frame (Claude, 17 Dec 2026; ?halfglow=0).
  const query=new URLSearchParams(location.search);
  const halfGlow=query.get('halfglow')!=='0', lobbyMips=query.get('lobbymips')==='1';
  const ping=buffer(),pongF=buffer(),pingH=buffer(),pong=buffer(),core=buffer(),glare=new T.Scene();
  // The street marquee while it fades for a zoom (queue 97, owner 20 Dec 2026: "the layering and also the transparency"
  // broke). Drawn as one transparent sheet it blended its own inner layers and the walkers, drawn after the room, sat on
  // top of it. Now it renders solid into its own target, is mixed over the room at its fade level here, and its depth
  // goes to the crowd, which dims walkers behind it by the same amount (draw.ghost).
  const ghostRT=new T.WebGLRenderTarget(1920,1080,{type:T.HalfFloatType,samples:0,depthTexture:new T.DepthTexture(1920,1080)});
  const comb=buffer();
  // Its own 4x surfaces took 170 MB of graphics memory from the first zoom on, for good. By the time the marquee is drawn
  // the room has been resolved and its 4x surfaces are free until the next frame, so they are lent to it: the same
  // picture (perf, 28 Dec 2026; ?lend=0 = its own). During the cataclysm the room's depth has another format: its own then.
  let lending=query.get('lend')!=='0',lent=null;
  // (the graphics card keeps a deleted surface as long as a framebuffer holds it: let go together with the room)
  hdr.addEventListener('dispose',()=>{if(lent){lent=null;ghostRT.dispose();}});
  function lend(){
    const own=!lending||hdr.stencilBuffer,gl=renderer.getContext(),of=renderer.properties;
    if(own){
      if(lent||ghostRT.samples!==4){ghostRT.dispose();ghostRT.samples=4;lent=null;}
      return;
    }
    const room=of.get(hdr);
    if(!room.__webglColorRenderbuffer?.[0]||!room.__webglDepthRenderbuffer){lending=false;lend();return;}   // (some mobile browsers smooth without them)
    if(lent&&lent.color===room.__webglColorRenderbuffer[0]&&lent.depth===room.__webglDepthRenderbuffer&&
      lent.frame&&of.get(ghostRT).__webglMultisampledFramebuffer===lent.frame)return;
    ghostRT.dispose();ghostRT.samples=0;
    renderer.initRenderTarget(ghostRT);
    const frame=gl.createFramebuffer(),color=room.__webglColorRenderbuffer[0],depth=room.__webglDepthRenderbuffer;
    renderer.state.bindFramebuffer(gl.FRAMEBUFFER,frame);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,color);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    const fits=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    renderer.state.bindFramebuffer(gl.FRAMEBUFFER,null);
    if(!fits){gl.deleteFramebuffer(frame);lending=false;lend();return;}
    // (three.js deletes the framebuffer with the target. The surfaces stay the room's: it never hears of them.)
    of.get(ghostRT).__webglMultisampledFramebuffer=frame;
    ghostRT.samples=4;
    lent={frame,color,depth};
  }
  const ghostMix=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,
   uniforms:{scene:{value:hdr.texture},sceneDepth:{value:hdr.depthTexture},ghost:{value:ghostRT.texture},ghostDepth:{value:ghostRT.depthTexture},amount:{value:0}},
   vertexShader:`varying vec2 coord;
    void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`varying vec2 coord;
    uniform sampler2D scene,sceneDepth,ghost,ghostDepth;
    uniform float amount;
    void main(){
     vec4 s=textureLod(scene,coord,0.),g=textureLod(ghost,coord,0.);
     // only where the marquee is in front of the room (things in front of it keep covering it)
     float front=step(textureLod(ghostDepth,coord,0.).x,textureLod(sceneDepth,coord,0.).x+1e-6)*amount;
     float k=clamp(g.a,0.,1.)*front;
     gl_FragColor=vec4(s.rgb*(1.-k)+g.rgb*front,s.a*(1.-k)+g.a*front);
    }`});
  const ghostScene=new T.Scene();
  ghostScene.add(new T.Mesh(new T.PlaneGeometry(2,2),ghostMix));
  let source=hdr.texture;
  const blurMaterial=new T.ShaderMaterial({
   depthTest:false,depthWrite:false,toneMapped:false,
   uniforms:{image:{value:null},stepUV:{value:new T.Vector2()},threshold:{value:false}},
   vertexShader:`varying vec2 coord;
    void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`varying vec2 coord;
    uniform sampler2D image;
    uniform vec2 stepUV;
    uniform bool threshold;
    vec3 tap(float k){
     vec4 sampleHDR=textureLod(image,coord+k*stepUV,0.);
     vec3 c=sampleHDR.rgb;
     if(!threshold)return c;
     float s=c.r+c.g+c.b;if(!(s>-1.&&s<6.e4))return vec3(0.);   // (no number, or endless: isnan() and isinf() doubled the cost of every pass)
     // Both compositor lobes start from the linear image, before exposure.
     float peak=max(c.r,max(c.g,c.b));
     float bloom=.48*smoothstep(1.45,3.,peak);
     float fog=.21*smoothstep(3.,5.,peak);
     return min(c,vec3(12.))*(bloom+fog)*clamp(sampleHDR.a-1.,0.,1.);
    }
    void main(){
     vec3 color=.375*tap(0.)+.25*(tap(1.)+tap(-1.))+.0625*(tap(2.)+tap(-2.));
     gl_FragColor=vec4(color,1.);
    }`
  });
  const sheet=new T.Mesh(new T.PlaneGeometry(2,2),blurMaterial);
  glare.add(sheet);
  // Two of these blurs along the same axis, one tap spacing twice the other's, are one blur of 13 taps, and what runs across
  // can be done before what runs down. So six passes instead of twelve: each costs its memory traffic, hardly its taps
  // (perf, 28 Dec 2026; ?glow=12 = as before). In a strip along the edge of the picture the second blur used to look at the
  // blurred edge again, so there the two are still worked out one inside the other.
  const five=[.0625,.25,.375,.25,.0625],weights=Array(7).fill(0);
  five.forEach((a,i)=>five.forEach((b,j)=>{const at=i-2+2*(j-2);if(at>=0)weights[at]+=a*b;}));
  const f=x=>x.toFixed(10);
  const longBlur=(tap,sum)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,
   uniforms:{image:{value:null},stepUV:{value:new T.Vector2()},pixel:{value:0}},vertexShader:blurMaterial.vertexShader,
   fragmentShader:`varying vec2 coord;
    uniform sampler2D image;
    uniform vec2 stepUV;
    uniform float pixel;   // of the picture this is drawn into, along the blur
    ${tap}
    void main(){
     float along=stepUV.x>0.?coord.x:coord.y,reach=6.*(stepUV.x+stepUV.y);
     if(min(along,1.-along)>reach){gl_FragColor=vec4(${sum},1.);return;}
     float five[5]=float[5](${five.map(f)});
     vec3 color=vec3(0.);
     vec2 inside=sign(stepUV)*pixel*.5;
     for(int j=0;j<5;j++){
      vec2 at=clamp(coord+float(2*j-4)*stepUV,inside,1.-inside);
      for(int i=0;i<5;i++)color+=five[i]*five[j]*look(at+float(i-2)*stepUV);
     }
     gl_FragColor=vec4(color,1.);
    }`});
  const all=weights.slice(1).map((w,i)=>`+${f(w)}*(look(coord+${i+1}.*stepUV)+look(coord-${i+1}.*stepUV))`).join('');
  const bright=blurMaterial.fragmentShader;
  const first=longBlur('vec3 look(vec2 at){'+bright.slice(bright.indexOf('vec4 sampleHDR'),bright.indexOf('void main')).replace('coord+k*stepUV','at').replace('if(!threshold)return c;',''),
    `${f(weights[0])}*look(coord)${all}`);
  const plain='vec3 look(vec2 at){return textureLod(image,at,0.).rgb;}';
  const spread=longBlur(plain,`${f(weights[0])}*look(coord)${all}`);
  // spacing 1: the texels lie side by side, so one filtered look takes two of them
  const beside=longBlur(plain,`${f(weights[0])}*look(coord)`+[1,3,5].map(i=>{const w=weights[i]+weights[i+1],at=f(i+weights[i+1]/w);
    return `+${f(w)}*(look(coord+${at}*stepUV)+look(coord-${at}*stepUV))`;}).join(''));
  let longGlow=query.get('glow')!=='12';
  function pass(material,image,x,y,to){
    sheet.material=material;
    material.uniforms.image.value=image.texture||image;
    material.uniforms.stepUV.value.set(x,y);
    material.uniforms.pixel.value=x?1/to.width:1/to.height;
    renderer.setRenderTarget(to);renderer.render(glare,flat);
  }
  function blur(){
    if(!longGlow||!halfGlow){blurTwelve();return;}
    const {width:w,height:h}=hdr,hw=Math.max(1,w>>1),hh=Math.max(1,h>>1);
    core.setSize(w,h);ping.setSize(w,h);pingH.setSize(hw,hh);pong.setSize(hw,hh);
    pass(first,source,1/w,0,ping);pass(beside,ping,0,1/h,core);       // radii 1 and 2
    pass(spread,core,4/w,0,pingH);pass(spread,pingH,0,4/h,pong);      // 4 and 8
    pass(spread,pong,16/w,0,pingH);pass(spread,pingH,0,16/h,pong);    // 16 and 32
  }
  function blurTwelve(){
    sheet.material=blurMaterial;
    const {width:w,height:h}=hdr;
    const hw=halfGlow?Math.max(1,w>>1):w,hh=halfGlow?Math.max(1,h>>1):h;
    core.setSize(w,h);ping.setSize(w,h);pongF.setSize(w,h);pingH.setSize(hw,hh);pong.setSize(hw,hh);
    const u=blurMaterial.uniforms;
    for(const radius of [1,2,4,8,16,32]){
      // (stepUV is in texture coordinates, so the tap spacing on screen is the same at either size)
      const across=radius<4?ping:pingH;
      u.image.value=radius===1?source:radius===2?pongF.texture:radius===4?core.texture:pong.texture;
      u.threshold.value=radius===1;
      u.stepUV.value.set(radius/w,0);
      renderer.setRenderTarget(across);renderer.render(glare,flat);
      u.image.value=across.texture;u.threshold.value=false;
      u.stepUV.value.set(0,radius/h);
      renderer.setRenderTarget(radius===1?pongF:radius===2?core:pong);renderer.render(glare,flat);
    }
  }

  const grade=new T.ShaderMaterial({
   depthFunc:T.AlwaysDepth,depthWrite:true,
   uniforms:{house:{value:false},agx:{value:agx},lobby:{value:false},core:{value:core.texture},halo:{value:pong.texture},src:{value:hdr.texture},bg:{value:new T.Color()},strength:{value:.26},
    depthMap:{value:hdr.depthTexture},inv:{value:new T.Matrix4()},occlusion:{value:1},haze:{value:1},toHall:{value:0},dusk,ember,...torchPicture,
    wallMotion:{value:0},viewToHall:{value:new T.Matrix4()},night:{value:new T.Vector4()},
    eventViewToHall:{value:new T.Matrix4()},keyPoint:{value:new T.Vector4()},fillPoint:{value:new T.Vector4()}},
   vertexShader:`varying vec2 coord;
   void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`varying vec2 coord;${torchScreen}
   uniform sampler2D src,halo,core,agx;
   uniform bool lobby,house;
   uniform vec3 bg;
   uniform float strength;
   uniform float occlusion,haze,wallMotion,toHall,dusk,ember;
   uniform mat4 viewToHall,eventViewToHall;
   uniform vec4 night,keyPoint,fillPoint;
   float falloffAt(vec3 p,vec4 light,float radius){
    vec3 delta=p-light.xyz;
    return light.w*exp2(-dot(delta,delta)/radius);
   }
   uniform sampler2D depthMap;
   uniform mat4 inv;
   vec3 pointAt(vec2 xy){
    vec4 p=inv*vec4(vec3(xy,textureLod(depthMap,xy,0.).x)*2.-1.,1.);
    return p.xyz/p.w;
   }
   // The side wall is 210 narrow beveled panels.
   // Resolve the grooves in panel space, where even a subpixel bevel
   // has continuous coverage. Never sample through the garland or lamps.
   bool panel(vec3 p){
    // The stepped backing is at x=0. The fire door is flush with
    // the front bevels, so exclude its opening and top rail by height.
    float bottom=abs(p.z-1.65)<.48?2.10:1.85;
    return p.x>.011 && p.x<.043 && p.y>bottom && p.y<6.709 && p.z>0. && p.z<14.9;
   }
   bool clearPanel(vec2 uv){
    // Cover the bilinear footprint and a one-pixel guard. A bulb can
    // share an MSAA edge pixel without owning its resolved depth.
    vec2 size=vec2(textureSize(src,0));
    vec2 center=floor(uv*size-.5)+1.;
    for(int i=0;i<4;i++){
     vec2 offset=3.*(vec2(i%2,i/2)-.5);
     vec3 q=pointAt((center+offset)/size);
     if(!panel((viewToHall*vec4(q,1.)).xyz))return false;
    }
    vec2 pixel=(floor(uv*size)+.5)/size;
    return panel((viewToHall*vec4(pointAt(pixel),1.)).xyz);
   }
   float resolvePanels(vec3 p,inout vec3 color){
    if(wallMotion<=0.)return 0.;
    vec3 local=(viewToHall*vec4(p,1.)).xyz;
    // Intersect the ray with the cloth fronts. Unlike the depth of a
    // resolved MSAA sample, this coordinate is smooth across each seam.
    vec3 ray=mat3(viewToHall)*(inv[2][3]==0.?vec3(0.,0.,-1.):p);
    float pitch=14.9/210.;
    vec2 front=local.zy+(.032-local.x)*ray.zy/min(-.001,ray.x);
    float u=front.x/pitch;
    vec2 grad=vec2(dFdx(u),dFdy(u));
    // Stay at the same height on the wall across the stepped lower trim.
    vec2 tangent=vec2(dFdy(front.y),-dFdx(front.y));
    float rate=dot(grad,tangent);
    if(ray.x>=-.001||abs(rate)<1.e-7||!panel(local))return 0.;
    float width=length(grad);
    vec2 stepUV=tangent/(rate*vec2(textureSize(src,0)));
    float f=fract(u+.5);
    vec2 left=coord-f*stepUV,right=left+stepUV;
    if(!clearPanel(left)||!clearPanel(right))return 0.;
    vec3 a=textureLod(src,left,0.).rgb,b=textureLod(src,right,0.).rgb;
    // The dark side of the roundover lies just past the joint.
    float d=abs(fract(u+.44)-.5);
    float r=sqrt(.0036+.39*width*width);
    // At 5 to 6 pixels per panel the footprint dilutes the dark edge
    // most visibly. Deepen it without reintroducing sampled bevels.
    float depth=mix(.058,.067,smoothstep(.08,.18,width));
    float groove=exp(-.5*d*d/(r*r))*depth/r;
    // Retain the bevel shadow lost by sampling the centers at close zoom.
    float shade=mix(.932,1.,smoothstep(.15,.32,width));
    // Restore the light removed by the deeper shadow across one pitch.
    shade*=1.+4.*(depth-.055);
    color=mix(a,b,f)*(1.-groove)*shade;
    return wallMotion;
   }
   float contact(vec3 p,vec3 n,float radius){
    float sum=0.;
    vec2 dir=vec2(1.,0.);
    for(int i=0;i<32;++i){
     dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
     vec3 v=pointAt(coord+dir*(2.+float(i)*radius/32.)/vec2(textureSize(depthMap,0)))-p;
     float len=max(.00001,length(v));
     sum+=max(0.,dot(n,v)/len-.09)*(1.-smoothstep(.2,.8,len));
    }
    return max(.33,1.-occlusion*sum/11.);
   }
   vec3 shadedSurface(vec3 p,vec3 color){
    vec3 dx=dFdx(p),dy=dFdy(p);
    vec3 n=cross(dx,dy);
    vec3 moving=color;
    float wall=resolvePanels(p,moving);
    if(dot(n,n)<1.e-14||length(p)>200.)return color;
    float radius=clamp(.38/max(.0001,length(dx)),3.,48.);
    // (nothing to darken where the picture is black: half of the auditorium)
    if(wall<=0.)return max(color.r,max(color.g,color.b))<=0.?color:color*contact(p,normalize(n),radius);
    // Keep a constant shadow footprint on the plane while moving.
    vec3 face=vec3(viewToHall[0].x,viewToHall[1].x,viewToHall[2].x);
    float px=2.*inv[0][0]*(inv[2][3]==0.?1.:-p.z)/float(textureSize(src,0).x);
    moving*=contact(p,face,clamp(.38*abs(face.z)/px,3.,48.));
    if(wall>=1.)return moving;
    // Only the settling wall needs both endpoints. Interpolating the
    // sample radius or normal would move shadows after the camera stops.
    vec3 still=color*contact(p,normalize(n),radius);
    vec3 blend=mix(sqrt(max(still,vec3(0.))),sqrt(max(moving,vec3(0.))),wall);
    return blend*blend;
   }
   // One pixel that is no number (or endless) makes a whole block of a coarser level so: a white or black square of 64 pixels
   // for a frame on the flight past the fire (seen 24 and 25 Dec 2026). Such a block simply gives no glow.
   // (A comparison is false for what is no number. isnan() and isinf() cost the auditorium .25 ms a frame.)
   vec3 sound(vec3 c){float s=c.r+c.g+c.b;return s>-1.&&s<6.e4?c:vec3(0.);}
   vec3 gather(float level){
    vec3 c=sound(textureLod(src,coord,level).rgb);
    return c*smoothstep(.04,.40,max(c.r,max(c.g,c.b)));
   }
   // Match the footprint of the 2x resolve on subpixel ribs, pine and
   // miniature bulbs. Work in a compressed range so a hot pixel doesn't
   // wash out its neighbors. The glare pass still sees the original HDR.
   vec3 compact(vec3 c){return sqrt(sqrt(max(c,vec3(0.))));}
   vec3 wideResolve(vec3 c){
    float wide=smoothstep(3.35,6.32,inv[1][1]);
    if(wide<=0.)return c;
    vec2 h=vec2(1./float(textureSize(src,0).x),0.);
    vec2 v=vec2(0.,1./float(textureSize(src,0).y));
    vec3 around=compact(textureLod(src,coord-h,0.).rgb)
               +compact(textureLod(src,coord+h,0.).rgb)
               +compact(textureLod(src,coord-v,0.).rgb)
               +compact(textureLod(src,coord+v,0.).rgb);
    vec3 avg=mix(compact(c),.25*around,.54*wide);
    return avg*avg*avg*avg;
   }
   vec3 streaks(){
    vec2 px=1./vec2(textureSize(src,0));
    vec3 sum=vec3(0.);
    for(int i=1;i<=4;++i){
     float r=float(i);
     for(int j=0;j<4;++j){
      vec2 axis=vec2(j<2?1.:-1.,j==0||j==2?1.:-1.);
      vec4 tap=textureLod(src,coord+axis*r*px,0.);
      vec3 c=tap.rgb*clamp(tap.a-1.,0.,1.);
      sum+=c*smoothstep(4.85,5.15,max(c.r,max(c.g,c.b)))*pow(.74,r);
     }
    }
    return sum*(.018/7.97);
   }
   // The full-resolution core uses positive taps at offsets -2..2,
   // then -4,-2,0,2,4 on each axis. That footprint includes every
   // diagonal below. A black core has no bright tagged neighbor.
   vec3 lobbyGlow(){
    vec3 filament=texture2D(core,coord).rgb;
    vec3 light=texture2D(halo,coord).rgb*.19+filament*.47;
    if(any(greaterThan(filament,vec3(0.))))light+=streaks();
    return light;
   }
   void main(){
    gl_FragDepth=texture2D(depthMap,coord).x;
    vec4 pixel=textureLod(src,coord,0.);pixel.rgb=sound(pixel.rgb);
    vec3 p=pointAt(coord);
    // A flight through screen door 1 eases from the lobby's display transform into the hall's, contact shadows included,
    // so the doors and walls ahead look the same before and after the change of room (queue 132). The hall's half of the
    // flight starts .2 stops darker (three-flight.js), so its look is taken at that level here.
    vec3 hallLook=vec3(0.);
    if(lobby&&toHall>0.){
      vec3 g=.36*(.24*gather(2.)+.34*gather(3.)+.26*gather(4.)+.16*gather(5.))+texture2D(core,coord).rgb*2.35+texture2D(halo,coord).rgb*.53;
      gl_FragColor=vec4((shadedSurface(p,pixel.rgb)+g*.26)*exp2(-.2)*dusk,1.);
      #include <tonemapping_fragment>
      hallLook=gl_FragColor.rgb;
    }
    pixel.rgb=lobby?wideResolve(pixel.rgb):shadedSurface(p,pixel.rgb);
    if(torches>0){   // (the cataclysm's phone lights; the picture's own color stands in for the material's, its contrast a little evened out)
     vec3 n=cross(dFdx(p),dFdy(p));n=dot(n,n)>1.e-16?normalize(n):vec3(0.,0.,1.);if(n.z<0.)n=-n;
     float m=max(pixel.r,max(pixel.g,pixel.b));
     pixel.rgb+=min(pixel.rgb*pow(m+.002,-.62),vec3(1.))*torchLight(p,n)*(lobby?.62:.62);
    }
    vec3 glow=lobby
      ? lobbyGlow()
      : .24*gather(2.)+.34*gather(3.)+.26*gather(4.)+.16*gather(5.);
    if(house){
      // Only marked lamps seed the high-energy halo. Keep a little
      // of the old broad fill for bounce on the fabrics.
      glow=.36*glow+texture2D(core,coord).rgb*2.35+texture2D(halo,coord).rgb*.53;
    }
    gl_FragColor=vec4((pixel.rgb+glow*strength)*dusk,1.);
    if(lobby){
     // Blender 5.2.3 display transform sampled on a 64^3 RGB lattice.
     // Each blue slice occupies 64 rows. Interpolate between adjacent slices.
     vec3 q=clamp((log2(max(gl_FragColor.rgb*toneMappingExposure,vec3(1e-8)))+14.)/22.,0.,1.)*63.;
     vec2 st=(q.rg+vec2(.5,.5+64.*floor(q.b)))/vec2(64.,4096.);
     vec4 low=textureLod(agx,st,0.);
     vec4 high=textureLod(agx,st+vec2(0.,1./64.),0.);
     gl_FragColor.rgb=sRGBTransferEOTF(mix(low,high,fract(q.b))).rgb;
     if(toHall>0.)gl_FragColor.rgb=mix(gl_FragColor.rgb,hallLook,toHall);
    }else{
     #include <tonemapping_fragment>
    }
    if(ember>0.){   // (the cataclysm: deeper color, most of all in what is lit by fire)
     vec3 c=gl_FragColor.rgb;float l=dot(c,vec3(.2126,.7152,.0722)),warm=smoothstep(.20,.75,(c.r-c.b)/max(c.r,1e-4));
     gl_FragColor.rgb=max(vec3(0.),mix(vec3(l),c,1.+ember*mix(.08,.46,warm)));
    }
    gl_FragColor.rgb+=bg*(lobby?max(1.-pixel.a,smoothstep(64.,95.,-p.z)*haze):max(0.,1.-pixel.a));
    if(house && night.x>0.){
      vec3 local=(eventViewToHall*vec4(p,1.)).xyz;
      vec3 base=gl_FragColor.rgb;
      float lum=dot(base,vec3(.25,.65,.10));
      float blue=smoothstep(-.005,.10,base.b-base.r);
      float warmth=smoothstep(.002,.11,base.r-base.b);
      float hot=smoothstep(.35,.92,lum);
      float coldLight=falloffAt(local,keyPoint,2.2);
      float rim=falloffAt(local,fillPoint,1.65);
      float clearSky=smoothstep(6.55,7.5,local.y);
      float win=clamp(blue*.87+clearSky*.67+hot*(1.-warmth)*.55,0.,1.);
      vec3 nightColor=mix(base*.25+lum*.75,base,.37)*vec3(.19,.37,.63);
      nightColor*=1.-.66*warmth;
      nightColor=mix(nightColor,base*vec3(.77,.92,1.08),win);
      // Camera-distance extinction. Black stays black at the lens, the far
      // wall picks up a little of the blue skylight between flying silhouettes.
      float mist=smoothstep(2.,17.,length(p))*(1.-clearSky);
      nightColor+=vec3(.003,.009,.018)*mist*night.y;
      float bounce=(1.-win*.72)*(.018+.39*sqrt(max(0.,lum)));
      nightColor+=bounce*(coldLight*vec3(.34,.75,1.)+rim*vec3(.14,.32,.66));
      // Let nearby practical light retain warm face and prop markings.
      nightColor=mix(nightColor,base*vec3(.79,.81,.89),night.z*warmth*clamp(rim,0.,1.));
      vec2 edge=(coord-.5)*vec2(1.25,1.);
      nightColor*=1.-.57*smoothstep(.14,.65,dot(edge,edge));
      gl_FragColor.rgb=mix(base,nightColor,night.x);
    }
    #include <colorspace_fragment>
   }`
  });
  post.add(new T.Mesh(new T.PlaneGeometry(2,2),grade));
  const dark=new T.Color(0x030406);
  renderer.toneMapping=T.AgXToneMapping;
  renderer.toneMappingExposure=1;
  renderer.setClearColor(0,0);
  const corridor=new T.Color(0x0a0d10);
  const lastView=new T.Matrix4(),lastProjection=new T.Matrix4();
  let hall,tracking=false,lastMove=0,kept=false;
  function wallMotion(scene,camera,aud){
    const u=grade.uniforms;
    u.wallMotion.value=0;
    if(!aud){
      tracking=false;
      return;
    }
    hall??=scene.getObjectByName('audRoot');
    if(!hall)return;
    const now=performance.now();
    if(!tracking)lastMove=-Infinity;
    else if(!lastView.equals(camera.matrixWorld)||!lastProjection.equals(camera.projectionMatrix))lastMove=now;
    lastView.copy(camera.matrixWorld);
    lastProjection.copy(camera.projectionMatrix);
    tracking=true;
    // A one-second ease with zero velocity and acceleration at both ends.
    const t=T.MathUtils.clamp((now-lastMove)/1000,0,1);
    u.wallMotion.value=1-t*t*t*(10+t*(6*t-15));
    if(u.wallMotion.value)u.viewToHall.value.copy(hall.matrixWorld).invert().multiply(camera.matrixWorld);
  }
  // The cataclysm's holes need a stencil. Only then: it makes every frame a little dearer. (Never read afterwards: resolving it
  // would go through the CPU on D3D.)
  function stencil(on){
    if(hdr.stencilBuffer===on)return;
    const d=hdr.depthTexture;
    hdr.stencilBuffer=on;
    d.type=on?T.UnsignedInt248Type:T.UnsignedIntType;d.format=on?T.DepthStencilFormat:T.DepthFormat;
    hdr.dispose();d.dispose();d.needsUpdate=true;
  }
  // The wrecked auditorium: its light is dear (six looks into the map of the debris for every lamp and fire) and was worked out
  // for everything behind the seats and the rubble too. So the solid things are drawn once without it, for their depth alone, and
  // then as always: whatever is hidden is thrown away before it is lit. 18 -> 14 ms at 1440p, the same picture (perf, 25 Dec 2026;
  // ?quakepre=0). In the lobby the second round of triangles costs more than it saves.
  const PRE=8,preOn=new URLSearchParams(location.search).get('quakepre')!=='0';
  function depthFirst(scene,camera){
    const solid=[],mask=camera.layers.mask,clear=renderer.autoClear,mips=hdr.texture.generateMipmaps,auto=scene.matrixWorldAutoUpdate;
    scene.traverseVisible(o=>{
      const m=o.material;
      if(!o.isMesh||!o.layers.test(camera.layers)||Array.isArray(m)||m.transparent&&!m.stencilWrite)return;
      o.layers.enable(PRE);solid.push(o);
    });
    try{
      hallQuake.quakePre.value=1;hdr.texture.generateMipmaps=false;camera.layers.set(PRE);
      renderer.render(scene,camera);
    }finally{
      hallQuake.quakePre.value=0;hdr.texture.generateMipmaps=mips;camera.layers.mask=mask;
      for(const o of solid)o.layers.disable(PRE);
    }
    try{renderer.autoClear=false;scene.matrixWorldAutoUpdate=false;renderer.render(scene,camera);}
    finally{renderer.autoClear=clear;scene.matrixWorldAutoUpdate=auto;}
  }
  const draw=(scene,camera,aud,down,stops=0,part='',ghost=null,toHall=0)=>{
    stencil(holes.on);
    kept=false;   // (the kept auditorium's depth is in the buffer drawn over here)
    const lobby=!!agx&&!aud;
    const house=aud;
    grade.uniforms.haze.value=1-T.MathUtils.smoothstep(camera.position.y,28,40);
    grade.uniforms.house.value=house;
    const sceneLight=house&&scene.userData.eventLight,uniforms=grade.uniforms;
    if(sceneLight){
      uniforms.night.value.copy(sceneLight.night);
      uniforms.eventViewToHall.value.copy(sceneLight.toLocal).multiply(camera.matrixWorld);
      uniforms.keyPoint.value.copy(sceneLight.keyPoint);
      uniforms.fillPoint.value.copy(sceneLight.fillPoint);
    }else uniforms.night.value.setScalar(0);
    grade.uniforms.lobby.value=lobby;
    grade.uniforms.toHall.value=toHall;
    aimTorches(aud?hallQuake.quake.value?hallQuake:null:lights?.uniforms?.quake?.value?lights.uniforms:null,camera,aud?hall??=scene.getObjectByName('audRoot'):null);
    renderer.toneMappingExposure=2**(stops+(lobby ? .25 : 0));
    hdr.setSize(renderer.domElement.width,renderer.domElement.height);
    grade.uniforms.bg.value.setHex(aud?0x0c0d10:0x090a10).lerp(dark,aud?down:0);
    const bg=grade.uniforms.bg.value;
    if(lobby&&lights)bg.setHex(({subtle:0x0b1021,clear:0x060b19,strong:0x030712})[lights.night]);
    if(part==='B')bg.lerp(corridor,1-T.MathUtils.smoothstep(camera.position.y,4,14));
    bg.multiplyScalar(Math.min(1,renderer.toneMappingExposure));
    grade.uniforms.strength.value=aud ? .26 : lobby ? 1 : .15;
    grade.uniforms.inv.value.copy(camera.projectionMatrixInverse);
    // ghost: {root, opacity, isolate(on), solid(on)} while the street marquee is partly faded (three-model.js)
    if(ghost)ghost.root.visible=false;
    renderer.setRenderTarget(hdr);
    // Only the auditorium's gather() reads the HDR mip chain: skip building it for lobby frames (~0.8 ms, Claude,
    // 17 Dec 2026; ?lobbymips=1). Toggled around the draw only, so the target is still allocated with its mips.
    const skipMips=lobby&&!lobbyMips&&!toHall;
    if(skipMips)hdr.texture.generateMipmaps=false;
    if(house&&holes.on&&preOn)depthFirst(scene,camera);
    else renderer.render(scene,camera);
    if(skipMips)hdr.texture.generateMipmaps=true;
    source=hdr.texture;
    draw.ghost=null;
    if(ghost){
      ghostRT.setSize(hdr.width,hdr.height);comb.setSize(hdr.width,hdr.height);
      lend();
      ghost.root.visible=true;ghost.isolate(true);ghost.solid(true);
      renderer.setRenderTarget(ghostRT);renderer.clear();
      try{renderer.render(scene,camera);}
      finally{ghost.solid(false);ghost.isolate(false);}
      ghostMix.uniforms.amount.value=ghost.opacity;
      renderer.setRenderTarget(comb);renderer.render(ghostScene,flat);
      source=comb.texture;
      draw.ghost={depth:ghostRT.depthTexture,opacity:ghost.opacity};
    }
    wallMotion(scene,camera,aud);
    grade.uniforms.src.value=source;
    if(lobby||house)blur();
    renderer.setRenderTarget(null);
    renderer.render(post,flat);
  };
  // The auditorium behind its people stands still for minutes: nothing in the room moves by itself, and its light, glow and
  // contact shadows are the same picture every frame (perf, 23 Dec 2026). While the camera, the light level, the doors,
  // the cart and everything else the room is drawn from stay exactly as they were, its finished picture is kept and laid
  // back pixel for pixel, with the room's depth for the people. ?still=0 = drawn afresh every frame as before.
  const stillOn=query.get('still')!=='0';
  const copy=new T.ShaderMaterial({
   depthFunc:T.AlwaysDepth,depthWrite:true,toneMapped:false,
   uniforms:{picture:{value:null},depthMap:{value:hdr.depthTexture}},
   vertexShader:`void main(){gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`uniform sampler2D picture;
   uniform highp sampler2D depthMap;
   void main(){
    ivec2 at=ivec2(gl_FragCoord.xy);
    gl_FragDepth=texelFetch(depthMap,at,0).x;
    gl_FragColor=texelFetch(picture,at,0);
   }`});
  const again=new T.Scene();
  again.add(new T.Mesh(new T.PlaneGeometry(2,2),copy));
  let warmed=false,same=0,keptAt=0,picture=null,was=[],length=0;
  // Everything the room is drawn from, compared with the frame before.
  // Not seen: values kept in arrays or matrices of a material's own, and rewritten vertices. A hall prop that moves by
  // one of those passes it in through `values`, or it moves only once every five seconds.
  function unchanged(root,camera,values){
    const {width,height}=renderer.domElement;
    let n=0,equal=true;
    const put=v=>{if(!Object.is(was[n],v)){was[n]=v;equal=false;}n++;};
    put(width);put(height);put(dusk.value);put(ember.value);
    for(const v of values)put(v);
    for(const m of [camera.projectionMatrix,camera.matrixWorld])for(const v of m.elements)put(v);
    root.traverseVisible(o=>{
      if(o.userData.live)return;
      put(o.id);
      if(!o.isMesh)return;
      put(o.geometry.id);
      const e=o.matrixWorld.elements;
      for(let i=0;i<16;i++)put(e[i]);
      if(Array.isArray(o.material))for(const m of o.material)material(m,put);
      else material(o.material,put);
    });
    if(n!==length){length=n;equal=false;}
    return equal;
  }
  // The material with everything its shader reads: textures by number and version, plain values and vectors as they are.
  function material(m,put){
    put(m.id);put(m.version);put(m.visible);put(m.opacity);put(m.map?.version);
    for(const k in m.uniforms){
      const v=m.uniforms[k].value;
      if(v?.isTexture){put(v.id);put(v.version);}
      else if(v===null||typeof v!=='object')put(v);
      else if(v.x!==undefined){put(v.x);put(v.y);put(v.z);put(v.w);}
      else if(v.r!==undefined){put(v.r);put(v.g);put(v.b);}
    }
  }
  // Parts that never stand still (userData.live: the cataclysm's flames, steam and snow) would keep the room from resting. They
  // are left out of its picture and drawn on top of it every frame, straight to the screen (their shader does the last step then).
  const LIVE=9,moving=[];
  function lively(root,scene,camera,stops){
    if(!moving.length)return;
    const mask=camera.layers.mask,clear=renderer.autoClear;
    for(const o of moving){o.layers.set(LIVE);o.material.uniforms.screen.value=2**stops*dusk.value;}
    camera.layers.set(LIVE);renderer.autoClear=false;
    try{renderer.setRenderTarget(null);renderer.render(scene,camera);}
    finally{camera.layers.mask=mask;renderer.autoClear=clear;for(const o of moving){o.layers.set(0);o.material.uniforms.screen.value=0;}}
  }
  draw.still=(root,values,scene,camera,...rest)=>{
    moving.length=0;
    root.traverseVisible(o=>{if(o.userData.live)moving.push(o);});
    for(const o of moving)o.layers.set(LIVE);
    try{resting(root,values,scene,camera,...rest);}finally{for(const o of moving)o.layers.set(0);}
    lively(root,scene,camera,rest[2]||0);
  };
  const resting=(root,values,scene,camera,...rest)=>{
    if(!stillOn){draw(scene,camera,...rest);return;}
    if(!warmed){warmed=true;renderer.compileAsync(again,flat).catch(()=>{});}
    same=unchanged(root,camera,values)?same+1:0;
    if(!same)kept=false;
    const now=performance.now();
    // (drawn once more every few seconds all the same)
    if(kept&&now-keptAt<5000){renderer.setRenderTarget(null);renderer.render(again,flat);return;}
    draw(scene,camera,...rest);
    // The wall's grooves settle for a second after the camera stops.
    if(same<3||grade.uniforms.wallMotion.value)return;
    const {width,height}=hdr;
    if(picture?.image.width!==width||picture.image.height!==height){
      picture?.dispose();
      picture=copy.uniforms.picture.value=new T.FramebufferTexture(width,height);
      picture.generateMipmaps=false;
    }
    renderer.copyFramebufferToTexture(picture);
    kept=true;keptAt=now;
  };
  // Compile a hidden part's programs as this pass draws them (into the HDR target), without drawing anything.
  // compileAsync collects the objects synchronously, so the part is only "visible" for that call.
  draw.warm=(scene,camera,root)=>{
    const was=root.visible,target=renderer.getRenderTarget();
    root.visible=true;
    renderer.setRenderTarget(hdr);
    try{return renderer.compileAsync(root,camera,scene);}
    finally{renderer.setRenderTarget(target);root.visible=was;}
  };
  draw.warmGhost=()=>{
    const target=renderer.getRenderTarget();
    renderer.setRenderTarget(comb);
    try{return renderer.compileAsync(ghostScene,flat);}
    finally{renderer.setRenderTarget(target);}
  };
  draw.lend=on=>{lending=on;};   // (for comparing)
  draw.longGlow=on=>{longGlow=on;};
  // Weather tests the actual visible room surface at each covered pixel.
  draw.roomDepth=hdr.depthTexture;
  draw.compileEvent=(stage,camera,scene)=>{
    // Select the auditorium's linear color and tone-mapping program variants.
    // compileAsync submits compilation synchronously, then polls for readiness.
    const previous=renderer.getRenderTarget();
    const face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel();
    try{
      renderer.setRenderTarget(hdr);
      return renderer.compileAsync(stage,camera,scene);
    }
    finally{renderer.setRenderTarget(previous,face,level)}
  };
  return draw;
}
