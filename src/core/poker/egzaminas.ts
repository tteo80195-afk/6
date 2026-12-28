import type { Text } from '../game';
import { styleOf } from './bots';
import { apply, deal, options, type ActKind, type Hand } from './engine';

/** Viena testo situacija. Žmogus visada vietoje 0; `opts` – veiksmai ir kiek kiekvienas pralošia, palyginti su geriausiu (šimtosiomis didžiojo blindo dalimis). */
export interface Spot { t: number; button: number; bots: string[]; hole: number[]; board: number[]; moves: [seat: number, kind: ActKind, to: number][]; opts: [kind: ActKind, to: number, cost: number][]; /** 95 % paklaida, tos pačios dalys */ err: number }
export const SB = 10, BB = 20, STACK = 1000;
/** Testo temos ir pamoka, kurioje apie jas kalbama (nuo 1). */
export const TOPICS: { name: Text; lesson: number }[] = [
  { name: ['Silpnos kortos, sprendi pirmas', 'Weak cards, acting first'], lesson: 4 }, { name: ['Stiprios kortos, sprendi pirmas', 'Strong cards, acting first'], lesson: 3 },
  { name: ['Vidutinės kortos, sprendi pirmas', 'Middling cards, acting first'], lesson: 5 }, { name: ['Vidutinės kortos ties mygtuku', 'Middling cards on the button'], lesson: 5 },
  { name: ['Aukščiausia pora, botas nestato', 'Top pair, the bot checks'], lesson: 10 }, { name: ['Trūksta vienos kortos, kaina maža', 'One card short, low price'], lesson: 8 },
  { name: ['Trūksta vienos kortos, kaina didelė', 'One card short, high price'], lesson: 7 }, { name: ['Žema pora prieš didelį statymą', 'A low pair facing a big bet'], lesson: 9 },
  { name: ['Nieko neturi, botas dažnai atsako', 'You have nothing, the bot calls a lot'], lesson: 10 }, { name: ['Stipri ranka prieš statymą', 'A strong hand facing a bet'], lesson: 6 },
];
export function spotHand(s: Spot): Hand { const h = deal({ stacks: s.bots.map(() => STACK).concat(STACK), button: s.button, sb: SB, bb: BB }); for (const [seat, kind, to] of s.moves) apply(h, kind === 'raiseTo' ? { seat, kind, to } : { seat, kind }); return h; }
/** Situacija žodžiais: tik tai, ką žaidėjas matytų prie stalo. */
export function spotText(s: Spot): Text {
  const h = spotHand(s), o = options(h), pot = h.put.reduce((a, b) => a + b, 0), z = styleOf(s.bots[0]);
  if (h.street === 0) return s.button === 0 ? [`Prie stalo šeši, blindai ${SB} ir ${BB}. Trys prieš tave metė. Tu sėdi ties mygtuku D, po tavęs spręs tik du.`, `Six players, blinds ${SB} and ${BB}. The three before you folded. You are on the button D and only two act after you.`] : [`Prie stalo šeši, blindai ${SB} ir ${BB}. Sprendi pirmas, po tavęs dar penki.`, `Six players, blinds ${SB} and ${BB}. You act first, with five still to act.`];
  const left = ([['bus atverstos dar dvi kortos', 'two cards to come'], ['bus atversta dar viena korta', 'one card to come'], ['visos kortos atverstos', 'all the cards are out']] as Text[])[h.street - 1];
  return o.toCall ? [`Žaidi prieš vieną botą, ${left[0]}. Banke buvo ${pot - o.toCall}, botas pastatė ${o.toCall}.`, `You play one bot, ${left[1]}. The pot was ${pot - o.toCall} and the bot bet ${o.toCall}.`] : [`Žaidi prieš botą „${z.name[0]}“, kuris ${z.about[0]}; ${left[0]}. Banke ${pot}, botas nestatė.`, `You play the bot “${z.name[1]}”, which ${z.about[1]}; ${left[1]}. The pot is ${pot} and the bot has checked.`];
}
export function optText(s: Spot, i: number): Text {
  const [kind, to] = s.opts[i], h = spotHand(s), call = options(h).toCall;
  return kind === 'fold' ? ['Mesti', 'Fold'] : kind === 'check' ? ['Nestatyti', 'Check'] : kind === 'call' ? [`Atsakyti ${call}`, `Call ${call}`] : h.cur ? [`Kelti iki ${to}`, `Raise to ${to}`] : [`Statyti ${to}`, `Bet ${to}`];
}
export const bestOf = (s: Spot) => s.opts.findIndex((o) => o[2] === 0);
/** Teisingi sprendimai ir kiek didžiųjų blindų klaidos kainuotų per 100 tokių sprendimų. */
export function score(spots: readonly Spot[], answers: readonly number[]) { let right = 0, lost = 0; spots.forEach((s, i) => { const c = s.opts[answers[i]][2]; if (!c) right++; lost += c; }); return { right, lost: lost / spots.length }; }
