import { useEffect, useRef, useState } from 'preact/hooks';
import { L, clock, cr, signed } from '../core/i18n';
import { limits, now, onBreak, session, sessionNet, setLimits, takeBreak, toast, type Limits as Lim } from '../core/bank';
import { NumIn, Switch } from '../ui/bits';

export default function Limits({ sub }: { sub: string[] }) {
  const l = limits.value, [d, setD] = useState<Lim>({ ...l.now }), help = useRef<HTMLElement>(null);
  useEffect(() => { if (sub[0] === 'help') help.current?.scrollIntoView(); }, [sub[0]]);
  const row = (k: 'loss' | 'minutes' | 'maxBet', title: string, hint: string, def: number, money: boolean) => (
    <div class="stack" style="gap:6px">
      <Switch on={d[k] !== null} set={(v) => setD({ ...d, [k]: v ? def : null })}>{title}</Switch>
      {d[k] !== null && <NumIn label={hint} value={money ? d[k]! / 100 : d[k]!} d={money ? 2 : 0} set={(v) => setD({ ...d, [k]: money ? Math.round(v * 100) : v })} min={1} max={1e7} />}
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
          <h2 style="margin-top:8px">{L('Pertrauka', 'Break')}</h2>
          {onBreak.value ? <p>{L('Statymai išjungti dar', 'Betting is off for another')} <b>{clock(l.breakUntil - now.value)}</b>. {L('Sutrumpinti pertraukos negalima, pailginti – galima.', 'A break cannot be shortened, only extended.')}</p> : <p class="soft">{L('Pertraukos metu statymai visur išjungti. Atšaukti jos negalima.', 'During a break betting is off everywhere. It cannot be cancelled.')}</p>}
          <div class="row">{brk(15 * 6e4, '15 min.')}{brk(36e5, L('1 val.', '1 h'))}{brk(24 * 36e5, L('1 diena', '1 day'))}{brk(7 * 24 * 36e5, L('1 savaitė', '1 week'))}</div>
        </section>
        <section class="panel stack">
          <h2>{L('Tavo limitai', 'Your limits')}</h2>
          {row('loss', L('Dienos pralaimėjimo limitas', 'Daily loss limit'), L('Daugiausia per dieną, kreditais', 'Most per day, in credits'), 200_000, true)}
          {row('minutes', L('Dienos laiko limitas', 'Daily time limit'), L('Minutės per dieną', 'Minutes per day'), 60, false)}
          {row('maxBet', L('Didžiausias statymas', 'Largest bet'), L('Kreditais', 'In credits'), 10_000, true)}
          <NumIn label={L('Priminimas kas, min.', 'Reminder every, min')} hint={L('0 – be priminimų', '0 = off')} value={d.remind} d={0} set={(v) => setD({ ...d, remind: v })} min={0} max={240} />
          <button class="btn dark" onClick={save}>{L('Išsaugoti limitus', 'Save limits')}</button>
          {l.pending && <p class="soft small">{L('Švelnesni limitai įsigalios po', 'Looser limits apply in')} {clock(l.pending.at - now.value)}. {l.pending.v.loss !== null && `${L('Pralaimėjimas', 'Loss')}: ${cr(l.pending.v.loss)}. `}</p>}
        </section>
      </div>
      <section class="panel prose" ref={help as never} style="max-width:none;scroll-margin-top:120px">
        <h2>{L('Kur kreiptis pagalbos', 'Where to get help')}</h2>
        <p>{L('Jei lošimas už pinigus kainuoja daugiau, nei norėtum, arba slepi jį nuo artimųjų, verta su kuo nors pasikalbėti. Tai nemokama.', 'If gambling for money costs you more than you want, or you hide it from people close to you, it is worth talking to someone. It is free.')}</p>
        <ul>
          <li><b>{L('Vilties linija, 116 123', 'Vilties linija (Lithuania), 116 123')}</b> – {L('nemokama emocinė parama telefonu Lietuvoje.', 'free emotional support by phone in Lithuania.')}</li>
          <li><a href="https://lpt.lrv.lt/" target="_blank" rel="noreferrer noopener">lpt.lrv.lt</a> – {L('Lošimų priežiūros tarnyba. Čia galima įsirašyti į registrą, kad Lietuvos lošimų bendrovės tavęs neįleistų.', 'the Lithuanian gambling authority. You can join the self-exclusion register that all licensed operators must follow.')}</li>
          <li><a href="https://findahelpline.com/countries/lt/topics/gambling" target="_blank" rel="noreferrer noopener">findahelpline.com</a> – {L('pagalbos linijų sąrašas pagal šalį.', 'helplines listed by country.')}</li>
          <li><a href="https://www.gamblingtherapy.org/" target="_blank" rel="noreferrer noopener">gamblingtherapy.org</a> – {L('nemokama pagalba internetu daugeliu kalbų, taip pat artimiesiems.', 'free online support in many languages, also for family and friends.')}</li>
        </ul>
      </section>
    </div>
  );
}
