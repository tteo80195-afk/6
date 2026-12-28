import type { Rng } from '../sg1';
import { pr, ps, scoreOmaha, triples } from './eval';
import type { Range } from './equity';

/**
 * Keturių pradinių kortų stiprumas prieš flopą: tiesinė lygybės prieš atsitiktinę ranką aproksimacija (svoriai – 1/10 000).
 * Pritaikyta 6000 rankų × 900 lentų atrankai, vidutinė paklaida apie 2 procentinius punktus, todėl tinka tik botams ir apytikslei analizei.
 */
const RANK = [690, 788, 904, 993, 1042, 1072, 1121, 1179, 1268, 1291, 1333, 1385, 1461], GAP = [0, 66, 33, 8, 6];
const N = new Int8Array(13), S = new Int8Array(4), H = new Int8Array(4);
export function strength(c: ArrayLike<number>, at = 0): number {
  let v = 0; N.fill(0); S.fill(0); H.fill(0);
  for (let i = at; i < at + 4; i++) { const r = pr(c[i]), s = ps(c[i]); v += RANK[r]; N[r]++; S[s]++; if (r > H[s]) H[s] = r; }
  for (let r = 0; r < 13; r++) if (N[r]) { if (N[r] === 2) v += 237 + 6 * r * r; else if (N[r] === 3) v -= 407; else if (N[r] === 4) v -= 1600; for (let g = 1; g < 5 && r + g < 13; g++) if (N[r + g]) v += GAP[g]; if (r < 4 && N[12]) v += 53; }
  for (let s = 0; s < 4; s++) if (S[s] > 1) v += 8 * H[s] + (S[s] === 2 ? 269 : S[s] === 3 ? 185 : 66);
  return v;
}
let sorted: Int32Array | null = null;
/** Kokia dalis Omaha rankų stipresnė (0 – stipriausia): pagal kas 17-ą iš 270 725 rankų, suskaičiuojama pirmą kartą prireikus. */
export function pctOmaha(c: ArrayLike<number>, at = 0): number {
  if (!sorted) { const a: number[] = []; let k = 0; for (let x = 0; x < 52; x++) for (let y = x + 1; y < 52; y++) for (let z = y + 1; z < 52; z++) for (let w = z + 1; w < 52; w++) if (k++ % 17 === 0) a.push(strength([x, y, z, w])); sorted = Int32Array.from(a).sort(); }
  const v = strength(c, at); let lo = 0, hi = sorted.length; while (lo < hi) { const m = (lo + hi) >> 1; if (sorted[m] <= v) lo = m + 1; else hi = m; }
  return 1 - lo / sorted.length;
}
/** Ar ranka lentoje ką nors reiškia: dvi poros ir geriau, viršutinė pora arba stiprus traukimas (visada iš dviejų savų kortų). */
export function connectsOmaha(h: ArrayLike<number>, at: number, board: readonly number[], value: number): boolean {
  if (value >> 20 >= 2) return true;
  let top = 0, mask = 0; for (const c of board) { const r = pr(c); if (r > top) top = r; mask |= 1 << r; }
  let own = 0; for (let i = at; i < at + 4; i++) { const r = pr(h[i]); if (r === top) return true; own |= 1 << r; }
  if (board.length > 4) return false;
  for (let s = 0; s < 4; s++) { let a = 0, b = 0; for (let i = at; i < at + 4; i++) if (ps(h[i]) === s) a++; for (const c of board) if (ps(c) === s) b++; if (a > 1 && b > 1) return true; }
  const bits = (k: number) => { let n = 0; while (k) { n++; k &= k - 1; } return n; };
  let wraps = 0; for (let w = 0; w < 9; w++) { const o = (own >> w) & 31 & ~(mask >> w), b = (mask >> w) & 31; if (bits(b) > 1 && bits(o) > 1) wraps++; }
  return wraps > 1;
}

const HB = new Int32Array(4 * 10), TR = new Int32Array(40), T3 = new Int32Array(40), BD = new Int32Array(5);
/** Monte Carlo keturioms kortoms: varžovų rankos iš jų tikėtinų diapazonų, lygiosios dalijamos. */
export function equityOmaha(hero: readonly number[], board: readonly number[], opps: readonly Range[], iters: number, r: Rng): number {
  const used = new Uint8Array(52), k = opps.length, n0 = triples(board, board.length, T3), draw = () => { let c = 0; do c = (r.next() * 52) | 0; while (used[c]); used[c] = 1; return c; }; let win = 0;
  for (let i = 0; i < 4; i++) HB[i] = hero[i];
  for (let t = 0; t < iters; t++) {
    used.fill(0); for (const c of hero) used[c] = 1; for (const c of board) used[c] = 1;
    for (let o = 0; o < k; o++) { const g = opps[o], at = 4 * (o + 1);
      for (let tries = 0; ; tries++) {
        for (let i = 0; i < 4; i++) HB[at + i] = draw();
        if (tries > 60) break;
        const p = g.from > 0 || g.to < 1 ? pctOmaha(HB, at) : 0; let ok = p >= g.from && p <= g.to;
        if (ok && g.made && board.length && r.next() < g.made) ok = connectsOmaha(HB, at, board, scoreOmaha(HB, at, 4, T3, n0));
        if (ok) break;
        for (let i = 0; i < 4; i++) used[HB[at + i]] = 0;
      } }
    for (let i = 0; i < 5; i++) BD[i] = i < board.length ? board[i] : draw();
    const m = triples(BD, 5, TR), mine = scoreOmaha(HB, 0, 4, TR, m); let tie = 1, lost = false;
    for (let o = 1; o <= k; o++) { const s = scoreOmaha(HB, 4 * o, 4, TR, m); if (s > mine) { lost = true; break; } if (s === mine) tie++; }
    if (!lost) win += 1 / tie;
  }
  return win / iters;
}
