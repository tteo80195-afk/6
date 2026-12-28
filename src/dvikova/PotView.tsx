import { useEffect, useRef, useState } from 'preact/hooks';
import { L, cr, crs, pct, signed } from '../app/i18n';
import { settings } from '../app/bank';
import { sfx } from '../app/audio';
import { BetInput, GameInfo, MainBtn, RtpStrip, bet, useKeys } from '../ui/bits';
import { reduced, sleep } from '../ui/canvas';
import { UNIT } from '../core/units';
import { katilas, type PotO } from '../core/games/dvikovos';
import { BotTag, Locks, Say, Sign, nameOf } from './parts';
import { last, note, playDuel, redo, someBots } from './state';

export const HUES = ['#f5b301', '#fff4d9', '#b4552d', '#5f8f86', '#8a7a4a', '#d98c5f', '#3f6d8c', '#a9b7a0'];
interface Guest { who: number; x: number }
const crowd = (b: number): Guest[] => someBots(3 + Math.floor(Math.random() * 4)).map((who) => ({ who, x: Math.max(UNIT / 10, Math.round((b * (0.2 + Math.random() ** 1.6 * 3)) / 1000) * 1000) }));
const arc = (a: number, b: number) => { const p = (t: number, r: number) => `${(100 + Math.sin(t * 2 * Math.PI) * r).toFixed(2)} ${(100 - Math.cos(t * 2 * Math.PI) * r).toFixed(2)}`, big = +(b - a > 0.5); return b - a > 0.9999 ? '' : `M${p(a, 96)}A96 96 0 ${big} 1 ${p(b, 96)}L${p(b, 62)}A62 62 0 ${big} 0 ${p(a, 62)}z`; };

export function PotView() {
  const [guests, setGuests] = useState(() => crowd(bet.value)), [run, setRun] = useState<{ o: PotO; stakes: number[]; over: boolean; net: number } | null>(null), [turn, setTurn] = useState(0), alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  const busy = !!run && !run.over, stakes = run ? run.stakes : [bet.value, ...guests.map((g) => g.x)], who = [-1, ...guests.map((g) => g.who)], all = stakes.reduce((a, b) => a + b, 0);
  const go = async () => {
    if (busy) return; if (run) { setRun(null); setGuests(crowd(bet.value)); sfx.chip(); return; }
    const quick = settings.value.fast || reduced(), r = playDuel(katilas, { stakes }, bet.value, stakes.length, 2500, 9000); if (!r) return; sfx.bet();
    // Rodyklė sustoja tiksliai ties ištrauktu bilietu
    setTurn((t) => Math.ceil(t) + (quick ? 0 : 4) + (r.o.ticket + 0.5) / all); setRun({ o: r.o, stakes, over: false, net: r.net });
    if (!quick) for (let i = 0; i < 12; i++) { sfx.tick(); await sleep(90 + i * i * 2.6); } await sleep(quick ? 300 : 900);
    r.finish(); note([{ who: -1, net: r.net }, ...guests.map((g, i) => ({ who: g.who, net: (r.o.win === i + 1 ? all : 0) - g.x }))]);
    if (!alive.current) return; setRun({ o: r.o, stakes, over: true, net: r.net }); if (r.net > 0) sfx.win(r.mult); else sfx.lose();
  };
  useKeys({ space: () => void go() });
  let acc = 0; const win = run?.over ? run.o.win : -1;
  return (
    <>
      <Say>{run?.over ? <><strong>{win ? L(`Laimi ${nameOf(who[win])}`, `${nameOf(who[win])} wins`) : L('Katilas tavo', 'The pot is yours')}</strong> {L('Rezultatas', 'Result')} {signed(run.net)}</> : run ? L('Traukiamas bilietas', 'Drawing a ticket') : L(`Tavo dalis ${pct(bet.value / all, 1)}, tokia ir galimybė laimėti ${cr(all)}`, `Your share is ${pct(bet.value / all, 1)}, and so is your chance to win ${cr(all)}`)}</Say>
      <div class="pot-stage">
        <div class="donut">
          <svg viewBox="0 0 200 200" role="img" aria-label={L('Katilo dalys', 'Shares of the pot')}>{stakes.map((x, i) => { const a = acc / all, b = (acc += x) / all; return <path key={i} d={arc(a, b)} fill={HUES[i]} opacity={win >= 0 && win !== i ? 0.25 : 1} />; })}
            <g class="needle" style={`transform:rotate(${turn * 360}deg);transition-duration:${busy && turn && !reduced() && !settings.value.fast ? 2.6 : 0}s`}><path d="M100 2 92 26h16z" /></g></svg>
          <div class="hub"><span>{L('Katile', 'In the pot')}</span><b>{crs(all)}</b></div>
        </div>
        <ol class="shares">{stakes.map((x, i) => <li key={i} class={(i ? '' : 'me') + (win === i ? ' won' : win >= 0 ? ' lost' : '')} style={`--h:${HUES[i]}`}><Sign i={who[i]} small /><span class="nm">{nameOf(who[i])}</span><BotTag i={who[i]} /><span class="put">{crs(x)}</span><b>{pct(x / all, 1)}</b></li>)}</ol>
      </div>
      <div class="panel dock dv-dock"><BetInput label={L('Tavo įnašas', 'Your stake')} disabled={!!run} /><MainBtn disabled={busy} cool={!run?.over} onClick={() => void go()}>{run?.over ? L('Naujas katilas', 'New pot') : L('Mesti į katilą', 'Throw it in')}</MainBtn></div>
      <Locks who={who} round={run ? last.value : null} shown={!!run?.over} redo={redo.value} />
      <RtpStrip def={katilas} p={{ stakes: [1] }} />
      <GameInfo def={katilas} how={<><p>{L('Kiekvienas įmeta, kiek nori. Traukiamas vienas bilietas; katilas atitenka tam, kieno dalyje jis yra. Botų įnašus matai prieš statydamas.', 'Everyone throws in as much as they like. One ticket is drawn and the pot goes to the player whose share it falls in. You see the bots’ stakes before you bet.')}</p><p>{L('Didesnis įnašas duoda didesnę galimybę, bet ne pelną: vidutiniškai atgauni lygiai tiek, kiek įmetei.', 'A bigger stake gives a bigger chance but no profit: on average you get back exactly what you put in.')}</p></>} />
    </>
  );
}
