import { describe, expect, it } from 'vitest';
import { CHESTS, TOTAL, battleCost, battleResult, chestRtp, drawItem, skryniuDvikova, type BattleP } from '../src/core/games/chests';
import { FairStream } from '../src/core/sg1';
import { Hmac } from '../src/core/sha256';

describe('skrynios', () => {
  it('svoriai, vertės ir RTP', () => {
    expect(CHESTS.length).toBeGreaterThanOrEqual(12); expect(new Set(CHESTS.map((c) => c.id)).size).toBe(CHESTS.length);
    for (const c of CHESTS) {
      expect(c.items.reduce((s, i) => s + i.weight, 0)).toBe(TOTAL); expect(Math.abs(chestRtp(c) - 0.96)).toBeLessThan(1e-6);
      c.items.forEach((i, k) => { expect(Number.isInteger(i.value) && Number.isInteger(i.weight) && i.weight > 0 && i.value > 0).toBe(true); if (k) { expect(i.value).toBeGreaterThan(c.items[k - 1].value); expect(i.weight).toBeLessThan(c.items[k - 1].weight); } });
      let n = 0; c.items.forEach((i, k) => { expect(drawItem(c, n / TOTAL + 1e-9)).toBe(k); n += i.weight; expect(drawItem(c, (n - 0.5) / TOTAL)).toBe(k); });
    }
    expect(new Set(CHESTS.flatMap((c) => c.items.map((i) => i.name[0]))).size).toBe(CHESTS.length * 7);
  });
  it('dvikovos: bankas pereina laimėtojui tiksliai, lygiosios dalijamos', () => {
    const s = new FairStream(new Hmac('dvikovos'), 'x', 0); let ties = 0;
    for (let k = 0; k < 20000; k++) {
      s.reset('x', k); const n = 2 + (k % 3), p: BattleP = { chests: Array.from({ length: 1 + (k % 10 > 7 ? k % 10 : 0) }, (_, i) => CHESTS[(k + i * 5) % 12].id), n, mode: k % 2 ? 'most' : 'least' }, o = skryniuDvikova.play(s, p), x = battleResult(p, o);
      expect(o.draws.length).toBe(p.chests.length); expect(x.pays.reduce((a, b) => a + b, 0)).toBe(x.sums.reduce((a, b) => a + b, 0));
      const best = p.mode === 'most' ? Math.max(...x.sums) : Math.min(...x.sums); x.pays.forEach((v, j) => expect(v > 0).toBe(x.sums[j] === best)); if (x.win.length > 1) { ties++; const w = x.win.map((j) => x.pays[j]); expect(Math.max(...w) - Math.min(...w)).toBeLessThanOrEqual(1); }
    }
    expect(ties).toBeGreaterThan(100); expect(battleCost({ chests: ['pajuris', 'teatras'], n: 2, mode: 'most' })).toBe(110000);
  });
});
