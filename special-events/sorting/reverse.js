// The auditorium is normally viewed from its open back. Complete the reverse angle
// during the ceremony with the same dark fabric, brass strips and house lights.
export function reverseAngle(T,win,model){
 const canvas=win.document.createElement('canvas');canvas.width=2048;canvas.height=768;
 const c=canvas.getContext('2d');
 const paint=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const beam=(x,y,r,strength)=>{
   const shade=c.createRadialGradient(x,y,0,x,y,r);
   shade.addColorStop(0,'rgba(255,167,74,'+strength+')');shade.addColorStop(1,'rgba(183,51,9,0)');
   paint(shade,x-r,y-r,2*r,2*r);
 };
 paint('#190c0a',0,0,2048,768);
 for(let j=0;j<16;j++){
   const x=128*j;
   paint('#4b1318',x+5,0,119,601);
   for(let k=0;k<119;k++){
     paint('rgba(12,0,6,'+(.36+.16*Math.cos(k*.47)+.08*Math.cos(k*.11))+')',x+5+k,0,1,601);
   }
   paint('#633725',x,0,2,601);
   if(j%2&&j!==7&&j!==9){
     beam(x,351,193,.34);beam(x,366,47,.58);
     paint('#9b6646',x-8,326,16,71);
     paint('#ffdfb2',x-5,330,10,62);
   }
 }
 for(const y of [210,219,522,534,600])paint('#815436',0,y,2048,3);
 // Projection booth with a recessed lens behind smoked glass.
 paint('#241718',829,247,390,187);paint('#07060b',842,260,364,155);
 for(let j=0;j<3;j++){
   const x=851+117*j;
   paint('#201e26',x,267,110,139);paint('#0e0b10',x+3,271,104,132);
   paint('#473432',x,396,111,6);
 }
 beam(1024,334,62,.36);beam(1024,334,13,1);
 for(let j=0;j<8;j++)for(let k=0;k<=96;k++){
   const x=j*256+k*256/96,y=441+53*Math.sin(k*Math.PI/96);
   paint(k%2?'#182a20':'#1d271b',x-6,y-8+Math.sin(k*3.4)*5,12,16);
   if(k%5===0){beam(x,y,12,.63);paint('#ffdf98',x-2,y-2,4,4)}
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const wall=new T.Mesh(new T.PlaneGeometry(22,8.25),new T.MeshBasicMaterial({map}));
 wall.rotation.y=Math.PI;wall.position.set(9.3,4.125,15.8);model.add(wall);
 return wall;
}
