import { useEffect, useRef, useState } from 'preact/hooks';
import { L, T, lang, num, plural } from '../app/i18n';
import { url } from '../app/yards';
import { LESSONS, WORDS } from '../core/poker/pamokos';
import { LESSON_RULES } from '../core/poker/mokykla';
import { finishLesson, progress, setAt } from './progress';
import { StepView } from './Steps';
import { Hands } from './Hands';
import { Compare, Exam, exams, taken } from './Exam';
import { Lead, Proof } from './Proof';

const N = LESSONS.length;
export function Mokykla({ sub }: { sub: string[] }) {
  const l = +sub[0] - 1, on = !!LESSONS[l];
  useEffect(() => { document.title = (on ? T(LESSONS[l].name) + ' – ' : '') + L('Pokerio mokykla', 'Poker school') + ' – Septyni kiemai'; }, [lang.value, l]);
  return on ? <Lesson key={l} l={l} /> : sub[0] === 'pradzia' ? <Exam key="a" k="a" /> : sub[0] === 'pabaiga' ? <Exam key="b" k="b" /> : <List />;
}

function List() {
  const p = progress.value, done = Object.keys(p.done).length, started = LESSONS.findIndex((_, i) => p.at[i]), next = started >= 0 ? started : LESSONS.findIndex((_, i) => !p.done[i]);
  return (
    <div class="stack mk">
      <header class="lobby mk-top"><div class="lob-text">
        <h1>{L('Pokerio mokykla', 'Poker school')}</h1>
        <p>{L('Dešimt trumpų pamokų žmogui, kuris niekada nežaidė. Kiekvienos pabaigoje – penkios rankos prieš botą.', 'Ten short lessons for someone who has never played. Each one ends with five hands against a bot.')}</p>
      </div><div class="lob-form stack">
        <div class="mk-prog"><b>{L(`Baigta ${done} iš ${N}`, `${done} of ${N} finished`)}</b><i style={`--w:${(100 * done) / N}%`} /></div>
        <a class="btn main wide" href={next < 0 ? url('stalas') : '#/' + (next + 1)}>{next < 0 ? L('Eiti prie stalo', 'Go to the table') : started >= 0 ? L(`Tęsti ${next + 1} pamoką`, `Continue lesson ${next + 1}`) : L(`Pradėti ${next + 1} pamoką`, `Start lesson ${next + 1}`)}</a>
        <p class="small soft">{L('Rankose naudojami mokyklos žetonai, ne kreditai. Tavo balanso, istorijos ir statistikos jie nekeičia.', 'The hands use school chips, not credits. Your balance, history and statistics stay as they are.')}</p>
      </div></header>
      <Lead />
      <Tests done={done} />
      <ol class="mk-list">{LESSONS.map((x, i) => <li key={i}><a class="panel" href={'#/' + (i + 1)}><b class="mk-no" aria-hidden="true">{i + 1}</b><span><strong>{T(x.name)}</strong><small>{T(x.about)}</small></span><em class={p.done[i] && !p.at[i] ? 'good' : ''}>{p.at[i] ? L('Pradėta', 'Started') : p.done[i] ? L('Baigta', 'Finished') : ''}</em></a></li>)}</ol>
      <p class="soft small">{L('Pamokas gali atversti bet kuria tvarka ir kartoti, kiek nori. Atsakymai suskaičiuoti tuo pačiu varikliu, kuris veikia prie Ąžuolo stalo.', 'Open the lessons in any order and repeat them as often as you like. The answers are calculated by the same engine that runs the Oak Table.')}</p>
      <Proof />
    </div>
  );
}

/** Du testai: pradžios galima praleisti, pamokų jis nerakina. */
function Tests({ done }: { done: number }) {
  const e = exams.value, a = taken('a'), b = taken('b'), going = (k: 'a' | 'b') => e[k].length > 0 && !taken(k), quiet = !a && !e.a.length && done > 0 && !b && done < N;
  if (quiet) return null;
  return (
    <section class="panel stack mk-tests"><h2>{L('Ar geriau sprendi?', 'Are you deciding better?')}</h2>
      {(a || b) && <Compare />}
      {!a && !b && <p>{done < N ? L('Dešimt situacijų prieš pamokas ir dešimt panašių po jų. Pabaigoje pamatysi, kiek klaidos kainavo. Pradžios testą gali praleisti ir eiti tiesiai į 1 pamoką.', 'Ten situations before the lessons and ten similar ones after. At the end you see what the mistakes cost. You can skip the entry test and go straight to lesson 1.') : L('Pamokos baigtos: dešimt situacijų parodys, kiek kainuoja likusios klaidos.', 'The lessons are done: ten situations show what your remaining mistakes cost.')}</p>}
      <div class="row">{done < N || a ? <a class="btn" href="#/pradzia">{a ? L('Pradžios testo atsakymai', 'Entry test answers') : going('a') ? L('Tęsti pradžios testą', 'Continue the entry test') : L('Spręsti pradžios testą', 'Take the entry test')}</a> : null}{(done === N || a || e.b.length > 0) && <a class="btn" href="#/pabaiga">{b ? L('Pabaigos testo atsakymai', 'Final test answers') : going('b') ? L('Tęsti pabaigos testą', 'Continue the final test') : L('Spręsti pabaigos testą', 'Take the final test')}</a>}</div>
      {a && !b && done < N && <p class="soft small">{L('Pabaigos testą verta spręsti baigus pamokas.', 'The final test makes most sense once the lessons are finished.')}</p>}
    </section>
  );
}

function Lesson({ l }: { l: number }) {
  const x = LESSONS[l], n = x.steps.length, at = Math.min(n, progress.value.at[l] ?? 0), [end, setEnd] = useState(false), head = useRef<HTMLHeadingElement>(null), first = useRef(true);
  /** Naujame ekrane fokusas pereina prie antraštės, kad klaviatūra ir ekrano skaitytuvas tęstų nuo pradžios. */
  useEffect(() => { if (first.current) { first.current = false; return; } head.current?.focus({ preventScroll: true }); scrollTo(0, 0); }, [at, end]);
  const go = (to: number) => setAt(l, to), left = N - Object.keys(progress.value.done).length;
  return (
    <div class="mk mk-lesson">
      <nav class="mk-bar" aria-label={L('Pamoka', 'Lesson')}><a class="btn slim" href="#/">{L('Visos pamokos', 'All lessons')}</a>
        <span class="mk-where">{end ? L('Pabaiga', 'The end') : at < n ? L(`${at + 1} iš ${n + 1}`, `${at + 1} of ${n + 1}`) : L('5 rankos', '5 hands')}</span>
        <i class="mk-line" style={`--w:${end ? 100 : (100 * at) / (n + 1)}%`} aria-hidden="true" /></nav>
      <h1 ref={head} tabIndex={-1}><small>{L(`${l + 1} pamoka`, `Lesson ${l + 1}`)}</small> {T(x.name)}</h1>
      {end ? <section class="panel stack mk-end">
        <h2>{L('Pamoka baigta', 'Lesson finished')}</h2><p>{T(x.can)}</p><p class="mk-rule"><b>{L('Taisyklė.', 'The rule.')}</b> {T(LESSON_RULES[l])}</p>
        <div class="row">{l + 1 < N ? <a class="btn main" href={'#/' + (l + 2)}>{L(`${l + 2} pamoka`, `Lesson ${l + 2}`)}</a> : <a class="btn main" href={url('stalas')}>{L('Eiti prie stalo', 'Go to the table')}</a>}<button type="button" class="btn" onClick={() => setEnd(false)}>{L('Kartoti šią', 'Repeat this one')}</button><a class="btn" href="#/">{L('Visos pamokos', 'All lessons')}</a></div>
        <p class="soft small">{left ? L(`Liko ${num(left)} ${plural(left, 'pamoka', 'pamokos', 'pamokų')}. Skubėti nereikia: pažanga išsaugota šioje naršyklėje.`, `${num(left)} ${left === 1 ? 'lesson' : 'lessons'} left. No hurry: your progress is saved in this browser.`) : L('Baigtos visos pamokos. Prie Ąžuolo stalo rasi ir treniruoklį sunkesnėms situacijoms.', 'All lessons are finished. The Oak Table also has a trainer with harder situations.')}</p>
      </section>
        : at < n ? <StepView key={x.steps[at].id} s={x.steps[at]} next={() => go(at + 1)} back={at ? () => go(at - 1) : undefined} last={at === n - 1} />
          : <Hands l={l} back={() => go(n - 1)} done={() => { finishLesson(l); setEnd(true); }} />}
      <details class="panel mk-words"><summary>{L('Žodynėlis', 'Glossary')}</summary><dl>{WORDS.map(([w, m]) => <div key={w[1]}><dt>{T(w)}</dt><dd>{T(m)}</dd></div>)}</dl></details>
    </div>
  );
}
