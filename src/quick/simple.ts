import { define } from '../core/game';
import { draw } from '../core/fair';
import { RISKS, riskText, type Risk } from './plinko';

export const EDGE_RTP = 0.995;

/* ---------- Crash ir limbo: tas pats skirstinys P(lūžis ≥ m) = 0,995 / m ---------- */
export const MAX_CRASH = 1_000_000;
export const crashFrom = (u: number) => Math.min(MAX_CRASH, Math.max(1, Math.floor((100 * EDGE_RTP) / (1 - u) + 1e-9) / 100));

export const crash = define<{ target: number }, { point: number }>({
  id: 'crash',
  name: ['Aitvaras', 'Kite'],
  play: (r) => ({ point: crashFrom(r.next()) }),
  mult: (p, o) => (o.point >= p.target ? p.target : 0),
  rtp: () => EDGE_RTP,
  configs: [1.5, 2, 10, 100].map((target) => ({ key: '' + target, label: [`išėmimas ties ×${target}`, `cash out at ×${target}`] as const, p: { target } })),
  show: (_p, o) => [`siūlas trūko ties ×${o.point.toFixed(2)}`, `string snapped at ×${o.point.toFixed(2)}`],
});

export const limbo = define<{ target: number }, { point: number }>({
  id: 'limbo',
  name: ['Gelmė', 'Fathom'],
  play: (r) => ({ point: crashFrom(r.next()) }),
  mult: (p, o) => (o.point >= p.target ? p.target : 0),
  rtp: () => EDGE_RTP,
  configs: [1.1, 2, 25, 1000].map((target) => ({ key: '' + target, label: [`tikslas ×${target}`, `target ×${target}`] as const, p: { target } })),
  show: (_p, o) => [`pasiekta ×${o.point.toFixed(2)}`, `reached ×${o.point.toFixed(2)}`],
});

/* ---------- Dice: 10 000 baigčių, laimi intervalas ---------- */
export type DiceMode = 'under' | 'over' | 'inside' | 'outside';
export interface DiceP { mode: DiceMode; a: number; b: number }
/** Laiminčių baigčių skaičius iš 10 000. a ir b – šimtosios (0…9999). */
export function diceWins(p: DiceP) {
  if (p.mode === 'under') return p.a;
  if (p.mode === 'over') return 9999 - p.a;
  const inside = p.b - p.a + 1;
  return p.mode === 'inside' ? inside : 10000 - inside;
}
export const diceMult = (p: DiceP) => (EDGE_RTP * 10000) / diceWins(p);
export const diceHit = (p: DiceP, x: number) =>
  p.mode === 'under' ? x < p.a : p.mode === 'over' ? x > p.a : (x >= p.a && x <= p.b) === (p.mode === 'inside');

export const dice = define<DiceP, { x: number }>({
  id: 'dice',
  name: ['Matuoklė', 'Tidemark'],
  play: (r) => ({ x: Math.floor(r.next() * 10000) }),
  mult: (p, o) => (diceHit(p, o.x) ? diceMult(p) : 0),
  rtp: () => EDGE_RTP,
  configs: [
    { key: 'under50', label: ['mažiau nei 50,00', 'under 50.00'], p: { mode: 'under', a: 5000, b: 9999 } },
    { key: 'over90', label: ['daugiau nei 90,00', 'over 90.00'], p: { mode: 'over', a: 9000, b: 9999 } },
    { key: 'in25', label: ['tarp 40,00 ir 64,99', 'between 40.00 and 64.99'], p: { mode: 'inside', a: 4000, b: 6499 } },
    { key: 'under1', label: ['mažiau nei 1,00', 'under 1.00'], p: { mode: 'under', a: 100, b: 9999 } },
  ],
  show: (_p, o) => [`iškrito ${(o.x / 100).toFixed(2)}`, `rolled ${(o.x / 100).toFixed(2)}`],
});

/* ---------- Mines ---------- */
export const TILES = 25;
export interface MinesP { mines: number; open: number }
export function minesMult(mines: number, open: number) {
  let m = open ? EDGE_RTP : 1;
  for (let i = 0; i < open; i++) m *= (TILES - i) / (TILES - mines - i);
  return m;
}
export const minesField = (r: Parameters<typeof draw>[0], mines: number) => draw(r, TILES, mines);

export const mines = define<MinesP, { field: number[] }>({
  id: 'mines',
  name: ['Farvateris', 'Fairway'],
  play: (r, p) => ({ field: minesField(r, p.mines) }),
  // Simuliacijoje atidaromi pirmi `open` langeliai – minos sumaišytos, todėl vieta reikšmės neturi.
  mult: (p, o) => { for (const f of o.field) if (f < p.open) return 0; return minesMult(p.mines, p.open); },
  rtp: () => EDGE_RTP,
  configs: [[3, 3], [1, 10], [5, 5], [24, 1]].map(([m, o]) => ({ key: `${m}-${o}`, label: [`${m} min., ${o} langeliai`, `${m} mines, ${o} tiles`] as const, p: { mines: m, open: o } })),
  show: (_p, o) => [`minos: ${o.field.map((x) => x + 1).sort((a, b) => a - b).join(', ')}`, `mines: ${o.field.map((x) => x + 1).sort((a, b) => a - b).join(', ')}`],
  note: ['Vienas raundas – atidaryti nurodytą langelių skaičių ir išsiimti.', 'One round is opening the given number of tiles and cashing out.'],
});

/* ---------- Hi-Lo: begalinė kaladė, rangai 0 (A) … 12 (K) ---------- */
export type HiLoGuess = 'hi' | 'lo';
export interface HiLoStep { win: number; label: 'hiEq' | 'loEq' | 'hi' | 'lo' | 'same' }
/** Kiek iš 13 rangų laimi. Kraštuose „arba lygu“ būtų garantuota, todėl siūlomas tikslus lygumas. */
export function hiloOption(rank: number, g: HiLoGuess): HiLoStep {
  if (rank === 0) return g === 'hi' ? { win: 12, label: 'hi' } : { win: 1, label: 'same' };
  if (rank === 12) return g === 'lo' ? { win: 12, label: 'lo' } : { win: 1, label: 'same' };
  return g === 'hi' ? { win: 13 - rank, label: 'hiEq' } : { win: rank + 1, label: 'loEq' };
}
export function hiloWins(rank: number, g: HiLoGuess, next: number) {
  if (rank === 0) return g === 'hi' ? next > 0 : next === 0;
  if (rank === 12) return g === 'lo' ? next < 12 : next === 12;
  return g === 'hi' ? next >= rank : next <= rank;
}
export const cardOf = (u: number) => Math.floor(u * 52); // rangas = c % 13, rūšis = c / 13

export interface HiLoP { steps: number; policy: 'likely' | 'unlikely' }
export const hilo = define<HiLoP, { cards: number[] }>({
  id: 'hilo',
  name: ['Potvynis ir atoslūgis', 'Ebb and Flow'],
  play: (r, p) => ({ cards: Array.from({ length: p.steps + 1 }, () => cardOf(r.next())) }),
  mult(p, o) {
    let m = EDGE_RTP;
    for (let i = 0; i < p.steps; i++) {
      const rank = o.cards[i] % 13;
      const hi = hiloOption(rank, 'hi').win, lo = hiloOption(rank, 'lo').win;
      const g: HiLoGuess = (hi >= lo) === (p.policy === 'likely') ? 'hi' : 'lo';
      if (!hiloWins(rank, g, o.cards[i + 1] % 13)) return 0;
      m *= 13 / hiloOption(rank, g).win;
    }
    return m;
  },
  rtp: () => EDGE_RTP,
  configs: [
    { key: 'likely3', label: ['3 spėjimai, tikėtinesnė pusė', '3 guesses, likelier side'], p: { steps: 3, policy: 'likely' } },
    { key: 'likely6', label: ['6 spėjimai, tikėtinesnė pusė', '6 guesses, likelier side'], p: { steps: 6, policy: 'likely' } },
    { key: 'unlikely1', label: ['1 spėjimas, mažiau tikėtina pusė', '1 guess, unlikelier side'], p: { steps: 1, policy: 'unlikely' } },
  ],
  show: (_p, o) => { const s = o.cards.map((c) => 'A23456789TJQK'[c % 13] + '♠♥♦♣'[Math.floor(c / 13)]).join(' '); return [`kortos: ${s}`, `cards: ${s}`]; },
});

/* ---------- Ratas ---------- */
export const SECTORS = [10, 20, 30, 40, 50];
const rep = (n: number, m: number) => Array<number>(n).fill(m);
const MID: Record<number, number[]> = {
  10: [...rep(5, 0), ...rep(2, 1.5), 1.75, 2, 3.2],
  20: [...rep(10, 0), ...rep(4, 1.5), ...rep(4, 2), 2.4, 3.5],
  30: [...rep(15, 0), ...rep(6, 1.5), ...rep(6, 2), ...rep(2, 3), 2.85],
  40: [...rep(20, 0), ...rep(8, 1.5), ...rep(8, 2), ...rep(2, 2.5), 3, 3.8],
  50: [...rep(25, 0), ...rep(11, 1.5), ...rep(10, 2), ...rep(3, 3), 4.25],
};
/** Vienodi sektoriai tolygiai išdėstomi ratu – kad gretimi laukai neapgaudinėtų akies. */
function spread(list: number[]): number[] {
  const n = list.length, out: (number | null)[] = Array(n).fill(null);
  const groups = [...new Set(list)].map((v) => [v, list.filter((x) => x === v).length] as const).sort((a, b) => b[1] - a[1]);
  for (const [v, c] of groups) for (let i = 0; i < c; i++) {
    let at = Math.floor((i * n) / c);
    while (out[at % n] !== null) at++;
    out[at % n] = v;
  }
  return out as number[];
}
const wheelCache = new Map<string, number[]>();
export function wheelSectors(n: number, risk: Risk): number[] {
  const key = n + risk;
  let w = wheelCache.get(key);
  if (!w) {
    w = risk === 'high' ? [n * EDGE_RTP, ...rep(n - 1, 0)]
      : spread(risk === 'mid' ? MID[n] : Array.from({ length: n / 10 }, () => [0, 0, ...rep(6, 1.15), 1.5, 1.55]).flat());
    wheelCache.set(key, w);
  }
  return w;
}
export const wheel = define<{ n: number; risk: Risk }, { i: number }>({
  id: 'wheel',
  name: ['Šturvalas', 'Helm'],
  play: (r, p) => ({ i: Math.floor(r.next() * p.n) }),
  mult: (p, o) => wheelSectors(p.n, p.risk)[o.i],
  rtp: (p) => wheelSectors(p.n, p.risk).reduce((a, b) => a + b, 0) / p.n,
  configs: RISKS.flatMap((risk) => [10, 30, 50].map((n) => ({ key: `${n}-${risk}`, label: [`${n} sektorių, ${riskText[risk][0].toLowerCase()} rizika`, `${n} sectors, ${riskText[risk][1].toLowerCase()} risk`] as const, p: { n, risk } }))),
  show: (p, o) => { const m = wheelSectors(p.n, p.risk)[o.i]; return [`${o.i + 1} sektorius, ×${m}`, `sector ${o.i + 1}, ×${m}`]; },
});
