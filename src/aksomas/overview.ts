import { SPOTS, spotPays } from '../core/games/roulette';
import { bacPays, type BacO, type Side } from '../core/games/baccarat';
import { payout } from '../core/units';
import type { Bets } from './chips';

/** Kiek kiekvienas statymas grąžino, atėmus jį patį (vienetais). */
export type Settled = Record<string, number>;
const placed = (b: Bets) => Object.entries(b).filter((x) => x[1] > 0);
export const rouletteNet = (b: Bets, n: number): Settled => Object.fromEntries(placed(b).map(([id, u]) => [id, Math.floor(u * spotPays(id, n)) - u]));
export const bacNet = (b: Bets, w: Side): Settled => Object.fromEntries(placed(b).map(([id, u]) => [id, payout(u, bacPays(id as Side, w)) - u]));
export const sumNet = (s: Settled) => Object.values(s).reduce((a, x) => a + x, 0);

export interface Cover { hit: number; gain: number; best: number; worst: number }
/** Ką dengia žetonai: skaičiai su bent viena išmoka, skaičiai, po kurių lieka pliusas, ir abu kraštutiniai rezultatai. */
export function cover(b: Bets): Cover | null {
  if (!placed(b).length) return null;
  let hit = 0, gain = 0, best = -Infinity, worst = Infinity;
  for (let n = 0; n < 37; n++) { const net = sumNet(rouletteNet(b, n)); if (placed(b).some(([id]) => SPOTS[id].nums.includes(n))) hit++; if (net > 0) gain++; best = Math.max(best, net); worst = Math.min(worst, net); }
  return { hit, gain, best, worst };
}

/** Kodėl buvo arba nebuvo trečios kortos: abiejų rankų sumos ir sprendimas. */
export function thirdCard(o: BacO, v: (c: number) => number) {
  const two = (h: number[]) => (v(h[0]) + v(h[1])) % 10, p = two(o.player), b = two(o.banker);
  return { p, b, natural: p > 7 || b > 7, third: o.player.length > 2 ? v(o.player[2]) : null, drew: o.banker.length > 2 };
}
