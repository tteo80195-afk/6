import { useEffect, useRef, useState } from 'preact/hooks';
import { L, num } from '../app/i18n';
import { Rollout, type Alt, type Ev } from '../core/poker/rollout';
import { chips, type HandRec } from './room';

const NAME = (a: Alt, r: HandRec, first: boolean) => a.kind === 'fold' ? L('Mesti', 'Fold') : a.kind === 'call' ? L('Atsakyti', 'Call') : a.kind === 'check' ? L('Nestatyti', 'Check') : (a.key === 'all' ? L('Viskas, ', 'All in, ') : first ? L('Statyti ', 'Bet ') : L('Kelti iki ', 'Raise to ')) + chips(a.to!, r);
const MAX = 6000, MS = 3500;
/** „Pakartok šį sprendimą“: ta pati situacija, kiekvienas veiksmas sužaistas šimtus kartų su tomis pačiomis atsitiktinėmis kortomis. */
export function Retry({ r, k }: { r: HandRec; k: number }) {
  const [ev, setEv] = useState<{ n: number; list: Ev[] } | null>(null), [mine, setMine] = useState<number | null>(null), [done, setDone] = useState(false), sim = useRef<Rollout | null>(null), alive = useRef(true), mv = r.moves[k];
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  if (!sim.current) sim.current = new Rollout(r, k, r.bots, { next: Math.random }, { key: 'did', kind: mv[1], to: mv[2] });
  const s = sim.current, did = s.alts.findIndex((a) => a.kind === mv[1] && a.to === mv[2]), bb = r.bb, first = !s.alts.some((a) => a.kind === 'call');
  const go = (i: number) => { setMine(i); if (s.n) return; let tick = 0; const t0 = performance.now(), step = () => { if (!alive.current) return; const t = performance.now(); do s.run(4); while (performance.now() - t < 24 && s.n < MAX); const end = s.n >= MAX || performance.now() - t0 > MS; if (end || ++tick % 5 === 0) setEv({ n: s.n, list: s.result }); if (end) setDone(true); else setTimeout(step, 0); }; setTimeout(step, 30); };
  const list = ev?.list, vals = list?.map((x) => x.mean / bb), best = vals ? vals.indexOf(Math.max(...vals)) : -1, top = vals ? Math.max(1, ...vals.map(Math.abs)) : 1;
  // Skirtumas laikomas aiškiu tik tada, kai viršija abiejų vertinimų paklaidą
  const near = (i: number) => !!list && i !== best && list[i].gap < list[i].err, sg = (x: number) => (x > 0.05 ? '+' : x < -0.05 ? '−' : '') + num(Math.abs(x), 1);
  return (
    <div class="retry">
      <h3>{L('Pakartok šį sprendimą', 'Replay this decision')}</h3>
      <div class="rt">{s.alts.map((a, i) => (
        <button key={i} type="button" class={'btn slim' + (i === best && done ? ' best' : '')} aria-pressed={mine === i} onClick={() => go(i)}>
          <span>{NAME(a, r, first)}{i === did && <small>{L('tavo', 'yours')}</small>}</span>{vals && <><i class={vals[i] < 0 ? 'neg' : ''} style={`--w:${((100 * Math.abs(vals[i])) / top).toFixed(1)}%`} /><b>{sg(vals[i])} bb</b></>}
        </button>))}</div>
      <p class="small" aria-live="polite">{!ev ? L('Pasirink, ką darytum dabar. Kiekvieną veiksmą sužaisime tūkstančius kartų su tikėtinomis varžovų kortomis.', 'Choose what you would do now. Each action is played out thousands of times against likely opponent cards.')
        : !done ? L(`Žaidžiama, jau ${num(ev.n)} kartų`, `Playing, ${num(ev.n)} times so far`)
          : mine === best ? L('Tavo naujas pasirinkimas čia geriausias. ', 'Your new choice is the best one here. ') : near(mine!) ? L('Tavo pasirinkimas ir geriausias veiksmas beveik vienodi, skirtumas mažesnis už paklaidą. ', 'Your choice and the best action are nearly equal; the gap is within the margin of error. ') : L(`„${NAME(s.alts[best], r, first)}“ čia vidutiniškai geriau ${num(vals![best] - vals![mine!], 1)} didžiojo blindo. `, `“${NAME(s.alts[best], r, first)}” is better here by ${num(vals![best] - vals![mine!], 1)} big blinds on average. `)}
        {done && <span class="soft">{L(`Skaičiai – vidurkis iš ${num(ev!.n)} kartojimų, palyginti su metimu. Tavo pasirinkimo skirtumo paklaida ±${num(list![mine === best ? (did === best ? (best ? 0 : 1) : did) : mine!].err / bb, 1)} didžiojo blindo.`, `Averages over ${num(ev!.n)} runs, compared with folding. Margin on this difference: ±${num(list![mine === best ? (did === best ? (best ? 0 : 1) : did) : mine!].err / bb, 1)} big blinds.`)}</span>}</p>
    </div>
  );
}
