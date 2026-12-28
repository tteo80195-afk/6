import type { GameDef } from './game';
import { crash, dice, hilo, limbo, mines, wheel } from '../quick/simple';
import { plinko } from '../quick/plinko';
import { keno } from '../quick/keno';

/** Visi žaidimai, kuriuos moka patikrinti tikrinimo puslapis ir simuliacija. */
export const GAMES: GameDef[] = [crash, dice, mines, plinko, limbo, hilo, keno, wheel];
export const gameById = (id: string) => GAMES.find((g) => g.id === id);
