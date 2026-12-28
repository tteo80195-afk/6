import type { GameDef } from './game';
import { crash, dice, hilo, limbo, mines, wheel } from './games/quick';
import { plinko } from './games/plinko';
import { keno } from './games/keno';

/** Visi žaidimai, kuriuos moka patikrinti tikrinimo puslapis ir simuliacija. */
export const GAMES: GameDef[] = [crash, dice, mines, plinko, limbo, hilo, keno, wheel];
export const gameById = (id: string) => GAMES.find((g) => g.id === id);
