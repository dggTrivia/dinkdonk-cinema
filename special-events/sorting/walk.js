// Shared clock for the walking pose and the instant each foot lands.
const clamp=x=>Math.max(0,Math.min(1,x));
export function walkCycle(u,distance){
 const returning=u>=19.8;
 const t=clamp(returning?(u-19.8)/5.06:(u-.28)/5.5);
 // Ease into and out of a steady stride.
 const r=.105;
 const p=(t<r?t*t/(2*r):t>1-r?1-r-(1-t)**2/(2*r):t-r/2)/(1-r);
 const progress=returning?1-p:p;
 const steps=Math.round(Math.min(15,Math.max(9,distance/1.08)))-(returning?1:0);
 const beat=p*steps,index=Math.floor(beat),age=beat-index;
 const weight=Math.min(1,beat*1.5,(steps-beat)*1.5);
 const shift=Math.sin(Math.PI*beat);
 const lift=(.032+.009*Math.cos(index*Math.PI))*Math.sin(age*Math.PI)**2;
 const seat=clamp(1-(1-progress)*distance/.88);
 return {progress,index,returning,contact:index>0&&index<steps&&age<.36,
  weight:.62+.32*weight+.06*Math.cos(index*Math.PI),
  lift:lift*weight+.072*Math.sin(Math.PI*seat)**2,
  sway:.033*shift*weight,roll:.051*shift*weight*(returning?-1:1)};
}
