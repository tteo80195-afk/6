import { settings } from './bank';

/** Visi garsai sintezuojami čia pat – nė vieno garso failo. Tembras: medinės lentos, plūduro varpas, vanduo. */
let ctx: AudioContext | null = null;
let out: GainNode;
let noiseBuf: AudioBuffer;
function ready(): AudioContext | null {
  if (!settings.value.sound || document.visibilityState !== 'visible') return null;
  if (!ctx) {
    try { ctx = new AudioContext(); } catch { return null; }
    out = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    out.connect(comp).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') void ctx.resume();
  out.gain.value = settings.value.volume;
  return ctx;
}
/** Garso magistralė tęstiniams garsams (moments.ts). */
export const bus = () => { const c = ready(); return c && { c, out, noise: noiseBuf }; };
export function tone(f: number, at = 0, dur = 0.2, vol = 0.2, type: OscillatorType = 'sine', to?: number) {
  const c = ready(); if (!c) return;
  const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
}
export function hiss(at: number, dur: number, vol: number, freq: number, q = 1, to?: number) {
  const c = ready(); if (!c) return;
  const t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = 0.8 + Math.random() * 0.4;
  f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
/** Varpas: neharmoniniai virštoniai kaip tikrame metale. */
export const bell = (f: number, at = 0, vol = 0.16) => { tone(f, at, 1.1, vol); tone(f * 2.76, at, 0.5, vol * 0.4); tone(f * 5.4, at, 0.2, vol * 0.2); };
/** Medinė lentelė. */
export const wood = (f: number, at = 0, vol = 0.22) => { tone(f, at, 0.13, vol, 'triangle'); hiss(at, 0.02, vol * 0.7, f * 5, 2); };
const PENTA = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];

export const sfx = {
  tap: () => wood(520, 0, 0.1),
  bet: () => { wood(300); wood(420, 0.05, 0.16); },
  tick: (i = 0) => wood(500 + (i % 8) * 60, 0, 0.09),
  step: (i: number) => bell(PENTA[Math.min(i, PENTA.length - 1)], 0, 0.12),
  /** Laimėjimas: kuo didesnis daugiklis, tuo daugiau natų. Skamba tik kai grąžinta daugiau nei pastatyta. */
  win: (mult: number) => { const n = Math.min(3 + Math.floor(Math.log2(Math.max(1, mult))), 9); for (let i = 0; i < n; i++) bell(PENTA[i], i * 0.075, 0.13); },
  /** Pralaimėjimas – tylus, trumpas, be dramos. */
  lose: () => tone(180, 0, 0.18, 0.1, 'triangle', 120),
  snap: () => { hiss(0, 0.09, 0.4, 2600, 1.5, 700); tone(260, 0.02, 0.3, 0.14, 'triangle', 90); },
  boom: () => { hiss(0, 0.5, 0.5, 300, 0.6, 60); tone(90, 0, 0.5, 0.3, 'sine', 36); },
  card: () => hiss(0, 0.07, 0.26, 3400, 0.8, 1500),
  flip: () => { hiss(0, 0.05, 0.2, 2400, 1, 4200); wood(700, 0.05, 0.06); },
  chip: () => { tone(2100, 0, 0.05, 0.08, 'triangle'); tone(2900, 0.03, 0.06, 0.06, 'triangle'); },
  drop: (f = 1) => tone(900 * f, 0, 0.09, 0.09, 'sine', 420 * f),
  whoosh: (d = 0.4) => hiss(0, d, 0.16, 500, 0.7, 1800),
  horn: () => { tone(146, 0, 0.7, 0.12, 'sawtooth'); tone(147.5, 0, 0.7, 0.1, 'sawtooth'); },
  bell: (i = 0) => bell(PENTA[i % PENTA.length]),
};
