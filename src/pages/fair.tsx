import { useEffect, useRef, useState } from 'preact/hooks';
import { L, T, num, pct } from '../app/i18n';
import { active, history, rotateSeeds, seeds, toast } from '../app/bank';
import { FairStream, commit } from '../core/sg1';
import { NAMES } from '../app/names';
import { Hmac } from '../core/sha256';
import { GAMES, RTP_GAMES, gameById } from '../core/registry';
import { Canvas, type Frame } from '../ui/canvas';
import { SIM, Seg } from '../ui/bits';
import { jointSeed } from '../core/games/dvikovos';
import { simWorker } from '../app/sim';
/** „Išgalvotos lygos“ rungtynės turi atskiras sėklas; jos atskleidžiamos rungtynėms pasibaigus. */
const leagueSeed = (hash: string): string | undefined => { try { return (JSON.parse(localStorage.getItem('sk:lyga') ?? '{}').past ?? []).find((m: { hash: string }) => m.hash === hash)?.server; } catch { return undefined; } };

/** Dvikovų serverio sėkla sudaryta iš visų dalyvių slaptų skaičių; po raundo jie saugomi patikrai. */
const secretsOf = (hash: string): string[] | undefined => { try { return JSON.parse(localStorage.getItem('sk:dvslapti') ?? '[]').find((m: { hash: string }) => m.hash === hash)?.s; } catch { return undefined; } };
const duelSeed = (hash: string) => { const s = secretsOf(hash); return s && jointSeed(s); };

export default function Fair({ sub }: { sub: string[] }) {
  const rec = sub[0] && sub[0] !== 'sim' ? history.value.find((r) => r.id === +sub[0]) : undefined;
  return (
    <div class="stack">
      <header class="pav-head"><h1>{L('Tikrinti raundus', 'Verify rounds')}</h1></header>
      {!rec && <Latest />}
      <div class="cards">
        <Seeds />
        <Verify key={rec?.id ?? 0} rec={rec} />
      </div>
      <Simulate id={sub[0] === 'sim' ? sub[1] : undefined} />
      <RtpAll />
      <section class="panel prose">
        <h2>{L('Kaip tai veikia', 'How it works')}</h2>
        <ol>
          <li>{L('Prieš žaidžiant sukuriamas slaptas skaičius (serverio sėkla) ir parodomas jo atspaudas (SHA-256 maiša). Pakeitus sėklą atspaudas nebesutaptų.', 'Before you play, a secret number (the server seed) is made and its fingerprint (SHA-256 hash) is shown. Change the seed and the hash no longer matches.')}</li>
          <li>{L('Tu pasirenki kliento sėklą. Kiekvienas raundas gauna eilės numerį.', 'You choose the client seed. Every round gets a sequence number, the nonce.')}</li>
          <li>{L('Raundo skaičiai – HMAC-SHA256(serverio sėkla, „kliento sėkla:numeris:blokas“). Kiekvieni 8 baitai duoda skaičių nuo 0 iki 1 (53 bitai).', 'The round’s numbers are HMAC-SHA256(server seed, “client seed:nonce:block”). Every 8 bytes give a number from 0 to 1 (53 bits).')}</li>
          <li>{L('Pakeitus sėklą senoji atskleidžiama, ir gali atkurti visus jos raundus – čia arba savo programa.', 'When you change seeds, the old one is revealed and you can rebuild all its rounds, here or with your own program.')}</li>
        </ol>
        <p><b>{L('Ko tai neįrodo.', 'What this does not prove.')}</b> {L('Žaidimas veikia vien tavo naršyklėje, todėl „serverio“ sėklą sukuria ir saugo tavo paties įrenginys. Maišų grandinė parodo, kad programa rezultato nepakeitė po statymo, bet tai nėra trečiosios šalies garantija.', 'The game runs only in your browser, so the “server” seed is made and kept by your own device. The hash chain shows that the program did not change a result after the bet, but it is not a guarantee from a third party.')}</p>
      </section>
    </div>
  );
}

/** Paskutiniai raundai: jei sėkla dar slapta, vienu paspaudimu atskleidžiama ir iškart tikrinama. */
function Latest() {
  const list = history.value.filter((r) => r.seed).slice(0, 10), open = (hash: string) => !seeds.value.revealed.some((r) => r.hash === hash) && !leagueSeed(hash) && !duelSeed(hash);
  return <section class="panel stack"><h2>{L('Paskutiniai raundai', 'Latest rounds')}</h2>
    {!list.length ? <p class="soft">{L('Sužaisk bent vieną raundą, ir galėsi jį čia patikrinti.', 'Play a round and you can verify it here.')}</p> : <ul class="latest">{list.map((r) => <li key={r.id}><span><b>{T(NAMES[r.game])}</b> <span class="soft">{T(r.text)}</span></span><button class="btn slim" onClick={() => { if (open(r.seed!.hash) && r.seed!.hash === seeds.value.hash && !rotate()) return; location.hash = '#/tikrinti/' + r.id; }}>{open(r.seed!.hash) ? L('Atskleisti ir tikrinti', 'Reveal and verify') : L('Tikrinti', 'Verify')}</button></li>)}</ul>}
  </section>;
}
const rotate = (client?: string) => { const ok = rotateSeeds(client); if (ok) toast(L('Senoji sėkla atskleista. Naujas skaičiavimas nuo 0.', 'Old seed revealed. Counting restarts at 0.')); else toast(L('Pirma pabaik pradėtą raundą: ', 'Finish the open round first: ') + Object.keys(active.value).map((g) => (NAMES[g] ? T(NAMES[g]) : g)).join(', '), 'warn'); return ok; };

function Seeds() {
  const s = seeds.value, [client, setClient] = useState(s.client);
  return (
    <section class="panel stack">
      <h2>{L('Tavo sėklos', 'Your seeds')}</h2>
      <div class="field"><span class="lab">{L('Dabartinės serverio sėklos maiša', 'Current server seed hash')}</span><span class="mono">{s.hash}</span></div>
      <div class="field"><span class="lab">{L('Kitos serverio sėklos maiša', 'Next server seed hash')}</span><span class="mono">{s.nextHash}</span></div>
      <label class="field"><span>{L('Kliento sėkla', 'Client seed')} <em>{L(`sužaista raundų: ${s.nonce}`, `rounds played: ${s.nonce}`)}</em></span><div class="inp"><input value={client} maxLength={64} onInput={(e) => setClient(e.currentTarget.value)} /></div></label>
      <button class="btn dark" onClick={() => rotate(client.trim() || undefined) && setClient(seeds.value.client)}>{L('Atskleisti serverio sėklą ir pradėti naują', 'Reveal server seed and start a new one')}</button>
      {s.revealed.length > 0 && <details><summary style="font-weight:600;cursor:pointer;min-height:32px">{L(`Atskleistos sėklos (${s.revealed.length})`, `Revealed seeds (${s.revealed.length})`)}</summary>
        <div class="stack" style="margin-top:8px">{s.revealed.slice(0, 10).map((r) => <span class="mono" key={r.hash}>{r.server}<br /><span class="soft">{L('numeriai', 'nonces')} {r.from}–{r.to}, {L('klientas', 'client')} {r.client}</span></span>)}</div></details>}
    </section>
  );
}

/** Įrašas savarankiškam tikrintojui (tikrintojas.html). */
function copyRecord(r: (typeof history.value)[number], serverSeed: string, secrets?: string[]) {
  const text = JSON.stringify({ game: r.game, params: r.p, serverSeed, hash: r.seed!.hash, clientSeed: r.seed!.client, nonce: r.seed!.nonce, bet: r.bet, payout: r.payout, ...(secrets ? { secrets } : {}) }, null, 1), done = () => toast(L('Įrašas nukopijuotas. Įklijuok jį tikrintojuje.', 'Record copied. Paste it into the verifier.'));
  const old = () => { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); if (ok) done(); else toast(L('Naršyklė neleido kopijuoti.', 'The browser did not allow copying.'), 'warn'); };
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, old); else old(); // atidarius iš disko lieka senasis būdas
}

function Verify({ rec }: { rec?: (typeof history.value)[number] }) {
  const s = seeds.value;
  const known = rec?.seed && (s.revealed.find((r) => r.hash === rec.seed!.hash)?.server ?? leagueSeed(rec.seed.hash) ?? duelSeed(rec.seed.hash) ?? '');
  const [server, setServer] = useState(known || s.revealed[0]?.server || '');
  const [client, setClient] = useState(rec?.seed?.client ?? s.revealed[0]?.client ?? s.client);
  const [nonce, setNonce] = useState('' + (rec?.seed?.nonce ?? 0));
  const [game, setGame] = useState(rec && gameById(rec.game) ? rec.game : 'crash');
  const def = gameById(game) ?? GAMES[0];
  const [cfg, setCfg] = useState(0);
  const p = rec && rec.game === game && rec.p ? rec.p : def.configs[Math.min(cfg, def.configs.length - 1)].p;
  let out: string | null = null;
  if (server) { try { out = T(def.show(p, def.play(new FairStream(server, client, +nonce || 0), p))); } catch { out = null; } }
  const pending = rec?.seed && !known, sec = rec?.seed && secretsOf(rec.seed.hash);
  return (
    <section class="panel stack">
      <h2>{L('Atkurti raundą', 'Rebuild a round')}</h2>
      {rec && <p>{L('Pasirinktas raundas:', 'Selected round:')} <b>{T(def.name)}</b>, {T(rec.text)}</p>}
      {pending && <p class="soft">{rec!.game === 'rungtynes' ? L('Rungtynės dar nebaigtos. Jų sėkla atskleidžiama iškart po pabaigos.', 'The match is still on. Its seed is revealed right after the end.') : L('Šio raundo serverio sėkla dar slapta. Paspausk „Atskleisti serverio sėklą“, tada grįžk prie raundo.', 'This round’s server seed is still secret. Press “Reveal server seed”, then come back to the round.')}</p>}
      <label class="field"><span>{L('Serverio sėkla', 'Server seed')}</span><div class="inp"><input value={server} onInput={(e) => setServer(e.currentTarget.value.trim())} placeholder={L('atskleista sėkla', 'revealed seed')} /></div></label>
      <div class="two">
        <label class="field"><span>{L('Kliento sėkla', 'Client seed')}</span><div class="inp"><input value={client} onInput={(e) => setClient(e.currentTarget.value)} /></div></label>
        <label class="field"><span>{L('Numeris', 'Nonce')}</span><div class="inp"><input inputMode="numeric" value={nonce} onInput={(e) => setNonce(e.currentTarget.value.replace(/\D/g, ''))} /></div></label>
      </div>
      <div class="two">
        <label class="field"><span>{L('Žaidimas', 'Game')}</span><select value={game} onChange={(e) => { setGame(e.currentTarget.value); setCfg(0); }}>{GAMES.map((g) => <option value={g.id}>{T(g.name)}</option>)}</select></label>
        {!(rec && rec.game === game) && <label class="field"><span>{L('Nustatymas', 'Setting')}</span><select value={cfg} onChange={(e) => setCfg(+e.currentTarget.value)}>{def.configs.map((c, i) => <option value={i}>{T(c.label)}</option>)}</select></label>}
      </div>
      {rec?.seed && known && <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn dark" onClick={() => copyRecord(rec, known, sec || undefined)}>{L('Kopijuoti įrašą', 'Copy record')}</button><a class="btn" href="tikrintojas.html" target="_blank" rel="noopener">{L('Atverti atskirą tikrintoją', 'Open the separate verifier')}</a></div>}
      {server ? <>
        <div class="field"><span class="lab">SHA-256({L('serverio sėkla', 'server seed')})</span><span class="mono">{commit(server)}</span></div>
        <div class="field"><span class="lab">{L('Pirmas HMAC blokas', 'First HMAC block')}</span><span class="mono">{new Hmac(server).hex(`${client}:${+nonce || 0}:0`)}</span></div>
        <p>{L('Baigtis:', 'Outcome:')} <b>{out ?? '–'}</b></p>
        {sec && <div class="field"><span class="lab">{L('Slapti dalyvių skaičiai (jų maišos parodytos prieš raundą)', 'Players’ secret numbers (their hashes were shown before the round)')}</span>{sec.map((x, i) => <span key={i} class="mono">{i + 1}. {x}<br />SHA-256: {commit(x)}</span>)}<span class="small soft">{L('Serverio sėkla = SHA-256 iš visų skaičių, surašytų per „|“.', 'Server seed = SHA-256 of all numbers joined with “|”.')}</span></div>}
        {rec?.seed && known && !sec && <p class={commit(server) === rec.seed.hash ? 'good' : 'bad'}><b>{commit(server) === rec.seed.hash ? L('Sutampa. Sėklos maiša yra ta pati, kuri buvo parodyta prieš tavo statymą, ir iš jos gaunamas tas pats rezultatas.', 'It matches. The seed’s hash is the one shown before your bet, and it gives the same result.') : L('Nesutampa: ši sėkla ne ta, kuri buvo pažadėta prieš statymą.', 'It does not match: this is not the seed promised before the bet.')}</b></p>}
      </> : <p class="soft">{L('Įvesk atskleistą serverio sėklą, ir raundas bus perskaičiuotas čia pat.', 'Enter a revealed server seed and the round is recalculated right here.')}</p>}
    </section>
  );
}

interface Pt { n: number; mean: number; se: number; hit: number; ms: number; done: boolean }
function Simulate({ id }: { id?: string }) {
  const [game, setGame] = useState(id && RTP_GAMES.some((g) => g.id === id) ? id : 'crash');
  const def = gameById(game)!;
  const [cfg, setCfg] = useState(0);
  const [rounds, setRounds] = useState(1_000_000);
  const [pts, setPts] = useState<Pt[]>([]);
  const w = useRef<Worker | null>(null);
  const box = useRef<HTMLElement>(null);
  useEffect(() => { if (id) box.current?.scrollIntoView({ block: 'start' }); return () => { turn.current = -1; w.current?.terminate(); }; }, []);
  const c = def.configs[Math.min(cfg, def.configs.length - 1)], theory = def.rtp(c.p), last = pts[pts.length - 1], busy = !!w.current && !!pts.length && !last?.done;
  const turn = useRef(0);
  const run = async () => {
    w.current?.terminate(); setPts([]); const me = ++turn.current;
    let k: Worker; try { k = await simWorker(); } catch { toast(L('Simuliacijos įkelti nepavyko. Patikrink ryšį ir pabandyk dar kartą.', 'The simulation could not be loaded. Check your connection and try again.'), 'warn'); return; }
    if (me !== turn.current) return k.terminate(); w.current = k;
    let acc: Pt[] = [];
    k.onmessage = (e: MessageEvent<Pt>) => { acc = [...acc, e.data]; setPts(acc); if (e.data.done) { k.terminate(); } };
    k.postMessage({ game, config: c.key, rounds });
  };
  const draw = ({ c, w, h }: Frame) => {
    const css = getComputedStyle(document.documentElement), ink = css.getPropertyValue('--ink'), soft = css.getPropertyValue('--soft'), line = css.getPropertyValue('--line');
    const span = Math.max(0.002, ...pts.slice(3).map((p) => Math.abs(p.mean - theory) + 2 * p.se)), Y = (v: number) => h / 2 - ((v - theory) / span) * (h / 2 - 16), X = (n: number) => 4 + ((w - 72) * n) / rounds;
    c.fillStyle = line; c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(X(p.n), Y(theory + 1.96 * p.se)) : c.moveTo(X(p.n), Y(theory + 1.96 * p.se)))); [...pts].reverse().forEach((p) => c.lineTo(X(p.n), Y(theory - 1.96 * p.se))); c.fill();
    c.strokeStyle = soft; c.lineWidth = 1; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(4, h / 2); c.lineTo(w - 66, h / 2); c.stroke(); c.setLineDash([]);
    c.fillStyle = ink; c.font = '600 14px "Hanken Grotesk Variable"'; c.textBaseline = 'middle'; c.fillText(num(theory * 100, 2) + ' %', w - 62, h / 2);
    c.strokeStyle = '#cf3c20'; c.lineWidth = 2.5; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(X(p.n), Y(p.mean)) : c.moveTo(X(p.n), Y(p.mean)))); c.stroke();
  };
  return (
    <section class="panel stack" ref={box as never}>
      <h2>{L('Simuliacija tavo naršyklėje', 'Simulation in your browser')}</h2>
      <div class="cards" style="gap:12px;align-items:end">
        <label class="field"><span>{L('Žaidimas', 'Game')}</span><select value={game} onChange={(e) => { setGame(e.currentTarget.value); setCfg(0); setPts([]); }}>{RTP_GAMES.map((g) => <option value={g.id}>{T(g.name)}</option>)}</select></label>
        <label class="field"><span>{L('Nustatymas', 'Setting')}</span><select value={cfg} onChange={(e) => { setCfg(+e.currentTarget.value); setPts([]); }}>{def.configs.map((c, i) => <option value={i}>{T(c.label)}</option>)}</select></label>
        <div class="field"><span class="lab">{L('Raundų', 'Rounds')}</span><Seg value={rounds} onChange={(v) => { setRounds(v); setPts([]); w.current?.terminate(); }} options={[[100_000, L('100 tūkst.', '100k')], [1_000_000, L('1 mln.', '1M')], [10_000_000, L('10 mln.', '10M')]]} /></div>
        <button class="btn dark" disabled={busy} onClick={run}>{busy ? L('Skaičiuojama', 'Running') : L('Simuliuoti', 'Simulate')}</button>
      </div>
      {last && <>
        <div style="height:200px"><Canvas draw={draw} label={L('Vidutinės grąžos kitimas ir 95 % ribos', 'Average return so far with 95% bounds')} /></div>
        <p>{L('Gauta', 'Result')} <b>{pct(last.mean, 3)}</b> ±{num(last.se * 196, 3)}, {L('teorija', 'theory')} <b>{pct(theory, 3)}</b>. {num(last.n)} {L('raundų per', 'rounds in')} {num(last.ms / 1000, 1)} s. {L('Pilka juosta – kiek rezultatas gali svyruoti vien dėl atsitiktinumo.', 'The grey band shows how far chance alone can move the result.')}</p>
      </>}
    </section>
  );
}

function RtpAll() {
  return (
    <section class="panel stack">
      <h2>{L('Visų žaidimų RTP', 'RTP of every game')}</h2>
      <div class="scroll"><table>
        <thead><tr><th>{L('Žaidimas', 'Game')}</th><th class="r">{L('Teorinis', 'Theoretical')}</th><th class="r">{L('Simuliuotas', 'Simulated')}</th><th class="r">{L('Nustatymų', 'Settings')}</th><th class="r">{L('Raundų', 'Rounds')}</th></tr></thead>
        <tbody>{RTP_GAMES.map((g) => {
          const rows = Object.values(SIM[g.id] ?? {}), th = g.configs.map((c) => g.rtp(c.p)), rng = (a: number[]) => { const x = pct(Math.min(...a)), y = pct(Math.max(...a)); return x === y ? x : `${x.replace(' %', '')}–${y}`; };
          return <tr key={g.id}><td><a href={`#/tikrinti/sim/${g.id}`}>{T(g.name)}</a></td><td class="r">{rng(th)}</td><td class="r">{rows.length ? rng(rows.map((r) => r.sim)) : '–'}</td><td class="r">{g.configs.length}</td><td class="r">{num(rows.reduce((s, r) => s + r.rounds, 0) / 1e6)} {L('mln.', 'M')}</td></tr>;
        })}</tbody>
      </table></div>
    </section>
  );
}
