import {shoot as shootVault, length as vaultLength, beats as vaultBeats} from './heist-shot.js';
import {buildShaft} from './heist-shaft.js';

const climb = 12, escape = climb + vaultLength - 2;
// Take two seconds out of the slow-motion insert, preserving the approach and escape.
const project=t=>t<=43.95?t:t>=52.85?t-2:43.95+(t-43.95)*6.9/8.9;
const authored=t=>t<=43.95?t:t>=50.85?t+2:43.95+(t-43.95)*8.9/6.9;
export const length = escape + 6;
export const beats = [
  [0, 'Behind the cinema'], [3.6, 'Up the ladder'],
  ...vaultBeats.map(([t,name]) => [climb+project(t),name]),
  [escape, 'Down the shaft'], [escape+3.55, 'Back to the door']
];

// Keep one WebGL context and one portrait decoder per guest for the entire journey.
export async function shoot(T,win,cast,width=1280) {
  const vault = await shootVault(T,win,cast,width);
  let shaft;
  try { shaft = buildShaft(T,vault.faces); }
  catch(e) { vault.dispose(); throw e; }
  function frame(t) {
    if (t>=climb && t<escape) return vault.frame(authored(t-climb),t);
    const back = t>=escape;
    for (const face of vault.faces) face.update(t);
    shaft.frame(back ? Math.min(6,t-escape) : Math.max(0,t),back);
    vault.renderer.render(shaft.scene,shaft.camera);
  }
  return {canvas:vault.canvas,goldPortrait:vault.goldPortrait,frame,
    dispose(){try {shaft.dispose()} finally {vault.dispose()}}};
}
