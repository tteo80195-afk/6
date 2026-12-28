import { signal } from '@preact/signals';
import { play, type Played, type SeedRef } from '../app/bank';
import { each, persisted } from '../app/store';
import type { GameDef, Text } from '../core/game';
import { FairStream, commit, randomHex } from '../core/sg1';
import { jointSeed } from '../core/games/dvikovos';

export interface Bot { sym: string; name: Text }
export const BOTS: Bot[] = ([['Cu', 'Varis', 'Copper'], ['Sn', 'Alavas', 'Tin'], ['Zn', 'Cinkas', 'Zinc'], ['Ni', 'Nikelis', 'Nickel'], ['Co', 'Kobaltas', 'Cobalt'], ['Ti', 'Titanas', 'Titanium'], ['Cr', 'Chromas', 'Chromium'], ['Mn', 'Manganas', 'Manganese'], ['W', 'Volframas', 'Tungsten'], ['Fe', 'Geležis', 'Iron'], ['Pb', 'Švinas', 'Lead'], ['Ag', 'Sidabras', 'Silver'], ['Al', 'Aliuminis', 'Aluminium'], ['Mg', 'Magnis', 'Magnesium'], ['Bi', 'Bismutas', 'Bismuth']] as const).map(([sym, a, b]) => ({ sym, name: [a, b] }));
export const someBots = (n: number, not = -1) => { const x = BOTS.map((_, i) => i).filter((i) => i !== not); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x.slice(0, n); };

/* ---------- Bendra sėkla: kiekvieno dalyvio slaptas skaičius užrakinamas maiša prieš raundą ---------- */
const letters = 'ABDEGKLMNPRSTVZ';
interface Next { code: string; nonce: number; s: string[] }
const fresh = (): string[] => Array.from({ length: 16 }, () => randomHex(32));
export const next = persisted<Next>('dvkitas', { code: Array.from({ length: 5 }, () => letters[Math.floor(Math.random() * letters.length)]).join(''), nonce: 1, s: fresh() });
export interface Opened { hash: string; code: string; nonce: number; s: string[] }
export const opened = persisted<Opened[]>('dvslapti', [], each(() => true));
export const last = signal<Opened | null>(null);
/** Paskutinio raundo sąlygos: iš jų ir atskleistų skaičių baigtį galima perskaičiuoti vietoje. */
export const redo = signal<{ def: GameDef<any, any>; p: unknown; o: unknown } | null>(null);
/** Raundas su `n` dalyvių. Sėkla atskleidžiama iškart po starto, kitam raundui paruošiami nauji skaičiai. */
export function playDuel<P, O>(def: GameDef<P, O>, p: P, bet: number, n: number, gap: number, show: number): Played<O> | null {
  const r = play(def, p, bet, gap, show, () => {
    const k = next.value, s = k.s.slice(0, n), server = jointSeed(s), hash = commit(server), ref: SeedRef = { hash, client: k.code, nonce: k.nonce };
    last.value = { hash, code: k.code, nonce: k.nonce, s }; opened.value = [last.value, ...opened.value].slice(0, 300); next.value = { ...k, nonce: k.nonce + 1, s: fresh() };
    return { ref, stream: new FairStream(server, ref.client, ref.nonce) };
  });
  if (r) redo.value = { def, p, o: r.o };
  return r;
}

/* ---------- Lentelė: tik čia iš tikrųjų sužaistos dvikovos ---------- */
export interface Row { n: number; w: number; cups: number; net: number }
export const board = persisted<Record<string, Row>>('dvlentele', {}, each(() => true));
/** who: −1 – žaidėjas, kitaip boto numeris. */
export function note(list: { who: number; n?: number; w?: number; cups?: number; net?: number }[]) {
  const b = { ...board.value };
  for (const x of list) { const o = b[x.who] ?? { n: 0, w: 0, cups: 0, net: 0 }; b[x.who] = { n: o.n + (x.n ?? 0), w: o.w + (x.w ?? 0), cups: o.cups + (x.cups ?? 0), net: o.net + (x.net ?? 0) }; }
  board.value = b;
}
