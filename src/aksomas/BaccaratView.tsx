import { useState } from 'preact/hooks';
import { L, cr, crs, num, pct, signed } from '../app/i18n';
import { history, play, settings } from '../app/bank';
import { sfx } from '../app/audio';
import { GameInfo, MainBtn, RtpStrip, useKeys } from '../ui/bits';
import { Card } from '../ui/cards';
import { reduced, sleep } from '../ui/canvas';
import { baccarat, bacExact, bacRtp, bval, type BacO, type Side } from '../core/games/baccarat';
import { BetBook, BookBtns, Chip, ChipPicker, STILL, Shoe, sumBets, toStage, type Bets } from './chips';
import { bacNet, thirdCard, type Settled } from './overview';

const book = new BetBook();
const SIDES: Side[] = ['player', 'tie', 'banker'];
const side = (s: Side) => ({ player: L('Žaidėjas', 'Player'), banker: L('Bankininkas', 'Banker'), tie: L('Lygiosios', 'Tie') })[s];
const PAYS: Record<Side, string> = { player: '1 : 1', banker: '0,95 : 1', tie: '8 : 1' };

export function Baccarat() {
  const [o, setO] = useState<BacO | null>(null);
  const [shown, setShown] = useState(0);
  const [net, setNet] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ bets: Bets; paid: Settled } | null>(null);
  const bets = book.bets.value, total = sumBets(bets), small = innerWidth < 860, paid = done && done.bets === bets ? done.paid : null; // pakeitus žetonus žymės dingsta
  const go = async () => {
    const b = Object.fromEntries(Object.entries(book.bets.value).filter((x) => x[1] > 0)), all = sumBets(b);
    if (busy || !all) return;
    const r = play(baccarat, { bets: b }, all, 5000); if (!r) return;
    toStage(); setBusy(true); setNet(null); setDone(null); setO(r.o); setShown(0); book.last.value = b; sfx.bet();
    const quick = settings.value.fast || reduced(), n = r.o.player.length + r.o.banker.length;
    for (let i = 1; i <= n; i++) { await sleep(quick ? 60 : i > 4 ? 800 : 420); setShown(i); sfx.flip(); }
    await sleep(quick ? 40 : 350);
    r.finish(); setNet(r.net); setDone({ bets: book.bets.value, paid: bacNet(b, r.o.winner) }); setBusy(false);
    if (r.net > 0) sfx.win(r.mult); else sfx.lose();
  };
  useKeys({ space: () => void go(), z: () => { if (!busy) book.undo(); } });
  // Dalijimo eilė: Ž, B, Ž, B, tada trečios
  const seen = (who: 'player' | 'banker') => { if (!o) return []; const third = o.player.length > 2 ? 5 : 0, k = who === 'player' ? [1, 3, 5] : [2, 4, third ? 6 : 5]; return o[who].filter((_, i) => shown >= k[i]); };
  const last = history.value.filter((r) => r.game === 'bakara').slice(0, small ? 7 : 14);
  const hand = (who: 'player' | 'banker') => {
    const c = seen(who), t = c.reduce((s, x) => s + bval(x), 0) % 10, won = net !== null && o?.winner === who, w = small ? 58 : 116;
    return (
      <div class={'bac-hand' + (won ? ' won' : '')}>
        <span>{side(who)}</span>
        <b key={c.length}>{c.length ? t : '–'}</b>
        <div class="fan">{c.length ? c.map((x, i) => <Card key={i + '-' + x} c={x} w={w} />) : <><Card c={null} w={w} dim style={STILL} /><Card c={null} w={w} dim style={STILL} /></>}</div>
      </div>
    );
  };
  return (
    <>
      <div class={'stage velvet bac' + (settings.value.fast ? ' quick' : '')}>
        <Shoe />
        <div class="nums">{last.map((r, i) => { const m = /\((\d)\).*\((\d)\)/.exec(r.text[1]), a = +(m?.[1] ?? 0), b = +(m?.[2] ?? 0); return <i key={i} class={a > b ? 'j' : b > a ? 'r' : 'z'}>{a > b ? L('Ž', 'P') : b > a ? 'B' : L('L', 'T')}</i>; })}</div>
        <div class="bac-top">{hand('player')}{hand('banker')}</div>
        <p class={'verdict' + (net !== null && net > 0 ? ' gain' : '')} aria-live="polite">{net !== null && o ? `${o.winner === 'tie' ? L('Lygiosios', 'Tie') : L(`Laimi ${side(o.winner).toLowerCase()}`, `${side(o.winner)} wins`)}. ${net === 0 ? L('Statymas grąžintas', 'Bet returned') : signed(net)}` : busy ? '\u00a0' : L('Padėk žetoną ant vieno iš laukų', 'Place a chip on one of the spots')}</p>
        <div class="bac-bets">
          {SIDES.map((s) => (
            <button key={s} class={'bac-bet ' + s} disabled={busy} onClick={() => book.put(s)}>
              <strong>{side(s)}</strong><span>{L(PAYS[s], PAYS[s].replace(',', '.'))}</span><small>RTP {pct(bacRtp(s), 1)}</small>
              {bets[s] ? <Chip units={bets[s]} size={small ? 40 : 52} net={paid?.[s]} /> : null}
            </button>
          ))}
        </div>
        {o && paid ? <p class="warn soft why">{whyThird(o)}</p> : bets.tie ? <p class="warn">{L(`Lygiosios – blogiausias statymas prie šio stalo: iš 100 vidutiniškai prarandi ${num((1 - bacRtp('tie')) * 100, 1)}.`, `The tie is the worst bet at this table: you lose ${num((1 - bacRtp('tie')) * 100, 1)} of every 100 on average.`)}</p> : <p class="warn soft">{L('Lygiosiomis žaidėjo ir bankininko statymai grąžinami.', 'On a tie, player and banker bets are returned.')}</p>}
      </div>
      <div class="panel dock">
        <ChipPicker disabled={busy} />
        <BookBtns book={book} disabled={busy} />
        <div class="total"><span class="soft small">{L('Ant stalo', 'On the table')}</span><b>{cr(total)}</b></div>
        <MainBtn disabled={busy || !total} onClick={() => void go()}>{L('Dalinti', 'Deal')}{total > 0 && <span class="only-m">&nbsp;{crs(total)}</span>}</MainBtn>
      </div>
      <RtpStrip def={baccarat} p={{ bets: total ? bets : { banker: 1 } }} />
      <GameInfo def={baccarat} extra={[{ label: L('Trečia korta', 'Third card'), body: Third }]} how={<>
        <p>{L('Spėk, kuri ranka bus arčiau 9: žaidėjo ar bankininko. Tūzas vertas 1, dešimtukas ir paveikslėliai – 0, skaičiuojamas tik paskutinis sumos skaitmuo.', 'Guess which hand ends closer to 9: player or banker. An ace counts 1, tens and picture cards count 0, and only the last digit of the total matters.')}</p>
        <p>{L('8 kaladės, maišomos prieš kiekvieną raundą. Kortos dalijamos pagal griežtas taisykles, tu nieko nerenki. Bankininkas laimi kiek dažniau, todėl iš jo laimėjimo atskaitoma 5 %.', '8 decks, shuffled before every round. The cards are dealt by fixed rules, so you have no decisions to make. The banker wins slightly more often, so 5% is taken from banker wins.')}</p>
        <div class="scroll"><table><thead><tr><th>{L('Statymas', 'Bet')}</th><th class="r">{L('Tikimybė', 'Chance')}</th><th class="r">{L('Moka', 'Pays')}</th><th class="r">RTP</th></tr></thead><tbody>{SIDES.map((s) => <tr key={s}><td>{side(s)}</td><td class="r">{pct(bacExact()[s])}</td><td class="r">{L(PAYS[s], PAYS[s].replace(',', '.'))}</td><td class="r">{pct(bacRtp(s), 3)}</td></tr>)}</tbody></table></div></>} />
    </>
  );
}
/** Vienu sakiniu, kodėl po dviejų kortų buvo arba nebuvo traukiama. */
function whyThird(o: BacO) {
  const { p, b, natural, third, drew } = thirdCard(o, bval);
  if (natural) return L(`Iš dviejų kortų ${p} ir ${b}: kai kuri nors ranka turi 8 ar 9, niekas netraukia.`, `Two cards made ${p} and ${b}: when either hand has 8 or 9, nobody draws.`);
  const you = third === null ? L(`Žaidėjas su ${p} stovi.`, `The player stands on ${p}.`) : L(`Žaidėjas su ${p} traukia.`, `The player draws on ${p}.`);
  const bank = third === null || b <= 2 || b === 7 ? (drew ? L(`Bankininkas su ${b} traukia.`, `The banker draws on ${b}.`) : L(`Bankininkas su ${b} stovi.`, `The banker stands on ${b}.`))
    : drew ? L(`Bankininkas su ${b} prieš trečią kortą, vertą ${third}, traukia.`, `The banker has ${b} and the third card counts ${third}, so the banker draws.`) : L(`Bankininkas su ${b} prieš trečią kortą, vertą ${third}, stovi.`, `The banker has ${b} and the third card counts ${third}, so the banker stands.`);
  return you + ' ' + bank;
}
function Third() {
  const rows: [string, string][] = [
    ['0–2', L('traukia visada', 'always draws')], ['3', L('traukia, nebent žaidėjo trečia korta 8', 'draws unless the player’s third card is 8')], ['4', L('traukia, kai trečia korta 2–7', 'draws when the third card is 2–7')],
    ['5', L('traukia, kai trečia korta 4–7', 'draws when the third card is 4–7')], ['6', L('traukia, kai trečia korta 6–7', 'draws when the third card is 6–7')], ['7', L('stovi', 'stands')]];
  return <div class="stack prose"><p>{L('Jei kuri nors ranka iš dviejų kortų turi 8 ar 9, niekas netraukia. Žaidėjas traukia turėdamas 0–5, stovi turėdamas 6–7. Jei žaidėjas netraukė, bankininkas traukia turėdamas 0–5.', 'If either two-card hand has 8 or 9, nobody draws. The player draws on 0–5 and stands on 6–7. If the player did not draw, the banker draws on 0–5.')}</p>
    <table><thead><tr><th>{L('Bankininkas turi', 'Banker has')}</th><th>{L('Jei žaidėjas traukė', 'If the player drew')}</th></tr></thead><tbody>{rows.map(([a, b]) => <tr key={a}><td>{a}</td><td>{b}</td></tr>)}</tbody></table></div>;
}
