import { L, T, num } from '../app/i18n';
import { styleOf } from '../core/poker/bots';
import { LESSONS } from '../core/poker/pamokos';
import data from '../data/mokykla.json';

/** Imituojamo mokinio rezultatas po kiekvienos pamokos (tools/mokykla.mjs). bb100 ir se – didieji blindai per 100 rankų. */
interface Sim { hands: number; bots: string[]; steps: { lesson: number; bb100: number; se: number }[] }
const S = data as unknown as Sim, sg = (x: number) => (Math.round(x) > 0 ? '+' : Math.round(x) < 0 ? '−' : '') + num(Math.abs(x), 0);
export function Proof() {
  if (!S.steps.length) return null;
  const hi = Math.max(0, ...S.steps.map((s) => s.bb100 + 1.96 * s.se)), lo = Math.min(0, ...S.steps.map((s) => s.bb100 - 1.96 * s.se)), X = (v: number) => (100 * (v - lo)) / (hi - lo || 1), a = S.steps[0], b = S.steps[S.steps.length - 1];
  return (
    <section class="panel stack mk-proof"><h2>{L('Ar pamokos padeda?', 'Do the lessons help?')}</h2>
      <p>{L(`Tai imitacija: kompiuterinis naujokas žaidžia tiksliai pagal pamokų taisykles prieš tuos pačius botus. Jo rezultatas didžiaisiais blindais per 100 rankų: be pamokų ${sg(a.bb100)}, po paskutinės pamokos ${sg(b.bb100)}. Tikro žmogaus rezultatas bus kitoks.`, `This is a simulation: a computer novice follows the lesson rules exactly against the same bots. Its result in big blinds per 100 hands: ${sg(a.bb100)} without lessons, ${sg(b.bb100)} after the last one. A real person’s result will differ.`)}</p>
      <table><caption class="sr">{L('Imituojamo naujoko rezultatas po kiekvienos pamokos', 'The simulated novice’s result after each lesson')}</caption><thead><tr><th>{L('Po pamokos', 'After lesson')}</th><th class="mk-barcol" aria-hidden="true" /><th class="r">{L('Blindai per 100 rankų', 'Blinds per 100 hands')}</th></tr></thead><tbody>{S.steps.map((s) => <tr key={s.lesson}><td>{s.lesson ? <>{s.lesson}<span class="hide-m">. {T(LESSONS[s.lesson - 1].name)}</span></> : L('be pamokų', 'none')}</td><td class="mk-barcol" aria-hidden="true"><i class="mk-chart" style={`--z:${X(0)}%`}><i class={s.bb100 < 0 ? 'neg' : ''} style={`left:${X(Math.min(0, s.bb100))}%;width:${X(Math.max(0, s.bb100)) - X(Math.min(0, s.bb100))}%`} /><i class="err" style={`left:${X(s.bb100 - 1.96 * s.se)}%;width:${X(s.bb100 + 1.96 * s.se) - X(s.bb100 - 1.96 * s.se)}%`} /></i></td><td class="r"><b>{sg(s.bb100)}</b> <span class="soft">±{num(1.96 * s.se, 0)}</span></td></tr>)}</tbody></table>
      <p class="soft small">{L(`Po ${num(S.hands)} rankų kiekvienoje eilutėje. Varžovai: ${S.bots.map((x) => styleOf(x)?.name[0] ?? x).join(', ')}. Paklaida – 95 %.`, `${num(S.hands)} hands in every row. Opponents: ${S.bots.map((x) => styleOf(x)?.name[1] ?? x).join(', ')}. The margin is 95%.`)}</p></section>
  );
}
