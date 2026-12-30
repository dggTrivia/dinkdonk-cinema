// Four simulated feeds. No camera recording or history needed.
export function replayWall(g,t,face,operator,seat,nick,spy){
 const smooth=(a,b)=>{const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x)};
 const box=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
 function type(s,x,y,n,color='#faf6da',max=550){
  g.fillStyle=color;g.font='bold '+n+'px monospace';g.fillText(s,x,y,max)
 }
 const portrait=(img,x,y,w,angle=0)=>{
  g.save();g.translate(x,y);g.rotate(angle);g.drawImage(img,-w/2,-w/2,w,w);g.restore()
 };
 g.save();g.scale(1.2,704/720);
 box(0,0,1280,720,'#080e17');
 type('04   /   SUBJECT   '+nick.toUpperCase(),32,41,25,'#cde9ff',760);
 type(t<7.7?'ISO REPLAY    +    LIVE':'SIGNAL INTERRUPTED',908,40,21,t<7.7?'#6aedc7':'#ffa873');
 for(let i=0;i<4;i++){
  const x=28+i%2*620,y=65+Math.floor(i/2)*318;
  const active=t>=i*1.65&&t<(i+1)*1.65,off=t>7.65+i*.08;
  g.save();g.translate(x,y);
  box(-4,-4,609,310,off?'#33445c':active?'#f3cf74':'#243346');
  g.beginPath();g.rect(0,0,601,302);g.clip();
  box(0,0,601,302,'#101521');
  if(off){
   ['#dfdfdb','#dbc747','#54c6c6','#62ac68','#ba659b','#c64542','#496cac'].forEach((col,j)=>box(j*86,0,86,229,col));
   box(0,230,120,30,'#29436a');box(120,230,120,30,'#e0e8eb');box(240,230,120,30,'#402754');
   type('STANDBY',246,288,20)
  }else{
   if(i===0){
    box(0,0,601,302,'#26354f');box(0,163,601,140,'#4c4b63');
    for(let j=0;j<8;j++)box(0,160+j*j*2,601,2,'#272e42');
    for(let j=0;j<3;j++){box(52+j*174,39,158,136,'#b49168');box(58+j*174,45,146,130,'#172433');box(63+j*174,51,133,112,'#335469');box(169+j*174,110,14,5,'#d9b873')}
    box(44,8,522,42,'#782d45');type('C I N E M A',213,40,27);
    for(let j=0;j<8;j++)for(const x of [57,422])box(x+18*j,26,7,7,'#ffe8a6');
    portrait(face,270+187*smooth(0,4),139+50*smooth(0,4)-11*Math.abs(Math.sin(t*5)),99+66*smooth(0,4));
   }else if(i===1){
    box(0,0,601,302,'#412437');box(0,165,601,138,'#976347');
    for(let j=0;j<3;j++){
     box(18+192*j,13,179,78,'#101b2c');type(['POPCORN','SODA','CANDY'][j],47+192*j,47,22,'#ffce87');
     for(let k=0;k<3;k++)box(48+192*j,57+k*8,89+11*k,3,'#657185')
    }
    box(0,151,601,14,'#ffc475');box(0,166,601,9,'#712f31');
    portrait(face,370-87*smooth(1.4,3),190-9*Math.sin(4*t),169,.11*Math.sin(t*3));
    box(137,144,74,87,'#ffe8af');for(let j=0;j<4;j++)box(138+19*j,144,10,87,'#c5443e');
    for(let j=0;j<18;j++){g.beginPath();g.arc(141+j*4,140-13*Math.abs(Math.sin(j*.65)),10,0,7);g.fillStyle='#ffe097';g.fill()}
   }else if(i===2){
    g.drawImage(spy,0,0,601,338);
   }else{
    box(0,0,601,302,'#18273c');
    for(let j=0;j<7;j++){
     box(j*91,12,80,180,'#0b1220');
     for(let k=0;k<12;k++)box(10+j*91,20+k*13,44,4,(j+k+Math.floor(t*4))%5?'#283857':'#73dbd1')
    }
    box(0,198,601,110,'#344056');
    portrait(face,273,159-15*smooth(4,5.6),179+28*smooth(4,5.6),-.17*smooth(5.6,6.2));
    const shift=smooth(5.2,6)-smooth(6.75,7.56);
    portrait(operator,690-214*shift,146-16*shift,152,-.32*shift);
    box(0,224,601,48,'#131c2b');
    for(let j=0;j<19;j++)box(24+j*30,231,19,8,j%4?'#508498':'#ef5160')
   }
   for(let k=0;k<270;k+=4)box(0,k,601,1,'#03081742');
   box(0,260,601,42,'#060c16');type('CAM 0'+(i+1),15,289,23,'#8dc8db');
   type(['LOBBY ARRIVAL','CONCESSIONS','SEAT '+seat,'LIVE'][i],143,289,23,i===3?'#ff7180':'#f3f3ea');
   if(i===3&&t%1<.65)box(564,274,14,14,'#ff324e');
  }
  g.restore()
 }
 g.restore()
}