import { describe, expect, it } from 'vitest';
import { LESSONS, WORDS, known, type Step } from '../src/core/poker/pamokos';
import { BB, BOT, BOTS, HANDS, LESSON_RULES, ME, START, botMove, cardsOf, chance, finish, hit, newLive, outsOf, needOf, ownUsed, priceOf, ruleChance, stateOf, suits, validLive, type Live } from '../src/core/poker/mokykla';
import { evalCards, parseCard } from '../src/core/poker/eval';
import { apply, deal, options, settle } from '../src/core/poker/engine';
import { equity, exactEquity, pctOf } from '../src/core/poker/equity';
import { styleOf } from '../src/core/poker/bots';
import { seeded } from '../src/core/poker/drill';

import data from '../src/data/mokyklostestas.json';
import { TOPICS, bestOf, optText, score, spotHand, spotText, type Spot } from '../src/core/poker/egzaminas';
import { price } from '../sim/egzaminas';

const C = (s: string) => known(s), v = (s: string) => evalCards(C(s)), steps = LESSONS.flatMap((l) => l.steps), get = (id: string) => steps.find((s) => s.id === id)!;
const row = (s: Step, i: number) => C(s.rows![i][1]), p2 = (h: number[]) => pctOf(h[0], h[1]), any = { from: 0, to: 1, made: 0 };
const pre = (seats: number, btn = 0) => { const h = deal({ stacks: Array(seats).fill(1000), button: btn, sb: 10, bb: 20 }); return h; };
/** Lošimas iki flopo dviem: abu įdėję po 20, banke 40. */
const flop = () => { const h = pre(2); apply(h, { seat: 0, kind: 'call' }); apply(h, { seat: 1, kind: 'check' }); return h; };
const need = (call: number, pot: number) => call / (pot + call);
/** „one“ atsakymai, suskaičiuoti iš naujo: grąžina teisingo atsakymo numerį. */
const PROOF: Record<string, () => number> = {
  '2b': () => ['20', '30', '40'].indexOf(String(pre(2).put.reduce((a, b) => a + b, 0))),
  '2d': () => ['3', '4', '5'].indexOf(String([0, 3, 4, 5][2])),
  '2e': () => { const h = pre(2); apply(h, { seat: h.toAct, kind: 'fold' }); return h.over && !h.folded[1] ? 0 : 1; },
  '2f': () => { const h = flop(); return h.button === 0 && h.toAct === 1 ? 1 : 0; },
  '3a': () => (options(flop()).toCall === 0 ? 1 : 0),
  '3b': () => { const h = pre(2); apply(h, { seat: 0, kind: 'raiseTo', to: 60 }); return ['20', '40', '60'].indexOf(String(options(h).toCall)); },
  '3c': () => { const h = flop(); apply(h, { seat: 1, kind: 'raiseTo', to: 40 }); return ['50', '60', '80'].indexOf(String(options(h).minRaiseTo)); },
  '3d': () => { const h = pre(2); apply(h, { seat: 0, kind: 'raiseTo', to: 60 }); apply(h, { seat: 1, kind: 'call' }); apply(h, { seat: 1, kind: 'raiseTo', to: 100 }); apply(h, { seat: 0, kind: 'fold' }); return ['0', '60', '160'].indexOf(String(1000 - settle(h, [0, 0]).stacks[0])); },
  '3e': () => { const h = deal({ stacks: [150, 400], button: 1, sb: 10, bb: 20 }); apply(h, { seat: 1, kind: 'raiseTo', to: 400 }); apply(h, { seat: 0, kind: 'call' }); const r = settle(h, [0, 1]); expect(r.refund[1]).toBe(250); return ['150', '250', '400'].indexOf(String(150 - r.stacks[0])); },
  '3f': () => ['20', '60', '300'].indexOf(String(3 * BB)),
  '4e': () => rule4(row(get('4e'), 0)), '4f': () => rule4(row(get('4f'), 0)), '4h': () => rule4(row(get('4h'), 0)),
  '4g': () => { const e = equity(row(get('4g'), 0), [], [any], 120000, seeded(3)); expect(Math.abs(e - 0.5)).toBeLessThan(0.03); return e > 0.49 ? 1 : 0; },
  '5a': () => 2,
  '5b': () => { const h = pre(6); while (h.street === 0) apply(h, { seat: h.toAct, kind: options(h).toCall ? 'call' : 'check' }); let last = -1; while (h.street === 1) { last = h.toAct; apply(h, { seat: h.toAct, kind: 'check' }); } return last === h.button ? 2 : 0; },
  '5c': () => { const h = row(get('5c'), 0), p = p2(h), five = 1 - (1 - p) ** 5; says('5c', pc(five)); return early(h) ? 1 : 0; },
  '5d': () => { const h = row(get('5d'), 0); says('5d', pc(p2(h))); return rule4(h); },
  '5e': () => { const h = flop(); apply(h, { seat: 1, kind: 'check' }); apply(h, { seat: 0, kind: 'check' }); return h.street === 2 ? 0 : 1; },
  '6f': () => { const b = row(get('6f'), 1), dead = [...b, ...row(get('6f'), 0)]; return [parseCard('9c'), parseCard('4h')].every((c) => evalCards([c, ...b.slice(0, 5), parseCard('2c')]) >> 20 === 4 && !dead.includes(c)) ? 0 : 1; },
  '7a': () => ['4', '9', '13'].indexOf(String(outsOf(row(get('7a'), 0), row(get('7a'), 1), 5).length)),
  '7c': () => { says('7c', (hit(9, 46, 1) * 100).toFixed(1)); return near([9, 18, 50], hit(9, 46, 1)); },
  '7e': () => { const o = outsOf(row(get('7e'), 0), row(get('7e'), 1)); expect(o.length).toBe(4); says('7e', (hit(4, 47, 2) * 100).toFixed(1)); return near([4, 16, 40], hit(4, 47, 2)); },
  '8a': () => ['150', '200', '250'].indexOf(String(100 + 50 + 50)),
  '8c': () => near([25, 33, 50], priceOf({ toCall: 100, pot: 200 })),
  '8d': () => draw('8d', 20, 180), '8e': () => { says('8e', pc((need(100, 200) * 2) / 3)); return draw('8e', 100, 200) || +(0.18 >= (need(100, 200) * 2) / 3); },
  '8f': () => { const n = need(300, 900); says('8f', pc(n)); says('8f', pc((n * 2) / 3)); expect(outsOf(row(get('8f'), 0), row(get('8f'), 1), 5).length).toBe(9); return 0.18 >= (n * 2) / 3 ? 1 : 0; },
  '9a': () => { says('9a', pc(need(100, 500))); return need(100, 500) > 0.1 ? 1 : 0; },
  '9b': () => { const [me, bot, b] = [0, 1, 2].map((i) => row(get('9b'), i)), x = exactEquity([me, bot], b); expect(x.boards).toBe(44); says('9b', pc(x.equity[0])); return ['2', '5', '8'].indexOf(String(Math.round(x.win[0] * 44))); },
  '9c': () => (options(flop()).toCall === 0 ? 1 : 0),
  '9d': () => { const e = equity(row(get('9d'), 0), [], [any], 200000, seeded(4)); expect(e * 100).toBeCloseTo(35, -0.4); expect(evalCards([...row(get('9d'), 0), ...row(get('9d'), 1)]) >> 20).toBe(6); return e < 0.45 ? 1 : 0; },
  '9e': () => ['23', '50', '80'].indexOf(String(styleOf('tvarkingas').target.vpip)),
  '9f': () => { const h = row(get('9f'), 0), b = row(get('9f'), 1); return evalCards([...h, ...b]) >> 20 === 1 && !top(h, b) && 70 >= 100 / 2 ? 0 : 1; },
  '10a': () => (top(row(get('10a'), 0), row(get('10a'), 1)) ? 1 : 0),
  '10b': () => { says('10b', pc(need(10, 110))); says('10b', pc(need(70, 170))); expect(70 / 100).toBeCloseTo(2 / 3, 1); return [10, 70].findIndex((x) => need(x, 100 + x) > hit(9, 46, 1)); },
  '10c': () => [1 / 3, 1 / 2, 1].findIndex((f) => Math.abs(f * 100 - (1 - f) * 50) < 1e-9),
  '10d': () => (styleOf('klijuotojas').sticky > 0 && styleOf('klijuotojas').sticky === Math.max(...['uola', 'tvarkingas', 'spaudejas', 'klijuotojas', 'audra', 'skaiciuotojas'].map((x) => styleOf(x).sticky)) ? 1 : 0),
  '10e': () => near([60, 30, 8], 0.6 ** 5),
  '10f': () => 1, // nuostata, ne skaičius
};
const pc = (x: number) => String(Math.round(x * 100)), near = (list: number[], x: number) => list.map((v) => Math.abs(v - 100 * x)).reduce((b, d, i, a) => (d < a[b] ? i : b), 0);
const why = (id: string) => (get(id) as unknown as { why: [string, string] }).why;
const says = (id: string, n: string) => { expect(why(id)[0], id).toContain(n.replace('.', ',')); expect(why(id)[1], id).toContain(n); };
const draw = (id: string, call: number, pot: number) => { const o = outsOf(row(get(id), 0), row(get(id), 1), 5).length; says(id, pc(need(call, pot))); return hit(o, 46, 1) >= need(call, pot) && (o * 2) / 100 >= need(call, pot) ? 1 : 0; };
const r = (c: number) => (c % 13 + 12) % 13, suited = (h: number[]) => (h[0] / 13 | 0) === (h[1] / 13 | 0);
/** Pamokų taisyklės atskirai nuo programos: poros, dvi nuo 10, tūzas su ta pačia rūšimi. */
const rule4 = (h: number[]) => +(r(h[0]) === r(h[1]) || (r(h[0]) >= 8 && r(h[1]) >= 8) || (suited(h) && Math.max(r(h[0]), r(h[1])) === 12));
const early = (h: number[]) => { const [a, b] = [r(h[0]), r(h[1])].sort((x, y) => y - x); return a === b ? a >= 5 : a === 12 ? b >= 10 || (b === 9 && suited(h)) : a === 11 && b === 10 && suited(h); };
const top = (h: number[], b: number[]) => h.some((c) => r(c) === Math.max(...b.map(r)));

describe('Pokerio mokykla: turinys', () => {
  it('dešimt pamokų, unikalūs ekranai, tekstai abiem kalbomis', () => {
    expect(LESSONS.length).toBe(10); expect(LESSON_RULES.length).toBe(10); expect(BOTS.length).toBe(10); expect(new Set(steps.map((s) => s.id)).size).toBe(steps.length);
    let n = 0; const walk = (x: unknown): void => { if (Array.isArray(x) && x.length === 2 && x.every((t) => typeof t === 'string')) { n++; for (const t of x) expect(t.trim().length).toBeGreaterThan(0); if (/[a-ząčęėįšųūž]{5}/i.test(x[0]) && !/\d[hsdc]\b/.test(x[0])) expect(x[0], x[1]).not.toBe(x[1]); expect(x[0]).not.toMatch(/"|\d\.\d/); expect(x[1]).not.toMatch(/"|\d,\d|[ąčęėįšųūž„]/i); } else if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') Object.values(x).forEach(walk); };
    walk(LESSONS); walk(LESSON_RULES); walk(WORDS); expect(n).toBeGreaterThan(200);
    for (const s of steps) for (const t of s.text) expect(t.length, s.id + ' per ilgas').toBeLessThan(330);
  });
  it('kiekviename ekrane kortos nesikartoja', () => { for (const s of steps) { const all = [...(s.rows ?? []).flatMap((x) => C(x[1])), ...('board' in s && s.board ? C(s.board) : []), ...('hole' in s ? C(s.hole) : [])]; if (s.id !== '4a' && s.id !== '9d') expect(new Set(all).size, s.id).toBe(all.length); } });
  it('kiekvienas klausimas turi suskaičiuotą atsakymą, ir jis sutampa', () => {
    for (const s of steps) if (s.k === 'one') { expect(PROOF[s.id], 'nėra įrodymo: ' + s.id).toBeTypeOf('function'); expect(PROOF[s.id](), s.id).toBe(s.ok); }
    expect(Object.keys(PROOF).sort()).toEqual(steps.filter((s) => s.k === 'one').map((s) => s.id).sort());
  });
  it('rankų palyginimai, rikiavimas ir penketai', () => {
    for (const s of steps) {
      if (s.k === 'hand' && C(s.opts[0]).length !== 2) { const x = s.opts.map(v); expect(x[0] === x[1] ? 2 : x[0] > x[1] ? 0 : 1, s.id).toBe(s.ok); }
      if (s.k === 'hand' && s.board) { const x = s.opts.map((o) => v(o + ' ' + s.board)); expect(x[0] === x[1] ? 2 : x[0] > x[1] ? 0 : 1, s.id).toBe(s.ok); }
      if (s.k === 'hand' && !s.board && C(s.opts[0]).length === 2) { const e = exactEquity(s.opts.map(C)).equity; expect(e[0] > e[1] ? 0 : 1, s.id).toBe(s.ok); says(s.id, pc(Math.max(...e))); }
      if (s.k === 'sort') { const x = s.opts.map((o) => (C(o).length === 2 ? -p2(C(o)) : v(o))), best = x.map((_, i) => i).sort((a, b) => x[b] - x[a]); expect(new Set(x).size).toBe(x.length); expect(s.order, s.id).toEqual(best); }
      if (s.k === 'outs') { const o = outsOf(C(s.hole), C(s.board)); expect(o.length).toBe(8); expect(C(s.opts).filter((c) => o.includes(c)).sort()).toEqual(C(s.ok).sort()); }
      if (s.k === 'five') expect([5, 6]).toContain(v(s.hole + ' ' + s.board) >> 20);
      if (s.k === 'ladder') expect(s.hands.map((h) => v(h) >> 20)).toEqual([8, 7, 6, 5, 4, 3, 2, 1, 0]);
      if (s.k === 'tries') expect(outsOf(C(s.hole), C(s.board), 5).length).toBe(9);
    }
  });
});

const play = (l: number, seed: number, k: number, rnd: { next(): number }): Live => {
  const x: Live = { ...newLive(l, seed), k, net: Array(k).fill(0) };
  for (let i = 0; ; i++) {
    const s = stateOf(x), h = s.hand; expect(h.stacks[0] + h.stacks[1] + h.put[0] + h.put[1]).toBe(2 * START); if (h.over) return x; expect(i).toBeLessThan(80);
    if (h.toAct === BOT) x.moves.push(botMove(x, s)); else { const o = options(h), u = rnd.next(); x.moves.push(u < 0.12 && o.toCall ? ['fold', 0] : u < 0.42 && o.minRaiseTo !== null ? ['raiseTo', Math.min(o.maxRaiseTo!, Math.round(o.minRaiseTo * (1 + 2 * rnd.next())))] : [o.toCall ? 'call' : 'check', 0]); }
  }
};
describe('Pokerio mokykla: rankos', () => {
  it('visų pamokų rankos teisėtos, žetonai nedingsta, sakinys teisingas', () => {
    const rnd = seeded(11), kinds = LESSONS.map(() => new Set<string>());
    for (let l = 0; l < 10; l++) for (let q = 0; q < 60; q++) {
      const seed = (rnd.next() * 65536) | 0, k = q % HANDS, x = play(l, seed, k, rnd), e = finish(x), c = e.cards; expect(e.result.stacks[0] + e.result.stacks[1]).toBe(2 * START); expect(suits(l, k, seed, c), `pamoka ${l + 1}`).toBe(true); expect(new Set([...c.me, ...c.bot, ...c.board]).size).toBe(9);
      expect(validLive(x)).toBe(true); expect(finish(JSON.parse(JSON.stringify(x))).coach).toEqual(e.coach);
      const [lt, en] = e.coach; expect(lt).not.toMatch(/undefined|NaN/); expect(en).not.toMatch(/undefined|NaN/); expect(lt.length).toBeLessThan(260); kinds[l].add(lt.replace(/[\d,]+/g, '#'));
      const show = !e.hand.folded[0] && !e.hand.folded[1], a = evalCards([...c.me, ...e.board]), b = evalCards([...c.bot, ...e.board]);
      if (l === 0 && e.board.length >= 3) expect(lt).toContain(a > b ? /aukštesnės/.test(lt) ? 'tavo kortos' : 'Tavo stipresnė' : a < b ? /aukštesnės/.test(lt) ? 'boto kortos' : 'Boto stipresnė' : 'lygios');
      if (l === 1) expect(lt).toContain(show ? 'atvėrus' : e.hand.folded[ME] ? 'tau metus' : 'botui metus');
      if (l === 5 && e.board.length === 5) expect(ownUsed(c.me, e.board)).toBe([1, 2, 1, 0, 2][k]);
      if (l === 7 && /kaina buvo/.test(lt)) { const d = e.mine.filter((m) => m.toCall > 0).pop()!; expect(lt.includes('kaina buvo gera')).toBe(chance(c, d.street) >= d.toCall / (d.pot + d.toCall)); if (d.street > 0) expect(chance(c, d.street)).toBeCloseTo(exactEquity([c.me, c.bot], c.board.slice(0, d.street + 2)).equity[0], 9); }
    }
    for (const [l, s] of kinds.entries()) expect(s.size, `pamoka ${l + 1}: sakiniai`).toBeGreaterThan(2);
  }, 60_000);
  it('sugadinti įrašai atmetami', () => {
    const ok = play(2, 77, 0, seeded(5)); for (const bad of [{ ...ok, l: 12 }, { ...ok, k: 9 }, { ...ok, seed: -1 }, { ...ok, net: [1] }, { ...ok, moves: [['raiseTo', 5]] }, { ...ok, moves: 'x' }, { ...ok, moves: [...ok.moves, ['call', 0]] }]) expect(validLive(bad as Live)).toBe(false); expect(cardsOf(2, 0, 77)).toEqual(cardsOf(2, 0, 77));
  });
});

describe('Pokerio mokykla: 8 pamokos taisyklė', () => {
  it('du trečdaliai kainos, kol abu turi žetonų; visa kaina, kai kas nors pastatė viską', () => {
    const a = { toCall: 300, pot: 900, later: true, street: 2 }, b = { ...a, toCall: 600, pot: 1200 };
    expect(needOf(a, 9)).toBeCloseTo(1 / 6, 9); expect(ruleChance(a, 9)).toBe(0.18); expect(needOf(b, 9)).toBeCloseTo(2 / 9, 9);
    expect(needOf({ ...a, later: false }, 9)).toBe(0.25); expect(needOf(a, 0)).toBe(0.25); expect(ruleChance({ street: 1, later: false }, 9)).toBe(0.36); expect(ruleChance({ street: 1, later: true }, 9)).toBe(0.18);
  });
  it('mokinio sprendimas laukiant kortos sutampa su sakiniu po rankos', () => {
    let n = 0;
    for (let seed = 1; seed < 30; seed++) for (const l of [7, 8]) {
      let x = newLive(l, seed); for (let g = 0; g < 30 && !stateOf(x).hand.over; g++) { const h = stateOf(x).hand, o = options(h); x = { ...x, moves: [...x.moves, h.toAct === ME ? [o.toCall ? 'call' : 'check', 0] : botMove(x)] }; }
      const e = finish(x); if (!/trūko vienos kortos/.test(e.coach[0])) continue; n++;
      const worth = /buvo verta/.test(e.coach[0]), m = e.mine.filter((d) => d.toCall && e.coach[0].includes(`${d.toCall} iš ${d.pot + d.toCall}`))[0], board = e.cards.board.slice(0, [0, 3, 4, 5][m.street]);
      const o = outsOf(e.cards.me, board).length, chanceNow = (o * (m.street === 1 && !m.later ? 4 : 2)) / 100, price = (m.toCall / (m.pot + m.toCall)) * (m.later ? 2 / 3 : 1); expect(worth).toBe(chanceNow >= price);
    }
    expect(n).toBeGreaterThan(10);
  }, 30_000);
});
describe('Pokerio mokykla: pradžios ir pabaigos testai', () => {
  const T = data as unknown as { a: Spot[]; b: Spot[] }, all = [...T.a, ...T.b];
  it('po 10 situacijų tomis pačiomis temomis, skirtingos kortos, panašus sunkumas', () => {
    for (const k of ['a', 'b'] as const) expect(T[k].map((s) => s.t)).toEqual(TOPICS.map((_, i) => i));
    expect(new Set(all.map((s) => [...s.hole].sort() + '|' + s.board)).size).toBe(20);
    const worst = (x: Spot[]) => score(x, x.map((s) => s.opts.findIndex((o) => o[2] > 0))).lost; expect(Math.abs(worst(T.a) - worst(T.b)) / worst(T.a)).toBeLessThan(0.1);
  });
  it('situacijos teisėtos, atsakymas aiškus, tekstai abiem kalbomis', () => {
    for (const s of all) {
      const h = spotHand(s), o = options(h); expect(h.toAct).toBe(0); expect(s.board.length).toBe([0, 3, 4, 5][h.street]); expect(new Set([...s.hole, ...s.board]).size).toBe(2 + s.board.length);
      for (const [kind, to] of s.opts) { const g = structuredClone(h); apply(g, kind === 'raiseTo' ? { seat: 0, kind, to } : { seat: 0, kind }); expect(o.toCall ? kind !== 'check' : kind !== 'fold').toBe(true); }
      expect(s.opts.filter((x) => x[2] === 0).length).toBe(1); const rest = Math.min(...s.opts.map((x) => x[2]).filter(Boolean)); expect(rest).toBeGreaterThan(s.err);
      for (const t of [spotText(s), ...s.opts.map((_, i) => optText(s, i))]) { expect(t[0]).not.toBe(t[1]); expect(t.join()).not.toMatch(/undefined|NaN/); }
    }
  });
  it('geriausias veiksmas sutampa su pamokos taisykle', () => {
    const want: ((s: Spot) => string)[] = [(s) => (rule4(s.hole) ? '' : 'fold'), (s) => (early(s.hole) ? 'raiseTo' : ''), (s) => (rule4(s.hole) && !early(s.hole) ? 'fold' : ''), (s) => (rule4(s.hole) ? 'raiseTo' : ''), (s) => (top(s.hole, s.board) ? 'raiseTo' : ''),
      ...[5, 6].map(() => (s: Spot) => { const h = spotHand(s), o = outsOf(s.hole, s.board).length; return (o * 2) / 100 >= priceOf({ toCall: options(h).toCall, pot: h.put[0] + h.put[1] }) ? 'call' : 'fold'; }), (s) => (evalCards([...s.hole, ...s.board]) >> 20 === 1 && !top(s.hole, s.board) ? 'fold' : ''), (s) => (evalCards([...s.hole, ...s.board]) >> 20 === 0 ? 'check' : ''), (s) => (evalCards([...s.hole, ...s.board]) >> 20 >= 2 ? 'call' : '')];
    for (const s of all) expect(s.opts[bestOf(s)][0], TOPICS[s.t].name[0]).toBe(want[s.t](s));
  });
  it('kaina perskaičiuota iš naujo kitomis kortomis patenka į paklaidą', () => {
    for (const s of all.filter((x) => x.t > 3)) { const x = price(s, 1500, 99 + s.t), cost = (z: Spot) => Math.max(...z.opts.map((o) => o[2])); if (s.opts[bestOf(s)][0] === x.opts[bestOf(x)][0]) expect(Math.abs(cost(x) - cost(s)), TOPICS[s.t].name[0]).toBeLessThan(2.2 * (x.err + s.err) + 5); else expect(cost(x), TOPICS[s.t].name[0]).toBeLessThan(2.2 * (x.err + s.err)); }
  }, 60_000);
  it('taškai: viskas teisingai – nulis, viskas klaidingai – visų kainų vidurkis', () => {
    expect(score(T.a, T.a.map(bestOf))).toEqual({ right: 10, lost: 0 }); const bad = T.a.map((s) => s.opts.findIndex((o) => o[2] > 0)), r = score(T.a, bad); expect(r.right).toBe(0); expect(r.lost).toBeCloseTo((T.a.reduce((x, s) => x + Math.max(...s.opts.map((o) => o[2])) / 100, 0) / 10) * 100, 9);
  });
});
