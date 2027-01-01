// The audience model is a cutaway. Two walls and the ceiling behind a
// reverse angle would otherwise show the black outside of the auditorium.
// Fill only the missing surfaces, one centimetre behind the perimeter.
// The grain and the warm pools are baked into one repeating panel.
export function addReverseWalls(T,group) {
  const panel=document.createElement('canvas');
  panel.width=1024;panel.height=1536;
  const c=panel.getContext('2d');
  const w=panel.width,h=panel.height;
  let seed=13841;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rect=(colour,x,y,a,b)=>{c.fillStyle=colour;c.fillRect(x,y,a,b)};
  function pool(x,y,r,gold){
    const g=c.createRadialGradient(x,y,4,x,y,r);
    g.addColorStop(0,gold);
    g.addColorStop(.2,'rgba(239,157,93,.15)');
    g.addColorStop(.58,'rgba(198,107,71,.068)');
    g.addColorStop(1,'rgba(174,88,56,0)');
    rect(g,x-r,y-r,r*2,r*2);
  }
  rect('#130f13',0,0,w,h);
  for(let x=0;x<w;x+=16) {
    rect('#2b1919',x+1,0,14,h);
    rect('#402524',x+1,0,2,h);
    rect('#351c19',x+5,0,5,h);
    for(let i=0;i<64;i++)
      rect('rgba(0,0,0,'+(.13*rand())+')',x+2+rand()*10,rand()*h,1,rand()*190);
  }
  for(let x=0;x<w;x+=256){
    rect('#130e10',x,0,8,h);
    rect('#704028',x+1,0,1,h);
    rect('#35221c',x+4,0,2,h);
  }
  for(const y of [58,697,710,1250]){
    rect('#120f13',0,y,w,12);rect('#794730',0,y+1,w,2);rect('#2e1814',0,y+5,w,3);
  }
  rect('#220d12',0,726,w,512);
  for(let x=0;x<w;x+=64){
    const g=c.createLinearGradient(x,0,x+64,0);
    g.addColorStop(0,'#1e0a10');g.addColorStop(.32,'#43131b');
    g.addColorStop(.71,'#32131b');g.addColorStop(1,'#1e0a10');
    rect(g,x,726,64,512);
  }
  const grain=document.createElement('canvas');
  grain.width=grain.height=256;
  const gc=grain.getContext('2d');
  gc.fillStyle='rgba(201,140,102,.054)';
  for(let i=0;i<2800;i++)gc.fillRect(rand()*256,rand()*256,1,rand()*3);
  rect(c.createPattern(grain,'repeat'),0,0,w,h);
  pool(512,567,506,'rgba(250,160,107,.62)');
  pool(512,653,259,'rgba(255,182,95,.35)');
  rect('#1d1010',486,496,52,150);
  rect('#87472c',490,493,44,144);
  rect('#241216',493,494,38,142);
  for(const y of [486,635]){
    rect('#281611',478,y,68,13);
    rect('#b58354',478,y,68,3);
  }
  const g=c.createLinearGradient(499,0,525,0);
  g.addColorStop(0,'#bb6c35');g.addColorStop(.5,'#fff6b3');g.addColorStop(1,'#c66f39');
  rect(g,499,500,26,132);
  pool(512,570,151,'rgba(252,193,119,.49)');
  const texture=new T.CanvasTexture(panel);
  texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=T.RepeatWrapping;
  texture.anisotropy=4;
  const wall=new T.MeshBasicMaterial({map:texture});
  function plane(width,yaw,x,z){
    const geometry=new T.PlaneGeometry(width,6.86);
    const uv=geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*width/4.4+.18);
    const mesh=new T.Mesh(geometry,wall);
    mesh.name='Reverse angle • timber and sound baffling';
    mesh.rotation.y=yaw;
    mesh.position.set(x,3.43,z);
    group.add(mesh);
  }
  plane(17.56,Math.PI,8.75,14.911);
  plane(14.96,-Math.PI/2,17.511,7.45);
  const ceiling=new T.Mesh(new T.PlaneGeometry(17.56,14.96),new T.MeshBasicMaterial({color:0x130f13}));
  ceiling.position.set(8.75,6.85,7.45);ceiling.rotation.x=Math.PI/2;
  ceiling.name='Reverse angle • ceiling';
  group.add(ceiling);
  return texture;
}
