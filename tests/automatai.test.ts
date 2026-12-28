import { describe, expect, it } from 'vitest';
import { LINES, ONE, SLOTS, slotById, strip, waysWins, freeCount, lineWins } from '../src/core/games/slots';
import { FairStream } from '../src/core/sg1';
import { Hmac } from '../src/core/sha256';

describe('automatai', () => {
  it('šeši automatai, RTP 96 ± 0,3 %', () => { expect(SLOTS.length).toBe(6); for (const s of SLOTS) expect(Math.abs(s.rtp - 0.96), s.id).toBeLessThan(0.003); expect(new Set(LINES.map(String)).size).toBe(10); });
  it('juostose kiekiai teisingi, premijiniai simboliai lange po vieną', () => {
    expect(strip([5, 4, 3]).length).toBe(12); const one: Record<string, number> = { gintaras: 6, svente: 7, observatorija: 8 };
    for (const id in one) for (const r of slotById(id).reels) for (let a = 0; a < r.length; a++) expect([0, 1, 2].filter((k) => r[(a + k) % r.length] === one[id]).length).toBeLessThanOrEqual(1);
  });
  it('243 būdų skaičiavimas', () => { const g = [0, 0, 1, 0, 6, 2, 6, 3, 3, 1, 1, 1, 2, 2, 2], w = waysWins(g, { 0: [0, 0, 0, 10, 20, 30], 1: [0, 0, 0, 5, 7, 9] }, 6, 3); expect(w.find((x) => x.sym === 0)).toMatchObject({ n: 3, ways: 4, pay: 40 }); expect(w.find((x) => x.sym === 1)).toMatchObject({ n: 4, ways: 3, pay: 21 }); });
  it('observatorija: teleskopais prasidedanti linija atstoja brangiausią simbolį', () => { const pays = { 0: [0, 0, 0, 3, 20, 100], 7: [0, 0, 5, 90, 1000, 10000], 8: [0, 0, 5, 90, 1000, 10000] }; const g = Array(15).fill(9); const put = (s: number[]) => s.forEach((x, c) => (g[c * 3 + 1] = x)); put([8, 8, 0, 9, 9]); expect(lineWins(g, pays, 8).find((w) => w.line === 0)).toMatchObject({ pay: 5, n: 2 }); put([8, 8, 8, 0, 9]); expect(lineWins(g, pays, 8).find((w) => w.line === 0)).toMatchObject({ pay: 90, n: 3 }); put([8, 0, 0, 0, 9]); expect(lineWins(g, pays, 8).find((w) => w.line === 0)).toMatchObject({ sym: 0, pay: 20, n: 4 }); });
  it('nemokamų sukimų vidurkis', () => { expect(freeCount(10, 0, 100)).toBe(10); expect(freeCount(10, 0.01, 1000)).toBeCloseTo(10 / 0.9, 3); });
  it('kiekvieno raundo suma, krentančių simbolių ir korių taisyklės', () => {
    for (const s of SLOTS) {
      const r = new FairStream(new Hmac('testas'), s.id, 0);
      for (let n = 0; n < 4000; n++) {
        r.reset(s.id, n); const o = s.spin(r); let t = 0; for (const x of o.steps) { t += x.gain; expect(x.gain).toBe(x.wins.reduce((a, w) => a + w.pay, 0) * x.mult); expect(x.grid.length).toBe(s.cols * s.rows); } expect(o.total).toBe(Math.min(t, s.cap)); expect(Number.isInteger(o.total)).toBe(true);
        if (s.id === 'kalve') o.steps.forEach((x, i) => expect(x.mult).toBe(i + 1));
        if (s.reels.length === 1) o.steps.slice(1).forEach((x, i) => { const p = o.steps[i], gone = new Set(p.wins.flatMap((w) => w.cells)); for (let c = 0; c < s.cols; c++) { const keep = Array.from({ length: s.rows }, (_, k) => c * s.rows + k).filter((k) => !gone.has(k)).map((k) => p.grid[k]); expect(x.grid.slice((c + 1) * s.rows - keep.length, (c + 1) * s.rows)).toEqual(keep); } });
        if (s.id === 'koriai' && o.steps.length > 1) { const e = o.steps[o.steps.length - 1]; expect(e.gain).toBe(e.values!.reduce((a, b) => a + b, 0) + (e.values!.every(Boolean) ? 1000 * ONE : 0)); expect(e.left).toBe(0); }
        if (s.id === 'svente' || s.id === 'observatorija') expect(o.steps.length === 1 || (o.steps.length - 1) % 10 === 0).toBe(true);
      }
    }
  });
});
