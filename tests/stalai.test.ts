import { describe, expect, it } from 'vitest';
import { FairStream, pick } from '../src/core/sg1';
import { act, basic, basicRound, blackjack, isBJ, legal, outcome, settleBj, shoe, start, total } from '../src/core/games/blackjack';
import { actionEvs, theory } from '../src/core/games/bjev';
import { SPOTS, WHEEL_ORDER, roulette, spotPays } from '../src/core/games/roulette';
import { bacExact, bacRtp, baccarat, dealBac, type Side } from '../src/core/games/baccarat';
import { round } from '../src/core/cli';

/** Sudėta kaladė: kortos pagal rangą (A=1 … K=13), eilė Ž D Ž D, tada iš eilės. */
const deck = (...r: number[]) => { let i = 0; return () => { if (i >= r.length) throw new Error('baigėsi kortos'); return r[i++] - 1; }; };

describe('Blackjack', () => {
  it('tingus maišymas lygus pilnam pick(312,312)', () => {
    for (let n = 0; n < 30; n++) { const d = shoe(new FairStream('a', 'b', n)), all = pick(new FairStream('a', 'b', n), 312, 312); for (let i = 0; i < 312; i++) expect(d()).toBe(all[i] % 52); }
  });
  it('blackjack moka 3:2, prieš blackjack – grąža', () => {
    expect(settleBj(start(deck(1, 9, 13, 8)))).toEqual({ back: 2.5, staked: 1 });
    expect(settleBj(start(deck(1, 13, 12, 1)))).toEqual({ back: 1, staked: 1 });
  });
  it('peek: dalytojo blackjack iškart baigia raundą', () => { const s = start(deck(10, 10, 9, 1)); expect(s.phase).toBe('done'); expect(settleBj(s).back).toBe(0); });
  it('draudimas 2:1', () => {
    const d = deck(10, 1, 9, 13), s = start(d); expect(legal(s)).toEqual(['insure', 'noinsure']);
    act(s, 'insure', d); expect(settleBj(s)).toEqual({ back: 1.5, staked: 1.5 });
  });
  it('S17: dalytojas stoja ties A+6', () => { const d = deck(10, 1, 9, 6), s = start(d); act(s, 'noinsure', d); act(s, 'stand', d); expect(s.dealer.length).toBe(2); expect(settleBj(s).back).toBe(2); });
  it('tūzai: po vieną kortą, A+10 yra 21, ne blackjack', () => {
    const d = deck(1, 5, 1, 10, 13, 1, 6), s = start(d);
    act(s, 'split', d);
    expect(s.phase).toBe('done'); expect(s.hands.map((h) => h.cards.length)).toEqual([2, 2]);
    expect(total(s.hands[0].cards).t).toBe(21); expect(isBJ(s.hands[0].cards)).toBe(true); expect(s.hands[0].split).toBe(true);
    expect(total(s.dealer).t).toBe(21); expect(outcome(s, s.hands[0])).toBe('push'); // 21 prieš 21, ne 3:2
    expect(outcome(s, s.hands[1])).toBe('lose');
  });
  it('skaidymas iki 4 rankų ir dubliavimas po skaidymo; 10 ir K skaidomi', () => {
    const d = deck(10, 6, 13, 10, 12, 11, 10, 2, 5, 9, 9, 9, 9, 9, 9, 9), s = start(d);
    act(s, 'split', d); act(s, 'split', d); expect(s.hands.length).toBe(3); act(s, 'split', d); expect(s.hands.length).toBe(4);
    expect(legal(s)).not.toContain('split'); expect(legal(s)).toContain('double');
    while (s.phase === 'play') act(s, s.hands[s.at].cards.length === 2 && total(s.hands[s.at].cards).t < 16 ? 'double' : 'stand', d);
    expect(settleBj(s).staked).toBeGreaterThan(4);
  });
  it('po perlipimo visose rankose dalytojas netraukia', () => { const d = deck(10, 10, 6, 6, 10), s = start(d); act(s, 'hit', d); expect(s.phase).toBe('done'); expect(s.dealer.length).toBe(2); expect(settleBj(s).back).toBe(0); });
  it('strategijos pavyzdžiai', () => {
    const b = (a: number, c: number, up: number) => basic([a - 1, c - 1], up - 1, a === c ? ['hit', 'stand', 'double', 'split'] : ['hit', 'stand', 'double']);
    expect(b(10, 6, 10)).toBe('hit'); expect(b(8, 8, 1)).toBe('split'); expect(b(10, 10, 6)).toBe('stand'); expect(b(5, 5, 9)).toBe('double');
    expect(b(1, 7, 3)).toBe('double'); expect(b(1, 7, 9)).toBe('hit'); expect(b(9, 9, 7)).toBe('stand'); expect(b(4, 4, 5)).toBe('split');
    expect(basic([0, 2, 3], 2, ['hit', 'stand'])).toBe('stand'); // A-3-4 prieš 3: dubliuoti nebegalima, stovėti
  });
  it('tikslios vertės artimos simuliacijai: 16 prieš 10', () => {
    const e = actionEvs([10, 6], 10, [10, 6, 10], ['hit', 'stand']); expect(e.stand).toBeCloseTo(-0.541, 2); expect(e.hit).toBeCloseTo(-0.535, 2);
  });
  it('teorinis medis ±0,05 proc. punkto nuo naudojamo RTP', () => expect(Math.abs(theory() - blackjack.rtp({}))).toBeLessThan(0.0005), 20000);
  it('300 tūkst. rankų', () => {
    let s = 0; const n = 300_000, r = new FairStream('testas', 'bj', 0);
    for (let i = 0; i < n; i++) { r.reset('bj', i); const x = settleBj(basicRound(shoe(r))); s += x.back - x.staked; }
    expect(Math.abs(1 + s / n - 0.99594)).toBeLessThan((4 * 1.15) / Math.sqrt(n));
  }, 30000);
  it('CLI atkuria tuos pačius veiksmus', () => {
    const i = { serverSeed: 'a', clientSeed: 'b', nonce: 3 }; const x = round('blackjack', i) as any; expect(x.finished).toBe(true); expect(x.multiplier).toBeGreaterThanOrEqual(0);
  });
});
describe('Ruletė', () => {
  it('157 statymai, visų RTP lygiai 36/37', () => {
    const all = Object.values(SPOTS); expect(all.length).toBe(157);
    for (const s of all) { let t = 0; for (let n = 0; n <= 36; n++) t += spotPays(s.id, n); expect(t).toBe(36); expect(new Set(s.nums).size).toBe(s.nums.length); }
    expect(new Set(WHEEL_ORDER).size).toBe(37);
  });
  it('kelių žetonų išmoka tiksli', () => expect(roulette.pay!({ bets: { n17: 50_000, red: 30_000, 's17-20': 10_000 } }, { number: 17 })).toBe(50_000 * 36 + 10_000 * 18));
});
describe('Bakara', () => {
  it('tikslios tikimybės', () => {
    const e = bacExact(); expect(e.banker).toBeCloseTo(0.458597, 6); expect(e.player).toBeCloseTo(0.446247, 6); expect(e.tie).toBeCloseTo(0.095156, 6);
    expect(bacRtp('banker')).toBeCloseTo(0.98942, 5); expect(bacRtp('player')).toBeCloseTo(0.98765, 5); expect(bacRtp('tie')).toBeCloseTo(0.8564, 5);
  });
  it('natūrali 8 – niekas netraukia; trečios kortos', () => {
    const n = dealBac(deck(3, 10, 5, 2)); expect([n.pt, n.bt, n.player.length, n.banker.length]).toEqual([8, 2, 2, 2]);
    const t = dealBac(deck(10, 3, 2, 10, 8)); expect(t.banker.length).toBe(2); expect(t.winner).toBe('banker'); // bankas 3, trečia žaidėjo 8 – stovi
  });
  it('lygiosiomis žaidėjo ir bankininko statymai grąžinami', () => {
    const o = dealBac(deck(10, 10, 7, 7)); expect(o.winner).toBe('tie');
    expect(baccarat.pay!({ bets: { player: 10_000, banker: 10_000, tie: 10_000 } as Record<Side, number> }, o)).toBe(110_000);
  });
});
