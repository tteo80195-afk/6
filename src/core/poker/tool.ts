/** Įrankio tools/pokeris.mjs sutartis: ranka iš JSON → bankai, išmokos ir sprendimai. */
import { apply, deal, options, settle, type ActKind, type Options } from './engine';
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
