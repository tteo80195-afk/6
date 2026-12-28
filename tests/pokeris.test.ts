import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { compare, run } from '../src/core/poker/tool';
import { apply, deal, options, settle, type Action } from '../src/core/poker/engine';
import { evalCards } from '../src/core/poker/eval';
import { FairStream, pick } from '../src/core/sg1';

describe('Pokerio variklis', () => {
  const cases = JSON.parse(readFileSync('tests/vektoriai/pokerio-atvejai.json', 'utf8')) as any[];
  for (const c of cases) it(`${c.id}: ${c.desc}`, () => { const r = run(c.hand) as any; if (c.expectError) expect(r.error).toContain(c.expectError); else expect(r).toEqual(c.expect); });
  it('6000 rankų porų', () => {
    let n = 0; for (const l of readFileSync('tests/vektoriai/pokerio-rankos.tsv', 'utf8').trim().split('\n').slice(1)) { const f = l.split('\t'); expect(compare(l)).toBe(`${f[3]} ${f[4]} ${f[5].trim()}`); n++; }
    expect(n).toBe(6000);
  });
  it('visos 2 598 960 penkių kortų rankos: žinomi kategorijų skaičiai', () => {
    const k = Array(9).fill(0);
    for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) for (let c = b + 1; c < 52; c++) for (let d = c + 1; d < 52; d++) for (let e = d + 1; e < 52; e++) k[evalCards([a, b, c, d, e]) >> 20]++;
    expect(k).toEqual([1302540, 1098240, 123552, 54912, 10200, 5108, 3744, 624, 40]);
  }, 30000);
  it('atsitiktinės 2–9 žaidėjų rankos: žetonų suma nekinta, nėra neigiamų stekų', () => {
    const r = new FairStream('p', 'q', 0);
    for (let t = 0; t < 20000; t++) {
      r.reset('q', t); const n = 2 + Math.floor(r.next() * 8), stacks = Array.from({ length: n }, () => 1 + Math.floor(r.next() * 3000)), all = stacks.reduce((a, b) => a + b);
      const h = deal({ stacks, button: Math.floor(r.next() * n), sb: 50, bb: 100, ante: r.next() < 0.3 ? 10 : 0 });
      let k = 0;
      while (!h.over) {
        if (++k > 400) throw new Error('nesibaigia'); const o = options(h), x = r.next();
        const a: Action = o.minRaiseTo !== null && x < 0.35 ? { seat: o.seat, kind: 'raiseTo', to: x < 0.05 ? o.maxRaiseTo! : Math.min(o.maxRaiseTo!, o.minRaiseTo + Math.floor(r.next() * 200)) } : o.toCall ? { seat: o.seat, kind: x < 0.5 ? 'fold' : 'call' } : { seat: o.seat, kind: 'check' };
        apply(h, a);
        if (h.put.reduce((a, b) => a + b) + h.stacks.reduce((a, b) => a + b) !== all) throw new Error('žetonai dingo');
      }
      const c = pick(r, 52, 2 * n + 5), s = settle(h, stacks.map((_, i) => evalCards([c[2 * i], c[2 * i + 1], ...c.slice(2 * n)])));
      if (s.stacks.reduce((a, b) => a + b) !== all || s.stacks.some((x) => x < 0)) throw new Error('suma ' + JSON.stringify(s));
    }
  }, 30000);
});
