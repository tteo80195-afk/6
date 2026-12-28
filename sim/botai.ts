import { STYLES, count, decide, randomBot, rangeOf, styleOf, tally, viesa, type Style, type Tally } from '../src/core/poker/bots';
import { STREET_CARDS, apply, deal, settle } from '../src/core/poker/engine';
import { evalCards } from '../src/core/poker/eval';
import { FairStream, pick, type Rng } from '../src/core/sg1';
void rangeOf;
function fast(seed: number): Rng { let a = seed | 1, b = 362436069, c = 521288629, d = 88675123; return { next: () => { const t = a ^ (a << 11); a = b; b = c; c = d; d = (d ^ (d >>> 19) ^ t ^ (t >>> 8)) | 0; return (d >>> 0) / 4294967296; } } as Rng; }
/** Žaidžia rankas: kiekviena pradedama su 100 bb. Grąžina statistiką ir tikrina, kad žetonų suma nekinta. */
export function run(seats: (Style | null)[], hands: number, seed: number) {
  const n = seats.length, t: Tally[] = seats.map(tally), r = fast(seed), s = new FairStream('botai' + seed, 'stalas', 0), bb = 100, all = n * 100 * bb;
  const who = seats.map((_, i) => i); // kas kurioje vietoje: persodinama kas ranką, kad statistika nepriklausytų nuo kaimynų
  for (let k = 0; k < hands; k++) {
    for (let i = n - 1; i > 0; i--) { const j = (r.next() * (i + 1)) | 0; [who[i], who[j]] = [who[j], who[i]]; }
    s.reset('stalas', k); const c = pick(s, 52, 2 * n + 5), h = deal({ stacks: Array(n).fill(100 * bb), button: k % n, sb: 50, bb }), hole = (i: number) => [c[2 * i], c[2 * i + 1]], bd = c.slice(2 * n);
    const seen = who.map((w) => { const x = t[w], m = Math.min(60, x.hands), q = m / Math.max(1, x.hands); return { hands: m, vpip: x.vpip * q, pfr: x.pfr * q }; });
    while (!h.over) { const v = viesa(h, bd.slice(0, STREET_CARDS[h.street]), seen), z = seats[who[h.toAct]]; apply(h, z ? decide(v, hole(h.toAct), z, r) : randomBot(v, r)); }
    const e = settle(h, who.map((_, i) => evalCards([...hole(i), ...bd]))), sum = e.stacks.reduce((a, b) => a + b, 0);
    if (sum !== all || e.stacks.some((x) => x < 0)) throw new Error('žetonų suma pasikeitė: ' + sum);
    for (let i = 0; i < n; i++) count(t[who[i]], h.log, i, e.stacks[i] - 100 * bb);
  }
  return t;
}
export const show = (t: Tally) => ({ vpip: (100 * t.vpip) / t.hands, pfr: (100 * t.pfr) / t.hands, three: (100 * t.three) / Math.max(1, t.threeN), af: t.agg / Math.max(1, t.calls), bb: t.net / t.hands });
export { STYLES, styleOf };
/** Parametrų derinimas iki tikslų (paleidžiama ranka). */
export function tune(rounds: number, hands: number) {
  const z = STYLES.map((s) => ({ ...s })); const cl = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
  for (let q = 0; q < rounds; q++) {
    const e = run(z, hands, 100 + q).map(show), g = 0.75;
    z.forEach((s, i) => {
      const x = e[i], t = s.target;
      s.three = cl(s.three * (t.three / Math.max(0.5, x.three)) ** g, 0.005, 0.5); s.open = cl(s.open * (t.pfr / Math.max(1, x.pfr)) ** g, 0.03, 0.9);
      const d = (t.vpip - t.pfr) / Math.max(0.5, x.vpip - x.pfr); s.call = cl(s.call * d ** g, 0.01, 1); if (s.limp) s.limp = cl(s.limp * d ** g, 0.005, 0.9);
      const f = (t.af / Math.max(0.1, x.af)) ** 0.5; s.value = cl(s.value * f, 0.1, 0.97); s.bluff = cl(s.bluff * f, 0.02, t.af > 4 ? 0.6 : t.af > 3.2 ? 0.45 : t.af > 2.5 ? 0.32 : 0.12); s.raise = cl(s.raise * f, 0.05, 0.95); s.sticky = cl(s.sticky - 0.05 * (f - 1), -0.09, 0.25);
    });
  }
  return z;
}
