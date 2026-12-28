import { useState } from 'preact/hooks';
import { L, T, cr, crs, num, pct, plural, signed } from '../app/i18n';
import { persisted } from '../app/store';
import { play, settings } from '../app/bank';
import { sfx } from '../app/audio';
import { GameInfo, MainBtn, RtpStrip, Seg, useKeys } from '../ui/bits';
import { reduced, sleep } from '../ui/canvas';
import { CHESTS, battleCost, battleResult, chestById, skryniuDvikova, type BattleO, type BattleP } from '../core/games/chests';
import { Art, ChestArt } from './art';
import { Reel, type Spin } from './Reel';

const setup = persisted<BattleP>('skrdvikova', { chests: ['miskas', 'miskas', 'laikrodis'], n: 2, mode: 'most' });
/** Ilgalaikė statistika: ar botai nelaimi dažniau, nei priklauso. */
const tally = persisted<{ n: number; won: number; fair: number }>('skrdvikstat', { n: 0, won: 0, fair: 0 });
const BOTS = [['Varis', 'Copper'], ['Alavas', 'Tin'], ['Cinkas', 'Zinc']] as const;
const who = (j: number) => (j ? T(BOTS[j - 1]) : L('Tu', 'You'));
let ids = 1e6;
interface Run { p: BattleP; o: BattleO; round: number; shown: number; over: boolean }

export function Battle() {
  const p = setup.value, set = (x: Partial<BattleP>) => { setup.value = { ...p, ...x }; setRun(null); }, cost = battleCost(p);
  const [run, setRun] = useState<Run | null>(null), [spins, setSpins] = useState<Spin[]>([]), busy = !!run && !run.over;
  const go = async () => {
    if (busy || !p.chests.length) return;
    const quick = settings.value.fast || reduced(), r = play(skryniuDvikova, p, cost, 2500, p.chests.length * 3600 + 6000); if (!r) return;
    sfx.bet();
    for (let k = 0; k < p.chests.length; k++) {
      setRun({ p, o: r.o, round: k, shown: k, over: false }); setSpins(r.o.draws[k].map((item, j) => ({ id: ids++, item, ms: 1500 + j * 260 })));
      await sleep(quick ? 330 : 1560 + (p.n - 1) * 260); sfx.card(); setRun({ p, o: r.o, round: k, shown: k + 1, over: false }); await sleep(quick ? 260 : 700);
    }
    r.finish(); const x = battleResult(p, r.o); tally.value = { n: tally.value.n + 1, won: tally.value.won + (x.win.includes(0) ? 1 / x.win.length : 0), fair: tally.value.fair + 1 / p.n };
    setRun({ p, o: r.o, round: p.chests.length - 1, shown: p.chests.length, over: true }); if (r.net > 0) sfx.win(r.mult); else sfx.lose();
  };
  const view = run?.p ?? p, sums = Array.from({ length: view.n }, (_, j) => (run ? run.o.draws.slice(0, run.shown).reduce((s, row, k) => s + chestById(view.chests[k]).items[row[j]].value, 0) : 0));
  const res = run?.over ? battleResult(view, run.o) : null, now = chestById(view.chests[run?.round ?? 0] ?? 'pajuris'), t = tally.value;
  const lead = run && run.shown ? (view.mode === 'most' ? Math.max(...sums) : Math.min(...sums)) : -1;
  useKeys({ space: () => { if (!busy && p.chests.length) void go(); } });
  return (
    <>
      <div class="bt-head"><a class="linkbtn only-m" href="#/">{L('Visos skrynios', 'All chests')}</a><h1>{L('Skrynių dvikova', 'Chest battle')}</h1><p class="soft">{L('Visi atidaro tas pačias skrynias. Laimėtojui atitenka visų radinių vertė.', 'Everyone opens the same chests. The winner takes the value of every find.')}</p></div>
      <ol class="queue" aria-label={L('Skrynių eilė', 'Chests in order')}>
        {view.chests.map((id, k) => { const c = chestById(id); return <li key={k} class={run && k === run.round && !run.over ? 'on' : run && !run.over && k < run.shown ? 'past' : ''}><button disabled={busy} title={L('Išimti', 'Remove')} aria-label={`${L('Išimti: ', 'Remove: ')}${T(c.name)}, ${crs(c.price)}`} onClick={() => { sfx.tap(); set({ chests: p.chests.filter((_, i) => i !== k) }); }}><ChestArt g={c.g} p={c.p} body={c.body} /><span>{crs(c.price)}</span></button></li>; })}
        {!view.chests.length && <li class="none">{L('Pasirink bent vieną skrynią žemiau.', 'Pick at least one chest below.')}</li>}
      </ol>
      <div class={'arena n' + view.n}>
        {sums.map((s, j) => (
          <section key={j} class={'side' + (res?.win.includes(j) ? ' won' : '') + (j === 0 ? ' me' : '') + (!res && run && run.shown > 0 && s === lead ? ' lead' : '')}>
            <h2>{who(j)}{j > 0 && <small>{L('botas', 'bot')}</small>}</h2>
            <Reel c={now} up spin={run ? spins[j] ?? null : null} quiet={j > 0} lit={!!run && run.shown > run.round} />
            <b class="sum" aria-live={j ? 'off' : 'polite'}>{crs(s)}</b>
            <div class="finds">{run?.o.draws.slice(0, run.shown).map((row, k) => { const i = chestById(view.chests[k]).items[row[j]]; return <span key={k} title={T(i.name)}><Art g={i.g} p={i.p} /></span>; })}</div>
          </section>
        ))}
      </div>
      <p class="bt-say" aria-live="polite">{res ? <>{res.win.includes(0) ? (res.win.length > 1 ? L('Lygiosios, bankas dalijamas. ', 'A tie, the pot is split. ') : L('Laimėjai. ', 'You win. ')) : L('Laimi ', '') + res.win.map(who).join(L(' ir ', ' and ')) + L('. ', res.win.length > 1 ? ' win. ' : ' wins. ')}{L('Bankas ', 'Pot ')}{cr(res.pot)}{L(', tavo rezultatas ', ', your result ')}<strong class={res.pays[0] > battleCost(view) ? 'good' : ''}>{signed(res.pays[0] - battleCost(view))}</strong></> : run ? L(`${run.round + 1} skrynia iš ${view.chests.length}`, `Chest ${run.round + 1} of ${view.chests.length}`) : '\u00a0'}</p>
      <div class={'panel dock' + (busy ? ' run' : '')}>
        <div class="field"><span class="lab">{L('Dalyviai', 'Players')}</span><Seg value={p.n} disabled={busy} onChange={(n) => set({ n })} options={[[2, '2'], [3, '3'], [4, '4']]} /></div>
        <div class="field"><span class="lab">{L('Laimi', 'Winner')}</span><Seg value={p.mode} disabled={busy} onChange={(mode) => set({ mode })} options={[['most', L('didžiausia suma', 'highest total')], ['least', L('mažiausia suma', 'lowest total')]]} /></div>
        <MainBtn disabled={busy || !p.chests.length} onClick={() => void go()}>{L('Pradėti už', 'Start for')} {crs(cost)}</MainBtn>
      </div>
      <div class="panel under pick"><h3>{L('Pridėk skrynių', 'Add chests')} <span class="soft">{p.chests.length} {L('iš', 'of')} 10</span></h3>
        <div>{CHESTS.map((c) => <button key={c.id} disabled={busy || p.chests.length >= 10} onClick={() => { sfx.tap(); set({ chests: [...p.chests, c.id] }); }}><ChestArt g={c.g} p={c.p} body={c.body} /><span>{T(c.name)}</span><b>{crs(c.price)}</b></button>)}</div></div>
      {p.chests.length > 0 && <RtpStrip def={skryniuDvikova} p={p} />}
      <GameInfo def={skryniuDvikova} how={<>
        <p>{L('Kiekvienas dalyvis sumoka tą pačią kainą ir atidaro tas pačias skrynias. Botai moka išgalvotais kreditais, bet jų radiniai traukiami taip pat ir su tais pačiais šansais kaip tavo.', 'Every player pays the same price and opens the same chests. Bots pay with made-up credits, but their finds are drawn the same way and with the same chances as yours.')}</p>
        <ul><li>{L('Laimi didžiausia arba mažiausia radinių suma, kaip pasirinkai prieš pradžią.', 'The highest or the lowest total wins, as chosen before the start.')}</li><li>{L('Laimėtojas gauna visų dalyvių radinių vertę.', 'The winner gets the value of everyone’s finds.')}</li><li>{L('Lygiosiomis bankas dalijamas po lygiai. Jei nesidalija be liekanos, mažiausias vienetas (0,0001 kredito) tenka kairiau esančiam.', 'A tie splits the pot equally. An indivisible remainder (0.0001 credits) goes to the player further left.')}</li></ul>
        <p>{L(`Tavo galimybė laimėti lygi kitų: ${p.n} dalyvių dvikovoje – ${pct(1 / p.n, 1)}.`, `Your chance equals everyone else’s: with ${p.n} players it is ${pct(1 / p.n, 1)}.`)} {t.n > 0 && L(`Iki šiol sužaidei ${num(t.n)} ${plural(t.n, 'dvikovą', 'dvikovas', 'dvikovų')} ir laimėjai ${num(t.won, 1, 0)}, o pagal tikimybes priklausė ${num(t.fair, 1, 0)}.`, `So far you have played ${num(t.n)} and won ${num(t.won, 1, 0)}; by the odds you would expect ${num(t.fair, 1, 0)}.`)}</p></>} />
    </>
  );
}
