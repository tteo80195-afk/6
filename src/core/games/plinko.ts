import { define } from '../game';
import { PLINKO } from './tables';

export type Risk = 'low' | 'medium' | 'high';
export const RISKS: Risk[] = ['low', 'medium', 'high'];
export const riskText = { low: ['Maža', 'Low'], medium: ['Vidutinė', 'Medium'], high: ['Didelė', 'High'] } as const;
export const ROWS = [8, 12, 16];

export function binom(n: number): number[] {
  const p = [1];
  for (let i = 1; i <= n; i++) p[i] = (p[i - 1] * (n - i + 1)) / i;
  return p.map((x) => x / 2 ** n);
}
export const plinkoTable = (rows: number, risk: Risk) => PLINKO[`${rows}_${risk}`];
export const plinkoRtp = (rows: number, risk: Risk) => binom(rows).reduce((s, p, i) => s + p * plinkoTable(rows, risk)[i], 0);

export interface PlinkoP { rows: number; risk: Risk }
export interface PlinkoO { path: number[]; bin: number }

export const plinko = define<PlinkoP, PlinkoO>({
  id: 'plinko',
  name: ['Kritulys', 'Raindrop'],
  play(r, p) {
    const path: number[] = []; let bin = 0;
    for (let i = 0; i < p.rows; i++) { const right = r.next() >= 0.5 ? 1 : 0; path.push(right); bin += right; }
    return { path, bin };
  },
  mult: (p, o) => plinkoTable(p.rows, p.risk)[o.bin],
  rtp: (p) => plinkoRtp(p.rows, p.risk),
  configs: ROWS.flatMap((rows) =>
    RISKS.map((risk) => ({ key: `${rows}_${risk}`, label: [`${rows} eilių, ${riskText[risk][0].toLowerCase()} rizika`, `${rows} rows, ${riskText[risk][1].toLowerCase()} risk`] as const, p: { rows, risk } }))),
  show: (p, o) => { const m = plinkoTable(p.rows, p.risk)[o.bin]; return [`${o.bin + 1} indas, ×${m}`, `cup ${o.bin + 1}, ×${m}`]; },
});
