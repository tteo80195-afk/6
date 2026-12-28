/** Pokerio mokyklos testų situacijos: node tools/mokyklostestas.mjs. Kiekvienas veiksmas sužaidžiamas iki galo su tuo pačiu varikliu ir botais. */
import { Rollout } from '../src/core/poker/rollout';
import { evalCards } from '../src/core/poker/eval';
import { outsOf } from '../src/core/poker/mokykla';
import { seeded } from '../src/core/poker/drill';
import { BB, SB, STACK, spotHand, type Spot } from '../src/core/poker/egzaminas';
import { options, type ActKind } from '../src/core/poker/engine';
import type { Played } from '../src/core/poker/review';

const r = (c: number) => (c % 13 + 12) % 13, suited = (h: number[]) => ((h[0] / 13) | 0) === ((h[1] / 13) | 0);
export const plays = (h: number[]) => r(h[0]) === r(h[1]) || (r(h[0]) >= 8 && r(h[1]) >= 8) || (suited(h) && Math.max(r(h[0]), r(h[1])) === 12);
export const early = (h: number[]) => { const [a, b] = [r(h[0]), r(h[1])].sort((x, y) => y - x); return a === b ? a >= 5 : a === 12 ? b >= 10 || (b === 9 && suited(h)) : a === 11 && b === 10 && suited(h); };
export const top = (h: number[], b: number[]) => h.some((c) => r(c) === Math.max(...b.map(r)));
const cat = (h: number[], b: number[]) => evalCards([...h, ...b]) >> 20;
const PRE: Spot['moves'] = [[0, 'raiseTo', 60], [1, 'call', 0]], pass: Spot['moves'] = [[1, 'check', 0], [0, 'check', 0]];

/** Situacija pagal temą ir ką joje liepia pamokos taisyklė; null – kortos netinka. */
export function make(t: number, seed: number): { s: Spot; want: ActKind } | null {
  const q = seeded(seed), a = Array.from({ length: 52 }, (_, i) => i); for (let i = 0; i < 7; i++) { const j = i + ((q.next() * (52 - i)) | 0); [a[i], a[j]] = [a[j], a[i]]; }
  const hole = a.slice(0, 2), b = a.slice(2, 7), bots = ['tvarkingas', 'klijuotojas', 'uola', 'spaudejas', 'skaiciuotojas'], out = (want: ActKind, s: Partial<Spot>) => ({ want, s: { t, button: 3, bots, hole, board: [] as number[], moves: [] as Spot['moves'], opts: [] as Spot['opts'], err: 0, ...s } });
  const duel = (want: ActKind, cards: number, moves: Spot['moves'], bot: string) => out(want, { button: 0, bots: [bot], board: b.slice(0, cards), moves: [...PRE, ...moves] });
  if (t === 0) return plays(hole) ? null : out('fold', {});
  if (t === 1) return early(hole) ? out('raiseTo', {}) : null;
  if (t === 2) return plays(hole) && !early(hole) ? out('fold', {}) : null;
  if (t === 3) return plays(hole) && !early(hole) ? out('raiseTo', { button: 0, moves: [[3, 'fold', 0], [4, 'fold', 0], [5, 'fold', 0]] }) : null;
  const f = b.slice(0, 3), n = b.slice(0, 4);
  if (!plays(hole)) return null;
  if (t === 4) return cat(hole, f) === 1 && top(hole, f) && r(hole[0]) !== r(hole[1]) ? duel('raiseTo', 3, [[1, 'check', 0]], 'klijuotojas') : null;
  if (t === 5 || t === 6) { if (cat(hole, n) > 0 || cat(hole, b.slice(0, 4)) > 3) return null; const o = outsOf(hole, n).length, bet = t === 5 ? 20 : 120; if (o < 8 || o > 9) return null; return duel((o * 2) / 100 >= bet / (120 + 2 * bet) ? 'call' : 'fold', 4, [...pass, [1, 'raiseTo', bet]], 'uola'); }
  if (t === 7) return cat(hole, f) === 1 && cat(f, []) === 0 && !top(hole, f) && outsOf(hole, f).length === 0 && (r(hole[0]) !== r(hole[1]) || r(hole[0]) < Math.max(...f.map(r))) ? duel('fold', 3, [[1, 'raiseTo', 120]], 'uola') : null;
  if (t === 8) return cat(hole, b) === 0 ? duel('check', 5, [...pass, ...pass, [1, 'check', 0]], 'klijuotojas') : null;
  return cat(hole, b) >= 2 && cat(hole, b) > cat(b, []) + 1 ? duel('call', 5, [...pass, ...pass, [1, 'raiseTo', 80]], 'spaudejas') : null;
}
/** Įkainoja veiksmus. Visada du aiškūs veiksmai; prieš flopą – mesti arba kelti iki 3 blindų (vien atsakyti testas nesiūlo, nes šioje simuliacijoje tai dažnai neblogiau už kėlimą). */
export function price(s: Spot, times: number, seed: number): Spot {
  const h = spotHand(s), o = options(h), n = s.bots.length + 1, pot = h.put.reduce((a, b) => a + b, 0), bet = h.street ? Math.round((pot * 2) / 3 / 10) * 10 : 3 * BB, kinds: ActKind[] = h.street === 0 ? ['fold', 'raiseTo'] : o.toCall ? ['fold', 'call'] : ['check', 'raiseTo'];
  const blank = s.bots.map((_, i) => { const free = Array.from({ length: 52 }, (_, c) => c).filter((c) => !s.hole.includes(c) && !s.board.includes(c)); return [free[2 * i], free[2 * i + 1]]; }); // varžovų kortas kiekvieną kartą ištraukia pati simuliacija
  const p: Played = { n, me: 0, start: Array(n).fill(STACK), button: s.button, sb: SB, bb: BB, ante: 0, holes: [s.hole, ...blank], board: s.board, moves: s.moves, seen: Array.from({ length: n }, () => ({ hands: 0, vpip: 0, pfr: 0 })) };
  const x = new Rollout(p, s.moves.length, [null, ...s.bots], seeded(seed), { key: 'mokykla', kind: 'raiseTo', to: bet }), own = x as unknown as { x: number[][] };
  const keep = x.alts.filter((a) => kinds.includes(a.kind) && (a.kind !== 'raiseTo' || a.to === bet)); x.alts.splice(0, x.alts.length, ...keep); own.x = keep.map(() => []); x.run(times);
  const res = x.result.sort((a, b) => kinds.indexOf(a.alt.kind) - kinds.indexOf(b.alt.kind)), second = Math.min(...res.filter((e) => e.gap > 0).map((e) => e.gap), Infinity);
  return { ...s, opts: res.map((e) => [e.alt.kind, e.alt.to ?? 0, Math.round((e.gap / BB) * 100)]), err: Math.round((Math.max(...res.filter((e) => e.gap === second).map((e) => e.err), 0) / BB) * 100) };
}
/** Ar skaičiavimas aiškiai sutinka su taisykle: kitas geriausias veiksmas blogesnis daugiau nei paklaida. */
export const clear = (s: Spot, want: ActKind, k = 1.5) => { const b = s.opts.findIndex((o) => o[2] === 0), rest = s.opts.filter((_, i) => i !== b); return s.opts[b][0] === want && rest.every((o) => o[2] > k * s.err && o[2] >= 5); };
export function topic(t: number, count: number, quick: number, full: number) {
  const good: Spot[] = []; let tried = 0;
  for (let seed = 1 + t * 100003; good.length < count && tried < 60 && seed < 1 + t * 100003 + 90000; seed++) { const m = make(t, seed); if (!m) continue; tried++; const a = price(m.s, quick, seed), close = t === 2; if (!clear(a, m.want, close ? 0.1 : 0.6)) continue; const b = price(m.s, close ? 3 * full : full, seed + 7); if (clear(b, m.want, close ? 1 : 1.5)) good.push(b); }
  return { t, tried, good };
}
