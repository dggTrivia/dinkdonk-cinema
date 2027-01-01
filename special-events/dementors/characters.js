import {createProps} from './character-props.js';
import {makeBreath} from './breath.js';

const UNIT = Math.sqrt(5400);

function pose(face, roll, lift, aspect, layout) {
  if (!face || Math.abs(roll)+Math.abs(lift)+Math.abs(aspect)<.0001) return;
  const [, , , x, floor] = face.anchor;
  const y=(face.quad[0][1]+face.quad[2][1]+2*floor)/4;
  const cs=Math.cos(roll),sn=Math.sin(roll),r=lift*UNIT*layout.camera.k;
  face.quad=face.quad.map(([px,py])=>{
    const dx=(px-x)*(1-aspect*.62),dy=(py-y)*(1+aspect);
    return [x+dx*cs-dy*sn,y+dx*sn+dy*cs-r];
  });
}

export function createCharacters({T,stage,win,signal}) {
  const props=createProps({T,stage,win,signal});
  const main=makeBreath(T,stage,0);
  const trailing=makeBreath(T,stage,3.5);
  const source=new T.Vector3(),ghost=new T.Vector3(),mouth=new T.Vector3();
  const smooth=T.MathUtils.smoothstep;

  function frame(t,c,s) {
    const step=(a,b)=>smooth(t,a,b);
    const victim=s.sprites.find(o=>o.actorKey===c.cast[0].key&&o.face);
    const caster=s.sprites.find(o=>o.actorKey===c.cast[1].key&&o.face);
    const pull=step(44.25,53)*(1-step(90.4,93));
    const letGo=step(86.96,87.28);
    const look=step(60,62.25)*(1-step(64.85,65.35));
    const cue=step(66.4,69.4)*(1-step(76.6,80));
    const gasp=t>=92.76&&t<=94.35?Math.sin(Math.PI*step(92.76,94.35)):0;
    for (const card of s.sprites) {
      if (!card.anchor || !card.actorKey) continue;
      if (card.actorKey===c.cast[0].key) {
        if (!card.face && card.kind!==1) card.alpha = (card.alpha??1)*(1-.98*step(37.7,40)*(1-step(99,104)));
        continue;
      }
      if (card.actorKey===c.cast[1].key) {
        if (!c.janitor && !card.face && card.kind!==1) card.alpha=0;
        continue;
      }
      // Let the nearest companions recoil slightly while the storm holds.
      const [x,z]=card.anchor;
      const near=Math.hypot(c.victim.x-x,(c.victim.z-z)*1.85);
      const alarm=1-smooth(near,.71,1.78);
      const reaction=alarm*step(41.4,45.25)*(1-step(92.9,98.8));
      if (reaction>.001 && card.face) {
        pose(card,Math.sign(x-c.victim.x)*.11*reaction,-.067*reaction,-.05*reaction,s.layout);
        card.bright=(card.bright??1)*(1-.18*reaction);
      } else if (card.kernelBucket && reaction>.001) card.alpha=(card.alpha??1)*(1-.69*reaction);
    }
    // The seated emote strains against the pull, then slumps. On the return
    // a short intake lifts it clear of the seat before it notices the turtle.
    const awake=step(92.75,93.36)*(1-step(98.12,100.05));
    const lookBack=step(94.7,95.85)*(1-step(97.7,99.2));
    const lift=.108*step(41.85,45.7)*(1-step(52,57.5))
      +.174*awake+.046*Math.sin(Math.PI*step(96.13,97.16));
    if (victim) {
      const resistance=Math.sin(Math.PI*step(45.2,54.7));
      const shiver=resistance*Math.sin(t*23)*.008;
      pose(victim,-c.hook*(.096*pull+.064*resistance)+.034*gasp+shiver-.101*c.perch*lookBack,
        lift+.047*pull+.052*gasp+.096*resistance+shiver,.047*pull+.071*gasp,s.layout);
      victim.bright=(victim.bright??1)*(1-.54*pull+.28*gasp);
      const split=step(45.25,48.55)*(1-step(92.05,93));
      // The throat insert cuts through the foreground card. Hold the living
      // soul off lens for that shot only, keeping its breath and light.
      if (split>.001 && (t<47.5||t>=51.8)) {
        // Borrow the running card verbatim, including the atlas UVs pinned by
        // frameOf on this tick. The separated face never samples its own clock.
        const anchor=victim.anchor.slice();
        anchor[0]+=c.soul.x-c.victim.x;
        anchor[1]+=c.soul.z-c.victim.z;
        anchor[2]+=(c.soul.y-c.victim.y)*UNIT;
        const opacity=split*(.62+.082*Math.sin(t*3.19)*Math.sin(t*1.17));
        const echo={...victim,anchor,alpha:opacity,bright:1.45+.28*letGo,soulTint:true,clip:null};
        pose(echo,c.hook*split*(.115+.08*Math.sin(t*1.4)),.015*Math.sin(t*2.5),.03*split,s.layout);
        s.sprites.push(echo);
      }
    }
    if (!c.janitor && caster) {
      const sip=step(106.9,107.58)*(1-step(108.75,109.75));
      pose(caster,-c.side*(.13*look+.094*cue-.064*sip),.042*look+.035*cue-.019*sip,.05*look,s.layout);
      caster.bright=(caster.bright??1)*(1+.17*look+.28*cue);
    }

    props.frame(t,c,s,caster);
    source.copy(c.victim).add(new T.Vector3(c.hook*.081,.028+lift,-.005));
    ghost.copy(c.soul).add(new T.Vector3(-c.hook*.067,.083+lift,-.016));
    mouth.copy(c.jaw || c.mouth);
    const inhale=step(44.15,46.9)*(1-step(86.98,87.32));
    const strand=step(45.6,49.2)*(1-step(87,87.25))*(1-step(91.8,92.95));
    const inlet=step(48,53.3)*.97;
    source.lerp(ghost,inlet);
    // A hitch as the first glint separates, followed by two longer draws.
    const pause=step(45.53,45.97)*(1-step(46.04,46.7));
    const draft=step(47.62,49.65)*(1-step(50.44,52.55))
      +step(53.1,54.7)*(1-step(56.9,59.8));
    const pulse=.78+.11*Math.sin(t*2.4)+.19*draft-.28*pause;
    main.frame(t,c.eye,source,mouth,inhale*(.69+.14*draft-.20*pause),.165*pulse,1-.83*letGo);
    source.copy(c.victim).add(new T.Vector3(c.hook*.085,.027+lift,0));
    trailing.frame(t,c.eye,source,ghost,strand*.48,.091*pulse);
  }

  return {
    prepare:props.prepare,
    begin:props.begin,
    frame,
    close(){props.close();main.close();trailing.close();}
  };
}
