import type { Rng } from '../sg1';
import { decide, rangeOf, styleOf, viesa } from './bots';
import { apply, options, settle, STREET_CARDS, type ActKind, type Hand } from './engine';
import { connects, pctOf, type Range } from './equity';
import { evalCards } from './eval';
import { steps, type Played } from './review';

export interface Alt { key: string; kind: ActKind; to?: number }
/** Veiksmai, kuriuos verta palyginti šioje vietoje: mesti, atsakyti ir iki trijų statymo dydžių. */
export function alternatives(h: Hand): Alt[] {
  const o = options(h), pot = h.put.reduce((a, b) => a + b, 0) + o.toCall, out: Alt[] = o.toCall ? [{ key: 'fold', kind: 'fold' }, { key: 'call', kind: 'call' }] : [{ key: 'check', kind: 'check' }], step = h.bb / 2;
  if (o.minRaiseTo !== null && o.maxRaiseTo !== null) { const seen = new Set<number>(); for (const [key, k] of h.street ? [['half', 0.5], ['pot', 1]] as const : [['small', 0.75], ['big', 1.5]] as const) { const to = Math.min(o.maxRaiseTo, Math.max(o.minRaiseTo, Math.round((h.cur + pot * k) / step) * step)); if (to < o.maxRaiseTo && !seen.has(to)) { seen.add(to); out.push({ key, kind: 'raiseTo', to }); } } out.push({ key: 'all', kind: 'raiseTo', to: o.maxRaiseTo }); }
  return out;
}
const pick = (g: Range, used: Uint8Array, board: readonly number[], r: Rng): [number, number] => {
  for (let t = 0; ; t++) { const x = (r.next() * 52) | 0, y = (r.next() * 52) | 0; if (x === y || used[x] || used[y]) continue; if (t > 400) return [x, y]; const p = pctOf(x, y); if (p < g.from || p > g.to) continue; if (g.made && board.length && !connects(x, y, board) && r.next() < g.made) continue; return [x, y]; }
};
/** gap – kiek veiksmas blogesnis už geriausią, err – to skirtumo 95 % paklaida (poros su tomis pačiomis kortomis). */
export interface Ev { alt: Alt; mean: number; gap: number; err: number }
/**
 * „Pakartok šį sprendimą“: varžovų kortos traukiamos iš jų tikėtinų diapazonų, ranka sužaidžiama iki galo (varžovai – pagal savo stilių,
 * tu – kaip „Tvarkingas“). Visi veiksmai lyginami su tomis pačiomis kortomis. Rezultatas – žetonai, palyginti su metimu čia ir dabar.
 */
export class Rollout {
  n = 0; private x: number[][]; readonly alts: Alt[]; private h: Hand; private board: number[]; private ranges: (Range | null)[];
  constructor(private p: Played, k: number, private bots: readonly (string | null)[], private r: Rng, extra?: Alt) {
    const s = steps(p)[k]; this.h = s.hand; this.board = s.board; this.alts = alternatives(s.hand); if (extra && !this.alts.some((a) => a.kind === extra.kind && a.to === extra.to)) this.alts.push(extra); this.alts.sort((a, b) => (a.to ?? 0) - (b.to ?? 0));
    const v = viesa(s.hand, s.board, p.seen); this.ranges = s.hand.folded.map((f, j) => (f || j === p.me ? null : rangeOf(v, j))); this.x = this.alts.map(() => []);
  }
  run(times: number) {
    const { h, r, p } = this, me = p.me;
    for (let t = 0; t < times; t++) {
      const used = new Uint8Array(52); for (const c of [...p.holes[me], ...this.board]) used[c] = 1;
      const holes = p.holes.map((x, j) => { if (j === me) return x; const g = this.ranges[j] ?? { from: 0, to: 1, made: 0 }, c = pick(g, used, this.board, r); used[c[0]] = used[c[1]] = 1; return c; });
      const full = [...this.board]; while (full.length < 5) { const c = (r.next() * 52) | 0; if (!used[c]) { used[c] = 1; full.push(c); } }
      this.alts.forEach((a, i) => { const g = structuredClone(h); apply(g, { seat: me, kind: a.kind, to: a.to }); let left = 60;
        while (!g.over && left--) { if (g.folded[me]) break; const s = g.toAct, act = decide(viesa(g, full.slice(0, STREET_CARDS[g.street]), p.seen), holes[s], { ...styleOf(s === me ? 'tvarkingas' : this.bots[s] ?? 'tvarkingas'), iters: 24 }, r); apply(g, act); }
        const x = g.folded[me] ? g.stacks[me] - h.stacks[me] : settle(g, holes.map((c) => evalCards([...c, ...full]))).stacks[me] - h.stacks[me]; this.x[i].push(x); });
      this.n++;
    }
  }
  get result(): Ev[] {
    const n = Math.max(1, this.n), mean = this.x.map((a) => a.reduce((p, q) => p + q, 0) / n), b = mean.indexOf(Math.max(...mean));
    return this.alts.map((alt, i) => { const gap = mean[b] - mean[i]; let v = 0; for (let t = 0; t < this.n; t++) v += (this.x[b][t] - this.x[i][t] - gap) ** 2; return { alt, mean: mean[i], gap, err: 1.96 * Math.sqrt(v / n / n) }; });
  }
}
