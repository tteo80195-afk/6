import { define } from '../core/game';
import { draw } from '../core/fair';
import type { Risk } from './plinko';
import { RISKS, riskText } from './plinko';

export const KENO_N = 40, KENO_DRAW = 10;
const C = (n: number, k: number) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return k < 0 || k > n ? 0 : r; };
export const kenoP = (n: number, h: number) => (C(n, h) * C(KENO_N - n, KENO_DRAW - h)) / C(KENO_N, KENO_DRAW);

const nice = (x: number) => (x >= 100 ? Math.round(x) : Math.round(x * 100) / 100);
/** Nuo kelių pataikymų mokama ir kaip staigiai auga prizas. */
const START: Record<Risk, number[]> = {
  low: [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2],
  mid: [0, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3],
  high: [0, 1, 2, 3, 3, 3, 4, 4, 4, 4, 5],
};
const GAMMA: Record<Risk, number> = { low: 0.55, mid: 0.68, high: 0.72 };
/** Didžiausias daugiklis: milijoniniai prizai skambėtų gražiai, bet per žmogaus gyvenimą neiškristų. */
const CAP: Record<Risk, number> = { low: 500, mid: 2500, high: 10000 };
const cache = new Map<string, { m: number[]; rtp: number }>();

export function kenoTable(n: number, risk: Risk) {
  const key = n + risk;
  let t = cache.get(key);
  if (t) return t;
  const p = Array.from({ length: n + 1 }, (_, h) => kenoP(n, h));
  const base = p.map((x, h) => (h >= START[risk][n] ? x ** -GAMMA[risk] : 0));
  const c0 = 0.995 / p.reduce((s, x, i) => s + x * base[i], 0);
  // Apribojus viršūnę dalis RTP dingsta – randame mastelį, kuris ją paskirsto kitiems pataikymams.
  let lo = 1, hi = 50;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (p.reduce((s, x, i) => s + x * Math.min(CAP[risk], base[i] * c0 * mid), 0) < 0.995) lo = mid; else hi = mid;
  }
  const scale = lo;
  let best = { m: [] as number[], rtp: 0 };
  for (let k = -600; k <= 600; k++) {
    const m = base.map((x) => Math.min(CAP[risk], nice(x * c0 * (1 + k / 12000) * scale)));
    const rtp = p.reduce((s, x, i) => s + x * m[i], 0);
    if (Math.abs(rtp - 0.995) < Math.abs(best.rtp - 0.995)) best = { m, rtp };
  }
  cache.set(key, best);
  return best;
}

export interface KenoP { picks: number[]; risk: Risk }
export interface KenoO { drawn: number[]; hits: number }

export const keno = define<KenoP, KenoO>({
  id: 'keno',
  name: ['Keno', 'Keno'],
  play(r, p) {
    const drawn = draw(r, KENO_N, KENO_DRAW);
    let hits = 0;
    for (const d of drawn) if (p.picks.includes(d)) hits++;
    return { drawn, hits };
  },
  mult: (p, o) => kenoTable(p.picks.length, p.risk).m[o.hits],
  rtp: (p) => kenoTable(p.picks.length, p.risk).rtp,
  configs: RISKS.flatMap((risk) => [3, 6, 10].map((n) => ({
    key: `${n}-${risk}`, label: [`${n} skaičiai, ${riskText[risk][0].toLowerCase()} rizika`, `${n} picks, ${riskText[risk][1].toLowerCase()} risk`] as const,
    p: { picks: Array.from({ length: n }, (_, i) => i), risk },
  }))),
  show: (_p, o) => [`pataikyta ${o.hits}: ${o.drawn.map((x) => x + 1).join(', ')}`, `${o.hits} hits: ${o.drawn.map((x) => x + 1).join(', ')}`],
});
