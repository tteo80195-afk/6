import { BOMBS, ROUTE, SERIES, TILES, power, type CardsO, type CoinO, type DiceO, type DuelId, type DuelO, type MinesO } from '../core/games/dvikovos';

/** Tikslios galimybės laimėti žiūrint tik į tai, kas jau parodyta. [tu, varžovas]; likusi dalis – lygiosios. Baigties nekeičia. */
export type Odds = [number, number];
export const DICE_STEPS = 5;

const coin = (a: number, b: number): number => (a === SERIES ? 1 : b === SERIES ? 0 : (coin(a + 1, b) + coin(a, b + 1)) / 2);

/** Kauliukai krenta paeiliui: tavo, varžovo, tavo, varžovo. Lygiosiomis viskas prasideda iš naujo, todėl jos skaičiuojamos per pusę. */
const dice = (r: number[], seen: number): number => {
  const order = [0, 2, 1, 3], v = r.map((x, i) => (order.indexOf(i) < seen ? [x] : [1, 2, 3, 4, 5, 6])); let win = 0, n = 0;
  for (const a of v[0]) for (const b of v[1]) for (const c of v[2]) for (const d of v[3]) { n++; win += a + b > c + d ? 1 : a + b === c + d ? 0.5 : 0; }
  return win / n;
};
/** Tavo korta atversta, varžovo dar ne: skaičiuojamos visos kaladėje likusios kortos. */
const card = (pairs: [number, number][], i: number): number => {
  const gone = new Set(pairs.slice(0, i).flat()), me = pairs[i][0]; gone.add(me); let win = 0, n = 0;
  for (let c = 0; c < 52; c++) if (!gone.has(c)) { n++; win += power(c) < power(me) ? 1 : power(c) === power(me) ? 0.5 : 0; }
  return win / n;
};

let boards: number[] | null = null;
const allBoards = () => { if (boards) return boards; const x: number[] = []; const go = (from: number, left: number, m: number) => { if (!left) { x.push(m); return; } for (let t = from; t <= TILES - left; t++) go(t + 1, left - 1, m | (1 << t)); }; go(0, BOMBS, 0); return (boards = x); };
/** Peržiūrimi visi minų išdėstymai, kurie atitinka jau praeitus langelius. */
const mines = (o: MinesO, k: number): Odds => {
  const reach = (route: number[], m: number) => { for (let i = 0; i < ROUTE; i++) if (m & (1 << route[i])) return i; return ROUTE; };
  let a = 0, b = 0, n = 0; const [ra, rb] = o.routes, seen = [Math.min(k, o.score[0]), Math.min(k, o.score[1])];
  for (const m of allBoards()) { const x = reach(ra, m), y = reach(rb, m); if (Math.min(k, x) !== seen[0] || Math.min(k, y) !== seen[1]) continue; n++; if (x > y) a++; else if (y > x) b++; }
  return [a / n, b / n];
};

let memo: { o: DuelO; k: number; v: Odds } | null = null;
/** k – kiek žingsnių jau parodyta (tie patys žingsniai kaip `stepsOf`). */
export function oddsAt(g: DuelId, o: DuelO, k: number): Odds {
  if (memo && memo.o === o && memo.k === k) return memo.v;
  const two = (x: number): Odds => [x, 1 - x]; let v: Odds;
  if (g === 'moneta') { const f = (o as CoinO).flips.slice(0, k), b = f.filter(Boolean).length; v = two(coin(f.length - b, b)); }
  else if (g === 'kauliukai') { const i = Math.max(0, Math.ceil(k / DICE_STEPS) - 1); v = two(k ? dice((o as DiceO).rolls[i], (k - 1) % DICE_STEPS) : 0.5); }
  else if (g === 'kortos') { const p = (o as CardsO).pairs, i = Math.max(0, Math.ceil(k / 2) - 1), [x, y] = k ? p[i] : [0, 0]; v = two(!k ? 0.5 : k % 2 ? card(p, i) : power(x) > power(y) ? 1 : power(x) < power(y) ? 0 : 0.5); }
  else v = mines(o as MinesO, k);
  memo = { o, k, v }; return v;
}
