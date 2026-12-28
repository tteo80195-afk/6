/**
 * Texas Hold'em rankų vertintojas be ciklų per kombinacijas: keturios spalvų kaukės po 13 bitų.
 * Korta c (0…51): rangas c % 13 (0 – tūzas), rūšis c / 13. Vertinime 0 – dviakė, 12 – tūzas.
 */
export const pr = (c: number) => (c % 13 + 12) % 13;
export const ps = (c: number) => (c / 13) | 0;

const POP = new Uint8Array(8192), HI = new Uint8Array(8192), STR = new Int8Array(8192), TOP5 = new Uint16Array(8192);
for (let m = 1; m < 8192; m++) {
  POP[m] = POP[m >> 1] + (m & 1); HI[m] = 31 - Math.clz32(m);
  let t = m; while (POP[t] > 5) t &= t - 1; // mažesni skaičiai jau suskaičiuoti
  TOP5[m] = t;
}
for (let m = 0; m < 8192; m++) {
  STR[m] = -1;
  for (let h = 12; h >= 4; h--) if (((m >> (h - 4)) & 31) === 31) { STR[m] = h; break; }
  if (STR[m] < 0 && (m & 0x100f) === 0x100f) STR[m] = 3; // A-2-3-4-5
}
const top2 = (m: number) => { const h = 1 << HI[m]; const r = m & ~h; return h | (r ? 1 << HI[r] : 0); };
const top3 = (m: number) => { const h = 1 << HI[m]; return h | top2(m & ~h); };

/** Didesnis skaičius – stipresnė ranka. Kategorija = rezultatas >> 20 (0 aukšta korta … 8 eilė su spalva). */
export function score(a: number, b: number, c: number, d: number): number {
  const all = a | b | c | d;
  const f = POP[a] > 4 ? a : POP[b] > 4 ? b : POP[c] > 4 ? c : POP[d] > 4 ? d : 0;
  if (f && STR[f] >= 0) return (8 << 20) | STR[f];
  const four = a & b & c & d;
  if (four) return (7 << 20) | (HI[four] << 4) | HI[all & ~(1 << HI[four])];
  const three = (a & b & c) | (a & b & d) | (a & c & d) | (b & c & d), two = (a & b) | (a & c) | (a & d) | (b & c) | (b & d) | (c & d);
  if (three) { const t = HI[three], rest = two & ~(1 << t); if (rest) return (6 << 20) | (t << 4) | HI[rest]; }
  if (f) return (5 << 20) | TOP5[f];
  if (STR[all] >= 0) return (4 << 20) | STR[all];
  if (three) { const t = 1 << HI[three]; return (3 << 20) | (HI[three] << 13) | (all & ~t ? top2(all & ~t) : 0); }
  if (two) {
    const p = HI[two], r = two & ~(1 << p);
    if (r) { const q = HI[r], k = all & ~(1 << p) & ~(1 << q); return (2 << 20) | (p << 8) | (q << 4) | (k ? HI[k] : 0); }
    const k = all & ~(1 << p); return (1 << 20) | (p << 13) | (k ? top3(k) : 0);
  }
  return TOP5[all];
}
const M = new Uint16Array(4);
export function evalCards(cards: readonly number[]): number {
  M[0] = M[1] = M[2] = M[3] = 0;
  for (const c of cards) M[ps(c)] |= 1 << pr(c);
  return score(M[0], M[1], M[2], M[3]);
}
export const category = (s: number) => s >> 20;
export const CATS: readonly (readonly [string, string])[] = [
  ['aukšta korta', 'high card'], ['pora', 'a pair'], ['dvi poros', 'two pair'], ['trys vienodos', 'three of a kind'], ['eilė', 'a straight'],
  ['spalva', 'a flush'], ['pilnas namas', 'a full house'], ['keturios vienodos', 'four of a kind'], ['eilė su spalva', 'a straight flush'],
];
/** Tik penkios kortos, sudarančios geriausią ranką (paryškinimui ekrane). */
export function bestFive(cards: readonly number[]): number[] {
  const s = evalCards(cards), n = cards.length; if (n <= 5) return [...cards];
  for (let i = 0; i < n; i++) for (let j = n === 6 ? i : i + 1; j < n; j++) { const f = cards.filter((_, k) => k !== i && k !== j); if (f.length === 5 && evalCards(f) === s) return f; }
  return [];
}

const RT = '23456789TJQKA', ST = 'shdc';
export const parseCard = (t: string) => { const r = RT.indexOf(t[0].toUpperCase()), s = ST.indexOf(t[1].toLowerCase()); if (r < 0 || s < 0 || t.length !== 2) throw new Error('bloga korta: ' + t); return s * 13 + ((r + 1) % 13); };
export const fmtCard = (c: number) => RT[pr(c)] + ST[ps(c)];

/* ---------- Omaha: lygiai dvi savos ir trys lentos kortos ---------- */
const HP = new Int32Array(24), BT = new Int32Array(40);
/** Lentos trejetų kaukės (iki 10) į out; grąžina, kiek jų. Mažiau nei trys kortos – nėra. */
export function triples(b: ArrayLike<number>, n: number, out: Int32Array): number {
  let k = 0;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let l = j + 1; l < n; l++) {
    const o = 4 * k++; out[o] = out[o + 1] = out[o + 2] = out[o + 3] = 0;
    out[o + ps(b[i])] |= 1 << pr(b[i]); out[o + ps(b[j])] |= 1 << pr(b[j]); out[o + ps(b[l])] |= 1 << pr(b[l]);
  }
  return k;
}
/** Geriausia iš visų porų ir trejetų; h – rankos kortos nuo vietos at, cnt kortų. */
export function scoreOmaha(h: ArrayLike<number>, at: number, cnt: number, t: Int32Array, k: number): number {
  let m = 0, best = 0;
  for (let i = 0; i < cnt; i++) for (let j = i + 1; j < cnt; j++) { const o = 4 * m++, x = h[at + i], y = h[at + j]; HP[o] = HP[o + 1] = HP[o + 2] = HP[o + 3] = 0; HP[o + ps(x)] |= 1 << pr(x); HP[o + ps(y)] |= 1 << pr(y); }
  for (let i = 0; i < m; i++) for (let j = 0; j < k; j++) { const a = 4 * i, b = 4 * j, s = score(HP[a] | t[b], HP[a + 1] | t[b + 1], HP[a + 2] | t[b + 2], HP[a + 3] | t[b + 3]); if (s > best) best = s; }
  return best;
}
export const evalOmaha = (hole: readonly number[], board: readonly number[]) => scoreOmaha(hole, 0, hole.length, BT, triples(board, board.length, BT));
/** Rankos įvertis pagal kortų skaičių: keturios – Omaha, dvi – Holdem. */
export const evalHand = (hole: readonly number[], board: readonly number[]) => (hole.length > 2 ? evalOmaha(hole, board) : evalCards([...hole, ...board]));
/** Penkios kortos, iš kurių sudaryta geriausia ranka. */
export function bestHand(hole: readonly number[], board: readonly number[]): number[] {
  if (hole.length <= 2) return bestFive([...hole, ...board]);
  const s = evalOmaha(hole, board), n = board.length;
  for (let a = 0; a < hole.length; a++) for (let b = a + 1; b < hole.length; b++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) { const f = [hole[a], hole[b], board[i], board[j], board[k]]; if (evalCards(f) === s) return f; }
  return [];
}
