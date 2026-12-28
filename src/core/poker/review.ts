import type { Text } from '../game';
import type { Rng } from '../sg1';
import { apply, deal, options, STREET_CARDS, type ActKind, type Hand, type Variant } from './engine';
import { equity, pctHand, showdownEquity } from './equity';
import { rangeOf, viesa, type Seen } from './bots';

export type Move = [seat: number, kind: ActKind, to?: number];
/** Sužaista ranka: iš jos atkuriama viskas – ir atkūrimas, ir analizė. */
export interface Played { n: number; me: number; start: number[]; button: number; sb: number; bb: number; ante: number; holes: number[][]; board: number[]; moves: Move[]; seen?: Seen[]; /** Senuose įrašuose nėra – tai Holdem. */ variant?: Variant }

export interface Step { hand: Hand; move: Move | null; board: number[] }
/** Būsena po kiekvieno veiksmo (0 – ką tik išdalyta). */
export function steps(p: Played): Step[] {
  const out: Step[] = [], h = deal({ stacks: p.start, button: p.button, sb: p.sb, bb: p.bb, ante: p.ante, variant: p.variant }), snap = (move: Move | null) => out.push({ hand: structuredClone(h), move, board: p.board.slice(0, STREET_CARDS[h.street]) });
  snap(null); for (const m of p.moves) { apply(h, { seat: m[0], kind: m[1], to: m[2] }); snap(m); }
  return out;
}
export interface Decision { index: number; street: number; pot: number; toCall: number; need: number; eq: number; move: Move; loss: number; level: 'ok' | 'note' | 'bad'; text: Text; code: Leak | null }
/** Klaidos rūšis – iš jų sudaroma savaitės suvestinė. */
export type Leak = 'entry' | 'limp' | 'open' | 'call' | 'catch' | 'fold' | 'bluff' | 'value';
const STREET: Text[] = [['Prieš flopą', 'Before the flop'], ['Flope', 'On the flop'], ['Turne', 'On the turn'], ['Riveryje', 'On the river']];

/**
 * Kiekvienas žaidėjo sprendimas palyginamas su tikėtinu varžovų diapazonu pagal jų veiksmus.
 * Tai apytikslis vertinimas: tikrų kortų jis nenaudoja, todėl sėkmė įvertinimo nekeičia.
 */
export function review(p: Played, r: Rng, fmt: (chips: number) => string, iters = 5000): Decision[] {
  const out: Decision[] = [], st = steps(p), q = (x: number) => Math.round(x * 100);
  p.moves.forEach((move, k) => {
    if (move[0] !== p.me) return;
    const { hand: h, board } = st[k], o = options(h), v = viesa(h, board, p.seen), i = p.me, hole = p.holes[i];
    const opps = h.folded.flatMap((f, j) => (f || j === i ? [] : [j])), cap = h.put[i] + o.toCall, pot = h.put.reduce((a, b) => a + Math.min(b, cap), 0), need = o.toCall / (pot + o.toCall); // varžovo perteklius, kurio atsakyti neturi iš ko, grįžta jam
    const eq = equity(hole, board, opps.map((j) => rangeOf(v, j)), iters, r), pc = pctHand(hole), raised = h.log.some((l) => l.raise && l.street === 0);
    // Kiek iš tos tikimybės realiai pavyksta realizuoti, kai dar bus lažybų
    const real = [pc < 0.25 ? 0.95 : 0.78, 0.9, 0.95, 1][h.street], S = STREET[h.street], call = eq * (pot + o.toCall) - o.toCall;
    let level: Decision['level'] = 'ok', loss = 0, text: Text, code: Leak | null = null;
    const nums: Text = [`reikėjo ${q(need)} %, turėjai apie ${q(eq)} %`, `you needed ${q(need)}%, you had about ${q(eq)}%`];
    let behind = 0; for (let a = 1; a < p.n; a++) { const j = (i + a) % p.n; if (j === h.sbSeat) break; if (!h.folded[j]) behind++; }
    if (i === h.sbSeat || i === h.bbSeat) behind = 0;
    const live = p.start.filter((x) => x > 0).length, wide = live === 2 ? 0.85 : [0.5, 0.36, 0.28, 0.22, 0.19, 0.17, 0.16][Math.min(6, behind)], weaker = q(1 - pc);
    if (h.street === 0 && !raised && i !== h.bbSeat) {
      if (move[1] === 'fold') { if (pc < wide * 0.55) { level = 'note'; code = 'open'; text = [`${S[0]} numetei ranką, stipresnę už ${weaker} % kitų: iš šios vietos ją verta kelti.`, `${S[1]} you folded a hand stronger than ${weaker}% of the others: it is worth raising from this seat.`]; } else text = [`${S[0]} numetei: iš šios vietos teisingai.`, `${S[1]} you folded: correct from this seat.`]; }
      else if (pc > wide * 1.45) { level = 'bad'; code = 'entry'; loss = Math.min(h.bb, (pc - wide) * 1.2 * h.bb); text = [`${S[0]} įėjai į banką su ranka, kuri stipresnė tik už ${weaker} % kitų: iš šios vietos ją verta mesti.`, `${S[1]} you entered with a hand stronger than only ${weaker}% of the others: fold it from this seat.`]; }
      else if (move[1] === 'call') { level = 'note'; code = 'limp'; text = [`${S[0]} tik atsakei: jei ranka verta žaisti, geriau pačiam kelti.`, `${S[1]} you only called: if the hand is worth playing, raise it yourself.`]; }
      else text = [`${S[0]} kėlei iki ${fmt(move[2]!)}: gera ranka šiai vietai.`, `${S[1]} you raised to ${fmt(move[2]!)}: a good hand for this seat.`];
    } else if (move[1] === 'call') {
      const base: Text = [`${S[0]} mokėjai ${fmt(o.toCall)} į ${fmt(pot)} banką: ${nums[0]}.`, `${S[1]} you paid ${fmt(o.toCall)} into a pot of ${fmt(pot)}: ${nums[1]}.`];
      text = base; if (eq < need - 0.04) { level = 'bad'; code = h.street === 3 ? 'catch' : 'call'; loss = -call; }
    } else if (move[1] === 'fold') {
      if (eq * real > need + 0.05 && call > 0) { level = 'bad'; code = 'fold'; loss = eq * real * (pot + o.toCall) - o.toCall; text = [`${S[0]} numetei prieš ${fmt(o.toCall)} į ${fmt(pot)} banką, nors ${nums[0]}.`, `${S[1]} you folded to ${fmt(o.toCall)} into ${fmt(pot)}, although ${nums[1]}.`]; }
      else text = [`${S[0]} numetei: ${nums[0]}.`, `${S[1]} you folded: ${nums[1]}.`];
    } else if (move[1] === 'raiseTo') {
      const paid = move[2]! - h.bet[i], be = paid / (paid + pot), rel = eq * (opps.length + 1);
      if (rel >= 1.1) text = [`${S[0]} statei ${fmt(paid)} į ${fmt(pot)} banką turėdamas apie ${q(eq)} %: statai dėl vertės, kad mokėtų silpnesni.`, `${S[1]} you bet ${fmt(paid)} into ${fmt(pot)} with about ${q(eq)}%: a value bet, one that weaker hands will pay.`];
      else { text = [`${S[0]} statei ${fmt(paid)} į ${fmt(pot)} banką turėdamas apie ${q(eq)} %: blefas atsiperka, jei visi meta bent ${q(be)} % kartų.`, `${S[1]} you bet ${fmt(paid)} into ${fmt(pot)} with about ${q(eq)}%: the bluff pays if everyone folds at least ${q(be)}% of the time.`]; if (rel < 0.7 && be > 0.45) { level = 'note'; code = 'bluff'; } }
    } else {
      const rel = eq * (opps.length + 1);
      if (h.street > 0 && rel > 1.45) { level = 'note'; code = 'value'; text = [`${S[0]} nestatei, nors turėjai apie ${q(eq)} %: silpnesnės rankos būtų mokėjusios.`, `${S[1]} you checked with about ${q(eq)}%: weaker hands would have paid.`]; }
      else text = [`${S[0]} nestatei turėdamas apie ${q(eq)} %.`, `${S[1]} you checked with about ${q(eq)}%.`];
    }
    out.push({ index: k, street: h.street, pot, toCall: o.toCall, need, eq, move, loss: Math.max(0, loss), level, text: text!, code });
  });
  return out;
}
/** Vienas sakinys visai rankai: didžiausia klaida arba patvirtinimas, kad jos nėra. */
export function verdict(d: readonly Decision[], bb: number, num: (x: number) => string): Text {
  const w = [...d].filter((x) => x.level === 'bad').sort((a, b) => b.loss - a.loss)[0];
  if (w) return [`${w.text[0]} Kaina – apie ${num(w.loss / bb)} didžiojo blindo.`, `${w.text[1]} Cost: about ${num(w.loss / bb)} big blinds.`];
  const n = d.find((x) => x.level === 'note'); if (n) return n.text;
  return d.length ? ['Didelių klaidų šioje rankoje nematyti.', 'No large mistakes in this hand.'] : ['Šioje rankoje sprendimų nedarei.', 'You had no decisions in this hand.'];
}
/** Tikros visų nepasidavusiųjų tikimybės tuo metu (atkūrimui). */
export function trueEquity(p: Played, s: Step, r: Rng): (number | null)[] {
  const live = s.hand.folded.flatMap((f, i) => (f ? [] : [i])), e = live.length > 1 ? showdownEquity(live.map((i) => p.holes[i]), s.board, r, p.variant === 'omaha' ? 3000 : 6000) : [1];
  return s.hand.folded.map((f, i) => (f ? null : e[live.indexOf(i)]));
}
