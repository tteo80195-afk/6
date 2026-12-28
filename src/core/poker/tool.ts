/** Įrankio tools/pokeris.mjs sutartis: ranka iš JSON → bankai, išmokos ir sprendimai. */
import { apply, deal, options, settle, type ActKind, type Options } from './engine';
import { equity, exactEquity } from './equity';
import { category, evalCards, parseCard } from './eval';

export interface HandIn { stacks: number[]; button: number; sb: number; bb: number; ante?: number; holes: string[][]; board: string[]; actions: [number, ActKind, number?][] }
export function run(x: HandIn) {
  try {
    const cards = [...x.holes.flat(), ...x.board].map(parseCard); if (new Set(cards).size !== cards.length) throw new Error('korta kartojasi');
    const h = deal(x), decisions: Options[] = [];
    for (const [seat, kind, to] of x.actions) { if (h.over) throw new Error('per daug veiksmų'); if (seat === h.toAct) decisions.push(options(h)); apply(h, { seat, kind, to }); }
    if (!h.over) throw new Error('ranka nebaigta: laukta ' + h.toAct);
    const board = x.board.map(parseCard), r = settle(h, x.holes.map((c) => evalCards([...c.map(parseCard), ...board])));
    return { pots: r.pots.map(({ amount, eligible }) => ({ amount, eligible })), refund: r.refund, win: r.win, stacks: r.stacks, decisions };
  } catch (e) { return { error: (e as Error).message }; }
}
export function compare(line: string) {
  const [a, b, t] = line.split('\t').slice(0, 3).map((s) => s.trim().split(/\s+/).map(parseCard)), x = evalCards([...a, ...t]), y = evalCards([...b, ...t]);
  return `${category(x)} ${category(y)} ${Math.sign(x - y)}`;
}

/** Tikimybės laimėti: visos rankos žinomos – tiksliai; `null` vietoj rankos – atsitiktinė varžovo ranka, 1 mln. atrankų. */
export function lygybe(x: { holes: (string[] | null)[]; board?: string[]; dead?: string[] }) {
  try {
    const board = (x.board ?? []).map(parseCard), dead = (x.dead ?? []).map(parseCard), known = x.holes.filter((h): h is string[] => !!h).map((h) => { if (h.length !== 2) throw new Error('rankoje turi būti dvi kortos'); return h.map(parseCard); }), all = [...known.flat(), ...board, ...dead];
    if (new Set(all).size !== all.length) throw new Error('korta kartojasi'); if (board.length > 5) throw new Error('lentoje daugiau nei 5 kortos'); if (x.holes.length < 2) throw new Error('reikia bent dviejų rankų');
    if (known.length === x.holes.length) return { method: 'tiksliai', ...exactEquity(known, board, dead) };
    if (known.length !== 1 || dead.length) throw new Error('su nežinomomis rankomis viena turi būti žinoma, dead nepalaikoma');
    const e = equity(known[0], board, x.holes.slice(1).map(() => ({ from: 0, to: 1, made: 0 })), 1e6, { next: Math.random }), rest = (1 - e) / (x.holes.length - 1); return { method: 'Monte Carlo', equity: x.holes.map((h) => (h ? e : rest)), boards: 1e6 };
  } catch (e) { return { error: (e as Error).message }; }
}
