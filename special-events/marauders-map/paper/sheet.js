// Three panels with asymmetrical centre folds. Distances are room units.
const PI = Math.PI;
export const W = .612, H = W * 9 / 16;
const C = W / 3;
const nx = 72, ny = 16;
const clamp = x => Math.max(0, Math.min(1, x));

function verso(T) {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 864;
  const ctx = canvas.getContext('2d');
  ctx.translate(768,432);
  ctx.strokeStyle = '#452617';
  ctx.fillStyle = '#452617';
  const tag = (text, y, size, font = 'Georgia') => {
    ctx.font = size+'px '+font;
    ctx.textAlign = 'center';
    ctx.fillText(text, 0, y);
  };
  // Longhand register marks go on the reverse of each outside flap.
  for(const x of [-512,0,512]){
    ctx.save();
    ctx.translate(x,0);
    ctx.lineWidth=2;
    for(const inset of [0,9])ctx.strokeRect(-222+inset,-394+inset,444-inset*2,788-inset*2);
    for(const [a,b] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
      ctx.save();ctx.scale(a,b);ctx.translate(-208,-380);
      for(const scale of [1,.76,.5]){
        ctx.save();ctx.scale(scale,scale);
        ctx.beginPath();
        ctx.moveTo(0,151);ctx.bezierCurveTo(26,86,88,104,58,43);
        ctx.bezierCurveTo(23,6,15,80,41,70);
        ctx.bezierCurveTo(51,66,41,45,35,62);
        ctx.moveTo(151,0);ctx.bezierCurveTo(86,26,104,88,43,58);
        ctx.stroke();ctx.restore();
      }
      ctx.restore();
    }
    if(x===0){
      tag('D I N K D O N K',-285,29);
      tag('·   C I N E M A   ·',-245,22);
      tag('R O W',-145,20);
      tag('❧',309,61);
    } else {
      ctx.save();
      ctx.rotate(x<0?-PI/2:PI/2);
      tag('A V D I T O R I V M    ·    D I N K D O N K',10,22);
      ctx.restore();
    }
    ctx.restore();
  }
  const fixed = ctx.getImageData(0,0,1536,864);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  function setRow(row){
    ctx.putImageData(fixed,0,0);
    tag(row,-17,130);
    texture.needsUpdate=true;
  }
  return {texture,setRow};
}

export function createSheet(T, texture, trail=null){
  const back = verso(T);
  const geometry = new T.PlaneGeometry(W,H,nx,ny);
  const pos=geometry.attributes.position;
  pos.setUsage(T.DynamicDrawUsage);
  const uniforms = {
    front:{value:texture}, engraving:{value:back.texture},trail:{value:trail},
    bloom:{value:0}, brightness:{value:1}, closure:{value:new T.Vector2()},
  };
  const material=new T.ShaderMaterial({
    side:T.DoubleSide, uniforms,
    vertexShader:`
      varying vec2 page;
      varying vec3 local;
      void main(){
        page=uv;
        local=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 page;
      varying vec3 local;
      uniform sampler2D front, engraving, trail;
      uniform float bloom, brightness;
      uniform vec2 closure;
      float hash(vec2 p) {
        vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p) {
        vec2 f=fract(p); f=f*f*(3.-2.*f);
        vec2 i=floor(p);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
      }
      void main(){
        vec2 uv=page;
        vec2 back=vec2(1.-uv.x,uv.y);
        float d=min(abs(uv.x-.333333),abs(uv.x-.666667));
        vec3 col;
        if(gl_FrontFacing){
          col=texture2D(front,uv).rgb;
          vec2 patchUV=(uv*vec2(1920.,1080.)-vec2(192.,280.))/vec2(640.,256.);
          vec4 stamp=texture2D(trail,clamp(patchUV,0.,1.));
          col=mix(col,stamp.rgb,stamp.a);
          // As a flap turns, its shadow falls inward onto the centre panel.
          if(uv.x>.33333&&uv.x<.66667){
            float reachL=closure.x*.29, reachR=closure.y*.29;
            float shadow=max(closure.x*(1.-smoothstep(reachL,reachL+.06,uv.x-.3333)),
                             closure.y*(1.-smoothstep(reachR,reachR+.06,.6667-uv.x)));
            col*=1.-.44*shadow;
          }
        }else{
          vec4 ink=texture2D(engraving,back);
          float mottling=noise(uv*18.)*.08+noise(uv*56.)*.055+noise(uv*218.)*.05;
          col=vec3(.64,.494,.258)*(.88+mottling);
          float appear=1.;
          if(uv.x>.414&&uv.x<.586&&uv.y>.50&&uv.y<.69)
            appear=smoothstep(.21,.57,bloom*.85+.23*noise(uv*80.));
          col=mix(col,ink.rgb,ink.a*appear*.94);
          vec2 blot=(uv-vec2(.5,.36))*vec2(1.778,1.);
          float stain=length(blot)+.061*noise(uv*68.)+.04*noise(uv*164.);
          col*=1.-(1.-smoothstep(.134*bloom,.134*bloom+.02,stain))*.83;
        }
        vec3 n=normalize(cross(dFdx(local),dFdy(local)));
        float facing=abs(dot(n,normalize(vec3(.51,.33,.85))));
        float light=.31+.84*facing;
        if(gl_FrontFacing){
          // A shallow crease throws a broad oblique shadow onto the facing leaf.
          float hinge=uv.x<.5?.333333:.666667;
          float overlap=uv.x<.5?closure.x:closure.y;
          float gap=abs(uv.x-hinge);
          light*=1.-min(.36,overlap*2.6)*exp(-gap*14.);
        }
        light*=1.-.2*exp(-d*170.);
        light+=.087*exp(-abs(d-.004)*340.);
        vec2 edge=min(uv,1.-uv);
        light*=.52+.48*smoothstep(0.,.009,min(edge.x*1.78,edge.y));
        gl_FragColor=vec4(col*light*brightness,1.);
      }
    `
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.frustumCulled=false;
  mesh.name='Map • folding folio';
  function fold(left,right,curl,relax,light,ink){
    uniforms.bloom.value=ink;
    uniforms.brightness.value=light;
    uniforms.closure.value.set(clamp(left),clamp(right));
    for(let ix=0;ix<=nx;ix++){
      const u=ix/nx-.5, side=Math.sign(u);
      const wing=Math.max(0,Math.abs(u)*W-C*.5);
      const k=wing/C;
      const closed=side<0?left:right;
      const a=closed*(PI-(side<0?.041:.017));
      // Small bend across the whole free leaf, largest while in motion.
      const momentum=Math.sin(a);
      const bend=.017*momentum*Math.sin(PI*k);
      const x=wing?side*(C*.5+wing*Math.cos(a)-bend*Math.sin(a)):u*W;
      // The left leaf wraps the right one, with a short spine at its hinge.
      // Its separation also keeps the two folded leaves from z-fighting.
      const spine=side<0?.009*clamp(k*22)*closed*closed:0;
      const z=wing*Math.sin(a)+bend*Math.cos(a)+spine;
      for(let iy=0;iy<=ny;iy++){
        const v=iy/ny;
        const corner=clamp(1-v*3)**2*clamp((x+.035)/.135)**2;
        const lift=curl*corner;
        const hanging=(1-closed)*k*k;
        // The far corner lags behind the crease. Twist around the moving
        // hinge, leaving the spine and the flattened handoff untouched.
        const delay=relax*momentum*k*k*(v-.4)*.19;
        const warp=relax*(.002*Math.sin(12*x/W+v*2)+.009*hanging*Math.cos(v*4+u*5));
        const sag=.012*relax*hanging;
        pos.setXYZ(iy*(nx+1)+ix,x-side*wing*delay*momentum,
          (.5-v)*H-lift*.33-sag,z+lift+warp+wing*delay*Math.cos(a));
      }
    }
    pos.needsUpdate=true;
  }
  return {mesh,fold,setRow:back.setRow,release(){uniforms.front.value=uniforms.trail.value=null;}};
}
