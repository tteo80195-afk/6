import { useRound } from '../app/useround';
import { useEffect, useRef, useState } from 'preact/hooks';
import { L, cr, mul, num, signed } from '../app/i18n';
import { active, drawStream, closeRound, setActive, streamOf, begin, type SeedRef } from '../app/bank';
import { sfx } from '../app/audio';
import { BetInput, MainBtn, GameInfo, LastResults, RtpStrip, bet, useKeys } from '../ui/bits';
import { Card, RANKS } from '../ui/cards';
import { payout as pay } from '../core/units';
import { HILO_MAX, cardOf, hilo, hiloChain, hiloOption, hiloWins, type HiLoGuess } from '../core/games/quick';

interface Mv { g: HiLoGuess | 'skip' }
interface St { ref: SeedRef; bet: number; moves: Mv[] }
/** Visos raundo kortos ir daugiklis atkuriami iš sėklos ir ėjimų. */
function replay(st: St) {
  const s = streamOf(st.ref)!; const cards = [cardOf(s.next())]; const wins: number[] = []; let dead = false;
  for (const mv of st.moves) {
    const cur = cards[cards.length - 1] % 13, n = cardOf(s.next()); cards.push(n);
    if (mv.g === 'skip') continue;
    if (!hiloWins(cur, mv.g, n % 13)) { dead = true; break; }
    wins.push(hiloOption(cur, mv.g).win);
  }
  return { cards, wins, mult: hiloChain(wins), guesses: wins.length, dead };
}

export function HiLo() {
  const [st, setSt] = useState<St | null>(() => active.value.hilo ?? null);
  const [end, setEnd] = useState<{ cards: number[]; net: number; mult: number; moves: Mv[] } | null>(null);
  const live = useRef(st); live.current = st;
  const fresh = useRound<St>('hilo', live, (x) => { setSt(x); setEnd(null); });
  const v = st ? replay(st) : null;

  const start = () => {
    fresh(); if (live.current || !begin(bet.value)) return;
    const { ref } = drawStream(); const s: St = { ref, bet: bet.value, moves: [] };
    live.current = s; setActive('hilo', s); setSt(s); setEnd(null); sfx.card();
  };
  const finish = (s: St, r: ReturnType<typeof replay>) => {
    const mult = r.dead ? 0 : r.mult, payout = pay(s.bet, mult);
    live.current = null; setSt(null);
    const list = r.cards.map((c) => RANKS[c % 13]).join(' ');
    const mine = closeRound('hilo', { bet: s.bet, payout, seed: s.ref, p: { steps: s.moves.length, policy: 'likely', guesses: s.moves.map((m) => m.g) }, text: [`${list}${r.dead ? '' : `; atsiimta ×${mult.toFixed(2)}`}`, `${list}${r.dead ? '' : `; cashed ×${mult.toFixed(2)}`}`] });
    if (!mine) return;
    setEnd({ cards: r.cards, net: payout - s.bet, mult, moves: s.moves });
    if (payout > s.bet) sfx.win(mult); else sfx.lose();
  };
  const move = (g: Mv['g']) => {
    fresh(); const s = live.current; if (!s || s.moves.length >= HILO_MAX - 1) return;
    const n = { ...s, moves: [...s.moves, { g }] }, r = replay(n);
    sfx.card();
    if (r.dead) return finish(n, r);
    live.current = n; setActive('hilo', n); setSt(n);
    if (g !== 'skip') sfx.step(r.guesses - 1);
  };
  const cash = () => { fresh(); const s = live.current; if (!s) return; const r = replay(s); finish(s, r); };
  useKeys({ space: () => (live.current ? cash() : start()), arrowup: () => move('hi'), arrowdown: () => move('lo'), arrowright: () => move('skip') });

  const cards = v?.cards ?? end?.cards ?? [], cur = cards.length ? cards[cards.length - 1] : null, rank = cur === null ? 5 : cur % 13;
  // Raundo eiga: po kiekviena korta – kas spėta ir koks daugiklis po to susidarė
  const moves = st?.moves ?? end?.moves ?? [], chain = useRef<HTMLOListElement>(null);
  useEffect(() => { const e = chain.current; if (e) e.scrollLeft = e.scrollWidth; }, [cards.length]);
  const path = () => { const wins: number[] = []; return moves.map((m, i) => {
    const r = cards[i] % 13; if (m.g === 'skip') return { c: cards[i], sign: '→', say: L('praleista', 'skipped'), ok: null, m: 0 };
    const o = hiloOption(r, m.g), ok = hiloWins(r, m.g, cards[i + 1] % 13); if (ok) wins.push(o.win);
    return { c: cards[i], sign: o.label === 'same' ? '=' : m.g === 'hi' ? '↑' : '↓', say: label[o.label], ok, m: ok ? hiloChain(wins) : 0 };
  }); };
  const label = { hiEq: L('Aukštesnė arba lygi', 'Higher or same'), loEq: L('Žemesnė arba lygi', 'Lower or same'), hi: L('Aukštesnė', 'Higher'), lo: L('Žemesnė', 'Lower'), same: L('Lygi', 'Same') };
  const opt = (g: HiLoGuess) => {
    const o = hiloOption(rank, g), nm = hiloChain([...(v?.wins ?? []), o.win]);
    return <button class="hl-opt" disabled={!st} onClick={() => move(g)}><span>{label[o.label]}</span><b>{mul(nm)}</b><span class="small">{num((o.win / 13) * 100, 1)} %</span></button>;
  };
  return (
    <>
      <div class="table">
        <div class="panel controls">
          <div class="first">{st
            ? <div class="stack" style="gap:8px"><button class="btn cash wide" onClick={cash}>{v!.guesses ? L('Atsiimti ', 'Cash out ') + cr(pay(st.bet, v!.mult)) : L('Atsiimti visą statymą', 'Take the whole bet back')}</button><button class="btn wide" onClick={() => move('skip')}>{L('Praleisti kortą', 'Skip this card')}</button></div>
            : <MainBtn onClick={start}>{L('Dalinti', 'Deal')}</MainBtn>}</div>
          <BetInput disabled={!!st} />
          <dl class="kv small"><dt>{L('Teisingų spėjimų', 'Correct guesses')}</dt><dd>{v?.guesses ?? 0}</dd><dt>{L('Dabartinis daugiklis', 'Current multiplier')}</dt><dd>{v?.guesses ? mul(v.mult) : '–'}</dd></dl>
          <p class="soft small">{L('Praleisti kortą nieko nekainuoja, raunde daugiausia 52 kortos. Tūzas žemiausias, karalius aukščiausias.', 'Skipping a card is free; a round has at most 52 cards. Ace is lowest, king is highest.')}</p>
        </div>
        <div class="stage">
          <LastResults game="hilo" />
          <div class="hl">
            <div class="hl-main">{opt('lo')}<Card key={cards.length} c={cur} w={innerWidth < 860 ? 116 : 170} />{opt('hi')}</div>
            <p aria-live="polite" style="font-weight:600">{end ? signed(end.net) + (end.mult ? ', ' + mul(end.mult) : L('. Neatspėta.', '. Wrong guess.')) : st ? L('Kokia bus kita korta?', 'What will the next card be?') : L('Spėk, ar kita korta bus aukštesnė, ar žemesnė.', 'Guess whether the next card is higher or lower.')}</p>
            <ol class="hl-chain" ref={chain} tabIndex={path().length > 4 ? 0 : undefined} aria-label={L('Raundo eiga', 'Round so far')}>{path().map((x, i) => <li key={i} class={x.ok === false ? 'miss' : ''}>
              <Card c={x.c} w={44} /><span aria-hidden="true"><em>{x.sign}</em>{x.ok ? ' ' + mul(x.m) : ''}</span><span class="sr">{x.say}{x.ok ? ', ' + mul(x.m) : x.ok === false ? L(', neatspėta', ', wrong') : ''}</span></li>)}</ol>
          </div>
        </div>
      </div>
      <RtpStrip def={hilo} p={{ steps: 1, policy: 'likely' }} />
      <GameInfo def={hilo} how={<>
        <p>{L('Kuo mažiau tikėtinas spėjimas, tuo labiau atspėjus auga daugiklis. Namų dalis (1 %) atskaitoma tik vieną kartą, todėl spėdamas ilgiau vidutiniškai neprarandi daugiau.', 'The less likely the guess, the more the multiplier grows when you are right. The 1% house edge is taken only once, so guessing for longer does not cost you more on average.')}</p>
        <p>{L('Kiekviena korta traukiama iš pilnos 52 kortų kaladės, todėl ta pati gali pasikartoti.', 'Every card is drawn from a full deck of 52, so the same card can come up again.')}</p>
        <p class="soft small">{L('Klavišai: ↑ aukštesnė, ↓ žemesnė, → praleisti, tarpas – dalinti arba atsiimti.', 'Keys: ↑ higher, ↓ lower, → skip, Space deals or cashes out.')}</p></>} />
    </>
  );
}
