import { useEffect, useRef, useState } from 'preact/hooks';
import { L, T, num, pct } from '../app/i18n';
import { Card } from '../ui/cards';
import { CATS, evalCards } from '../core/poker/eval';
import { priceOf } from '../core/poker/mokykla';
import { cardsIn, known, type Step } from '../core/poker/pamokos';
import type { Text } from '../core/game';

export const Cards = ({ t, w = 58 }: { t: string; w?: number }) => <span class="mk-cards">{cardsIn(t).map((c, i) => <Card key={c ?? i} c={c} w={w} />)}</span>;
type Said = { ok: boolean; why: Text; better?: Text } | null;

export function StepView({ s, next, back, last }: { s: Step; next: () => void; back?: () => void; last: boolean }) {
  const [said, say] = useState<Said>(null), [ready, setReady] = useState(s.k === 'say' || s.k === 'ladder' || s.k === 'price'), go = useRef<HTMLButtonElement>(null);
  const answer = (x: Said) => { say(x); setReady(true); };
  useEffect(() => { if (said) { go.current?.focus({ preventScroll: true }); go.current?.closest('.mk-foot')?.scrollIntoView({ block: 'nearest' }); } }, [said]);
  return (
    <section class="tr-stage mk-step">
      <h2>{T(s.text)}</h2>
      {s.rows && <div class="mk-rows">{s.rows.map(([label, c]) => <div key={c}><small>{T(label)}</small><Cards t={c} /></div>)}</div>}
      <Body s={s} said={said} answer={answer} ready={() => setReady(true)} />
      <div class="mk-foot">
        <div class="mk-why" aria-live="polite">{said && <p><strong>{s.k === 'tries' ? '' : said.ok ? L('Teisingai.', 'Right.') : said.better ? L(`Ne visai. Teisingas atsakymas: ${T(said.better)}.`, `Not quite. The right answer: ${T(said.better)}.`) : L('Ne visai. Teisingas atsakymas pažymėtas žaliai.', 'Not quite. The right answer is marked in green.')}</strong> {T(said.why)}</p>}</div>
        <div class="row">{back && <button type="button" class="btn mk-ghost" onClick={back}>{L('Atgal', 'Back')}</button>}{ready && <button ref={go} type="button" class="btn main" onClick={next}>{last ? L('Žaisti 5 rankas', 'Play 5 hands') : L('Toliau', 'Next')}</button>}</div>
      </div>
    </section>
  );
}

function Body({ s, said, answer, ready }: { s: Step; said: Said; answer: (x: Said) => void; ready: () => void }) {
  switch (s.k) {
    case 'one': return <One s={s} said={said} answer={answer} />;
    case 'hand': return <Pair s={s} said={said} answer={answer} />;
    case 'five': return <Five s={s} said={said} answer={answer} />;
    case 'sort': return <Sort s={s} said={said} answer={answer} />;
    case 'outs': return <Outs s={s} said={said} answer={answer} />;
    case 'streets': return <Streets s={s} ready={ready} />;
    case 'tries': return <Tries s={s} answer={answer} />;
    case 'price': return <Price pot={s.pot} />;
    case 'ladder': return <ol class="mk-ladder">{s.hands.map((h, i) => <li key={h}><span>{T(CATS[8 - i])}</span><Cards t={h} w={30} /></li>)}</ol>;
    default: return null;
  }
}
type P<K> = { s: Extract<Step, { k: K }>; said: Said; answer: (x: Said) => void };
const mark = (right: boolean, picked: boolean) => (right ? ' good-b' : picked ? ' bad-b' : '');
const Table = ({ board, hole }: { board: string; hole?: string }) => <><div><small>{L('Bendros kortos', 'Shared cards')}</small><Cards t={board} /></div>{hole && <div><small>{L('Tavo kortos', 'Your cards')}</small><Cards t={hole} /></div>}</>;

function One({ s, said, answer }: P<'one'>) {
  const [p, set] = useState(-1);
  return <div class="mk-opts" role="group" aria-label={L('Atsakymai', 'Answers')}>{s.opts.map((o, i) => <button key={i} type="button" class={'btn' + (said ? mark(i === s.ok, i === p) : '')} disabled={!!said} onClick={() => { set(i); answer({ ok: i === s.ok, why: s.why, better: s.opts[s.ok] }); }}>{T(o)}</button>)}</div>;
}
function Pair({ s, said, answer }: P<'hand'>) {
  const [p, set] = useState(-1), pick = (i: number) => { set(i); answer({ ok: i === s.ok, why: s.why }); };
  return <>
    {s.board && <div class="mk-rows"><Table board={s.board} /></div>}
    <div class="mk-hands">{s.opts.map((o, i) => <button key={o} type="button" class={'mk-hand' + (said ? mark(i === s.ok, i === p) : '')} disabled={!!said} onClick={() => pick(i)}><Cards t={o} />{s.names && <span>{T(s.names[i])}</span>}</button>)}
      {s.tie && <button type="button" class={'mk-hand' + (said ? mark(s.ok === s.opts.length, p === s.opts.length) : '')} disabled={!!said} onClick={() => pick(s.opts.length)}><span>{L('lygiosios', 'a tie')}</span></button>}</div>
  </>;
}
/** Korta-mygtukas: pažymėta pakyla ir gauna rėmelį. */
const Pick = ({ c, on, off, good, tap }: { c: number; on: boolean; off: boolean; good: boolean; tap: () => void }) => <button type="button" class={'mk-pick' + (good ? ' ok' : '')} aria-pressed={on} disabled={off} onClick={tap}><Card c={c} w={58} up={on} dim={off && !good} /></button>;

function Five({ s, said, answer }: P<'five'>) {
  const all = known(s.hole + ' ' + s.board), [on, set] = useState<number[]>([]), got = on.length === 5 && evalCards(on) === evalCards(all), show = said && !got ? firstBest(all) : on;
  const row = (label: string, t: string) => <div><small>{label}</small><span class="mk-cards">{known(t).map((c) => <Pick key={c} c={c} on={on.includes(c)} off={!!said} good={!!said && show.includes(c)} tap={() => set(on.includes(c) ? on.filter((k) => k !== c) : on.length < 5 ? [...on, c] : on)} />)}</span></div>;
  return <><div class="mk-rows">{row(L('Bendros kortos', 'Shared cards'), s.board)}{row(L('Tavo kortos', 'Your cards'), s.hole)}</div>
    {!said && <div class="mk-count"><p aria-live="polite">{L(`Pažymėta ${on.length} iš 5`, `${on.length} of 5 marked`)}{on.length === 5 && ': ' + T(CATS[evalCards(on) >> 20])}</p>{on.length === 5 && <button type="button" class="btn main" onClick={() => answer({ ok: got, why: s.why })}>{L('Tikrinti', 'Check my answer')}</button>}</div>}</>;
}
function firstBest(all: number[]) { const m = evalCards(all); for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) { const f = all.filter((_, k) => k !== i && k !== j); if (evalCards(f) === m) return f; } return []; }

function Sort({ s, said, answer }: P<'sort'>) {
  const [on, set] = useState<number[]>([]), tap = (i: number) => { const x = on.includes(i) ? on.filter((k) => k !== i) : [...on, i]; set(x); if (x.length === s.opts.length) answer({ ok: x.every((v, k) => v === s.order[k]), why: s.why }); };
  return <div class="mk-hands mk-sort">{s.opts.map((o, i) => { const mine = on.indexOf(i) + 1, right = s.order.indexOf(i) + 1; return <button key={o} type="button" class={'mk-hand' + (said ? mark(mine === right, true) : '')} aria-pressed={!!mine} disabled={!!said} onClick={() => tap(i)}><b class="mk-rank">{said ? right : mine || '·'}</b><Cards t={o} w={42} />{said && mine !== right && <span class="small">{L(`tavo: ${mine}`, `yours: ${mine}`)}</span>}</button>; })}</div>;
}
function Outs({ s, said, answer }: P<'outs'>) {
  const good = known(s.ok), [on, set] = useState<number[]>([]);
  return <><div class="mk-rows"><Table board={s.board} hole={s.hole} />
    <div><small>{L('Kurios padėtų?', 'Which would help?')}</small><span class="mk-cards mk-wrap">{known(s.opts).map((c) => <Pick key={c} c={c} on={on.includes(c)} off={!!said} good={!!said && good.includes(c)} tap={() => set(on.includes(c) ? on.filter((k) => k !== c) : [...on, c])} />)}</span></div></div>
    {!said && <div class="mk-count"><p>{L(`Pažymėta: ${on.length}`, `Marked: ${on.length}`)}</p>{on.length > 0 && <button type="button" class="btn main" onClick={() => answer({ ok: on.length === good.length && on.every((c) => good.includes(c)), why: s.why })}>{L('Tikrinti', 'Check my answer')}</button>}</div>}</>;
}
function Streets({ s, ready }: { s: Extract<Step, { k: 'streets' }>; ready: () => void }) {
  const [i, set] = useState(0), board = known(s.board).slice(0, [0, 3, 4, 5][i]), names = [L('Versti flopą', 'Deal the flop'), L('Versti turną', 'Deal the turn'), L('Versti riverį', 'Deal the river')];
  useEffect(() => { if (i === 3) ready(); }, [i]);
  return <><div class="mk-rows"><div><small>{L('Bendros kortos', 'Shared cards')}</small><span class="mk-cards">{[0, 1, 2, 3, 4].map((k) => (board[k] === undefined ? <span key={k} class="mk-slot" /> : <Card key={board[k]} c={board[k]} w={58} />))}</span></div><div><small>{L('Tavo kortos', 'Your cards')}</small><Cards t={s.hole} /></div></div>
    <p class="mk-note" aria-live="polite">{T(s.texts[i])}</p>{i < 3 && <button type="button" class="btn main mk-start" onClick={() => set(i + 1)}>{names[i]}</button>}</>;
}
/** Šimtas riverių iš likusios kaladės: tik parodymui, todėl naudojami naršyklės atsitiktiniai skaičiai. */
function Tries({ s, answer }: { s: Extract<Step, { k: 'tries' }>; answer: (x: Said) => void }) {
  const [res, set] = useState<boolean[]>([]), have = known(s.hole + ' ' + s.board), hits = res.filter(Boolean).length, line = L(`Širdis atėjo ${hits} iš 100`, `A heart came ${hits} times in 100`);
  const run = () => { const left = Array.from({ length: 52 }, (_, i) => i).filter((c) => !have.includes(c)); set(Array.from({ length: 100 }, () => evalCards([...have, left[(Math.random() * left.length) | 0]]) >> 20 >= 5)); if (!res.length) answer({ ok: true, why: s.why }); };
  return <><div class="mk-rows"><Table board={s.board} hole={s.hole} /></div>
    <div class="mk-dots" role="img" aria-label={res.length ? line : L('Dar nebandyta', 'Not tried yet')}>{Array.from({ length: 100 }, (_, i) => <i key={i} class={res[i] ? 'y' : ''} />)}</div>
    <div class="mk-count"><p aria-live="polite">{res.length ? line : ''}</p><button type="button" class={'btn' + (res.length ? ' mk-ghost' : ' main')} onClick={run}>{res.length ? L('Dar šimtą', 'Another hundred') : L('Versti šimtą kartų', 'Deal a hundred times')}</button></div></>;
}
function Price({ pot }: { pot: number }) {
  const [bet, set] = useState(50), x = priceOf({ toCall: bet, pot: pot + bet });
  return <div class="mk-price"><label><span>{L('Botas stato', 'The bot bets')} <b>{num(bet)}</b></span><input type="range" min={10} max={300} step={10} value={bet} onInput={(e) => set(+e.currentTarget.value)} /></label>
    <div class="mk-split" aria-hidden="true"><i style={`flex:${pot + bet}`}>{num(pot + bet)}</i><i class="me" style={`flex:${bet}`}>{num(bet)}</i></div>
    <p aria-live="polite">{L(`Moki ${num(bet)}, banke tada bus ${num(pot + 2 * bet)}. Laimėti reikia bent `, `You pay ${num(bet)} and the pot becomes ${num(pot + 2 * bet)}. You need to win at least `)}<b>{pct(x, 0)}</b>{L(' kartų.', ' of the time.')}</p></div>;
}
