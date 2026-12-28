import { lying, useLayout } from '../ui/kryptis';
import type { Text } from '../core/game';
import { settings } from '../app/bank';
import { First, Intro } from '../ui/first';
import { useRef, useEffect, useMemo, useState } from 'preact/hooks';
import { L, T, cr, crs, num, plural, signed } from '../app/i18n';
import { balance } from '../app/bank';
import { sfx } from '../app/audio';
import { Seg, Switch, Tabs, useKeys } from '../ui/bits';
import { UNIT } from '../core/units';
import { FairStream } from '../core/sg1';
import { STYLES, rangeOf, viesa } from '../core/poker/bots';
import { equity } from '../core/poker/equity';
import { CATS, bestHand, evalHand } from '../core/poker/eval';
import type { Variant } from '../core/poker/engine';
import { OMAHA, OmahaRules } from './omaha';
import { Felt, Mark, botName } from './Felt';
import { Peek } from './Peek';
import { Trainer } from './Trainer';
import { Week, syncWeek } from './Week';
import { HandLine, Replay, verdictOf } from './Review';
import { LEVELS, LEVEL_HANDS, PAYS, STAKES, act, chips, hands, leave, leaving, levelOf, mine, myOptions, newHand, prizeOf, pump, room, sitCash, sitMtt, sitSng, table, topUp, view, waiting, ahead, planAct, FLY, GAP, dealAt, dealNo, handSize, type Room } from './room';
import { turn } from '../app/moments';

const useUp = () => useLayout(() => innerWidth < 860 && !lying());

export function Stalas() {
  useEffect(() => pump(), []); useEffect(() => syncWeek(), [hands.value[0]?.at]);
  return <>{room.value ? <Play /> : <Lobby />}<Info /></>;
}

function Lobby() {
  const [mode, setMode] = useState<'cash' | 'sng'>('cash'), [n, setN] = useState(6), [bb, setBb] = useState(STAKES[1]), [fee, setFee] = useState(50 * UNIT), [va, setVa] = useState<Variant>(hands.value[0]?.variant ?? 'holdem'), omaha = va === 'omaha';
  const buy = 100 * bb, poor = balance.value < (mode === 'cash' ? 40 * bb : fee), sit = Math.min(buy, balance.value);
  return (
    <section class="lobby">
      <div class="lob-text">
        <h1>{L('Sėsk prie stalo', 'Take a seat')}</h1>
        <p>{omaha ? L('Pot-limit Omaha prieš šešių stilių botus: keturios kortos, iš jų žaidžia lygiai dvi, o kelti galima iki banko dydžio.', 'Pot-limit Omaha against bots with six styles: you get four cards and use exactly two, and a raise can be no bigger than the pot.') : L('Texas Hold’em prieš šešių stilių botus. Po kiekvienos rankos viename sakinyje sužinosi, kur suklydai ir kiek tai kainavo.', 'Texas Hold’em against bots with six styles. After every hand, one sentence tells you where you went wrong and what it cost.')}</p>
          <a class="btn lob-school" href="./mokykla.html">{L('Niekada nežaidei? Pradėk nuo mokyklos', 'Never played? Start with the school')}</a>
      </div>
      <div class="lob-form stack">
        <Seg value={mode} onChange={(m) => { setMode(m); if (m === 'cash' && n > 9) setN(6); }} options={[['cash', L('Laisvas stalas', 'Open table')], ['sng', L('Turnyras', 'Tournament')]]} />
        <div class="lob-two"><div class="field"><span class="lab">{mode === 'cash' ? L('Vietų prie stalo', 'Seats') : L('Žaidėjų turnyre', 'Players')}</span><Seg value={n} onChange={setN} options={(mode === 'cash' || omaha ? [2, 6, 9] : [2, 6, 9, 18, 27]).map((x) => [x, '' + x] as const)} /></div>
          <div class="field"><span class="lab">{L('Žaidimas', 'Game')}</span><Seg value={va} onChange={(v) => { setVa(v); if (v === 'omaha' && n > 9) setN(9); }} options={[['holdem', 'Hold’em'], ['omaha', 'Omaha']]} /></div></div>
        {mode === 'cash' ? <>
          <div class="field"><span class="lab">{L('Blindai', 'Blinds')} <em>{L('žaidimo kreditai', 'play credits')}</em></span><Seg value={bb} onChange={setBb} options={STAKES.map((x) => [x, `${crs(x / 2)}/${crs(x)}`] as const)} /></div>
          <p class="soft small">{L(`Prie stalo atsineši ${cr(sit)}. Atsistojus viskas, kas liko, grįžta į balansą. Banko mokesčio nėra.`, `You sit down with ${cr(sit)}. Whatever is left returns to your balance when you leave. No fee is taken from pots.`)}</p>
        </> : <>
          <div class="field"><span class="lab">{L('Įnašas', 'Entry')} <em>{L('žaidimo kreditai', 'play credits')}</em></span><Seg value={fee} onChange={setFee} options={[10, 50, 200, 1000].map((x) => [x * UNIT, num(x)] as const)} /></div>
          <p class="soft small">{L('Visi įnašai padalijami: ', 'All entries are paid out: ')}{PAYS[n].map((_, i) => L(`${i + 1}-a vieta ${cr(prizeOf(fee, n, i + 1))}`, `place ${i + 1} gets ${cr(prizeOf(fee, n, i + 1))}`)).join(', ')}. {L(`Blindai auga kas ${LEVEL_HANDS} rankas.`, `Blinds rise every ${LEVEL_HANDS} hands.`)}{n > 9 && L(` Pradedama prie ${Math.ceil(n / 6)} stalų. Kol sužaidi ranką, kiti stalai irgi sužaidžia po vieną.`, ` It starts at ${Math.ceil(n / 6)} tables. While you play a hand, every other table plays one too.`)}</p>
        </>}
        {omaha ? <First key="omaha" id="stalas/omaha" row={OMAHA} /> : <First key="holdem" />}
        <button class="btn main wide" disabled={poor} onClick={() => { sfx.bet(); if (mode === 'cash') sitCash(n, bb, sit, va); else if (n > 9) sitMtt(n, fee); else sitSng(n, fee, va); }}>{mode === 'cash' ? L('Sėsti prie stalo', 'Sit down') : L('Pradėti turnyrą', 'Start the tournament')}</button>
        {poor && <p class="small">{L('Neužtenka kreditų. Juos nemokamai papildysi paspaudęs balansą.', 'Not enough credits. Tap your balance for a free top-up.')}</p>}
      </div>
    </section>
  );
}

function Play() {
  const r = room.value!, v = view.value, up = useUp(), me = r.me, h = v?.hand ?? null, bots = r.seats.map((s) => s.bot), last = hands.value[0], done = r.done;
  const fmt = (x: number) => chips(x, r), my = v?.cards.holes[me], pot = h && !v!.result ? h.put.reduce((a, b) => a + b, 0) : 0, stack = r.seats[me].stack, broke = r.mode === 'cash' && !v?.live && stack < r.bb;
  const inHand = h && !h.folded[me], cat = inHand && my && v!.board.length ? CATS[evalHand(my, v!.board) >> 20] : null;
  const odds = useMemo(() => { if (!table.value.odds || !h || !my || !inHand || h.over) return null; const s = viesa(h, v!.board, r.seen), o = h.folded.flatMap((f, j) => (f || j === me ? [] : [j])); return equity(my, v!.board, o.map((j) => rangeOf(s, j)), my.length > 2 ? 1200 : 3000, new FairStream('sansai', 'x', h.log.length)); }, [table.value.odds, h?.log.length, h?.street, v?.live, r.hands]);
  const best = v?.result && v.shown.length ? (() => { const w = v.result!.win.findIndex((x, i) => x > 0 && v.shown.includes(i)); return w < 0 ? [] : bestHand(v.cards.holes[w], v.board); })() : [];
  const winners = v?.result ? v.result.win.flatMap((x, i) => (x > 0 ? [i] : [])) : [];
  const [peek, setPeek] = useState<number | null>(null);
  const lev = levelOf(r.hands), shownCards = v?.board.length ?? 0, before = useRef(shownCards);
  useEffect(() => { const from = before.current; before.current = shownCards; if (shownCards > from) for (let k = from; k < shownCards; k++) turn(k < 3 && !settings.value.fast ? k * 0.11 : 0); }, [shownCards]);
  useEffect(() => { if (up) document.querySelector('.play')?.scrollIntoView({ block: 'start' }); }, []);
  return (
    <section class="play">
      <div class="room-top">
        <span>{r.variant === 'omaha' && 'Omaha, '}{r.variant === 'omaha' ? L(r.mode === 'cash' ? 'blindai' : 'turnyras, blindai', r.mode === 'cash' ? 'blinds' : 'tournament, blinds') : r.mode === 'cash' ? L('Blindai', 'Blinds') : L('Turnyras, blindai', 'Tournament, blinds')} <b>{fmt(v?.live ? h!.sb : r.sb)}/{fmt(v?.live ? h!.bb : r.bb)}</b>{r.mode === 'sng' && LEVELS[lev + 1] && !done && <em class="soft"> {L(`kitas lygis po ${LEVEL_HANDS - (r.hands % LEVEL_HANDS)} ${plural(LEVEL_HANDS - (r.hands % LEVEL_HANDS), 'rankos', 'rankų', 'rankų')}`, `next level in ${LEVEL_HANDS - (r.hands % LEVEL_HANDS)} ${LEVEL_HANDS - (r.hands % LEVEL_HANDS) === 1 ? 'hand' : 'hands'}`)}</em>}</span>
        <Switch on={table.value.odds} set={(odds) => (table.value = { ...table.value, odds })}>{L('Tikimybės', 'Odds')}</Switch>
        <button class="btn slim" onClick={leave}>{leaving.value ? L('Lieku', 'Stay') : v?.live && !up ? L('Atsistoti po rankos', 'Leave after hand') : L('Atsistoti', 'Leave')}</button>
      </div>
      {r.mtt && !done && <Field r={r} />}
      <div class="stage oak">
        <Felt peek={h ? (i) => setPeek(i === peek ? null : i) : undefined} deal={h && !settings.value.fast ? dealNo.value : 0} at={(i, k) => dealAt(h!.button, h!.start, i, k)} flip={h ? handSize(h.variant) * h.start.filter((x) => x > 0).length * GAP + FLY : 0} hand={h} me={me} bots={bots} stacks={h ? h.stacks : r.seats.map((s) => s.stack)} board={v?.board ?? []} pot={pot} fmt={fmt} up={up} best={best} win={v?.result?.win} places={r.seats.map((s) => s.place)}
          cards={(i) => (!v || !h || !h.start[i] ? undefined : i === me ? (h.folded[me] && !v.result ? undefined : v.cards.holes[me]) : v.shown.includes(i) ? v.cards.holes[i] : h.folded[i] || v.result ? undefined : null)}>
          <div class="say" aria-live="polite">{v?.result ? L('Laimi ', '') + winners.map((w) => (w === me ? L('tu', 'You') : botName(bots, w))).join(L(' ir ', ' and ')) + L('', winners.length > 1 || winners[0] === me ? ' win' : ' wins') + (v.shown.length && winners.length === 1 ? ': ' + T(CATS[evalHand(v.cards.holes[winners[0]], v.board) >> 20]) : '') : cat ? T(cat) : ''}</div>
        </Felt>
        {peek !== null && h && <Peek key={peek} i={peek} h={h} r={r} bots={bots} fmt={fmt} close={() => setPeek(null)} />}
      </div>
      <div class="panel acts-bar">
        {done ? <div class="row"><p class="big-line">{L(`${done.place}-a vieta iš ${r.mtt?.n ?? r.seats.length}. `, `Place ${done.place} of ${r.mtt?.n ?? r.seats.length}. `)}{done.prize ? L(`Gauni ${cr(done.prize)}.`, `You get ${cr(done.prize)}.`) : L('Įnašas atiteko pirmoms vietoms.', 'Your entry fee went to the top places.')}</p><button class="btn main" onClick={leave}>{L('Grįžti prie stalų', 'Back to the tables')}</button></div>
          : broke ? <div class="row"><p class="big-line">{L('Žetonai prie stalo baigėsi.', 'You are out of chips at this table.')}</p><button class="btn main" disabled={balance.value < r.bb} onClick={topUp}>{L(`Papildyti iki ${crs(100 * r.bb)}`, `Top up to ${crs(100 * r.bb)}`)}</button><button class="btn" onClick={leave}>{L('Atsistoti', 'Leave')}</button></div>
            : myOptions.value ? <Bets odds={odds} pot={pot} fmt={fmt} />
              : v?.result ? <div class="row between"><p class="verd">{last && verdictOf(last)}</p><button class="btn main" onClick={() => newHand()}>{L('Kita ranka', 'Next hand')}{table.value.auto && waiting.value > Date.now() && <i key={waiting.value} class="cool" style={`animation-duration:${waiting.value - Date.now()}ms`} />}</button></div>
                : ahead.value ? <Ahead who={botName(bots, h!.toAct)} fmt={fmt} />
                : <p class="soft wait-line">{h && h.toAct >= 0 ? L('Galvoja ', 'Thinking: ') + botName(bots, h.toAct) : h ? L('Lenta atverčiama', 'Dealing the board') : L('Dalijama', 'Dealing')}{h?.folded[me] && !h.over ? L('. Tu metei, todėl ranka baigiama greičiau.', '. You folded, so the hand plays out faster.') : ''}</p>}
      </div>
      {r.mode === 'cash' && !v?.live && !broke && stack < 60 * r.bb && <button class="btn slim" style="margin-top:8px" onClick={topUp}>{L(`Papildyti iki ${crs(100 * r.bb)}`, `Top up to ${crs(100 * r.bb)}`)}</button>}
    </section>
  );
}

/** Viso turnyro būklė: kiek liko, kelintas esi pagal žetonus, kas pasikeitė po rankos. */
function Field({ r }: { r: Room }) {
  const { m, n, note, ids } = r.mtt!, live = m.players.filter((p) => p.stack > 0), mine = m.players[0].stack, at = 1 + live.filter((p) => p.stack > mine).length, paid = PAYS[n].length, my = m.tables.findIndex((t) => t.ids.includes(0)), moved = note?.moved.includes(0) || (!!note?.closed && my >= 0 && m.tables[my].ids.some((i) => !ids.includes(i)));
  const news = !note ? '' : m.tables.length === 1 && note.closed ? L('Kita ranka – finalinis stalas.', 'Next hand: the final table.') : note.moved.includes(0) ? L('Kitą ranką sėsi prie kito stalo.', 'Next hand you sit at another table.') : moved ? L('Prie tavo stalo sėda nauji žaidėjai.', 'New players join your table.') : note.out ? L(`Šią ranką iškrito ${note.out}.`, `${note.out} out this hand.`) : '';
  return <p class="field-line" aria-live="polite"><span>{L('Liko', 'Left')} <b>{live.length}</b>/{n}</span><span>{L('Tavo vieta', 'Your place')} <b>{at}</b></span><span>{m.tables.length > 1 ? L(`Stalų ${m.tables.length}`, `${m.tables.length} tables`) : L('Finalinis stalas', 'Final table')}</span><span class="hide-m">{L(`Moka ${paid} vietoms`, `${paid} places paid`)}</span>{news && <em>{news}</em>}</p>;
}

/** Kol galvoja kiti: ėjimą galima pasirinkti iš anksto. Vietos tos pačios kaip tikrų mygtukų. */
function Ahead({ who, fmt }: { who: string; fmt: (x: number) => string }) {
  const { owed, picked } = ahead.value!, second = owed ? 'call' : 'check';
  useKeys({ f: () => planAct('fold'), c: () => planAct(second) });
  return (
    <div class="ahead">
      <p class="soft"><span>{L('Galvoja ', 'Thinking: ') + who}.</span> {picked ? L('Žaidi iškart, kai ateis eilė.', 'You act as soon as it is your turn.') : L('Gali pasirinkti iš anksto.', 'You can choose in advance.')}</p>
      <div class="mainacts">
        <button class="btn dark" aria-pressed={picked === 'fold'} onClick={() => planAct('fold')}>{owed ? L('Mesti', 'Fold') : L('Nestatyti arba mesti', 'Check or fold')}</button>
        <button class="btn call" aria-pressed={picked === second} onClick={() => planAct(second)}>{owed ? <>{L('Atsakyti', 'Call')} <b>{fmt(owed)}</b></> : L('Tik nestatyti', 'Check only')}</button>
      </div>
    </div>
  );
}

function Bets({ odds, pot, fmt }: { odds: number | null; pot: number; fmt: (x: number) => string }) {
  const o = myOptions.value!, h = view.value!.hand, me = o.seat, min = o.minRaiseTo ?? 0, max = o.maxRaiseTo ?? 0, step = h.bb / 2;
  const snap = (x: number) => (x >= max - step ? max : Math.max(min, Math.min(max, Math.round(x / step) * step)));
  const [to, setTo] = useState(() => snap(h.street === 0 ? h.cur * 2.5 : h.cur + (pot + o.toCall) * 0.6));
  useEffect(() => setTo(snap(h.street === 0 ? h.cur * 2.5 : h.cur + (pot + o.toCall) * 0.6)), [h.log.length, h.street]);
  const canRaise = o.minRaiseTo !== null, need = o.toCall / (pot + o.toCall), share = (k: number) => snap(h.cur + (pot + o.toCall) * k);
  /* Pirma ketvirtį sekundės paspaudimas skirtas dar ankstesniam ekranui, todėl neskaičiuojamas. */
  const born = useRef(Date.now()); useEffect(() => { born.current = Date.now(); }, [h.log.length]); const tap = (f: () => void) => () => { if (Date.now() - born.current > 250) f(); };
  const nudge = (k: number) => setTo((t) => { const x = snap(t + k * step); return x === t && k < 0 ? snap(t - 2 * step) : x; });
  const hold = useRef(0), stop = () => { clearTimeout(hold.current); hold.current = 0; }, press = (k: number) => { stop(); const again = (ms: number) => { hold.current = setTimeout(() => { nudge(k * 2); again(70); }, ms) as unknown as number; }; again(420); };
  useEffect(() => stop, []);
  const unit = room.value!.mode === 'cash' ? UNIT : 1, [txt, setTxt] = useState<string | null>(null);
  const type = (s: string) => { setTxt(s); const x = Number(s.replace(/\s/g, '').replace(',', '.')), g = Math.min(step, unit); if (s && x >= 0) setTo(Math.max(min, Math.min(max, Math.round((x * unit) / g) * g))); };
  const Step = (k: number) => <button type="button" class="btn slim stp" aria-label={k < 0 ? L('Mažiau', 'Less') : L('Daugiau', 'More')} disabled={k < 0 ? to <= min : to >= max} onClick={() => nudge(k)} onPointerDown={() => press(k)} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}>{k < 0 ? '−' : '+'}</button>;
  const size = h.street === 0 && h.cur <= h.bb ? num(to / h.bb, 1, 0) + ' BB' : L(`${num((100 * (to - h.cur)) / (pot + o.toCall))} % banko`, `${num((100 * (to - h.cur)) / (pot + o.toCall))}% of pot`);
  const check = () => act(o.toCall ? 'call' : 'check'), raise = () => canRaise && act('raiseTo', to), most = to === max, allIn = max === h.bet[me] + h.stacks[me], all = most && allIn, cap = !!h.variant;
  useKeys({ f: () => (o.toCall ? act('fold') : act('check')), c: check, r: raise, arrowup: () => nudge(2), arrowdown: () => nudge(-2) });
  return (
    <div class="bets">
      {odds !== null && <p class="oddsline">{L(`Laimėtum apie ${num(odds * 100)} %`, `You win about ${num(odds * 100)}%`)}{o.toCall ? L(`, o atsakyti verta nuo ${num(need * 100)} %.`, `; calling is worth it from ${num(need * 100)}%.`) : '.'} <span class="soft">{L('Pagal tai, kaip varžovai žaidė šią ranką.', 'Judging by how opponents played this hand.')}</span></p>}
      {canRaise && <div class="sizer">
        <div class="presets">{h.street === 0 && h.cur <= h.bb ? (cap ? [2, 2.5, 3] : [2, 2.5, 3, 4]).map((k) => <button key={k} class="btn slim" aria-pressed={!most && to === snap(h.bb * k)} onClick={() => setTo(snap(h.bb * k))}>{num(k, 1, 0)} BB</button>) : ([[1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [1, L('bankas', 'pot')]] as [number, string][]).slice(0, cap ? 3 : 4).map(([k, l]) => <button key={l} class="btn slim" aria-pressed={!most && to === share(k)} onClick={() => setTo(share(k))}>{l}</button>)}<button class="btn slim" aria-pressed={most} onClick={() => setTo(max)}>{allIn ? L('viskas', 'all in') : L('bankas', 'pot')}</button></div>
        <div class="fine">{Step(-1)}<input type="range" min={min} max={max} step={step} value={to} aria-label={L('Pakėlimo dydis', 'Raise size')} onInput={(e) => setTo(snap(+e.currentTarget.value))} />{Step(1)}
          <input class="exact" inputMode="decimal" autocomplete="off" aria-label={L('Tiksli suma', 'Exact amount')} value={txt ?? num(to / unit, unit === 1 || !(to % unit) ? 0 : 2)} onFocus={(e) => e.currentTarget.select()} onInput={(e) => type(e.currentTarget.value)} onBlur={() => setTxt(null)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} /></div>
      </div>}
      <div class="mainacts">
        {o.toCall > 0 && <button class="btn dark" onClick={tap(() => act('fold'))}>{L('Mesti', 'Fold')}</button>}
        <button class="btn call" onClick={tap(check)}>{o.toCall ? <>{L('Atsakyti', 'Call')} <b>{fmt(o.toCall)}</b></> : L('Nestatyti', 'Check')}</button>
        {canRaise && <button class="btn main" onClick={tap(raise)}>{all ? L('Viskas', 'All in') : h.cur ? L('Kelti iki', 'Raise to') : L('Statyti', 'Bet')} <b>{fmt(to)}</b><small>{size}</small></button>}
      </div>
      <span class="sr">{L('Tavo eilė', 'Your turn')} {me}</span>
    </div>
  );
}

/** Ką reiškia derinių vardai, nuo stipriausio (CATS atvirkščia tvarka). */
const WHAT: (Text | null)[] = [['penkios iš eilės tos pačios rūšies', 'five in a row of the same suit'], null, ['trys vienodos ir pora', 'three of a kind and a pair'], ['penkios tos pačios rūšies, pvz., širdys', 'five of the same suit, e.g. hearts'], ['penkios iš eilės', 'five in a row, mixed suits'], null, null, null, ['kai nieko nėra, lemia didžiausia', 'with nothing else, the highest card counts']];
function Info() {
  const omaha = (room.value ?? hands.value[0])?.variant === 'omaha', up = useUp(), [open, setOpen] = useState<number | null>(null), list = hands.value, cur = list.find((x) => x.id === open) ?? list[0], t = mine.value, per = (a: number, b: number) => (b ? num((100 * a) / b) + ' %' : '–');
  const near = [...STYLES].sort((a, b) => Math.hypot(a.target.vpip - (100 * t.vpip) / t.hands, a.target.pfr - (100 * t.pfr) / t.hands) - Math.hypot(b.target.vpip - (100 * t.vpip) / t.hands, b.target.pfr - (100 * t.pfr) / t.hands))[0];
  return <Tabs tabs={[
    ...(list.length ? [{ label: L('Rankų analizė', 'Hand review'), body: () => (
      <div class="stack">
        <p class="verdict-line">{verdictOf(cur)}</p>
        <Replay key={cur.at} r={cur} up={up} />
        <HandLine r={cur} />
        <div class="scroll"><table class="hist"><thead><tr><th>{L('Ranka', 'Hand')}</th><th>{L('Pastaba', 'Note')}</th><th class="r">{L('Rezultatas', 'Result')}</th></tr></thead><tbody>{list.slice(0, 20).map((x) => <tr key={x.at} class={x === cur ? 'on' : ''}><td><button class="linkbtn" onClick={() => setOpen(x.id)}>{L('nr.', 'no.')} {x.id}</button></td><td>{x === cur ? L('atidaryta viršuje', 'open above') : <Lazy r={x} />}</td><td class={'r ' + (x.net > 0 ? 'good' : '')}>{x.mode === 'cash' ? signed(x.net) : (x.net > 0 ? '+' : x.net < 0 ? '−' : '') + chips(Math.abs(x.net), x)}</td></tr>)}</tbody></table></div>
        <p class="soft small prose">{L('Vertinimas apytikslis: galimos varžovų kortos spėjamos iš jų veiksmų ir ankstesnių rankų, tikrų kortų analizė nenaudoja. Sėkmė vertinimo nekeičia.', 'The assessment is approximate: the cards opponents may hold are guessed from their actions and earlier hands, and their real cards are not used. Luck does not change it.')}</p>
      </div>) }] : []),
    // Sėdint prie stalo treniruoklio nėra: jo „Mesti“ ir „Atsakyti“ painiotųsi su tikrais
    ...(room.value ? [] : [{ label: L('Treniruoklis', 'Trainer'), body: () => omaha ? <div class="stack"><p class="soft small prose">{L('Treniruoklyje – tik Texas Hold’em situacijos su dviem kortomis.', 'The trainer covers Texas Hold’em situations with two cards only.')}</p><Trainer /></div> : <Trainer /> }]),
    { label: L('Silpnos vietos', 'Weak spots'), body: () => omaha ? <div class="stack"><p class="soft small prose">{L('Čia skaičiuojamos tik Texas Hold’em rankos.', 'Only Texas Hold’em hands are counted here.')}</p><Week /></div> : <Week /> },
    { label: L('Varžovai', 'Opponents'), body: () => (
      <div class="stack"><div class="botlist">{STYLES.map((s) => <div key={s.id}><Mark id={s.id} /><h3>{T(s.name)} <small>{L('botas', 'bot')}</small></h3><p>{T(s.about)}</p><p class="soft small">{L(`žaidžia ${s.target.vpip} % rankų, kelia ${s.target.pfr} %`, `plays ${s.target.vpip}% of hands, raises ${s.target.pfr}%`)}</p></div>)}</div>
        <p class="soft small prose">{L('Visi varžovai yra botai. Kiekvienas mato tik savo kortas, lentą ir visų statymus – lygiai tiek pat, kiek tu.', 'All opponents are bots. Each sees only its own cards, the board and everyone’s bets, just like you.')}</p></div>) },
    { label: L('Tavo stilius', 'Your style'), body: () => t.hands < 1 ? <p class="soft">{omaha ? L('Stilius skaičiuojamas tik iš Texas Hold’em rankų.', 'Your style is measured from Texas Hold’em hands only.') : L('Sužaisk pirmą ranką.', 'Play your first hand.')}</p> : (
      <div class="stack prose"><dl class="kv"><dt>{L('Sužaista rankų', 'Hands played')}</dt><dd>{num(t.hands)}</dd><dt>{L('Įeini į banką savo noru (VPIP)', 'You put chips in by choice (VPIP)')}</dt><dd>{per(t.vpip, t.hands)}</dd><dt>{L('Keli prieš flopą (PFR)', 'You raise before the flop (PFR)')}</dt><dd>{per(t.pfr, t.hands)}</dd><dt>{L('Keli prieš kėlusį (3-bet)', 'You raise a raiser (3-bet)')}</dt><dd>{per(t.three, t.threeN)}</dd><dt>{L('Statymai ir pakėlimai vienam atsakymui', 'Bets and raises per call')}</dt><dd>{t.calls ? num(t.agg / t.calls, 1) : '–'}</dd><dt>{L('Rezultatas per 100 rankų', 'Result per 100 hands')}</dt><dd>{(t.net > 0 ? '+' : t.net < 0 ? '−' : '') + num(Math.abs((100 * t.net) / t.hands), 1)} BB</dd></dl>
        <p>{t.hands < 50 ? L(`Stilių galima spręsti maždaug nuo 50 rankų, dabar jų ${t.hands}.`, `Your style starts to show after about 50 hands; you have played ${t.hands}.`) : L(`Labiausiai panašus į botą „${near.name[0]}“: ${near.about[0]}.`, `Closest to the bot “${near.name[1]}”: ${near.about[1]}.`)}</p></div>) },
    { label: L('Taisyklės', 'Rules'), body: () => (
      <div class="prose"><div class="stack">{omaha ? <OmahaRules /> : <><Intro /><p>{L('Gauni dvi kortas, ant stalo atverčiamos penkios. Laimi geriausia penkių kortų ranka arba tas, kuris lieka, kai visi kiti numeta.', 'You get two cards of your own and five shared cards are dealt on the table. The best five-card hand wins, or the last player left when everyone else folds.')}</p></>}<p>{L('Savo eilę gali nestatyti (kol niekas nestatė), atsakyti (įdėti tiek pat), kelti (įdėti daugiau) arba mesti (pasitraukti ir prarasti, ką įdėjai).', 'On your turn you can check (if nobody has bet), call (put in the same), raise (put in more) or fold (drop out and lose what you put in).')}</p><p>{L('Rankos nuo stipriausios:', 'Hands from the strongest:')}</p></div>
        <ol>{[...CATS].reverse().map((c, i) => <li key={c[1]}>{T(c)}{WHAT[i] && ' – ' + T(WHAT[i]!)}</li>)}</ol>
        <ul><li>{L('Blindai – privalomi statymai prieš kortas: mažąjį ir didįjį (BB) kiekvieną ranką moka vis kiti du žaidėjai.', 'Blinds are forced bets before the cards: the small and the big blind (BB) are paid by two players, and the duty moves round every hand.')}</li><li>{L('Mygtukas – dalytojo ženklas. Atvertus kortas jo savininkas veikia paskutinis, o tai pranašumas.', 'The button marks the dealer. Once shared cards are out, that player acts last, which is an advantage.')}</li><li>{L('Bendros kortos atverčiamos trimis kartais: flopas (3), turnas (1) ir riveris (1). Prieš kiekvieną ir po paskutinio statoma.', 'The shared cards come in three steps: the flop (3), the turn (1) and the river (1), with betting before each and after the last.')}</li>{omaha && <li>{L('Didžiausias pakėlimas – banko dydžio: atsakai į statymą ir pridedi tiek, kiek tada būtų banke. „Viskas“ galima tik tada, kai tavo žetonų ne daugiau.', 'The largest raise is the size of the pot: you call the bet and add as much as the pot would then hold. You can go all in only if you have no more chips than that.')}</li>}<li>{L('Kelti reikia bent tiek, kiek kėlė paskutinis. Jei kas nors stato viską, bet mažiau, jau veikę žaidėjai gali tik atsakyti arba mesti.', 'A raise must be at least as big as the last one. If someone goes all in for less, players who have already acted can only call or fold.')}</li><li>{L('Statęs viską, iš kiekvieno varžovo gali laimėti tik tiek, kiek pats įdėjai. Dėl likusių žetonų kiti varžosi atskirame (šoniniame) banke.', 'If you are all in, you can win from each opponent only as much as you put in. The others play for the rest in a separate side pot.')}</li><li>{L('Banko mokesčio nėra, visi žetonai atitenka žaidėjams.', 'No fee is taken from the pot; every chip goes to the players.')}</li><li>{L('Kaladė kiekvienai rankai maišoma iš tavo sėklos ir rankos numerio, todėl dalijimą gali patikrinti.', 'The deck for every hand comes from your seed and the hand number, so you can verify the deal.')}</li></ul>
        <p class="soft small">{L('Klavišai: F mesti, C atsakyti arba nestatyti, R kelti, ↑ ↓ keisti dydį.', 'Keys: F fold, C call or check, R raise, ↑ ↓ change the size.')}</p></div>) },
  ]} />;
}
/** Analizė skaičiuojama tik kai eilutė jau matoma ir naršyklė laisva. */
function Lazy({ r }: { r: (typeof hands.value)[number] }) {
  const [t, set] = useState(''); useEffect(() => { const k = setTimeout(() => set(verdictOf(r)), 60 + Math.random() * 500); return () => clearTimeout(k); }, [r.at]);
  return <>{t || '…'}</>;
}
