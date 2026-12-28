import { define, type Text } from '../game';
import { pick, type Rng } from '../sg1';
import { sha256Hex } from '../sha256';

/* Dvikovos: namų dalies nėra, visi įnašai atitenka laimėtojui. 0 vieta – žaidėjas, kitos – varžovai. */

/** Bendra sėkla iš visų dalyvių slaptų skaičių (eilė pagal vietą, skyriklis „|“). */
export const jointSeed = (secrets: readonly string[]) => sha256Hex(secrets.join('|'));

export type DuelId = 'kauliukai' | 'moneta' | 'kortos' | 'minos';
/** Minų maršrutas – 10 skirtingų langelių iš 25. Jo nenurodžius, traukiamas iš srauto po lentos. */
export interface DuelP { routes?: (number[] | null)[] }
export interface DuelO { win: number; score: [number, number] }
export interface DiceO extends DuelO { rolls: [number, number, number, number][] }
export interface CoinO extends DuelO { flips: number[] }
export interface CardsO extends DuelO { pairs: [number, number][] }
export interface MinesO extends DuelO { bombs: number[]; routes: [number[], number[]] }
export const TILES = 25, BOMBS = 5, ROUTE = 10, SERIES = 3, MAX_WAR = 10;
/** Kortos vertė kare: tūzas stipriausias. */
export const power = (c: number) => (c % 13 === 0 ? 13 : c % 13);

export const playDice = (r: Rng): DiceO => {
  const rolls: DiceO['rolls'] = [], d = () => 1 + Math.floor(r.next() * 6);
  for (;;) { const x: [number, number, number, number] = [d(), d(), d(), d()], a = x[0] + x[1], b = x[2] + x[3]; rolls.push(x); if (a !== b) return { rolls, score: [a, b], win: a > b ? 0 : 1 }; }
};
export const playCoin = (r: Rng): CoinO => {
  const flips: number[] = [], score: [number, number] = [0, 0];
  while (score[0] < SERIES && score[1] < SERIES) { const f = Math.floor(r.next() * 2); flips.push(f); score[f]++; }
  return { flips, score, win: score[0] === SERIES ? 0 : 1 };
};
export const playCards = (r: Rng): CardsO => {
  const d = pick(r, 52, MAX_WAR * 2), pairs: CardsO['pairs'] = [];
  for (let k = 0; k < MAX_WAR; k++) { const a = d[2 * k], b = d[2 * k + 1]; pairs.push([a, b]); if (power(a) !== power(b)) return { pairs, score: [power(a), power(b)], win: power(a) > power(b) ? 0 : 1 }; }
  return { pairs, score: [0, 0], win: -1 }; // dešimt vienodų porų iš eilės – bankas dalijamas
};
export const validRoute = (x: unknown): x is number[] => Array.isArray(x) && x.length === ROUTE && new Set(x).size === ROUTE && x.every((t) => Number.isInteger(t) && t >= 0 && t < TILES);
export const playMines = (r: Rng, p: DuelP): MinesO => {
  const bombs = pick(r, TILES, BOMBS), one = (i: number) => (p.routes?.[i] ? p.routes[i]! : pick(r, TILES, ROUTE)), routes: [number[], number[]] = [one(0), one(1)];
  const go = (x: number[]) => { const k = x.findIndex((t) => bombs.includes(t)); return k < 0 ? ROUTE : k; }, score: [number, number] = [go(routes[0]), go(routes[1])];
  return { bombs, routes, score, win: score[0] === score[1] ? -1 : score[0] > score[1] ? 0 : 1 };
};
export const DUELS = { moneta: playCoin, kauliukai: playDice, kortos: playCards, minos: playMines } as Record<DuelId, (r: Rng, p: DuelP) => DuelO>;
export const DUEL_NAMES: Record<DuelId, Text> = { moneta: ['Moneta', 'Coin'], kauliukai: ['Kauliukai', 'Dice'], kortos: ['Kortų karas', 'Card war'], minos: ['Minų lenktynės', 'Mine race'] };

export const DUEL_SHORT: Record<DuelId, Text> = { moneta: ['Moneta', 'Coin'], kauliukai: ['Kauliukai', 'Dice'], kortos: ['Kortos', 'Cards'], minos: ['Minos', 'Mines'] };

const RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], won = (w: number): Text => (w < 0 ? ['lygiosios, bankas per pusę', 'a tie, the pot is split'] : w ? ['laimi varžovas', 'opponent wins'] : ['laimi žaidėjas', 'player wins']);
const both = (a: string, b: string, w: number): Text => [`${a}; ${won(w)[0]}`, `${b}; ${won(w)[1]}`];
const base = { mult: (_: DuelP, o: DuelO) => (o.win < 0 ? 1 : o.win ? 0 : 2), rtp: () => 1, configs: [{ key: 'dviese', label: ['Dviese', 'Two players'] as Text, p: {} as DuelP }], note: ['Namų dalies nėra: laimėtojas gauna abu įnašus.', 'There is no house share: the winner gets both stakes.'] as Text };
export const dvMoneta = define<DuelP, CoinO>({ ...base, id: 'dv-moneta', name: ['Monetos dvikova', 'Coin duel'], play: playCoin, show: (_, o) => both(o.flips.map((f) => 'SM'[f]).join('') + ` ${o.score.join(':')}`, o.flips.map((f) => 'SM'[f]).join('') + ` ${o.score.join(':')}`, o.win) });
export const dvKauliukai = define<DuelP, DiceO>({ ...base, id: 'dv-kauliukai', name: ['Kauliukų dvikova', 'Dice duel'], play: playDice, show: (_, o) => { const t = o.rolls.map((x) => `${x[0]}+${x[1]}:${x[2]}+${x[3]}`).join(', '); return both(t, t, o.win); } });
export const dvKortos = define<DuelP, CardsO>({ ...base, id: 'dv-kortos', name: ['Kortų karas', 'Card war'], play: playCards, show: (_, o) => { const t = o.pairs.map((x) => x.map((c) => RK[c % 13]).join(':')).join(', '); return both(t, t, o.win); } });
export const dvMinos = define<DuelP, MinesO>({ ...base, id: 'dv-minos', name: ['Minų lenktynės', 'Mine race'], play: playMines, show: (_, o) => both(`nueita ${o.score.join(':')}, minos ${o.bombs.join(' ')}`, `reached ${o.score.join(':')}, mines ${o.bombs.join(' ')}`, o.win) });

/* ---------- Bendras katilas ---------- */
export interface PotP { stakes: number[] }
export interface PotO { ticket: number; win: number }
export const katilas = define<PotP, PotO>({
  id: 'dv-katilas', name: ['Bendras katilas', 'Shared pot'],
  play: (r, p) => { const all = p.stakes.reduce((a, b) => a + b, 0), ticket = Math.floor(r.next() * all); let k = 0, s = p.stakes[0]; while (ticket >= s) s += p.stakes[++k]; return { ticket, win: k }; },
  mult: (p, o) => (o.win ? 0 : p.stakes.reduce((a, b) => a + b, 0) / p.stakes[0]), pay: (p, o) => (o.win ? 0 : p.stakes.reduce((a, b) => a + b, 0)), rtp: () => 1,
  configs: [{ key: '1-3-6', label: ['10 % katilo', '10% of the pot'], p: { stakes: [1, 3, 6] } }, { key: '4x', label: ['4 po lygiai', '4 equal'], p: { stakes: [1, 1, 1, 1] } }],
  note: ['Galimybė laimėti lygi tavo daliai katile. Namų dalies nėra.', 'Your chance equals your share of the pot. There is no house share.'],
  show: (p, o) => [`bilietas ${o.ticket} iš ${p.stakes.reduce((a, b) => a + b, 0)}, laimi ${o.win + 1} vieta`, `ticket ${o.ticket} of ${p.stakes.reduce((a, b) => a + b, 0)}, seat ${o.win + 1} wins`],
});

/* ---------- Lenktynės ---------- */
export const TRACK = 40;
export interface RaceP { n: number }
export interface RaceO { steps: number[][]; win: number }
export const lenktynes = define<RaceP, RaceO>({
  id: 'dv-lenktynes', name: ['Laivelių lenktynės', 'Boat race'],
  play: (r, p) => {
    const pos = Array(p.n).fill(0) as number[], steps: number[][] = []; let run = pos.map((_, i) => i);
    for (;;) {
      for (const i of run) pos[i] += 1 + Math.floor(r.next() * 6);
      steps.push([...pos]); const m = Math.max(...run.map((i) => pos[i])); if (m < TRACK) continue;
      run = run.filter((i) => pos[i] === m); if (run.length === 1) return { steps, win: run[0] }; // vienodai toli – plaukia tik lyderiai
    }
  },
  mult: (p, o) => (o.win ? 0 : p.n), rtp: () => 1,
  configs: [2, 4, 6].map((n) => ({ key: 'n' + n, label: [`${n} laiveliai`, `${n} boats`] as Text, p: { n } })),
  note: ['Visi įnašai vienodi, visi laiveliai turi lygias galimybes. Namų dalies nėra.', 'All stakes are equal and every boat has the same chance. There is no house share.'],
  show: (_, o) => [`laimi ${o.win + 1} takelis po ${o.steps.length} yrių`, `lane ${o.win + 1} wins after ${o.steps.length} strokes`],
});

/* ---------- Turnyras ---------- */
export const CUP_PAYS: Record<number, number[]> = { 4: [65, 35], 8: [65, 35], 16: [50, 25, 12.5, 12.5] };
export type CupGame = 'moneta' | 'kauliukai' | 'kortos';
export interface CupP { n: number; game: CupGame; fee: number }
export interface Match { a: number; b: number; o: DuelO; win: number }
export interface CupO { rounds: Match[][]; place: number }
/** Prizai žetonų vienetais: trupmenos atitenka pirmai vietai, suma visada lygi įnašams. */
export const cupPrizes = (n: number, fee: number) => { const all = n * fee, x = CUP_PAYS[n].map((k) => Math.floor((all * k) / 100)); x[0] += all - x.reduce((a, b) => a + b, 0); return x; };
export const cupPrize = (p: CupP, place: number) => cupPrizes(p.n, p.fee)[place - 1] ?? 0;
/** Vieta pagal tai, kelintame rate iškrista: finalas – 2, pusfinalis – 3 (abu), ketvirtfinalis – 5… */
export const cupPlace = (rounds: Match[][], i: number) => { for (let k = 0; k < rounds.length; k++) { const m = rounds[k].find((x) => x.a === i || x.b === i); if (m && m.win !== i) return rounds[k].length + 1; } return 1; };
export const turnyras = define<CupP, CupO>({
  id: 'dv-turnyras', name: ['Dvikovų turnyras', 'Duel cup'],
  play: (r, p) => {
    let alive = Array.from({ length: p.n }, (_, i) => i); const rounds: Match[][] = [];
    while (alive.length > 1) {
      const row: Match[] = [];
      for (let k = 0; k < alive.length; k += 2) { let o = DUELS[p.game](r, {}); while (o.win < 0) o = DUELS[p.game](r, {}); row.push({ a: alive[k], b: alive[k + 1], o, win: o.win ? alive[k + 1] : alive[k] }); }
      rounds.push(row); alive = row.map((m) => m.win);
    }
    return { rounds, place: cupPlace(rounds, 0) };
  },
  mult: (p, o) => cupPrize(p, o.place) / p.fee, pay: (p, o) => cupPrize(p, o.place), rtp: () => 1,
  configs: ([[4, 'moneta'], [8, 'kauliukai'], [16, 'moneta']] as [number, CupGame][]).map(([n, game]) => ({ key: `${n}-${game}`, label: [`${n} vietos`, `${n} seats`] as Text, p: { n, game, fee: 100_000 } })),
  note: ['Visi įnašai grąžinami prizinėms vietoms. Namų dalies nėra.', 'All entries are paid back to the top places. There is no house share.'],
  show: (p, o) => [`${o.place}-a vieta iš ${p.n}`, `place ${o.place} of ${p.n}`],
});
export const DV_GAMES = [dvMoneta, dvKauliukai, dvKortos, dvMinos, katilas, lenktynes, turnyras];
export const DUEL_DEFS = { moneta: dvMoneta, kauliukai: dvKauliukai, kortos: dvKortos, minos: dvMinos } as const;
