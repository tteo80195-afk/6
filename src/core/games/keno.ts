import { define } from '../game';
import { pick } from '../sg1';
import { KENO } from './tables';
import { RISKS, riskText, type Risk } from './plinko';

export const KENO_N = 40, KENO_DRAW = 10;
export const C = (n: number, k: number) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r); };
export const kenoP = (n: number, h: number) => (C(KENO_DRAW, h) * C(KENO_N - KENO_DRAW, n - h)) / C(KENO_N, n);
export const kenoTable = (n: number, risk: Risk) => KENO[`${n}_${risk}`];
export const kenoRtp = (n: number, risk: Risk) => kenoTable(n, risk).reduce((s, m, h) => s + m * kenoP(n, h), 0);

/** picks – pasirinkti skaičiai 1…40. */
export interface KenoP { picks: number[]; risk: Risk }
export interface KenoO { draw: number[]; hits: number }

export const keno = define<KenoP, KenoO>({
  id: 'keno',
  name: ['Keno', 'Keno'],
  play(r, p) {
    const draw = pick(r, KENO_N, KENO_DRAW);
    let hits = 0;
    for (let i = 0; i < draw.length; i++) if (p.picks.includes(++draw[i])) hits++;
    return { draw, hits };
  },
  mult: (p, o) => kenoTable(p.picks.length, p.risk)[o.hits],
  rtp: (p) => kenoRtp(p.picks.length, p.risk),
  configs: RISKS.flatMap((risk) => [3, 6, 10].map((n) => ({
    key: `${n}_${risk}`, label: [`${n} skaičiai, ${riskText[risk][0].toLowerCase()} rizika`, `${n} picks, ${riskText[risk][1].toLowerCase()} risk`] as const,
    p: { picks: Array.from({ length: n }, (_, i) => i + 1), risk },
  }))),
  show: (_p, o) => [`pataikyta ${o.hits}: ${o.draw.join(', ')}`, `${o.hits} hits: ${o.draw.join(', ')}`],
});
