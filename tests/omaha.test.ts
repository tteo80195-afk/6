import { describe, expect, it } from 'vitest';
import { apply, deal, options, potCap, settle, type Action } from '../src/core/poker/engine';
import { bestHand, evalCards, evalHand, evalOmaha, parseCard } from '../src/core/poker/eval';
import { equity, exactEquity, showdownEquity } from '../src/core/poker/equity';
import { pctOmaha } from '../src/core/poker/omaha';
import { STYLES, decide, viesa } from '../src/core/poker/bots';
import { pokeris } from '../src/core/poker/deck';
import { review, steps, trueEquity, type Move, type Played } from '../src/core/poker/review';
import { compare, lygybe, run } from '../src/core/poker/tool';
import { FairStream, pick } from '../src/core/sg1';

(globalThis as any).localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} }; (globalThis as any).window ??= globalThis; (globalThis as any).addEventListener ??= () => {}; (globalThis as any).document ??= { documentElement: { dataset: {} }, addEventListener() {} }; (globalThis as any).location ??= { hash: '' };
const c = (s: string) => s.split(' ').map(parseCard), cat = (h: string, b: string) => evalOmaha(c(h), c(b)) >> 20, sum = (x: readonly number[]) => x.reduce((a, b) => a + b, 0);

describe('Omahos vertinimas: lygiai dvi savos ir trys lentos', () => {
  it('spąstai', () => {
    expect(cat('Ah Kh 9h 4h', '2h 7h Td Jc 3s')).toBe(0); // keturios savo širdys ir dvi lentoje – ne spalva
    expect(cat('Ah Kh 9c 4d', '2h 7h Th Jc 3s')).toBe(5);
    expect(cat('Ah Kc 9c 4d', '2h 7h Th Jh 3s')).toBe(0); // viena sava širdis prie keturių lentoje – ne spalva
    expect(cat('Ac Kc Qd 9s', '7s 7h 7d 7c 2s')).toBe(3); // keturios vienodos lentoje – tik trys
    expect(cat('Ac Ad Qd 9s', '7s 7h 7d 7c 2s')).toBe(6);
    expect(cat('As Kd 8c 7h', 'Ts 9s 6s 5s 2s')).toBe(4); // lentos spalva netinka: savų pikų tik vienas
    expect(cat('Ac 2d 9h 9s', 'Kd Qh Jc Tc 3s')).toBe(1); expect(cat('Ac Jd 8h 8s', 'Kd Qh 2c Tc 3s')).toBe(4); // K-Q-J-T lentoje: vieno tūzo eilei neužtenka
    expect(cat('7c 7d 7h 7s', 'Kd Qh 2c 3c 9s')).toBe(1); // keturi septynetai rankoje – tik pora
  });
  it('6 × 10 derinių pilnas perrinkimas, 20 000 rankų', () => {
    const r = new FairStream('o', 'e', 0);
    for (let t = 0; t < 20000; t++) { r.reset('e', t); const d = pick(r, 52, 9), h = d.slice(0, 4), b = d.slice(4); let m = -1, n = 0;
      for (let x = 0; x < 16; x++) for (let y = 0; y < 32; y++) { const a = h.filter((_, i) => x >> i & 1), e = b.filter((_, i) => y >> i & 1); if (a.length === 2 && e.length === 3) { n++; m = Math.max(m, evalCards([...a, ...e])); } }
      if (n !== 60 || evalOmaha(h, b) !== m) throw new Error(d.join()); const five = bestHand(h, b); if (evalCards(five) !== m || five.filter((k) => h.includes(k)).length !== 2) throw new Error('bestHand ' + d.join()); }
  }, 30000);
  it('dvi kortos vertinamos kaip iki šiol, palyginimo įrankis Omahą atpažįsta iš keturių', () => {
    expect(evalHand(c('Ah Kh'), c('2h 7h Td Jh 3s'))).toBe(evalCards(c('Ah Kh 2h 7h Td Jh 3s')));
    expect(compare('Ah Kh 9h 4h\tTs 2c 5c 6d\t2h 7h Td Jc 3s')).toBe('0 2 -1');
  });
});

describe('Omahos statymai: banko riba', () => {
  const at = (acts: [number, Action['kind'], number?][], stacks = [10000, 10000, 10000]) => { const h = deal({ stacks, button: 0, sb: 50, bb: 100, variant: 'omaha' }); for (const [seat, kind, to] of acts) apply(h, { seat, kind, to }); return options(h); };
  it('žinomi dydžiai', () => {
    expect(at([])).toEqual({ seat: 0, toCall: 100, minRaiseTo: 200, maxRaiseTo: 350 });
    expect(at([[0, 'raiseTo', 350]]).maxRaiseTo).toBe(1150); // 350 + (500 + 300)
    expect(at([[0, 'call'], [1, 'call']]).maxRaiseTo).toBe(400); // 100 + 300
    expect(at([[0, 'call'], [1, 'call'], [2, 'check']])).toEqual({ seat: 1, toCall: 0, minRaiseTo: 100, maxRaiseTo: 300 });
    expect(at([[0, 'call'], [1, 'call'], [2, 'check'], [1, 'raiseTo', 300]]).maxRaiseTo).toBe(1200); // 300 + (600 + 300)
    expect(at([], [220, 10000, 10000]).maxRaiseTo).toBe(220);
    expect(() => at([[0, 'raiseTo', 351]])).toThrow('neleistinas'); expect(() => at([[0, 'raiseTo', 199]])).toThrow('neleistinas');
  });
  it('Holdem ribos nepakito', () => { const h = deal({ stacks: [10000, 10000, 10000], button: 0, sb: 50, bb: 100 }); expect(options(h).maxRaiseTo).toBe(10000); expect('variant' in h).toBe(false); });
  it('pavyzdys taisyklėse', async () => { const { OMAHA } = await import('../src/stalas/omaha'), h = deal({ stacks: [500, 500, 500], button: 0, sb: 5, bb: 10, variant: 'omaha' }); expect(options(h).maxRaiseTo).toBe(35); for (const x of OMAHA[2]) expect(x).toContain('35'); for (const x of OMAHA[0]) expect(x.length).toBeLessThanOrEqual(60); for (const x of [...OMAHA[1], ...OMAHA[2]]) expect(x.length).toBeLessThanOrEqual(110); });
  it('20 000 atsitiktinių rankų: riba laikosi, žetonų suma nekinta', () => {
    const r = new FairStream('o', 'q', 0); let side = 0, capped = 0;
    for (let t = 0; t < 20000; t++) {
      r.reset('q', t); const n = 2 + Math.floor(r.next() * 8), stacks = Array.from({ length: n }, () => 1 + Math.floor(r.next() * 9000)), all = sum(stacks), h = deal({ stacks, button: Math.floor(r.next() * n), sb: 50, bb: 100, ante: r.next() < 0.3 ? 10 : 0, variant: 'omaha' }); let k = 0;
      while (!h.over) {
        if (++k > 400) throw new Error('nesibaigia'); const o = options(h), x = r.next();
        if (o.maxRaiseTo !== null) { const stack = h.bet[o.seat] + h.stacks[o.seat], cap = 2 * h.cur - h.bet[o.seat] + sum(h.put); if (cap !== potCap(h) || o.maxRaiseTo !== Math.min(stack, cap) || o.minRaiseTo! > o.maxRaiseTo) throw new Error('riba'); if (cap < stack) { capped++; let threw = false; try { apply(h, { seat: o.seat, kind: 'raiseTo', to: cap + 1 }); } catch { threw = true; } if (!threw) throw new Error('praleido virš banko'); } }
        apply(h, o.minRaiseTo !== null && x < 0.4 ? { seat: o.seat, kind: 'raiseTo', to: x < 0.2 ? o.maxRaiseTo! : Math.min(o.maxRaiseTo!, o.minRaiseTo + Math.floor(r.next() * 200)) } : o.toCall ? { seat: o.seat, kind: x < 0.55 ? 'fold' : 'call' } : { seat: o.seat, kind: 'check' });
        if (sum(h.put) + sum(h.stacks) !== all) throw new Error('žetonai dingo');
      }
      const d = pokeris.play(r, { n, variant: 'omaha' }), s = settle(h, d.holes.map((x) => evalOmaha(x, d.board))); if (s.pots.length > 1) side++;
      if (sum(s.stacks) !== all || s.stacks.some((x) => x < 0 || !Number.isInteger(x))) throw new Error('suma');
    }
    expect(side).toBeGreaterThan(500); expect(capped).toBeGreaterThan(5000);
  }, 30000);
});

describe('Omaha: įrankis, dalijimas, botai ir analizė', () => {
  const hand = { variantas: 'omaha' as const, stacks: [1000, 1000], button: 0, sb: 50, bb: 100, holes: [['Ah', 'Kh', '9h', '4h'], ['Ts', '2c', '5c', '6d']], board: ['2h', '7h', 'Td', 'Jc', '3s'], actions: [[0, 'raiseTo', 300], [1, 'call'], [1, 'check'], [0, 'check'], [1, 'check'], [0, 'check'], [1, 'check'], [0, 'check']] as [number, any, number?][] };
  it('tools/pokeris.mjs sutartis', () => {
    const x = run(hand) as any; expect(x.win).toEqual([0, 600]); expect(x.decisions[0]).toEqual({ seat: 0, toCall: 50, minRaiseTo: 200, maxRaiseTo: 300 }); expect(x.decisions[2].maxRaiseTo).toBe(600);
    expect((run({ ...hand, actions: [[0, 'raiseTo', 301]] }) as any).error).toContain('neleistinas'); expect((run({ ...hand, variantas: undefined }) as any).error).toContain('variantas'); expect((run({ ...hand, holes: [['Ah', 'Kh'], ['Ts', '2c']] }) as any).error).toContain('keturios');
    expect((run({ ...hand, board: [], actions: [[0, 'fold']] }) as any).win).toEqual([0, 100]);
  });
  it('dalijimas: Omaha po keturias, be varianto – tas pats Holdem', () => {
    const at = (p: { n: number; variant?: 'omaha' }) => pokeris.play(new FairStream('s', 'k', 7), p), o = at({ n: 9, variant: 'omaha' }), h = at({ n: 9 }), raw = pick(new FairStream('s', 'k', 7), 52, 23);
    expect(o.holes.every((x) => x.length === 4)).toBe(true); expect(new Set([...o.holes.flat(), ...o.board]).size).toBe(41); expect(h.holes.flat()).toEqual(raw.slice(0, 18)); expect(h.board).toEqual(raw.slice(18));
  });
  it('lygybė: tiksli, atrankos ir stiprumo tvarka sutampa', () => {
    const b = c('2h 7h Td'), A = c('Ah Kh Tc 9d'), B = c('Qs Qd Jc 8s'), ex = exactEquity([A, B], b), r = new FairStream('l', 'l', 0); expect(ex.boards).toBe(820); expect(sum(ex.equity)).toBeCloseTo(1, 12); expect(showdownEquity([A, B], b, r)[0]).toBeCloseTo(ex.equity[0], 12);
    expect((lygybe({ variantas: 'omaha', holes: [['Ah', 'Kh', 'Tc', '9d'], ['Qs', 'Qd', 'Jc', '8s']], board: ['2h', '7h', 'Td'] }) as any).equity[0]).toBeCloseTo(ex.equity[0], 12);
    const good = c('As Ah Ks Kh'), bad = c('2s 2h 2d 7c'), any = [{ from: 0, to: 1, made: 0 }]; expect(pctOmaha(good)).toBeLessThan(0.002); expect(pctOmaha(bad)).toBeGreaterThan(0.97); expect(equity(good, [], any, 4000, r)).toBeGreaterThan(0.66); expect(equity(bad, [], any, 4000, r)).toBeLessThan(0.37);
  });
  it('botai žaidžia leistinai ir pagal savo būdą, analizė apima visus sprendimus', () => {
    const r = new FairStream('b', 'b', 0), vp = STYLES.map(() => 0), N = 700;
    for (let t = 0; t < N; t++) {
      r.reset('b', t); const n = 6, d = pokeris.play(r, { n, variant: 'omaha' }), start = Array(n).fill(10000), h = deal({ stacks: start, button: t % n, sb: 50, bb: 100, variant: 'omaha' }), moves: Move[] = [], inn = new Set<number>();
      while (!h.over) { const i = h.toAct, v = viesa(h, d.board.slice(0, [0, 3, 4, 5][h.street])), a = decide(v, d.holes[i], { ...STYLES[i], iters: 40 }, r); if (h.street === 0 && (a.kind === 'call' || a.kind === 'raiseTo')) inn.add(i); apply(h, a); moves.push(a.to === undefined ? [i, a.kind] : [i, a.kind, a.to]); }
      for (const i of inn) vp[i]++;
      const p: Played = { n, me: 1, start, button: t % n, sb: 50, bb: 100, ante: 0, holes: d.holes, board: d.board, moves, variant: 'omaha' };
      if (t < 25) { const dec = review(p, r, String, 200), st = steps(p); expect(dec.length).toBe(moves.filter((m) => m[0] === 1).length); expect(st[st.length - 1].hand.over).toBe(true); expect(sum(trueEquity(p, st[0], r).map((x) => x ?? 0))).toBeCloseTo(1, 9); }
    }
    const by = Object.fromEntries(STYLES.map((s, i) => [s.id, vp[i] / N])); console.log(by); expect(by.uola).toBeLessThan(by.tvarkingas); expect(by.tvarkingas).toBeLessThan(by.audra); expect(by.uola).toBeGreaterThan(0.05); expect(by.audra).toBeLessThan(0.75);
  }, 60000);
});
