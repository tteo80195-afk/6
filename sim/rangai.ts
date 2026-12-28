/** Pradinių rankų eilė: 169 klasių laimėjimo tikimybių vidurkis prieš atsitiktinę ranką ir prieš dvi stiprias (iteruojant). Rašo src/core/poker/order.ts. */
import { writeFileSync } from 'node:fs';
import { score } from '../src/core/poker/eval';
let s = 88172645463325252n; void s;
let a = 123456789, b = 362436069, c = 521288629, d = 88675123;
const rnd = () => { const t = a ^ (a << 11); a = b; b = c; c = d; d = (d ^ (d >>> 19) ^ t ^ (t >>> 8)) | 0; return (d >>> 0) / 4294967296; };
const kl = (x: number, y: number) => { const p = x % 13, q = y % 13, hi = Math.max(p, q), lo = Math.min(p, q); return ((x / 13) | 0) === ((y / 13) | 0) ? hi * 13 + lo : lo * 13 + hi; };
const M = [0, 0, 0, 0], ev = (x: number, y: number, bd: number[]) => { M.fill(0); for (const z of [x, y, ...bd]) M[(z / 13) | 0] |= 1 << z % 13; return score(M[0], M[1], M[2], M[3]); };
const COMB = (k: number) => { const x = (k / 13) | 0, y = k % 13; return x === y ? 6 : x > y ? 4 : 12; };
let pct = new Float64Array(169).fill(0.5), eq = new Float64Array(169);
for (let round = 0; round < 3; round++) {
  const win = new Float64Array(169), n = new Float64Array(169), N = 14_000_000;
  for (let t = 0; t < N; t++) {
    const p: number[] = []; while (p.length < 9) { const z = (rnd() * 52) | 0; if (!p.includes(z)) p.push(z); }
    const k = kl(p[0], p[1]), o = kl(p[2], p[3]);
    // Prieš atsitiktinę ranką ir prieš viršutinį ketvirtį – po lygiai
    if (round && t & 1 && pct[o] > 0.28) continue;
    const bd = p.slice(4), x = ev(p[0], p[1], bd), y = ev(p[2], p[3], bd); const w = round && t & 1 ? 2 : 1;
    win[k] += w * (x > y ? 1 : x === y ? 0.5 : 0); n[k] += w;
  }
  // Poziciniam žaidimui: tinkančios ir gretimos kortos realizuoja daugiau
  for (let k = 0; k < 169; k++) { const x = (k / 13) | 0, y = k % 13, gap = Math.abs(x - y); eq[k] = win[k] / n[k] + (x > y ? 0.02 : 0) + (gap > 0 && gap <= 2 ? 0.015 : 0); }
  const ord = Array.from({ length: 169 }, (_, i) => i).sort((p, q) => eq[q] - eq[p]); let m = 0; for (const k of ord) { pct[k] = (m + COMB(k) / 2) / 1326; m += COMB(k); }
  if (round === 2) { writeFileSync('src/core/poker/order.ts', `/** 169 pradinių rankų klasės nuo stipriausios (sim/rangai.ts). Klasė k: k / 13 > k % 13 – tos pačios spalvos, lygu – pora. */\nexport const ORDER: readonly number[] = [${ord.join(', ')}];\n`);
    const R = '23456789TJQKA'; console.log(ord.slice(0, 60).map((k) => { const x = (k / 13) | 0, y = k % 13; return x === y ? R[x] + R[x] : x > y ? R[x] + R[y] + 's' : R[y] + R[x] + 'o'; }).join(' ')); }
}
