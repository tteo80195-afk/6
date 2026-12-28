import { expect, test } from 'vitest';
import { basic } from '../src/core/games/blackjack';
import { theory } from '../src/core/games/bjev';
import { COLS, LEARNED, MOVES, ROWS, cellEvs, cellKey, costOf, evOf, movesOf, note, okCell, pick, right, rowById, upOf, type Cells, type Move } from '../src/core/games/bjtren';
import data from '../src/data/bjkaina.json';

/** Lentelė, perrašyta ranka iš DUOMENYS/05-stalo-zaidimai.md (Ds – dubliuoti, jei negalima – stovėti; 55 = 10). */
const DOC: Record<string, string> = {
  h8: 'H H H H H H H H H H', h9: 'H D D D D H H H H H', h10: 'D D D D D D D D H H', h11: 'D D D D D D D D D H', h12: 'H H S S S H H H H H', h13: 'S S S S S H H H H H', h14: 'S S S S S H H H H H', h15: 'S S S S S H H H H H', h16: 'S S S S S H H H H H', h17: 'S S S S S S S S S S',
  s13: 'H H H D D H H H H H', s14: 'H H H D D H H H H H', s15: 'H H D D D H H H H H', s16: 'H H D D D H H H H H', s17: 'H D D D D H H H H H', s18: 'S Ds Ds Ds Ds S S H H H', s19: 'S S S S S S S S S S',
  p1: 'P P P P P P P P P P', p2: 'P P P P P P H H H H', p3: 'P P P P P P H H H H', p4: 'H H H P P H H H H H', p5: 'D D D D D D D D H H', p6: 'P P P P P H H H H H', p7: 'P P P P P P H H H H', p8: 'P P P P P P P P P P', p9: 'P P P P P S P P S S', p10: 'S S S S S S S S S S',
};
/** Nepriklausomos C simuliacijos vidurkiai, % statymo: po 6 mln. rankų (skaidymams – po 40 mln.), tikras 312 kortų dalinimas be grąžinimo. */
const SIM: [string, number, Move, number][] = [['h16', 8, 'stand', -53.941], ['h16', 8, 'hit', -53.476], ['h12', 1, 'hit', -23.294], ['h12', 2, 'stand', -20.839], ['h9', 0, 'double', 7.026], ['h11', 9, 'double', 12.5], ['h10', 7, 'double', 14.729], ['h15', 5, 'stand', -47.654], ['h8', 3, 'hit', 2.034], ['h17', 9, 'hit', -63.094], ['s18', 9, 'hit', -9.492], ['s18', 0, 'double', 12.116], ['s17', 1, 'double', 5.802], ['s13', 3, 'double', 13.999], ['s19', 4, 'double', 52.591], ['p1', 9, 'split', 12.728], ['p8', 8, 'split', -47.515], ['p8', 5, 'split', 31.82], ['p9', 5, 'split', 36.892], ['p7', 2, 'split', 7.229], ['p6', 4, 'split', 15.772], ['p4', 3, 'split', 11.117], ['p10', 4, 'split', 56.68], ['p2', 6, 'split', -17.392]];
const NAME: Record<string, Move> = { H: 'hit', S: 'stand', D: 'double', Ds: 'double', P: 'split' };

test('kiekvieno langelio teisingas veiksmas sutampa su dokumento lentele', () => {
  expect(ROWS.map((r) => r.id).sort()).toEqual(Object.keys(DOC).sort());
  for (const r of ROWS) DOC[r.id].split(' ').forEach((k, c) => { expect(right(r.id, c), `${r.name} prieš ${COLS[c]}`).toBe(NAME[k]); for (const h of r.hands) expect(basic(h.map((v) => v - 1), upOf(c) - 1, movesOf(r) as any), `${h} prieš ${COLS[c]}`).toBe(NAME[k]); });
});
test('visos 54 dviejų kortų rankos be blackjack yra lygiai vienoje eilutėje', () => {
  const all = ROWS.flatMap((r) => r.hands.map(String)); expect(all.length).toBe(54); expect(new Set(all).size).toBe(54); expect(all).not.toContain('1,10');
});
test('klaidų kainos: teisingas veiksmas kainuoja 0, kiekviena klaida – daugiau nei 0', () => {
  for (const r of ROWS) for (let c = 0; c < 10; c++) for (const m of movesOf(r)) { const x = costOf(r.id, c, m); if (m === right(r.id, c)) expect(x).toBe(0); else expect(x, `${r.name} ${COLS[c]} ${m}`).toBeGreaterThan(0); expect(x).toBeLessThan(2.5); }
});
test('bjkaina.json atitinka perskaičiuotas vertes', () => {
  for (const [id, c] of [['h16', 8], ['h12', 1], ['s18', 9], ['h11', 9], ['p8', 8], ['p10', 4], ['h8', 3], ['h17', 5], ['p4', 3]] as const) { const e = cellEvs(rowById(id), c); movesOf(rowById(id)).forEach((m, i) => expect((data as any)[id][c][i], `${id} ${COLS[c]} ${m}`).toBe(Math.round(e[m]! * 1e5))); }
  // Tos pačios vertės, kai jas suskaičiavo nepriklausoma C simuliacija (didžiausia 3σ paklaida ≈ 0,25 % statymo)
  for (const [id, c, m, v] of SIM) expect(Math.abs(evOf(id, c, m) * 100 - v), `${id} ${COLS[c]} ${m}`).toBeLessThan(0.3);
  expect(theory()).toBeCloseTo(0.99588, 4);
}, 60000);
test('klaidingi langeliai kartojasi dažniau, kol išmokstami, o ką tik buvę nesikartoja', () => {
  let s = 7; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647, share = (cells: Cells) => { let k = 0; for (let i = 0; i < 20000; i++) { const x = pick('all', cells, [], rnd); if (x.row === 'h16' && x.col === 8) k++; } return k / 20000; };
  let c: Cells = {}; const base = share(c); expect(base).toBeLessThan(0.008); c = note(c, 'h16', 8, 'stand'); expect(c['h16-8']).toMatchObject({ n: 1, bad: 1, run: 0, did: 'stand' }); expect(c['h16-8'].cost).toBeCloseTo(costOf('h16', 8, 'stand'), 9);
  expect(share(c)).toBeGreaterThan(0.35); for (let i = 0; i < LEARNED; i++) c = note(c, 'h16', 8, 'hit'); expect(share(c)).toBeLessThan(0.008); expect(c['h16-8']).toMatchObject({ n: 4, bad: 1, run: 3 });
  c = note(c, 'h16', 8, 'stand'); for (let i = 0; i < 500; i++) { const x = pick('all', c, ['h16-8'], rnd); expect(cellKey(x.row, x.col)).not.toBe('h16-8'); expect(rowById(x.row).hands).toContainEqual(x.hand); }
  for (const k of ['hard', 'soft', 'pair'] as const) for (let i = 0; i < 300; i++) expect(rowById(pick(k, c, [], rnd).row).kind).toBe(k);
});
test('sugadinti įrašai atmetami', () => {
  const good = { n: 3, bad: 1, run: 2, cost: 0.1, did: 'hit' }; expect(okCell(good, 'h16-8')).toBe(true);
  for (const [k, x] of [['h20-1', good], ['h16-', good], ['h16-10', good], ['__proto__', good], ['h16-8', { ...good, bad: 4 }], ['h16-8', { ...good, n: -1 }], ['h16-8', { ...good, cost: NaN }], ['h16-8', { ...good, did: 'x' }]] as const) expect(okCell(x, k), k).toBe(false);
  expect(MOVES.length).toBe(4);
});
