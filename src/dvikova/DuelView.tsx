import { coin } from '../app/moments';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { L, T, cr, signed } from '../app/i18n';
import { settings } from '../app/bank';
import { sfx } from '../app/audio';
import { BetInput, GameInfo, MainBtn, RtpStrip, bet, useKeys } from '../ui/bits';
import { Card } from '../ui/cards';
import { reduced, sleep } from '../ui/canvas';
import { BOMBS, DUEL_DEFS, ROUTE, TILES, power, type CardsO, type CoinO, type DiceO, type DuelId, type DuelO, type MinesO } from '../core/games/dvikovos';
import { DICE_STEPS, oddsAt } from './odds';
import { BotTag, Chance, Die, Locks, Moon, Say, Sign, Sun, nameOf } from './parts';
import { last, note, playDuel, redo, someBots } from './state';

/** Tempas: paskutinis lemiamas veiksmas laukia ilgiau, pakartotiniai ridenimai ir jau aiški pabaiga eina greičiau. */
const pace = (g: DuelId, o: DuelO, k: number, quick: boolean): number => {
  if (g === 'kauliukai') return quick ? 56 : [520, 380, 380, 560, 520][(k - 1) % DICE_STEPS] * (k > DICE_STEPS ? 0.7 : 1);
  if (quick) return 140; if (g === 'moneta') return 1050; if (g === 'kortos') return k % 2 ? 880 : 620;
  return k > Math.min(...o.score) + 1 ? 170 : 340;
};
/** Kiek animacijos žingsnių turi jau žinoma baigtis. */
export const stepsOf = (g: DuelId, o: DuelO) => (g === 'moneta' ? (o as CoinO).flips.length : g === 'kauliukai' ? (o as DiceO).rolls.length * DICE_STEPS : g === 'kortos' ? (o as CardsO).pairs.length * 2 : Math.max(...o.score) + 1);
export interface Run { o: DuelO; k: number; over: boolean; nr: number }

/** Dvi pusės: tavo auksinė ir varžovo juoda. Tą patį vaizdą naudoja dvikovos, turnyrai ir kambariai. */
export function Ring({ g, run, foe, route, pick, left, right, bot = true, foeName }: { g: DuelId; run: Run | null; foe: number; route?: number[]; pick?: (t: number) => void; left?: ComponentChildren; right?: ComponentChildren; bot?: boolean; foeName?: string }) {
  const done = !!run?.over, w = done ? run!.o.win : null, k = run?.k ?? 0;
  return (
    <div class={`ring g-${g}` + (run ? ' live' : '')}>
      <section class={'half a' + (w === 0 ? ' won' : w === 1 ? ' lost' : '')}><header><Sign i={-1} /><h2>{L('Tu', 'You')}</h2>{left}</header><Side g={g} run={run} j={0} route={route} pick={pick} /></section>
      {g === 'moneta' && <CoinMid run={run} />}
      <section class={'half b' + (w === 1 ? ' won' : w === 0 ? ' lost' : '')}><header>{bot ? <Sign i={foe} /> : <span class="sign">{(foeName ?? '?').slice(0, 2)}</span>}<h2>{foeName ?? nameOf(foe)}</h2>{bot && <BotTag i={foe} />}{right}</header><Side g={g} run={run} j={1} /></section>
      <span class="sr" aria-live="off">{k}</span>
    </div>
  );
}
function CoinMid({ run }: { run: Run | null }) {
  const o = run?.o as CoinO | undefined, k = run?.k ?? 0, f = o && k > 0 ? o.flips[k - 1] : 0;
  return <div class={'coinbox' + (k ? ' go' : '')} key={(run?.nr ?? 0) + '/' + k}><b class="shade" /><div class="coin" style={`--end:${1440 + f * 180}deg`} role="img" aria-label={f ? L('mėnulis', 'moon') : L('saulė', 'sun')}><i class="f"><Sun /></i><i class="r"><Moon /></i></div></div>;
}
function Side({ g, run, j, route, pick }: { g: DuelId; run: Run | null; j: 0 | 1; route?: number[]; pick?: (t: number) => void }) {
  const k = run?.k ?? 0;
  if (g === 'moneta') {
    const o = run?.o as CoinO | undefined, sc = o ? o.flips.slice(0, run!.over ? undefined : k).filter((f) => f === j).length : 0, fresh = o && !run!.over && !(settings.value.fast || reduced()) && o.flips[k - 1] === j ? sc - 1 : -1;
    return <div class="pips" role="img" aria-label={`${sc} / 3`}>{[0, 1, 2].map((i) => <i key={i} class={i < sc ? (i === fresh ? 'on new' : 'on') : ''}>{j ? <Moon /> : <Sun />}</i>)}</div>;
  }
  if (g === 'kauliukai') {
    const o = run?.o as DiceO | undefined, i = Math.max(0, Math.ceil(k / DICE_STEPS) - 1), r = o && k ? o.rolls[i] : null, seen = r ? (run!.over ? 4 : (k - 1) % DICE_STEPS) : 0, v = r ? [r[j * 2], r[j * 2 + 1]] : j ? [3, 4] : [4, 3], down = [0, 1].map((n) => !!r && seen > n * 2 + j);
    return <div class="dice"><div class={r ? '' : 'idle'}>{v.map((x, n) => <Die key={n} v={x} roll={!!r && !down[n]} land={down[n] && !run!.over} />)}</div><b class={'total' + (r && down[0] && !down[1] ? ' half-sum' : '')}>{r && down[0] ? v[0] + (down[1] ? v[1] : 0) : '–'}</b></div>;
  }
  if (g === 'kortos') {
    const o = run?.o as CardsO | undefined, i = Math.max(0, Math.ceil(k / 2) - 1), at = (n: number) => (o && (n < i || (n === i && k % 2 === 0) || (n === i && j === 0 && k > 0)) ? o.pairs[n][j] : null), old = o ? o.pairs.slice(0, i).map((x) => x[j]) : [];
    return <div class="war"><Card key={at(i) + '/' + i} c={at(i)} w={0} /><div class="pile">{old.map((c) => <Card key={c} c={c} w={0} />)}</div></div>;
  }
  const o = run?.o as MinesO | undefined, path = o ? o.routes[j] : j === 0 ? route ?? [] : [], sc = o ? Math.min(k, o.score[j]) : 0, dead = !!o && o.score[j] < ROUTE && k > o.score[j];
  return (
    <div class="field5"><div role={j ? 'img' : 'group'} aria-label={j ? L('Varžovo laukas', 'Opponent’s field') : L('Tavo maršrutas', 'Your route')}>{Array.from({ length: TILES }, (_, t) => {
      const p = path.indexOf(t), here = p >= 0 && p < sc, boom = dead && p === o!.score[j], bomb = run?.over && o!.bombs.includes(t);
      const cls = 't' + (here ? ' ok' : '') + (boom ? ' boom' : '') + (bomb && !boom ? ' bomb' : '') + (p >= 0 && !here && !boom ? ' plan' : ''), inner = boom || bomb ? <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="6.5" /><path d="M12 2v5M3 8l4 2.500M21 8l-4 2.500" /></svg> : p >= 0 ? p + 1 : '';
      return j === 0 && pick ? <button key={t} class={cls} disabled={!!run && !run.over} aria-label={L(`Langelis ${t + 1}`, `Tile ${t + 1}`) + (p >= 0 ? L(`, ėjimas ${p + 1}`, `, move ${p + 1}`) : '')} aria-pressed={p >= 0} onClick={() => pick(t)}>{inner}</button> : <span key={t} class={cls}>{inner}</span>;
    })}</div><b class="total">{o ? sc : j ? '–' : `${path.length}/${ROUTE}`}</b></div>
  );
}
export function lineOf(g: DuelId, r: Run, foe: string): string {
  const o = r.o, k = r.k, i = Math.max(0, Math.ceil(k / 2) - 1);
  if (r.over) return g === 'minos' ? L(`Tu nuėjai ${o.score[0]}, ${foe} – ${o.score[1]}.`, `You reached ${o.score[0]}, ${foe} ${o.score[1]}.`) : g === 'moneta' ? L(`Serija ${o.score.join(':')}.`, `Series ${o.score.join(':')}.`) : g === 'kauliukai' ? `${o.score.join(':')}.` : '';
  if (g === 'kauliukai') {
    const n = Math.max(0, Math.ceil(k / DICE_STEPS) - 1), x = (o as DiceO).rolls[n], s = (k - 1) % DICE_STEPS, need = x[0] + x[1] - x[2];
    if (s === 3 && need >= 1 && need <= 5) return need === 5 ? L(`${foe}: reikia šešeto.`, `${foe} needs a 6.`) : L(`${foe}: reikia ${need + 1} ar daugiau.`, `${foe} needs ${need + 1} or more.`);
    return s === 4 && n < (o as DiceO).rolls.length - 1 ? L('Lygu, ridenama dar kartą.', 'A tie, rolling again.') : '';
  }
  if (g === 'kortos' && k % 2 === 0 && k > 0 && i < (o as CardsO).pairs.length - 1) { const x = (o as CardsO).pairs[i]; return power(x[0]) === power(x[1]) ? L('Lygios kortos, traukiama kita pora.', 'Equal cards, the next pair is drawn.') : ''; }
  return '';
}
const sound = (g: DuelId, r: Run) => { if (g === 'moneta') (settings.value.fast || reduced() ? sfx.flip : coin)(); else if (g === 'kauliukai') (r.k % DICE_STEPS === 1 ? sfx.whoosh(0.3) : sfx.chip()); else if (g === 'kortos') sfx.card(); else (r.k > Math.min(...r.o.score) ? sfx.snap() : sfx.step(r.k)); };
/** Parodo jau nulemtą baigtį žingsnis po žingsnio. */
export async function reveal(g: DuelId, o: DuelO, nr: number, set: (r: Run) => void, quick: boolean) {
  const n = stepsOf(g, o);
  for (let k = 1; k <= n; k++) { const r = { o, k, nr, over: false }; set(r); sound(g, r); await sleep(pace(g, o, k, quick)); }
  set({ o, k: n, nr, over: true });
}
export const randomRoute = () => { const x = Array.from({ length: TILES }, (_, i) => i); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x.slice(0, ROUTE); };

/** Antros vietos žaidėjui vaizdas apverčiamas: tavo pusė visada kairėje. */
export const mirror = (o: DuelO): DuelO => { const x = { ...o, score: [o.score[1], o.score[0]], win: o.win < 0 ? -1 : 1 - o.win } as any; if (x.flips) x.flips = x.flips.map((f: number) => 1 - f); if (x.rolls) x.rolls = x.rolls.map((r: number[]) => [r[2], r[3], r[0], r[1]]); if (x.pairs) x.pairs = x.pairs.map((r: number[]) => [r[1], r[0]]); if (x.routes) x.routes = [x.routes[1], x.routes[0]]; return x; };

const HOW: Record<DuelId, () => [string, string]> = {
  moneta: () => ['Moneta metama, kol kuris nors surenka tris. Saulė – tavo, mėnulis – varžovo.', 'The coin is tossed until one side has three. Sun is yours, moon is your opponent’s.'],
  kauliukai: () => ['Kiekvienas ridena du kauliukus, laimi didesnė suma. Lygiosiomis ridenama iš naujo.', 'Each rolls two dice and the higher total wins. Ties are rolled again.'],
  kortos: () => ['Abu gauna po kortą iš tos pačios kaladės, laimi aukštesnė (tūzas stipriausias). Lygios kortos – traukiama kita pora.', 'Both get a card from the same deck and the higher one wins (aces are high). On equal cards the next pair is drawn.'],
  minos: () => [`Pasirink ${ROUTE} langelių eilę. Abu lauke turi tas pačias ${BOMBS} minas; laimi tas, kas nueina toliau, o lygiosiomis įnašai grąžinami. Varžovo maršrutas atsitiktinis ir parenkamas nematant tavo.`, `Choose an order of ${ROUTE} tiles. Both fields have the same ${BOMBS} mines; whoever gets further wins, and ties return the stakes. The opponent’s route is random and chosen without seeing yours.`],
};

export function DuelView({ g }: { g: DuelId }) {
  const [foe, setFoe] = useState(() => someBots(1)[0]), [run, setRun] = useState<Run | null>(null), [res, setRes] = useState<{ net: number } | null>(null), [route, setRoute] = useState<number[]>([]), nr = useRef(0), alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  const busy = !!run && !run.over, def = DUEL_DEFS[g];
  const go = async () => {
    if (busy) return; const quick = settings.value.fast || reduced(), mine = g === 'minos' ? (route.length === ROUTE ? route : fill(route)) : null;
    const who = run ? someBots(1, foe)[0] : foe, r = playDuel(def as any, mine ? { routes: [mine, null] } : {}, bet.value, 2, 2500, 9000); if (!r) return;
    if (mine) setRoute(mine); sfx.bet(); setFoe(who); setRes(null); nr.current++;
    const o = r.o as DuelO; await reveal(g, o, nr.current, (x) => alive.current && setRun(x), quick);
    r.finish(); note([{ who: -1, n: 1, w: +(o.win === 0), net: r.net }, { who, n: 1, w: +(o.win === 1), net: -r.net }]);
    if (!alive.current) return; setRes({ net: r.net }); if (r.net > 0) sfx.win(2); else if (r.net < 0) sfx.lose();
  };
  useKeys({ space: () => void go() });
  const fill = (x: number[]) => [...x, ...randomRoute().filter((t) => !x.includes(t))].slice(0, ROUTE);
  const pick = (t: number) => { sfx.tap(); setRes(null); if (run) { setRun(null); return; } /* pirmas palietimas po raundo tik grąžina didelį lauką */ setRoute((x) => (x.includes(t) ? x.filter((y) => y !== t) : x.length < ROUTE ? [...x, t] : x)); };
  const foeN = nameOf(foe), o = run?.o;
  const ring = <Ring g={g} run={run} foe={foe} route={route} pick={g === 'minos' ? pick : undefined} />;
  const say = <Say>{run?.over && o ? <><strong>{o.win < 0 ? L('Lygiosios', 'A tie') : o.win ? L(`Laimi ${foeN}`, `${foeN} wins`) : L('Laimėjai', 'You win')}</strong> {lineOf(g, run, foeN)} {res && signed(res.net)}</> : run ? <><span>{lineOf(g, run, foeN) || L('Bankas', 'Pot') + ' ' + cr(bet.value * 2)}</span><Chance v={oddsAt(g, run.o, run.k)} foe={foeN} /></> : <>{L('Bankas', 'Pot')} {cr(bet.value * 2)}{L(', viskas atitenka laimėtojui', ', all of it goes to the winner')}</>}</Say>;
  return (
    <>
      {g === 'minos' && run && matchMedia('(max-width: 860px)').matches ? <>{say}{ring}</> : <>{ring}{say}</>}
      <div class="panel dock dv-dock">
        <BetInput label={L('Kiekvieno įnašas', 'Each stakes')} disabled={busy} />
        {g === 'minos' && <button class="btn" disabled={busy} onClick={() => { setRun(null); setRes(null); sfx.tap(); setRoute(randomRoute()); }}>{L('Atsitiktinis maršrutas', 'Random route')}</button>}
        <MainBtn disabled={busy} onClick={() => void go()}>{run?.over ? L('Kitas varžovas', 'Next opponent') : L('Pradėti dvikovą', 'Start the duel')}</MainBtn>
      </div>
      <Locks who={[-1, foe]} round={run ? last.value : null} shown={!!run?.over} redo={redo.value} />
      <RtpStrip def={def as any} p={{}} cfg="dviese" />
      <GameInfo def={def as any} how={<><p>{T(HOW[g]())}</p><p>{L('Namų dalies nėra. Tavo ir varžovo galimybės vienodos, todėl ilgainiui nei laimi, nei pralaimi: skirtumas yra tik sėkmė.', 'There is no house share. You and your opponent have equal chances, so over time you neither win nor lose: any difference is luck.')}</p><p class="soft small">{L('Klavišas: tarpas – kita dvikova.', 'Key: Space starts the next duel.')}</p></>} />
    </>
  );
}
