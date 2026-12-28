import { describe, expect, it } from 'vitest';
import { botHand, create, finishRound, left, type Mtt } from '../src/core/poker/turnyras';
import { rng } from '../src/core/strategijos';

const LEVELS = [[10, 20], [15, 30], [25, 50], [40, 80], [60, 120], [100, 200], [150, 300], [250, 500], [400, 800], [600, 1200], [1000, 2000]];
/** Įprastai 100, visa patikra: TURNYRAI=500 npx vitest run tests/turnyras.test.ts */
const TIMES = Number(process.env.TURNYRAI ?? 100);
const gen = (k: number) => { const f = rng([k, 11, 22, 33]); return { next: f }; };
const mtt = (stacks: number[][]): Mtt => { let id = 0; const players = stacks.flat().map((stack) => ({ bot: 'x', stack, seen: { hands: 0, vpip: 0, pfr: 0 } })); return { players, tables: stacks.map((s) => { const ids = s.map(() => id++); return { ids, next: ids[0] }; }) }; };

describe('Turnyras keliais stalais', () => {
  it(TIMES + ' turnyrų: žetonai, stalų dydis, vietos', () => {
    let hands = 0; const wins = new Map<string, number>();
    for (let k = 0; k < TIMES; k++) {
      const n = k % 2 ? 27 : 18, r = gen(k + 1), m = create(n, 1500, r); m.players[0].bot = 'uola'; let round = 0; const gone = new Set<number>();
      while (left(m) > 1) {
        const [sb, bb] = LEVELS[Math.min(LEVELS.length - 1, Math.floor(round++ / 7))], before = left(m), start = m.players.map((p) => p.stack), after = m.tables.map((t) => { hands++; return botHand(m, t, sb, bb, r); }); finishRound(m, after);
        expect(m.players.reduce((s, p) => s + p.stack, 0)).toBe(n * 1500);
        const size = m.tables.map((t) => t.ids.length); expect(Math.max(...size) - Math.min(...size)).toBeLessThanOrEqual(1); expect(Math.max(...size)).toBeLessThanOrEqual(6); expect(m.tables.length).toBe(Math.ceil(left(m) / 6));
        const seated = m.tables.flatMap((t) => t.ids); expect(new Set(seated).size).toBe(seated.length); expect(seated.length).toBe(left(m)); for (const t of m.tables) expect(t.ids).toContain(t.next);
        const out = m.players.flatMap((p, i) => (p.stack === 0 && !gone.has(i) ? [i] : [])); out.forEach((i) => gone.add(i));
        const places = out.map((i) => m.players[i].place!).sort((a, b) => a - b); expect(places).toEqual(out.map((_, i) => before - out.length + 1 + i));
        for (const a of out) for (const b of out) if (start[a] > start[b]) expect(m.players[a].place!).toBeLessThan(m.players[b].place!);
        expect(round).toBeLessThan(2000);
      }
      expect(m.players.map((p) => p.place!).sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i + 1));
      const w = m.players.find((p) => p.place === 1)!.bot!; wins.set(w, (wins.get(w) ?? 0) + 1);
    }
    console.log('rankų', hands, Object.fromEntries(wins));
  }, 300_000);
  it('iškritę kartu: daugiau žetonų turėjęs – aukščiau, stalas uždaromas', () => {
    const m = mtt([[100, 300, 600], [200, 800, 500, 400]]), mv = finishRound(m, [[0, 0, 1000], [0, 1500, 0, 400]]);
    expect(m.players.map((p) => p.place)).toEqual([7, 5, undefined, 6, undefined, 4, undefined]); expect(m.tables.length).toBe(1); expect(mv.closed).toBe(1); expect(m.tables[0].ids.length).toBe(3);
  });
  it('dalintojas eina ratu, o iškritęs praleidžiamas', () => { const m = mtt([[100, 100, 100, 100]]); finishRound(m, [[200, 0, 100, 100]]); expect(m.tables[0]).toEqual({ ids: [0, 2, 3], next: 2 }); finishRound(m, [[200, 100, 100]]); expect(m.tables[0].next).toBe(3); });
});
