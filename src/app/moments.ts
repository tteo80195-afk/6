import { bell, bus, hiss, tone, wood } from './audio';
import { settings } from './bank';

/**
 * Kiekvieno kiemo parašo momentas: garsas ir vibracija. Kviečiama iš to paties kadro ar laiko taško, kuriame smūgis matomas.
 * Garsai aprašo fizinį įvykį (smūgį, ritimąsi, spragtelėjimą), ne rezultatą: laimint ir pralaimint jie vienodi.
 */
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const buzz = (ms: number, after = 0) => { if (!settings.value.vibro || calm()) return; const go = () => { if (!document.hidden) navigator.vibrate?.(ms); }; if (after) setTimeout(go, after * 1000); else go(); };

/** Tęstinis garsas, kurio aukštis ir garsumas kas kadrą seka vaizdą. */
export interface Drone { set(x: number): void; stop(): void }
function drone(build: (c: AudioContext, g: GainNode) => { set(x: number, t: number): void; ends: AudioScheduledSourceNode[] }): Drone | null {
  const b = bus(); if (!b) return null; const { c, out } = b, g = c.createGain(); g.gain.value = 0; g.connect(out); const d = build(c, g); d.ends.forEach((o) => o.start()); let on = true;
  return { set: (x) => { if (on) d.set(x, c.currentTime); }, stop: () => { if (!on) return; on = false; const t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.006); d.ends.forEach((o) => o.stop(t + 0.08)); } };
}
const noise = (c: AudioContext, buf: AudioBuffer) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; return s; };

/* 1. Aitvaro siūlas: kuo aukščiau, tuo labiau įtemptas ir aukščiau dūzgia. Priklauso tik nuo aukščio, todėl trūkimo iš anksto neišduoda. */
export const string = () => drone((c, g) => {
  const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), w = noise(c, bus()!.noise), wf = c.createBiquadFilter(), wg = c.createGain(); o.type = 'sawtooth'; o2.type = 'triangle'; f.type = 'lowpass'; f.Q.value = 3; wf.type = 'bandpass'; wf.Q.value = 0.7; wg.gain.value = 1.4;
  o.connect(f); o2.connect(f); f.connect(g); w.connect(wf).connect(wg).connect(g);
  return { ends: [o, o2, w], set: (m, t) => { const x = Math.min(4, Math.log(m)), hz = 98 * 2 ** (x * 0.62); o.frequency.setTargetAtTime(hz, t, 0.04); o2.frequency.setTargetAtTime(hz * 2.005, t, 0.04); f.frequency.setTargetAtTime(hz * 3.2, t, 0.05); wf.frequency.setTargetAtTime(420 + x * 330, t, 0.1); g.gain.setTargetAtTime(0.014 + 0.013 * x, t, 0.08); } };
});
export const twang = () => { hiss(0, 0.035, 0.34, 3600, 1.2, 1400); tone(520, 0, 0.34, 0.13, 'triangle', 92); tone(1040, 0, 0.12, 0.05, 'sawtooth', 180); hiss(0.05, 0.5, 0.05, 900, 0.8, 300); buzz(14); };

/* 2. Kortos: slysta audiniu ir atsigula. */
export const slide = (at = 0, v = 1) => { hiss(at - 0.12 < 0 ? 0 : at - 0.12, 0.12, 0.09 * v, 2600, 0.7, 1300); tone(150, at, 0.05, 0.12 * v, 'triangle', 80); hiss(at, 0.025, 0.12 * v, 900, 0.8); };
export const turn = (at = 0) => { hiss(at, 0.05, 0.13, 3000, 1, 1500); tone(170, at + 0.17, 0.06, 0.16, 'triangle', 85); hiss(at + 0.17, 0.025, 0.15, 1000, 0.8); };
export const chips = (at = 0, n = 5) => { for (let i = 0; i < n; i++) { const t = at + i * 0.052 + Math.random() * 0.012; tone(2050 + Math.random() * 500, t, 0.05, 0.06, 'triangle'); tone(3300, t, 0.025, 0.03); } };

/* 3. Skrynia: skląstis spragteli, dangtis girgžda ir atsiremia. */
export const lid = () => {
  tone(2300, 0.08, 0.03, 0.1, 'square'); wood(340, 0.09, 0.2); buzz(10, 0.09);
  const b = bus(); if (b) { const { c, out } = b, t = c.currentTime + 0.14, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; for (let i = 0; i <= 9; i++) o.frequency.setValueAtTime(64 + i * 7 + (i % 2) * 13, t + i * 0.03); f.type = 'bandpass'; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1150, t + 0.28); f.Q.value = 6; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.03); g.gain.linearRampToValueAtTime(0.0001, t + 0.3); o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + 0.32); }
  tone(110, 0.43, 0.14, 0.2, 'triangle', 62); wood(210, 0.43, 0.12); buzz(16, 0.43);
};
export const settle = () => { tone(130, 0, 0.13, 0.24, 'triangle', 66); wood(300, 0, 0.12); buzz(12); };

/* 4. Būgnas atsitrenkia į fiksatorių. Visi penki skamba vienodai: paskutinis neskelbia nieko ypatingo. */
export const reelStop = () => { tone(118, 0, 0.11, 0.26, 'triangle', 58); wood(250, 0, 0.14); tone(1750, 0.004, 0.018, 0.045, 'square'); buzz(9); };

/* 5. Rutuliukas: ritasi ratlankiu, lėtėdamas žemėja, tada stukteli į pertvaras. */
export const roll = () => drone((c, g) => {
  const s = noise(c, bus()!.noise), f = c.createBiquadFilter(), hum = c.createOscillator(), hg = c.createGain(); f.type = 'bandpass'; f.Q.value = 2.2; hum.type = 'triangle'; hg.gain.value = 0.35; s.connect(f).connect(g); hum.connect(hg).connect(g);
  return { ends: [s, hum], set: (v, t) => { f.frequency.setTargetAtTime(380 + 2300 * v, t, 0.03); hum.frequency.setTargetAtTime(46 + 120 * v, t, 0.03); s.playbackRate.setTargetAtTime(0.5 + 0.8 * v, t, 0.03); g.gain.setTargetAtTime(0.02 + 0.13 * v, t, 0.03); } };
});
export const knock = (v: number) => { tone(1500 + 500 * v, 0, 0.04, 0.05 + 0.1 * v, 'triangle', 900); wood(620 + 260 * v, 0, 0.06 + 0.1 * v); if (v > 0.5) buzz(6); };
export const pocket = () => { wood(330, 0, 0.2); tone(120, 0, 0.09, 0.14, 'triangle', 70); buzz(14); };

/* 6. Įvartis: smūgis, tinklas, minios banga. Vienodai abiem komandoms, nesvarbu, už ką spėta. */
export const kick = () => { tone(150, 0, 0.09, 0.26, 'sine', 52); hiss(0, 0.02, 0.18, 1400, 0.8); };
export const net = () => {
  hiss(0, 0.16, 0.22, 3800, 0.9, 1500); buzz(20); const b = bus(); if (!b) return; const { c, out } = b, t = c.currentTime + 0.05, s = noise(c, b.noise), f = c.createBiquadFilter(), g = c.createGain();
  f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(520, t); f.frequency.linearRampToValueAtTime(980, t + 0.45); f.frequency.linearRampToValueAtTime(600, t + 2); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.17, t + 0.35); g.gain.setTargetAtTime(0, t + 0.7, 0.4); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + 2.6);
};

/* 7. Moneta: spragtelėjimas nykščiu, krenta, atšoka du kartus. Laikai sutampa su `toss` animacija (0,9 s). */
export const COIN = [0.576, 0.756, 0.864];
export const coin = () => { tone(2500, 0, 0.09, 0.05, 'triangle'); hiss(0, 0.03, 0.1, 2600, 1.4); COIN.forEach((at, i) => { const v = [1, 0.4, 0.16][i]; bell(1480, at, 0.075 * v); wood(230, at, 0.24 * v); }); buzz(18, COIN[0]); buzz(6, COIN[1]); };
