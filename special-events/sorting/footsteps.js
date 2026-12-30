const variants = 8;
const duration = .23;

function contact(t, attack, decay) {
  if(t <= 0) return 0;
  return (1 - Math.exp(-t / attack)) * Math.exp(-t / decay);
}

function renderShoe(ctx, noise, variant, wood) {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.ceil(duration * rate), rate);
  const samples = buffer.getChannelData(0);
  const offset = Math.floor((noise.length - samples.length) * (variant + .37) / variants);
  const variation = ((variant * 5 + 3) % variants) / (variants - 1);
  const firmness = .87 + .24 * variation;
  const toeAt = .038 + .015 * variation;
  const scuffAt = .062 + .019 * (1 - variation);
  const lowPass = hz => 1 - Math.exp(-2 * Math.PI * hz / rate);
  const subRate = lowPass(61 + variation * 19);
  const bodyRate = lowPass(wood ? 350 : 235);
  const leatherRate = lowPass(wood ? 1870 : 880);
  const roomRate = lowPass(520);
  let sub = 0, body = 0, leather = 0, room = 0;

  for(let i = 0; i < samples.length; ++i) {
    const t = i / rate, input = noise[offset + i];
    sub += (input - sub) * subRate;
    body += (input - body) * bodyRate;
    leather += (input - leather) * leatherRate;
    room += (input - room) * roomRate;

    const heel = contact(t, wood ? .0028 : .007, wood ? .027 : .031);
    const toe = contact(t - toeAt, .005, .024);
    const strike = contact(t, .003, wood ? .015 : .011);
    const scuff = contact(t - scuffAt, .010, .027);
    const diffuse = contact(t - .037, .019, .053);
    const thump = (body - sub) * (.97 * heel + .53 * toe);
    const sole = (leather - body) * ((wood ? .31 : .13) * strike + .10 * toe
      + (.075 + .04 * variation) * scuff);
    samples[i] = firmness * (thump + sole) + (room - sub) * .11 * diffuse;
  }

  // Add two quiet room reflections, reading the dry samples before overwriting them.
  const near = Math.round(.025 * rate), far = Math.round(.046 * rate);
  for(let i = samples.length - 1; i >= 0; --i) {
    const reflection = .10 * (samples[i - near] || 0) - .064 * (samples[i - far] || 0);
    const fade = Math.min(1, (samples.length - 1 - i) / (.021 * rate));
    samples[i] = (samples[i] + reflection) * fade;
  }
  return buffer;
}

export function createFootsteps(ctx, master, noise) {
  const input = noise.getChannelData(0);
  // Every footfall plays a short bounded sample, with no live filters or reverb graph.
  const carpet = Array.from({length: variants}, (_, i) => renderShoe(ctx, input, i, false));
  const stage = Array.from({length: variants}, (_, i) => renderShoe(ctx, input, i, true));

  return (index, wood, weight, pan) => {
    if(ctx.state !== 'running') return;
    const variant = (index % variants + variants) % variants;
    const time = ctx.currentTime;
    const stereo = pan && ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if(stereo) {
      stereo.pan.value = pan;
      stereo.connect(master);
    }
    const output = stereo || master;
    let playing = 0;
    const play = (buffer, level) => {
      if(level <= 0) return;
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = buffer;
      gain.gain.value = level * weight;
      source.connect(gain).connect(output);
      ++playing;
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        --playing;
        if(stereo && playing === 0) stereo.disconnect();
      };
      source.start(time);
    };
    play(carpet[variant], 1 - wood);
    play(stage[variant], wood);
  };
}
