import { define } from '../game';
import { pick } from '../sg1';
import { cardText } from '../games/blackjack';

/** Pokerio kaladė: pick(52, 2n + 5). Pirmos 2n kortų – po dvi iš eilės kiekvienai vietai nuo 0, paskutinės 5 – lenta. */
export interface PokerDeal { holes: number[][]; board: number[] }
export const pokeris = define<{ n: number; me?: number }, PokerDeal>({
  id: 'pokeris', name: ['Pokeris', 'Poker'], dealOnly: true,
  play(r, p) { const c = pick(r, 52, 2 * p.n + 5); return { holes: Array.from({ length: p.n }, (_, i) => [c[2 * i], c[2 * i + 1]]), board: c.slice(2 * p.n) }; },
  mult: () => 1, rtp: () => 1,
  configs: [{ key: '6', label: ['6 vietos', '6 seats'], p: { n: 6 } }, { key: '2', label: ['2 vietos', '2 seats'], p: { n: 2 } }, { key: '9', label: ['9 vietos', '9 seats'], p: { n: 9 } }],
  show(p, o) { const me = o.holes[p.me ?? 0].map(cardText).join(' '), b = o.board.map(cardText).join(' '); return [`tavo ${me}, lenta ${b}`, `your ${me}, board ${b}`]; },
});
