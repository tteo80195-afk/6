import { define } from '../game';
import { payout } from '../units';
import { shoe, cardText } from './blackjack';

export type Side = 'player' | 'banker' | 'tie';
export const bval = (c: number) => { const v = (c % 13) + 1; return v >= 10 ? 0 : v; };
const sum = (h: number[]) => h.reduce((s, c) => s + bval(c), 0) % 10;
export interface BacO { player: number[]; banker: number[]; pt: number; bt: number; winner: Side }

/** Standartinė trečios kortos lentelė. */
export function bankerDraws(bank: number, third: number | null) {
  if (third === null) return bank <= 5;
  if (bank <= 2) return true;
  if (bank === 3) return third !== 8;
  if (bank === 4) return third >= 2 && third <= 7;
  if (bank === 5) return third >= 4 && third <= 7;
  return bank === 6 && (third === 6 || third === 7);
}
export function dealBac(draw: () => number): BacO {
  const player = [draw()], banker = [draw()];
  player.push(draw()); banker.push(draw());
  if (sum(player) < 8 && sum(banker) < 8) {
    let third: number | null = null;
    if (sum(player) <= 5) { const c = draw(); player.push(c); third = bval(c); }
    if (bankerDraws(sum(banker), third)) banker.push(draw());
  }
  const pt = sum(player), bt = sum(banker);
  return { player, banker, pt, bt, winner: pt > bt ? 'player' : bt > pt ? 'banker' : 'tie' };
}
/** Grąža vienam pastatytam vienetui. */
export const bacPays = (side: Side, w: Side) => (side === w ? (side === 'player' ? 2 : side === 'banker' ? 1.95 : 9) : w === 'tie' ? 1 : 0);

/** Tiksli enumeracija: visos 10^6 šešių verčių sekų iš 8 kaladžių be grąžinimo. */
let exact: { player: number; banker: number; tie: number } | null = null;
export function bacExact() {
  if (exact) return exact;
  const left = [128, 32, 32, 32, 32, 32, 32, 32, 32, 32], r = { player: 0, banker: 0, tie: 0 }, v: number[] = [];
  const go = (i: number, p: number, n: number) => {
    if (i === 6) {
      let P = (v[0] + v[2]) % 10, B = (v[1] + v[3]) % 10;
      if (P < 8 && B < 8) { let t: number | null = null, k = 4; if (P <= 5) { t = v[k++]; P = (P + t) % 10; } if (bankerDraws(B, t)) B = (B + v[k]) % 10; }
      r[P > B ? 'player' : B > P ? 'banker' : 'tie'] += p;
      return;
    }
    for (let x = 0; x < 10; x++) { const c = left[x]; left[x]--; v[i] = x; go(i + 1, (p * c) / n, n - 1); left[x]++; }
  };
  go(0, 1, 416);
  return (exact = r);
}
export const bacRtp = (s: Side) => { const e = bacExact(); return s === 'tie' ? 9 * e.tie : e.tie + (s === 'player' ? 2 : 1.95) * e[s]; };

export interface BacP { bets: Partial<Record<Side, number>> }
export const baccarat = define<BacP, BacO>({
  id: 'bakara',
  name: ['Bakara', 'Baccarat'],
  play: (r) => dealBac(shoe(r, 416)),
  mult(p, o) { let all = 0, back = 0; for (const k in p.bets) { const s = k as Side, b = p.bets[s]!; all += b; back += b * bacPays(s, o.winner); } return back / all; },
  pay(p, o) { let back = 0; for (const k in p.bets) back += payout(p.bets[k as Side]!, bacPays(k as Side, o.winner)); return back; },
  rtp(p) { let all = 0, back = 0; for (const k in p.bets) { const s = k as Side, b = p.bets[s]!; all += b; back += b * bacRtp(s); } return all ? back / all : bacRtp('banker'); },
  configs: [
    { key: 'bankininkas', label: ['bankininkas', 'banker'], p: { bets: { banker: 1 } } },
    { key: 'zaidejas', label: ['žaidėjas', 'player'], p: { bets: { player: 1 } } },
    { key: 'lygiosios', label: ['lygiosios', 'tie'], p: { bets: { tie: 1 } } },
  ],
  show: (_p, o) => [`žaidėjas ${o.player.map(cardText).join(' ')} (${o.pt}), bankininkas ${o.banker.map(cardText).join(' ')} (${o.bt})`, `player ${o.player.map(cardText).join(' ')} (${o.pt}), banker ${o.banker.map(cardText).join(' ')} (${o.bt})`],
});
