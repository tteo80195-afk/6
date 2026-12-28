import { define } from '../game';
import type { Rng } from '../sg1';

/**
 * 6 kaladės, S17, DAS, skaidymas iki 4 rankų, tūzai vieną kartą po vieną kortą, peek, 3:2, be pasidavimo.
 * Kaladė – SG1 pick(312,312), kortos c % 52. Maišoma tingiai: i-toji korta nebekinta po i-tojo žingsnio,
 * todėl ištraukiama tiek kortų, kiek reikia, o rezultatas toks pat kaip sumaišius visas.
 */
export const DECK = 312;
const FRESH = Uint16Array.from({ length: DECK }, (_, i) => i);
export function shoe(r: Rng, n = DECK) {
  const a = n === DECK ? FRESH.slice() : Uint16Array.from({ length: n }, (_, i) => i);
  let i = 0;
  return () => {
    const j = i + Math.floor(r.next() * (n - i)), t = a[i];
    a[i] = a[j]; a[j] = t;
    return a[i++] % 52;
  };
}

/** Vertė 1…10 (tūzas – 1). */
export const val = (c: number) => Math.min((c % 13) + 1, 10);
export function total(cards: readonly number[]) {
  let s = 0, ace = false;
  for (const c of cards) { const v = val(c); s += v; if (v === 1) ace = true; }
  return ace && s <= 11 ? { t: s + 10, soft: true } : { t: s, soft: false };
}
export const isBJ = (cards: readonly number[]) => cards.length === 2 && total(cards).t === 21;

export type Act = 'hit' | 'stand' | 'double' | 'split' | 'insure' | 'noinsure';
export interface Hand { cards: number[]; bet: number; done: boolean; split: boolean }
export interface BjState { dealer: number[]; hands: Hand[]; at: number; phase: 'insurance' | 'play' | 'done'; insured: boolean }

export function legal(s: BjState): Act[] {
  if (s.phase === 'insurance') return ['insure', 'noinsure'];
  if (s.phase !== 'play') return [];
  const h = s.hands[s.at], a: Act[] = ['hit', 'stand'];
  if (h.cards.length === 2) {
    a.push('double');
    // Tūzai skaidomi tik kartą – po skaidymo jų ranka iškart baigta, todėl čia nebepatenka.
    if (s.hands.length < 4 && val(h.cards[0]) === val(h.cards[1])) a.push('split');
  }
  return a;
}

type Draw = () => number;
export function start(draw: Draw): BjState {
  const p1 = draw(), d1 = draw(), p2 = draw(), d2 = draw();
  const s: BjState = { dealer: [d1, d2], hands: [{ cards: [p1, p2], bet: 1, done: false, split: false }], at: 0, phase: 'play', insured: false };
  if (val(d1) === 1) s.phase = 'insurance'; else peek(s);
  return s;
}
/** Dalytojas pasitikrina blackjack prieš žaidėjo veiksmus. */
function peek(s: BjState) { s.phase = isBJ(s.dealer) || isBJ(s.hands[0].cards) ? 'done' : 'play'; }

function advance(s: BjState, draw: Draw) {
  while (s.at < s.hands.length && s.hands[s.at].done) s.at++;
  if (s.at < s.hands.length) return;
  s.phase = 'done';
  if (s.hands.some((h) => total(h.cards).t <= 21)) while (total(s.dealer).t < 17) s.dealer.push(draw());
}
/** Atlieka leistiną veiksmą (keičia būseną vietoje). */
export function act(s: BjState, a: Act, draw: Draw) {
  if (!legal(s).includes(a)) throw new Error('neleistinas veiksmas: ' + a);
  if (a === 'insure' || a === 'noinsure') { s.insured = a === 'insure'; peek(s); return s; }
  const h = s.hands[s.at];
  if (a === 'stand') h.done = true;
  else if (a === 'split') {
    const ace = val(h.cards[0]) === 1, n: Hand = { cards: [h.cards.pop()!], bet: 1, done: false, split: true };
    h.split = true; s.hands.splice(s.at + 1, 0, n);
    for (const x of [h, n]) { x.cards.push(draw()); if (ace || total(x.cards).t === 21) x.done = true; }
  } else {
    if (a === 'double') { h.bet = 2; h.done = true; }
    h.cards.push(draw());
    if (total(h.cards).t >= 21) h.done = true;
  }
  advance(s, draw);
  return s;
}

export type Outcome = 'bj' | 'win' | 'push' | 'lose' | 'bust';
export function outcome(s: BjState, h: Hand): Outcome {
  const p = total(h.cards).t, d = total(s.dealer).t, pb = isBJ(h.cards) && !h.split, db = isBJ(s.dealer);
  if (p > 21) return 'bust';
  if (pb) return db ? 'push' : 'bj';
  if (db) return 'lose';
  return d > 21 || p > d ? 'win' : p === d ? 'push' : 'lose';
}
const PAY: Record<Outcome, number> = { bj: 2.5, win: 2, push: 1, lose: 0, bust: 0 };
/** Grąža pradinio statymo vienetais (įskaitant dubliavimus, skaidymus, draudimą) ir kiek iš viso pastatyta. */
export function settleBj(s: BjState) {
  let back = 0, staked = 0;
  for (const h of s.hands) { staked += h.bet; back += h.bet * PAY[outcome(s, h)]; }
  if (s.insured) { staked += 0.5; if (isBJ(s.dealer)) back += 1.5; }
  return { back, staked };
}

/* ---------- Bazinė strategija ---------- */
const HARD: Record<number, string> = {
  9: 'HDDDDHHHHH', 10: 'DDDDDDDDHH', 11: 'DDDDDDDDDH', 12: 'HHSSSHHHHH', 13: 'SSSSSHHHHH', 14: 'SSSSSHHHHH', 15: 'SSSSSHHHHH', 16: 'SSSSSHHHHH',
};
const SOFT: Record<number, string> = {
  13: 'HHHDDHHHHH', 14: 'HHHDDHHHHH', 15: 'HHDDDHHHHH', 16: 'HHDDDHHHHH', 17: 'HDDDDHHHHH', 18: 'SddddSSHHH',
};
const PAIR: Record<number, string> = {
  1: 'PPPPPPPPPP', 2: 'PPPPPP....', 3: 'PPPPPP....', 4: '...PP.....', 6: 'PPPPP.....', 7: 'PPPPPP....', 8: 'PPPPPPPPPP', 9: 'PPPPP.PP..',
};
export const STRATEGY = { HARD, SOFT, PAIR };
export function basic(cards: readonly number[], up: number, can: readonly Act[]): Act {
  const col = val(up) === 1 ? 9 : val(up) - 2, { t, soft } = total(cards);
  if (can.includes('split') && PAIR[val(cards[0])]?.[col] === 'P') return 'split';
  const k = soft ? (t >= 19 ? 'S' : SOFT[t]?.[col] ?? 'H') : t >= 17 ? 'S' : t <= 8 ? 'H' : HARD[t][col];
  if (k === 'D') return can.includes('double') ? 'double' : 'hit';
  if (k === 'd') return can.includes('double') ? 'double' : 'stand';
  return k === 'S' ? 'stand' : 'hit';
}
export function basicRound(draw: Draw): BjState {
  const s = start(draw);
  if (s.phase === 'insurance') act(s, 'noinsure', draw);
  while (s.phase === 'play') act(s, basic(s.hands[s.at].cards, s.dealer[0], legal(s)), draw);
  return s;
}

const R = 'A23456789TJQK', S = '♠♥♦♣';
export const cardText = (c: number) => R[c % 13] + S[Math.floor(c / 13)];
export const bjText = (s: BjState) => {
  const y = s.hands.map((h) => h.cards.map(cardText).join(' ') + ` (${total(h.cards).t})`).join(' / '), d = s.dealer.map(cardText).join(' ') + ` (${total(s.dealer).t})`;
  return [`tu ${y}, dalytojas ${d}`, `you ${y}, dealer ${d}`] as const;
};
/**
 * RTP nuo pradinio statymo žaidžiant bazine strategija. Tikslios formulės skaidymams nėra, todėl naudojamas
 * nepriklausomos programos 2 mlrd. rankų vidurkis (±0,008 proc. punkto, 3σ). Tikimybių medis (bjev.ts, theory()) duoda 99,588 %.
 */
export const BJ_RTP = 0.99594;

export interface BjP { actions?: Act[] }
export const blackjack = define<BjP, BjState>({
  id: 'blackjack',
  name: ['Blackjack', 'Blackjack'],
  play(r, p) {
    const draw = shoe(r);
    if (!p.actions) return basicRound(draw);
    const s = start(draw);
    for (const a of p.actions) act(s, a, draw);
    return s;
  },
  /** 1 + grynasis rezultatas pradinio statymo dalimis: papildomi statymai (dubliavimas, skaidymas) nelaikomi grąža. */
  mult: (_p, s) => { const x = settleBj(s); return 1 + x.back - x.staked; },
  rtp: () => BJ_RTP,
  configs: [{ key: 'bazine', label: ['bazinė strategija, be draudimo', 'basic strategy, no insurance'], p: {} }],
  show: (_p, s) => bjText(s),
  note: ['Grąža skaičiuojama nuo pradinio statymo, įskaitant dubliavimus ir skaidymus.', 'The return is measured on the initial bet, doubles and splits included.'],
});
