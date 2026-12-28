import { define } from '../core/game';

export type Risk = 'low' | 'mid' | 'high';
export const RISKS: Risk[] = ['low', 'mid', 'high'];
export const riskText = { low: ['Maža', 'Low'], mid: ['Vidutinė', 'Medium'], high: ['Didelė', 'High'] } as const;
export const ROWS = [8, 9, 10, 11, 12, 13, 14, 15, 16];
const TARGET = 0.995;

export function binom(n: number): number[] {
  const p = [1];
  for (let i = 1; i <= n; i++) p[i] = (p[i - 1] * (n - i + 1)) / i;
  return p.map((x) => x / 2 ** n);
}

const nice = (x: number) => (x >= 100 ? Math.round(x) : Math.round(x * 100) / 100);

/**
 * Daugiklis m_k = c · p_k^(−γ): kuo retesnis langelis, tuo daugiau jis moka.
 * γ lemia riziką, c parenkamas taip, kad suapvalintos lentelės RTP būtų kuo arčiau 99,5 %.
 */
const GAMMA: Record<Risk, number> = { low: 0.33, mid: 0.6, high: 0.88 };
const cache = new Map<string, { m: number[]; rtp: number }>();
export function plinkoTable(rows: number, risk: Risk) {
  const key = rows + risk;
  let t = cache.get(key);
  if (t) return t;
  const p = binom(rows), g = GAMMA[risk];
  const base = p.map((x) => x ** -g);
  const c0 = TARGET / p.reduce((s, x, i) => s + x * base[i], 0);
  let best = { m: [] as number[], rtp: 0 };
  for (let k = -400; k <= 400; k++) {
    const c = c0 * (1 + k / 8000);
    const m = base.map((x) => nice(x * c));
    const rtp = p.reduce((s, x, i) => s + x * m[i], 0);
    if (Math.abs(rtp - TARGET) < Math.abs(best.rtp - TARGET)) best = { m, rtp };
  }
  cache.set(key, best);
  return best;
}

export interface PlinkoP { rows: number; risk: Risk }
export interface PlinkoO { path: number; slot: number }

export const plinko = define<PlinkoP, PlinkoO>({
  id: 'plinko',
  name: ['Kritulys', 'Raindrop'],
  play(r, p) {
    // Vienas skaičius – visas kelias: i-tasis bitas sako, į kurią pusę lašas krypsta i-toje eilėje.
    const path = Math.floor(r.next() * 2 ** p.rows);
    let slot = 0;
    for (let x = path; x; x &= x - 1) slot++;
    return { path, slot };
  },
  mult: (p, o) => plinkoTable(p.rows, p.risk).m[o.slot],
  rtp: (p) => plinkoTable(p.rows, p.risk).rtp,
  configs: [8, 12, 16].flatMap((rows) =>
    RISKS.map((risk) => ({ key: `${rows}-${risk}`, label: [`${rows} eilių, ${riskText[risk][0].toLowerCase()} rizika`, `${rows} rows, ${riskText[risk][1].toLowerCase()} risk`] as const, p: { rows, risk } }))),
  show: (p, o) => { const m = plinkoTable(p.rows, p.risk).m[o.slot]; return [`${o.slot + 1} langelis, ×${m}`, `slot ${o.slot + 1}, ×${m}`]; },
});
