import { describe, expect, it } from 'vitest';
import { gameById } from '../src/core/registry';
import { SYSTEMS, next, odds, rng, simulate, type Plan } from '../src/core/strategijos';

const red = () => { const d = gameById('rulete')!; return odds(d, d.configs.find((c) => c.key === 'raudona')!.p); };
describe('Strategijų laboratorija', () => {
  it('raudonos tikimybė tiksli', () => { const o = red(); expect(o.mult[0]).toBe(2); expect(o.cum[0]).toBeCloseTo(18 / 37, 12); });
  it('dvigubinimas nuo 1, bankas 127, tikslas +1: bankrotas (19/37)^7', () => {
    const r = simulate({ system: 'martingalas', base: 1, bank: 127, goal: 128, rounds: 1e6 }, red(), rng([1, 2, 3, 4]), 400_000), p = (19 / 37) ** 7;
    expect(Math.abs(r.ruin - p)).toBeLessThan(3.5 * Math.sqrt((p * (1 - p)) / r.n)); expect(r.ruin + r.goal).toBeCloseTo(1, 12); expect(r.median).toBe(1);
  });
  it('vienodas statymas 100 → 200: 1 / (1 + (19/18)^100)', () => {
    const r = simulate({ system: 'vienodas', base: 1, bank: 100, goal: 200, rounds: 1e7 }, red(), rng([5, 6, 7, 8]), 30_000), p = 1 / (1 + (19 / 18) ** 100);
    expect(p).toBeCloseTo(0.004466, 5); expect(Math.abs(r.goal - p)).toBeLessThan(3.5 * Math.sqrt((p * (1 - p)) / r.n));
  }, 60_000);
  it('visų sistemų nuostolis nuo apyvartos = 1/37', () => {
    for (const [i, system] of SYSTEMS.entries()) { const plan: Plan = { system, base: 1, bank: 200, goal: 300, rounds: 2000, win: { op: 'plius', x: 1 }, loss: { op: 'pradinis', x: 1 } }, r = simulate(plan, red(), rng([i + 1, 9, 8, 7]), 40_000);
      expect(r.ratioSe, system).toBeLessThan(0.003); expect(Math.abs(r.ratio - 1 / 37), system).toBeLessThan(3.5 * r.ratioSe); }
  }, 60_000);
  it('sistemų statymų eilės', () => {
    const run = (system: Plan['system'], w: string) => { const plan: Plan = { system, base: 1, bank: 1, goal: 2, rounds: 1, win: { op: 'kartai', x: 1.5 }, loss: { op: 'plius', x: 2 } }, s: [number, number] = [10_000, 0]; return [...w].map((c) => { next(plan, s, c === 'L'); return s[0] / 10_000; }); };
    expect(run('martingalas', 'PPPL')).toEqual([2, 4, 8, 1]); expect(run('paroli', 'LLLLP')).toEqual([2, 4, 1, 2, 1]); expect(run('dalamberas', 'PPLLL')).toEqual([2, 3, 2, 1, 1]);
    expect(run('fibonacis', 'PPPPLLP')).toEqual([1, 2, 3, 5, 2, 1, 1]); expect(run('sava', 'LP')).toEqual([1.5, 3.5]);
  });
  it('imčių lentelės turi tikslų RTP', () => { for (const [g, c] of [['bakara', 'bankininkas'], ['automatas', 'kalve'], ['plinko', '16_high']]) { const d = gameById(g)!, o = odds(d, d.configs.find((x) => x.key === c)!.p, 20_000); let a = 0, s = 0; o.mult.forEach((m, i) => { s += m * (o.cum[i] - a); a = o.cum[i]; }); expect(s, g).toBeCloseTo(o.rtp, 9); } });
});
