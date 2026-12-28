import { L, T, num } from '../app/i18n';
import { styleOf } from '../core/poker/bots';
import { LESSONS } from '../core/poker/pamokos';
import data from '../data/mokykla.json';

/** Imituojamo mokinio rezultatas po kiekvienos pamokos (tools/mokykla.mjs). bb100 ir se – didieji blindai per 100 rankų. */
interface Est { bb100: number; se: number }
interface Sim { hands: number; bots: string[]; steps: ({ lesson: number; gain: Est } & Est)[]; diff: Est; known: Est }
const S = data as unknown as Sim, sg = (x: number) => (Math.round(x) > 0 ? '+' : Math.round(x) < 0 ? '−' : '') + num(Math.abs(x), 0);
const one = (x: number) => (x > 0 ? '+' : x < 0 ? '−' : '') + num(Math.abs(x), 1), all = (x: number[], and: string) => (x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} ${and} ${x[x.length - 1]}`);
/** Svarbiausias skaičius mokyklos pradžioje. */
export function Lead() {
  if (!S.steps.length) return null;
  const n = num(S.diff.bb100, 0), se = num(S.diff.se, 0);
  return <section class="panel stack mk-lead"><p>{L('Imitacijoje naujokas, kuris laikosi visų 10 pamokų, per 100 rankų vidutiniškai praranda', 'In a simulation, a novice who follows all 10 lessons loses on average')} <b>~{n}</b> {L(`didžiaisiais blindais mažiau (± ${se}), prieš tuos pačius botus tomis pačiomis kortomis.`, `fewer big blinds per 100 hands (± ${se}), against the same bots with the same cards.`)}</p><p class="soft small">{L('Tai kompiuterinis mokinys, kuris taisykles taiko be klaidų. Žmogaus rezultatas bus kitoks.', 'This is a computer pupil who never misapplies a rule. A person’s result will differ.')}</p></section>;
}
export function Proof() {
  if (!S.steps.length) return null;
  const hi = Math.max(0, ...S.steps.map((s) => s.bb100 + s.se)), lo = Math.min(0, ...S.steps.map((s) => s.bb100 - s.se)), X = (v: number) => (100 * (v - lo)) / (hi - lo || 1), a = S.steps[0], b = S.steps[S.steps.length - 1], weak = S.steps.filter((s) => s.lesson && s.gain.bb100 < 2 * s.gain.se).map((s) => s.lesson);
  return (
    <section class="panel stack mk-proof"><h2>{L('Ar pamokos padeda?', 'Do the lessons help?')}</h2>
      <p>{L(`Kompiuterinis naujokas po kiekvienos pamokos ima taikyti dar vieną taisyklę. Jo rezultatas didžiaisiais blindais per 100 rankų: be pamokų ${sg(a.bb100)}, po visų dešimties ${sg(b.bb100)}. Naujoko klaidos yra mūsų prielaida, ne žmonių stebėjimas.`, `After each lesson a computer novice starts using one more rule. Its result in big blinds per 100 hands: ${sg(a.bb100)} without lessons, ${sg(b.bb100)} after all ten. The novice’s mistakes are our assumption, not observations of people.`)}</p>
      <table><caption class="sr">{L('Imituojamo naujoko rezultatas po kiekvienos pamokos', 'The simulated novice’s result after each lesson')}</caption><thead><tr><th>{L('Po pamokos', 'After lesson')}</th><th class="mk-barcol" aria-hidden="true" /><th class="r">{L('Rezultatas', 'Result')}</th><th class="r">{L('Pokytis', 'Change')}</th></tr></thead><tbody>{S.steps.map((s) => <tr key={s.lesson}><td>{s.lesson ? <>{s.lesson}<span class="hide-m">. {T(LESSONS[s.lesson - 1].name)}</span></> : L('be pamokų', 'none')}</td><td class="mk-barcol" aria-hidden="true"><i class="mk-chart" style={`--z:${X(0)}%`}><i class={s.bb100 < 0 ? 'neg' : ''} style={`left:${X(Math.min(0, s.bb100))}%;width:${X(Math.max(0, s.bb100)) - X(Math.min(0, s.bb100))}%`} /><i class="err" style={`left:${X(s.bb100 - s.se)}%;width:${X(s.bb100 + s.se) - X(s.bb100 - s.se)}%`} /></i></td><td class="r"><b>{sg(s.bb100)}</b> <span class="soft hide-m">±{num(s.se, 0)}</span></td><td class="r">{s.lesson ? <>{one(s.gain.bb100)} <span class="soft">±{num(s.gain.se, 1)}</span></> : '–'}</td></tr>)}</tbody></table>
      {weak.length > 0 && <p>{L(`${all(weak, 'ir')} ${weak.length > 1 ? 'pamokų' : 'pamokos'} nauda šioje imitacijoje neįrodyta: pokytis mažesnis už dvigubą paklaidą.`, `The simulation does not prove a benefit from ${weak.length > 1 ? 'lessons' : 'lesson'} ${all(weak, 'and')}: the change is smaller than twice its margin.`)}</p>}
      <p>{L(`2 pamokos pokyčio prie mūsų stalo nepajusi: jis atsiranda iš klaidos mesti kortas, kai mokėti nereikia, o čia to padaryti neleidžiama. Skaičiuojant nuo 2 pamokos, skirtumas – ${num(S.known.bb100, 0)} ± ${num(S.known.se, 0)}.`, `You will not notice the change from lesson 2 at our table: it comes from folding when there is nothing to pay, and here that is not possible. Counted from lesson 2 on, the difference is ${num(S.known.bb100, 0)} ± ${num(S.known.se, 0)}.`)}</p>
      <p class="soft small">{L(`Po ${num(S.hands)} rankų kiekvienoje eilutėje. Varžovai: ${S.bots.map((x) => styleOf(x)?.name[0] ?? x).join(', ')}. Po ± nurodyta standartinė paklaida; tikrasis vidurkis beveik visada (95 %) telpa į dvigubai platesnį tarpą.`, `${num(S.hands)} hands in every row. Opponents: ${S.bots.map((x) => styleOf(x)?.name[1] ?? x).join(', ')}. The ± is the standard error; the true average is almost always (95%) within twice that.`)}</p></section>
  );
}
