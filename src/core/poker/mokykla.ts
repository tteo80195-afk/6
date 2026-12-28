import type { Text } from '../game';
import { decide, styleOf, viesa } from './bots';
import { seeded } from './drill';
import { STREET_CARDS, apply, deal, options, settle, type ActKind, type Hand, type Result } from './engine';
import { pctOf, showdownEquity } from './equity';
import { CATS, evalCards, pr } from './eval';
import { VELIAU } from './mokinys';

/** Mokyklos ranka: žmogus (vieta 0) prieš vieną botą. Žetonai čia ne kreditai, todėl nei piniginės, nei sėklų šis failas nežino. */
export const ME = 0, BOT = 1, START = 1000, SB = 10, BB = 20, HANDS = 5, SEEDS = 65536;
export type Move = [kind: ActKind, to: number];
export interface Live { l: number; k: number; seed: number; moves: Move[]; net: number[] }
export interface Cards { me: number[]; bot: number[]; board: number[] }

/** Botai pagal pamoką: pradžioje toks, kuris dažnai atsako (matosi daugiau kortų), vėliau – kuris stato ir meta. */
export const BOTS = ['klijuotojas', 'klijuotojas', 'klijuotojas', 'klijuotojas', 'klijuotojas', 'klijuotojas', 'klijuotojas', 'spaudejas', 'spaudejas', 'tvarkingas'];
/** Kurios iš penkių rankų stiprios (1), kad tvarkos nebūtų galima atspėti. */
const MIX = ['10110', '01101', '11010', '10101', '01011', '10011'], OWN = [1, 2, 1, 0, 2];
export const strong = (seed: number, k: number) => MIX[seed % MIX.length][k] === '1';

const cat = (c: readonly number[]) => evalCards(c) >> 20;
/** Kortos, kurios viena užbaigia bent eilę ar spalvą, kai jos dar nėra. */
export function outsOf(hole: readonly number[], board: readonly number[], to = 4): number[] {
  const have = [...hole, ...board]; if (cat(have) >= to) return [];
  return Array.from({ length: 52 }, (_, c) => c).filter((c) => !have.includes(c) && cat([...have, c]) >= to);
}
/** Kiek mažiausiai savų kortų reikia geriausiam penketui (bendrų turi užtekti likusioms). */
export function ownUsed(hole: readonly number[], board: readonly number[]): number {
  const best = evalCards([...hole, ...board]);
  if (board.length >= 5 && evalCards(board) === best) return 0;
  return board.length >= 4 && hole.some((c) => evalCards([c, ...board]) === best) ? 1 : 2;
}
/** Tikimybė sulaukti bent vienos iš n tinkamų kortų, kai atversiamos dar `more` iš `left`. */
export const hit = (n: number, left: number, more: number) => { let miss = 1; for (let i = 0; i < more; i++) miss *= (left - i - n) / (left - i); return 1 - miss; };

/** Ar išdalytos kortos tinka pamokos temai. */
export function suits(l: number, k: number, seed: number, { me, bot, board }: Cards): boolean {
  const p = pctOf(me[0], me[1]), q = pctOf(bot[0], bot[1]), flop = board.slice(0, 3), s = strong(seed, k); if (q > 0.6) return false;
  if (l === 3) return s ? p < 0.25 : p > 0.8;
  if (p > 0.6) return false;
  const a = cat([...me, ...board]), b = cat([...bot, ...board]);
  if (l === 0) return a !== b && a > 0;
  if (l === 5) return a > 0 && ownUsed(me, board) === OWN[k];
  if (l === 6 || l === 7) { const n = outsOf(me, flop).length; return n >= 8 && n <= 15 && (l === 6 || cat([...bot, ...flop]) > 0); }
  const x = cat([...me, ...flop]), y = cat([...bot, ...flop]);
  if (l === 8) return s ? x > 0 && evalCards([...me, ...flop]) > evalCards([...bot, ...flop]) : x === 0 && y > 0 && outsOf(me, flop).length < 4;
  if (l === 9) return s ? x > 1 : a === 0 && y === 0;
  return true;
}
const base = (v: Pick<Live, 'seed' | 'k'>) => v.seed * 8 + v.k;
/** Kortos priklauso tik nuo pamokos, rankos numerio ir mokyklos sėklos: perkrovus lieka tos pačios. */
export function cardsOf(l: number, k: number, seed: number): Cards {
  const r = seeded(base({ seed, k })), a = Array.from({ length: 52 }, (_, i) => i); let c: Cards;
  for (let t = 0; ; t++) {
    for (let i = 0; i < 9; i++) { const j = i + ((r.next() * (52 - i)) | 0), x = a[i]; a[i] = a[j]; a[j] = x; }
    c = { me: a.slice(0, 2), bot: a.slice(2, 4), board: a.slice(4, 9) };
    if (t > 20000 || suits(l, k, seed, c)) return c;
  }
}
/** Ką žmogus matė prieš savo sprendimą. */
export interface Choice { street: number; toCall: number; pot: number; kind: ActKind; paid: number; later: boolean }
export interface State { hand: Hand; cards: Cards; board: number[]; mine: Choice[] }
export function stateOf(v: Live): State {
  const cards = cardsOf(v.l, v.k, v.seed), hand = deal({ stacks: [START, START], button: v.k % 2, sb: SB, bb: BB }), mine: Choice[] = [];
  for (const [kind, to] of v.moves) {
    const seat = hand.toAct, c = seat === ME && { street: hand.street, toCall: options(hand).toCall, pot: hand.put[0] + hand.put[1], kind, later: laterOf(hand, options(hand).toCall) };
    apply(hand, kind === 'raiseTo' ? { seat, kind, to } : { seat, kind }); if (c) mine.push({ ...c, paid: hand.log[hand.log.length - 1].paid });
  }
  const n = hand.over && !hand.folded[0] && !hand.folded[1] ? 5 : STREET_CARDS[hand.street];
  return { hand, cards, board: cards.board.slice(0, n), mine };
}
/** Boto ėjimas. Jis gauna tik viešą stalo būseną ir savo kortas. */
export function botMove(v: Live, s = stateOf(v)): Move {
  const a = decide(viesa(s.hand, s.board), s.cards.bot, styleOf(BOTS[v.l]), seeded(524288 + ((base(v) * 13 + v.moves.length) % 524288)));
  return [a.kind, a.to ?? 0];
}
export const newLive = (l: number, seed: number): Live => ({ l, k: 0, seed, moves: [], net: [] });
/** Įrašas iš naršyklės saugyklos priimamas tik tada, kai jį galima atkurti pagal taisykles. */
export function validLive(v: Live | null): boolean {
  if (v === null) return true;
  const int = (x: unknown, n: number) => Number.isInteger(x) && (x as number) >= 0 && (x as number) < n;
  try { return int(v.l, 10) && int(v.k, HANDS) && int(v.seed, SEEDS) && v.net.length === v.k && v.net.every((x) => Number.isInteger(x) && Math.abs(x) <= START) && !!stateOf(v); } catch { return false; }
}
export interface End extends State { result: Result; net: number; coach: Text }
export function finish(v: Live): End {
  const s = stateOf(v), full = s.cards.board, result = settle(s.hand, [evalCards([...s.cards.me, ...full]), evalCards([...s.cards.bot, ...full])]);
  return { ...s, result, net: result.stacks[ME] - START, coach: coach(v, s, result) };
}

/** Tikimybė laimėti, kai abiejų kortos žinomos: nuo flopo tiksli, prieš flopą – iš daugelio bandymų. */
export const chance = (c: Cards, street: number) => showdownEquity([c.me, c.bot], c.board.slice(0, STREET_CARDS[street]), seeded(7), 20000)[0];
export const priceOf = (c: Pick<Choice, 'toCall' | 'pot'>) => c.toCall / (c.pot + c.toCall);
/** Laukiama kortos: savo rankos dar nėra, bet eilei ar spalvai trūksta vienos. Grąžina tinkamų kortų skaičių arba 0. */
export const waiting = (me: readonly number[], board: readonly number[]) => (board.length < 3 || board.length > 4 || cat([...me, ...board]) > (cat(board)) ? 0 : outsOf(me, board).length);
/** 8 pamokos taisyklė: laukiant kortos ir abiem dar turint žetonų užtenka dviejų trečdalių kainos, kitaip reikia visos. */
export const needOf = (c: Pick<Choice, 'toCall' | 'pot' | 'later'>, outs: number) => priceOf(c) * (outs && c.later ? VELIAU : 1);
/** Ar atsakius abiem dar liks žetonų vėlesniems statymams. */
export const laterOf = (h: Hand, toCall: number) => h.street > 0 && h.street < 3 && toCall < h.stacks[ME] && h.stacks[BOT] > 0;

const ranks = (h: readonly number[]) => [...h].sort((a, b) => pr(b) - pr(a)).map((c) => ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'][pr(c)]).join(' ');
/** Du procentai šalia: kai suapvalinti sutampa, rodoma dešimtoji dalis. */
function two(x: number, y: number): [Text, Text] {
  const same = Math.round(x * 100) === Math.round(y * 100), f = (z: number): Text => { const t = same ? (z * 100).toFixed(1) : z > 0 && z < 0.005 ? '<1' : String(Math.round(z * 100)); return [t.replace('.', ',') + ' %', t + '%']; };
  return [f(x), f(y)];
}
const one = (x: number) => two(x, -1)[0];
const AT: Text[] = [['prieš flopą', 'before the flop'], ['flope', 'on the flop'], ['turne', 'on the turn'], ['riveryje', 'on the river']];
const t = (lt: string, en: string): Text => [lt, en];

/** Vienintelė kiekvienos pamokos taisyklė: ta pati ekrane ir imituojamo mokinio (mokinys.ts) žaidime. */
export const LESSON_RULES: readonly Text[] = [
  ['Lygink kombinacijas pagal retumą: kuo retesnė, tuo stipresnė. Kai jos vienodos, lemia aukštesnė korta.', 'Compare hands by how rare they are: the rarer, the stronger. When they are the same kind, the higher card decides.'],
  ['Prieš kiekvieną etapą (flopą, turną, riverį) spręsk iš naujo: laimi stipresnis penketas arba vienintelis nemetęs.', 'Decide afresh at every stage (flop, turn, river): the stronger five cards win, or the only player who has not folded.'],
  ['Kol mokėti nereikia, nemesk. Jei žaidi, kelk iki trijų didžiųjų blindų ir pridėk po vieną už kiekvieną, kuris prieš tave tik atsakė.', 'Never fold while it is free to stay. If you play, raise to three big blinds, plus one for each player who has just called before you.'],
  ['Prie pilno stalo žaisk bet kurią porą, dvi kortas nuo 10 aukštyn ir tūzą su tos pačios rūšies korta. Gretimas tos pačios rūšies kortas (nuo 8 7) – tik kai sprendi vienas paskutinių. Kitas mesk.', 'At a full table play any pair, two cards both ten or higher, and an ace with a card of its suit. Play suited neighbours (from 8 7 up) only when you act among the last. Fold the rest.'],
  ['Kai sprendi vienas pirmųjų, žaisk tik poras nuo 7, A K, A Q, o A J ir K Q – tik tos pačios rūšies.', 'When you act among the first, play only pairs from 7 up, A K, A Q, and A J or K Q of one suit.'],
  ['Rask penkias geriausias kortas, tada pažiūrėk, kas stipresnio galėtų būti pas varžovą. Ant stalo gulinti pora priklauso visiems.', 'Find the best five cards, then look for what stronger hand the opponent could have. A pair on the table belongs to everyone.'],
  ['Šansas procentais: tinkamos kortos × 2, kai liko viena korta, ir × 4, kai liko dvi ir daugiau mokėti nereikės.', 'Your chance in per cent: outs × 2 with one card to come, × 4 with two to come and nothing more to pay.'],
  ['Kaina = kiek moki ÷ (bankas + kiek moki). Laukdamas kortos atsakyk, kai šansas ne mažesnis už kainą. Jei abu dar turite žetonų, užtenka dviejų trečdalių kainos.', 'Price = your call ÷ (the pot + your call). When waiting for a card, call if your chance is at least the price. If you both still have chips, two thirds of the price is enough.'],
  ['Su viena pora, žemesne už aukščiausią, mesk, kai botas stato pusę banko ar daugiau. Kas jau įdėta, neskaičiuok.', 'With one pair below top pair, fold to a bet of half the pot or more. Ignore what you have already put in.'],
  ['Su aukščiausia pora ar geresne ranka statyk apie du trečdalius banko. Neblefuok prieš tą, kuris visada atsako.', 'With top pair or better, bet about two thirds of the pot. Never bluff someone who always calls.'],
];

/** Šansas pagal 7 pamoką: × 2, o kai liko dvi kortos ir daugiau mokėti nereikės – × 4. */
export const ruleChance = (d: Pick<Choice, 'street' | 'later'>, outs: number) => (outs * (d.street === 1 && !d.later ? 4 : 2)) / 100;
function drawSay(d: Choice, outs: number): Text {
  const E = ruleChance(d, outs), N = needOf(d, outs), [e, n] = two(E, N), full = one(priceOf(d)), ok = E >= N, did = d.kind === 'fold' ? t('metei', 'folded') : d.kind === 'call' ? t('atsakei', 'called') : t('kėlei', 'raised'), at = AT[d.street];
  return t(`Tau ${at[0]} trūko vienos kortos: tinkamos ${outs}, šansas apie ${e[0]}. Kaina buvo ${d.toCall} iš ${d.pot + d.toCall}, tai ${full[0]}${d.later ? `, o abiem dar turint žetonų užteko ${n[0]}` : ''}. Atsakyti ${ok ? 'buvo verta' : 'buvo per brangu'}, o tu ${did[0]}.`, `You were one card short ${at[1]}: ${outs} outs, about a ${e[1]} chance. The price was ${d.toCall} out of ${d.pot + d.toCall}, or ${full[1]}${d.later ? `; with chips left on both sides ${n[1]} was enough` : ''}. Calling was ${ok ? 'worth it' : 'too expensive'}, and you ${did[1]}.`);
}

/** Vienas sakinys ar du apie pamokos temą. Viskas suskaičiuota iš šios rankos kortų ir veiksmų. */
export function coach(v: Live, s: State, r: Result): Text {
  const { hand: h, cards: c, board: b, mine } = s, showdown = !h.folded[ME] && !h.folded[BOT], quit = h.folded[ME], put = h.put[ME] - r.refund[ME], pot = r.pots.reduce((a, x) => a + x.amount, 0);
  const name = (hole: readonly number[]) => CATS[cat([...hole, ...b])], won = r.stacks[ME] - START;
  switch (v.l) {
    case 0: {
      if (b.length < 3) return t('Ranka baigėsi dar prieš bendras kortas, todėl kombinacijų lyginti neteko: bankas atiteko tam, kas nemetė.', 'The hand ended before any shared cards, so no hands were compared: the pot went to the player who did not fold.');
      const x = evalCards([...c.me, ...b]), y = evalCards([...c.bot, ...b]), A = name(c.me), B = name(c.bot), same = A === B, who = x === y ? t('Rankos visiškai lygios.', 'The two hands are exactly equal.') : same ? (x > y ? t('Kombinacija ta pati, bet tavo kortos aukštesnės.', 'Same kind of hand, but your cards are higher.') : t('Kombinacija ta pati, bet boto kortos aukštesnės.', 'Same kind of hand, but the bot’s cards are higher.')) : x > y ? t('Tavo stipresnė.', 'Yours is stronger.') : t('Boto stipresnė.', 'The bot’s is stronger.');
      return t(`Tavo kombinacija – ${A[0]}, boto – ${B[0]}. ${who[0]}${showdown ? '' : quit ? ' Bankas vis tiek boto, nes metei.' : ' Bankas tavo ir taip, nes botas metė.'}`, `Your hand: ${A[1]}. The bot’s: ${B[1]}. ${who[1]}${showdown ? '' : quit ? ' The pot goes to the bot anyway because you folded.' : ' The pot is yours either way because the bot folded.'}`);
    }
    case 1: {
      const n = showdown ? 4 : h.street + 1, how = showdown ? t('atvėrus visas kortas', 'with all cards shown') : quit ? t('tau metus kortas', 'when you folded') : t('botui metus kortas', 'when the bot folded');
      return t(`Ranka praėjo ${n} iš 4 etapų ir baigėsi ${how[0]}. Banke buvo ${pot}.`, `The hand went through ${n} of 4 stages and ended ${how[1]}. The pot was ${pot}.`);
    }
    case 2: {
      const n = (k: ActKind) => mine.filter((x) => x.kind === k).length, blind = h.button === ME ? SB : BB, list = ([['check', 'nestatei', 'checked'], ['call', 'atsakei', 'called'], ['raiseTo', 'statei ar kėlei', 'bet or raised'], ['fold', 'metei', 'folded']] as const).filter(([k]) => n(k)), x = (k: ActKind) => n(k);
      if (!list.length) return t(`Tau spręsti neteko: botas metė pirmas. Įdėjai tik privalomą statymą, ${blind}.`, `You had no decision to make: the bot folded first. You only put in the forced bet, ${blind}.`);
      return t(`Tavo sprendimai: ${list.map(([k, w]) => `${w} ${x(k)}×`).join(', ')}. Su privalomu statymu ši ranka tau kainavo ${put}${won > 0 ? `, o iš banko pasiėmei ${put + won}` : won === 0 ? ' ir tiek pat grįžo' : ''}.`, `Your decisions: ${list.map(([k, , w]) => `${w} ${x(k)}×`).join(', ')}. Including the forced bet, this hand cost you ${put}${won > 0 ? `, and you took ${put + won} from the pot` : won === 0 ? ', and the same amount came back' : ''}.`);
    }
    case 3: {
      const p = pctOf(c.me[0], c.me[1]), n = Math.max(1, Math.ceil(p * 100)), pre = mine.filter((x) => x.street === 0), out = pre.find((x) => x.kind === 'fold'), paid = pre.some((x) => x.paid > 0), good = p < 0.5, head = t(`Tavo pradinės kortos ${ranks(c.me)} patenka tarp ${n} % stipriausių.`, `Your starting cards ${ranks(c.me)} are in the top ${n}%.`);
      const say = !pre.length ? t('Botas metė pirmas, todėl rinktis neteko.', 'The bot folded first, so you had nothing to decide.') : out ? (good ? (out.toCall <= 3 * BB ? t('Prieš vieną varžovą tokias verta žaisti.', 'Against one opponent these are worth playing.') : t(`Jos geros, bet ${out.toCall} žetonų – didelė kaina, todėl mesti irgi galima.`, `They are good, but ${out.toCall} chips is a high price, so folding is fine too.`)) : t('Mesti buvo pagrįsta.', 'Folding made sense.')) : good ? t('Žaisti buvo verta.', 'Playing them was right.') : paid ? t('Dėti žetonų su tokiomis dažniausiai neverta, kad ir kaip baigėsi ši ranka.', 'Putting chips in with these is usually a mistake, however this hand ended.') : t('Flopą pamatei nemokamai, todėl mesti nebuvo ko.', 'You saw the flop for free, so there was no reason to fold.');
      return t(head[0] + ' ' + say[0], head[1] + ' ' + say[1]);
    }
    case 4: {
      const last = h.button === ME, post = mine.filter((x) => x.street > 0).length;
      if (!post) return last ? t('Mygtukas (D) buvo tavo, bet ranka baigėsi anksčiau, nei tai padėjo: po flopo būtum sprendęs paskutinis.', 'You had the button (D), but the hand ended before it could help: after the flop you would have acted last.') : t('Mygtukas (D) buvo boto. Ranka baigėsi anksčiau, o po flopo pirmas būtum sprendęs tu.', 'The bot had the button (D). The hand ended early; after the flop you would have had to act first.');
      return last ? t(`Mygtukas (D) buvo tavo: po flopo sprendei ${post}× ir kaskart jau žinojai, ką padarė botas.`, `You had the button (D): after the flop you made ${post} decision${post > 1 ? 's' : ''}, each time knowing what the bot had done.`) : t('Mygtukas (D) buvo boto: kiekviename etape po flopo pirmas sprendei tu, dar nežinodamas, ką darys jis.', 'The bot had the button (D): at every stage after the flop you acted first, without knowing what it would do.');
    }
    case 5: {
      if (b.length < 3) return t('Bendrų kortų nepamatei, todėl penketo rinkti neteko.', 'You saw no shared cards, so there were no five cards to pick.');
      const n = ownUsed(c.me, b), A = name(c.me), how = [t('Tavo kortų jam nereikia: užtenka penkių bendrų.', 'It needs none of your cards: the five shared ones are enough.'), t('Jam užtenka vienos tavo kortos, kitos keturios – bendros.', 'It needs just one of your cards; the other four are shared.'), t('Jam reikia abiejų tavo kortų ir trijų bendrų.', 'It needs both of your cards and three shared ones.')][n];
      return t(`Tavo geriausias penketas – ${A[0]}. ${how[0]}`, `Your best five make ${A[1]}. ${how[1]}`);
    }
    case 6: {
      if (b.length < 3) return t('Ranka baigėsi prieš flopą, todėl tinkamų kortų skaičiuoti dar nebuvo iš ko.', 'The hand ended before the flop, so there was nothing to count yet.');
      const o = outsOf(c.me, c.board.slice(0, 3)), P = one(hit(o.length, 47, 2)), came = b.slice(3).some((x) => o.includes(x)), end = came ? t('Šįkart viena atėjo.', 'This time one came.') : b.length === 5 ? t('Šįkart neatėjo nė viena, ir taip būna dažnai.', 'This time none came, and that happens a lot.') : t('Šįkart ranka baigėsi neatvertus visų kortų.', 'This time the hand ended before all the cards were out.');
      return t(`Flope eilę ar spalvą tau užbaigdavo ${o.length} iš 47 nematytų kortų. Sulaukti bent vienos iki riverio – ${P[0]}. ${end[0]}`, `On the flop, ${o.length} of 47 unseen cards completed a straight or a flush for you. The chance of at least one by the river was ${P[1]}. ${end[1]}`);
    }
    case 7: {
      const asked = mine.filter((d) => d.toCall > 0), x = asked.filter((d) => waiting(c.me, c.board.slice(0, STREET_CARDS[d.street]))).pop() ?? asked.pop(); if (!x) return t('Botas nieko neprašė mokėti, todėl kitas kortas matei nemokamai: geresnės kainos nebūna.', 'The bot never asked you to pay, so you saw the next cards for free. There is no better price.');
      const n0 = waiting(c.me, c.board.slice(0, STREET_CARDS[x.street])); if (n0) return drawSay(x, n0);
      const E = chance(c, x.street), N = priceOf(x), [e, n] = two(E, N), did = x.kind === 'fold' ? t('metei', 'folded') : x.kind === 'call' ? t('atsakei', 'called') : t('kėlei', 'raised'), ok = E >= N;
      return t(`${AT[x.street][0][0].toUpperCase() + AT[x.street][0].slice(1)} turėjai mokėti ${x.toCall}, kad laimėtum ${x.pot}: reikėjo bent ${n[0]}. Prieš tikras boto kortas tavo šansas buvo ${e[0]}, tad kaina buvo ${ok ? 'gera' : 'per didelė'}, o tu ${did[0]}.`, `${AT[x.street][1][0].toUpperCase() + AT[x.street][1].slice(1)} you had to pay ${x.toCall} to win ${x.pot}: you needed at least ${n[1]}. Against the bot’s real cards your chance was ${e[1]}, so the price was ${ok ? 'good' : 'too high'}, and you ${did[1]}.`);
    }
    case 8: {
      const paid = mine.filter((d) => d.toCall > 0).map((d) => { const o = waiting(c.me, c.board.slice(0, STREET_CARDS[d.street])); return { ...d, o, E: o ? ruleChance(d, o) : chance(c, d.street), N: needOf(d, o) }; });
      if (!paid.length) return t('Botas neprašė nieko mokėti, todėl mesti nebuvo ko: žiūrėti nemokamai visada verta.', 'The bot never asked you to pay, so there was nothing to fold to: looking for free is always worth it.');
      if (quit) { const d = paid[paid.length - 1]; if (d.o) return drawSay(d, d.o); const [e, n] = two(d.E, d.N); return t(`Metęs praradai ${put}, bet sutaupei dar ${d.toCall}. Prieš boto kortas tavo šansas buvo ${e[0]}, o reikėjo bent ${n[0]}: ${d.E < d.N ? 'mesti buvo teisinga.' : 'šįkart atsakyti būtų buvę geriau, nors jo kortų matyti negalėjai.'}`, `Folding lost ${put} but saved another ${d.toCall}. Against the bot’s cards your chance was ${e[1]} and you needed at least ${n[1]}: ${d.E < d.N ? 'folding was right.' : 'calling would have been better this time, though you could not see its cards.'}`); }
      const w = paid.reduce((a, d) => (d.E - d.N < a.E - a.N ? d : a)); if (w.o) return drawSay(w, w.o); const [e, n] = two(w.E, w.N);
      return w.E < w.N ? t(`Brangiausia vieta buvo ${AT[w.street][0]}: mokėjai ${w.toCall} turėdamas ${e[0]}, o reikėjo bent ${n[0]}. Ten mesti būtų buvę pigiau.`, `The costly spot was ${AT[w.street][1]}: you paid ${w.toCall} with a ${e[1]} chance and needed at least ${n[1]}. Folding there would have been cheaper.`) : t(`Mesti nereikėjo: net brangiausią kartą tavo šansas buvo ${e[0]}, o užteko ${n[0]}.`, `There was no need to fold: even at the tightest spot your chance was ${e[1]}, and ${n[1]} was enough.`);
    }
    default: {
      const i = mine.map((d) => d.kind).lastIndexOf('raiseTo'); if (i < 0) return t(`Šią ranką pats nė karto nestatei ir nekėlei. Bankas baigėsi ties ${pot}.`, `You never bet or raised in this hand. The pot ended at ${pot}.`);
      const d = mine[i], E = chance(c, d.street), e = one(E), folded = h.folded[BOT] && i === mine.length - 1;
      return E >= 0.5 ? t(`Paskutinį kartą statei ${AT[d.street][0]}, kai prieš boto kortas tavo šansas buvo ${e[0]}: tai statymas su ${E === 0.5 ? 'lygia' : 'stipresne'} ranka. ${folded ? 'Botas metė ir daugiau nemokėjo.' : 'Botas mokėjo toliau, o to tokiu statymu ir siekiama.'}`, `Your last bet was ${AT[d.street][1]}, when your chance against the bot’s cards was ${e[1]}: a bet with ${E === 0.5 ? 'an equal' : 'the stronger'} hand. ${folded ? 'The bot folded and paid no more.' : 'The bot kept paying, which is what such a bet is for.'}`) : t(`Paskutinį kartą statei ${AT[d.street][0]}, kai prieš boto kortas tavo šansas buvo ${e[0]}: tai statymas su silpnesne ranka. ${folded ? 'Botas metė, ir bankas tavo.' : won > 0 ? 'Botas nemetė, bet vėlesnės kortos tau padėjo.' : 'Botas nemetė, todėl šįkart nepavyko.'}`, `Your last bet was ${AT[d.street][1]}, when your chance against the bot’s cards was ${e[1]}: a bet with the weaker hand. ${folded ? 'The bot folded and the pot is yours.' : won > 0 ? 'The bot did not fold, but later cards helped you.' : 'The bot did not fold, so it did not work this time.'}`);
    }
  }
}
