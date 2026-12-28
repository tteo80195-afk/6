import type { GameDef } from './game';
import { FairStream } from './sg1';

/**
 * „Strategijų laboratorija“: ar statymo sistema gali įveikti namų dalį?
 * Raundai čia greiti: iš tikros žaidimo išmokų lentelės traukiami paprastu atsitiktinių skaičių generatoriumi, ne SG1 sėklomis.
 * Pinigai skaičiuojami sveikais 0,0001 kredito vienetais, statymas – 0,01 kredito tikslumu.
 */
export type System = 'vienodas' | 'martingalas' | 'paroli' | 'dalamberas' | 'fibonacis' | 'sava';
export const SYSTEMS: System[] = ['vienodas', 'martingalas', 'paroli', 'dalamberas', 'fibonacis', 'sava'];
/** Kas daroma su statymu po raundo: grįžti prie pradinio, palikti, padauginti, pridėti pradinių statymų. */
export interface Step { op: 'pradinis' | 'tas pats' | 'kartai' | 'plius'; x: number }
export interface Plan { system: System; base: number; bank: number; goal: number; rounds: number; win?: Step; loss?: Step }
/** Išmokų lentelė: mult[i] pasitaiko su tikimybe p[i]. */
export interface Odds { mult: Float64Array; cum: Float64Array; rtp: number }
export interface Result { n: number; ruin: number; goal: number; mean: number; median: number; turnover: number; ratio: number; ratioSe: number; ruinSe: number; goalSe: number; avgRounds: number; top: number; paths: Path[] }
export interface Path { every: number; pts: number[]; end: 0 | 1 | 2; rounds: number }
const U = 10_000, CENT = 100, SHOWN = 200;

/** Žaidimai su viena laiminčia išmoka turi tikslią tikimybę RTP / išmoka. */
const EXACT = ['rulete', 'dice', 'crash', 'limbo', 'dv-moneta'];
export function odds(def: GameDef, p: unknown, sample = 120_000): Odds {
  const rtp = def.rtp(p), s = new FairStream('laboratorija', 'imtis', 0), cnt = new Map<number, number>(), exact = EXACT.includes(def.id);
  for (let n = 1; n <= sample; n++) { s.reset('imtis', n); const m = def.mult(p, def.play(s, p)); cnt.set(m, (cnt.get(m) ?? 0) + 1); if (exact && m > 0) return { mult: Float64Array.of(m, 0), cum: Float64Array.of(rtp / m, 1), rtp }; }
  // imties laimėjimai pataisomi iki tikslaus teorinio RTP: kitaip imties atsitiktinumas atrodytų kaip žaidimo savybė (1 – grąžintas statymas, jo neliečiame)
  const all = [...cnt].sort((a, b) => b[1] - a[1]), push = (cnt.get(1) ?? 0) / sample, sum = all.reduce((a, [m, c]) => a + (m === 1 ? 0 : m * c), 0) / sample, k = (rtp - push) / sum; let c = 0;
  return { mult: Float64Array.from(all, ([m]) => (m === 1 ? 1 : m * k)), cum: Float64Array.from(all, ([, x], i) => (i === all.length - 1 ? 1 : (c += x / sample))), rtp };
}

/** xoshiro128**: greitas ir geros kokybės, sėkla – keturi skaičiai. */
export function rng(seed: ArrayLike<number>) {
  let a = seed[0] | 0 || 1, b = seed[1] | 0, c = seed[2] | 0, d = seed[3] | 0;
  const next = () => { const r = Math.imul(b, 5), q = Math.imul((r << 7) | (r >>> 25), 9), t = b << 9; c ^= a; d ^= b; b ^= c; a ^= d; c ^= t; d = (d << 11) | (d >>> 21); return q >>> 0; };
  for (let i = 0; i < 20; i++) next();
  return () => (next() * 2 ** 21 + (next() >>> 11)) / 2 ** 53;
}

const FIB = [1, 1]; while (FIB.length < 70) FIB.push(FIB[FIB.length - 1] + FIB[FIB.length - 2]);
const cents = (u: number) => Math.max(CENT, Math.round(u / CENT) * CENT);

/** Kitas statymas. `s` – sistemos atmintis: [dabartinis statymas, Fibonačio vieta arba laimėjimų iš eilės]. */
export function next(plan: Plan, s: [number, number], won: boolean) {
  const base = plan.base * U;
  switch (plan.system) {
    case 'vienodas': return;
    case 'martingalas': s[0] = won ? base : s[0] * 2; return;
    case 'paroli': s[1] = won ? (s[1] + 1) % 3 : 0; s[0] = s[1] ? s[0] * 2 : base; return;
    case 'dalamberas': s[0] = won ? Math.max(base, s[0] - base) : s[0] + base; return;
    case 'fibonacis': s[1] = won ? Math.max(0, s[1] - 2) : Math.min(FIB.length - 1, s[1] + 1); s[0] = base * FIB[s[1]]; return;
    case 'sava': { const t = (won ? plan.win : plan.loss) ?? { op: 'pradinis', x: 1 }; if (t.op === 'pradinis') s[0] = base; else if (t.op === 'kartai') s[0] *= t.x; else if (t.op === 'plius') s[0] = s[0] + t.x * base; s[0] = cents(Math.min(s[0], 1e15)); }
  }
}

/** Žaidžiama, kol pasiekiamas tikslas, baigiasi kreditai arba raundai. Jei kreditų kitam statymui neužtenka, statomas likutis. */
export function simulate(plan: Plan, o: Odds, rand: () => number, max = 200_000, until = Infinity): Result {
  const bank0 = Math.round(plan.bank * U), goal = Math.round(plan.goal * U), base = plan.base * U, { mult, cum } = o, edge = 1 - o.rtp, ends: number[] = [], paths: Path[] = [], s: [number, number] = [base, 0];
  let ruin = 0, hit = 0, turn = 0, res = 0, res2 = 0, net = 0, played = 0, n = 0;
  while (n < max && (n % 100 || n < SHOWN || performance.now() < until)) {
    let bank = bank0, t = 0, r = 0, every = 1; const pts = n < SHOWN ? [bank] : null; s[0] = base; s[1] = 0;
    while (r < plan.rounds && bank >= CENT && bank < goal) {
      const bet = Math.min(s[0], bank - (bank % CENT)), x = rand(); let i = 0; while (x >= cum[i]) i++;
      const m = mult[i]; bank += Math.round(bet * m) - bet; t += bet; r++;
      if (m !== 1) next(plan, s, m > 1);
      if (pts && r % every === 0) { pts.push(bank); if (pts.length > 400) { for (let k = 1; 2 * k < pts.length; k++) pts[k] = pts[2 * k]; pts.length = (pts.length + 1) >> 1; every *= 2; } }
    }
    const end = bank >= goal ? 1 : bank < CENT ? 2 : 0; if (end === 1) hit++; else if (end === 2) ruin++;
    if (pts) { pts.push(bank); paths.push({ every, pts: pts.map((v) => v / U), end, rounds: r }); }
    const d = bank - bank0, e = d + edge * t; ends.push(d); net += d; turn += t; res += e; res2 += e * e; played += r; n++;
  }
  const sorted = Float64Array.from(ends).sort(), q = (k: number) => Math.sqrt((k / n) * (1 - k / n) / n);
  return { n, ruin: ruin / n, goal: hit / n, ruinSe: q(ruin), goalSe: q(hit), mean: net / n / U, median: (sorted[(n - 1) >> 1] + sorted[n >> 1]) / 2 / U, turnover: turn / n / U, ratio: turn ? -net / turn : 0, ratioSe: turn ? Math.sqrt(Math.max(0, res2 - (res * res) / n)) / turn : 0, avgRounds: played / n, top: sorted[Math.floor(n * 0.99)] / U + plan.bank, paths };
}
