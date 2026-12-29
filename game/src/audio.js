// WebAudio synth, no external assets.
let ctx = null;
let muted = false;

export function initAudio() {
  if (!ctx) {
    try {
      const AC = (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) || null;
      if (AC) ctx = new AC();
    } catch (e) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') {
    try { ctx.resume(); } catch (e) {}
  }
  return ctx;
}

function now() { return ctx ? ctx.currentTime : 0; }

function env(g, t, a, d, peak, floor) {
  g.gain.setValueAtTime(floor, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, floor), t + a + d);
}

function tone(type, f0, f1, dur, peak, t0) {
  if (!ctx || muted) return;
  const t = t0 !== undefined ? t0 : now();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  env(g, t, 0.005, dur, peak, 0.0005);
  o.connect(g);
  g.connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noiseBurst(dur, peak, cutoff, t0) {
  if (!ctx || muted) return;
  const t = t0 !== undefined ? t0 : now();
  const n = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, Math.max(1, n), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = cutoff;
  const g = ctx.createGain();
  env(g, t, 0.002, dur, peak, 0.0005);
  src.connect(f);
  f.connect(g);
  g.connect(ctx.destination);
  src.start(t);
  src.stop(t + dur + 0.02);
}

export function sfx(name) {
  if (!ctx || muted) return;
  const t = now();
  switch (name) {
    case 'deliver':
      tone('sawtooth', 220, 70, 0.5, 0.12, t);
      noiseBurst(0.4, 0.05, 900, t);
      break;
    case 'hit':
      noiseBurst(0.12, 0.35, 1800, t);
      tone('sine', 90, 50, 0.18, 0.3, t);
      break;
    case 'sweep':
      noiseBurst(0.25, 0.09, 2600, t);
      break;
    case 'score': {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone('triangle', f, f, 0.18, 0.16, t + i * 0.09));
      break;
    }
    case 'win': {
      [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => tone('square', f, f, 0.22, 0.12, t + i * 0.13));
      tone('sine', 130.8, 130.8, 1.0, 0.1, t);
      break;
    }
    case 'click':
      tone('square', 700, 500, 0.05, 0.1, t);
      break;
    case 'turn':
      tone('sine', 330, 330, 0.09, 0.14, t);
      tone('sine', 494, 494, 0.09, 0.1, t + 0.08);
      break;
    default:
      break;
  }
}

export function toggleMute() {
  muted = !muted;
  if (!muted) initAudio();
  return muted;
}

export function isMuted() { return muted; }
