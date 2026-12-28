import { define } from '../game';
import { pick } from '../sg1';
import { floor4 } from '../units';
import { WHEEL } from './tables';
import { C } from './keno';
import { RISKS, riskText, type Risk } from './plinko';

export const EDGE_RTP = 0.99;

/* ---------- Crash ir limbo: tas pats skirstinys P(x ≥ m) = 0,99 / m ---------- */
export const MAX_CRASH = 1_000_000;
export const crashFrom = (u: number) => Math.min(MAX_CRASH, Math.max(1, Math.floor(99 / (1 - u)) / 100));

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
  name: ['Šulinys', 'Well'],
  play: (r) => ({ point: crashFrom(r.next()) }),
  mult: (p, o) => (o.point >= p.target ? p.target : 0),
  rtp: () => EDGE_RTP,
  configs: [1.1, 2, 25, 1000].map((target) => ({ key: '' + target, label: [`tikslas ×${target}`, `target ×${target}`] as const, p: { target } })),
  show: (_p, o) => [`pasiekta ×${o.point.toFixed(2)}`, `reached ×${o.point.toFixed(2)}`],
});

/* ---------- Dice: 10 000 baigčių, laimi intervalas ---------- */
export type DiceMode = 'under' | 'over' | 'inside' | 'outside';
/** a ir b – šimtosios (0…9999). „Mažiau nei a“: x < a; „nuo a“: x ≥ a; intervalas a…b imtinai. */
export interface DiceP { mode: DiceMode; a: number; b: number }
export function diceWins(p: DiceP) {
  if (p.mode === 'under') return p.a;
  if (p.mode === 'over') return 10000 - p.a;
  const inside = p.b - p.a + 1;
  return p.mode === 'inside' ? inside : 10000 - inside;
}
export const diceMult = (p: DiceP) => floor4(9900, diceWins(p));
export const diceHit = (p: DiceP, x: number) =>
  p.mode === 'under' ? x < p.a : p.mode === 'over' ? x >= p.a : (x >= p.a && x <= p.b) === (p.mode === 'inside');

export const dice = define<DiceP, { x: number }>({
  id: 'dice',
  name: ['Matuoklė', 'Gauge'],
  play: (r) => ({ x: Math.floor(r.next() * 10000) }),
  mult: (p, o) => (diceHit(p, o.x) ? diceMult(p) : 0),
  rtp: (p) => (diceMult(p) * diceWins(p)) / 10000,
  configs: [
    { key: 'under49.5', label: ['mažiau nei 49,50', 'under 49.50'], p: { mode: 'under', a: 4950, b: 9999 } },
    { key: 'over90', label: ['nuo 90,00', 'from 90.00'], p: { mode: 'over', a: 9000, b: 9999 } },
    { key: 'in25', label: ['tarp 40,00 ir 64,99', 'between 40.00 and 64.99'], p: { mode: 'inside', a: 4000, b: 6499 } },
    { key: 'under1', label: ['mažiau nei 1,00', 'under 1.00'], p: { mode: 'under', a: 100, b: 9999 } },
  ],
  show: (_p, o) => [`iškrito ${(o.x / 100).toFixed(2)}`, `rolled ${(o.x / 100).toFixed(2)}`],
});

/* ---------- Mines ---------- */
export const TILES = 25;
export interface MinesP { mines: number; open: number }
/** floor4(0,99 · C(25,k) / C(25−m,k)); neatidarius nieko – statymas nepakitęs. */
export const minesMult = (mines: number, open: number) => (open ? Math.floor((9900 * C(TILES, open)) / C(TILES - mines, open)) / 10000 : 1);
export const minesP = (mines: number, open: number) => C(TILES - mines, open) / C(TILES, open);
export const minesField = (r: Parameters<typeof pick>[0], mines: number) => pick(r, TILES, mines);

export const mines = define<MinesP, { field: number[] }>({
  id: 'mines',
  name: ['Kiemo minos', 'Yard Mines'],
  play: (r, p) => ({ field: minesField(r, p.mines) }),
  // Simuliacijoje atidaromi pirmi `open` langeliai – minos sumaišytos, todėl vieta reikšmės neturi.
  mult: (p, o) => { for (const f of o.field) if (f < p.open) return 0; return minesMult(p.mines, p.open); },
  rtp: (p) => minesMult(p.mines, p.open) * minesP(p.mines, p.open),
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
/** floor4(0,99 · ∏ 13/w) – 0,99 pritaikoma vieną kartą visai grandinei. */
export function hiloChain(wins: readonly number[]) {
  if (!wins.length) return 1;
  let a = 9900n, b = 1n;
  for (const w of wins) { a *= 13n; b *= BigInt(w); }
  return Number(a / b) / 10000;
}
export const HILO_MAX = 52;
export const cardOf = (u: number) => Math.floor(u * 52); // rangas = c % 13, rūšis = c / 13

export interface HiLoP { steps: number; policy: 'likely' | 'unlikely' }
/** Tikslus RTP su nukirtimu: perrenkami visi rangų keliai (13^žingsnių), sugrupuoti pagal laiminčių rangų rinkinį. */
const hiloCache = new Map<string, number>();
function hiloRtp(p: HiLoP) {
  const key = p.steps + p.policy; let v = hiloCache.get(key);
  if (v !== undefined) return v;
  // Būsena: dabartinis rangas ir surūšiuotas laimėjusių svorių sąrašas → tikimybė.
  let st = new Map<string, { rank: number; wins: number[]; p: number }>();
  for (let r = 0; r < 13; r++) st.set('' + r, { rank: r, wins: [], p: 1 / 13 });
  for (let i = 0; i < p.steps; i++) {
    const nx: typeof st = new Map();
    for (const s of st.values()) {
      const hi = hiloOption(s.rank, 'hi').win, lo = hiloOption(s.rank, 'lo').win, g: HiLoGuess = (hi >= lo) === (p.policy === 'likely') ? 'hi' : 'lo';
      const wins = [...s.wins, hiloOption(s.rank, g).win].sort((a, b) => a - b);
      for (let n = 0; n < 13; n++) if (hiloWins(s.rank, g, n)) {
        const k = n + '|' + wins.join(); const e = nx.get(k);
        if (e) e.p += s.p / 13; else nx.set(k, { rank: n, wins, p: s.p / 13 });
      }
    }
    st = nx;
  }
  v = 0; for (const s of st.values()) v += s.p * hiloChain(s.wins);
  hiloCache.set(key, v);
  return v;
}
export const hilo = define<HiLoP, { cards: number[] }>({
  id: 'hilo',
  name: ['Aukštyn žemyn', 'Up and Down'],
  play: (r, p) => ({ cards: Array.from({ length: p.steps + 1 }, () => cardOf(r.next())) }),
  mult(p, o) {
    const wins: number[] = [];
    for (let i = 0; i < p.steps; i++) {
      const rank = o.cards[i] % 13;
      const hi = hiloOption(rank, 'hi').win, lo = hiloOption(rank, 'lo').win;
      const g: HiLoGuess = (hi >= lo) === (p.policy === 'likely') ? 'hi' : 'lo';
      if (!hiloWins(rank, g, o.cards[i + 1] % 13)) return 0;
      wins.push(hiloOption(rank, g).win);
    }
    return hiloChain(wins);
  },
  rtp: (p) => hiloRtp(p),
  configs: [
    { key: 'likely3', label: ['3 spėjimai, tikėtinesnė pusė', '3 guesses, likelier side'], p: { steps: 3, policy: 'likely' } },
    { key: 'likely6', label: ['6 spėjimai, tikėtinesnė pusė', '6 guesses, likelier side'], p: { steps: 6, policy: 'likely' } },
    { key: 'unlikely1', label: ['1 spėjimas, mažiau tikėtina pusė', '1 guess, unlikelier side'], p: { steps: 1, policy: 'unlikely' } },
  ],
  show: (_p, o) => { const s = o.cards.map((c) => 'A23456789TJQK'[c % 13] + '♠♥♦♣'[Math.floor(c / 13)]).join(' '); return [`kortos: ${s}`, `cards: ${s}`]; },
});

/* ---------- Ratas ---------- */
export const SECTORS = [10, 30, 50];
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
    w = spread(WHEEL[`${n}_${risk}`].flatMap(([m, c]) => Array<number>(c).fill(m)));
    wheelCache.set(key, w);
  }
  return w;
}
export const wheel = define<{ n: number; risk: Risk }, { i: number }>({
  id: 'wheel',
  name: ['Vėjarodis', 'Weathervane'],
  play: (r, p) => ({ i: Math.floor(r.next() * p.n) }),
  mult: (p, o) => wheelSectors(p.n, p.risk)[o.i],
  rtp: (p) => wheelSectors(p.n, p.risk).reduce((a, b) => a + b, 0) / p.n,
  configs: RISKS.flatMap((risk) => [10, 30, 50].map((n) => ({ key: `${n}_${risk}`, label: [`${n} sektorių, ${riskText[risk][0].toLowerCase()} rizika`, `${n} sectors, ${riskText[risk][1].toLowerCase()} risk`] as const, p: { n, risk } }))),
  show: (p, o) => { const m = wheelSectors(p.n, p.risk)[o.i]; return [`${o.i + 1} sektorius, ×${m}`, `sector ${o.i + 1}, ×${m}`]; },
});
