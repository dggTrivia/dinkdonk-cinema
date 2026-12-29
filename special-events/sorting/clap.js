// Three measured contacts. Both palms follow their respective elbow arcs.
export const beats=[1.6,2.17,2.81];
const ease=(t,a,b)=>{const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x)};
export function applauseRig(T,at){
 const forward=new T.Vector3(0,0,1),aim=new T.Vector3(),q=new T.Quaternion(),euler=new T.Euler();
 const arms=[-1,1].map(s=>{
   const side=s<0?'L':'R';
   return {s,fore:at('ClapSleeve'+side),hand:at('ClapPalm'+side)};
 });
 return time=>{
   const lift=ease(time,.48,1.35)*(1-ease(time,3.17,4.03));
   let press=0;
   for(const b of beats)press+=ease(time,b-.197,b)*(1-ease(time,b+.036,b+.285));
   for(const {s,fore,hand} of arms){
     const high=s>0;
     // Keep the lower palm steady. The upper wrist falls faster than it rises.
     const dy=-.006+lift*(high?.202:.069)+(high?-.084:.002)*press;
     const dx=-s*(.092+.069*lift+.009*press);
     aim.set(dx,dy,Math.sqrt(.266**2-dy*dy-dx*dx)).normalize();
     fore.quaternion.setFromUnitVectors(forward,aim);
     euler.set(.075-.079*lift,-s*(.61+.82*lift),high?-.06*lift:2.99*lift,'YXZ');
     hand.quaternion.copy(fore.quaternion).invert().multiply(q.setFromEuler(euler));
   }
   at('Head1').rotation.x+=.039*lift+.03*press;
 };
}
