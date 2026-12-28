import { commit, FairStream } from './sg1';
import { DUELS, DUEL_NAMES, ROUTE, jointSeed, validRoute, type DuelId, type DuelO } from './games/dvikovos';

/*
 * Kambarys dviem žmonėms. Visa logika be tinklo ir be laikrodžio: laikas paduodamas iš išorės, todėl ją galima tikrinti.
 * Čia žaidžiama kambario žetonais: abu gauna vienodai, jie galioja tik šiame kambaryje ir į balansą nepatenka,
 * nes kreditų perduoti kitam žaidėjui negalima.
 */
export const CHIPS = 1000, REVEAL_MS = 10_000, IDLE_MS = 120_000, COMMIT_MS = 60_000;
export interface Seat { name: string; token: string; chips: number; on: boolean; left: number }
export interface Outcome { nr: number; game: DuelId; stake: number; win: number; o: DuelO | null; why: 'zaidimas' | 'neatskleide' | 'pakeistas' | 'nutraukta'; hashes: [string, string]; secrets: [string | null, string | null]; routes: (number[] | null)[]; bad: number[]; seed: string | null }
export interface Room { code: string; seats: (Seat | null)[]; nr: number; game: DuelId; stake: number; phase: 'laukia' | 'uzraktai' | 'atskleidimas'; until: number; hashes: (string | null)[]; secrets: (string | null)[]; routes: (number[] | null)[]; last: Outcome | null }

export const newRoom = (code: string): Room => ({ code, seats: [null, null], nr: 1, game: 'moneta', stake: 50, phase: 'laukia', until: 0, hashes: [null, null], secrets: [null, null], routes: [null, null], last: null });
export const cleanName = (x: unknown) => [...String(x ?? '').replace(/[\u0000-\u001f<>]/g, '').trim()].slice(0, 16).join('');
export const okCode = (x: unknown): x is string => typeof x === 'string' && /^[A-Z]{4,6}$/.test(x);
const HEX = /^[0-9a-f]{64}$/;
const reset = (r: Room) => { r.phase = 'laukia'; r.until = 0; r.hashes = [null, null]; r.secrets = [null, null]; r.routes = [null, null]; };

/** Prisijungimas. Tas pats raktas grąžina į savo vietą, tuo pačiu vardu kitas žmogus neįleidžiamas. */
export function join(r: Room, name: string, token: string, now: number): { seat: number } | { error: string } {
  name = cleanName(name); if (!name) return { error: 'vardas' }; if (typeof token !== 'string' || !HEX.test(token)) return { error: 'raktas' };
  const back = r.seats.findIndex((s) => s?.token === token); if (back >= 0) { r.seats[back]!.on = true; r.seats[back]!.name = name; return { seat: back }; }
  tick(r, now); if (r.seats.some((s) => s && s.name.toLowerCase() === name.toLowerCase())) return { error: 'vardas-uzimtas' };
  const i = r.seats.indexOf(null); if (i < 0) return { error: 'pilnas' };
  // Naujas varžovas – abu pradeda nuo vienodos sumos
  r.seats[i] = { name, token, chips: CHIPS, on: true, left: 0 }; const o = r.seats[1 - i]; if (o) o.chips = CHIPS; r.last = null; reset(r); return { seat: i };
}
export function leave(r: Room, i: number, now: number) { const s = r.seats[i]; if (s) { s.on = false; s.left = now; } }
/** Kitas varžovas ar žaidimas keičiamas tik kol niekas neužrakinta. */
export function setup(r: Room, game: unknown, stake: unknown): string | null {
  if (r.phase !== 'laukia') return 'raundas-vyksta'; if (typeof game !== 'string' || !Object.hasOwn(DUEL_NAMES, game)) return 'zaidimas'; if (!Number.isInteger(stake) || (stake as number) < 1) return 'statymas';
  if (r.seats.some((s) => s && s.chips < (stake as number))) return 'per-daug'; r.game = game as DuelId; r.stake = stake as number; return null;
}
/** 1 žingsnis: užrakinama slapto skaičiaus maiša (ir minų maršrutas). Statymas nurašomas abiem iškart. */
export function lock(r: Room, i: number, hash: unknown, route: unknown, want: unknown, now: number): string | null {
  const [a, b] = r.seats; if (want !== `${r.nr}/${r.game}/${r.stake}`) return 'pasikeite';
  if (!a || !b) return 'nera-varzovo'; if (r.phase === 'atskleidimas') return 'raundas-vyksta'; if (r.hashes[i]) return 'jau-uzrakinta'; if (typeof hash !== 'string' || !HEX.test(hash)) return 'maisa'; if (r.hashes[1 - i] === hash) return 'maisa';
  if (r.game === 'minos' && !validRoute(route)) return 'marsrutas'; if (a.chips < r.stake || b.chips < r.stake) return 'per-daug';
  r.hashes[i] = hash; r.routes[i] = r.game === 'minos' ? (route as number[]).slice(0, ROUTE) : null; r.phase = 'uzraktai'; r.until = now + COMMIT_MS;
  if (r.hashes[0] && r.hashes[1]) { a.chips -= r.stake; b.chips -= r.stake; r.phase = 'atskleidimas'; r.until = now + REVEAL_MS; } return null;
}
/** 2 žingsnis: atskleidžiamas skaičius. Netinkantis maišai – raundas pralaimėtas ir pažymėtas. */
export function open(r: Room, i: number, secret: unknown): string | null {
  if (r.phase !== 'atskleidimas') return 'ne-laikas'; if (r.secrets[i]) return 'jau-atskleista';
  if (typeof secret !== 'string' || !HEX.test(secret) || commit(secret) !== r.hashes[i]) { finish(r, [i], 'pakeistas'); return 'pakeistas'; }
  r.secrets[i] = secret; if (r.secrets[0] && r.secrets[1]) finish(r, [], 'zaidimas'); return null;
}
function finish(r: Room, bad: number[], why: Outcome['why']) {
  const pot = r.stake * 2; let win = -1, o: DuelO | null = null, seed: string | null = null;
  if (!bad.length && why === 'zaidimas') { seed = jointSeed(r.secrets as string[]); o = DUELS[r.game](new FairStream(seed, r.code, r.nr), { routes: r.routes }); win = o.win; } else if (bad.length === 1) win = 1 - bad[0];
  if (win < 0) r.seats.forEach((s) => s && (s.chips += r.stake)); else r.seats[win]!.chips += pot;
  r.last = { nr: r.nr, game: r.game, stake: r.stake, win, o, why, hashes: r.hashes as [string, string], secrets: [...r.secrets] as [string | null, string | null], routes: r.routes, bad, seed }; r.nr++; reset(r);
  if (r.seats.every((s) => s) && r.seats.some((s) => s!.chips < r.stake)) r.stake = Math.max(1, Math.min(...r.seats.map((s) => s!.chips)));
}
/** Laikas: neatskleidęs per 10 s pralaimi, abiem dingus įnašai grąžinami, seniai dingusio vieta atlaisvinama. Grąžina true, jei kas pasikeitė. */
export function tick(r: Room, now: number): boolean {
  let ch = false;
  if (r.phase === 'atskleidimas' && now >= r.until) { const bad = [0, 1].filter((i) => !r.secrets[i]); finish(r, bad, bad.length === 2 ? 'nutraukta' : 'neatskleide'); ch = true; }
  if (r.phase === 'uzraktai' && now >= r.until) { reset(r); ch = true; } // nieko nenurašyta, tiesiog atšaukiama
  if (r.phase !== 'atskleidimas') r.seats.forEach((s, i) => { if (s && !s.on && now - s.left >= IDLE_MS) { r.seats[i] = null; reset(r); ch = true; } });
  return ch;
}
/** Abu sutaria pradėti iš naujo, kai kas nors liko be žetonų. */
export const refillRoom = (r: Room) => { if (r.phase !== 'laukia' || !r.seats.some((s) => s && s.chips < 1)) return false; r.seats.forEach((s) => s && (s.chips = CHIPS)); r.stake = 50; return true; };
/** Ką mato žaidėjas `i`: be varžovo rakto ir be jo skaičiaus, kol neatskleidė abu. */
export const viewOf = (r: Room, i: number, now: number) => ({ code: r.code, me: i, nr: r.nr, game: r.game, stake: r.stake, phase: r.phase, left: r.until ? Math.max(0, r.until - now) : 0, seats: r.seats.map((s) => s && { name: s.name, chips: s.chips, on: s.on }), hashes: r.hashes, opened: r.secrets.map((x) => !!x), last: r.last });
export type RoomView = ReturnType<typeof viewOf>;
