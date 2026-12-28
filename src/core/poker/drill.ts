import type { Text } from '../game';
import type { Rng } from '../sg1';
import { connects, equity, exactEquity, pctOf } from './equity';
import { evalCards } from './eval';

export type DrillType = 'vieta' | 'sansai' | 'tesinys' | 'blefas' | 'trumpas';
export const DRILLS: { id: DrillType; name: Text; about: Text }[] = [
  { id: 'vieta', name: ['Ranka ir vieta', 'Hand and seat'], about: ['ar verta įeiti į banką iš šios vietos', 'whether to enter the pot from this seat'] },
  { id: 'sansai', name: ['Banko šansai', 'Pot odds'], about: ['ar tikimybė laimėti verta atsakymo kainos', 'whether your chance of winning is worth the price of a call'] },
  { id: 'tesinys', name: ['Statymas tęsinyje', 'Continuation bet'], about: ['ar statyti toliau, kai varžovas praleido', 'whether to keep betting after a check'] },
  { id: 'blefas', name: ['Blefo gaudymas', 'Catching a bluff'], about: ['ar atsakyti į paskutinį statymą', 'whether to call the last bet'] },
  { id: 'trumpas', name: ['Trumpas stekas', 'Short stack'], about: ['statyti viską ar mesti, kai liko mažai', 'all in or fold when few chips are left'] },
];
export interface Drill { type: DrillType; seed: number; hero: number[]; board: number[]; villain?: number[]; spot: Text; pot: string; options: { id: string; label: Text }[]; best: string; why: Text; /** kiek sprendimai skiriasi: lygiui nustatyti */ gap: number; nums: Record<string, number> }

/** Mažas pastovus generatorius: ta pati sėkla visada duoda tą pačią situaciją (tai mokymasis, ne statymas). */
export const seeded = (seed: number): Rng => { let a = (seed * 0x9e3779b1) >>> 0; return { next() { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; } } as Rng; };
const pc = (x: number) => Math.round(x * 100), f1 = (x: number, d = 1) => { const s = (Math.abs(x) < 0.05 ? 0 : x).toFixed(d).replace(/\.0+$/, ''); return s; }, lt = (s: string) => s.replace('.', ',').replace('-', '−');
const deck = (r: Rng, not: readonly number[] = []) => { const a = Array.from({ length: 52 }, (_, i) => i).filter((c) => !not.includes(c)); return () => a.splice((r.next() * a.length) | 0, 1)[0]; };
const combos = (used: readonly number[], ok: (a: number, b: number) => boolean) => { const out: [number, number][] = [], u = new Set(used); for (let a = 0; a < 52; a++) if (!u.has(a)) for (let b = a + 1; b < 52; b++) if (!u.has(b) && ok(a, b)) out.push([a, b]); return out; };
const FOLD = { id: 'fold', label: ['Mesti', 'Fold'] as Text }, CALL = { id: 'call', label: ['Atsakyti', 'Call'] as Text };

const SEATS: [Text, number][] = [[['pirmas po blindų', 'first after the blinds'], 0.22], [['antras po blindų', 'second after the blinds'], 0.28], [['prieš mygtuką', 'right before the button'], 0.36], [['mygtukas', 'the button'], 0.5]];
/** Kokia dalis stipriausių rankų atsako į „viskas“ iš mažojo blindo (apytiksliai, pagal pusiausvyros lenteles dviem). */
const CALLS: Record<number, number> = { 4: 0.63, 5: 0.58, 6: 0.52, 7: 0.47, 8: 0.43, 9: 0.4, 10: 0.37, 12: 0.32 };

function make(type: DrillType, seed: number): Drill | null {
  const r = seeded(seed), d = deck(r), hero = [d(), d()], p = pctOf(hero[0], hero[1]), base = { type, seed, hero, board: [] as number[] };
  if (type === 'vieta') {
    const [seat, wide] = SEATS[(r.next() * 4) | 0], best = p <= wide ? 'raise' : 'fold', gap = Math.abs(Math.log(p / wide)); if (p > 0.8 || gap < 0.12) return null;
    return { ...base, spot: [`6 žaidėjai, tavo vieta – ${seat[0]}. Visi prieš tave metė.`, `6 players, your seat is ${seat[1]}. Everyone before you folded.`], pot: '1,5 bb', options: [FOLD, { id: 'raise', label: ['Kelti', 'Raise'] }], best, gap, nums: { top: p, wide },
      why: best === 'raise' ? [`Tavo ranka patenka tarp ${Math.max(1, pc(p))} % stipriausių, o iš šios vietos verta žaisti su ${pc(wide)} %.`, `Your hand is in the top ${Math.max(1, pc(p))}%, and from this seat the top ${pc(wide)}% is worth playing.`] : [`Iš šios vietos verta žaisti tik su ${pc(wide)} % stipriausių rankų, o tavo – tik tarp ${pc(p)} %. Po tavęs dar veiks kiti.`, `From this seat only the top ${pc(wide)}% is worth playing; yours is only in the top ${pc(p)}%. Others still act after you.`] };
  }
  if (type === 'sansai') {
    const villain = [d(), d()], board = [d(), d(), d(), ...(r.next() < 0.7 ? [d()] : [])], pot = 20 * (2 + ((r.next() * 8) | 0)), k = [1 / 3, 0.5, 2 / 3, 1, 1.5][(r.next() * 5) | 0], call = Math.round((pot * k) / 5) * 5, x = exactEquity([hero, villain], board), eq = x.equity[0], need = call / (pot + 2 * call), gap = Math.abs(eq - need);
    if (eq < 0.05 || eq > 0.62 || gap < 0.03) return null; const best = eq > need ? 'call' : 'fold', left = 52 - 4 - board.length, W = Math.round(x.win[0] * left), D = Math.round(x.tie[0] * left);
    return { ...base, board, villain, spot: [`Banke buvo ${pot}, varžovas stato viską – ${call} – ir parodo kortas. Atsakyti kainuoja ${call}.`, `The pot was ${pot}; your opponent goes all in for ${call} and shows the cards. Calling costs ${call}.`], pot: String(pot + call), options: [FOLD, CALL], best, gap, nums: { eq, need, pot, call },
      why: [`Moki ${call}, o banke tada bus ${pot + 2 * call}: reikia bent ${pc(need)} %. ${board.length === 4 ? `Laimėtum su ${W} iš ${left} likusių kortų${D ? `, su ${D} bankas dalijamas` : ''}, tai ` : 'Iki galo atvertus lentą laimi '}${pc(eq)} %. ${best === 'call' ? 'Kaina gera.' : 'Per brangu.'}`, `You pay ${call} and the pot becomes ${pot + 2 * call}: you need at least ${pc(need)}%. ${board.length === 4 ? `${W} of the ${left} remaining cards win${D ? ` and ${D} split the pot` : ''}, which is ` : 'With both cards to come you win '}${pc(eq)}%. ${best === 'call' ? 'The price is right.' : 'Too expensive.'}`] };
  }
  if (type === 'tesinys') {
    if (p > 0.3) return null; const board = [d(), d(), d()], P = 60, bet = 30, used = [...hero, ...board], all = combos(used, (a, b) => { const q = pctOf(a, b); return q > 0.04 && q <= 0.36; }), stay = all.filter(([a, b]) => connects(a, b, board)), f = 1 - stay.length / all.length; if (stay.length < 20) return null;
    const avg = (l: [number, number][]) => { let w = 0, n = 0; const N = 6000; for (let t = 0; t < N; t++) { const v = l[(r.next() * l.length) | 0], b = [...board]; while (b.length < 5) { const c = (r.next() * 52) | 0; if (!used.includes(c) && !v.includes(c) && !b.includes(c)) b.push(c); } const x = evalCards([...hero, ...b]), y = evalCards([...v, ...b]); w += x > y ? 1 : x === y ? 0.5 : 0; n++; } return w / n; };
    const eC = avg(stay), eA = avg(all), eb = f * P + (1 - f) * (eC * (P + 2 * bet) - bet), ec = eA * P, gap = Math.abs(eb - ec) / P; if (gap < 0.05) return null; const best = eb > ec ? 'bet' : 'check';
    return { ...base, board, spot: [`Prieš flopą kėlei, vienas varžovas atsakė. Dabar jis nestato. Banke ${P}. Statyti ${bet}?`, `You raised before the flop and one player called. Now they check. The pot is ${P}. Bet ${bet}?`], pot: String(P), options: [{ id: 'check', label: ['Nestatyti', 'Check'] }, { id: 'bet', label: [`Statyti ${bet}`, `Bet ${bet}`] }], best, gap, nums: { f, eC, eA, eb, ec },
      why: [`Apie ${pc(f)} % kartų varžovas su šia lenta nieko neturi ir meta. Vidutinė vertė žetonais: statant ${lt(f1(eb, 0))}, nestatant ${lt(f1(ec, 0))}.${best === 'bet' ? ' Užtenka jo metimų.' : ' Geriau ranką parodyti pigiai.'}`, `About ${pc(f)}% of the time your opponent has nothing on this board and folds. Betting is worth ${f1(eb, 0)} chips on average, checking ${f1(ec, 0)}.${best === 'bet' ? ' That many folds are enough.' : ' Better to compare cards cheaply.'}`] };
  }
  if (type === 'blefas') {
    const board = [d(), d(), d(), d(), d()], mine = evalCards([...hero, ...board]); if (mine >> 20 !== 1 || evalCards(board) >> 20 !== 0) return null;
    const used = [...hero, ...board], style = [['Uola', 'Rock', 0.2], ['Tvarkingas', 'Steady', 0.55], ['Audra', 'Storm', 1]][(r.next() * 3) | 0] as [string, string, number], turn = board.slice(0, 4), in_ = combos(used, (a, b) => pctOf(a, b) <= 0.45);
    let V = 0, B = 0; for (const [a, b] of in_) { const s = evalCards([a, b, ...board]); if (s >> 20 >= 2 && s > mine) V++; else if (s >> 20 === 0 && connects(a, b, turn)) B++; } if (V < 6 || B < 6) return null;
    const P = 100, k = [0.33, 0.5, 0.75, 1][(r.next() * 4) | 0], bet = Math.round(P * k), need = bet / (P + 2 * bet), eq = (B * style[2]) / (V + B * style[2]), gap = Math.abs(eq - need); if (gap < 0.03) return null; const best = eq > need ? 'call' : 'fold', bl = Math.round(B * style[2]);
    return { ...base, board, spot: [`Paskutinė korta atversta. „${style[0]}“ stato ${bet} į ${P} banką. Turi porą.`, `The last card is out. “${style[1]}” bets ${bet} into a pot of ${P}. You hold a pair.`], pot: String(P + bet), options: [FOLD, CALL], best, gap, nums: { V, B, share: style[2], eq, need },
      why: [`Geresnių derinių (dvi poros ir daugiau), su kuriais „${style[0]}“ taip stato, yra ${V}, nieko nesurinkusių, kurie blefuoja, – apie ${bl}. Vadinasi, blefuoja ${pc(eq)} % kartų. Atsakyti verta nuo ${pc(need)} %.`, `“${style[1]}” bets this way with ${V} better combinations (two pair or more) and about ${bl} that missed and are bluffing: a bluff ${pc(eq)}% of the time. Calling is worth it from ${pc(need)}%.`] };
  }
  const S = [4, 5, 6, 7, 8, 9, 10, 12][(r.next() * 8) | 0], c = CALLS[S], all = combos(hero, () => true), yes = all.filter(([a, b]) => pctOf(a, b) <= c).length / all.length, eq = equity(hero, [], [{ from: 0, to: c, made: 0 }], 20000, r), ev = (1 - yes) * 1.5 + yes * (eq * 2 * S - (S - 0.5)), gap = ev > 0 ? ev : -2.5 * ev; if (Math.abs(ev) < 0.12) return null; const best = ev > 0 ? 'all' : 'fold';
  return { ...base, spot: [`Visi metė, esi mažasis blindas. Tau ir didžiajam blindui liko po ${S} ${S < 10 ? 'blindus' : 'blindų'}.`, `Everyone folded and you are the small blind. You and the big blind have ${S} blinds each.`], pot: '1,5 bb', options: [FOLD, { id: 'all', label: ['Viskas', 'All in'] }], best, gap, nums: { S, c, yes, eq, ev },
    why: [`Didysis blindas atsako maždaug su ${pc(yes)} % rankų, tada laimi ${pc(eq)} %. „Viskas“ vidutiniškai ${ev > 0 ? 'duoda' : 'kainuoja'} ${lt(f1(Math.abs(ev), 2))} blindo, palyginti su metimu.`, `The big blind calls with about ${pc(yes)}% of hands, and then you win ${pc(eq)}%. All in ${ev > 0 ? 'gains' : 'costs'} ${f1(Math.abs(ev), 2)} blinds on average compared with folding.`] };
}
export const drill = make;
/** Lygiai pagal tai, kiek skiriasi teisingas ir klaidingas sprendimas: 1 – akivaizdu, 3 – ties riba. */
const CUT: Record<DrillType, [number, number]> = { vieta: [0.75, 0.35], sansai: [0.18, 0.09], tesinys: [0.3, 0.14], blefas: [0.2, 0.1], trumpas: [1, 0.4] };
export const levelOfDrill = (d: Drill): 1 | 2 | 3 => (d.gap >= CUT[d.type][0] ? 1 : d.gap >= CUT[d.type][1] ? 2 : 3);
