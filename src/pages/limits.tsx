import { useEffect, useRef, useState } from 'preact/hooks';
import { L, clock, cr, signed } from '../app/i18n';
import { keepLimits, limits, now, onBreak, session, sessionNet, setLimits, takeBreak, toast, type Limits as Lim } from '../app/bank';
import { NumIn, Switch } from '../ui/bits';
import { HELP, MATHS, TRUTH } from '../app/shell';
import { UNIT } from '../core/units';

export default function Limits({ sub }: { sub: string[] }) {
  const l = limits.value, [d, setD] = useState<Lim>({ ...l.now }), help = useRef<HTMLElement>(null);
  useEffect(() => { if (sub[0] === 'pagalba') help.current?.scrollIntoView(); }, [sub[0]]);
  const row = (k: 'loss' | 'minutes' | 'maxBet', title: string, hint: string, def: number, money: boolean) => (
    <div class="stack" style="gap:6px">
      <Switch on={d[k] !== null} set={(v) => setD({ ...d, [k]: v ? def : null })}>{title}</Switch>
      {d[k] !== null && <NumIn label={hint} value={money ? d[k]! / UNIT : d[k]!} d={money ? 2 : 0} set={(v) => setD({ ...d, [k]: money ? Math.round(v * UNIT) : v })} min={1} max={1e6} />}
    </div>);
  const save = () => toast(setLimits(d) === 'now' ? L('Limitai galioja nuo dabar.', 'Limits apply from now.') : L('Griežtesnė dalis galioja iškart, švelnesnė – po 24 valandų.', 'Stricter parts apply now, looser parts after 24 hours.'));
  const brk = (ms: number, t: string) => <button class="btn" onClick={() => { takeBreak(ms); toast(L('Pertrauka pradėta.', 'Break started.')); }}>{t}</button>;
  return (
    <div class="stack">
      <header class="pav-head"><h1>{L('Limitai ir pertrauka', 'Limits and breaks')}</h1><p>{L('Tie patys įrankiai, kuriuos verta naudoti visur, kur žaidžiama. Griežtinti galima iškart, švelninti – tik po paros.', 'The same tools worth using anywhere people gamble. Tightening is instant, loosening takes a day.')}</p></header>
      <div class="cards">
        <section class="panel stack">
          <h2>{L('Šiandien', 'Today')}</h2>
          <dl class="kv">
            <dt>{L('Dienos rezultatas', 'Net today')}</dt><dd>{signed(-l.dayLoss)}</dd>
            <dt>{L('Praleista laiko', 'Time spent')}</dt><dd>{clock(l.dayMs)}</dd>
            <dt>{L('Šios sesijos trukmė', 'This session')}</dt><dd>{clock(now.value - session.value.start)}</dd>
            <dt>{L('Šios sesijos rezultatas', 'Session net')}</dt><dd>{signed(sessionNet.value)}</dd>
          </dl>
          <a class="btn line wide" href={MATHS}>{L('Šiandien ir šią savaitę: pagal kiemą ir dieną', 'Today and this week: by yard and by day')}</a>
          <h2 style="margin-top:8px">{L('Pertrauka', 'Break')}</h2>
          {onBreak.value ? <p>{L('Statymai išjungti dar', 'Betting is off for another')} <b>{clock(l.breakUntil - now.value)}</b>. {L('Sutrumpinti pertraukos negalima, pailginti – galima.', 'A break cannot be shortened, only extended.')}</p> : <p class="soft">{L('Pertraukos metu statymai išjungti visuose septyniuose kiemuose. Atšaukti jos negalima.', 'During a break betting is off in all seven yards. It cannot be cancelled.')}</p>}
          <div class="row">{brk(36e5, L('1 valanda', '1 hour'))}{brk(24 * 36e5, L('1 diena', '1 day'))}{brk(7 * 24 * 36e5, L('7 dienos', '7 days'))}{brk(30 * 24 * 36e5, L('30 dienų', '30 days'))}</div>
        </section>
        <section class="panel stack">
          <h2>{L('Tavo limitai', 'Your limits')}</h2>
          {row('loss', L('Dienos pralaimėjimo limitas', 'Daily loss limit'), L('Daugiausia per dieną, kreditais', 'Most per day, in credits'), 2_000 * UNIT, true)}
          {row('minutes', L('Dienos laiko limitas', 'Daily time limit'), L('Minutės per dieną', 'Minutes per day'), 60, false)}
          {row('maxBet', L('Didžiausias statymas', 'Largest bet'), L('Kreditais', 'In credits'), 100 * UNIT, true)}
          <NumIn label={L('Priminimas kas, min.', 'Reminder every, min')} hint={L('0 – be priminimų', '0 = off')} value={d.remind} d={0} set={(v) => setD({ ...d, remind: v })} min={0} max={240} />
          <button class="btn dark" onClick={save}>{L('Išsaugoti limitus', 'Save limits')}</button>
          {l.pending && <p class="soft small">{L('Švelnesni limitai įsigalios po', 'Looser limits apply in')} {clock(l.pending.at - now.value)}. {l.pending.v.loss !== null && `${L('Pralaimėjimas', 'Loss')}: ${cr(l.pending.v.loss)}. `}<button type="button" class="linkbtn" onClick={keepLimits}>{L('Palikti griežtesnius', 'Keep the stricter ones')}</button></p>}
          <p class="soft small">{L('Padidinti ar išjungti limitą galima tik po 24 valandų. Per jas gali persigalvoti, o sprendimas, priimtas įkarštyje, dar negalioja.', 'Raising or removing a limit takes 24 hours. You can change your mind in that time, and a decision made in the heat of the moment does not apply yet.')}</p>
        </section>
      </div>
      <section class="panel prose" ref={help as never} style="max-width:none;scroll-margin-top:120px">
        <h2>{L('Kur kreiptis pagalbos', 'Where to get help')}</h2>
        <p>{HELP()}</p>
        <p>{TRUTH()} {L('Čia kreditai nemokami ir baigdamiesi papildomi, o lošiant iš pinigų vidutiniškai prarandama.', 'Credits here are free and get topped up, while gambling for money loses on average.')}</p>
      </section>
    </div>
  );
}
