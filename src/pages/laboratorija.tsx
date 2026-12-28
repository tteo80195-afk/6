import { useEffect, useRef, useState } from 'preact/hooks';
import { L, T, num, pct } from '../app/i18n';
import { toast } from '../app/bank';
import { home } from '../app/yards';
import { simWorker } from '../app/sim';
import type { Text } from '../core/game';
import type { Plan, Result, Step, System } from '../core/strategijos';
import { NumIn, Seg } from '../ui/bits';
import { BODY, Canvas, reduced, type Frame } from '../ui/canvas';
import './home.css';

const PLAY: { g: string; c: string; name: Text }[] = [
  { g: 'rulete', c: 'raudona', name: ['Ruletė: raudona', 'Roulette: red'] }, { g: 'rulete', c: 'skaicius', name: ['Ruletė: vienas skaičius', 'Roulette: one number'] },
  { g: 'bakara', c: 'bankininkas', name: ['Bakara: bankininkas', 'Baccarat: banker'] }, { g: 'dice', c: 'under49.5', name: ['Matuoklė: 49,5 %', 'Gauge: 49.5%'] },
  { g: 'crash', c: '2', name: ['Aitvaras: stabdyti ties ×2', 'Kite: stop at ×2'] }, { g: 'crash', c: '10', name: ['Aitvaras: stabdyti ties ×10', 'Kite: stop at ×10'] },
  { g: 'plinko', c: '16_high', name: ['Kritulys: 16 eilių, didelė rizika', 'Raindrop: 16 rows, high risk'] }, { g: 'automatas', c: 'gintaras', name: ['Automatas: Pajūrio gintaras', 'Slot: Seaside Amber'] },
  { g: 'automatas', c: 'kalve', name: ['Automatas: Požeminė kalvė', 'Slot: Underground Forge'] }, { g: 'dv-moneta', c: 'dviese', name: ['Moneta be namų dalies', 'Coin, no house edge'] },
];
const SYS: Record<System, { name: Text; how: Text }> = {
  vienodas: { name: ['Vienodas statymas', 'Flat stake'], how: ['Kas raundą statoma tiek pat.', 'The same stake every round.'] },
  martingalas: { name: ['Dvigubinti pralaimėjus', 'Double after a loss'], how: ['Pralaimėjus statymas dvigubinamas, laimėjus grįžtama į pradinį.', 'Double after a loss, back to the start after a win.'] },
  paroli: { name: ['Dvigubinti laimėjus', 'Double after a win'], how: ['Laimėjus statymas dvigubinamas. Po trijų laimėjimų iš eilės arba pralaimėjus pradedama iš naujo.', 'Double after a win. Start over after three wins in a row or after a loss.'] },
  dalamberas: { name: ['D’Alambero', 'D’Alembert'], how: ['Pralaimėjus pridedamas vienas pradinis statymas, laimėjus atimamas.', 'Add one starting stake after a loss, take one off after a win.'] },
  fibonacis: { name: ['Fibonačio seka', 'Fibonacci'], how: ['Statymai eina seka 1, 1, 2, 3, 5, 8… Pralaimėjus žengiama pirmyn, laimėjus – dviem atgal.', 'Stakes follow 1, 1, 2, 3, 5, 8… One step on after a loss, two back after a win.'] },
  sava: { name: ['Sava taisyklė', 'Your own rule'], how: ['Pats nustatai, kas daroma su statymu.', 'You decide what happens to the stake.'] },
};
const OPS: [Step['op'], Text][] = [['pradinis', ['Grįžti į pradinį', 'Back to the start']], ['tas pats', ['Palikti tą patį', 'Keep the same']], ['kartai', ['Padauginti iš', 'Multiply by']], ['plius', ['Pridėti pradinių statymų', 'Add starting stakes']]];
const ALL = Object.keys(SYS) as System[], ROUNDS = [100, 1000, 10_000, 100_000], GOOD = '#0f8f59', BAD = '#d9573d';
interface Out { sel: System; by: Partial<Record<System, Result>>; rtp: number; done: boolean; plan: Plan }

function Rule({ label, v, set }: { label: string; v: Step; set: (s: Step) => void }) {
  return <div class="lb-rule"><label class="field"><span>{label}</span><select value={v.op} onChange={(e) => set({ ...v, op: e.currentTarget.value as Step['op'] })}>{OPS.map(([k, t]) => <option key={k} value={k}>{T(t)}</option>)}</select></label>
    {(v.op === 'kartai' || v.op === 'plius') && <NumIn label={v.op === 'kartai' ? L('Kiek kartų', 'Times') : L('Kiek', 'How many')} value={v.x} set={(x) => set({ ...v, x })} min={v.op === 'kartai' ? 0.1 : -20} max={20} d={2} />}</div>;
}

export default function Lab() {
  const [play, setPlay] = useState(0), [system, setSystem] = useState<System>('martingalas'), [base, setBase] = useState(1), [bank, setBank] = useState(127), [goal, setGoal] = useState(227), [rounds, setRounds] = useState(10_000);
  const [win, setWin] = useState<Step>({ op: 'pradinis', x: 1.5 }), [loss, setLoss] = useState<Step>({ op: 'kartai', x: 1.5 }), [out, setOut] = useState<Out | null>(null), [busy, setBusy] = useState(false);
  const w = useRef<Worker | null>(null), run = useRef(0), from = useRef(0), box = useRef<HTMLDivElement>(null), wake = useRef<(() => void) | null>(null);
  const stop = () => { run.current++; w.current?.terminate(); w.current = null; setBusy(false); };
  useEffect(() => stop, []); useEffect(() => { stop(); setOut(null); }, [play, system, base, bank, goal, rounds, win, loss]);
  const start = async () => {
    if (goal <= bank) return toast(L('Tikslas turi būti didesnis už pradinę sumą.', 'The goal must be higher than the starting amount.'), 'warn'); if (base > bank) return toast(L('Statymas didesnis už pradinę sumą.', 'The stake is higher than the starting amount.'), 'warn');
    stop(); const me = run.current, plan: Plan = { system, base, bank, goal, rounds, win, loss }; setOut(null); setBusy(true); from.current = 0;
    let k: Worker; try { k = await simWorker(); } catch { setBusy(false); return toast(L('Simuliacijos įkelti nepavyko. Patikrink ryšį ir pabandyk dar kartą.', 'The simulation could not be loaded. Check your connection and try again.'), 'warn'); }
    if (me !== run.current) return k.terminate(); w.current = k; const by: Out['by'] = {};
    k.onmessage = (e: MessageEvent<{ done?: true; system: System; r: Result; rtp: number }>) => { if (me !== run.current) return; const d = e.data; if (d.done) { k.terminate(); w.current = null; setBusy(false); setOut((o) => o && { ...o, done: true }); return; } by[d.system] = d.r; setOut({ sel: system, by: { ...by }, rtp: d.rtp, done: false, plan }); if (d.system === system && innerWidth < 860) requestAnimationFrame(() => box.current?.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' })); };
    k.postMessage({ game: PLAY[play].g, config: PLAY[play].c, plan });
  };
  const r = out?.by[out.sel], edge = out ? 1 - out.rtp : 0, p1 = (x: number) => (x > 0 && x < 0.0005 ? L('mažiau nei 0,05 %', 'under 0.05%') : pct(x, x < 0.02 || x > 0.98 ? 2 : 1));
  const draw = ({ c, w, h, t }: Frame) => {
    const css = getComputedStyle(document.documentElement), ink = css.getPropertyValue('--ink'), soft = css.getPropertyValue('--soft'); c.font = `600 14px ${BODY}`; c.textBaseline = 'middle';
    if (!r || !out) { c.fillStyle = soft; c.textAlign = 'center'; c.font = `500 16px ${BODY}`; c.fillText(busy ? L('Skaičiuojama', 'Working') : L('Čia matysi 200 žaidėjų kelius', 'Paths of 200 players will appear here'), w / 2, h / 2); return; }
    from.current ||= t; const f = reduced() ? 1 : Math.min(1, (t - from.current) / 1.8), top = 14, bot = h - 28, left = 4, right = w - 62, ends = r.paths.map((x) => x.rounds).sort((a, b) => a - b), span = Math.max(1, ends[Math.floor(ends.length * 0.95)]), hi = Math.max(out.plan.goal * 1.04, bank), X = (n: number) => left + (n / span) * (right - left), Y = (v: number) => bot - (Math.min(v, hi) / hi) * (bot - top), at = span * f;
    c.lineWidth = 1; c.lineJoin = 'round'; c.save(); c.beginPath(); c.rect(left, 0, right - left + 1, h); c.clip();
    for (const end of [0, 1, 2]) { c.strokeStyle = end === 1 ? GOOD : end === 2 ? BAD : soft; c.globalAlpha = 0.34; c.beginPath(); for (const q of r.paths) { if (q.end !== end) continue; c.moveTo(X(0), Y(q.pts[0])); for (let i = 1; i < q.pts.length; i++) { const n = i === q.pts.length - 1 ? q.rounds : i * q.every; if (n > at) break; c.lineTo(X(n), Y(q.pts[i])); } } c.stroke(); }
    c.globalAlpha = 1; for (const q of r.paths) if (q.rounds <= at && q.end) { c.fillStyle = q.end === 1 ? GOOD : BAD; c.beginPath(); c.arc(X(q.rounds), Y(q.pts[q.pts.length - 1]), 2.6, 0, 7); c.fill(); } c.restore();
    c.fillStyle = ink; c.strokeStyle = ink; c.textAlign = 'left'; for (const [v, dash] of [[out.plan.goal, 1], [out.plan.bank, 1], [0, 0]]) { c.setLineDash(dash ? [5, 5] : []); c.beginPath(); c.moveTo(left, Y(v)); c.lineTo(right, Y(v)); c.stroke(); c.fillText(num(v, 0), right + 6, Y(v)); } c.setLineDash([]);
    c.fillStyle = soft; c.fillText('0', left, h - 10); c.textAlign = 'right'; c.fillText(num(span) + ' ' + L('raundų', 'rounds'), right, h - 10); return f < 1;
  };
  return (
    <div class="stack laborat">
      <header class="pav-head"><h1>{L('Strategijų laboratorija', 'Strategy lab')}</h1><p>{L('Pasirink statymo sistemą ir pažiūrėk, kas nutinka tūkstančiams žmonių, kurie jos laikosi. Tavo kreditai čia nenaudojami.', 'Pick a betting system and see what happens to thousands of people who follow it. Your credits are not used here.')}</p></header>
      <section class="panel lb-grid">
        <div class="stack">
          <label class="field"><span>{L('Žaidimas', 'Game')}</span><select value={play} onChange={(e) => setPlay(+e.currentTarget.value)}>{PLAY.map((x, i) => <option key={i} value={i}>{T(x.name)}</option>)}</select></label>
          <label class="field"><span>{L('Sistema', 'System')}</span><select value={system} onChange={(e) => setSystem(e.currentTarget.value as System)}>{ALL.map((k) => <option key={k} value={k}>{T(SYS[k].name)}</option>)}</select></label>
          <p class="small soft">{T(SYS[system].how)}</p>
          {system === 'sava' && <><Rule label={L('Laimėjus', 'After a win')} v={win} set={setWin} /><Rule label={L('Pralaimėjus', 'After a loss')} v={loss} set={setLoss} /></>}
          <div class="two"><NumIn label={L('Pradinė suma', 'Starting amount')} value={bank} set={setBank} min={1} max={1_000_000} /><NumIn label={L('Tikslas', 'Goal')} value={goal} set={setGoal} min={1.01} max={10_000_000} /></div>
          <NumIn label={L('Pradinis statymas', 'Starting stake')} value={base} set={setBase} min={0.01} max={100_000} />
          <div class="field"><span class="lab">{L('Raundų daugiausia', 'Maximum rounds')}</span><Seg value={rounds} onChange={setRounds} options={ROUNDS.map((x) => [x, x < 1e5 ? num(x) : L('100 tūkst.', '100k')] as const)} /></div>
          <button type="button" class="btn main" disabled={busy && !r} onClick={() => void start()}>{busy && !r ? L('Skaičiuojama', 'Working') : out ? L('Leisti dar kartą', 'Run again') : L('Leisti', 'Run')}</button>
        </div>
        <div class="stack" ref={box} style="scroll-margin-top:70px">
          <div class="lb-pic"><Canvas draw={draw} wake={wake} label={r ? L(`200 kelių: tikslą pasiekė ${p1(r.goal)}, viską prarado ${p1(r.ruin)}`, `200 paths: ${p1(r.goal)} reached the goal, ${p1(r.ruin)} lost everything`) : L('Žaidėjų keliai', 'Player paths')} /></div>
          {r && out && <div aria-live="polite" class="stack">
            <dl class="lb-sum"><div><dt>{L('Prarado viską', 'Lost everything')}</dt><dd style={`color:color-mix(in srgb, ${BAD} 62%, var(--ink))`}>{p1(r.ruin)}</dd></div><div><dt>{L('Pasiekė tikslą', 'Reached the goal')}</dt><dd style={`color:color-mix(in srgb, ${GOOD} 62%, var(--ink))`}>{p1(r.goal)}</dd></div><div><dt>{L('Vidutinis rezultatas', 'Average result')}</dt><dd>{num(r.mean, 2)}</dd></div><div><dt>{L('Tipinis rezultatas', 'Typical result')}</dt><dd>{num(r.median, 2)}</dd></div></dl>
            <p><b>{L('Vidutinis nuostolis = visa pastatyta suma × namų dalis, kad ir kokia strategija.', 'Average loss = total staked × house edge, whatever the strategy.')}</b> {edge > 0 ? L(`Vidutiniškai pastatyta ${num(r.turnover, 1)}, namų dalis ${pct(edge, 2)}, todėl laukiamas nuostolis ${num(r.turnover * edge, 2)}. Gauta ${num(-r.mean, 2)}.`, `On average ${num(r.turnover, 1)} was staked and the house edge is ${pct(edge, 2)}, so the expected loss is ${num(r.turnover * edge, 2)}. This run gave ${num(-r.mean, 2)}.`) : L(`Čia namų dalis lygi nuliui, todėl vidurkis artimas nuliui: ${num(r.mean, 2)}. Sistema neprideda nieko net tada.`, `The house edge here is zero, so the average is close to zero: ${num(r.mean, 2)}. A system adds nothing even then.`)}</p>
            <p class="small soft">{L(`Suskaičiuota ${num(r.n)} žaidėjų, vidutiniškai po ${num(r.avgRounds, 0)} raundų. Tikslo tikimybės paklaida ±${num(r.goalSe * 196, 2)} proc. punkto.`, `${num(r.n)} players, ${num(r.avgRounds, 0)} rounds each on average. The chance of reaching the goal is accurate to ±${num(r.goalSe * 196, 2)} percentage points.`)}</p>
          </div>}
        </div>
      </section>
      {r && out && <section class="panel stack"><h2>{L('Tos pačios sąlygos, visos sistemos', 'Same conditions, every system')}</h2>
        <div class="scroll"><table><thead><tr><th>{L('Sistema', 'System')}</th><th class="r">{L('Prarado viską', 'Lost everything')}</th><th class="r">{L('Pasiekė tikslą', 'Reached the goal')}</th><th class="r">{L('Vidurkis', 'Average')}</th><th class="r">{L('Nuostolis nuo visų statymų', 'Loss as a share of stakes')}</th></tr></thead>
          <tbody>{ALL.filter((k) => k !== 'sava' || out.sel === 'sava').map((k) => { const x = out.by[k]; return <tr key={k} class={k === out.sel ? 'sel' : ''}><td>{k === out.sel ? <b>{T(SYS[k].name)}</b> : T(SYS[k].name)}</td><td class="r">{x ? p1(x.ruin) : '…'}</td><td class="r">{x ? p1(x.goal) : '…'}</td><td class="r">{x ? num(x.mean, 2) : '…'}</td><td class="r">{x ? <>{pct(x.ratio, 2)} <span class="soft">±{num(x.ratioSe * 196, 2)}</span></> : '…'}</td></tr>; })}</tbody></table></div>
        <p>{L(`Paskutinis stulpelis visur artimas ${pct(edge, 2)}: tai žaidimo namų dalis. Sistema keičia tik tai, kaip pasiskirsto laimėjimai: dažnai po truputį ir retai viskas iš karto, arba atvirkščiai.`, `The last column is close to ${pct(edge, 2)} everywhere: that is the house edge. A system only changes how results are spread: frequent small wins and a rare total loss, or the other way round.`)}</p>
        <p class="small soft">{L('Kai kreditų kitam statymui neužtenka, statomas likutis. Raundai čia skaičiuojami greitu atsitiktinių skaičių generatoriumi pagal tas pačias tikimybes, o ne tavo žaidimo sėklomis.', 'When there is not enough left for the next stake, whatever remains is staked. Rounds here use a fast random number generator with the same chances, not your game seeds.')}</p></section>}
      <p><a href={home('matematika')}>{L('Tavo matematika', 'Your maths')}</a></p>
    </div>
  );
}
