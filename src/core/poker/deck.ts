import { define } from '../game';
import { pick } from '../sg1';
import type { Variant } from './engine';
import { cardText } from '../games/blackjack';

/** Pokerio kaladė: pick(52, kn + 5), k – 2 (Holdem) arba 4 (Omaha). Pirmos kn kortų – po k iš eilės kiekvienai vietai nuo 0, paskutinės 5 – lenta. Be `variant` – Holdem. */
export interface PokerDeal { holes: number[][]; board: number[] }
export const pokeris = define<{ n: number; me?: number; variant?: Variant }, PokerDeal>({
  id: 'pokeris', name: ['Pokeris', 'Poker'], dealOnly: true,
  play(r, p) { const k = p.variant === 'omaha' ? 4 : 2, c = pick(r, 52, k * p.n + 5); return { holes: Array.from({ length: p.n }, (_, i) => c.slice(k * i, k * i + k)), board: c.slice(k * p.n) }; },
  mult: () => 1, rtp: () => 1,
  configs: [{ key: '6', label: ['6 vietos', '6 seats'], p: { n: 6 } }, { key: '2', label: ['2 vietos', '2 seats'], p: { n: 2 } }, { key: '9', label: ['9 vietos', '9 seats'], p: { n: 9 } },
    ...[6, 2, 9].map((n) => ({ key: 'omaha' + n, label: [`Omaha, ${n} vietos`, `Omaha, ${n} seats`] as [string, string], p: { n, variant: 'omaha' as const } }))],
  show(p, o) { const me = o.holes[p.me ?? 0].map(cardText).join(' '), b = o.board.map(cardText).join(' '); return [`tavo ${me}, lenta ${b}`, `your ${me}, board ${b}`]; },
});
