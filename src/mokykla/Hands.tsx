import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { L, T, clock, num } from '../app/i18n';
import { limits, now, onBreak, settings } from '../app/bank';
import { reduced } from '../ui/canvas';
import { Felt } from '../stalas/Felt';
import { CATS, bestFive, evalCards } from '../core/poker/eval';
import { styleOf } from '../core/poker/bots';
import { options, type ActKind } from '../core/poker/engine';
import { BB, BOT, BOTS, HANDS, LESSON_RULES, ME, SB, SEEDS, START, botMove, finish, newLive, laterOf, needOf, priceOf, stateOf, waiting, type Live } from '../core/poker/mokykla';
import { live, setLive } from './progress';

const fresh = (l: number) => newLive(l, Math.floor(Math.random() * SEEDS)), signed = (x: number) => (x > 0 ? '+' : x < 0 ? '−' : '') + num(Math.abs(x));
export function Hands({ l, back, done }: { l: number; back: () => void; done: () => void }) {
  const v = live.value[l], [up, setUp] = useState(innerWidth < 860), box = useRef<HTMLElement>(null), btn = useRef<HTMLButtonElement>(null), rest = onBreak.value;
  useEffect(() => { const f = () => setUp(innerWidth < 860); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  const s = useMemo(() => v && stateOf(v), [v]), end = useMemo(() => (v && s?.hand.over ? finish(v) : null), [v]);
  const move = (kind: ActKind, to = 0) => { const x = live.value[l]; if (x && x === v && !stateOf(x).hand.over) setLive(l, { ...x, moves: [...x.moves, [kind, to]] }); };
  const theirs = !!s && !rest && !s.hand.over && s.hand.toAct === BOT;
  useEffect(() => { if (!theirs || !v) return; const t = setTimeout(() => move(...botMove(v, s!)), settings.value.fast || reduced() ? 150 : 750); return () => clearTimeout(t); }, [v, theirs]);
  useEffect(() => { if (end) btn.current?.focus({ preventScroll: true }); }, [end]);
  useEffect(() => { if (!v) return; const k = requestAnimationFrame(() => box.current?.scrollIntoView({ block: 'start' })); return () => cancelAnimationFrame(k); }, [!v, v?.k, !!end]);
  const bot = styleOf(BOTS[l]);
  if (rest) return <section class="panel stack"><h2>{L('Tavo pertrauka', 'Your break')}</h2><p>{L(`Per pertrauką rankos nedalijamos, grįš po ${clock(limits.value.breakUntil - now.value)}. Pamokų ekranus skaityti gali.`, `No hands are dealt during a break; they return in ${clock(limits.value.breakUntil - now.value)}. You can still read the lesson screens.`)}</p><button type="button" class="btn mk-start" onClick={back}>{L('Atgal į pamoką', 'Back to the lesson')}</button></section>;
  if (!v || !s) return (
    <section class="tr-stage mk-step"><h2>{L('Penkios rankos prieš vieną botą', 'Five hands against one bot')}</h2>
      <p class="mk-rule"><b>{L('Taisyklė.', 'The rule.')}</b> {T(LESSON_RULES[l])}</p>
      <p>{L(`Varžovas – botas „${bot.name[0]}“: ${bot.about[0]}. Kiekvieną ranką abu pradedate su ${num(START)} mokyklos žetonų, blindai ${SB} ir ${BB}.`, `Your opponent is the bot “${bot.name[1]}”: ${bot.about[1]}. You both start every hand with ${num(START)} school chips; the blinds are ${SB} and ${BB}.`)}</p>
      <p>{L('Mokyklos kortos parinktos pamokai, kad jos tema tikrai pasitaikytų. Prie tikro stalo kortos atsitiktinės. Po kiekvienos rankos boto kortos parodomos.', 'School cards are picked for the lesson, so that its topic really comes up. At the real table the cards are random. After each hand the bot’s cards are shown.')}</p>
      <div class="row"><button type="button" class="btn mk-ghost" onClick={back}>{L('Atgal', 'Back')}</button><button type="button" class="btn main" onClick={() => setLive(l, fresh(l))}>{L('Dalyti kortas', 'Deal the cards')}</button></div></section>
  );
  const h = s.hand, pot = h.over ? 0 : h.put[0] + h.put[1], mine = s.board.length ? CATS[evalCards([...s.cards.me, ...s.board]) >> 20] : null, show = !!end && !h.folded[ME] && !h.folded[BOT], w = end ? end.result.win.findIndex((x) => x > 0) : -1;
  const best = l === 5 && end && s.board.length > 3 ? bestFive([...s.cards.me, ...s.board]) : show ? bestFive([...(w === BOT ? s.cards.bot : s.cards.me), ...s.board]) : [];
  const net = end ? [...v.net, end.net] : v.net, sum = net.reduce((a, b) => a + b, 0), split = !!end && end.result.win.every((x) => x > 0);
  const next = () => { if (v.k + 1 >= HANDS) return done(); setLive(l, { ...v, k: v.k + 1, moves: [], net }); };
  return (
    <section class="play mk-play" ref={box}>
      <div class="room-top"><span>{L('Ranka', 'Hand')} <b>{v.k + 1}/{HANDS}</b><em class="soft"> {L('mokyklos kortos parinktos pamokai', 'school cards picked for the lesson')}</em></span><span class="mk-sum">{L('Žetonai', 'Chips')} <b>{signed(sum)}</b></span></div>
      <div class="stage oak">
        <Felt key={v.k} hand={h} me={ME} bots={[null, BOTS[l]]} stacks={end ? end.result.stacks : h.stacks} board={s.board} pot={pot} fmt={(x) => num(x)} up={up} best={best} win={end?.result.win} cards={(i) => (i === ME ? s.cards.me : end ? s.cards.bot : null)}>
          <div class="say" aria-live="polite">{end ? (split ? L('Lygiosios, bankas pusiau', 'A tie, the pot is split') : w === ME ? L('Laimi tu', 'You win') : L('Laimi botas', 'The bot wins')) : mine ? T(mine) : ''}</div>
        </Felt>
      </div>
      <div class="panel acts-bar">
        {end ? <div class="mk-coach"><p class="verd" aria-live="polite">{T(end.coach)}</p><button ref={btn} type="button" class="btn main" onClick={next}>{v.k + 1 < HANDS ? L('Kita ranka', 'Next hand') : L('Baigti pamoką', 'Finish the lesson')}</button></div>
          : h.toAct === ME ? <Acts key={v.moves.length} v={v} move={move} /> : <p class="soft wait-line">{L('Botas galvoja', 'The bot is thinking')}</p>}
      </div>
    </section>
  );
}

function Acts({ v, move }: { v: Live; move: (k: ActKind, to?: number) => void }) {
  const st = stateOf(v), h = st.hand, o = options(h), pot = h.put[0] + h.put[1], can = o.minRaiseTo !== null, min = o.minRaiseTo ?? 0, max = o.maxRaiseTo ?? 0, first = h.street === 0 && h.cur <= BB;
  const at = (k: number) => Math.max(min, Math.min(max, Math.round((h.cur + (pot + o.toCall) * k) / 10) * 10)), blinds = o.toCall ? 3 : 4, usual = first ? blinds * BB : at(2 / 3), price = { toCall: o.toCall, pot, later: laterOf(h, o.toCall) }, full = Math.ceil(priceOf(price) * 100), need = Math.ceil(needOf(price, waiting(st.cards.me, st.board)) * 100);
  const sizes = ([[L('mažiausiai', 'smallest'), min], first ? [L(`${blinds} blindai`, `${blinds} blinds`), usual] : [L('⅔ banko', '⅔ pot'), usual], [L('bankas', 'pot'), at(1)], [L('viskas', 'all in'), max]] as [string, number][]).filter(([, x], i, a) => a.findIndex(([, y]) => y === x) === i);
  const [to, setTo] = useState(usual);
  return (
    <div class="mk-acts">
      <p class="mk-hint">{o.toCall ? L(`Atsakyti kainuoja ${num(o.toCall)}, banke ${num(pot)}.`, `Calling costs ${num(o.toCall)}; the pot is ${num(pot)}.`) + (v.l >= 7 ? (need < full ? L(` Kaina ${full} %, laukiant kortos užtenka ${need} %.`, ` The price is ${full}%; waiting for a card, ${need}% is enough.`) : L(` Reikia laimėti bent ${full} %.`, ` You need to win at least ${full}%.`)) : '') : L('Mokėti nieko nereikia: gali nestatyti nemokamai.', 'Nothing to pay: you can check for free.')}</p>
      {can && <div class="presets" role="group" aria-label={L('Statymo dydis', 'Bet size')}>{sizes.map(([t, x]) => <button key={t} type="button" class="btn slim" aria-pressed={x === to} onClick={() => setTo(x)}>{t}</button>)}</div>}
      <div class="mainacts">
        {o.toCall > 0 && <button type="button" class="btn dark" onClick={() => move('fold')}>{L('Mesti', 'Fold')}</button>}
        <button type="button" class="btn call" onClick={() => move(o.toCall ? 'call' : 'check')}>{o.toCall ? <>{L('Atsakyti', 'Call')} <b>{num(o.toCall)}</b></> : L('Nestatyti', 'Check')}</button>
        {can && <button type="button" class="btn main" onClick={() => move('raiseTo', to)}>{to === max ? L('Viskas', 'All in') : h.cur ? L('Kelti iki', 'Raise to') : L('Statyti', 'Bet')} <b>{num(to)}</b></button>}
      </div>
    </div>
  );
}
