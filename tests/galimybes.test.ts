import { describe, expect, it } from 'vitest';
import { FairStream } from '../src/core/sg1';
import * as D from '../src/core/games/dvikovos';
import { oddsAt } from '../src/dvikova/odds';

/** Rodoma galimybė laimėti turi sutapti su tuo, kaip dažnai iš tikrųjų laimima. */
describe('Dvikovų galimybės juosta', () => {
  const defs = Object.values(D).filter((x): x is any => !!x && typeof x === 'object' && /^dv-(moneta|kauliukai|kortos|minos)$/.test((x as any).id));
  it('yra visos keturios dvikovos', () => expect(defs.length).toBe(4));
  for (const def of defs) it(def.id, () => {
    const g = def.id.slice(3), s = new FairStream('testas', 'galimybe', 0), n = g === 'minos' ? 400 : 4000; let want = 0, got = 0, v = 0;
    for (let i = 0; i < n; i++) { const o = def.play(s, def.configs[0].p) as any, k = Math.min(1 + (i % 3), o.pairs ? 2 * o.pairs.length : 9), [a, b] = oddsAt(g, o, k); expect(a).toBeGreaterThanOrEqual(0); expect(a + b).toBeLessThanOrEqual(1 + 1e-9); const tie = 1 - a - b; want += a + tie / 2; got += o.win === 0 ? 1 : o.win === 1 ? 0 : 0.5; v += 0.25; }
    expect(Math.abs(want - got)).toBeLessThan(4.5 * Math.sqrt(v));
  }, 60_000);
});
