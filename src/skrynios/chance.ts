import { TOTAL, battleResult, chestById, drawItem, type BattleP } from '../core/games/chests';

/** Kiek dar neatidarytų radinių galima perrinkti visus iki vieno: 7^5 = 16 807 pabaigų. */
export const EXACT = 5;
/** Kiekvieno dalyvio galimybė laimėti, kai jau matomi pirmi `seen` radinių (skrynia po skrynios, dalyvis po dalyvio).
 * Lygiosios skaičiuojamos kaip banko dalis. Žiūrima tik į matomus radinius: tikroji pabaiga, nors jau žinoma, čia nenaudojama. */
export function winChance(p: BattleP, draws: number[][], seen: number, tries = 2000, rnd: () => number = Math.random): number[] {
  const { n } = p, all = p.chests.length * n, left = all - seen, chests = p.chests.map(chestById), out = Array<number>(n).fill(0), sums = Array<number>(n).fill(0);
  if (!seen) return out.fill(1 / n);
  for (let c = 0; c < seen; c++) sums[c % n] += chests[(c / n) | 0].items[draws[(c / n) | 0][c % n]].value;
  const end = (w: number) => { const best = p.mode === 'most' ? Math.max(...sums) : Math.min(...sums); let k = 0; for (const s of sums) if (s === best) k++; for (let j = 0; j < n; j++) if (sums[j] === best) out[j] += w / k; };
  if (left <= EXACT) {
    const walk = (c: number, w: number) => { if (c === all) return end(w); for (const i of chests[(c / n) | 0].items) { sums[c % n] += i.value; walk(c + 1, (w * i.weight) / TOTAL); sums[c % n] -= i.value; } };
    walk(seen, 1); return out;
  }
  const base = [...sums];
  for (let t = 0; t < tries; t++) { for (let j = 0; j < n; j++) sums[j] = base[j]; for (let c = seen; c < all; c++) { const x = chests[(c / n) | 0]; sums[c % n] += x.items[drawItem(x, rnd())].value; } end(1 / tries); }
  return out;
}
/** Skrynia, po kurios priekyje liko būtent laimėtojai ir pirmavimas nebesikeitė. */
export function turningPoint(p: BattleP, draws: number[][]): number {
  const lead = (k: number) => battleResult({ ...p, chests: p.chests.slice(0, k) }, { draws: draws.slice(0, k) }).win.join(), last = lead(draws.length);
  let k = draws.length; while (k > 1 && lead(k - 1) === last) k--; return k - 1;
}
