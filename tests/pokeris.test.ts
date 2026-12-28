import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { compare, run } from '../src/core/poker/tool';
import { apply, deal, options, settle, type Action } from '../src/core/poker/engine';
import { evalCards, parseCard } from '../src/core/poker/eval';
import { exactEquity, showdownEquity } from '../src/core/poker/equity';
import { drill, levelOfDrill, seeded, type DrillType } from '../src/core/poker/drill';
import { Rollout } from '../src/core/poker/rollout';
import type { Played } from '../src/core/poker/review';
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

describe('treniruoklis ir pakartojimas', () => {
  it('tiksli lygybė: AA prieš KK ir simetrija', () => {
    const c = (s: string) => s.split(' ').map(parseCard), a = exactEquity([c('As Ah'), c('Kd Kc')]); expect(a.boards).toBe(1712304); expect(a.equity[0]).toBeCloseTo(0.8126, 4); expect(a.equity[0] + a.equity[1]).toBeCloseTo(1, 12);
    expect(exactEquity([c('Ks Qs'), c('Ah Ad')], c('2s 7s Jd 3c')).equity[0]).toBeCloseTo(9 / 44, 12);
  });
  it('240 situacijų: visos atkuriamos, atsakymas išplaukia iš parodytų skaičių, atsakymai subalansuoti', () => {
    const bank = JSON.parse(readFileSync('src/data/treniruoklis.json', 'utf8')) as [DrillType, 1 | 2 | 3, number[]][]; let n = 0;
    for (const [t, l, seeds] of bank) { const best: Record<string, number> = {}; expect(new Set(seeds).size).toBe(seeds.length);
      for (const s of seeds) { const d = drill(t, s)!; n++; expect(d, `${t} ${s}`).not.toBeNull(); expect(levelOfDrill(d)).toBe(l); best[d.best] = (best[d.best] ?? 0) + 1; const x = d.nums;
        const yes = t === 'vieta' ? x.top <= x.wide : t === 'tesinys' ? x.eb > x.ec : t === 'trumpas' ? x.ev > 0 : x.eq > x.need; expect(['raise', 'call', 'bet', 'all'].includes(d.best)).toBe(yes);
        if (t === 'sansai') { expect(x.eq).toBeCloseTo(showdownEquity([d.hero, d.villain!], d.board, seeded(1))[0], 12); expect(x.need).toBeCloseTo(x.call / (x.pot + 2 * x.call), 12); } }
      expect(Object.values(best)).toEqual([8, 8]); }
    expect(n).toBe(240);
  });
  it('pakartojimas: metimas visada 0, riešutai turi mokėti', () => {
    const c = (s: string) => s.split(' ').map(parseCard), p = { n: 2, me: 0, start: [200, 200], button: 0, sb: 1, bb: 2, ante: 0, holes: [c('As Ks'), c('9d 8d')], board: c('Qs Js Ts 2d 3c'), moves: [[0, 'raiseTo', 6], [1, 'call'], [1, 'check'], [0, 'raiseTo', 8], [1, 'call'], [1, 'check'], [0, 'check'], [1, 'raiseTo', 20], [0, 'fold']] } as unknown as Played;
    const r = new Rollout(p, 8, [null, 'tvarkingas'], seeded(5)); r.run(300); const e = r.result; expect(e.find((x) => x.alt.kind === 'fold')!.mean).toBe(0); expect(e.find((x) => x.alt.kind === 'call')!.mean).toBe(48); expect(e.find((x) => x.alt.kind === 'raiseTo')!.mean).toBeGreaterThanOrEqual(48);
  });
});

it('200 tikslių vadovo lygybių (2–4 rankos)', async () => {
  const { lygybe } = await import('../src/core/poker/tool'), { readFileSync } = await import('node:fs');
  for (const e of JSON.parse(readFileSync('tests/vektoriai/pokerio-lygybes.json', 'utf8'))) { const r = lygybe(e) as { equity: number[] }; e.equity.forEach((x: number, i: number) => expect(Math.abs(r.equity[i] - x)).toBeLessThan(1e-5)); }
}, 60_000);
