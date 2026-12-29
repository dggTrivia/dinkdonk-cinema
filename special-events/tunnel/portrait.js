// Portrait coordinates are evaluated at the camera shutter's start, centre and end.
// The background and foreground holdouts are shared by every guest.

  const vertex = `#version 300 es
  void main(){
    vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2);
    gl_Position=vec4(2.*p-1.,0.,1.);
  }`;
  const fragment = `#version 300 es
  precision highp float;
  precision highp sampler3D;
  uniform sampler2D plate, atlas, holdout;
  uniform sampler3D viewLUT, undoLUT;
  uniform mat3 startUV, midUV, endUV;
  uniform vec3 light[6];
  uniform vec4 cell;
  uniform float exposure;
  uniform float aspect;
  out vec4 outputColor;
  vec2 uvAt(mat3 m,vec2 p){
    vec3 q=m*vec3(p,1.);
    return q.xy/q.z;
  }
  void main(){
    vec2 p=vec2(gl_FragCoord.x,536.-gl_FragCoord.y);
    vec3 bg=texture(plate,p/vec2(textureSize(plate,0))).rgb;
    outputColor=vec4(bg,1.);
    vec2 m=uvAt(midUV,p);
    if(any(greaterThan(abs(m-.5),vec2(.72,.64))))return;
    vec2 d=m-.5;
    vec3 irradiance=light[0]+light[1]*d.x+light[2]*d.y+light[3]*d.x*d.y+light[4]*d.x*d.x+light[5]*d.y*d.y;
    vec2 a=uvAt(startUV,p), b=uvAt(endUV,p);
    // Integrate a pixel footprint as well as shutter motion, including the
    // hard bottom edge that some square emotes have in the source atlas.
    vec2 dx=uvAt(midUV,p+vec2(1.,0.))-m;
    vec2 dy=uvAt(midUV,p+vec2(0.,1.))-m;
    vec4 rgba=vec4(0.);
    for(int i=0;i<9;++i){
      float t=(float(i)+.5)/9.;
      vec2 uv=mix(a,b,t)+4.*t*(1.-t)*(m-.5*(a+b));
      vec2 jitter=vec2(mod(float(i)*4.,9.),mod(float(i)*7.,9.))/8.-.5;
      uv+=1.25*(dx*jitter.x+dy*jitter.y);
      vec2 pos=(uv-.5)/vec2(aspect,1.)+.5;
      if(any(greaterThan(abs(pos-.5),vec2(.5))))continue;
      vec4 src=texture(atlas,cell.xy+cell.zw*pos);
      rgba+=vec4(src.rgb*src.a,src.a)/9.;
    }
    if(rgba.a<.001)return;
    vec2 h=clamp((m-.5)/vec2(1.2,1.)+.5,vec2(.002),vec2(.998));
    float visible=1.-texture(holdout,h).r;
    vec3 rgb=max(vec3(0.),rgba.rgb/rgba.a*irradiance*exposure);
    // Recover approximate scene radiance before blending the translucent
    // flakes. Avoid a second tone-map of the fully transparent background.
    vec3 under=texture(undoLUT,(bg*47.+.5)/48.).rgb;
    vec3 radiance=mix(12.*under*under,rgb,min(rgba.a,1.));
    vec3 graded=texture(viewLUT,(clamp(sqrt(radiance/3.),0.,1.)*47.+.5)/48.).rgb;
    outputColor=vec4(mix(bg,graded,visible),1.);
  }`;
  function inverse(quad) {
    // Weight projected positions by camera depth before recovering the two
    // planar basis vectors. The common determinant cancels in the UV divide.
    const [bl,,tr,tl]=quad.map(([x,y,z])=>[x*z,y*z,z]);
    const diff=(a,b)=>a.map((v,i)=>v-b[i]);
    const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
    const u=diff(tr,tl),v=diff(bl,tl);
    const rows=[cross(v,tl),cross(tl,u),cross(u,v)];
    return [0,1,2].flatMap(i=>rows.map(r=>r[i]));
  }
  // Full-length event. Only the active guest owns a GPU texture and only
  // the current frame of the losslessly compressed holdouts is expanded.
  export async function openTunnelPortrait(canvas,signal,url) {
    const resource=async file=>{
      const response=await fetch(url(file),{signal});
      if(!response.ok)throw Error('Could not load '+file+' ('+response.status+')');
      return file.endsWith('.json')?response.json():response.arrayBuffer();
    };
    const image=async name=>{
      const data=await resource(encodeURIComponent(name)+'.png');
      signal.throwIfAborted();
      return createImageBitmap(new Blob([data],{type:'image/png'}),{
        premultiplyAlpha:'none',colorSpaceConversion:'none'
      });
    };
    const [frames,lighting,cast,lut,undo,maskData]=await Promise.all(
      ['track.json','lighting.json','cast.json','agx.bin','inverse.bin','masks.bin'].map(resource));
    signal.throwIfAborted();
    if(frames.length!==1056 || lighting.length!==1056 || lut.byteLength!==331776 ||
       undo.byteLength!==663552) throw Error('Incomplete hallway data.');
    const offsets=new Uint32Array(maskData,0,1057);
    const spans=new DataView(maskData);
    if(offsets[0]!==1057*4 || offsets[1056]!==maskData.byteLength ||
       offsets.some((v,i)=>i>0&&(v<offsets[i-1]||(v-offsets[i-1])%5)))throw Error('Invalid foreground masks.');
    const coverage=new Uint8Array(256*256);
    const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:false});
    if(!gl)throw Error('The corridor needs WebGL 2.');
    const program=gl.createProgram();
    const textures=[];
    let disposed=false, generation=0, guest=null;
    function dispose(){
      if(disposed)return;
      disposed=true;
      generation++;
      signal.removeEventListener('abort',dispose);
      textures.forEach(t=>gl.deleteTexture(t));
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    signal.addEventListener('abort',dispose,{once:true});
    try {
      for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const shader=gl.createShader(type);
        gl.shaderSource(shader,source);gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program,shader);gl.deleteShader(shader);
      }
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      const loc=name=>gl.getUniformLocation(program,name);
      function texture(unit,target=gl.TEXTURE_2D){
        gl.activeTexture(gl.TEXTURE0+unit);
        const obj=gl.createTexture();textures.push(obj);gl.bindTexture(target,obj);
        for(const attr of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(target,attr,gl.LINEAR);
        for(const attr of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(target,attr,gl.CLAMP_TO_EDGE);
      }
      ['plate','atlas','holdout','viewLUT','undoLUT'].forEach((name,i)=>gl.uniform1i(loc(name),i));
      texture(0);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,1280,536);
      texture(1);
      texture(2);gl.texStorage2D(gl.TEXTURE_2D,1,gl.R8,256,256);
      texture(3,gl.TEXTURE_3D);
      gl.texImage3D(gl.TEXTURE_3D,0,gl.RGB8,48,48,48,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array(lut));
      texture(4,gl.TEXTURE_3D);
      gl.texImage3D(gl.TEXTURE_3D,0,gl.RGB16F,48,48,48,0,gl.RGB,gl.HALF_FLOAT,new Uint16Array(undo));
      const transforms=frames.map(row=>[row.early,row.quad,row.late].map(inverse));
      const matrices=['startUV','midUV','endUV'].map(loc);
      const field=loc('light[0]'),cell=loc('cell'),aspect=loc('aspect'),exposure=loc('exposure');
      async function choose(name) {
        if(!Object.hasOwn(cast,name))throw Error('Guest is not in the tunnel cast.');
        const token=++generation,c=cast[name];
        const atlas=await image(name);
        try {
          if(disposed||generation!==token)return false;
          if(atlas.width!==c.w*c.cols||atlas.height!==c.h*Math.ceil(c.delays.length/c.cols))throw Error('Atlas layout mismatch for '+name);
          // Keep short GIF delays in step with the room renderer.
          const delays=c.delays.map(ms=>c.gif && ms<=10 ? 100 : ms);
          const duration=delays.reduce((a,b)=>a+b,0);
          const indices=frames.map(({f,idx})=>{
            if(name==='CHILLS')return idx;
            let time=(((f-193)*1000/24)%duration+duration)%duration;
            return Math.max(0,delays.findIndex(delay=>(time-=delay)<0));
          });
          const cells=c.delays.map((_,i)=>[(i%c.cols*c.w+1)/atlas.width,(Math.floor(i/c.cols)*c.h+1)/atlas.height,(c.w-2)/atlas.width,(c.h-2)/atlas.height]);
          gl.activeTexture(gl.TEXTURE1);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
          if(gl.getError()!==gl.NO_ERROR)throw Error('Failed to prepare 4× portrait textures.');
          guest={name,indices,cells,aspect:c.w/c.h};
          canvas.dataset.guest=name;
          return true;
        } finally {atlas.close();}
      }
      // Warm the private renderer using a transparent pixel. No cast at preload.
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
      guest={indices:[0],cells:[[0,0,1,1]],aspect:1};
      signal.throwIfAborted();
      const draw=(video,index)=>{
        if(disposed)return;
        if(gl.isContextLost())throw Error('Portrait rendering context lost.');
        const i=Math.max(0,Math.min(index,1055));
        gl.viewport(0,0,1280,536);
        gl.activeTexture(gl.TEXTURE0);
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,video);
        coverage.fill(0);
        for(let p=offsets[i];p<offsets[i+1];p+=5){
          coverage.fill(spans.getUint8(p+4),spans.getUint16(p,true),spans.getUint16(p+2,true)+1);
        }
        gl.activeTexture(gl.TEXTURE2);
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,256,256,gl.RED,gl.UNSIGNED_BYTE,coverage);
        matrices.forEach((loc,k)=>gl.uniformMatrix3fv(loc,false,transforms[i][k]));
        gl.uniform3fv(field,lighting[i]);
        gl.uniform4fv(cell,guest.cells[guest.indices[i]]);
        gl.uniform1f(aspect,guest.aspect);
        gl.uniform1f(exposure,Math.pow(2,frames[i].exposure+.85));
        gl.drawArrays(gl.TRIANGLES,0,3);
        canvas.dataset.frame=String(i);
      };
      return {draw,choose,dispose};
    } catch(e){ dispose();throw e; }
  };
