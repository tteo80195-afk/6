import { syncAll } from '../app/store';
import { First } from '../ui/first';
import { useEffect, useRef, useState } from 'preact/hooks';
import { L, T, cr, signed } from '../app/i18n';
import { active, balance, closeRound, setActive, settings, take, type SeedRef } from '../app/bank';
import { persisted } from '../app/store';
import { sfx } from '../app/audio';
import { GameInfo, RtpStrip, Seg, useKeys } from '../ui/bits';
import { reduced, sleep } from '../ui/canvas';
import { FairStream, commit } from '../core/sg1';
import { UNIT } from '../core/units';
import { CUP_PAYS, DUEL_SHORT, cupPlace, cupPrize, cupPrizes, jointSeed, turnyras, type CupGame, type CupO, type CupP } from '../core/games/dvikovos';
import { BotTag, Locks, Say, Sign, nameOf } from './parts';
import { next, note, opened, someBots, type Opened } from './state';
import { Ring, lineOf, reveal, type Run } from './DuelView';

/** Turnyras išlieka perkrovus: visos baigtys išplaukia iš sėklos, įrašoma tik kiek ratų jau parodyta. */
interface Cup { p: CupP; bots: number[]; s: string[]; ref: SeedRef; seen: number }
const setup = persisted<CupP>('dvturnyras', { n: 8, game: 'kauliukai', fee: 50 * UNIT });
const key = 'dv-turnyras';
let memo: { h: string; o: CupO } | null = null;
const solve = (c: Cup): CupO => { if (memo?.h !== c.ref.hash) memo = { h: c.ref.hash, o: turnyras.play(new FairStream(jointSeed(c.s), c.ref.client, c.ref.nonce), c.p) }; return memo.o; };
const roundName = (left: number) => (left === 1 ? L('Finalas', 'Final') : left === 2 ? L('Pusfinalis', 'Semi-finals') : left === 4 ? L('Ketvirtfinalis', 'Quarter-finals') : L('Aštuntfinalis', 'Round of 16'));

export function CupView() {
  const [done, setDone] = useState<Cup | null>(null), cur = (active.value[key] as Cup | undefined) ?? null, c = cur ?? done, p = c?.p ?? setup.value, set = (x: Partial<CupP>) => { setDone(null); setup.value = { ...setup.value, ...x }; };
  const [run, setRun] = useState<Run | null>(null), [foe, setFoe] = useState(-1), nr = useRef(0), alive = useRef(true), box = useRef<HTMLDivElement>(null);
  useEffect(() => () => { alive.current = false; }, []);
  // Žaidėjas visada pirmoje poroje kairėje, nes tinklelio eilė nesikeičia
  const o = c ? solve(c) : null, seen = c ? (cur ? c.seen : o!.rounds.length) : 0, who = (i: number) => (i ? c!.bots[i - 1] : -1), busy = !!run && !run.over, prizes = cupPrizes(p.n, p.fee);
  const mine = o && cur ? o.rounds[seen]?.[0] : undefined;
  useEffect(() => { const el = box.current?.querySelector('.now') as HTMLElement | null; if (el && box.current) box.current.scrollTo({ left: el.offsetLeft - 20, behavior: 'smooth' }); }, [seen]);
  const enter = () => {
    syncAll(); if (active.value[key] || !take(p.fee)) return; const k = next.value, s = k.s.slice(0, p.n), hash = commit(jointSeed(s)); sfx.horn();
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
    if (busy || !cur || !mine || !o) return; nr.current++; setFoe(who(mine.b));
    await reveal(p.game, mine.o, nr.current, (x) => alive.current && setRun(x), settings.value.fast || reduced()); if (!alive.current) return;
    syncAll(); const at = active.value[key] as Cup | undefined; if (at?.ref.nonce !== cur.ref.nonce || at.seen !== cur.seen) return; // kitas skirtukas jau žengė šį žingsnį
    const x = { ...cur, seen: cur.seen + 1 }; if (mine.win === 0) { sfx.bell(); if (x.seen === o.rounds.length) finish(x); else setActive(key, x); } else finish(x);
    await sleep(50);
  };
  useKeys({ space: () => (cur ? void step() : enter()) });
  const out = c && !cur ? o!.place : 0, prize = out ? cupPrize(p, out) : 0, rounds = Math.log2(p.n);
  return (
    <>
      {cur || run ? <Ring g={p.game} run={run} foe={busy || run?.over ? foe : mine ? who(mine.b) : 0} /> : <div class="cup-start"><div class="cup-text"><h2>{L('Vieno pralaimėjimo turnyras', 'Single-elimination cup')}</h2><p>{L('Pralaimėjai dvikovą – iškrenti. Visi įnašai padalijami pirmoms vietoms.', 'Lose a duel and you are out. All entry fees are shared among the top places.')}</p></div></div>}
      <Say>{out ? <><strong>{out === 1 ? L('Turnyras laimėtas', 'You won the cup') : L(`${out}-a vieta iš ${p.n}`, `Place ${out} of ${p.n}`)}</strong> {prize ? L(`Gauni ${cr(prize)}, rezultatas ${signed(prize - p.fee)}`, `You get ${cr(prize)}, result ${signed(prize - p.fee)}`) : signed(-p.fee)}</> : run && busy ? lineOf(p.game, run, nameOf(foe)) || roundName(p.n / 2 ** (seen + 1)) : cur ? <><strong>{roundName(p.n / 2 ** (seen + 1))}</strong> {L('prieš', 'against')} {mine && nameOf(who(mine.b))}</> : prizes.map((x, i) => L(`${i + 1}-a vieta ${cr(x)}`, `place ${i + 1}: ${cr(x)}`)).join(', ')}</Say>
      <div class="panel dock dv-dock">
        {cur || busy ? <button class="btn main wide" disabled={busy} onClick={() => void step()}>{L('Žaisti dvikovą', 'Play the duel')}</button> : <>
          <div class="field"><span class="lab">{L('Vietų', 'Seats')}</span><Seg value={p.n} onChange={(n) => set({ n })} options={[4, 8, 16].map((x) => [x, String(x)] as const)} /></div>
          <div class="field"><span class="lab">{L('Žaidimas', 'Game')}</span><Seg value={p.game} onChange={(game: CupGame) => { setRun(null); set({ game }); }} options={(['moneta', 'kauliukai', 'kortos'] as CupGame[]).map((g) => [g, T(DUEL_SHORT[g])] as const)} /></div>
          <div class="field"><span class="lab">{L('Įnašas', 'Entry')} <em>{L('žaidimo kreditai', 'play credits')}</em></span><Seg value={p.fee} onChange={(fee) => set({ fee })} options={[10, 50, 200, 1000].map((x) => [x * UNIT, String(x)] as const)} /></div>
          <First />
          <button class="btn main wide" disabled={balance.value < p.fee} onClick={() => { setRun(null); enter(); }}>{done ? L('Naujas turnyras', 'New cup') : L('Dalyvauti', 'Join')}</button></>}
      </div>
      {o && c && <div class="panel bracket" ref={box} tabIndex={0} role="region" aria-label={L('Tinklelis', 'Bracket')}>{Array.from({ length: rounds }, (_, r) => (
        <section key={r} class={cur && r === seen ? 'now' : ''}><h3>{roundName(p.n / 2 ** (r + 1))}</h3><ol>{Array.from({ length: p.n / 2 ** (r + 1) }, (_, k) => { const m = r <= seen ? o.rounds[r][k] : null, over = r < seen; return <li key={k}>{m ? [m.a, m.b].map((i, j) => <span key={j} class={(i === 0 ? 'me ' : '') + (over ? (m.win === i ? 'w' : 'l') : '')}><Sign i={who(i)} small /><b>{nameOf(who(i))}</b><BotTag i={who(i)} />{over && <em>{m.o.score[j]}</em>}</span>) : <><span class="empty">–</span><span class="empty">–</span></>}</li>; })}</ol></section>))}</div>}
      <Locks who={c ? [-1, ...c.bots] : [-1]} round={c ? { hash: c.ref.hash, code: c.ref.client, nonce: c.ref.nonce, s: c.s } : null} shown={!!c && !cur} />
      <RtpStrip def={turnyras} p={p} cfg={`${p.n}-${p.game}`} />
      <GameInfo def={turnyras} how={<><p>{L('Visi sumoka vienodą įnašą. Kiekviename rate dvikovos laimėtojas eina toliau, pralaimėjęs iškrenta. Botai tarpusavyje žaidžia tokias pat tikras dvikovas.', 'Everyone pays the same entry fee. In each round the winner of a duel moves on and the loser is out. The bots play the same real duels among themselves.')}</p><ul>{Object.entries(CUP_PAYS).map(([n, x]) => <li key={n}>{L(`${n} vietos: ${x.map((k) => String(k).replace('.', ',') + ' %').join(', ')}`, `${n} seats: ${x.map((k) => k + '%').join(', ')}`)}</li>)}</ul><p>{L('Jei dalis nesidalija be liekanos, ji atitenka pirmai vietai. Išdalijama lygiai tiek, kiek sumokėta.', 'If a share does not divide evenly, the remainder goes to first place. Exactly what was paid in is paid out.')}</p></>} />
    </>
  );
}
