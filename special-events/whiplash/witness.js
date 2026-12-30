// Reinforce the eyes and mouth on the two small 4× witness textures.
// Work in source coordinates and retain the original silhouette and palette.
export function inkWitness(actor,name){
  const c=actor.ctx;
  const paint=(path,fill,stroke='#30190d',w=1.4)=>{
    const p=new Path2D(path);
    if(fill){c.fillStyle=fill;c.fill(p);}
    c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p);
  };
  function dot(x,y,rx,ry,fill){
    c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
  }
  c.save();
  c.scale(4,4);
  c.lineCap='round';c.lineJoin='round';
  c.globalCompositeOperation='source-atop';
  if(name==='REE'){
    paint('M65 21 Q68 10 85 23 L91 32 Q81 24 66 24Z','#938c80','#663b23',1.7);
    paint('M104 29 Q110 15 121 16 L123 23 Q111 24 104 32Z','#938c80','#663b23',1.7);
    dot(78,38,6,7,'#713b25');dot(79,37,4.6,5.9,'#fff4d8');dot(80,35,1.9,2.4,'#fff');
    dot(109,38,5,6,'#713b25');dot(109,37,3.8,5.1,'#fff4d8');dot(110,35,1.7,2,'#fff');
    paint('M34 80 C24 59 34 40 57 45 C87 51 77 54 117 46 Q125 45 125 52 C121 69 90 56 88 64 Q89 78 97 83 Q87 95 56 88 Q39 93 34 80Z','#ab1f22','#662115',1.9);
    paint('M41 76 C32 56 51 49 67 56 Q92 64 117 53 C110 62 83 56 82 64 L87 79 Q60 72 53 85 Q45 85 41 76Z','#401911');
    paint('M85 69 C98 45 116 79 131 60 C124 90 99 61 89 77Z','#a21c22','#6e1e16');
    paint('M58 91 C72 71 91 76 104 83 L112 97 L96 108 Q83 100 64 103Z','#9e551e','#5f3116',2);
    paint('M102 85 L107 82 L117 96 L112 100Z','#e8c6a0','#69391c');
  }else{
    const crown=c.createLinearGradient(52,17,102,47);
    crown.addColorStop(0,'#ceb475');crown.addColorStop(1,'#868048');
    paint('M39 44 Q33 18 50 17 Q47 6 67 3 Q86 6 89 10 Q110 9 115 34 L103 46 L62 43Z',crown,'#433416',1.8);
    paint('M38 50 Q44 18 69 21 L94 42 Q84 67 38 50Z','#efe9c4','#352713',2);
    paint('M84 41 Q93 25 107 33 L120 46 Q105 58 84 50Z','#dfdfb6','#312a15',2);
    dot(73,37,11,13,'#181409');dot(107,41,7,8,'#181409');
    dot(76,31,2,2.4,'#fff5d6');dot(109,37,1.6,1.8,'#fff5d6');
    paint('M39 48 Q52 11 69 21 L85 28 L92 40 Q67 21 39 48Z','#685927','#2e2414',1.6);
    paint('M38 59 Q51 65 66 62 M95 55 L111 54',null,'#28300f',2.4);
    paint('M30 79 C44 62 81 67 116 74 L112 87 Q73 82 64 95 C55 104 26 93 30 79Z','#764023','#281609',2);
    paint('M34 78 Q52 70 111 78 Q84 78 61 89 Q37 92 34 78Z','#221008','#321508',1.2);
  }
  c.restore();
}
