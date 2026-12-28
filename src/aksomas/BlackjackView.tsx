import { useRound } from '../app/useround';
import { useEffect, useRef, useState } from 'preact/hooks';
import { L, T, cr, num, pct, signed } from '../app/i18n';
import { active, begin, closeRound, drawStream, setActive, settings, streamOf, take, type SeedRef } from '../app/bank';
import { persisted } from '../app/store';
import { sfx } from '../app/audio';
import { BetInput, GameInfo, LastResults, MainBtn, RtpStrip, Switch, bet, useKeys } from '../ui/bits';
import { Card } from '../ui/cards';
import { reduced, sleep } from '../ui/canvas';
import { payout as pay } from '../core/units';
import { STRATEGY, act, bjText, blackjack, isBJ, legal, outcome, settleBj, shoe, start, total, val, type Act, type BjState, type Hand, type Outcome } from '../core/games/blackjack';
import { actName, advise, type Advice } from './advice';
import { Chip, FLIP, STILL, Shoe, fly, toStage } from './chips';

interface St { ref: SeedRef; bet: number; actions: Act[] }
interface Skill { n: number; good: number; cost: number; tell: boolean }
const skill = persisted<Skill>('bjskill', { n: 0, good: 0, cost: 0, tell: true });

function replay(st: St): BjState {
  const draw = shoe(streamOf(st.ref)!), s = start(draw);
  for (const a of st.actions) act(s, a, draw);
  return s;
}
const extra = (a: Act, b: number) => (a === 'double' || a === 'split' ? b : a === 'insure' ? Math.floor(b / 2) : 0);
const outName = (o: Outcome) => ({ bj: 'Blackjack', win: L('laimėta', 'won'), push: L('lygu', 'push'), lose: L('pralaimėta', 'lost'), bust: L('per daug', 'bust') })[o];

export function Blackjack() {
  const [st, setSt] = useState<St | null>(() => active.value.blackjack ?? null);
  const [end, setEnd] = useState<{ s: BjState; net: number; bet: number } | null>(null);
  const [shown, setShown] = useState(2); // kiek dalytojo kortų jau atversta
  const [busy, setBusy] = useState(false);
  const [tip, setTip] = useState<Advice | null>(null);
  const [miss, setMiss] = useState<{ did: Act; adv: Advice } | null>(null);
  const live = useRef(st); live.current = st;
  const s = st ? replay(st) : end?.s ?? null, can = st && !busy && s ? legal(s) : [];

  const finish = async (x: St, fin: BjState) => {
    setBusy(true);
    const quick = settings.value.fast || reduced();
    setShown(1);
    if (!quick) await sleep(x.actions.length ? 520 : 1000); // pirmos keturios kortos dar skrenda
    for (let i = 2; i <= fin.dealer.length; i++) { setShown(i); sfx.flip(); if (!quick) await sleep(480); }
    const r = settleBj(fin), payout = pay(x.bet, r.back), all = fin.hands.reduce((a, h) => a + h.bet * x.bet, 0) + (fin.insured ? Math.floor(x.bet / 2) : 0);
    live.current = null; setSt(null); setBusy(false);
    if (!closeRound('blackjack', { bet: all, payout, seed: x.ref, p: { actions: x.actions, base: x.bet }, text: bjText(fin) })) return;
    setEnd({ s: fin, net: payout - all, bet: x.bet });
    if (payout > all) sfx.win(payout / all); else sfx.lose();
  };
  const go = (x: St) => { live.current = x; setActive('blackjack', x); setSt(x); setShown(2); const r = replay(x); if (r.phase === 'done') void finish(x, r); };
  // Kitame skirtuke baigta dalinti ranka užbaigiama čia, jei anas skirtukas to nespėjo
  const wrap = useRef(() => {}); wrap.current = () => { const x = live.current; if (!x || busy || document.hidden) return; const r = replay(x); if (r.phase === 'done') void finish(x, r); };
  const fresh = useRound<St>('blackjack', live, (x) => { setSt(x); setEnd(null); setTip(null); setMiss(null); setShown(2); setTimeout(() => wrap.current(), 3000); });
  useEffect(() => { const f = () => wrap.current(); f(); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);

  const deal = () => {
    fresh(); if (live.current || !begin(bet.value)) return;
    setEnd(null); setTip(null); setMiss(null); toStage(); for (let i = 0; i < (settings.value.fast || reduced() ? 1 : 4); i++) setTimeout(sfx.card, i * 110); // po garsą kiekvienai kortai
    go({ ref: drawStream().ref, bet: bet.value, actions: [] });
  };
  const move = (a: Act) => {
    fresh(); const x = live.current; if (!x || busy) return;
    const cur = replay(x); if (!legal(cur).includes(a)) return;
    const more = extra(a, x.bet); if (more && !take(more)) return;
    const adv = tip ?? advise(cur), good = adv.best === a;
    const evB = adv.evs.find((e) => e[0] === adv.best)![1], evA = adv.evs.find((e) => e[0] === a)![1];
    skill.value = { ...skill.value, n: skill.value.n + 1, good: skill.value.good + (good ? 1 : 0), cost: skill.value.cost + Math.max(0, evB - evA) };
    setMiss(good ? null : { did: a, adv }); setTip(null); sfx.card();
    go({ ...x, actions: [...x.actions, a] });
  };
  useKeys({ space: () => { if (!live.current) deal(); }, h: () => move('hit'), s: () => move('stand'), d: () => move('double'), p: () => move('split'), i: () => move('insure'), n: () => move('noinsure'), a: () => { if (can.length) setTip(tip ? null : advise(s!)); } });

  const small = innerWidth < 860, hands = s?.hands ?? [], many = hands.length;
  const w = small ? (many > 2 ? 46 : many > 1 ? 58 : 82) : many > 2 ? 84 : many > 1 ? 100 : 128;
  const dealer = s ? s.dealer.slice(0, st && !busy ? 1 : shown) : [], hole = s && dealer.length < 2;
  const cur = st && s && s.phase === 'play' ? s.hands[s.at] : null;
  const gain = end ? end.net > 0 : false;
  const lead = tip ? actName(tip.best) : null, say = tip ? tip.why : miss && skill.value.tell ? `${L('Strategija siūlė: ', 'The strategy said: ')}${actName(miss.adv.best).toLowerCase()}. ${miss.adv.why}` : null; // telefone paaiškinimas – prie pat kortų
  const netOf = (h: Hand, o: Outcome) => Math.floor((end?.bet ?? 0) * h.bet * { bj: 1.5, win: 1, push: 0, lose: -1, bust: -1 }[o]);
  const ev2 = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '') + num(Math.abs(v), 2);
  const evText = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '') + num(Math.abs(v), 3);
  return (
    <>
      <div class="table">
        <div class="panel controls">
          <div class="first">
            {can.length ? (
              <div class="acts">
                {can.map((a) => <button key={a} class={'btn ' + (a === 'stand' || a === 'noinsure' ? 'dark' : 'main') + (tip?.best === a ? ' hinted' : '')} onClick={() => move(a)}>{actName(a)}{tip ? <small>{ev2(tip.evs.find((e) => e[0] === a)![1])}</small> : extra(a, 1) > 0 || a === 'insure' ? <small>+{cr(extra(a, st!.bet))}</small> : null}</button>)}
                <button class="btn ask" aria-expanded={!!tip} onClick={() => setTip(tip ? null : advise(s!))}>{L('Ką daryti?', 'What should I do?')}</button>
              </div>
            ) : <MainBtn disabled={busy} onClick={deal}>{L('Dalinti', 'Deal')}</MainBtn>}
          </div>
          {tip && small && <p class="soft small evnote">{L('Ant mygtukų – vidutinis rezultatas vienam statymui.', 'The buttons show the average result per bet.')}{tip.evs[0][0] !== tip.best && ' ' + L('Būtent su šiomis kortomis kitas veiksmas šiek tiek geresnis: lentelė žiūri tik į sumą.', 'With exactly these cards another action is slightly better: the chart looks only at the total.')}</p>}
          {tip && !small && <div class="tip" role="status"><b>{actName(tip.best)}.</b> {tip.why}
            <table class="evs"><thead><tr><th>{L('Veiksmas', 'Action')}</th><th class="r">{L('Vidurkis vienam statymui', 'Average result per bet')}</th></tr></thead><tbody>{tip.evs.map(([a, v]) => <tr key={a} class={a === tip.best ? 'on' : ''}><td>{actName(a)}</td><td class="r">{evText(v)}</td></tr>)}</tbody></table>
            {tip.evs[0][0] !== tip.best && <p class="small">{L('Būtent su šiomis kortomis kitas veiksmas šiek tiek geresnis: lentelė žiūri tik į sumą, ne į kiekvieną kortą.', 'With exactly these cards another action is slightly better: the chart looks only at the total, not at every card.')}</p>}</div>}
          {!tip && !small && miss && skill.value.tell && <div class="tip"><b>{L('Strategija siūlė: ', 'The strategy said: ')}{actName(miss.adv.best).toLowerCase()}.</b> {miss.adv.why}</div>}
          <BetInput disabled={!!st} />
          <Switch on={skill.value.tell} set={(tell) => (skill.value = { ...skill.value, tell })}>{L('Paaiškinti klaidas', 'Explain my mistakes')}</Switch>
          {skill.value.n > 0 && <dl class="kv small"><dt>{L('Ėjimai pagal strategiją', 'Moves that matched the strategy')}</dt><dd>{num(skill.value.good)} / {num(skill.value.n)}</dd><dt>{L('Klaidų kaina', 'Cost of mistakes')}</dt><dd>{num(skill.value.cost, 2)} {L('statymo', 'of a bet')}</dd></dl>}
        </div>
        <div class={'stage velvet' + (settings.value.fast ? ' quick' : '')}>
          <Shoe />
          <LastResults game="blackjack" fmt={(r) => signed(r.payout - r.bet)} />
          <div class="bj">
            <div class="bj-side">
              <div class="fan">{s ? <>{dealer.map((c, i) => <Card key={i + '-' + c} c={c} w={small ? 74 : 112} style={i === 1 ? FLIP : fly(i ? 0 : 110)} />)}{hole && <Card key="hole" c={null} w={small ? 74 : 112} style={fly(330)} />}</> : <><Card c={null} w={small ? 74 : 112} dim style={STILL} /><Card c={null} w={small ? 74 : 112} dim style={STILL} /></>}</div>
              <span class="sum">{L('Dalytojas', 'Dealer')}{s && <b key={dealer.length}>{dealer.length ? total(dealer).t : ''}</b>}</span>
            </div>
            <p class={'verdict' + (gain ? ' gain' : '') + (small && say ? ' say' : '')} aria-live="polite">{small && lead ? lead : end ? (many === 1 && !end.s.insured && outcome(end.s, end.s.hands[0]) === 'bj' ? 'Blackjack ' : '') + (end.net === 0 ? L('Statymas grąžintas', 'Bet returned') : signed(end.net))
              : !st ? L('Blackjack moka 3 : 2', 'Blackjack pays 3 : 2') : s!.phase === 'insurance' ? L('Dalytojas rodo tūzą. Drausti?', 'The dealer shows an ace. Insure?') : busy ? '\u00a0' : many > 1 ? L(`${s!.at + 1}-a ranka iš ${many}`, `Hand ${s!.at + 1} of ${many}`) : L('Tavo ėjimas', 'Your move')}{small && say && <small>{say}</small>}</p>
            <div class="hands">
              {hands.length ? hands.map((h, i) => { const t = total(h.cards), o = end ? outcome(end.s, h) : null; return (
                <div key={i} class={'bj-side' + (cur && cur !== h ? ' wait' : '')}>
                  <div class="fan">{h.cards.map((c, k) => <Card key={k + '-' + c} c={c} w={w} style={fly(k === 1 ? 220 : 0)} />)}</div>
                  <span class="sum">{many === 1 && L('Tu', 'You')}<b key={h.cards.length} style={h.cards.length === 2 ? '--s:0.6s' : undefined}>{isBJ(h.cards) && !h.split ? 'BJ' : t.soft && t.t < 21 && cur === h ? `${t.t - 10}/${t.t}` : t.t}</b><Chip units={(st?.bet ?? end?.bet ?? 0) * h.bet} size={30} net={o ? netOf(h, o) : undefined} />{o ? <em>{outName(o)}</em> : <em>{cr((st?.bet ?? 0) * h.bet)}</em>}</span>
                </div>); }) : <div class="bj-side"><div class="fan"><Card c={null} w={w} dim style={STILL} /><Card c={null} w={w} dim style={STILL} /></div><span class="sum">{L('Tu', 'You')}</span></div>}
            </div>
          </div>
        </div>
      </div>
      <RtpStrip def={blackjack} p={{}} cfg="bazine" />
      <GameInfo def={blackjack} extra={[{ label: L('Bazinė strategija', 'Basic strategy'), body: () => <Chart s={cur ? s : null} /> }]} how={<>
        <p>{L('Laimi ir tada, kai per 21 perlipa dalytojas; perlipęs pats pralaimi iškart. Tūzas vertas 1 arba 11, J, Q, K – po 10. Dalytojas ima kortas, kol turi 16 ar mažiau, ir sustoja nuo 17.', 'You also win if the dealer goes over 21; if you go over, you lose at once. An ace counts 1 or 11; J, Q and K count 10. The dealer draws on 16 or less and stops at 17 or more.')}</p>
        <ul>
          <li>{L('Imti – gauti dar vieną kortą, stovėti – likti su tuo, ką turi.', 'Hit: take another card. Stand: keep what you have.')}</li>
          <li>{L('Dubliuoti – padvigubinti statymą ir gauti lygiai vieną kortą. Galima turint dvi kortas, ir po skaidymo.', 'Double: double the bet and get exactly one more card. Allowed on any two cards, also after a split.')}</li>
          <li>{L('Skaidyti – dvi vienodos vertės kortas paversti dviem rankomis, antrai pridedant tokį pat statymą. Daugiausia 4 rankos.', 'Split: turn two cards of equal value into two hands, adding an equal bet for the second. Up to 4 hands.')}</li>
          <li>{L('Blackjack – tūzas ir dešimties vertės korta iš karto. Moka 3 : 2: statęs 10 gauni 25.', 'Blackjack: an ace and a ten-value card straight away. It pays 3 : 2, so a bet of 10 returns 25.')}</li>
          <li>{L('Draudimas – pusės statymo spėjimas, kad dalytojas su tūzu turi blackjack. Moka 2 : 1.', 'Insurance: a side bet of half your stake that a dealer showing an ace has blackjack. It pays 2 : 1.')}</li>
          <li>{L('6 kaladės, maišomos prieš kiekvieną ranką.', '6 decks, shuffled before every hand.')}</li>
          <li>{L('Tūzai skaidomi vieną kartą ir gauna po vieną kortą. 21 po skaidymo nėra blackjack.', 'Aces split once and get one card each. 21 after a split is not a blackjack.')}</li>
          <li>{L('Jei dalytojas rodo tūzą ar dešimtuką, jis blackjack pasitikrina prieš tavo ėjimą.', 'With an ace or a ten showing, the dealer checks for blackjack before you act.')}</li>
        </ul>
        <p>{L(`${pct(blackjack.rtp({}), 1)} grąža (RTP) galioja žaidžiant bazine strategija – vidutiniškai geriausiais ėjimais. Kiekviena klaida ją mažina.`, `The ${pct(blackjack.rtp({}), 1)} return (RTP) holds when you play basic strategy, the best moves on average. Every mistake lowers it.`)}</p>
        <p class="soft small">{L('Klavišai: tarpas dalinti, H imti, S stovėti, D dubliuoti, P skaidyti, I drausti, N nedrausti, A patarimas.', 'Keys: Space deal, H hit, S stand, D double, P split, I insure, N no insurance, A advice.')}</p></>} />
    </>
  );
}

const COLS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'];
function Chart({ s }: { s: BjState | null }) {
  const h = s?.hands[s.at], up = s ? (val(s.dealer[0]) === 1 ? 9 : val(s.dealer[0]) - 2) : -1, t = h ? total(h.cards) : null, pair = h && legal(s!).includes('split') ? val(h.cards[0]) : 0;
  const pairKey = pair && STRATEGY.PAIR[pair] ? 'p' + pair : null, here = pairKey ?? (t ? (t.soft ? 's' + t.t : 'h' + t.t) : '');
  const rows: [string, string, string][] = [
    ['h8', '5–8', 'HHHHHHHHHH'], ...Object.entries(STRATEGY.HARD).map(([k, r]) => ['h' + k, k, r] as [string, string, string]), ['h17', '17+', 'SSSSSSSSSS'],
    ...Object.entries(STRATEGY.SOFT).map(([k, r]) => ['s' + k, 'A ' + (+k - 11), r] as [string, string, string]), ['s19', 'A 8+', 'SSSSSSSSSS'],
    ...Object.entries(STRATEGY.PAIR).map(([k, r]) => ['p' + k, k === '1' ? 'A A' : `${k} ${k}`, r] as [string, string, string]),
  ];
  const norm = here[0] === 'h' && t!.t <= 8 ? 'h8' : here[0] === 'h' && t!.t >= 17 ? 'h17' : here[0] === 's' && t!.t >= 19 ? 's19' : here;
  const nm: Record<string, string> = { H: L('I', 'H'), S: L('S', 'S'), D: L('D', 'D'), d: L('D', 'D'), P: L('Sk', 'P') };
  return (
    <div class="stack">
      <p class="legend"><i class="cH" />{L('imti', 'hit')} <i class="cS" />{L('stovėti', 'stand')} <i class="cD" />{L('dubliuoti', 'double')} <i class="cP" />{L('skaidyti', 'split')}</p>
      <div class="scroll"><table class="chart"><thead><tr><th>{L('Ranka', 'Hand')}</th>{COLS.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>{rows.map(([id, name, r]) => <tr key={id}><th>{name}</th>{[...r].map((k, i) => <td key={i} class={'c' + (k === 'd' ? 'D' : k === '.' ? 'N' : k) + (id === norm && i === up ? ' here' : '')}>{nm[k] ?? ''}</td>)}</tr>)}</tbody></table></div>
      <p class="soft small prose">{L('Stulpelis – dalytojo korta. Kai dubliuoti nebegalima, imk; A 7 – stovėk. Tuščias langelis: poros neskaidyk, žaisk pagal jos sumą. Dešimtukų neskaidyk niekada.', 'Columns are the dealer’s card. When doubling is not possible, hit; with A 7, stand. Empty cell: do not split the pair, play its total. Never split tens.')}</p>
    </div>
  );
}
void T;
