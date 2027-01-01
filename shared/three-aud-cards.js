import * as T from 'three';
import {faceBank} from './three-faces.js';
import {hallQuake,hallTorches,dusk,FIRES} from './three-cataclysm.js';
import {torchShader,torchArrays,torchPass} from './three-torches.js';
// Atlas sampling, tiles, procedural glows and premultiplied batching from gl-room.js.
// Replace the plate and slice lookup with the depth restored by the world post pass.
  const VS_SPRITE = `#version 300 es
    in vec3 aPos; in vec2 aUv; in vec2 aLocal; in vec4 aMisc; in vec4 aClip; in vec2 aExtra;
    uniform mat4 vp;
    out vec2 vUv; out vec2 vLocal; flat out vec4 vMisc; flat out vec4 vClip; flat out vec2 vExtra;
    // the cataclysm (owner, 25 Dec 2026): each is lit by what is near, the side towards it more: fires, the screen, the phones
    out vec3 vNear; uniform vec4 uNear;   // how much of it (0 = always lit alike), the fires, seconds, the hallway's seconds
    ${torchShader}
    vec3 nearby(vec3 p){
      vec3 sum=vec3(0.);
      for(int i=0;i<${FIRES.length};i++){
        if(i==3&&uNear.w<2.||i==2&&uNear.z<47.4)continue;
        vec3 d=(${FIRES.map(([x,y,z],i)=>(i<FIRES.length-1?`i==${i}?`:'')+`vec3(${[x,y+.4,z].map(v=>v.toFixed(3))})`).join(':')})-p;float q=dot(d,d),f=float(i);
        sum+=vec3(1.05,.46,.13)*(.86+.10*sin(uNear.z*7.3+f*2.)+.06*sin(uNear.z*12.7+f*5.))*1.7/(1.+.62*q)*(1.-smoothstep(12.,26.,q));
      }
      sum*=uNear.y;
      vec3 s=vec3(clamp(p.x,5.6,13.2),2.6,0.)-p;
      sum+=vec3(.27,.285,.31)/(1.+.045*dot(s,s));
      return min(sum+torchFace(p)*.66*vec3(.98,.98,1.02),vec3(.66));
    }
    void main() {
      vNear = uNear.x>0. ? nearby(aPos)*uNear.x : vec3(0.);
      gl_Position = vp * vec4(aPos,1.);
      vUv = aUv; vLocal = aLocal; vMisc = aMisc; vClip = aClip; vExtra = aExtra;
    }`;
  // vMisc: atlas texels per source pixel (faces only), alpha, brightness, kind
  const FS_SPRITE = `#version 300 es
    precision highp float; out vec4 o;
    uniform sampler2D uAtlas;
    uniform float cool;
    in vec3 vNear; uniform vec3 uLit;     // the cataclysm: what the people are lit by (1 = as always)
    uniform bool uCover;   // the filters' mask of the people (three-looks.js): their cover in red, no shadows or glows
    in vec2 vUv; in vec2 vLocal; flat in vec4 vMisc; flat in vec4 vClip; flat in vec2 vExtra;
    // The line of the row's backrests. vClip.w: the row ends at this seat, -/+ (10000 + where). Past it nothing hides anybody:
    // a wide face over the aisle was cut along that line in mid-air (frame check, 24 Dec 2026).
    bool behindSeats() {
      float past = vClip.w == 0. ? -1. : vClip.w < 0. ? -vClip.w - 10000. - vLocal.x : vLocal.x - vClip.w + 10000.;
      return past <= 0. && vLocal.y > vClip.x + vClip.y * (vLocal.x - vClip.z);
    }
    void main() {
      vec4 c;
      if (vMisc.w > 1.5 && vMisc.w < 2.5) {   // a lit/dark tile pair (the item sheets' two rows), mixed by the house level: plus-lighter of
        // lit x (1 - h) and dark x h inside the tile, as the page's .aud-up / .aud-down
        if (behindSeats()) discard;
        c = texture(uAtlas, vUv) * (1.0 - vExtra.y) + texture(uAtlas, vUv + vec2(0.0, vExtra.x)) * vExtra.y;
        c.rgb *= vMisc.z;
      } else if (vMisc.w > 2.5) {   // procedural glows, vUv 0..1 over their box
        float r = length(vUv * 2.0 - 1.0);
        bool gold = vMisc.w < 3.5 || (vMisc.w > 4.5 && vMisc.w < 5.5);
        if (vMisc.w < 4.5) {   // aura: radial-gradient(closest-side, c0, c1 50%, c2 0) (the page's .w .aura)
          vec4 c0 = gold ? vec4(1.0, 0.839, 0.353, 0.5) : vec4(0.784, 0.549, 1.0, 0.5);
          vec4 c1 = gold ? vec4(1.0, 0.745, 0.196, 0.34) : vec4(0.627, 0.353, 0.941, 0.34);
          vec4 c2 = gold ? vec4(1.0, 0.667, 0.118, 0.0) : vec4(0.549, 0.235, 0.902, 0.0);
          vec4 s = r < 0.5 ? mix(c0, c1, r / 0.5) : mix(c1, c2, clamp((r - 0.5) / 0.5, 0.0, 1.0));
          c = vec4(s.rgb * s.a, s.a);
        } else {   // sparkle: a 4 px dot with a 5 px glow (box-shadow 0 0 5px 2px), vUv over a 14 px box
          vec3 core = gold ? vec3(1.0, 0.984, 0.878) : vec3(0.965, 0.925, 1.0);
          vec3 glow = gold ? vec3(1.0, 0.863, 0.431) : vec3(0.784, 0.588, 1.0);
          float d = r * 7.0;   // px from the centre
          float a = d < 2.0 ? 1.0 : 0.9 * exp(-pow(max(d - 2.0, 0.0) / 2.5, 2.0));
          vec3 col = d < 2.0 ? core : glow;
          c = vec4(col * a, a);
        }
      } else if (vMisc.w > 0.5) {   // contact shadow: radial-gradient(closest-side, rgba(0,0,0,.5), transparent)
        float r = length(vUv * 2.0 - 1.0);
        c = vec4(0.0, 0.0, 0.0, 0.5 * clamp(1.0 - r, 0.0, 1.0));
      } else {
        if (behindSeats()) discard;
        vec2 uv=vUv, dx=dFdx(vUv), dy=dFdy(vUv);
        if(vMisc.x>0.){
          // As in the lobby, blend only at the source pixel boundaries.
          // vLocal keeps its seat clip, vExtra includes horizontal facing.
          vec2 pixel=vLocal*vExtra;
          vec2 footprint=clamp(fwidth(pixel),.001,1.);
          vec2 d=.5-fract(pixel);
          vec2 shift=sign(d)*min(abs(d),(.5-abs(d))*(1./footprint-1.));
          uv+=shift*vMisc.x/vec2(textureSize(uAtlas,0));
        }
        c = textureGrad(uAtlas,uv,dx,dy);
        // Negative face kinds carry the Dementors soul tint or the Oz sepia amount.
        if(vMisc.w < -1.5){
          float lum=dot(c.rgb,vec3(.26,.64,.10));
          c.rgb=vec3(.46,.79,1.)*(.22*c.a+.89*lum)+.06*c.rgb;
        }else if(vMisc.w<0.)c.rgb=mix(c.rgb,dot(c.rgb,vec3(.26,.64,.10))*vec3(1.13,.94,.73),-vMisc.w);
        c.rgb *= vMisc.z;
      }
      if (c.a * vMisc.y < .002) discard;
      if(cool>0. && vMisc.w>=0.){
        float y=dot(c.rgb,vec3(.26,.65,.09));
        c.rgb=mix(c.rgb,mix(c.rgb,vec3(y),.61)*vec3(.58,.8,1.08),cool);
      }
      o = c * vMisc.y;
      if (vMisc.w < .5 || vMisc.w > 1.5 && vMisc.w < 2.5) o.rgb = min(o.rgb * (uLit + vNear), vec3(o.a));
      if (uCover) {
        if (vMisc.w > 2.5 || (vMisc.w > .5 && vMisc.w < 1.5)) discard;
        o = vec4(o.a, 0., 0., o.a);
      }
    }`;
  const FLOATS = 3 + 2 + 2 + 4 + 4 + 2;
  const NOCLIP = [1e9, 0, 0, 0];
export function auditoriumCards(renderer,atlas,root) {
    const gl=renderer.getContext();
    renderer.resetState();
    const compile = (vs, fs) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      p.loc = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(p, i); p.loc[u.name] = gl.getUniformLocation(p, u.name); }
      return p;
    };
    const spriteProg = compile(VS_SPRITE, FS_SPRITE);
    const spriteBuf = gl.createBuffer();
    const spriteVao = gl.createVertexArray();
    gl.bindVertexArray(spriteVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, spriteBuf);
    let off = 0;
    for (const [name, n] of [['aPos', 3], ['aUv', 2], ['aLocal', 2], ['aMisc', 4], ['aClip', 4], ['aExtra', 2]]) {
      const loc = gl.getAttribLocation(spriteProg, name);
      if (loc >= 0) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, FLOATS * 4, off * 4); }
      off += n;
    }
    gl.bindVertexArray(null);
    const faces = faceBank(gl,()=>atlas.create(gl, { cellH: 128, tag: 'glroom', retainPoses: true }));
    // auditorium.glTile applies 1.5 / 4096 on each edge. Keep its 1.5 texel
    // inset even when the pose cache uses the larger texture.
    const insetDelta = 1.5 / 4096 - 1.5 / (faces.current.side || 4096);

    const tex = (filter, mip) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    // pictures a sprite can draw from instead of the emote atlas (sprite.tex): loaded once per URL, mipmapped
    const textures = new Map();
    function texture(url) {
      let e = textures.get(url);
      if (e) return e;
      e = { url, tex: null, w: 0, h: 0, ready: false, failed: false };
      textures.set(url, e);
      // (premultiplied like the atlas: the sprite shader and the blend expect it; ImageBitmaps ignore UNPACK_PREMULTIPLY)
      fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.blob(); })
        .then((bl) => createImageBitmap(bl, { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' })).then((b) => {
        renderer.resetState();
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
        e.tex = tex(gl.LINEAR, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b);
        gl.generateMipmap(gl.TEXTURE_2D);
        e.w = b.width; e.h = b.height; b.close(); renderer.resetState(); e.ready = true;
      }).catch(() => { e.failed = true; });
      return e;
    }
    let data = new Float32Array(FLOATS * 6 * 512);
    const stats = {sprites:0,draws:0};
    const side = new T.Vector3(), vp = new T.Matrix4();
    const unit = Math.sqrt(5400); // draft height pixels per meter
    // Floor props only carry the live depth key. Solve P(u,v,h) and depthZ together.
    function anchorOf(s,layout){
      if(s.anchor)return s.anchor;
      const {Ox,Oy,k}=layout.camera, div=layout.page_layers.key_z_divisor||90;
      const x=(s.quad[0][0]+s.quad[3][0])/2, y=(s.quad[0][1]+s.quad[3][1])/2;
      const diff=(x-Ox)/(60*k), sum=((s.z-1000)/100+(y-Oy)/(k*div))/(1+30/div);
      return [(sum+diff)/2,(sum-diff)/2,30*sum-(y-Oy)/k,x,y];
    }
    // The page lists the cast in the room camera's paint order, and the cards blend without writing depth, so order
    // decides overlap. From any other camera (the flight) faces from the rows behind landed on the nearer ones
    // (owner, 18 Dec 2026). With sort on, keep each person's parts together (one depth key) and paint far to near.
    const far = new T.Vector3();
    function paintOrder(sprites,layout,camera){
      far.setFromMatrixColumn(camera.matrixWorld,2).transformDirection(new T.Matrix4().copy(root.matrixWorld).invert());
      const eye = new T.Vector3().setFromMatrixPosition(camera.matrixWorld).applyMatrix4(new T.Matrix4().copy(root.matrixWorld).invert());
      const groups=[];
      for(const s of sprites){
        const last=groups.at(-1);
        if(last&&last.z===s.z){last.list.push(s);continue;}
        const [u,v,h]=anchorOf(s,layout);
        groups.push({z:s.z,list:[s],d:(eye.x-u)*far.x+(eye.y-h/unit)*far.y+(eye.z-v)*far.z});
      }
      groups.sort((a,b)=>b.d-a.d);
      return groups.flatMap(g=>g.list);
    }
    let drawn = [], torches = null;
    const view = new T.Matrix4();
    // The people of the last draw() once more, for the filters' mask. Litter and other loose things have no anchor.
    function cover(){
      if (!drawn.length) return;
      const emotes=faces.current;
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(spriteProg);
      gl.uniform1i(spriteProg.loc.uCover, 1);
      gl.bindVertexArray(spriteVao);
      gl.activeTexture(gl.TEXTURE0);
      const kind = i => i < drawn.length && drawn[i].anchor && !drawn[i].loose ? (drawn[i].tex?.ready ? drawn[i].tex.tex : emotes.tex) : null;
      for (let from = 0; from < drawn.length;) {
        const t = kind(from);
        let to = from + 1;
        while (to < drawn.length && kind(to) === t) to++;
        if (t) { gl.bindTexture(gl.TEXTURE_2D, t); gl.drawArrays(gl.TRIANGLES, from * 6, (to - from) * 6); }
        from = to;
      }
      gl.uniform1i(spriteProg.loc.uCover, 0);
      gl.bindVertexArray(null);
    }
    function draw({sprites,layout,cool=0,sortByCamera=false},camera,light,{sort=false}={}){
      sort ||= sortByCamera;
      if(sort&&sprites.length>1)sprites=paintOrder(sprites,layout,camera);
      drawn=sprites;
      stats.draws=0;
      renderer.resetState();
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.disable(gl.CULL_FACE);
      side.setFromMatrixColumn(camera.matrixWorld,0); side.y=0; side.normalize();
      vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(root.matrixWorld);
      const front = new T.Vector3().setFromMatrixColumn(camera.matrixWorld,2)
        .transformDirection(new T.Matrix4().copy(root.matrixWorld).invert());
      let n = 0;
      const need = sprites.length * 6 * FLOATS;
      if (data.length < need) data = new Float32Array(need * 1.5 | 0);
      let o = 0;
      for (const s of sprites) {
        const [u,v,h,x,y]=anchorOf(s,layout);
        const uv = s.uv || { u0: 0, v0: 0, u1: 1, v1: 1 };
        const d = s.kind === 2 ? insetDelta : 0;
        const U = [[uv.u0 - d, uv.v0 - d], [uv.u1 + d, uv.v0 - d], [uv.u0 - d, uv.v1 + d], [uv.u1 + d, uv.v1 + d]];
        const loc = s.local || U;
        // The seat-back cut line is drawn for the room camera. From the flight it slices faces diagonally; there the
        // real seats occlude through the depth test.
        const clip = (!sort && s.clip) || NOCLIP;
        for (const k of [0, 1, 2, 2, 1, 3]) {
          const p = s.quad[k];
          const dx=(p[0]-x)/60, dy=(y-p[1])/(unit*layout.camera.k);
          // Upright cards pivot about the foot. The contact patch lies on the floor.
          const ground=s.kind===1, spread=ground ? dy*Math.sqrt(3) : 0;
          const reach = s.foreground ? 1.65 : s.carry ? .23 : 0;
          if(s.cctvCorners){
            const corner=s.cctvCorners[k];
            data[o++]=corner.x;data[o++]=corner.y;data[o++]=corner.z;
          }else{
          data[o++] = u+side.x*dx+side.z*spread+front.x*reach;
          data[o++] = h/unit+(ground?.012:dy)+front.y*reach;
          data[o++] = v+side.z*dx-side.x*spread+front.z*reach;
          }
          data[o++] = U[k][0]; data[o++] = U[k][1]; data[o++] = loc[k][0]; data[o++] = loc[k][1];
          data[o++] = s.face ? s.face.boxH/s.face.h : 0; data[o++] = s.alpha ?? 1; data[o++] = (s.bright ?? 1)*light; data[o++] = s.soulTint ? -2 : s.face && s.ozSepia ? -s.ozSepia : (s.kind || 0);
          data[o++] = clip[0]; data[o++] = clip[1]; data[o++] = clip[2]; data[o++] = clip[3] || 0;
          data[o++] = s.pixelX ?? (s.dv || 0); data[o++] = s.pixelY ?? (s.house || 0);
        }
        n++;
      }
      if (n) {
        const emotes=faces.current;
        emotes.flushMips();
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(spriteProg);
        gl.uniformMatrix4fv(spriteProg.loc.vp,false,vp.elements);
        gl.uniform1i(spriteProg.loc.uAtlas, 0);
        gl.uniform1f(spriteProg.loc.cool,cool);
        {const k=hallQuake.quake.value?1-hallQuake.quakePower.value.y:0,r=hallQuake.quakeRed.value,d=1-.42*hallQuake.quakeNight.value;gl.uniform3f(spriteProg.loc.uLit,dusk.value*(1-k+k*d*(.33+.08*r)),dusk.value*(1-k+k*d*(.315+.02*r)),dusk.value*(1-k+k*d*(.33+.005*r)));
          const lights=torchArrays(hallQuake);gl.uniform4f(spriteProg.loc.uNear,k*dusk.value,hallQuake.quakeFire.value,hallQuake.quakeTime.value,hallQuake.quakeHallway.value);gl.uniform4fv(spriteProg.loc['torchA[0]'],lights[0]);gl.uniform4fv(spriteProg.loc['torchB[0]'],lights[1]);}
        gl.bindVertexArray(spriteVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, spriteBuf);
        gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, o), gl.STREAM_DRAW);
        // one draw per run of sprites that share a picture (the atlas, or a sprite's own texture)
        gl.activeTexture(gl.TEXTURE0);
        let from = 0, cur;
        for (let i = 0; i <= n; i++) {
          const t = i < n ? (sprites[i].tex?.ready ? sprites[i].tex.tex : emotes.tex) : null;
          if (i && t !== cur) { gl.bindTexture(gl.TEXTURE_2D, cur); gl.drawArrays(gl.TRIANGLES, from * 6, (i - from) * 6); from = i; stats.draws++; }
          cur = t;
        }
      }
      gl.bindVertexArray(null);
      if(hallTorches.length&&hallQuake.quake.value)(torches??=torchPass(gl))(hallTorches,view.multiplyMatrices(camera.matrixWorldInverse,root.matrixWorld),camera.projectionMatrix,hallQuake.quakeTime.value,dusk.value*Math.min(1,light)*(1-hallQuake.quakePower.value.y*.8));
      stats.sprites=n;
      renderer.resetState();
    }
    renderer.resetState();
    return {draw,cover,faces,get emotes(){return faces.current;},texture,stats};
}
