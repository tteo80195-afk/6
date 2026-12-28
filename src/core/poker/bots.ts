import type { Text } from '../game';
import type { Rng } from '../sg1';
import { options, type Action, type Hand, type Log } from './engine';
import { equity, pctHand, type Range } from './equity';

/** Viskas, ką prie stalo mato kiekvienas. Svetimų kortų, kaladės ir sėklos čia nėra – botas jų gauti negali. */
export interface VieszaBusena {
  readonly n: number; readonly button: number; readonly sb: number; readonly bb: number; readonly sbSeat: number; readonly bbSeat: number;
  readonly stacks: readonly number[]; readonly start: readonly number[]; readonly put: readonly number[]; readonly bet: readonly number[]; readonly folded: readonly boolean[];
  readonly street: number; readonly cur: number; readonly full: number; readonly toAct: number; readonly board: readonly number[]; readonly log: readonly Log[];
  readonly toCall: number; readonly minRaiseTo: number | null; readonly maxRaiseTo: number | null;
  /** Stebėjimai iš ankstesnių rankų: kiek kiekvienas žaidė ir kėlė. */
  readonly seen: readonly Seen[];
}
export interface Seen { hands: number; vpip: number; pfr: number }
export function viesa(h: Hand, board: readonly number[], seen?: readonly Seen[]): VieszaBusena {
  const o = options(h);
  return { n: h.n, button: h.button, sb: h.sb, bb: h.bb, sbSeat: h.sbSeat, bbSeat: h.bbSeat, stacks: [...h.stacks], start: [...h.start], put: [...h.put], bet: [...h.bet], folded: [...h.folded], street: h.street, cur: h.cur, full: h.full,
    toAct: h.toAct, board: [...board], log: h.log.map((l) => ({ ...l })), toCall: o.toCall, minRaiseTo: o.minRaiseTo, maxRaiseTo: o.maxRaiseTo, seen: seen ?? Array.from({ length: h.n }, () => ({ hands: 0, vpip: 0, pfr: 0 })) };
}

export interface Style {
  id: string; name: Text; about: Text;
  target: { vpip: number; pfr: number; three: number; af: number };
  open: number; limp: number; call: number; three: number; four: number;
  /** Po flopo: kaip dažnai stato stiprią ranką, blefuoja, kelia ir kiek atlaidžiai atsako. */
  value: number; bluff: number; raise: number; sticky: number; size: number; iters: number;
}
export const STYLES: Style[] = [
  { id: 'uola', name: ['Uola', 'Rock'], about: ['žaidžia retai ir beveik neblefuoja', 'plays rarely and almost never bluffs'], target: { vpip: 12, pfr: 9, three: 3, af: 2 }, open: 0.185, limp: 0.02, call: 0.046, three: 0.028, four: 0.015, value: 0.84, bluff: 0.1, raise: 0.82, sticky: -0.08, size: 0.6, iters: 90 },
  { id: 'tvarkingas', name: ['Tvarkingas', 'Steady'], about: ['stipriausias visais atžvilgiais: tvirtos rankos ir spaudimas', 'the best all-rounder: solid hands and pressure'], target: { vpip: 23, pfr: 19, three: 8, af: 3 }, open: 0.352, limp: 0, call: 0.08, three: 0.074, four: 0.03, value: 0.97, bluff: 0.32, raise: 0.95, sticky: -0.09, size: 0.6, iters: 140 },
  { id: 'spaudejas', name: ['Spaudėjas', 'Bully'], about: ['daug blefuoja, ypač kai veikia vienas paskutinių', 'bluffs a lot, especially when acting late'], target: { vpip: 31, pfr: 26, three: 11, af: 3.5 }, open: 0.462, limp: 0, call: 0.1, three: 0.108, four: 0.04, value: 0.91, bluff: 0.42, raise: 0.89, sticky: -0.087, size: 0.7, iters: 110 },
  { id: 'klijuotojas', name: ['Klijuotojas', 'Caller'], about: ['atsako per dažnai, retai kelia', 'calls too often and rarely raises'], target: { vpip: 45, pfr: 8, three: 2, af: 0.8 }, open: 0.157, limp: 0.38, call: 0.4, three: 0.023, four: 0.012, value: 0.92, bluff: 0.11, raise: 0.57, sticky: 0.061, size: 0.5, iters: 80 },
  { id: 'audra', name: ['Audra', 'Storm'], about: ['kelia beveik viską', 'raises almost anything'], target: { vpip: 55, pfr: 40, three: 17, af: 4.5 }, open: 0.67, limp: 0.055, call: 0.273, three: 0.18, four: 0.08, value: 0.97, bluff: 0.6, raise: 0.95, sticky: -0.075, size: 0.85, iters: 80 },
  { id: 'skaiciuotojas', name: ['Skaičiuotojas', 'Counter'], about: ['lygina atsakymo kainą su tikimybe laimėti', 'weighs the price of a call against the chance of winning'], target: { vpip: 24, pfr: 20, three: 8, af: 2.8 }, open: 0.363, limp: 0, call: 0.075, three: 0.082, four: 0.03, value: 0.955, bluff: 0.31, raise: 0.935, sticky: -0.087, size: 0.62, iters: 500 },
];
export const styleOf = (id: string) => STYLES.find((s) => s.id === id)!;

/** Diapazonas, kurį rodo žaidėjo veiksmai: naudoja ir botai, ir analizė po rankos. */
export function rangeOf(s: Pick<VieszaBusena, 'log' | 'seen' | 'bbSeat'>, i: number, until = s.log.length): Range {
  let raises = 0, from = 0, to = 1, made = 0;
  const o = s.seen[i] ?? { hands: 0, vpip: 0, pfr: 0 }, k = 12, vp = (o.vpip + 0.27 * k) / (o.hands + k), pf = (o.pfr + 0.19 * k) / (o.hands + k), loose = vp / 0.27, wild = pf / 0.19;
  for (let q = 0; q < until; q++) {
    const l = s.log[q];
    if (l.street === 0) {
      if (l.seat === i) {
        if (l.raise) { from = 0; to = raises === 0 ? Math.min(0.9, 0.26 * wild) : raises === 1 ? Math.min(0.5, 0.09 * wild) : Math.min(0.3, 0.04 * wild); }
        else if (l.kind === 'call') { const lim = raises === 0 ? Math.min(1, 0.55 * loose) : raises === 1 ? Math.min(0.85, 0.26 * loose) : Math.min(0.5, 0.09 * loose); from = Math.max(from, raises === 0 ? 0.08 : raises === 1 ? 0.02 : 0); to = Math.min(to, Math.max(lim, from + 0.05)); }
        else if (l.kind === 'check') { from = Math.max(from, 0.08); }
      }
      if (l.raise) raises++;
    } else if (l.seat === i && (l.raise || l.kind === 'call')) made = 1 - (1 - made) * (l.raise ? 0.4 / Math.max(0.7, Math.min(1.8, wild)) + 0.12 : 0.45);
  }
  return { from, to, made: Math.min(0.92, Math.max(0, made)) };
}

/** Sprendimas iš viešos būsenos ir savo kortų: dviejų arba, Omahoje, keturių (tada diapazonai ir lygybė skaičiuojami keturioms). */
export function decide(s: VieszaBusena, hole: readonly number[], z: Style, r: Rng): Action {
  const i = s.toAct, pot = s.put.reduce((a, b) => a + b, 0), me = s.stacks[i], mine = s.bet[i], rivals = s.folded.flatMap((f, j) => (f || j === i ? [] : [j]));
  const fold = (): Action => ({ seat: i, kind: s.toCall ? 'fold' : 'check' }), flat = (): Action => ({ seat: i, kind: s.toCall ? 'call' : 'check' });
  const raise = (to: number): Action => {
    if (s.minRaiseTo === null) return flat();
    to = Math.round(to); if (to - mine > me * 0.62) to = s.maxRaiseTo!; // likęs stekas būtų per mažas – statoma viskas
    return { seat: i, kind: 'raiseTo', to: Math.max(s.minRaiseTo, Math.min(s.maxRaiseTo!, to)) };
  };
  if (s.street === 0) {
    const p = pctHand(hole), pre = s.log.filter((l) => l.street === 0), raises = pre.filter((l) => l.raise).length, callers = pre.filter((l) => l.kind === 'call').length;
    // Kiek žaidėjų dar veiks po manęs (be blindų) – kuo mažiau, tuo laisviau
    let behind = 0; for (let k = 1; k < s.n; k++) { const j = (i + k) % s.n; if (j === s.sbSeat) break; if (!s.folded[j]) behind++; }
    if (i === s.sbSeat || i === s.bbSeat) behind = 0;
    const live = s.start.filter((x) => x > 0).length, pos = live === 2 ? 2.4 : i === s.sbSeat ? 1.25 : i === s.bbSeat ? 1.1 : [1.6, 1.12, 0.86, 0.7, 0.6, 0.55, 0.5][Math.min(6, behind)];
    const deep = (me + mine) / s.bb;
    if (deep < 11) { // trumpas stekas: viskas arba nieko
      const push = Math.min(0.95, (0.16 + z.open * 0.5) * pos * (raises ? 0.42 : 1) * (11 / Math.max(3, deep)) ** 0.6);
      return p < push ? raise(s.maxRaiseTo ?? 0) : s.toCall && s.toCall < pot * 0.2 && p < 0.7 ? flat() : fold();
    }
    if (raises === 0) {
      if (p < Math.min(0.92, z.open * pos)) return raise(s.bb * (2.2 + r.next() * 0.6 + callers + (z.size - 0.6) * 2));
      if (!s.toCall) return flat();
      if (z.limp && p < Math.min(0.95, z.open * pos + z.limp * (i === s.sbSeat ? 1.4 : 1))) return flat();
      return fold();
    }
    const price = s.toCall / (pot + s.toCall);
    if (raises === 1) {
      const t = z.three;
      if (p < t * 0.7 || (p > 0.12 && p < 0.42 && r.next() < (t * 0.3) / 0.3)) return raise(s.cur * (2.9 + r.next() * 0.5 + callers * 0.8));
      const wide = z.call * (i === s.bbSeat ? 1.9 : behind === 0 ? 1.1 : 0.8) * (price < 0.24 ? 1.35 : price > 0.36 ? 0.55 : 1);
      return p < t * 0.7 + wide ? flat() : fold();
    }
    if (p < z.four) return raise(s.cur * 2.25);
    return p < (z.four + z.call * 0.25) * (price < 0.3 ? 1.4 : 1) || (price < 0.12 && p < 0.5) ? flat() : fold();
  }
  const eq = equity(hole, s.board, rivals.map((j) => rangeOf(s, j)), z.iters, r), rel = eq * (rivals.length + 1), u = r.next();
  const last = [...s.log].reverse().find((l) => l.raise), lead = last?.seat === i, size = z.size * (0.75 + r.next() * 0.5) * (s.street === 3 ? 1.15 : 1);
  if (!s.toCall) {
    if (rel > 1.24 ? u < z.value : rel > 1.05 ? u < z.value * 0.6 : u < z.bluff * (lead ? 1.6 : 0.7) * (rivals.length === 1 ? 1 : 0.4)) return raise(mine + pot * size);
    return flat();
  }
  const need = s.toCall / (pot + s.toCall);
  if (s.minRaiseTo !== null && (rel > 1.5 ? u < z.raise : rel > 1.22 ? u < z.raise * 0.4 : u < z.bluff * 0.16 && s.street < 3)) return raise(s.cur + (pot + s.toCall) * size);
  return eq + z.sticky > need + (s.street < 3 ? 0 : 0.02) ? flat() : fold();
}
/** Visiškai atsitiktinis žaidėjas – tik patikroms. */
export function randomBot(s: VieszaBusena, r: Rng): Action {
  const u = r.next(); if (s.minRaiseTo !== null && u < 0.25) return { seat: s.toAct, kind: 'raiseTo', to: Math.min(s.maxRaiseTo!, Math.round(s.minRaiseTo * (1 + r.next() * 2))) };
  return s.toCall ? { seat: s.toAct, kind: u < 0.6 ? 'call' : 'fold' } : { seat: s.toAct, kind: 'check' };
}

export interface Tally { hands: number; vpip: number; pfr: number; threeN: number; three: number; agg: number; calls: number; net: number }
export const tally = (): Tally => ({ hands: 0, vpip: 0, pfr: 0, threeN: 0, three: 0, agg: 0, calls: 0, net: 0 });
/** Prideda vienos rankos veiksmus prie statistikos. */
export function count(t: Tally, log: readonly Log[], i: number, net: number) {
  let raises = 0, v = false, p = false, done = false; t.hands++; t.net += net;
  for (const l of log) {
    if (l.street === 0) {
      if (l.seat === i) { if (raises === 1 && !done) { t.threeN++; if (l.raise) t.three++; } if (l.kind === 'call' || l.raise) v = true; if (l.raise) p = true; if (raises >= 1) done = true; }
      if (l.raise) raises++;
    } else if (l.seat === i) { if (l.raise) t.agg++; else if (l.kind === 'call') t.calls++; }
  }
  if (v) t.vpip++; if (p) t.pfr++;
}
