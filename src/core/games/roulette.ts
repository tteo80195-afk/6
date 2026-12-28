import { define } from '../game';

export const WHEEL_ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const isRed = (n: number) => RED.has(n);
export const color = (n: number) => (n === 0 ? 'z' : RED.has(n) ? 'r' : 'j');

/** Statymas – skaičių aibė; išmoka 36 / aibės dydis (kartu su statymu). */
export interface Spot { id: string; nums: number[]; name: readonly [string, string] }
const range = (a: number, b: number, f: (n: number) => boolean = () => true) => Array.from({ length: b - a + 1 }, (_, i) => a + i).filter(f);
export const SPOTS: Record<string, Spot> = {};
const add = (id: string, nums: number[], lt: string, en: string) => { SPOTS[id] = { id, nums, name: [lt, en] }; };
for (let n = 0; n <= 36; n++) add('n' + n, [n], `skaičius ${n}`, `number ${n}`);
const two = (a: number, b: number) => add(`s${a}-${b}`, [a, b], `du: ${a} ir ${b}`, `split ${a}, ${b}`);
for (let n = 1; n <= 36; n++) { if (n % 3) two(n, n + 1); if (n <= 33) two(n, n + 3); }
two(0, 1); two(0, 2); two(0, 3);
for (let r = 0; r < 12; r++) { const a = r * 3 + 1; add('t' + a, [a, a + 1, a + 2], `trys: ${a}–${a + 2}`, `street ${a}–${a + 2}`); if (r < 11) add('x' + a, range(a, a + 5), `šeši: ${a}–${a + 5}`, `six line ${a}–${a + 5}`); }
add('t012', [0, 1, 2], 'trys: 0, 1, 2', 'trio 0, 1, 2'); add('t023', [0, 2, 3], 'trys: 0, 2, 3', 'trio 0, 2, 3'); add('q0', [0, 1, 2, 3], 'keturi: 0–3', 'first four 0–3');
for (let n = 1; n <= 32; n++) if (n % 3) add('q' + n, [n, n + 1, n + 3, n + 4], `keturi: ${n}, ${n + 1}, ${n + 3}, ${n + 4}`, `corner ${n}, ${n + 1}, ${n + 3}, ${n + 4}`);
for (let i = 0; i < 3; i++) { add('d' + (i + 1), range(i * 12 + 1, i * 12 + 12), `${i + 1}-as tuzinas`, `dozen ${i + 1}`); add('c' + (i + 1), range(1, 36, (n) => n % 3 === (i + 1) % 3), `${i + 1}-as stulpelis`, `column ${i + 1}`); }
add('red', range(1, 36, isRed), 'raudona', 'red'); add('black', range(1, 36, (n) => !isRed(n)), 'juoda', 'black');
add('even', range(1, 36, (n) => n % 2 === 0), 'lyginis', 'even'); add('odd', range(1, 36, (n) => n % 2 === 1), 'nelyginis', 'odd');
add('low', range(1, 18), '1–18', '1–18'); add('high', range(19, 36), '19–36', '19–36');

export const spotPays = (id: string, n: number) => (SPOTS[id].nums.includes(n) ? 36 / SPOTS[id].nums.length : 0);
const nameOf = (n: number): readonly [string, string] => [`iškrito ${n}`, `landed ${n}`];

/** bets: { statymo id: suma }. Daugiklis – visų statymų grąža, padalyta iš visos sumos. */
export interface RouletteP { bets: Record<string, number> }
export const roulette = define<RouletteP, { number: number }>({
  id: 'rulete',
  name: ['Ruletė', 'Roulette'],
  play: (r) => ({ number: Math.floor(r.next() * 37) }),
  mult(p, o) { let all = 0, back = 0; for (const id in p.bets) { all += p.bets[id]; back += p.bets[id] * spotPays(id, o.number); } return back / all; },
  pay(p, o) { let back = 0; for (const id in p.bets) back += Math.floor(p.bets[id] * spotPays(id, o.number)); return back; },
  rtp: () => 36 / 37,
  configs: [
    { key: 'skaicius', label: ['vienas skaičius', 'single number'], p: { bets: { n17: 1 } } },
    { key: 'tuzinas', label: ['tuzinas', 'dozen'], p: { bets: { d2: 1 } } },
    { key: 'raudona', label: ['raudona', 'red'], p: { bets: { red: 1 } } },
    { key: 'misinys', label: ['raudona, kampas ir du', 'red, corner and split'], p: { bets: { red: 4, q8: 2, 's17-20': 1 } } },
  ],
  show: (_p, o) => nameOf(o.number),
});
