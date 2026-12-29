// Button & Broom — synthesized sound, no audio files.
// A low granite rumble while a stone slides, a woody clack on contact,
// broom swishes while sweeping, and a soft chime when an end is scored.

let ctx = null;
let master = null;
let rumbleGain = null;
let muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);

  // Looping filtered noise = stone-on-pebbled-ice rumble.
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.03 * white) / 1.03; // brown-ish
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 320;
  rumbleGain = ctx.createGain();
  rumbleGain.gain.value = 0;
  src.connect(lp).connect(rumbleGain).connect(master);
  src.start();
}

export function setRumble(speed) {
  if (!ctx || !rumbleGain) return;
  const target = muted ? 0 : Math.min(0.55, speed / 700);
  rumbleGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
}

function blip(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function clack(strength) {
  // Granite on granite: short filtered noise burst + woody knock.
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const dur = 0.09;
  const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1900;
  bp.Q.value = 1.4;
  const g = ctx.createGain();
  g.gain.value = Math.min(0.8, 0.15 + strength / 500);
  src.connect(bp).connect(g).connect(master);
  src.start(t);
  blip(210, 0.12, 'sine', Math.min(0.4, strength / 900), 120);
}

export function swish() {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const dur = 0.16;
  const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) {
    const env = Math.sin((i / d.length) * Math.PI);
    d[i] = (Math.random() * 2 - 1) * env * 0.5;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 2400;
  const g = ctx.createGain();
  g.gain.value = 0.16;
  src.connect(hp).connect(g).connect(master);
  src.start(t);
}

export function chime(good) {
  if (good) { blip(659, 0.35, 'sine', 0.22); setTimeout(() => blip(988, 0.5, 'sine', 0.22), 130); }
  else { blip(392, 0.4, 'sine', 0.2); setTimeout(() => blip(311, 0.55, 'sine', 0.2), 150); }
}

export function release() { blip(180, 0.18, 'triangle', 0.18, 90); }

export function toggleMute() {
  muted = !muted;
  if (muted) setRumble(0);
  return muted;
}
export function isMuted() { return muted; }
