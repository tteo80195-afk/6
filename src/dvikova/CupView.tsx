import { syncAll } from '../app/store';
import { First } from '../ui/first';
import { useEffect, useRef, useState } from 'preact/hooks';
import { L, T, cr, crs, signed } from '../app/i18n';
import { active, balance, closeRound, setActive, settings, take, type SeedRef } from '../app/bank';
import { persisted } from '../app/store';
import { sfx } from '../app/audio';
import { GameInfo, RtpStrip, Seg, useKeys } from '../ui/bits';
import { reduced, sleep } from '../ui/canvas';
import { FairStream, commit } from '../core/sg1';
import { UNIT } from '../core/units';
import { CUP_PAYS, DUEL_SHORT, cupPlace, cupPrize, cupPrizes, jointSeed, turnyras, type CupGame, type CupO, type CupP } from '../core/games/dvikovos';
import { oddsAt } from './odds';
import { BotTag, Chance, Locks, Say, Sign, nameOf } from './parts';
import { next, note, opened, someBots, type Opened } from './state';
import { Ring, lineOf, reveal, type Run } from './DuelView';

/** Turnyras išlieka perkrovus: visos baigtys išplaukia iš sėklos, įrašoma tik kiek ratų jau parodyta. */
interface Cup { p: CupP; bots: number[]; s: string[]; ref: SeedRef; seen: number }
const setup = persisted<CupP>('dvturnyras', { n: 8, game: 'kauliukai', fee: 50 * UNIT });
const key = 'dv-turnyras';
let memo: { h: string; o: CupO } | null = null;
const solve = (c: Cup): CupO => { if (memo?.h !== c.ref.hash) memo = { h: c.ref.hash, o: turnyras.play(new FairStream(jointSeed(c.s), c.ref.client, c.ref.nonce), c.p) }; return memo.o; };
const roundName = (left: number) => (left === 1 ? L('Finalas', 'Final') : left === 2 ? L('Pusfinalis', 'Semi-finals') : left === 4 ? L('Ketvirtfinalis', 'Quarter-finals') : L('Aštuntfinalis', 'Round of 16'));

/** Tinklelis – turnyro scena tarp dvikovų: dvi šakos susitinka viduryje, todėl telpa ir siaurame ekrane. Kiti rezultatai pasirodo paeiliui. */
function Bracket({ p, o, seen, who, from, live }: { p: CupP; o: CupO; seen: number; from: number; who: (i: number) => number; live: boolean }) {
  const R = o.rounds.length, champ = o.rounds[R - 1][0].win, over = !live;
  const col = (r: number, side: 0 | 1 | 2) => {
    const all = o.rounds[r].map((m, k) => ({ m, k })), half = all.length / 2, list = side === 2 ? all : all.filter(({ k }) => (side ? k >= half : k < half)), known = over || r <= seen, played = over || r < seen;
    return <section key={r + '-' + side} class={['l', 'r', 'fin'][side]}><h3>{roundName(p.n / 2 ** (r + 1))}</h3><ol>{list.map(({ m, k }) => {
      const my = m.a === 0 || m.b === 0, d = played && r >= from && !my ? 0.25 + (r - from) * 0.7 + (k % 4) * 0.14 : 0;
      return <li key={k} class={(live && r === seen && my ? 'now ' : '') + (known ? '' : 'wait')} style={`--d:${d}s`}>{[m.a, m.b].map((i, j) => {
        const w = who(i); return known ? <span key={j} class={(i ? '' : 'me ') + (played ? (m.win === i ? 'w' : 'x') : '')}><Sign i={w} small /><b>{nameOf(w)}</b><BotTag i={w} />{played && <em>{m.o.score[j]}</em>}</span> : <span key={j} class="empty"><i class="sr">{L('dar nežinoma', 'not known yet')}</i></span>;
      })}</li>;
    })}</ol>{side === 2 && <p class="champ" style={`--d:${over ? 0.4 + (R - 1 - from) * 0.7 : 0}s`}>{over ? <><Sign i={who(champ)} /><b>{nameOf(who(champ))}</b><small>{L('Nugalėtojas', 'Winner')}</small></> : <><span class="sign">1</span><b>{crs(cupPrize(p, 1))}</b></>}</p>}</section>;
  };
  const sides = Array.from({ length: R - 1 }, (_, r) => r);
  return <div class={`bracket n${p.n}`} role="group" aria-label={L('Turnyro tinklelis', 'Cup bracket')}><div class="cols">{sides.map((r) => col(r, 0))}{col(R - 1, 2)}{sides.reverse().map((r) => col(r, 1))}</div><p class="soft small">{L('Visi tavo varžovai yra botai', 'All your opponents are bots')}</p></div>;
}

/** Jei scena nuslinkusi už ekrano, parodoma prieš dvikovą. */
const top = () => { if (scrollY > 120) scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); };
export function CupView() {
  const [done, setDone] = useState<Cup | null>(null), cur = (active.value[key] as Cup | undefined) ?? null, c = cur ?? done, p = c?.p ?? setup.value, set = (x: Partial<CupP>) => { setDone(null); setup.value = { ...setup.value, ...x }; };
  const [run, setRun] = useState<Run | null>(null), [foe, setFoe] = useState(-1), nr = useRef(0), alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  // Žaidėjas visada pirmoje poroje kairėje, nes tinklelio eilė nesikeičia
  const o = c ? solve(c) : null, seen = c ? (cur ? c.seen : o!.rounds.length) : 0, who = (i: number) => (i ? c!.bots[i - 1] : -1), busy = !!run && !run.over, prizes = cupPrizes(p.n, p.fee);
  const mine = o && cur ? o.rounds[seen]?.[0] : undefined;
  // Baigtis palaikoma akimirką, tada scena grįžta į tinklelį
  useEffect(() => { if (!run?.over) return; const t = setTimeout(() => setRun(null), settings.value.fast || reduced() ? 900 : 1700); return () => clearTimeout(t); }, [run]);
  const enter = () => {
    syncAll(); if (active.value[key] || !take(p.fee)) return; const k = next.value, s = k.s.slice(0, p.n), hash = commit(jointSeed(s)); sfx.horn(); top();
    // Skaičiai jau užrakinti; įrašomi iškart, kad perkrovus puslapį turnyras tęstųsi tas pats
    const e: Opened = { hash, code: k.code, nonce: k.nonce, s }; opened.value = [e, ...opened.value].slice(0, 300); next.value = { ...k, nonce: k.nonce + 1, s: k.s.map((_, i) => commit(k.s[i] + 'x' + crypto.getRandomValues(new Uint32Array(8)).join())) };
    setDone(null); setRun(null); setActive(key, { p, bots: someBots(p.n - 1), s, ref: { hash, client: k.code, nonce: k.nonce }, seen: 0 } satisfies Cup);
  };
  const finish = (x: Cup) => {
    const r = solve(x), prize = cupPrize(x.p, r.place); if (!closeRound(key, { bet: x.p.fee, payout: prize, text: turnyras.show(x.p, r), seed: x.ref, p: x.p })) return;
    const w = (i: number) => (i ? x.bots[i - 1] : -1); note(Array.from({ length: x.p.n }, (_, i) => { const ms = r.rounds.flat().filter((m) => m.a === i || m.b === i), pl = cupPlace(r.rounds, i); return { who: w(i), n: ms.length, w: ms.filter((m) => m.win === i).length, cups: +(pl === 1), net: cupPrize(x.p, pl) - x.p.fee }; }));
    if (alive.current) setDone(x); if (prize > x.p.fee) sfx.win(prize / x.p.fee); else sfx.lose();
  };
  const step = async () => {
    if (busy || !cur || !mine || !o) return; nr.current++; setFoe(who(mine.b)); top();
    await reveal(p.game, mine.o, nr.current, (x) => alive.current && setRun(x), settings.value.fast || reduced()); if (!alive.current) return;
    syncAll(); const at = active.value[key] as Cup | undefined; if (at?.ref.nonce !== cur.ref.nonce || at.seen !== cur.seen) return; // kitas skirtukas jau žengė šį žingsnį
    const x = { ...cur, seen: cur.seen + 1 }; if (mine.win === 0) { sfx.bell(); if (x.seen === o.rounds.length) finish(x); else setActive(key, x); } else finish(x);
    await sleep(50);
  };
  useKeys({ space: () => (cur ? void step() : enter()) });
  const out = c && !cur ? o!.place : 0, prize = out ? cupPrize(p, out) : 0, left = p.n / 2 ** (seen + 1), lose = cupPrize(p, left + 1), win = cupPrize(p, left === 1 ? 1 : left / 2 + 1);
  const stage = run ? <Ring g={p.game} run={run} foe={foe} /> : o && c ? <Bracket p={p} o={o} seen={seen} from={Math.max(0, c.seen - 1)} who={who} live={!!cur} /> : <div class="cup-start"><div class="cup-text"><h2>{L('Vieno pralaimėjimo turnyras', 'Single-elimination cup')}</h2><p>{L('Pralaimėjai dvikovą – iškrenti. Visi įnašai padalijami pirmoms vietoms.', 'Lose a duel and you are out. All entry fees are shared among the top places.')}</p></div></div>;
  const say = <Say>{out ? <><strong>{out === 1 ? L('Turnyras laimėtas', 'You won the cup') : L(`${out}-a vieta iš ${p.n}`, `Place ${out} of ${p.n}`)}</strong> {prize ? L(`Gauni ${cr(prize)}, rezultatas ${signed(prize - p.fee)}`, `You get ${cr(prize)}, result ${signed(prize - p.fee)}`) : signed(-p.fee)}</> : run && busy ? <><span>{lineOf(p.game, run, nameOf(foe)) || roundName(p.n / 2 ** (seen + 1))}</span><Chance v={oddsAt(p.game, run.o, run.k)} foe={nameOf(foe)} /></> : cur ? <><strong>{roundName(p.n / 2 ** (seen + 1))}</strong> {L('varžovas', 'against')} {mine && nameOf(who(mine.b))}{win > 0 && <span class="soft">{L(`Laimėjus ${left > 1 ? 'bent ' : ''}${crs(win)}, pralaimėjus ${crs(lose)}`, `Win: ${left > 1 ? 'at least ' : ''}${crs(win)}, lose: ${crs(lose)}`)}</span>}</> : prizes.map((x, i) => L(`${i + 1}-a vieta ${cr(x)}`, `place ${i + 1}: ${cr(x)}`)).join(', ')}</Say>;
  return (
    <>
      {out ? <>{say}{stage}</> : <>{stage}{say}</>}
      <div class={'panel dock dv-dock' + (out ? ' again' : '')}>
        {cur || busy ? <button class="btn main wide" disabled={busy} onClick={() => void step()}>{L('Žaisti dvikovą', 'Play the duel')}</button> : out ? <>
          <button class="btn" onClick={() => { sfx.tap(); setRun(null); setDone(null); }}>{L('Keisti sąlygas', 'Change setup')}</button>
          <button class="btn main" disabled={balance.value < p.fee} onClick={() => { setRun(null); enter(); }}>{L('Naujas turnyras', 'New cup')} {crs(p.fee)}</button></> : <>
          <div class="field"><span class="lab">{L('Vietų', 'Seats')}</span><Seg value={p.n} onChange={(n) => set({ n })} options={[4, 8, 16].map((x) => [x, String(x)] as const)} /></div>
          <div class="field"><span class="lab">{L('Žaidimas', 'Game')}</span><Seg value={p.game} onChange={(game: CupGame) => { setRun(null); set({ game }); }} options={(['moneta', 'kauliukai', 'kortos'] as CupGame[]).map((g) => [g, T(DUEL_SHORT[g])] as const)} /></div>
          <div class="field"><span class="lab">{L('Įnašas', 'Entry')} <em>{L('žaidimo kreditai', 'play credits')}</em></span><Seg value={p.fee} onChange={(fee) => set({ fee })} options={[10, 50, 200, 1000].map((x) => [x * UNIT, String(x)] as const)} /></div>
          <First />
          <button class="btn main wide" disabled={balance.value < p.fee} onClick={() => { setRun(null); enter(); }}>{L('Dalyvauti', 'Join')}</button></>}
      </div>
      <Locks who={c ? [-1, ...c.bots] : [-1]} round={c ? { hash: c.ref.hash, code: c.ref.client, nonce: c.ref.nonce, s: c.s } : null} shown={!!c && !cur} redo={c && o ? { def: turnyras, p: c.p, o } : null} />
      <RtpStrip def={turnyras} p={p} cfg={`${p.n}-${p.game}`} />
      <GameInfo def={turnyras} how={<><p>{L('Visi sumoka vienodą įnašą. Kiekviename rate dvikovos laimėtojas eina toliau, pralaimėjęs iškrenta. Botai tarpusavyje žaidžia tokias pat tikras dvikovas.', 'Everyone pays the same entry fee. In each round the winner of a duel moves on and the loser is out. The bots play the same real duels among themselves.')}</p><ul>{Object.entries(CUP_PAYS).map(([n, x]) => <li key={n}>{L(`${n} vietos: ${x.map((k) => String(k).replace('.', ',') + ' %').join(', ')}`, `${n} seats: ${x.map((k) => k + '%').join(', ')}`)}</li>)}</ul><p>{L('Jei dalis nesidalija be liekanos, ji atitenka pirmai vietai. Išdalijama lygiai tiek, kiek sumokėta.', 'If a share does not divide evenly, the remainder goes to first place. Exactly what was paid in is paid out.')}</p></>} />
    </>
  );
}
