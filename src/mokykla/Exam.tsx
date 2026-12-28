import { useEffect, useRef, useState } from 'preact/hooks';
import { L, T, num } from '../app/i18n';
import { persisted, plain } from '../app/store';
import { TOPICS, bestOf, optText, score, spotText, type Spot } from '../core/poker/egzaminas';
import { fmtCard } from '../core/poker/eval';
import { Cards } from './Steps';
import data from '../data/mokyklostestas.json';

export type Which = 'a' | 'b';
const SPOTS = data as unknown as Record<Which, Spot[]>, N = TOPICS.length;
/** Pradžios (a) ir pabaigos (b) testo atsakymai: pasirinkto veiksmo numeris kiekvienoje situacijoje. */
export const exams = persisted<Record<Which, number[]>>('moktestas', { a: [], b: [] }, (x) => plain(x) && (['a', 'b'] as const).every((k) => x[k].length <= N && x[k].every((v, i) => Number.isInteger(v) && v >= 0 && v < SPOTS[k][i].opts.length)));
export const taken = (k: Which) => exams.value[k].length === N;
const show = (c: number[]) => c.map((x) => fmtCard(x).replace('T', '10')).join(' ');
const loss = (x: number) => num(x, 0);

export function Exam({ k }: { k: Which }) {
  const at = exams.value[k].length, s = SPOTS[k][at], head = useRef<HTMLHeadingElement>(null), first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } head.current?.focus({ preventScroll: true }); scrollTo(0, 0); }, [at]);
  const say = (i: number) => (exams.value = { ...exams.value, [k]: [...exams.value[k], i] });
  return (
    <div class="mk mk-lesson">
      <nav class="mk-bar" aria-label={L('Testas', 'Test')}><a class="btn slim" href="#/">{L('Visos pamokos', 'All lessons')}</a><span class="mk-where">{s ? L(`${at + 1} iš ${N}`, `${at + 1} of ${N}`) : L('Pabaiga', 'The end')}</span><i class="mk-line" style={`--w:${(100 * at) / N}%`} aria-hidden="true" /></nav>
      <h1 ref={head} tabIndex={-1}>{k === 'a' ? L('Pradžios testas', 'Entry test') : L('Pabaigos testas', 'Final test')}</h1>
      {s ? <section class="tr-stage mk-step">
        <h2>{T(spotText(s))}</h2>
        <div class="mk-rows">{s.board.length > 0 && <div><small>{L('Bendros kortos', 'Shared cards')}</small><Cards t={show(s.board)} /></div>}<div><small>{L('Tavo kortos', 'Your cards')}</small><Cards t={show(s.hole)} /></div></div>
        <div class="mk-opts" role="group" aria-label={L('Ką darysi?', 'What do you do?')}>{s.opts.map((_, i) => <button key={at + '-' + i} type="button" class="btn" onClick={() => say(i)}>{T(optText(s, i))}</button>)}</div>
        <p class="mk-hint">{L('Atsakymai bus parodyti pabaigoje. Nežinai – rinkis, kaip atrodo.', 'The answers come at the end. If you do not know, go with what seems right.')}</p>
      </section> : <Result k={k} />}
    </div>
  );
}

/** Du testai greta, kad ir kaip pasikeitė rezultatas. */
export function Compare() {
  const col = (k: Which) => { const r = taken(k) ? score(SPOTS[k], exams.value[k]) : null; return <div class="mk-res"><h3>{k === 'a' ? L('Prieš pamokas', 'Before the lessons') : L('Po pamokų', 'After the lessons')}</h3>{r ? <><p><b>{r.right}</b> {L(`iš ${N} teisingai`, `of ${N} right`)}</p><p>{L('Klaidos kainuoja', 'Mistakes cost')} <b>{loss(r.lost)}</b> {L('didž. blindų per 100 sprendimų', 'big blinds per 100 decisions')}</p></> : <p class="soft">{L('dar nespręsta', 'not taken yet')}</p>}</div>; };
  const a = taken('a') && score(SPOTS.a, exams.value.a), b = taken('b') && score(SPOTS.b, exams.value.b), d = a && b ? Math.round(a.lost) - Math.round(b.lost) : 0;
  return <div class="stack"><div class="mk-two">{col('a')}{col('b')}</div>
    {a && b && <p>{d > 0 ? L(`Klaidos dabar kainuoja mažiau: skirtumas – ${loss(d)}.`, `Your mistakes now cost less: the difference is ${loss(d)}.`) : d < 0 ? L(`Šįkart klaidos kainavo daugiau: skirtumas – ${loss(-d)}. Geresnio rezultato pamokos nedavė arba pritrūko sėkmės spėjant.`, `This time your mistakes cost more: the difference is ${loss(-d)}. Either the lessons did not help or your earlier guesses were lucky.`) : L('Klaidų kaina nepasikeitė.', 'The cost of your mistakes did not change.')} {L('Dešimt sprendimų yra mažai, todėl skirtumą gali lemti ir atsitiktinumas.', 'Ten decisions is a small number, so the difference may also be chance.')}</p>}</div>;
}
function Result({ k }: { k: Which }) {
  const [sure, ask] = useState(false);
  return <><section class="panel stack"><h2>{L('Rezultatas', 'Result')}</h2><Compare />
    <div class="row"><a class="btn main" href="#/">{L('Visos pamokos', 'All lessons')}</a>{sure ? <><button type="button" class="btn" onClick={() => { ask(false); exams.value = { ...exams.value, [k]: [] }; }}>{L('Taip, ištrinti ir spręsti iš naujo', 'Yes, erase it and start again')}</button><button type="button" class="btn" onClick={() => ask(false)}>{L('Ne', 'No')}</button></> : <button type="button" class="btn" onClick={() => ask(true)}>{L('Spręsti iš naujo', 'Take it again')}</button>}</div></section>
    <section class="panel stack"><h2>{L('Tavo sprendimai', 'Your decisions')}</h2><ol class="mk-answers">{SPOTS[k].map((s, i) => { const v = exams.value[k][i], b = bestOf(s), c = s.opts[v][2]; return <li key={i}><strong>{T(TOPICS[s.t].name)}</strong><Cards t={show([...s.hole])} />{s.board.length > 0 && <Cards t={show(s.board)} />}<p>{c ? <><b class="bad">{T(optText(s, v))}</b>, {L('geriau', 'better')}: <b class="good">{T(optText(s, b))}</b>. {L(`Klaidos kaina ${num(c / 100, 1)} didžiojo blindo.`, `The mistake costs ${num(c / 100, 1)} big blinds.`)} <a href={'#/' + TOPICS[s.t].lesson}>{L(`${TOPICS[s.t].lesson} pamoka`, `Lesson ${TOPICS[s.t].lesson}`)}</a></> : <><b class="good">{T(optText(s, v))}</b>. {L('Teisingai.', 'Right.')}</>}</p></li>; })}</ol>
      <p class="soft small">{L('Kiekvienas veiksmas tūkstančius kartų sužaistas iki galo su Ąžuolo stalo varikliu ir botais, o klaidos kaina – vidutinis skirtumas nuo geriausio veiksmo. Paimtos tik situacijos, kuriose skirtumas aiškus.', 'Every action was played out thousands of times with the Oak Table engine and bots; the cost is the average gap to the best action. Only situations with a clear gap were used.')}</p></section></>;
}
