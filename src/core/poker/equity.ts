import type { Rng } from '../sg1';
import { evalHand, evalOmaha, pr, ps, score } from './eval';
import { equityOmaha, pctOmaha } from './omaha';
import { ORDER } from './order';

/** 169 pradinių rankų klasė: poros įstrižainėje, tos pačios spalvos virš jos. */
export const klass = (a: number, b: number) => { const x = pr(a), y = pr(b), hi = Math.max(x, y), lo = Math.min(x, y); return ps(a) === ps(b) ? hi * 13 + lo : lo * 13 + hi; };
/** Kokia dalis visų 1326 rankų yra ne silpnesnė (0 – stipriausia, 1 – silpniausia). */
export const PCT = new Float64Array(169);
{ let n = 0; for (const k of ORDER) { const x = Math.floor(k / 13), y = k % 13, c = x === y ? 6 : x > y ? 4 : 12; PCT[k] = (n + c / 2) / 1326; n += c; } }
export const pctOf = (a: number, b: number) => PCT[klass(a, b)];
/** Ta pati dalis pagal kortų skaičių: Omahos keturioms – apytikslė. */
export const pctHand = (h: readonly number[]) => (h.length > 2 ? pctOmaha(h) : pctOf(h[0], h[1]));

/** Tikėtinas varžovo diapazonas: rankos tarp from ir to (pagal PCT) ir kiek jis atkaklus lentoje. */
export interface Range { from: number; to: number; /** 0 – bet kas, 1 – tik porą ar traukimą turinčios rankos */ made: number }

const M = new Int32Array(4);
const bits = (cards: readonly number[], m: Int32Array) => { m[0] = m[1] = m[2] = m[3] = 0; for (const c of cards) m[ps(c)] |= 1 << pr(c); };
/** Ar dvi kortos lentoje ką nors padaro: pora ir geriau arba stiprus traukimas. */
export function connects(a: number, b: number, board: readonly number[]) {
  const x = pr(a), y = pr(b);
  if (x === y) return true;
  let suitA = 0, suitB = 0, mask = (1 << x) | (1 << y);
  for (const c of board) { const r = pr(c), s = ps(c); if (r === x || r === y) return true; if (s === ps(a)) suitA++; if (s === ps(b)) suitB++; mask |= 1 << r; }
  if (ps(a) === ps(b) ? suitA >= 2 : suitA >= 3 || suitB >= 3) return board.length < 5 || (ps(a) === ps(b) ? suitA >= 3 : suitA >= 4 || suitB >= 4);
  const need = board.length < 5 ? 4 : 5;
  for (let h = 12; h >= 4; h--) { let k = (mask >> (h - 4)) & 31, n = 0; while (k) { n++; k &= k - 1; } if (n >= need && ((1 << x | 1 << y) >> (h - 4)) & 31) return true; }
  return false;
}

/** Monte Carlo: tikimybė laimėti banką prieš kiekvieną iš varžovų diapazonų (lygiosios dalijamos). */
export function equity(hero: readonly number[], board: readonly number[], opps: readonly Range[], iters: number, r: Rng): number {
  if (hero.length > 2) return equityOmaha(hero, board, opps, iters, r);
  const used = new Uint8Array(52), b = new Int32Array(4), k = opps.length, hole = new Int32Array(2 * k);
  let win = 0, n = 0;
  for (let t = 0; t < iters; t++) {
    used.fill(0); used[hero[0]] = used[hero[1]] = 1; for (const c of board) used[c] = 1;
    for (let o = 0; o < k; o++) {
      const g = opps[o]; let x = 0, y = 0;
      for (let tries = 0; ; tries++) {
        do x = (r.next() * 52) | 0; while (used[x]); do y = (r.next() * 52) | 0; while (used[y] || y === x);
        if (tries > 60) break;
        const p = pctOf(x, y); if (p < g.from || p > g.to) continue;
        if (g.made && board.length && !connects(x, y, board) && r.next() < g.made) continue;
        break;
      }
      used[x] = used[y] = 1; hole[2 * o] = x; hole[2 * o + 1] = y;
    }
    bits(board, b);
    for (let i = board.length; i < 5; i++) { let c = 0; do c = (r.next() * 52) | 0; while (used[c]); used[c] = 1; b[ps(c)] |= 1 << pr(c); }
    const put = (x: number, y: number) => { M[0] = b[0]; M[1] = b[1]; M[2] = b[2]; M[3] = b[3]; M[ps(x)] |= 1 << pr(x); M[ps(y)] |= 1 << pr(y); return score(M[0], M[1], M[2], M[3]); };
    const mine = put(hero[0], hero[1]); let tie = 1, lost = false;
    for (let o = 0; o < k; o++) { const s = put(hole[2 * o], hole[2 * o + 1]); if (s > mine) { lost = true; break; } if (s === mine) tie++; }
    if (!lost) win += 1 / tie; n++;
  }
  return win / n;
}
/** Tikslios tikimybės žinant visas kortas (nuo flopo – visos likusios lentos; prieš flopą – atranka). */
export function showdownEquity(holes: readonly (readonly number[])[], board: readonly number[], r: Rng, iters = 20000): number[] {
  const out = holes.map(() => 0), used = new Set([...holes.flat(), ...board]), left = Array.from({ length: 52 }, (_, i) => i).filter((c) => !used.has(c)), need = 5 - board.length; let n = 0;
  const add = (b: readonly number[]) => { const s = holes.map((h) => evalHand(h, b)), m = Math.max(...s), w = s.filter((x) => x === m).length; s.forEach((x, i) => { if (x === m) out[i] += 1 / w; }); n++; };
  if (need === 0) add(board);
  else if (need === 1) for (const c of left) add([...board, c]);
  else if (need === 2) for (let i = 0; i < left.length; i++) for (let j = i + 1; j < left.length; j++) add([...board, left[i], left[j]]);
  else for (let t = 0; t < iters; t++) { const a = left; for (let i = 0; i < need; i++) { const j = i + ((r.next() * (a.length - i)) | 0), x = a[i]; a[i] = a[j]; a[j] = x; } add([...board, ...a.slice(0, need)]); }
  return out.map((x) => x / n);
}

/** Visos likusios lentos be atrankos: prieš flopą dviem – 1 712 304, trims – 1 370 754. */
export function exactEquity(holes: readonly (readonly number[])[], board: readonly number[] = [], dead: readonly number[] = []) {
  if (holes[0].length > 2) return exactOmaha(holes, board, dead);
  const k = holes.length, win = holes.map(() => 0), tie = holes.map(() => 0), eq = holes.map(() => 0), used = new Set([...holes.flat(), ...board, ...dead]), left = Array.from({ length: 52 }, (_, i) => i).filter((c) => !used.has(c)), b = new Int32Array(4), sc = new Int32Array(k); let n = 0;
  const hb = holes.map((h) => { const m = new Int32Array(4); bits(h, m); return m; }); bits(board, b);
  const show = () => { let m = -1, w = 0; for (let i = 0; i < k; i++) { const h = hb[i], s = (sc[i] = score(b[0] | h[0], b[1] | h[1], b[2] | h[2], b[3] | h[3])); if (s > m) { m = s; w = 1; } else if (s === m) w++; } for (let i = 0; i < k; i++) if (sc[i] === m) { eq[i] += 1 / w; if (w === 1) win[i]++; else tie[i]++; } n++; };
  const go = (from: number, need: number) => { if (!need) return show(); for (let i = from; i <= left.length - need; i++) { const c = left[i], s = ps(c), x = 1 << pr(c); b[s] |= x; go(i + 1, need - 1); b[s] &= ~x; } }; go(0, 5 - board.length);
  return { equity: eq.map((x) => x / n), win: win.map((x) => x / n), tie: tie.map((x) => x / n), boards: n };
}
function exactOmaha(holes: readonly (readonly number[])[], board: readonly number[], dead: readonly number[]) {
  const win = holes.map(() => 0), tie = holes.map(() => 0), eq = holes.map(() => 0), used = new Set([...holes.flat(), ...board, ...dead]), left = Array.from({ length: 52 }, (_, i) => i).filter((c) => !used.has(c)), b = [...board]; let n = 0;
  const go = (from: number) => { if (b.length === 5) { const s = holes.map((h) => evalOmaha(h, b)), m = Math.max(...s), w = s.filter((x) => x === m).length; s.forEach((x, i) => { if (x === m) { eq[i] += 1 / w; (w === 1 ? win : tie)[i]++; } }); n++; return; } for (let i = from; i < left.length; i++) { b.push(left[i]); go(i + 1); b.pop(); } }; go(0);
  return { equity: eq.map((x) => x / n), win: win.map((x) => x / n), tie: tie.map((x) => x / n), boards: n };
}
