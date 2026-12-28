import { useEffect, useMemo, useState } from 'preact/hooks';
import { L, T, num, signed } from '../app/i18n';
import { FairStream } from '../core/sg1';
import { home } from '../app/yards';
import { history } from '../app/bank';
import { Icon } from '../ui/bits';
import { CATS, evalHand } from '../core/poker/eval';
import { steps, trueEquity, verdict, review, type Decision } from '../core/poker/review';
import { Felt } from './Felt';
import { Retry } from './Retry';
import { chips, type HandRec } from './room';

const cache = new Map<string, Decision[]>();
export function analyse(r: HandRec): Decision[] {
  const k = r.at + '-' + r.id + T(['lt', 'en']); let d = cache.get(k);
  if (!d) { d = review(r, new FairStream('analize', 'r' + r.at, r.id), (x) => chips(x, r), r.variant === 'omaha' ? 1500 : 5000); cache.set(k, d); if (cache.size > 80) cache.delete(cache.keys().next().value!); }
  return d;
}
export const verdictOf = (r: HandRec) => T(verdict(analyse(r), r.bb, (x) => num(x, 1)));

/** Rankos atkūrimas: kiekvienas veiksmas po vieną, visos kortos ir tikros tikimybės. */
export function Replay({ r, up }: { r: HandRec; up: boolean }) {
  const st = useMemo(() => steps(r), [r.at]), dec = useMemo(() => analyse(r), [r.at]), [k, setK] = useState(st.length), [on, setOn] = useState(false);
  const last = st.length, i = Math.min(k, last), s = st[Math.min(i, last - 1)], end = i === last, board = end && s.hand.folded.filter((f) => !f).length > 1 ? r.board : s.board;
  const eq = useMemo(() => trueEquity(r, { ...s, board }, new FairStream('atkurimas', 'x', i)), [r.at, i]);
  useEffect(() => { if (!on) return; if (i >= last) { setOn(false); return; } const t = setTimeout(() => setK(i + 1), 1100); return () => clearTimeout(t); }, [on, i]);
  const pot = s.hand.put.reduce((a, b) => a + b, 0);
  const stacks = end ? s.hand.stacks.map((x, j) => x + r.win[j]) : s.hand.stacks;
  return (
    <div class="replay">
      <Felt hand={s.hand} me={r.me} bots={r.bots} stacks={stacks} board={board} pot={end ? 0 : pot} fmt={(x) => chips(x, r)} up={up} small eq={end ? undefined : eq} win={end ? r.win : undefined} cards={(j) => (r.start[j] ? r.holes[j] : undefined)} />
      <div class="stack">
        <div class="row rp-ctl">
          <button class="btn slim" aria-label={L('Atgal', 'Back')} disabled={i === 0} onClick={() => { setOn(false); setK(i - 1); }}><Icon.left width="20" /></button>
          <button class="btn slim" onClick={() => { if (i === last) setK(0); setOn(!on); }}>{on ? L('Sustabdyti', 'Pause') : L('Leisti', 'Play')}</button>
          <button class="btn slim" aria-label={L('Pirmyn', 'Forward')} disabled={i === last} onClick={() => { setOn(false); setK(i + 1); }}><Icon.right width="20" /></button>
          <input type="range" min={0} max={last} value={i} aria-label={L('Rankos eiga', 'Hand timeline')} onInput={(e) => { setOn(false); setK(+e.currentTarget.value); }} style="flex:1;min-width:110px" />
        </div>
        <p class="soft small">{L('Procentai – tikra tikimybė laimėti, matant visų kortas.', 'Percentages show the true chance to win with all cards visible.')}</p>
        <ol class="decs">{dec.map((x) => <li key={x.index}><button class={'dec ' + x.level} aria-current={x.index === i || undefined} onClick={() => { setOn(false); setK(x.index); }}>{T(x.text)}{x.loss > 0 && <b>−{num(x.loss / r.bb, 1)} bb</b>}</button></li>)}</ol>
        {r.variant === 'omaha' ? <p class="soft small">{L('Omahos sprendimai vertinami tik apytiksliai: keturių kortų rankos stiprumas ir galimos varžovų kortos yra spėjami.', 'Omaha decisions are assessed only approximately: four-card hand strength and the cards opponents may hold are estimates.')}</p> : r.moves[i]?.[0] === r.me ? <Retry key={r.at + '-' + i} r={r} k={i} /> : dec.length > 0 && <p class="soft small">{L('Paspausk sprendimą – galėsi jį pakartoti kitaip ir palyginti.', 'Tap a decision to replay it differently and compare.')}</p>}
      </div>
    </div>
  );
}
export function HandLine({ r }: { r: HandRec }) {
  const s = r.shown.length ? CATS[evalHand(r.holes[r.me], r.board) >> 20] : null, id = history.value.find((x) => x.game === 'pokeris' && x.seed?.nonce === r.ref.nonce && x.seed.hash === r.ref.hash)?.id;
  return <p class="soft small">{r.variant === 'omaha' && 'Omaha. '}{r.mode === 'cash' ? L('Laisvas stalas', 'Open table') : L('Turnyras', 'Tournament')}, {L('blindai', 'blinds')} {chips(r.sb, r)}/{chips(r.bb, r)}. {L('Rezultatas', 'Result')} {r.mode === 'cash' ? signed(r.net) : (r.net > 0 ? '+' : r.net < 0 ? '−' : '') + chips(Math.abs(r.net), r)}.{s && ' ' + L('Tavo ranka: ', 'Your hand: ') + T(s) + '.'} {id && <a href={home('tikrinti/' + id)}>{L('Patikrinti dalijimą', 'Verify the deal')}</a>}</p>;
}
