// Original five-column lettering. Each number is a row of pixels, MSB on the left.
const letters={
 R:[30,17,17,30,20,18,17],a:[0,0,14,1,15,17,15],e:[0,0,14,17,31,16,14],
 g:[0,0,15,17,17,17,15,1,14],h:[16,16,30,17,17,17,17],i:[4,0,12,4,4,4,14],
 l:[12,4,4,4,4,4,14],n:[0,0,30,17,17,17,17],o:[0,0,14,17,17,17,14],
 q:[0,0,13,19,17,17,15,1,1],r:[0,0,22,25,16,16,16],s:[0,0,15,16,14,1,30],
 u:[0,0,17,17,17,17,15],w:[0,0,17,17,21,21,10],y:[0,0,17,17,17,17,15,1,14],' ':[]
};

function oakSign(T){
 const canvas=document.createElement('canvas');canvas.width=64;canvas.height=30;
 const g=canvas.getContext('2d');
 function paint(color,x,y,w=1,h=1){g.fillStyle=color;g.fillRect(x,y,w,h)}
 let seed=9;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 paint('#482211',0,0,64,30);
 for(const y of [1,15]){
  paint('#df9c54',1,y,62,13);
  for(let j=0;j<50;j++)paint(j%3?'#93422229':'#fff0aa45',1+Math.floor(54*random()),y+Math.floor(random()*13),2+Math.floor(7*random()));
  paint('#ffc879',1,y,62);paint('#ab5d2e',1,y+12,62);
 }
 for(let x=1;x<63;x++)paint('#492018ad',x,29-Math.floor(4*random()**2),1,1);
 for(const x of [2,60])for(const y of [3,23]){
  paint('#713713',x,y,2,3);paint('#423235',x,y,2,2);paint('#b48d72',x,y)
 }
 function line(str,y){
  let x=Math.round((65-str.length*6)/2);
  for(const c of str){
   letters[c].forEach((row,j)=>{
    for(let i=0;i<5;i++)if(row&(16>>i))paint('#21100e',x+i,y+j)
   });
   x+=6
  }
 }
 line('ningguanq',3);line('Rooyal',16);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 map.minFilter=map.magFilter=T.NearestFilter;map.generateMipmaps=false;
 return map
}

export function decorateCave({T,cave,lavaLine,tile,skin}){
 const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry();
 const board=new T.MeshBasicMaterial({color:0x52230d});
 const wood=new T.Mesh(cube,board);
 wood.position.set(1.45,lavaLine+1.43,-5.91);
 wood.scale.set(2.4,1.125,.16);cave.add(wood);
 const sign=new T.MeshBasicMaterial({map:oakSign(T)});
 const face=new T.Mesh(plane,sign);face.position.z=.505;wood.add(face);
 const ore=new T.MeshBasicMaterial({map:tile('ore')});
 for(const [x,y] of [[-4.5,1.45],[-4.5,2.45],[-5.5,2.45],[4.5,1.45],[5.5,1.45],[5.5,2.45]]){
  const inclusion=new T.Mesh(plane,ore);inclusion.position.set(x,lavaLine+y,-5.988);cave.add(inclusion)
 }

 // Map the supplied front-view skin onto a 32-unit block figure.
 const rock=new T.Mesh(cube,new T.MeshBasicMaterial({map:tile('rock')}));
 rock.position.set(-4.43,lavaLine+.27,-4.64);rock.scale.set(1.1,.74,1.1);cave.add(rock);
 const figure=new T.Group();
 figure.position.set(-4.43,lavaLine+.64,-4.64);
 figure.rotation.y=.56;figure.scale.setScalar(.055);cave.add(figure);
 const map=new T.Texture(skin);map.colorSpace=T.SRGBColorSpace;
 map.magFilter=map.minFilter=T.NearestFilter;map.generateMipmaps=false;map.needsUpdate=true;
 const body=new T.MeshBasicMaterial({map,vertexColors:true});
 function part(x,y,w,h,depth,front,side=front,top=side){
  const geometry=new T.BoxGeometry(w,h,depth);
  const uv=geometry.attributes.uv,colors=[];
  for(let i=0;i<uv.count;i++){
   const face=Math.floor(i/4);
   const [l,t,r,b]=[side,side,top,top,front,side][face];
   uv.setXY(i,(l+(r-l)*uv.getX(i))/skin.width,1-(b+(t-b)*uv.getY(i))/skin.height);
   const shade=[.48,.6,.42,.65,1,.52][face];
   colors.push(shade,shade,shade)
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const mesh=new T.Mesh(geometry,body);mesh.position.set(x,y,0);figure.add(mesh);
  return mesh
 }
 const hair=[52,10,146,30];
 const head=part(0,28,8,8,8,[49,9,149,108],hair,hair);
 head.rotation.y=.18;
 part(0,18,8,12,4,[50,109,146,253],[52,110,65,227]);
 for(const dir of [-1,1]){
  const arm=part(dir*6.28,18,4,12,4,dir<0?[1,109,48,254]:[148,109,194,254]);
  arm.rotation.z=dir*.045;
  part(dir*2,6,4,12,4,dir<0?[50,255,97,399]:[98,255,146,399]);
 }
 const white=new T.MeshBasicMaterial({color:0xffffff});
 for(const x of [-2,2]){
  const eye=new T.Mesh(plane,white);eye.position.set(x,-.5,4.02);
  eye.scale.set(2,1,1);head.add(eye)
 }

 // One batch for the whole pool. Keep the bubbles beyond the foreground and
 // carry sparks up the margins so they never float across the names.
 const vents=[[-3.7,-3.9],[1.5,-3.4],[-1.22,-2.5],[3.5,-4.4],[-2.1,-2],[.1,-4.3],[2.1,-2.25]];
 const sparks=32;
 const pixels=new T.InstancedMesh(cube,new T.MeshBasicMaterial(),sparks+vents.length*3);
 pixels.frustumCulled=false;
 const matrix=new T.Matrix4(),color=new T.Color();
 cave.add(pixels);
 function pixel(i,x,y,z,w,h,r,g,b){
  matrix.makeScale(w,h,w).setPosition(x,lavaLine+y,z);
  pixels.setMatrixAt(i,matrix);pixels.setColorAt(i,color.setRGB(r,g,b))
 }
 function update(t,flicker){
  body.color.setRGB(.42,.32,.30).multiplyScalar(flicker);
  rock.material.color.setRGB(.39,.15,.085).multiplyScalar(flicker);
  sign.color.setRGB(.94,.78,.63).multiplyScalar(flicker);
  ore.color.setRGB(.42,.137,.064).multiplyScalar(flicker);
  if(!cave.visible)return;
  for(let i=0;i<sparks;i++){
   const p=(t*(.34+.045*(i%5))+i*.618)%1,wing=i%2?-1:1;
   const x=wing*(2.55+.82*Math.sin(i*41)+.18*Math.sin(8*p+i));
   const size=(.024+.008*(i%4))*Math.sin(Math.PI*p)**.5;
   pixel(i,x,.02+p*(.84+(i%7)*.21),-2.85-.95*Math.sin(i*26),size,size,1.9,.8-.65*p,.042)
  }
  for(let i=0;i<vents.length;i++){
   const [x,z]=vents[i],k=sparks+i*3;
   const phase=(t*(.58+i*.031)+i*.43)%1;
   const radius=(.18+.04*(i%3))*Math.sin(Math.PI*Math.min(1,phase*2.4));
   pixel(k,x,-.014,z,radius,.035+radius*.45,1,.23,.024);
   pixel(k+1,x,radius*.22-.008,z,radius*.62,radius*.27,1.65,.72,.092);
   const pop=Math.max(0,1-((phase-.445)/.11)**2);
   pixel(k+2,x+.04,pop*.21,z,.066*pop,.08*pop,1.8,.59,.065)
  }
  pixels.instanceMatrix.needsUpdate=pixels.instanceColor.needsUpdate=true
 }
 update(0,1);
 return update
}
