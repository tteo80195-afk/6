import type { Text } from './core/game';
export interface Pavilion { n: number; path: string; name: Text; short: Text; blurb: Text }
export const PAVILIONS: Pavilion[] = [
  { n: 1, path: 'quick', name: ['Greitieji', 'Quick'], short: ['Greitieji', 'Quick'], blurb: ['Aitvaras, minos, lašai ir dar penki trumpi žaidimai.', 'Kite, mines, raindrops and five more short games.'] },
  { n: 2, path: 'poker', name: ['Pokeris', 'Poker'], short: ['Pokeris', 'Poker'], blurb: ['Texas Hold’em prieš botus ir klaidų analizė po rankos.', 'Texas Hold’em against bots, with a review after every hand.'] },
  { n: 3, path: 'crates', name: ['Dėžės', 'Crates'], short: ['Dėžės', 'Crates'], blurb: ['Jūros radiniai dėžėse ir dėžių dvikovos.', 'Sea finds in crates, and crate battles.'] },
  { n: 4, path: 'slots', name: ['Automatai', 'Slots'], short: ['Automatai', 'Slots'], blurb: ['Šešios temos, šešios skirtingos mechanikos.', 'Six themes, six different mechanics.'] },
  { n: 5, path: 'tables', name: ['Stalai', 'Tables'], short: ['Stalai', 'Tables'], blurb: ['Blackjack, ruletė ir bakara su patarėju.', 'Blackjack, roulette and baccarat with an adviser.'] },
  { n: 6, path: 'sports', name: ['Sportas', 'Sports'], short: ['Sportas', 'Sports'], blurb: ['Išgalvotos lygos, gyvos rungtynės, tikslūs koeficientai.', 'Invented leagues, live matches, exact odds.'] },
  { n: 7, path: 'arena', name: ['Arena', 'Arena'], short: ['Arena', 'Arena'], blurb: ['Moneta, bendras katilas, lenktynės ir turnyrai prieš botus.', 'Coin, shared pot, races and tournaments against bots.'] },
];
