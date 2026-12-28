import type { GameDef } from './game';
import { crash, dice, hilo, limbo, mines, wheel } from './games/quick';
import { plinko } from './games/plinko';
import { keno } from './games/keno';
import { blackjack } from './games/blackjack';
import { roulette } from './games/roulette';
import { pokeris } from './poker/deck';
import { baccarat } from './games/baccarat';
import { rungtynes } from './games/sportas';
import { automatas } from './games/slots';
import { DV_GAMES } from './games/dvikovos';
import { skrynia, skryniuDvikova } from './games/chests';

/** Visi žaidimai, kuriuos moka patikrinti tikrinimo puslapis ir simuliacija. */
export const GAMES: GameDef[] = [crash, dice, mines, plinko, limbo, hilo, keno, wheel, blackjack, roulette, baccarat, pokeris, skrynia, skryniuDvikova, automatas, rungtynes, ...DV_GAMES];
/** Žaidimai, turintys grąžą statymui. */
export const RTP_GAMES = GAMES.filter((g) => !g.dealOnly);
export const gameById = (id: string) => GAMES.find((g) => g.id === id);
