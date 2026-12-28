import { useRef, useState } from 'preact/hooks';
import { L, cr, mul, num, signed } from '../core/i18n';
import { active, drawStream, setActive, settle, streamOf, take, type SeedRef } from '../core/bank';
import { sfx } from '../core/audio';
import { BetInput, GameInfo, LastResults, RtpStrip, bet, useKeys } from '../ui/bits';
import { Card, RANKS } from '../ui/cards';
import { EDGE_RTP, cardOf, hilo, hiloOption, hiloWins, type HiLoGuess } from './simple';

interface Mv { g: HiLoGuess | 'skip' }
interface St { ref: SeedRef; bet: number; moves: Mv[] }
/** Visos raundo kortos ir daugiklis atkuriami iš sėklos ir ėjimų. */
function replay(st: St) {
  const s = streamOf(st.ref)!; const cards = [cardOf(s.next())]; let m = 1, guesses = 0, dead = false;
  for (const mv of st.moves) {
    const cur = cards[cards.length - 1] % 13, n = cardOf(s.next()); cards.push(n);
    if (mv.g === 'skip') continue;
    if (!hiloWins(cur, mv.g, n % 13)) { dead = true; break; }
    m *= 13 / hiloOption(cur, mv.g).win; guesses++;
  }
  return { cards, mult: guesses ? m * EDGE_RTP : 1, raw: m, guesses, dead };
}

export function HiLo() {
  const [st, setSt] = useState<St | null>(() => active.value.hilo ?? null);
  const [end, setEnd] = useState<{ cards: number[]; net: number; mult: number; moves: Mv[] } | null>(null);
  const live = useRef(st); live.current = st;
  const v = st ? replay(st) : null;

  const start = () => {
    if (live.current || !take(bet.value)) return;
    const { ref } = drawStream(); const s: St = { ref, bet: bet.value, moves: [] };
    live.current = s; setActive('hilo', s); setSt(s); setEnd(null); sfx.card();
  };
  const finish = (s: St, r: ReturnType<typeof replay>) => {
    const mult = r.dead ? 0 : r.mult, payout = Math.round(s.bet * mult);
    live.current = null; setActive('hilo', null); setSt(null);
    const list = r.cards.map((c) => RANKS[c % 13]).join(' ');
    settle({ game: 'hilo', bet: s.bet, payout, seed: s.ref, p: { steps: s.moves.length, policy: 'likely' }, text: [`${list}${r.dead ? '' : `; išsiimta ×${mult.toFixed(2)}`}`, `${list}${r.dead ? '' : `; cashed ×${mult.toFixed(2)}`}`] });
    setEnd({ cards: r.cards, net: payout - s.bet, mult, moves: s.moves });
    if (payout > s.bet) sfx.win(mult); else sfx.lose();
  };
  const move = (g: Mv['g']) => {
    const s = live.current; if (!s || s.moves.length >= 60) return;
    const n = { ...s, moves: [...s.moves, { g }] }, r = replay(n);
    sfx.card();
    if (r.dead) return finish(n, r);
    live.current = n; setActive('hilo', n); setSt(n);
    if (g !== 'skip') sfx.step(r.guesses - 1);
  };
  const cash = () => { const s = live.current; if (!s) return; const r = replay(s); if (r.guesses) finish(s, r); };
  useKeys({ space: () => (live.current ? cash() : start()), arrowup: () => move('hi'), arrowdown: () => move('lo'), arrowright: () => move('skip') });

  const cards = v?.cards ?? end?.cards ?? [], cur = cards.length ? cards[cards.length - 1] : null, rank = cur === null ? 5 : cur % 13;
  const label = { hiEq: L('Aukštesnė arba lygi', 'Higher or same'), loEq: L('Žemesnė arba lygi', 'Lower or same'), hi: L('Aukštesnė', 'Higher'), lo: L('Žemesnė', 'Lower'), same: L('Lygi', 'Same') };
  const opt = (g: HiLoGuess) => {
    const o = hiloOption(rank, g), nm = (v?.raw ?? 1) * (13 / o.win) * EDGE_RTP;
    return <button class="hl-opt" disabled={!st} onClick={() => move(g)}><span>{label[o.label]}</span><b>{mul(nm)}</b><span class="small">{num((o.win / 13) * 100, 1)} %</span></button>;
  };
  return (
    <>
      <div class="table">
        <div class="panel controls">
          <div class="first">{st
            ? <div class="stack" style="gap:8px"><button class="btn cash wide" disabled={!v!.guesses} onClick={cash}>{v!.guesses ? L('Išsiimti ', 'Cash out ') + cr(st.bet * v!.mult) : L('Spėk bent kartą', 'Make a guess first')}</button><button class="btn wide" onClick={() => move('skip')}>{L('Praleisti kortą', 'Skip this card')}</button></div>
            : <button class="btn main wide" onClick={start}>{L('Dalinti', 'Deal')}</button>}</div>
          <BetInput disabled={!!st} />
          <dl class="kv small"><dt>{L('Teisingų spėjimų', 'Correct guesses')}</dt><dd>{v?.guesses ?? 0}</dd><dt>{L('Dabartinis daugiklis', 'Current multiplier')}</dt><dd>{v?.guesses ? mul(v.mult) : '–'}</dd></dl>
          <p class="soft small">{L('Praleisti kortą nieko nekainuoja. Tūzas žemiausias, karalius aukščiausias.', 'Skipping a card is free. Ace is lowest, king is highest.')}</p>
        </div>
        <div class="stage">
          <LastResults game="hilo" />
          <div class="hl">
            <div class="hl-main">{opt('lo')}<Card key={cards.length} c={cur} w={innerWidth < 860 ? 116 : 170} />{opt('hi')}</div>
            <p aria-live="polite" style="font-weight:600">{end ? signed(end.net) + (end.mult ? ', ' + mul(end.mult) : L('. Neatspėta.', '. Wrong guess.')) : st ? L('Kokia bus kita korta?', 'What will the next card be?') : L('Spėk, ar kita korta bus aukštesnė, ar žemesnė.', 'Guess whether the next card is higher or lower.')}</p>
            <div class="hl-chain">{cards.slice(-9, -1).map((c, i) => <Card key={i + '-' + c} c={c} w={52} dim />)}</div>
          </div>
        </div>
      </div>
      <RtpStrip def={hilo} p={{ steps: 1, policy: 'likely' }} />
      <GameInfo def={hilo} how={<>
        <p>{L('Kiekvienas teisingas spėjimas padaugina statymą iš 1 / tikimybė. Bendras 0,995 koeficientas pritaikomas tik vieną kartą, todėl ilga grandinė grąžos nemažina.', 'Each correct guess multiplies your bet by 1 / chance. The 0.995 factor is applied only once, so a long chain does not reduce the return.')}</p>
        <p>{L('Kortos traukiamos iš begalinės kaladės: kiekviena iš 52 visada vienodai tikėtina.', 'Cards come from an infinite deck: each of the 52 is always equally likely.')}</p>
        <p class="soft small">{L('Klavišai: ↑ aukštesnė, ↓ žemesnė, → praleisti, tarpas – dalinti arba išsiimti.', 'Keys: ↑ higher, ↓ lower, → skip, Space deals or cashes out.')}</p></>} />
    </>
  );
}
