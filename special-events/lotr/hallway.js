import {makeCast} from './bridge.js';

const aspect = 2.1;

function paintForeground(ctx, video, row, width, height) {
  if (!row.foreground?.length) return;
  // Paint the union once. Separate alpha-clipped strips leave seams at shared edges.
  ctx.save();
  ctx.beginPath();
  let touched=false;
  for (const hull of row.foreground) {
    if (hull.length < 3) continue;
    touched=true;
    hull.forEach(([x,y], index) => {
      if (index === 0) ctx.moveTo(x*width,y*height);
      else ctx.lineTo(x*width,y*height);
    });
    ctx.closePath();
  }
  if (touched) {
    ctx.clip();
    ctx.drawImage(video,0,0,width,height);
  }
  ctx.restore();
}

export function hallwayCompositor(win, track, job) {
  const paintGuest = makeCast(win, job);
  function draw(ctx,video,t,w,h) {
    const width = Math.min(w,h*aspect);
    const height = width/aspect;
    const index = Math.min(track.frames.length-1,Math.max(0,Math.floor(t*track.fps + .00001)));
    const row = track.frames[index];
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0,0,w,h);
    ctx.translate((w-width)/2,(h-height)/2);
    ctx.beginPath();
    ctx.rect(0,0,width,height);
    ctx.clip();
    ctx.drawImage(video,0,0,width,height);
    if (row?.visible) {
      const [topLeft,topRight,bottomRight,bottomLeft] = row.quad;
      const x = (bottomLeft[0]+bottomRight[0])*width*.5;
      const y = (bottomLeft[1]+bottomRight[1])*height*.5;
      const riseX = (topLeft[0]+topRight[0])*width*.5-x;
      const riseY = (topLeft[1]+topRight[1])*height*.5-y;
      const portraitHeight = Math.hypot(riseX,riseY);
      if (portraitHeight > 1 && portraitHeight < h*2) {
        const heat = Math.max(0,(row.light?.[0] || 1)-(row.light?.[2] || 1));
        paintGuest(ctx,t,x,y,Math.atan2(riseX,-riseY),portraitHeight,heat,0,0);
        paintForeground(ctx,video,row,width,height);
      }
    }
    // Let the reverse angle open up after the dark auditorium side of the door.
    if (t < .35) {
      const u = Math.max(0,t/.35);
      ctx.fillStyle = 'rgba(0,0,0,' + .45*(1-u*u*(3-2*u)) + ')';
      ctx.fillRect(0,0,width,height);
    }
    ctx.restore();
  }
  return draw;
}
