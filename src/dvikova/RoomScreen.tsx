import { First } from '../ui/first';
import { useEffect, useRef, useState } from 'preact/hooks';
import { L, T, num, plural } from '../app/i18n';
import { now, onBreak, profile, settings } from '../app/bank';
import { sfx } from '../app/audio';
import { Seg, useKeys } from '../ui/bits';
import { reduced } from '../ui/canvas';
import { FairStream, commit } from '../core/sg1';
import { DUELS, DUEL_NAMES, DUEL_SHORT, ROUTE, jointSeed, type DuelId, type DuelO } from '../core/games/dvikovos';
import type { Outcome } from '../core/kambarys';
import { oddsAt } from './odds';
import { Chance, Say } from './parts';
import { Ring, lineOf, mirror, randomRoute, reveal, type Run } from './DuelView';
import { deadline, enter, fault, lock, quit, restart, resume, room, setup, status } from './net';

const ERR: Record<string, () => string> = {
  serveris: () => L('Kambarių serveris nepasiekiamas. Jį paleidžia komanda „npm run kambariai“, tada puslapis atidaromas jos parodytu adresu.', 'The room server is not reachable. Start it with “npm run kambariai” and open the page at the address it prints.'),
  'vardas-uzimtas': () => L('Šiame kambaryje toks vardas jau yra. Pasirink kitą.', 'That name is already in this room. Pick another one.'), pilnas: () => L('Kambaryje jau yra du žaidėjai.', 'The room already has two players.'),
  kodas: () => L('Kodas – nuo 4 iki 6 raidžių A–Z.', 'The code is 4 to 6 letters A–Z.'), vardas: () => L('Įvesk vardą.', 'Enter a name.'), 'per-daug': () => L('Vienas iš jūsų tiek taškų neturi.', 'One of you does not have that many points.'),
  'nera-varzovo': () => L('Varžovas dar neprisijungė.', 'Your opponent has not joined yet.'), 'raundas-vyksta': () => L('Raundas jau vyksta, žaidimą ir statymą keisi po jo.', 'The round is on; change the game or stake after it.'), marsrutas: () => L('Maršrutas neužbaigtas. Pažymėk 10 langelių.', 'The route is not finished. Mark 10 tiles.'),
  'kitas-langas': () => L('Kambarys atidarytas kitame lange.', 'The room is open in another window.'), pasikeite: () => L('Varžovas ką tik pakeitė žaidimą ar statymą. Pažiūrėk ir užrakink iš naujo.', 'Your opponent just changed the game or stake. Check it and lock again.'), pakeistas: () => L('Skaičius neatitiko užrakto, raundas pralaimėtas.', 'The number did not match its lock, so the round is lost.'),
};
/** Naršyklė pati perskaičiuoja raundą iš atskleistų skaičių. */
const checked = (o: Outcome, code: string) => !!o.o && o.secrets.every((s, i) => s && commit(s) === o.hashes[i]) && JSON.stringify(DUELS[o.game](new FairStream(jointSeed(o.secrets as string[]), code, o.nr), { routes: o.routes })) === JSON.stringify(o.o);
const newCode = () => Array.from({ length: 5 }, () => 'ABDEGKLMNPRSTVZ'[Math.floor(Math.random() * 15)]).join('');

export function RoomScreen() {
  useEffect(() => resume(), []);
  return room.value ? <Table /> : <Door />;
}
function Door() {
  const [name, setName] = useState(profile.value.name.slice(0, 16)), [code, setCode] = useState(''), busy = status.value === 'jungiasi', go = (c: string) => { sfx.tap(); enter(c, name); };
  return (
    <div class="cup-start room-door">
      <h2>{L('Kambarys dviem', 'A room for two')}</h2>
      <p>{L('Susitarkite kodą ir žaiskite kiekvienas iš savo įrenginio.', 'Agree on a code and play, each of you on your own device.')}</p>
      <div class="panel stack">
        <label class="field"><span>{L('Vardas', 'Name')} <em>{L('slapyvardis, ne tikras vardas', 'a nickname, not your real name')}</em></span><div class="inp"><input value={name} maxLength={16} onInput={(e) => setName(e.currentTarget.value)} /></div></label>
        <First />
        <button class="btn main wide" disabled={busy || !name.trim() || onBreak.value} onClick={() => go(newCode())}>{L('Sukurti kambarį', 'Create a room')}</button>
        <form class="row" onSubmit={(e) => { e.preventDefault(); go(code); }}><div class="inp" style="flex:1"><input aria-label={L('Kambario kodas', 'Room code')} placeholder={L('draugo kodas', 'your friend’s code')} value={code} maxLength={6} autocomplete="off" onInput={(e) => setCode(e.currentTarget.value.toUpperCase().replace(/[^A-Z]/g, ''))} /></div><button class="btn" disabled={busy || code.length < 4 || !name.trim() || onBreak.value}>{L('Prisijungti', 'Join')}</button></form>
        {fault.value && <p role="alert"><b>{(ERR[fault.value] ?? (() => fault.value))()}</b></p>}
        <p class="soft small">{L('Kambaryje žaidžiama taškais, ne kreditais: abu gaunate po 1 000, o išėjus jie dingsta. Tyčia pralaimėjus varžovas nieko negauna, todėl kreditų taip perduoti neįmanoma.', 'Rooms use points, not credits: you both get 1,000 and they vanish when you leave. Losing on purpose gives your opponent nothing, so credits cannot be passed this way.')}</p>
      </div>
    </div>
  );
}
function Table() {
  const v = room.value!, me = v.me, him = 1 - me, foe = v.seats[him], mine = v.seats[me]!, [run, setRun] = useState<Run | null>(null), [shown, setShown] = useState(v.last?.nr ?? 0), [route, setRoute] = useState<number[]>([]), alive = useRef(true), last = v.last;
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const [chips, setChips] = useState([mine.chips, foe?.chips ?? 0]);
  useEffect(() => { // nauja baigtis – parodoma žingsnis po žingsnio
    if (!last || last.nr <= shown) { if (!run || run.over) setChips([mine.chips, foe?.chips ?? 0]); return; }
    const done = () => { if (!alive.current) return; setShown(last.nr); setChips([mine.chips, foe?.chips ?? 0]); if (last.win === me) sfx.win(2); else if (last.win === him) sfx.lose(); };
    if (!last.o) { setRun(null); done(); return; } const o = me ? mirror(last.o as DuelO) : (last.o as DuelO);
    void reveal(last.game, o, last.nr, (x) => alive.current && setRun(x), settings.value.fast || reduced()).then(done);
  }, [last?.nr, v]);
  const show = !!run && !run.over, res = last && last.nr === shown ? last : null, locked = !!v.hashes[me], wait = v.phase === 'laukia', g = (show || (run && res) ? (last?.game ?? v.game) : v.game) as DuelId, poor = mine.chips < 1 || (foe && foe.chips < 1);
  void now.value; const sec = deadline.value ? Math.max(0, Math.ceil((deadline.value - Date.now()) / 1000)) : 0, foeN = foe?.name ?? L('Laukiame', 'Waiting');
  const change = (game: DuelId, stake: number) => { setRun(null); setup(game, stake); }, steps = [10, 50, 100, 250, 500];
  const no = !foe || locked || show || v.phase === 'atskleidimas' || status.value !== 'yra' || onBreak.value;
  const go = () => { sfx.bet(); setRun(null); let r = route; if (v.game === 'minos' && r.length !== ROUTE) { r = randomRoute(); setRoute(r); } lock(v.game === 'minos' ? r : null); };
  useKeys({ space: () => { if (!no && !(poor && foe)) go(); } });
  const why = res && !res.o ? (res.why === 'nutraukta' ? L('Abu dingote, statymai grąžinti.', 'You both dropped out, stakes returned.') : res.bad[0] === me ? (res.why === 'pakeistas' ? L('Tavo skaičius neatitiko užrakto.', 'Your number did not match its lock.') : L('Tavo skaičius neatskleistas laiku.', 'Your number was not revealed in time.')) : res.why === 'pakeistas' ? L(`${foeN} pakeitė savo skaičių, todėl pralaimi.`, `${foeN} changed their number and loses.`) : L(`${foeN} neatskleidė skaičiaus per 10 s, todėl pralaimi.`, `${foeN} did not reveal their number within 10 s and loses.`)) : '';
  return (
    <>
      <div class="room-bar"><b>{L('Kambarys', 'Room')} <span class="code">{v.code}</span></b><button class="btn slim" onClick={() => { void navigator.clipboard?.writeText(v.code); sfx.tap(); }}>{L('Kopijuoti kodą', 'Copy code')}</button>{status.value === 'dingo' && <span class="bad">{L('Ryšys nutrūko, jungiamasi iš naujo', 'Connection lost, reconnecting')}</span>}<span class="sp hide-m" /><button class="btn slim" onClick={quit}>{L('Išeiti', 'Leave')}</button></div>
      <Say>{show ? <><span>{lineOf(g, run!, foeN) || L(`Bankas ${num(last!.stake * 2)}`, `Pot ${num(last!.stake * 2)}`)}</span><Chance v={oddsAt(g, run!.o, run!.k)} foe={foeN} /></> : !foe ? <><strong>{v.code}</strong> {L('Pasakyk šį kodą draugui. Raundas prasidės, kai jis prisijungs.', 'Tell this code to your friend. You can start once they join.')}</> : v.phase === 'atskleidimas' ? L(`Laukiama varžovo skaičiaus, liko ${sec} s`, `Waiting for the opponent’s number, ${sec} s left`) : locked ? L(`Užrakinta. Laukiame, kol užrakins ${foeN}.`, `Locked. Waiting for ${foeN} to lock.`) : v.hashes[him] ? L(`${foeN} jau užrakino. Tavo eilė.`, `${foeN} has locked. Your turn.`) : res ? <><strong>{res.win < 0 ? L('Lygiosios', 'A tie') : res.win === me ? L('Laimėjai', 'You win') : L(`Laimi ${foeN}`, `${foeN} wins`)}</strong> {why || lineOf(res.game, run ?? { o: me ? mirror(res.o!) : res.o!, k: 99, nr: res.nr, over: true }, foeN)} {res.o && checked(res, v.code) && <span class="good">{L('Baigtį perskaičiavo ir tavo naršyklė, ji sutampa.', 'Your browser recalculated the outcome and it matches.')}</span>}</> : L('Pasirinkite žaidimą ir abu užrakinkite savo skaičius.', 'Pick a game and both lock your numbers.')}</Say>
      <Ring g={g} run={run} foe={0} bot={false} foeName={foeN} route={route} pick={g === 'minos' && !locked && !show ? (t) => { setRun(null); setRoute((x) => (x.includes(t) ? x.filter((y) => y !== t) : x.length < ROUTE ? [...x, t] : x)); } : undefined}
        left={<span class="chips">{num(chips[0])}</span>} right={foe ? <span class="chips">{num(chips[1])}{!foe.on && <em> {L('dingo', 'gone')}</em>}</span> : null} />
      <div class="panel dock dv-dock">
        {poor && foe ? <button class="btn main" disabled={show} onClick={restart}>{L('Abiem po 1 000 iš naujo', 'Reset both to 1,000')}</button> : <button class="btn main" disabled={no} onClick={go}>{L('Užrakinti', 'Lock in')} {v.stake} {L(plural(v.stake, 'tašką', 'taškus', 'taškų'), 'points')}</button>}
      </div>
      <div class="panel dv-dock room-set">
        <div class="field"><span class="lab">{L('Žaidimas', 'Game')}</span><Seg value={v.game} disabled={!wait || show} onChange={(x: DuelId) => change(x, v.stake)} options={(Object.keys(DUEL_NAMES) as DuelId[]).map((d) => [d, T(DUEL_SHORT[d])] as const)} /></div>
        <div class="field"><span class="lab">{L('Statymas', 'Stake')} <em>{L('kambario taškai', 'room points')}</em></span><Seg value={v.stake} disabled={!wait || show} onChange={(x) => change(v.game, x)} options={[...new Set([...steps, v.stake])].sort((a, b) => a - b).map((x) => [x, num(x)] as const)} /></div>
      </div>
      {fault.value && <p class="note bad" role="alert">{(ERR[fault.value] ?? (() => L('Serveris veiksmo nepriėmė, raundas nepasikeitė. Pabandyk dar kartą.', 'The server did not accept that and the round is unchanged. Try again.')))()}</p>}
      <div class="panel under prose"><p>{L('Užrakindamas savo naršyklėje sukuri slaptą skaičių, o varžovas mato tik jo maišą – atspaudą, iš kurio skaičiaus nesužinosi. Užrakinus abiem, skaičiai atskleidžiami ir iš jų kartu apskaičiuojama baigtis. Neatskleidęs per 10 sekundžių pralaimi, todėl išjungti langą blogai besiklostant neverta.', 'Locking in creates a secret number in your browser and your opponent sees only its hash, a fingerprint that does not give the number away. Once both have locked, the numbers are revealed and the outcome is calculated from both. Whoever does not reveal within 10 seconds loses, so closing the window does not help.')}</p><p class="soft">{L('Namų dalies nėra. Taškai galioja tik šiame kambaryje.', 'There is no house edge. Points are valid only in this room.')}</p></div>
    </>
  );
}
