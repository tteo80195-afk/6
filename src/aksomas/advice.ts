import { L, num } from '../app/i18n';
import { actionEvs } from '../core/games/bjev';
import { basic, legal, total, val, type Act, type BjState } from '../core/games/blackjack';

export const actName = (a: Act) => ({ hit: L('Imti', 'Hit'), stand: L('Stovėti', 'Stand'), double: L('Dubliuoti', 'Double'), split: L('Skaidyti', 'Split'), insure: L('Drausti', 'Insure'), noinsure: L('Be draudimo', 'No insurance') })[a];
export interface Advice { best: Act; evs: [Act, number][]; why: string }

const upName = (v: number) => (v === 1 ? L('tūzą', 'an ace') : v === 10 ? L('dešimtuką', 'a ten') : num(v));
/** Patarimas pagal lentelę, šalia – tikslios vertės iš likusių kortų sudėties. */
export function advise(s: BjState): Advice {
  if (s.phase === 'insurance') {
    const seen = [s.dealer[0], ...s.hands[0].cards].filter((c) => val(c) === 10).length, p = (96 - seen) / 309;
    return { best: 'noinsure', evs: [['noinsure', 0], ['insure', 0.5 * (3 * p - 1)]], why: L(`Draudimas atsiperka tik jei dešimtukas po tūzu pasitaiko dažniau nei kas trečią kartą. Dabar tikimybė ${num(p * 100, 1)} %.`, `Insurance pays off only if a ten sits under the ace more than one time in three. Right now the chance is ${num(p * 100, 1)}%.`) };
  }
  const h = s.hands[s.at], can = legal(s), up = val(s.dealer[0]), best = basic(h.cards, s.dealer[0], can);
  const seen = [s.dealer[0], ...s.hands.flatMap((x) => x.cards)].map(val);
  const evs = (Object.entries(actionEvs(h.cards.map(val), up, seen, can)) as [Act, number][]).sort((a, b) => b[1] - a[1]);
  return { best, evs, why: whyOf(h.cards, up, best) };
}
/** Kodėl lentelė siūlo būtent tai: vienu sakiniu. */
export function whyOf(cards: readonly number[], up: number, best: Act) {
  const { t, soft } = total(cards);
  const weak = up >= 2 && up <= 6;
  return best === 'split' ? (val(cards[0]) === 1 ? L('Du tūzai kartu yra tik 12, o atskirai kiekvienas prasideda nuo 11.', 'Two aces together make only 12, but split, each starts from 11.')
      : val(cards[0]) === 8 ? L('16 yra prasčiausia ranka. Du aštuonetai atskirai praranda mažiau.', '16 is the worst hand. Two separate eights lose less.')
        : L(`Dalytojas rodo ${upName(up)}, ir dvi atskiros rankos vertos daugiau nei viena.`, `The dealer shows ${upName(up)}, and two separate hands are worth more than one.`))
    : best === 'double' ? (soft ? L('Tūzas neleidžia perlipti 21, o dalytojo korta silpna: verta padidinti statymą.', 'The ace keeps you from going over 21 and the dealer’s card is weak, so raise the stake.') : L(`Iš ${t} viena korta dažnai padaro stiprią ranką, todėl dabar verta statyti dvigubai.`, `From ${t}, one card often makes a strong hand, so this is the time to double.`))
    : best === 'stand' ? (t >= 17 && !soft ? L(`Turint ${t}, dar viena korta dažniau sugadina ranką nei pagerina.`, `With ${t}, one more card ruins the hand more often than it helps.`)
        : soft ? L(`${t} su tūzu prieš šią kortą jau pakankamai stipru.`, `${t} with an ace is already strong enough against this card.`)
          : L(`Dalytojas rodo ${upName(up)} ir turės traukti pats: leisk perlipti jam.`, `The dealer shows ${upName(up)} and has to draw: let the dealer go over.`))
    : t <= 11 && !soft ? L('Viena korta tavęs perlipti negali, todėl imti nerizikinga.', 'One card cannot take you over 21, so there is no risk in hitting.')
      : soft ? L('Su tūzu viena korta tavęs neperkels per 21, o ranka dar per silpna.', 'With an ace, one card cannot take you over 21, and the hand is still weak.')
        : weak ? L(`${t} per mažai, kad stovėtum net prieš ${upName(up)}.`, `${t} is too low to stand on, even against ${upName(up)}.`)
          : L(`Dalytojas rodo ${upName(up)} ir dažnai surinks 17 ar daugiau. Stovint su ${t} pralaimima dar dažniau.`, `The dealer shows ${upName(up)} and will often reach 17 or more. Standing on ${t} loses even more often.`);
}
