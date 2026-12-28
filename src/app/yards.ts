import type { Text } from '../core/game';
export interface Yard { n: number; short?: Text; id: string; name: Text; about: Text; dark: boolean; soon?: true }
export const YARDS: Yard[] = [
  { n: 1, id: 'blyksnis', name: ['Blyksnis', 'Flash'], about: ['Aštuoni greitieji žaidimai: aitvaras, minos, lašai ir kiti.', 'Eight quick games: the kite, mines, raindrops and more.'], dark: false },
  { n: 2, id: 'stalas', name: ['Ąžuolo stalas', 'Oak Table'], short: ['Stalas', 'Table'], about: ['Texas Hold’em prieš botus ir klaidų analizė po rankos.', 'Texas Hold’em against bots, with a review after every hand.'], dark: true },
  { n: 3, id: 'skrynios', name: ['Skrynios', 'Chests'], about: ['Skrynios su radiniais, visi šansai matomi, ir skrynių dvikovos.', 'Chests of finds with every chance shown, and chest battles.'], dark: true },
  { n: 4, id: 'bugnai', name: ['Būgnai', 'Reels'], about: ['Šeši automatai su šešiomis skirtingomis mechanikomis.', 'Six slot machines, each with its own mechanic.'], dark: false },
  { n: 5, id: 'aksomas', name: ['Aksomas', 'Velvet'], about: ['Blackjack, ruletė ir bakara su strategijos patarėju.', 'Blackjack, roulette and baccarat with a strategy adviser.'], dark: true },
  { n: 6, id: 'lyga', name: ['Išgalvota lyga', 'Imaginary League'], short: ['Lyga', 'League'], about: ['Gyvai simuliuojamos rungtynės ir tikros tikimybės šalia koeficientų.', 'Live simulated matches with true chances next to the odds.'], dark: false },
  { n: 7, id: 'dvikova', name: ['Dvikova', 'Duel'], about: ['Moneta, bendras katilas, lenktynės ir turnyrai prieš botus.', 'Coin, shared pot, races and tournaments against bots.'], dark: true, soon: true },
];
export const yard = (id: string) => YARDS.find((y) => y.id === id);
export const url = (id: string, sub = '') => `./${id}.html${sub ? '#/' + sub : ''}`;
export const home = (sub = '') => `./index.html${sub ? '#/' + sub : ''}`;
