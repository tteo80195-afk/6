import type { Text } from '../core/game';
/** Žaidimų pavadinimai statistikai ir istorijai (be sunkaus žaidimų kodo). */
export const NAMES: Record<string, Text> = {
  crash: ['Aitvaras', 'Kite'], dice: ['Matuoklė', 'Gauge'], mines: ['Kiemo minos', 'Yard Mines'], plinko: ['Kritulys', 'Raindrop'],
  pokeris: ['Pokeris', 'Poker'], turnyras: ['Pokerio turnyras', 'Poker tournament'],
  blackjack: ['Blackjack', 'Blackjack'], rulete: ['Ruletė', 'Roulette'], bakara: ['Bakara', 'Baccarat'],
  skrynia: ['Skrynia', 'Chest'], 'skryniu-dvikova': ['Skrynių dvikova', 'Chest battle'],
  rungtynes: ['Išgalvota lyga', 'Imaginary League'],
  automatas: ['Automatai', 'Slots'],
  'dv-moneta': ['Monetos dvikova', 'Coin duel'], 'dv-kauliukai': ['Kauliukų dvikova', 'Dice duel'], 'dv-kortos': ['Kortų karas', 'Card war'], 'dv-minos': ['Minų lenktynės', 'Mine race'], 'dv-katilas': ['Bendras katilas', 'Shared pot'], 'dv-lenktynes': ['Laivelių lenktynės', 'Boat race'], 'dv-turnyras': ['Dvikovų turnyras', 'Duel cup'],
  limbo: ['Šulinys', 'Well'], hilo: ['Aukštyn žemyn', 'Up and Down'], keno: ['Keno', 'Keno'], wheel: ['Vėjarodis', 'Weathervane'],
};
