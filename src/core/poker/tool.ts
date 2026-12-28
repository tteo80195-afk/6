/** Įrankio tools/pokeris.mjs sutartis: ranka iš JSON → bankai, išmokos ir sprendimai. */
import { apply, deal, options, settle, type ActKind, type Options, type Variant } from './engine';
import { equity, exactEquity } from './equity';
import { category, evalHand, evalOmaha, parseCard } from './eval';

export interface HandIn { variantas?: Variant; stacks: number[]; button: number; sb: number; bb: number; ante?: number; holes: string[][]; board: string[]; actions: [number, ActKind, number?][] }
/** Omahoje rankose po 4 kortas; numetusiojo ranka gali būti nenurodyta. */
const cardsIn = (v: Variant | undefined) => { if (v !== undefined && v !== 'holdem' && v !== 'omaha') throw new Error('nežinomas variantas: ' + v); return v === 'omaha' ? 4 : 2; };
export function run(x: HandIn) {
  try {
    const size = cardsIn(x.variantas); if (x.holes.some((c) => c && (size === 4 ? c.length && c.length !== 4 : c.length > 2))) throw new Error(size === 4 ? 'omahos rankoje turi būti keturios kortos' : 'rankoje daugiau nei dvi kortos: nurodyk "variantas":"omaha"');
    const cards = [...x.holes.flatMap((c) => c ?? []), ...x.board].map(parseCard); if (new Set(cards).size !== cards.length) throw new Error('korta kartojasi');
    const h = deal({ ...x, variant: x.variantas }), decisions: Options[] = [];
    for (const [seat, kind, to] of x.actions) { if (h.over) throw new Error('per daug veiksmų'); if (seat === h.toAct) decisions.push(options(h)); apply(h, { seat, kind, to }); }
    if (!h.over) throw new Error('ranka nebaigta: laukta ' + h.toAct);
    const board = x.board.map(parseCard), r = settle(h, x.holes.map((c) => (x.variantas === 'omaha' ? evalOmaha : evalHand)((c ?? []).map(parseCard), board)));
    return { pots: r.pots.map(({ amount, eligible }) => ({ amount, eligible })), refund: r.refund, win: r.win, stacks: r.stacks, decisions };
  } catch (e) { return { error: (e as Error).message }; }
}
/** Rankos po 4 kortas vertinamos pagal Omahą (lygiai dvi savos ir trys lentos). */
export function compare(line: string) {
  const [a, b, t] = line.split('\t').slice(0, 3).map((s) => s.trim().split(/\s+/).map(parseCard)), x = evalHand(a, t), y = evalHand(b, t);
  return `${category(x)} ${category(y)} ${Math.sign(x - y)}`;
}

/** Tikimybės laimėti: visos rankos žinomos – tiksliai; `null` vietoj rankos – atsitiktinė varžovo ranka, 1 mln. atrankų. */
export function lygybe(x: { variantas?: Variant; holes: (string[] | null)[]; board?: string[]; dead?: string[] }) {
  try {
    const size = cardsIn(x.variantas ?? (x.holes.some((h) => h?.length === 4) ? 'omaha' : undefined)), board = (x.board ?? []).map(parseCard), dead = (x.dead ?? []).map(parseCard), known = x.holes.filter((h): h is string[] => !!h).map((h) => { if (h.length !== size) throw new Error(size === 4 ? 'rankoje turi būti keturios kortos' : 'rankoje turi būti dvi kortos'); return h.map(parseCard); }), all = [...known.flat(), ...board, ...dead];
    if (new Set(all).size !== all.length) throw new Error('korta kartojasi'); if (board.length > 5) throw new Error('lentoje daugiau nei 5 kortos'); if (x.holes.length < 2) throw new Error('reikia bent dviejų rankų');
    if (known.length === x.holes.length) return { method: 'tiksliai', ...exactEquity(known, board, dead) };
    if (known.length !== 1 || dead.length) throw new Error('su nežinomomis rankomis viena turi būti žinoma, dead nepalaikoma');
    const e = equity(known[0], board, x.holes.slice(1).map(() => ({ from: 0, to: 1, made: 0 })), size === 4 ? 2e5 : 1e6, { next: Math.random }), rest = (1 - e) / (x.holes.length - 1); return { method: 'Monte Carlo', equity: x.holes.map((h) => (h ? e : rest)), boards: size === 4 ? 2e5 : 1e6 };
  } catch (e) { return { error: (e as Error).message }; }
}
