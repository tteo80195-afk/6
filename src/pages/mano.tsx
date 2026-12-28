import { useEffect, useRef, useState } from 'preact/hooks';
import { L, T, clock, cr, num, plural, signed } from '../app/i18n';
import { dayKey, days, endSession, ledger, session, toast, type Tab } from '../app/bank';
import { NAMES } from '../app/names';
import { YARDS, home, url } from '../app/yards';
import { RTP_GAMES, gameById } from '../core/registry';
import { Crowd, PEOPLE } from '../core/tukstantis';
import { UNIT } from '../core/units';
import { NumIn, Seg } from '../ui/bits';
import { BODY, Canvas, DISPLAY, easeInOut, reduced, type Frame } from '../ui/canvas';

const PER: Record<string, number> = { automatas: 600, skrynia: 300, 'skryniu-dvikova': 120, rulete: 60, bakara: 70, blackjack: 80, rungtynes: 12 };
const DAYS = 30, UP = '#0b7a4b', DOWN = '#c8472f';

export default function Mine() {
  const [r, setR] = useState<Range>('sesija'), all = r !== 'sesija', week = weekDays(), pick = r === 'diena' ? [days.value[dayKey()] ?? {}] : week.map((d) => days.value[d.k] ?? {}), book = r === 'sesija' ? session.value.by : r === 'viskas' ? ledger.value : merge(pick), rows = YARDS.filter((y) => book[y.id]?.n).map((y) => ({ y, t: book[y.id] }));
  const sum = rows.filter((r) => r.y.id !== 'stalas').reduce((a, { t }) => ({ n: a.n + t.n, w: a.w + t.w, net: a.net + t.net, exp: a.exp + t.exp, ms: a.ms + t.ms }), { n: 0, w: 0, net: 0, exp: 0, ms: 0 }), luck = sum.net + sum.exp;
  const hour = (t: Tab) => (t.ms >= 60_000 ? (t.exp / t.ms) * 3600_000 : null), big = Math.max(1, ...rows.flatMap(({ t }) => [Math.abs(t.net), t.exp]));
  return (
    <div class="stack">
      <header class="pav-head"><h1>{L('Tavo matematika', 'Your maths')}</h1><p>{L('Kiek žaidimas paima vidutiniškai ir kiek tavo rezultate buvo sėkmės.', 'How much the games take on average, and how much of your result was luck.')}</p></header>
      <section class="panel stack">
        <div class="row between"><h2>{r === 'sesija' ? L('Ši sesija', 'This session') : r === 'diena' ? L('Šiandien', 'Today') : r === 'savaite' ? L('Ši savaitė', 'This week') : L('Nuo pradžių', 'Since the start')}</h2><Seg value={r} onChange={setR} options={[['sesija', L('Sesija', 'Session')], ['diena', L('Šiandien', 'Today')], ['savaite', L('Savaitė', 'Week')], ['viskas', L('Viskas', 'All time')]]} /></div>
        {r === 'savaite' && <Week />}
        {!rows.length ? <p class="soft">{L('Per šį laiką raundų nebuvo. Kai jų bus, čia matysi, kiek nulėmė matematika, o kiek sėkmė.', 'No rounds in this period. When there are some, you will see what the maths did and what luck did.')}</p> : <>
          {sum.n > 0 && <><div class="mm">
            <div><span>{L('Vidutiniškai būtum', 'On average you would be at')}</span><b class="num">{signed(-sum.exp)}</b></div>
            <div><span>{luck >= 0 ? L('Sėkmė pridėjo', 'Luck added') : L('Nesėkmė atėmė', 'Bad luck took')}</span><b class="num">{signed(luck)}</b></div>
            <div><span>{L('Tavo rezultatas', 'Your result')}</span><b class="num">{signed(sum.net)}</b></div>
          </div>
          <p class="prose">{sum.n < 200 ? L(`Po ${num(sum.n)} ${plural(sum.n, 'raundo', 'raundų', 'raundų')} beveik viską lemia sėkmė. Kuo ilgiau žaidi, tuo labiau rezultatas artėja prie vidurkio.`, `After ${num(sum.n)} rounds, luck decides nearly everything. The longer you play, the closer you get to the average.`) : L(`Per ${num(sum.n)} ${plural(sum.n, 'raundą', 'raundus', 'raundų')} vidutinis nuostolis yra ${cr(sum.exp)}. Sėkmės atimti ar pridėti negali joks būdas žaisti, o nuostolis su kiekvienu raundu auga.`, `Over ${num(sum.n)} rounds the average loss is ${cr(sum.exp)}. No way of playing can add luck, and the average loss grows with every round.`)}</p></>}
          <ul class="yardsum">{rows.map(({ y, t }) => { const h = hour(t), poker = y.id === 'stalas'; return (
            <li key={y.id}><h3><a href={url(y.id)}>{T(y.name)}</a></h3><span class="soft small">{num(t.n)} {L(plural(t.n, 'raundas', 'raundai', 'raundų'), t.n === 1 ? 'round' : 'rounds')}{t.ms >= 60_000 && ', ' + clock(t.ms)}</span>
              <div class="yb"><i style={`--w:${((100 * t.exp) / big).toFixed(1)}%;--c:var(--soft)`} /><span>{poker ? L('mokesčio nėra', 'no fee') : L('vidurkis ', 'average ') + signed(-t.exp)}</span><i style={`--w:${((100 * Math.abs(t.net)) / big).toFixed(1)}%;--c:${t.net >= 0 ? UP : DOWN}`} /><span>{L('tavo ', 'yours ')}<b>{signed(t.net)}</b></span></div>
              <p>{poker ? L('Pokeryje lemia tavo ir botų sprendimai, todėl vidutinio nuostolio iš anksto nėra.', 'In poker your decisions and the bots’ decide, so there is no fixed average loss.') : t.exp < 1 ? L('Čia vidurkis lygus nuliui: namų dalies nėra.', 'The average here is zero: there is no house share.') : h === null ? L('Kiek tai per valandą, matysi po minutės žaidimo.', 'You will see the hourly figure after a minute of play.') : <>{L('Tavo tempu tai ', 'At your pace that is ')}<b>{cr(h)}</b>{L(' per valandą.', ' per hour.')}</>}</p></li>); })}</ul>
          <p class="soft small">{L('Vidurkis – statymai, padauginti iš teorinio nuostolio. Laikas skaičiuojamas tik žaidžiant.', 'Average means stakes multiplied by the theoretical loss. Only time spent playing is counted.')}</p>
          {!all && <div class="row"><button type="button" class="btn" onClick={() => { endSession(); toast(L('Sesija baigta.', 'Session ended.')); }}>{L('Baigti sesiją', 'End session')}</button><a class="btn" href={home('limitai')}>{L('Pertrauka ir limitai', 'Breaks and limits')}</a></div>}
        </>}
      </section>
      <Thousand />
    </div>
  );
}

type Range = 'sesija' | 'diena' | 'savaite' | 'viskas';
/** Šios savaitės dienos nuo pirmadienio. */
const weekDays = () => { const now = new Date(), mon = (now.getDay() + 6) % 7; return Array.from({ length: 7 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mon + i); return { k: dayKey(d), d, off: i > mon }; }); };
const merge = (a: Record<string, Tab>[]) => { const o: Record<string, Tab> = {}; for (const x of a) for (const [k, t] of Object.entries(x)) { const s = o[k] ?? { n: 0, w: 0, net: 0, exp: 0, ms: 0 }; o[k] = { n: s.n + t.n, w: s.w + t.w, net: s.net + t.net, exp: s.exp + t.exp, ms: s.ms + t.ms }; } return o; };
function Week() {
  const rows = weekDays().map((x) => { const t = Object.values(days.value[x.k] ?? {}); return { ...x, ms: t.reduce((a, b) => a + b.ms, 0), n: t.reduce((a, b) => a + b.n, 0), net: t.reduce((a, b) => a + b.net, 0) }; }), top = Math.max(60_000, ...rows.map((r) => r.ms)), min = (ms: number) => Math.round(ms / 60_000);
  return <table class="wk"><caption class="sr">{L('Laikas ir rezultatas kiekvieną šios savaitės dieną', 'Time and result for each day of this week')}</caption><thead><tr><th>{L('Diena', 'Day')}</th><th>{L('Žaista', 'Played')}</th><th class="r">{L('Raundai', 'Rounds')}</th><th class="r">{L('Rezultatas', 'Result')}</th></tr></thead>
    <tbody>{rows.map((r) => <tr key={r.k} class={r.off ? 'off' : r.k === dayKey() ? 'on' : ''}><th scope="row">{r.d.toLocaleDateString(L('lt', 'en-GB'), { weekday: 'short' })}</th><td><i style={`--w:${((100 * r.ms) / top).toFixed(1)}%`} />{r.off ? '' : r.n && !min(r.ms) ? L('iki 1 min.', 'under 1 min') : L(`${min(r.ms)} min.`, `${min(r.ms)} min`)}</td><td class="r">{r.off ? '' : num(r.n)}</td><td class="r">{r.off ? '' : r.n ? signed(r.net) : '–'}</td></tr>)}</tbody></table>;
}

const OPTS = RTP_GAMES.filter((g) => !['dv-turnyras', 'dv-katilas', 'dv-lenktynes'].includes(g.id)).flatMap((g) => (g.id === 'automatas' ? g.configs.map((c) => ({ id: g.id, key: c.key, name: [`${NAMES[g.id][0]}: ${c.label[0]}`, `${NAMES[g.id][1]}: ${c.label[1]}`] as const })) : [{ id: g.id, key: g.configs[0].key, name: [`${NAMES[g.id]?.[0] ?? g.name[0]}: ${g.configs[0].label[0]}`, `${NAMES[g.id]?.[1] ?? g.name[1]}: ${g.configs[0].label[1]}`] as const }]));
interface Sim { c: Crowd; lo: number; hi: number }
function Thousand() {
  const [opt, setOpt] = useState(() => Math.max(0, OPTS.findIndex((o) => o.id === 'automatas'))), o = OPTS[opt], [stake, setStake] = useState(10), [hours, setHours] = useState(1), [rate, setRate] = useState(600), [sim, setSim] = useState<Sim | null>(null), [day, setDay] = useState(0);
  const def = gameById(o.id)!, p = def.configs.find((c) => c.key === o.key)!.p, rtp = def.rtp(p), per = Math.max(1, Math.round(rate * hours)), wake = useRef<(() => void) | null>(null), run = useRef(0), from = useRef(0), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; run.current++; }; }, []);
  useEffect(() => { run.current++; setSim(null); setDay(0); }, [opt, stake, hours, rate]);
  const start = () => { // pirma suskaičiuojamos visos 30 dienų (po truputį, kad puslapis nestrigtų), tada parodomos
    const id = ++run.current; setSim(null); setDay(0);
    setTimeout(() => { if (id !== run.current) return; const c = new Crowd(def, p, per, 'm' + Math.random()); const step = () => {
      if (id !== run.current) return; const t = performance.now(); while (c.day < DAYS && performance.now() - t < 20) c.next(); if (c.day < DAYS) { setTimeout(step, 0); return; }
      const e = [5, 10, 15, 20, 25, 30].map((d) => c.days[d].slice().sort()), pad = 1.04, s = { c, lo: Math.min(0, ...e.map((x) => x[4])) * pad, hi: Math.max(0, ...e.map((x) => x[PEOPLE - 5])) * pad }; from.current = 0; setSim(s); if (reduced()) setDay(DAYS); };
      step(); }, 20);
  };
  const end = sim?.c.days[day], plus = end ? end.reduce((n, v) => n + (v > 0 ? 1 : 0), 0) : 0, mean = -(1 - rtp) * per * day * stake, done = !!sim && day === DAYS, BINS = 72;
  const draw = ({ c, w, h, t }: Frame) => {
    const css = getComputedStyle(document.documentElement), ink = css.getPropertyValue('--ink'), soft = css.getPropertyValue('--soft'), base = h - 26; if (!sim) { c.fillStyle = soft; c.font = `500 16px ${BODY}`; c.textAlign = 'center'; c.fillText(L('Paspausk „Leisti mėnesį“', 'Press “Run a month”'), w / 2, h / 2); return; }
    from.current ||= t; const at = reduced() ? DAYS : Math.min(DAYS, (t - from.current) / 0.22), d0 = Math.floor(at), d1 = Math.min(DAYS, d0 + 1), f = easeInOut(at - d0), span = sim.hi - sim.lo || 1, bw = w / BINS;
    const place = (d: number) => { const cnt = new Int16Array(BINS), out = new Int16Array(PEOPLE * 2), a = sim.c.days[d]; for (let i = 0; i < PEOPLE; i++) { const b = Math.max(0, Math.min(BINS - 1, Math.floor(((a[i] - sim.lo) / span) * BINS))); out[2 * i] = b; out[2 * i + 1] = cnt[b]++; } return { out, max: Math.max(...cnt) }; };
    const A = place(d0), B = place(d1), s = Math.min(bw, 9), ha = Math.min(s, (base - 30) / A.max), hb = Math.min(s, (base - 30) / B.max), r = Math.max(1.2, s / 2 - 0.6), v0 = sim.c.days[d0], v1 = sim.c.days[d1];
    for (const up of [false, true]) { c.fillStyle = up ? '#0f8f59' : '#d9573d'; c.beginPath(); for (let i = 0; i < PEOPLE; i++) { if (v0[i] + (v1[i] - v0[i]) * f > 0 !== up) continue; const x = (A.out[2 * i] + (B.out[2 * i] - A.out[2 * i]) * f + 0.5) * bw, y = base - r - (A.out[2 * i + 1] * ha * (1 - f) + B.out[2 * i + 1] * hb * f); c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.fill(); }
    const X = (v: number) => ((v - sim.lo) / span) * w, zero = X(0), avg = X(-(1 - rtp) * per * at); c.strokeStyle = ink; c.lineWidth = 2; c.beginPath(); c.moveTo(0, base); c.lineTo(w, base); c.moveTo(zero, 16); c.lineTo(zero, base + 5); c.stroke(); c.font = `600 14px ${BODY}`; c.fillStyle = ink; c.textAlign = zero > w - 60 ? 'right' : zero < 60 ? 'left' : 'center'; c.fillText(L('pradžia', 'start'), zero, h - 5);
    if (rtp < 1) { c.setLineDash([5, 4]); c.beginPath(); c.moveTo(avg, 26); c.lineTo(avg, base); c.stroke(); c.setLineDash([]); if (Math.abs(avg - zero) > 74) { c.textAlign = avg < 50 ? 'left' : 'center'; c.fillText(L('vidurkis', 'average'), Math.max(4, avg), h - 5); } }
    c.textAlign = zero > w / 2 ? 'left' : 'right'; c.font = `800 34px ${DISPLAY}`; c.fillText(L(`${Math.floor(at)} diena`, `day ${Math.floor(at)}`), zero > w / 2 ? 4 : w - 4, 32);
    if (d0 !== day) queueMicrotask(() => alive.current && setDay(d0)); return at < DAYS;
  };
  return (
    <section class="panel stack">
      <h2>{L('1 000 tokių žaidėjų po mėnesio', '1,000 players like this after a month')}</h2>
      <div class="table">
        <div class="stack" style="min-width:0">
          <label class="field"><span>{L('Žaidimas', 'Game')}</span><select style="width:100%" value={opt} onChange={(e) => { const i = +e.currentTarget.value; setOpt(i); setRate(PER[OPTS[i].id] ?? 400); }}>{OPTS.map((x, i) => <option value={i}>{T(x.name)}</option>)}</select></label>
          <NumIn label={L('Statymas, kreditais', 'Stake, credits')} value={stake} set={setStake} min={0.1} max={100000} />
          <NumIn label={L('Raundų per valandą', 'Rounds per hour')} value={rate} set={setRate} min={1} max={1500} d={0} />
          <NumIn label={L('Valandų per dieną', 'Hours per day')} value={hours} set={setHours} min={0.1} max={6} d={1} />
          <button type="button" class="btn main" onClick={start}>{done ? L('Leisti dar kartą', 'Run again') : L('Leisti mėnesį', 'Run a month')}</button>
        </div>
        <div class="stack">
          <div style="height:300px"><Canvas draw={draw} wake={wake} label={done ? L(`Po 30 dienų pliuse ${plus} iš 1000`, `${plus} of 1000 ahead after 30 days`) : L('1000 žaidėjų rezultatai', 'Results of 1000 players')} /></div>
          <p aria-live="polite">{!sim ? L('Kiekvienas taškas – vienas žmogus. Visi žaidžia vienodai, skiriasi tik sėkmė.', 'Each dot is one person. They all play the same way; only luck differs.') : !done ? L(`Pliuse ${num(plus)} iš 1 000.`, `${num(plus)} of 1,000 ahead.`) : <><strong>{L(`Pliuse liko ${num(plus)} iš 1 000.`, `${num(plus)} of 1,000 are ahead.`)}</strong> {rtp < 1 ? L(`Vidutinis rezultatas ${signed(mean * UNIT)}. Laimėtojai žaidė lygiai taip pat, jiems tik pasisekė, o žaidžiant toliau jų mažėtų.`, `The average result is ${signed(mean * UNIT)}. The winners played exactly the same way and were lucky; with more play there would be fewer of them.`) : L('Vidurkis lieka nulis: vienų laimėjimas yra kitų pralaimėjimas.', 'The average stays at zero: some win what others lose.')}</>}</p>
          <p class="soft small">{L(`Raundai sužaisti tuo pačiu žaidimo kodu: ${num(per * DAYS)} kiekvienam žmogui. Kreditai piniginės vertės neturi.`, `Rounds are played with the same game code: ${num(per * DAYS)} per person. Credits have no monetary value.`)}</p>
        </div>
      </div>
    </section>
  );
}
