import type { VieszaBusena } from './bots';
import type { Action } from './engine';
import { evalCards, pr, ps } from './eval';

/**
 * Pokerio mokyklos mokinys: naujokas ir tas pats naujokas po n pamokų (Holdem). Skirta imitacijai, kuri išmatuoja, ką duoda pamokos.
 * Mato tik tą pačią viešą būseną kaip botai ir savo dvi kortas; atsitiktinumo nenaudoja – ta pati padėtis visada duoda tą patį veiksmą.
 *
 * Naujoko prielaidos (tai mūsų modelis, ne matavimai su žmonėmis):
 *  – prieš flopą žaidžia apie 60 % rankų: porą, bet kokį tūzą ar karalių, tą pačią spalvą, gretimas nuo 5-4, dvi nuo aštuonių, damą su 5+;
 *  – beveik visada tik atsako; kelia mažiausiai, kiek leidžiama, ir tik su JJ+ ir AK;
 *  – didelį pakėlimą atlaiko su geresnėmis: iki 12 bb – pora, tūzas su ta pačia spalva, dvi nuo dešimties; daugiau – tik 99+, AQ+;
 *  – vietos prie stalo ir kainos nepastebi; didžiuosiuose blinduose su prasta ranka meta net nemokamai, taip pat upėje su nieku;
 *  – bet kokia sava pora jam gera: atsako į statymą iki viso banko; ant stalo gulinčią porą (ar tris) laiko sava ir atsako iki pusės banko;
 *  – viltis: atsako iki viso banko su bet kokiu traukimu, net trim tos pačios spalvos flope, ir iki pusės banko su tūzu ar karaliumi;
 *  – stato trečdalį banko su dviem poromis ir geriau, kelia mažiausiai su eile ir geriau, upėje blefuoja nepavykusiu traukimu prieš bet ką.
 */
export const PAMOKOS = 10;
export interface Zinios { rankos: boolean; eiga: boolean; kelimas: boolean; pradines: boolean; pozicija: boolean; lenta: boolean; outs: boolean; kaina: boolean; metimas: boolean; verte: boolean }
/** Pamokų eilė: n-oji pamoka įjungia n-ąją žinią. */
export const TVARKA: readonly (keyof Zinios)[] = ['rankos', 'eiga', 'kelimas', 'pradines', 'pozicija', 'lenta', 'outs', 'kaina', 'metimas', 'verte'];
export const zinios = (n: number): Zinios => Object.fromEntries(TVARKA.map((k, i) => [k, i < n])) as unknown as Zinios;
export type Politika = (s: VieszaBusena, hole: readonly number[]) => Action;

/** 8 pamokos nuolaida. Griežta kaina (be jos) davė −2,4 ± 0,9 bb/100, su ja −0,9 ± 0,9 (kitos kortos): žalos nebematyti, bet ir naudos neįrodyta. */
export const VELIAU = 2 / 3;
const T = 8, J = 9, Q = 10, K = 11, A = 12; // rangai: 0 – dviakė
interface Dvi { hi: number; lo: number; same: boolean; pair: boolean }
const dvi = (h: readonly number[]): Dvi => { const x = pr(h[0]), y = pr(h[1]); return { hi: Math.max(x, y), lo: Math.min(x, y), same: ps(h[0]) === ps(h[1]), pair: x === y }; };
const patinka = (d: Dvi) => d.pair || d.hi >= K || d.same || d.lo >= 6 || (d.hi === Q && d.lo >= 3) || (d.hi - d.lo === 1 && d.lo >= 2);
/** 4 pamoka: poros, dvi nuo dešimties, tūzas su ta pačia spalva; tos pačios spalvos gretimos nuo 8-7 – tik vėlai. */
export const pradine = (d: Dvi, late: boolean) => d.pair || d.lo >= T || (d.same && d.hi === A) || (late && d.same && d.hi - d.lo === 1 && d.lo >= 5);
/** 5 pamoka: ankstyvose vietose – poros nuo septynių, AK, AQ, AJ ir KQ ta pačia spalva. */
export const ankstyva = (d: Dvi) => (d.pair ? d.hi >= 5 : (d.hi === A && d.lo >= Q) || (d.same && ((d.hi === A && d.lo === J) || (d.hi === K && d.lo === Q))));

/** Kiek žaidėjų dar veiks po manęs, neskaitant blindų (blindams – 0). */
function uzManes(s: VieszaBusena, i: number) { if (i === s.sbSeat || i === s.bbSeat) return 0; let n = 0; for (let k = 1; k < s.n; k++) { const j = (i + k) % s.n; if (j === s.sbSeat) break; if (!s.folded[j]) n++; } return n; }

/** Keturios lentos kortos, kurioms iki eilės trūksta vienos. */
function beveikEile(cards: readonly number[]) { let m = 0; for (const c of cards) m |= 1 << pr(c); const w = (m << 1) | (m >> 12); for (let h = 0; h <= 9; h++) { let k = (w >> h) & 31, n = 0; while (k) { n += k & 1; k >>= 1; } if (n >= 4) return true; } return false; }
const spalvu = (cards: readonly number[]) => { const n = [0, 0, 0, 0]; for (const c of cards) n[ps(c)]++; return n; };

/** Naujoko klaida: poros savo kortose nėra, ji guli ant stalo. */
export const SVETIMA = 0.5;
/** Kaip žaidėjas vertina savo ranką: 0 – nieko, 1 – silpnesnė pora, 2 – viršutinė pora ar aukštesnė, 3 – dvi poros ar trys, 4 – eilė ir geriau. */
export function pakopa(hole: readonly number[], board: readonly number[], z: Pick<Zinios, 'rankos' | 'lenta'>): number {
  const all = evalCards([...hole, ...board]), cat = all >> 20, bd = evalCards(board), bc = bd >> 20, top = Math.max(...board.map(pr));
  const viena = () => { const d = dvi(hole), on = (r: number) => board.some((c) => pr(c) === r), my = d.pair ? d.hi : on(d.hi) ? d.hi : on(d.lo) ? d.lo : -1; return my < 0 ? 0 : my >= top ? 2 : 1; };
  if (cat <= bc && !(cat >= 4 && all > bd)) return z.rankos || !cat ? 0 : SVETIMA; // žaidžia vien lenta; naujokas ją laiko sava ranka
  let p = cat >= 4 ? 4 : cat >= 2 ? 3 : viena();
  if (!z.lenta) return p;
  if (cat === 2 && bc === 1) p = viena(); // viena iš dviejų porų guli ant stalo – ją turi visi
  if ((cat < 5 && Math.max(...spalvu(board)) >= 4) || (cat < 4 && beveikEile(board))) p = Math.min(p, 1);
  return p;
}
/** 7 pamoka: kiek nematytų kortų padaro eilę ar geresnę ranką (ne vien lentai). */
export function outs(hole: readonly number[], board: readonly number[]): number {
  if (board.length < 3 || board.length > 4 || evalCards([...hole, ...board]) >> 20 >= 4) return 0;
  const used = new Set([...hole, ...board]); let n = 0;
  for (let c = 0; c < 52; c++) if (!used.has(c) && evalCards([...hole, ...board, c]) >> 20 >= 4 && evalCards([...board, c]) >> 20 < 4) n++;
  return n;
}

function sprendimas(z: Zinios, s: VieszaBusena, hole: readonly number[]): Action {
  const i = s.toAct, bb = s.bb, pot = s.put.reduce((a, b) => a + b, 0), pay = s.toCall;
  const fold = (): Action => ({ seat: i, kind: pay || !z.eiga ? 'fold' : 'check' }), check = (): Action => ({ seat: i, kind: pay ? 'fold' : 'check' }), flat = (): Action => ({ seat: i, kind: pay ? 'call' : 'check' });
  const raise = (to: number): Action => (s.minRaiseTo === null ? flat() : { seat: i, kind: 'raiseTo', to: Math.max(s.minRaiseTo, Math.min(s.maxRaiseTo!, Math.round(to))) });
  const d = dvi(hole);
  if (s.street === 0) {
    const pre = s.log.filter((l) => l.street === 0), raises = pre.filter((l) => l.raise).length, limps = pre.filter((l) => l.kind === 'call').length;
    const behind = uzManes(s, i), blind = i === s.sbSeat || i === s.bbSeat, late = !blind && behind <= 1, early = !blind && behind >= 2;
    const ok = !z.pradines ? patinka(d) : z.pozicija && early ? ankstyva(d) : pradine(d, late), top = (d.pair && d.hi >= J) || (d.hi === A && d.lo === K);
    if (!ok) return fold();
    if (!raises) return z.kelimas ? raise((3 + limps) * bb) : top ? raise(0) : flat();
    if (raises === 1 && d.pair && d.hi >= K) return raise(0);
    if (pay <= 4 * bb) return flat();
    if (pay <= 12 * bb) return d.pair || (d.same && d.hi === A) || d.lo >= T ? flat() : fold();
    return (d.pair && d.hi >= 7) || (d.hi === A && d.lo >= Q) ? flat() : fold();
  }
  const board = s.board, p = pakopa(hole, board, z), river = s.street === 3, size = pay / Math.max(1, pot - pay);
  const o = outs(hole, board), high = d.hi >= K;
  if (!pay) {
    if (z.verte ? p >= 2 : p >= 3) return raise(s.bet[i] + (z.verte ? pot * (2 / 3) : pot / 3));
    const missed = river && p === 0 && outs(hole, board.slice(0, 4)) >= 4;
    const rivals = s.folded.flatMap((f, j) => (f || j === i ? [] : [j])), caller = rivals.some((j) => { const q = s.seen[j]; return q.hands < 10 || q.vpip / q.hands > 0.4; });
    if (missed && !(z.verte && caller)) return raise(s.bet[i] + pot / 2);
    return river && p === 0 && !high ? fold() : check();
  }
  if (p === 4) return s.log.filter((l) => l.street === s.street && l.raise).length < 2 ? raise(0) : flat();
  if (p === 3) return flat();
  if (p && z.metimas && p === 1 && size >= 0.5) { /* silpnesnė pora: lieka tik traukimas */ }
  else if (p && size <= (p === SVETIMA ? 0.5 : 1)) return flat();
  if (z.outs) {
    if (river) return fold();
    const two = s.street === 1 && pay >= s.stacks[i], chance = (o * (two ? 4 : 2)) / 100;
    // 8 pamoka: kaina = mokėti / (bankas + mokėti). Kol abu dar turi žetonų, pataikius laimima ir vėliau – užtenka dviejų trečdalių kainos
    const later = pay < s.stacks[i] && s.stacks.some((x, j) => j !== i && x > 0 && !s.folded[j]), price = (pay / (pot + pay)) * (later ? VELIAU : 1);
    return (z.kaina ? chance > 0 && chance >= price : chance >= 0.1 && size <= 1) ? flat() : fold();
  }
  const backdoor = s.street === 1 && d.same && spalvu(board)[ps(hole[0])] >= 1;
  if (!river && (o > 0 || backdoor) && size <= 1) return flat();
  return high && size <= (river ? 1 / 3 : 1 / 2) ? flat() : fold();
}

/** Žaidėjas po pirmųjų n pamokų (0 – naujokas). */
export function afterLesson(n: number): Politika {
  if (!Number.isInteger(n) || n < 0 || n > PAMOKOS) throw new Error('pamoka 0–10');
  const z = zinios(n); return (s, hole) => sprendimas(z, s, hole);
}
export const novice: Politika = afterLesson(0);
