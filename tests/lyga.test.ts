import { describe, expect, it } from 'vitest';
import V from './vektoriai/sporto-vektoriai.json';
import { Court, basketball, distAt, football, markets, oddsOf, prob, run, rungtynes, test as hit, type Params } from '../src/core/games/sportas';
import { FairStream } from '../src/core/sg1';

describe('Išgalvota lyga', () => {
  it('futbolo etalonas ≤ 0,0005', () => { for (const v of V.futbolas) { const p: Params = { s: 'f', h: v.lh, a: v.la }, seq = [...Array(v.h0).fill([1, 0]), ...Array(v.a0).fill([1, 1])].flat(), d = distAt(p, { s: 'f', seq, end: [0, 0, 0], steps: 90 }, 90 * (1 - v.liko)); for (const [k, e] of [['1', v.p1], ['X', v.x], ['2', v.p2], ['o2.5', v.virs25], ['by', v.abi], ['h-1.5', v.h_1], ['a-1.5', v.a_1]] as const) expect(Math.abs(prob('f', d, [k]) - e), k).toBeLessThan(0.00005); } });
  it('teniso etalonas ≤ 0,0005', () => { for (const v of V.tenisas) { const d = distAt({ s: 't', h: v.pa, a: v.pb }, null, 0); expect(Math.abs(prob('t', d, ['w1']) - v.macas_A)).toBeLessThan(0.00005); expect(Math.abs(prob('t', d, ['s1']) - v.setas_A)).toBeLessThan(0.00005); } });
  it('koeficientai: floor2(0,95/p), uždaroma žemiau 1,01', () => { expect(oddsOf(0.5)).toBe(1.9); expect(oddsOf(0.3)).toBe(3.16); expect(oddsOf(0.95)).toBe(null); expect(oddsOf(0.94)).toBe(1.01); expect(oddsOf(0)).toBe(null); });
  it('tikimybės kiekvienu momentu: sumos 1, pabaigoje 0 arba 1, martingalas', () => {
    const list: Params[] = [football(1.2, 0.9, 0.8, 1.1), basketball(1.05, 0.98, 1, 1), { s: 't', h: 0.64, a: 0.61 }];
    for (const m of list) for (let n = 0; n < 12; n++) { const c = run(new FairStream('x', 'y', n), m), ms = markets(m); for (const st of [0, 1, Math.floor(c.steps / 2), c.steps - 1, c.steps]) { const d = distAt(m, c, st); expect(d.p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 7); for (const k of ms) if (k.id !== 'c' || m.s === 't') expect(k.picks.reduce((a, [id]) => a + prob(m.s, d, [id]), 0), k.id).toBeCloseTo(1, 7); if (st === c.steps) for (const k of ms) for (const [id] of k.picks) expect(prob(m.s, d, [id])).toBe(hit(m.s, id)(...c.end) ? 1 : 0); } }
    // Krepšinis: tikimybė prieš ataką = vidurkis po jos
    const m = list[1] as Extract<Params, { s: 'k' }>, c = run(new FairStream('x', 'z', 3), m); for (const st of [0, 7, 100, 151]) { const before = prob('k', distAt(m, c, st), ['w1']), w = st % 2 ? m.a : m.h; let e = 0; for (let k = 0; k < 4; k++) { const seq = [...c.seq]; seq[st] = k; e += w[k] * prob('k', distAt(m, { ...c, seq }, st + 1), ['w1']); } expect(e).toBeCloseTo(before, 7); }
  });
  it('tos pačios rungtynės – bendra tikimybė, ne sandauga', () => { const d = distAt({ s: 'f', h: 1.55, a: 1.1 }, null, 0), a = prob('f', d, ['o2.5']), b = prob('f', d, ['by']), ab = prob('f', d, ['o2.5', 'by']); expect(ab).toBeGreaterThan(a * b + 0.1); expect(prob('f', d, ['1', 'X'])).toBe(0); });
  it('teniso taisyklės', () => { const t = new Court(); for (let i = 0; i < 48; i++) t.point(0); expect(t.sets).toEqual([2, 0]); expect(t.done).toEqual([[6, 0], [6, 0]]); });
  it('grąža ≈ 95 %', () => { for (const c of rungtynes.configs) { const v = rungtynes.rtp(c.p); expect(v).toBeLessThanOrEqual(0.95); expect(v).toBeGreaterThan(0.94); } });
});
