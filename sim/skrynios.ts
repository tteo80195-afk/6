/** χ² patikra: po milijoną atidarymų kiekvienai skryniai. Paleidžiama per tools/skrynios.mjs. */
import { CHESTS, TOTAL, drawItem, skryniuDvikova, battleResult, type BattleP } from '../src/core/games/chests';
import { FairStream } from '../src/core/sg1';
import { Hmac } from '../src/core/sha256';
/** P(χ² > x), kai laisvės laipsnių skaičius lyginis (čia 6). */
const tail = (x: number, df: number) => { let t = 1, s = 1; for (let i = 1; i < df / 2; i++) s += t *= x / 2 / i; return s * Math.exp(-x / 2); };
export function chest(k: number, n = 1_000_000) {
  const c = CHESTS[k], s = new FairStream(new Hmac('chi2:' + c.id), 'patikra', 0), seen = c.items.map(() => 0);
  for (let i = 0; i < n; i++) { s.reset('patikra', i); seen[drawItem(c, s.next())]++; }
  const x = c.items.reduce((a, it, i) => a + (seen[i] - (it.weight * n) / TOTAL) ** 2 / ((it.weight * n) / TOTAL), 0);
  return { id: c.id, seen, chi2: x, p: tail(x, c.items.length - 1) };
}
export function battle(n: number, mode: 'most' | 'least', rounds = 300_000) {
  const p: BattleP = { chests: ['miskas', 'laikrodis', 'teatras'], n, mode }, s = new FairStream(new Hmac('dvikova' + n + mode), 'patikra', 0), w = Array(n).fill(0);
  for (let i = 0; i < rounds; i++) { s.reset('patikra', i); const x = battleResult(p, skryniuDvikova.play(s, p)); x.win.forEach((j) => (w[j] += 1 / x.win.length)); }
  return { n, mode, z: w.map((v) => +((v / rounds - 1 / n) / Math.sqrt((1 / n) * (1 - 1 / n) / rounds)).toFixed(2)) };
}
