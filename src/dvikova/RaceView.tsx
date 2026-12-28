import { useEffect, useRef, useState } from 'preact/hooks';
import { L, cr, pct, signed } from '../app/i18n';
import { settings } from '../app/bank';
import { sfx } from '../app/audio';
import { BetInput, GameInfo, MainBtn, RtpStrip, Seg, bet, useKeys } from '../ui/bits';
import { reduced, sleep } from '../ui/canvas';
import { TRACK, lenktynes, type RaceO } from '../core/games/dvikovos';
import { BotTag, Locks, Say, Sign, nameOf } from './parts';
import { last, note, playDuel, redo, someBots } from './state';
import { HUES } from './PotView';

const Boat = ({ c }: { c: string }) => <svg class="boat" viewBox="0 0 84 50" aria-hidden="true"><path d="M42 2 62 30H22z" fill={c} /><path d="M42 2 42 30H22z" fill="#000" opacity="0.22" /><path d="M2 26 24 30h36l22-4-14 22H16z" fill={c} /><path d="M2 26 24 30h36l22-4-6 9H8z" fill="#000" opacity="0.18" /></svg>;
export function RaceView() {
  const [n, setN] = useState(4), [bots, setBots] = useState(() => someBots(5)), [run, setRun] = useState<{ o: RaceO; k: number; over: boolean; net: number; n: number } | null>(null), alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  const busy = !!run && !run.over, m = run?.n ?? n, who = [-1, ...bots.slice(0, m - 1)], win = run?.over ? run.o.win : -1, ms = settings.value.fast || reduced() ? 130 : 330;
  const go = async () => {
    if (busy) return; const r = playDuel(lenktynes, { n }, bet.value, n, 2500, 12000); if (!r) return; const next = run ? someBots(5) : bots; setBots(next); sfx.horn();
    setRun({ o: r.o, k: 0, over: false, net: r.net, n }); await sleep(320);
    for (let k = 1; k <= r.o.steps.length; k++) { if (alive.current) { setRun({ o: r.o, k, over: false, net: r.net, n }); sfx.step(k); } await sleep(ms); }
    await sleep(200); r.finish(); note([{ who: -1, net: r.net }, ...next.slice(0, n - 1).map((w, i) => ({ who: w, net: bet.value * ((r.o.win === i + 1 ? n : 0) - 1) }))]);
    if (!alive.current) return; setRun({ o: r.o, k: r.o.steps.length, over: true, net: r.net, n }); if (r.net > 0) sfx.win(n); else sfx.lose();
  };
  useKeys({ space: () => void go() });
  const pos = run && run.k ? run.o.steps[run.k - 1] : Array(m).fill(0), end = Math.max(TRACK, ...pos);
  return (
    <>
      <div class={'race n' + m} style={`--ms:${ms}ms`}>{who.map((w, i) => (
        <div key={i} class={'lane' + (i ? '' : ' me') + (win === i ? ' won' : win >= 0 ? ' lost' : '')}>
          <span class="lab2"><Sign i={w} small /> {nameOf(w)} <BotTag i={w} /></span>
          <div class="water"><div class="mover" style={`--p:${pos[i] / end}`}><Boat c={HUES[i]} /></div></div>
        </div>))}</div>
      <Say>{run?.over ? <><strong>{win ? L(`Laimi ${nameOf(who[win])}`, `${nameOf(who[win])} wins`) : L('Tavo laivelis pirmas', 'Your boat is first')}</strong> {signed(run.net)}</> : run ? L('Bankas', 'Pot') + ' ' + cr(bet.value * m) : L(`Bankas ${cr(bet.value * n)}, kiekvieno galimybė ${pct(1 / n, 1)}`, `Pot ${cr(bet.value * n)}, everyone’s chance is ${pct(1 / n, 1)}`)}</Say>
      <div class="panel dock dv-dock"><div class="field"><span class="lab">{L('Laivelių', 'Boats')}</span><Seg value={n} disabled={busy} onChange={(x) => { setRun(null); setN(x); }} options={[2, 3, 4, 5, 6].map((x) => [x, String(x)] as const)} /></div><BetInput label={L('Kiekvieno įnašas', 'Stake per player')} disabled={busy} /><MainBtn disabled={busy} onClick={() => void go()}>{run?.over ? L('Plaukti dar kartą', 'Race again') : L('Startas', 'Start')}</MainBtn></div>
      <Locks who={who} round={run ? last.value : null} shown={!!run?.over} redo={redo.value} />
      <RtpStrip def={lenktynes} p={{ n }} cfg={'n' + n} />
      <GameInfo def={lenktynes} how={<><p>{L(`Kiekvienu yriu laivelis pasistumia nuo 1 iki 6 langelių. Laimi pirmas nuplaukęs ${TRACK}. Jei keli finišuoja kartu, laimi toliausiai nuplaukęs, o visai lygiosiomis lyderiai iriasi dar kartą.`, `With each stroke a boat moves 1 to 6 squares. The first to cover ${TRACK} wins. If several finish together, the furthest wins, and if they are still level, the leaders row again.`)}</p><p>{L('Baigtis nulemta prieš startą. Visų laivelių galimybės vienodos, laimėtojas gauna visus įnašus.', 'The outcome is fixed before the start. Every boat has the same chance and the winner gets all the stakes.')}</p></>} />
    </>
  );
}
