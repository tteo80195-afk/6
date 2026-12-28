import { useMemo, useState } from 'preact/hooks';
import { L, T, cr, num, pct } from '../app/i18n';
import { stats } from '../app/bank';
import { Canvas, type Frame } from '../ui/canvas';
import { NumIn, Seg } from '../ui/bits';
import { UNIT } from '../core/units';
import { NAMES } from '../app/names';

const eur = (x: number) => (x < 0 ? '−' : '') + num(Math.abs(x), Math.abs(x) < 100 ? 2 : 0) + ' €';
/** Tipiška grąža, kokią skelbia pinigų kazino; vartotojas gali pakeisti. */
const KINDS = [
  { id: 'slot', name: ['Automatai', 'Slots'], rtp: 95, sd: 6, rate: 600 },
  { id: 'crash', name: ['Crash ar kauliukas', 'Crash or dice'], rtp: 99, sd: 1, rate: 500 },
  { id: 'roulette', name: ['Ruletė', 'Roulette'], rtp: 97.3, sd: 1, rate: 60 },
  { id: 'case', name: ['Dėžės', 'Cases'], rtp: 90, sd: 4, rate: 200 },
  { id: 'sport', name: ['Sporto lažybos', 'Sports bets'], rtp: 94, sd: 1.1, rate: 2 },
] as const;

function gauss(seed: { v: number }) { const u = () => ((seed.v = (seed.v * 1664525 + 1013904223) >>> 0) + 1) / 4294967297; return Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()); }

export default function Cost() {
  const [kind, setKind] = useState<(typeof KINDS)[number]['id']>('slot');
  const k = KINDS.find((x) => x.id === kind)!;
  const [stake, setStake] = useState(1), [hours, setHours] = useState(4), [rtp, setRtp] = useState<number>(k.rtp), [rate, setRate] = useState<number>(k.rate), [cent, setCent] = useState(0.1);
  const bets = rate * hours * 52, turnover = bets * stake, loss = turnover * (1 - rtp / 100), sd = Math.sqrt(bets) * stake * k.sd;
  const people = useMemo(() => { const s = { v: 12345 }; return Array.from({ length: 1000 }, () => -loss + gauss(s) * sd).sort((a, b) => a - b); }, [loss, sd]);
  const plus = people.filter((x) => x > 0).length;
  const st = Object.entries(stats.value).filter(([, g]) => g.wagered > 0).sort((a, b) => b[1].wagered - a[1].wagered);
  const W = st.reduce((s, [, g]) => s + g.wagered, 0), R = st.reduce((s, [, g]) => s + g.returned, 0);
  const draw = ({ c, w, h }: Frame) => {
    const cols = w < 520 ? 40 : 50, rows = 1000 / cols, s = Math.min((w - 2) / cols, h / rows);
    people.forEach((x, i) => { c.fillStyle = x > 0 ? '#0b7a4b' : x < -loss * 1.5 ? '#8f1d16' : '#dc6a55'; const a = Math.floor(i / rows), b = i % rows; c.beginPath(); c.roundRect(a * s + 1, b * s + 1, s - 2, s - 2, 2); c.fill(); });
  };
  return (
    <div class="stack">
      <header class="pav-head"><h1>{L('Kiek tai kainuotų tikrais pinigais', 'What this would cost in real money')}</h1><p>{L('Čia kreditai nemokami. Kitur už tą patį žaidimą mokama, ir vidutinę kainą galima suskaičiuoti.', 'Credits here are free. Elsewhere the same play costs money, and the average price can be calculated.')}</p></header>
      <div class="table">
        <section class="panel controls">
          <h2>{L('Metai žaidimo', 'A year of play')}</h2>
          <label class="field"><span>{L('Žaidimas', 'Game')}</span><select value={kind} onChange={(e) => { const n = KINDS.find((x) => x.id === e.currentTarget.value)!; setKind(n.id); setRtp(n.rtp); setRate(n.rate); }}>{KINDS.map((x) => <option value={x.id}>{T(x.name)}</option>)}</select></label>
          <NumIn label={L('Vienas statymas, €', 'One bet, €')} value={stake} set={setStake} min={0.01} max={10000} />
          <NumIn label={L('Statymų per valandą', 'Bets per hour')} value={rate} set={setRate} min={1} max={5000} d={0} />
          <NumIn label={L('Valandų per savaitę', 'Hours per week')} value={hours} set={setHours} min={0.5} max={100} d={1} />
          <NumIn label="RTP, %" hint={L('tipiška pinigų kazino', 'typical real-money site')} value={rtp} set={setRtp} min={50} max={99.9} d={1} />
        </section>
        <section class="panel stack">
          <div class="row" style="gap:12px 44px">
            <div><span class="soft small">{L('Vidutinė kaina per metus', 'Average cost per year')}</span><div class="num" style="font-size:clamp(46px,7vw,76px);line-height:1">{eur(loss)}</div></div>
            <div><span class="soft small">{L('Per savaitę', 'Per week')}</span><div class="num" style="font-size:34px;line-height:1.1">{eur(loss / 52)}</div></div>
            <div><span class="soft small">{L('Iš viso pastatyta', 'Total staked')}</span><div class="num" style="font-size:34px;line-height:1.1">{eur(turnover)}</div></div>
          </div>
          <p>{L(`Iš 1 000 taip žaidžiančių žmonių po metų pliuse liktų maždaug ${plus}. Kiekvienas langelis – vienas žmogus.`, `Out of 1,000 people playing like this, about ${plus} would be ahead after a year. Each square is one person.`)}</p>
          <div style="height:250px"><Canvas draw={draw} label={L(`${plus} iš 1000 pliuse`, `${plus} of 1000 ahead`)} /></div>
          <div class="row small" style="gap:18px"><Key c="#0b7a4b" t={L(`pliuse: ${plus}`, `ahead: ${plus}`)} /><Key c="#dc6a55" t={L(`minuse: ${people.filter((x) => x <= 0 && x >= -loss * 1.5).length}`, `behind: ${people.filter((x) => x <= 0 && x >= -loss * 1.5).length}`)} /><Key c="#8f1d16" t={L(`prarado bent pusantro karto daugiau už vidurkį: ${people.filter((x) => x < -loss * 1.5).length}`, `lost at least 1.5 times the average: ${people.filter((x) => x < -loss * 1.5).length}`)} /></div>
          <p class="soft small">{L('Skaičiuota normaliuoju artiniu iš RTP ir statymo svyravimo. Vidurys pralaimi pagal RTP, laimėtojai yra atsitiktiniai.', 'Based on a normal approximation from the RTP and the variance of one bet. The average loses according to the RTP; who wins is random.')}</p>
        </section>
      </div>
      <section class="panel stack">
        <h2>{L('Tavo paties žaidimas čia', 'Your own play here')}</h2>
        {!st.length ? <p class="soft">{L('Sužaisk kelis raundus, ir čia matysi, kiek jie būtų kainavę.', 'Play a few rounds and you will see here what they would have cost.')}</p> : <>
          <div class="field" style="max-width:420px"><span class="lab">{L('Jei 1 kreditas būtų', 'If 1 credit were')}</span><Seg value={cent} onChange={setCent} options={[[0.01, '0,01 €'], [0.1, '0,10 €'], [1, '1 €']]} /></div>
          <p>{L('Būtum pastatęs', 'You would have staked')} <b>{eur((W / UNIT) * cent)}</b>. {L('Čia tavo rezultatas', 'Your result here')} <b>{eur(((R - W) / UNIT) * cent)}</b>. {L('Tipiškame pinigų kazino su 95 % grąža vidutinis nuostolis nuo tos pačios sumos būtų', 'At a typical real-money site returning 95%, the average loss on the same amount would be')} <b>{eur((W / UNIT) * cent * 0.05)}</b>.</p>
          <div class="scroll"><table><thead><tr><th>{L('Žaidimas', 'Game')}</th><th class="r">{L('Raundų', 'Rounds')}</th><th class="r">{L('Pastatyta kreditų', 'Credits staked')}</th><th class="r">{L('Grįžo', 'Returned')}</th><th class="r">{L('Pastatyta eurais', 'Staked in euros')}</th></tr></thead>
            <tbody>{st.map(([id, g]) => <tr key={id}><td>{NAMES[id] ? T(NAMES[id]) : id}</td><td class="r">{num(g.n)}</td><td class="r">{cr(g.wagered)}</td><td class="r">{pct(g.returned / g.wagered, 1)}</td><td class="r">{eur((g.wagered / UNIT) * cent)}</td></tr>)}</tbody></table></div></>}
      </section>
    </div>
  );
}
const Key = ({ c, t }: { c: string; t: string }) => <span><i style={`display:inline-block;width:12px;height:12px;border-radius:3px;background:${c};margin-right:7px`} />{t}</span>;
