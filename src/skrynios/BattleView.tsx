import { useMemo, useState } from 'preact/hooks';
import { L, T, cr, crs, num, pct, plural, signed } from '../app/i18n';
import { persisted } from '../app/store';
import { play, settings } from '../app/bank';
import { sfx } from '../app/audio';
import { GameInfo, MainBtn, RtpStrip, Seg, useKeys } from '../ui/bits';
import { reduced, sleep } from '../ui/canvas';
import { CHESTS, battleCost, battleResult, chestById, skryniuDvikova, type BattleO, type BattleP } from '../core/games/chests';
import { Art, ChestArt, Turis } from './art';
import { turningPoint, winChance } from './chance';
import { Reel, type Spin } from './Reel';

const setup = persisted<BattleP>('skrdvikova', { chests: ['miskas', 'miskas', 'laikrodis'], n: 2, mode: 'most' });
/** Ilgalaikė statistika: ar botai nelaimi dažniau, nei priklauso. */
const tally = persisted<{ n: number; won: number; fair: number }>('skrdvikstat', { n: 0, won: 0, fair: 0 });
const BOTS = [['Varis', 'Copper'], ['Alavas', 'Tin'], ['Cinkas', 'Zinc']] as const;
const who = (j: number) => (j ? T(BOTS[j - 1]) : L('Tu', 'You'));
let ids = 1e6;
/** `seen` – kiek radinių jau atversta: skrynia po skrynios, dalyvis po dalyvio. */
interface Run { p: BattleP; o: BattleO; round: number; seen: number; over: boolean }
/** Raundas po raundo: kas ką rado ir kuri skrynia nulėmė baigtį. */
function Rounds({ p, o }: { p: BattleP; o: BattleO }) {
  const x = battleResult(p, o), t = turningPoint(p, o.draws), names = x.win.map((j) => (j ? who(j) : L('tu', 'you'))).join(L(' ir ', ' and ')), many = x.win.length > 1;
  return (
    <div class="panel under rounds"><h3>{L('Kas ką rado', 'Who found what')}</h3>
      <table><thead><tr><th>{L('Skrynia', 'Chest')}</th>{x.sums.map((_, j) => <th key={j} class={'p' + j}>{who(j)}</th>)}</tr></thead>
        <tbody>{o.draws.map((row, k) => { const c = chestById(p.chests[k]), v = row.map((i) => c.items[i].value), best = p.mode === 'most' ? Math.max(...v) : Math.min(...v); return (
          <tr key={k} class={k === t && p.chests.length > 1 ? 'turn' : ''}><th scope="row" title={T(c.name)}><ChestArt g={c.g} p={c.p} body={c.body} /><span class="sr">{T(c.name)}</span></th>{row.map((i, j) => <td key={j} class={'t' + c.items[i].tier + (v[j] === best ? ' best' : '')} title={T(c.items[i].name)}><Art g={c.items[i].g} p={c.items[i].p} /><b>{crs(v[j])}</b></td>)}</tr>); })}</tbody>
        <tfoot><tr><th scope="row">{L('Suma', 'Total')}</th>{x.sums.map((s, j) => <td key={j} class={x.win.includes(j) ? 'best' : ''}><b>{crs(s)}</b></td>)}</tr></tfoot></table>
      {p.chests.length > 1 && <p>{t === 0 ? L(`Priekyje nuo pirmos skrynios: ${names}.`, `In front from the first chest: ${names}.`) : L(`Dvikovą nulėmė ${t + 1} skrynia: nuo jos priekyje ${names}.`, `Chest ${t + 1} decided it: from there on ${names} ${many || x.win[0] === 0 ? 'were' : 'was'} in front.`)}</p>}
    </div>
  );
}

export function Battle() {
  const p = setup.value, set = (x: Partial<BattleP>) => { setup.value = { ...p, ...x }; setRun(null); }, cost = battleCost(p);
  const [run, setRun] = useState<Run | null>(null), [spins, setSpins] = useState<Spin[]>([]), busy = !!run && !run.over;
  const go = async () => {
    if (busy || !p.chests.length) return;
    const quick = settings.value.fast || reduced(), r = play(skryniuDvikova, p, cost, 2500, p.chests.length * 3600 + 6000); if (!r) return;
    sfx.bet();
    const at = (round: number, seen: number, over = false) => setRun({ p, o: r.o, round, seen, over });
    for (let k = 0; k < p.chests.length; k++) {
      // Paskutinė skrynia visada sukasi ilgiau, kad ir kokia baigtis: laikas priklauso tik nuo eilės numerio
      const last = k > 0 && k === p.chests.length - 1, ms = (j: number) => (last ? 2100 + j * 500 : 1500 + j * 320), t0 = performance.now();
      at(k, k * p.n); setSpins(r.o.draws[k].map((item, j) => ({ id: ids++, item, ms: ms(j) })));
      if (quick) { await sleep(330); at(k, (k + 1) * p.n); } else for (let j = 0; j < p.n; j++) { await sleep(Math.max(0, t0 + ms(j) + 60 - performance.now())); at(k, k * p.n + j + 1); }
      sfx.card(); await sleep(quick ? 260 : 750);
    }
    r.finish(); const x = battleResult(p, r.o); tally.value = { n: tally.value.n + 1, won: tally.value.won + (x.win.includes(0) ? 1 / x.win.length : 0), fair: tally.value.fair + 1 / p.n };
    at(p.chests.length - 1, p.chests.length * p.n, true); if (r.net > 0) sfx.win(r.mult); else sfx.lose();
  };
  const view = run?.p ?? p, seen = run?.seen ?? 0, full = Math.floor(seen / view.n);
  const sumOf = (j: number, rows: number) => (run ? run.o.draws.slice(0, rows).reduce((s, row, k) => s + chestById(view.chests[k]).items[row[j]].value, 0) : 0);
  const rowsOf = (j: number) => full + (seen % view.n > j ? 1 : 0), sums = Array.from({ length: view.n }, (_, j) => sumOf(j, rowsOf(j))), even = sums.map((_, j) => sumOf(j, full));
  const res = run?.over ? battleResult(view, run.o) : null, now = chestById(view.chests[run?.round ?? 0] ?? 'pajuris'), t = tally.value;
  const lead = full ? (view.mode === 'most' ? Math.max(...even) : Math.min(...even)) : -1, ahead = even.flatMap((s, j) => (s === lead ? [j] : []));
  const odds = useMemo(() => (run ? winChance(view, run.o.draws, seen) : Array<number>(view.n).fill(1 / view.n)), [run?.o, seen, view.n]), share = (x: number) => (x > 0 && x < 0.01 ? '<1' : x > 0.99 && x < 1 ? '>99' : num(100 * x)) + L(' %', '%');
  const gap = Math.abs(lead - even[0]), race = !full ? '' : ahead.includes(0) ? (ahead.length > 1 ? L('Priekyje keli, tarp jų ir tu', 'Tied in front, you included') : L('Pirmauji tu', 'You are in front')) : L('Pirmauja ', '') + ahead.map(who).join(L(' ir ', ' and ')) + (view.mode === 'most' ? L(`, tau trūksta ${crs(gap)}`, ` in front, you need ${crs(gap)} more`) : L(`, tavo suma didesnė ${crs(gap)}`, ` in front, your total is ${crs(gap)} higher`));
  useKeys({ space: () => { if (!busy && p.chests.length) void go(); } });
  return (
    <>
      <Turis />
      <div class="bt-head"><a class="linkbtn only-m" href="#/">{L('Visos skrynios', 'All chests')}</a><h1>{L('Skrynių dvikova', 'Chest battle')}</h1><p class="soft">{L('Visi atidaro tas pačias skrynias. Laimėtojui atitenka visų radinių vertė.', 'Everyone opens the same chests. The winner takes the value of every find.')}</p></div>
      <ol class="queue" aria-label={L('Skrynių eilė', 'Chests in order')}>
        {view.chests.map((id, k) => { const c = chestById(id); return <li key={k} class={run && k === run.round && !run.over ? 'on' : run && !run.over && k < full ? 'past' : ''}><button disabled={busy} title={L('Išimti', 'Remove')} aria-label={`${L('Išimti: ', 'Remove: ')}${T(c.name)}, ${crs(c.price)}`} onClick={() => { sfx.tap(); set({ chests: p.chests.filter((_, i) => i !== k) }); }}><ChestArt g={c.g} p={c.p} body={c.body} /><span>{crs(c.price)}</span></button></li>; })}
        {!view.chests.length && <li class="none">{L('Pasirink bent vieną skrynią žemiau.', 'Pick at least one chest below.')}</li>}
      </ol>
      <div class={'arena n' + view.n + (res ? ' done' : '')}>
        {sums.map((s, j) => (
          <section key={j} class={'side' + (res?.win.includes(j) ? (res.pays[j] > battleCost(view) ? ' won' : ' won flat') : '') + (j === 0 ? ' me' : '') + (!res && ahead.includes(j) ? ' lead' : '')}>
            <h2 class={'p' + j}>{who(j)}{j > 0 && <small>{L('botas', 'bot')}</small>}</h2>
            <Reel c={now} up spin={run ? spins[j] ?? null : null} quiet={j > 0} lit={!!run && rowsOf(j) > run.round} />
            <b class="sum" aria-live={j ? 'off' : 'polite'}>{crs(s)}</b>
            <div class="finds">{run?.o.draws.slice(0, rowsOf(j)).map((row, k) => { const i = chestById(view.chests[k]).items[row[j]]; return <span key={k} title={T(i.name)}><Art g={i.g} p={i.p} /></span>; })}</div>
          </section>
        ))}
      </div>
      <div class={'chances' + (res ? ' over' : '')} role="img" aria-label={L('Galimybė laimėti dabar: ', 'Chance to win now: ') + odds.map((x, j) => who(j) + ' ' + share(x)).join(', ')}><span>{L('Galimybė laimėti dabar', 'Chance to win now')}</span><div>{odds.map((x, j) => <i key={j} class={'p' + j} style={{ flexGrow: x }}>{x >= 0.09 ? share(x) : ''}</i>)}</div></div>
      <p class="bt-say" aria-live="polite">{res ? <>{res.win.includes(0) ? (res.win.length > 1 ? L('Lygiosios, bankas dalijamas. ', 'A tie, the pot is split. ') : res.pays[0] < battleCost(view) ? L('Tavo suma laimi, bet bankas mažesnis už kainą. ', 'Your total wins, but the pot is less than the price. ') : L('Laimėjai. ', 'You win. ')) : L('Laimi ', '') + res.win.map(who).join(L(' ir ', ' and ')) + L('. ', res.win.length > 1 ? ' win. ' : ' wins. ')}{L('Bankas ', 'Pot ')}{cr(res.pot)}{L(', tavo rezultatas ', ', your result ')}<strong class={res.pays[0] > battleCost(view) ? 'good' : ''}>{signed(res.pays[0] - battleCost(view))}</strong></> : run ? <>{run.round > 0 && run.round === view.chests.length - 1 ? L('Paskutinė skrynia', 'Last chest') : L(`${run.round + 1} skrynia iš ${view.chests.length}`, `Chest ${run.round + 1} of ${view.chests.length}`)}{seen % view.n ? L('. Dar sukasi: ', '. Still spinning: ') + sums.flatMap((_, j) => (j >= seen % view.n ? [who(j)] : [])).join(', ') : race && seen < view.chests.length * view.n && '. ' + race}</> : '\u00a0'}</p>
      <div class={'panel dock' + (busy ? ' run' : '')}>
        <div class="field"><span class="lab">{L('Dalyviai', 'Players')}</span><Seg value={p.n} disabled={busy} onChange={(n) => set({ n })} options={[[2, '2'], [3, '3'], [4, '4']]} /></div>
        <div class="field"><span class="lab">{L('Laimi', 'Winner')}</span><Seg value={p.mode} disabled={busy} onChange={(mode) => set({ mode })} options={[['most', L('didžiausia suma', 'highest total')], ['least', L('mažiausia suma', 'lowest total')]]} /></div>
        <MainBtn disabled={busy || !p.chests.length} onClick={() => void go()}>{L('Pradėti už', 'Start for')} {crs(cost)}</MainBtn>
      </div>
      {res && run && <Rounds p={view} o={run.o} />}
      <div class="panel under pick"><h3>{L('Pridėk skrynių', 'Add chests')} <span class="soft">{p.chests.length} {L('iš', 'of')} 10</span></h3>
        <div>{CHESTS.map((c) => <button key={c.id} disabled={busy || p.chests.length >= 10} onClick={() => { sfx.tap(); set({ chests: [...p.chests, c.id] }); }}><ChestArt g={c.g} p={c.p} body={c.body} /><span>{T(c.name)}</span><b>{crs(c.price)}</b></button>)}</div></div>
      {p.chests.length > 0 && <RtpStrip def={skryniuDvikova} p={p} />}
      <GameInfo def={skryniuDvikova} how={<>
        <p>{L('Kiekvienas dalyvis sumoka tą pačią kainą ir atidaro tas pačias skrynias. Botai moka išgalvotais kreditais, bet jų radiniai traukiami taip pat ir su tais pačiais šansais kaip tavo.', 'Every player pays the same price and opens the same chests. Bots pay with made-up credits, but their finds are drawn the same way and with the same chances as yours.')}</p>
        <ul><li>{L('Laimi didžiausia arba mažiausia radinių suma, kaip pasirinkai prieš pradžią.', 'The highest or the lowest total wins, as chosen before the start.')}</li><li>{L('Laimėtojas gauna visų dalyvių radinių vertę.', 'The winner gets the value of everyone’s finds.')}</li><li>{L('Lygiosiomis bankas dalijamas po lygiai. Jei nesidalija be liekanos, mažiausias vienetas (0,0001 kredito) tenka kairiau esančiam.', 'A tie splits the pot equally. An indivisible remainder (0.0001 credits) goes to the player further left.')}</li></ul>
        <p>{L('Juosta po dalyviais rodo galimybę laimėti pagal jau atverstus radinius ir viešus likusių skrynių šansus. Kol lieka daugiau nei 5 radiniai, ji apytikslė (2 000 bandomųjų pabaigų), paskui tiksli.', 'The bar under the players shows the chance to win given the finds already revealed and the public odds of the chests still to come. With more than 5 finds left it is an estimate from 2,000 trial endings; after that it is exact.')}</p>
        <p>{L(`Tavo galimybė laimėti lygi kitų: ${p.n} dalyvių dvikovoje – ${pct(1 / p.n, 1)}.`, `Your chance equals everyone else’s: with ${p.n} players it is ${pct(1 / p.n, 1)}.`)} {t.n > 0 && L(`Iki šiol sužaidei ${num(t.n)} ${plural(t.n, 'dvikovą', 'dvikovas', 'dvikovų')} ir laimėjai ${num(t.won, 1, 0)}, o pagal tikimybes priklausė ${num(t.fair, 1, 0)}.`, `So far you have played ${num(t.n)} and won ${num(t.won, 1, 0)}; by the odds you would expect ${num(t.fair, 1, 0)}.`)}</p></>} />
    </>
  );
}
