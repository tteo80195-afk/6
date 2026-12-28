/**
 * Blackjack treniruoklis: bazinės strategijos lentelės langeliai ir kiekvienos klaidos kaina.
 *
 * Langelis – pirmosios dvi žaidėjo kortos (eilutė) ir dalytojo korta (stulpelis: 2…9, 10, A). Poros turi savo eilutes,
 * todėl, pavyzdžiui, „16“ yra 10+6 ir 9+7, o 8+8 – atskirai. Blackjack nėra sprendimas ir į lentelę nepatenka.
 *
 * Veiksmo vertė – vidurkis per visas langelio rankas, pasvertas jų tikimybe dalinant iš pilnų 6 kaladžių ir žinant, kad
 * dalytojas blackjack neturi (peek). Po veiksmo toliau žaidžiama pagal tą pačią lentelę (DAS, skaidymas iki 4 rankų).
 * Taigi tai, ką rodytų simuliacija „atsitiktinis dalinimas, kai ranka ir dalytojo korta iš šio langelio“.
 * Klaidos kaina = vertė(teisingas) − vertė(pasirinktas), pradinio statymo dalimis. Skaičiai – src/data/bjkaina.json
 * (tools/bjkaina.mjs), nes visų langelių skaičiavimas naršyklėje truktų per ilgai.
 */
import { basic, type Act } from './blackjack';
import { basicPolicy, fullCount, solver } from './bjev';
import data from '../../data/bjkaina.json';

export type Move = 'hit' | 'stand' | 'double' | 'split';
export const MOVES: readonly Move[] = ['hit', 'stand', 'double', 'split'];
export type Kind = 'hard' | 'soft' | 'pair';
export interface Row { id: string; name: string; kind: Kind; hands: [number, number][]; easy: boolean }

const span = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** Visos dviejų skirtingų verčių be tūzo rankos, kurių suma nuo a iki b. */
const hard = (a: number, b = a) => span(2, 10).flatMap((x) => span(x + 1, 10).filter((y) => x + y >= a && x + y <= b).map((y) => [x, y] as [number, number]));
/** Eilutės ta pačia tvarka kaip strategijos lentelėje. `easy` – sprendimas visada tas pats, todėl tokios rankos duodamos rečiau. */
export const ROWS: readonly Row[] = [
  { id: 'h8', name: '5–8', kind: 'hard', hands: hard(5, 8), easy: true },
  ...span(9, 16).map((t): Row => ({ id: 'h' + t, name: String(t), kind: 'hard', hands: hard(t), easy: false })),
  { id: 'h17', name: '17+', kind: 'hard', hands: hard(17, 19), easy: true },
  ...span(2, 7).map((v): Row => ({ id: 's' + (v + 11), name: 'A ' + v, kind: 'soft', hands: [[1, v]], easy: false })),
  { id: 's19', name: 'A 8+', kind: 'soft', hands: [[1, 8], [1, 9]], easy: true },
  ...span(1, 10).map((v): Row => ({ id: 'p' + v, name: v === 1 ? 'A A' : `${v} ${v}`, kind: 'pair', hands: [[v, v]], easy: v === 10 })),
];
export const COLS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'] as const;
export const upOf = (col: number) => (col === 9 ? 1 : col + 2);
export const rowById = (id: string) => ROWS.find((r) => r.id === id)!;
export const movesOf = (r: Row): readonly Move[] => (r.kind === 'pair' ? MOVES : MOVES.slice(0, 3));

/** Teisingas veiksmas – ta pati funkcija, kuria remiasi žaidimo patarėjas ir RTP simuliacija. */
const RIGHT = new Map(ROWS.map((r) => [r.id, COLS.map((_, c) => basic(r.hands[0].map((v) => v - 1), upOf(c) - 1, movesOf(r) as Act[]) as Move)]));
export const right = (row: string, col: number) => RIGHT.get(row)![col];

/** Tikslios visų langelio veiksmų vertės (lėta: naudoja tik tools/bjkaina.mjs ir testai). */
export function cellEvs(row: Row, col: number): Partial<Record<Move, number>> {
  const up = upOf(col), out: Partial<Record<Move, number>> = {}; let sum = 0;
  for (const [a, b] of row.hands) {
    const cnt = fullCount(); let p = a === b ? 1 : 2, n = 312;
    for (const v of [up, a, b]) { p *= cnt[v]-- / n--; }
    p *= 1 - (up === 1 ? cnt[10] : up === 10 ? cnt[1] : 0) / n; // dalytojas blackjack neturi
    const s = solver(cnt, up, basicPolicy), h = a + b, ace = a === 1;
    for (const m of movesOf(row)) out[m] = (out[m] ?? 0) + p * (m === 'hit' ? s.hit(h, ace) : m === 'stand' ? s.stand(h, ace) : m === 'double' ? s.dbl(h, ace) : s.splitChart(a));
    sum += p;
  }
  for (const m of movesOf(row)) out[m]! /= sum;
  return out;
}

/** Iš anksto suskaičiuotos vertės, šimtatūkstantosiomis statymo dalimis: eilutė → stulpelis → [imti, stovėti, dubliuoti, skaidyti]. */
const EVS = data as Record<string, number[][]>;
/** Veiksmo vertė pradinio statymo dalimis. */
export const evOf = (row: string, col: number, m: Move) => EVS[row][col][MOVES.indexOf(m)] / 1e5;
/** Klaidos kaina pradinio statymo dalimis; teisingo veiksmo – 0. */
export const costOf = (row: string, col: number, m: Move) => (EVS[row][col][MOVES.indexOf(right(row, col))] - EVS[row][col][MOVES.indexOf(m)]) / 1e5;

/** Langelio istorija: kiek atsakyta, kiek klaidų, kiek teisingų iš eilės, bendra klaidų kaina, paskutinis klaidingas veiksmas. */
export interface Cell { n: number; bad: number; run: number; cost: number; did?: Move }
export type Cells = Record<string, Cell>;
export const cellKey = (row: string, col: number) => `${row}-${col}`;
export const parseKey = (k: string) => { const i = k.lastIndexOf('-'); return { row: k.slice(0, i), col: Number(k.slice(i + 1)) }; };
export const okCell = (x: any, k: string) => /^[hsp]\d+-\d$/.test(k) && !!rowById(parseKey(k).row) && [x.n, x.bad, x.run].every((v) => Number.isSafeInteger(v) && v >= 0) && x.bad <= x.n && Number.isFinite(x.cost) && x.cost >= 0 && (x.did === undefined || MOVES.includes(x.did));
export function note(cells: Cells, row: string, col: number, m: Move): Cells {
  const k = cellKey(row, col), o = cells[k] ?? { n: 0, bad: 0, run: 0, cost: 0 }, ok = m === right(row, col);
  return { ...cells, [k]: ok ? { ...o, n: o.n + 1, run: o.run + 1 } : { n: o.n + 1, bad: o.bad + 1, run: 0, cost: o.cost + costOf(row, col, m), did: m } };
}

/** Langelis laikomas išmoktu, kai po paskutinės klaidos teisingai atsakyta tiek kartų iš eilės. */
export const LEARNED = 3;
const AGAIN = 0.4;
export interface Spot { row: string; col: number; hand: [number, number] }
function weighted<X>(list: readonly X[], w: (x: X) => number, u: number): X {
  let r = u * list.reduce((s, x) => s + w(x), 0);
  for (const x of list) if ((r -= w(x)) < 0) return x;
  return list[list.length - 1];
}
/**
 * Kita situacija. 40 % atvejų – iš dar neišmoktų langelių, kuriuose klysta (dažniau ten, kur klaidų daugiau),
 * kitaip – bet kuris rinkinio langelis; eilutės, kur sprendimas visada tas pats, tris kartus retesnės. Ką tik buvę nekartojami.
 */
export function pick(set: Kind | 'all', cells: Cells, recent: readonly string[], rnd: () => number): Spot {
  const all = ROWS.filter((r) => set === 'all' || r.kind === set).flatMap((r) => COLS.map((_, col) => ({ r, col, k: cellKey(r.id, col) }))).filter((x) => !recent.includes(x.k));
  const weak = all.filter((x) => cells[x.k]?.bad && cells[x.k].run < LEARNED);
  const x = weak.length && rnd() < AGAIN ? weighted(weak, (x) => cells[x.k].bad, rnd()) : weighted(all, (x) => (x.r.easy ? 1 : 3), rnd());
  return { row: x.r.id, col: x.col, hand: weighted(x.r.hands, (h) => (h[1] === 10 ? 4 : 1), rnd()) };
}
