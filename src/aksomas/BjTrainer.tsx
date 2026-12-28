import { useEffect, useRef, useState } from 'preact/hooks';
import { L, num, pct } from '../app/i18n';
import { each, persisted } from '../app/store';
import { sfx } from '../app/audio';
import { Seg, useKeys } from '../ui/bits';
import { First, Intro } from '../ui/first';
import { Card } from '../ui/cards';
import { total } from '../core/games/blackjack';
import { COLS, LEARNED, ROWS, cellKey, costOf, evOf, movesOf, note, okCell, parseKey, pick, right, rowById, upOf, type Cells, type Kind, type Move, type Spot } from '../core/games/bjtren';
import { actName, whyOf } from './advice';

/** Treniruoklis kreditų, istorijos ir statistikos neliečia: išsaugomi tik langelių atsakymai ir pasirinktas rinkinys. */
const cells = persisted<Cells>('bjtren', {}, each(okCell));
const setup = persisted<{ kind: Kind | 'all' }>('bjtrenset', { kind: 'all' }, (v) => ['all', 'hard', 'soft', 'pair'].includes(v.kind));

const PAUSE = 800; // ms: teisingas atsakymas spėjamas perskaityti, o ritmas nenutrūksta
const letter = (m: Move) => ({ hit: L('I', 'H'), stand: 'S', double: 'D', split: L('Sk', 'P') })[m];
const small = (m: Move) => actName(m).toLowerCase();
/** Vertė 1…10 → korta: dešimtukas gali būti 10, J, Q ar K, rūšis bet kuri. */
const cardOf = (v: number) => (v === 10 ? 9 + Math.floor(Math.random() * 4) : v - 1) + 13 * Math.floor(Math.random() * 4);
type Deal = Spot & { cards: [number, number]; up: number };
const recent: string[] = [];
function deal(): Deal {
  const s = pick(setup.value.kind, cells.value, recent, Math.random), up = cardOf(upOf(s.col)), hand = Math.random() < 0.5 ? s.hand : [s.hand[1], s.hand[0]], a = cardOf(hand[0]);
  let b = cardOf(hand[1]); while (b === a || b === up) b = cardOf(hand[1]);
  recent.push(cellKey(s.row, s.col)); if (recent.length > 4) recent.shift();
  return { ...s, cards: [a, b], up };
}

export function BjTrainer() {
  const [d, setD] = useState<Deal>(deal), [said, setSaid] = useState<Move | null>(null), [done, setDone] = useState(0), timer = useRef(0), saidAt = useRef(0);
  const row = rowById(d.row), best = right(d.row, d.col), ok = said === best, can = movesOf(row), t = total(d.cards), w = innerWidth < 860 ? 82 : 128, dw = innerWidth < 860 ? 74 : 112;
  const live = useRef({ d, said }); live.current = { d, said };
  useEffect(() => () => clearTimeout(timer.current), []);
  const next = () => { clearTimeout(timer.current); const x = deal(); live.current = { d: x, said: null }; setSaid(null); setD(x); };
  const answer = (m: Move) => {
    const x = live.current; if (x.said || !movesOf(rowById(x.d.row)).includes(m)) return;
    live.current = { ...x, said: m }; saidAt.current = Date.now(); setSaid(m); setDone((n) => n + 1);
    cells.value = note(cells.value, x.d.row, x.d.col, m); sfx.tap();
    if (m === right(x.d.row, x.d.col)) timer.current = window.setTimeout(next, PAUSE);
  };
  // Netyčinis dvigubas palietimas paaiškinimo nepraleidžia
  const go = () => { if (!live.current.said || Date.now() - saidAt.current > 250) next(); };
  useKeys({ space: go, h: () => answer('hit'), s: () => answer('stand'), d: () => answer('double'), p: () => answer('split') });

  const all = Object.values(cells.value), n = all.reduce((s, x) => s + x.n, 0), bad = all.reduce((s, x) => s + x.bad, 0), lost = all.reduce((s, x) => s + x.cost, 0);
  return (
    <>
      <div class="table bjt">
        <div class="panel controls">
          <div class="first">
            <First gone={done > 0} />
            <div class="acts">
              {(['hit', 'stand', 'double', 'split'] as const).map((m) => <button key={m} type="button" disabled={!can.includes(m)} class={'btn main' + (!said ? '' : m === best ? ' yes' : m === said ? ' no' : ' idle')}
                onClick={(e) => (said ? e.detail === 0 && go() : answer(m))}>{said && (m === best ? '✓ ' : m === said ? '✕ ' : '')}{actName(m)}</button>)}
              <button type="button" class={'btn ask' + (said && !ok ? ' dark' : '')} onClick={go}>{L('Kita ranka', 'Next hand')}</button>
            </div>
          </div>
          {said && !ok && <div class="tip"><b>{L('Teisingai: ', 'Correct: ')}{small(best)}.</b> {whyOf(d.cards, upOf(d.col), best)}
            <table class="evs"><thead><tr><th>{L('Veiksmas', 'Action')}</th><th class="r">{L('Kaina, % statymo', 'Cost, % of the bet')}</th></tr></thead><tbody>{[...can].sort((a, b) => costOf(d.row, d.col, a) - costOf(d.row, d.col, b)).map((m) => <tr key={m} class={m === best ? 'on' : ''}><td>{actName(m)}{m === said && L(' (tavo)', ' (yours)')}</td><td class="r">{num(costOf(d.row, d.col, m) * 100, 1)}</td></tr>)}</tbody></table></div>}
          <div class="field"><span>{L('Rankos', 'Hands')}</span><Seg label={L('Rankos', 'Hands')} value={setup.value.kind} onChange={(kind) => { setup.value = { kind }; recent.length = 0; next(); }} options={[['all', L('Visos', 'All')], ['hard', L('Be tūzo', 'No ace')], ['soft', L('Su tūzu', 'With ace')], ['pair', L('Poros', 'Pairs')]]} /></div>
          <dl class="kv small"><dt>{L('Teisingi sprendimai', 'Correct decisions')}</dt><dd>{num(n - bad)} / {num(n)}</dd><dt>{L('Vidutinė sprendimo kaina', 'Average cost per decision')}</dt><dd>{n ? pct(lost / n, 2) : '–'}</dd></dl>
          <p class="soft small">{L('Čia nestatoma: kreditai, istorija ir statistika nesikeičia.', 'Nothing is staked here: credits, history and statistics do not change.')}</p>
        </div>
        <div class="stage velvet">
          <div class="bj">
            <div class="bj-side"><div class="fan"><Card key={'u' + d.up} c={d.up} w={dw} /><Card c={null} w={dw} /></div><span class="sum">{L('Dalytojas', 'Dealer')}<b>{COLS[d.col]}</b></span></div>
            <p class="verdict" aria-live="polite">{!said ? <>{L('Ką darytum?', 'What would you do?')}<span class="sr"> {L(`Tavo ranka ${row.kind === 'hard' ? t.t : row.name}, dalytojas rodo ${COLS[d.col]}.`, `Your hand is ${row.kind === 'hard' ? t.t : row.name}, the dealer shows ${COLS[d.col]}.`)}</span></>
              : ok ? L(`Teisingai: ${small(best)}`, `Correct: ${small(best)}`) : <>{L(`Geriau ${small(best)}`, `Better to ${small(best)}`)}<small>{L(`Klaida kainuoja ${pct(costOf(d.row, d.col, said), 1)} statymo`, `This mistake costs ${pct(costOf(d.row, d.col, said), 1)} of the bet`)}</small></>}</p>
            <div class="bj-side"><div class="fan">{d.cards.map((c, i) => <Card key={i + '-' + c} c={c} w={w} />)}</div><span class="sum">{L('Tu', 'You')}<b>{t.soft ? `${t.t - 10}/${t.t}` : t.t}</b></span></div>
          </div>
        </div>
      </div>
      <Map here={said ? cellKey(d.row, d.col) : ''} />
    </>
  );
}

const heatBad = (n: number) => (n >= 5 ? 4 : n >= 3 ? 3 : n), heatCost = (c: number) => (c >= 0.3 ? 4 : c >= 0.1 ? 3 : c >= 0.02 ? 2 : 1);
const PARTS: [Kind, () => string][] = [['hard', () => L('Be tūzo', 'Hands without an ace')], ['soft', () => L('Su tūzu', 'Hands with an ace')], ['pair', () => L('Poros', 'Pairs')]];
/** Klaidų žemėlapis ant strategijos lentelės. Spalva kartoja skaičių: be spalvų viskas taip pat perskaitoma. */
function Map({ here }: { here: string }) {
  const [view, setView] = useState<'bad' | 'cost'>('bad'), [act, setAct] = useState<Move>('stand'), [sure, setSure] = useState(false), map = cells.value;
  const worst = Object.entries(map).filter(([, c]) => c.bad).sort((a, b) => b[1].cost - a[1].cost).slice(0, 5);
  const box = (row: string, col: number) => {
    const best = right(row, col), k = cellKey(row, col), c = map[k], name = L(`${rowById(row).name} prieš ${COLS[col]}: teisinga ${small(best)}.`, `${rowById(row).name} against ${COLS[col]}: correct is ${small(best)}.`);
    if (view === 'cost') {
      if (!movesOf(rowById(row)).includes(act)) return { cls: '', title: name, body: '–' };
      if (act === best) return { cls: ' done', title: name, body: '✓' };
      const x = costOf(row, col, act); return { cls: ' h' + heatCost(x), title: `${name} ${actName(act)}: −${pct(x, 2)} (${num(evOf(row, col, act), 4)})`, body: num(x * 100, x < 0.0995 ? 1 : 0) };
    }
    const title = name + ' ' + (c ? L(`Atsakyta ${c.n}, klaidų ${c.bad}${c.bad ? `, vidutinė klaida ${pct(c.cost / c.bad, 2)} statymo` : ''}.`, `Answered ${c.n}, mistakes ${c.bad}${c.bad ? `, average mistake ${pct(c.cost / c.bad, 2)} of the bet` : ''}.`) : L('Dar nebuvo.', 'Not seen yet.'));
    return { cls: c?.bad ? ' h' + heatBad(c.bad) : c ? ' done' : '', title, body: c?.bad ? <><b>{c.bad}</b><small>{letter(best)}</small></> : letter(best) };
  };
  return (
    <section class="panel under bjmap" aria-label={L('Klaidų žemėlapis', 'Mistake map')}>
      <div class="bjmap-top">
        <h2>{L('Klaidų žemėlapis', 'Mistake map')}</h2>
        <Seg label={L('Ką rodo lentelė', 'What the table shows')} value={view} onChange={setView} options={[['bad', L('Mano klaidos', 'My mistakes')], ['cost', L('Klaidų kaina', 'Cost of mistakes')]]} />
        {view === 'cost' && <Seg label={L('Pasirinktas veiksmas', 'Chosen action')} value={act} onChange={setAct} options={(['hit', 'stand', 'double', 'split'] as const).map((m) => [m, actName(m)] as const)} />}
      </div>
      <p class="legend keys">{(view === 'bad'
        ? [['h1', '1'], ['h2', '2'], ['h3', '3–4'], ['h4', L('5 ir daugiau klaidų', '5 or more mistakes')], ['done', L('be klaidų', 'no mistakes')]]
        : [['h1', L('iki 2 %', 'under 2%')], ['h2', L('2–10 %', '2–10%')], ['h3', L('10–30 %', '10–30%')], ['h4', L('30 % ir daugiau', '30% or more')], ['done', L('teisinga', 'correct')]]).map(([c, t]) => <span key={c}><i class={c} />{t}</span>)}</p>
      <div class="bjmap-grid">{PARTS.map(([kind, name]) => (
        <table key={kind}><caption>{name()}</caption><thead><tr><th scope="col">{L('Tu', 'You')}</th>{COLS.map((c) => <th scope="col" key={c}>{c}</th>)}</tr></thead>
          <tbody>{ROWS.filter((r) => r.kind === kind).map((r) => <tr key={r.id}><th scope="row">{r.name}</th>{COLS.map((_, i) => { const x = box(r.id, i); return <td key={i} class={'mc' + x.cls + (cellKey(r.id, i) === here ? ' here' : '')} title={x.title} data-k={cellKey(r.id, i)}>{x.body}</td>; })}</tr>)}</tbody></table>))}</div>
      <p class="soft small prose">{view === 'bad'
        ? L('Stulpelis – dalytojo korta, raidė – teisingas veiksmas: I imti, S stovėti, D dubliuoti, Sk skaidyti. Skaičius – kiek kartų čia suklydai.', 'Columns are the dealer’s card, the letter is the correct action: H hit, S stand, D double, P split. The number is how many mistakes you have made here.')
        : L('Skaičius – kiek procentų statymo vidutiniškai prarandi, jei vietoj teisingo veiksmo pasirenki šį.', 'The number is the percentage of the bet you lose on average by choosing this action instead of the correct one.')}</p>
      {worst.length > 0 && <div class="stack"><h3>{L('Brangiausios klaidos', 'Costliest mistakes')}</h3><div class="scroll"><table class="bjworst"><thead><tr><th>{L('Ranka', 'Hand')}</th><th>{L('Teisinga', 'Correct')}</th><th class="r">{L('Klaidų', 'Mistakes')}</th><th class="r">{L('Vidutinė kaina', 'Average cost')}</th></tr></thead>
        <tbody>{worst.map(([k, c]) => { const { row, col } = parseKey(k); return <tr key={k}><td>{rowById(row).name} {L('prieš', 'vs')} {COLS[col]}</td><td>{actName(right(row, col))}</td><td class="r">{c.bad} / {c.n}</td><td class="r">{pct(c.cost / c.bad, 1)}</td></tr>; })}</tbody></table></div></div>}
      <details><summary>{L('Kaip skaičiuojama ir kas kartojama', 'How this is calculated and what repeats')}</summary>
        <div class="prose"><Intro />
          <p>{L('Klaidos kaina yra teisingo ir pasirinkto veiksmo vidurkių skirtumas. Vidurkis imamas per visas dviejų kortų rankas, patenkančias į langelį, pagal tai, kaip dažnai jos pasitaiko dalinant iš 6 kaladžių. Dalytojas jau pasitikrino ir blackjack neturi, o po pirmo veiksmo toliau žaidžiama pagal lentelę.', 'The cost is the difference between the averages of the correct and the chosen action. The average covers all two-card hands in the cell, weighted by how often they are dealt from 6 decks. The dealer has checked and has no blackjack, and play after the first action follows the chart.')}</p>
          <p>{L('Poros skaičiuojamos atskirai: 16 lentelėje yra 10 ir 6 arba 9 ir 7, o 8 ir 8 turi savo eilutę. Lentelėje rodoma viso langelio kaina, todėl konkrečiai porai kortų ji gali šiek tiek skirtis.', 'Pairs are counted separately: 16 in the chart is 10 and 6 or 9 and 7, while 8 and 8 have their own row. The cost shown is for the whole cell, so it can differ slightly for one particular pair of cards.')}</p>
          <p>{L(`Situacijos čia parenkamos mokymuisi, ne tokiu dažnumu kaip žaidime. Langelis, kuriame suklydai, kartojamas dažniau, kol ${LEARNED} kartus iš eilės atsakai teisingai.`, `Situations are chosen for practice and do not come up as often as in the real game. A cell you got wrong comes back more often until you answer it correctly ${LEARNED} times in a row.`)}</p>
          <p class="soft small">{L('Klavišai: H imti, S stovėti, D dubliuoti, P skaidyti, tarpas – kita ranka.', 'Keys: H hit, S stand, D double, P split, Space next hand.')}</p></div></details>
      {Object.keys(map).length > 0 && <div class="bjclear">{sure
        ? <><span>{L('Ištrinti visus atsakymus?', 'Delete all answers?')}</span><button type="button" class="btn slim dark" onClick={() => { cells.value = {}; setSure(false); }}>{L('Ištrinti', 'Delete')}</button><button type="button" class="btn slim" onClick={() => setSure(false)}>{L('Palikti', 'Keep')}</button></>
        : <button type="button" class="btn slim" onClick={() => setSure(true)}>{L('Pradėti žemėlapį iš naujo', 'Start the map over')}</button>}</div>}
    </section>
  );
}
