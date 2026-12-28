import { First } from '../ui/first';
import { useRef, useState } from 'preact/hooks';
import { L, T, cr, num, pct, signed } from '../app/i18n';
import { stats, toast } from '../app/bank';
import { BetInput, Dialog, GameInfo, MainBtn, Seg, bet } from '../ui/bits';
import { Court, MARGIN, distAt, markets, oddsOf, prob, rungtynes, run, type Dist, type Sport } from '../core/games/sportas';
import { FairStream, commit } from '../core/sg1';
import { K } from './kalibravimas';
import { Crest } from './Crest';
import { Field } from './Field';
import { LEAGUE, SPORT, TEAMS } from './teams';
import { Last, Stats, Story } from './Story';
import { bets, cart, cashOf, cashOut, chance, curve, dist, info, isOver, known, label, league, list, openFor, past, place, quick, seconds, standings, stepOf, title, toggle, type Bet, type Match } from './state';

const odd = (v: number) => num(v, v >= 100 ? 0 : 2, v >= 100 ? 0 : 2);
/** Rezultatas ir laikas pagal parodytą žingsnį. */
function score(m: Match, st: number) {
  const { c } = info(m); let a = 0, b = 0, sub = '', when = '';
  if (st < 0) { const s = Math.max(0, Math.ceil((m.at - Date.now()) / 1000)); void seconds.value; return { a: '', b: '', sub: '', when: L(`po ${s} s`, `in ${s} s`), live: false, over: false }; }
  const over = isOver(m, st);
  if (m.s === 'f') { for (let i = 0; i < c.seq.length; i += 2) if (c.seq[i] <= st) c.seq[i + 1] ? b++ : a++; when = st + '′'; }
  else if (m.s === 'k') { for (let i = 0; i < st; i++) i % 2 ? (b += c.seq[i]) : (a += c.seq[i]); when = st >= 152 && !over ? L('pratęsimas', 'overtime') : L(`${Math.min(4, Math.floor(st / 38) + 1)} kėlinys`, `Quarter ${Math.min(4, Math.floor(st / 38) + 1)}`); }
  else { const t = new Court(); for (let i = 0; i < st; i++) t.point(c.seq[i]); [a, b] = t.sets; const p = ['0', '15', '30', '40'], [x, y] = t.pts, z = t.tb ? `${x}:${y}` : x >= 3 && y >= 3 ? (x === y ? '40:40' : x > y ? L('pranašumas:40', 'adv:40') : L('40:pranašumas', '40:adv')) : `${p[x]}:${p[y]}`; sub = [...t.done.map((q) => q.join(':')), ...(over ? [] : [`${t.games.join(':')} (${z})`])].join('  '); when = L(`${Math.min(3, t.done.length + 1)} setas`, `Set ${Math.min(3, t.done.length + 1)}`); }
  return { a: '' + a, b: '' + b, sub, when: over ? L('baigta', 'ended') : when, live: !over, over };
}

function Ticker({ sel, pick }: { sel: number; pick: (no: number) => void }) {
  const all = [...list.value].sort((x, y) => Number(isOver(x, stepOf(x))) - Number(isOver(y, stepOf(y))) || x.at - y.at);
  return <nav class="ticker" aria-label={L('Rungtynės', 'Matches')}>{all.map((m) => { const st = stepOf(m), s = score(m, st), A = TEAMS[m.s][m.h], B = TEAMS[m.s][m.a]; return (
    <button type="button" key={m.no} aria-pressed={m.no === sel} class={s.live ? 'live' : s.over ? 'over' : ''} onClick={() => pick(m.no)}>
      <span class="wh">{T(SPORT[m.s])}<b>{s.when}</b></span>
      <span class="tm"><Crest t={A} />{A.name}<b>{s.a}</b></span><span class="tm"><Crest t={B} />{B.name}<b>{s.b}</b></span>
    </button>); })}</nav>;
}

const Odds = ({ m, id, text, group, q }: { m: Match; id: string; text: string; group: string[]; q: number }) => { const k = openFor(m) ? oddsOf(q) : null, on = cart.value.some((l) => l.no === m.no && l.pick === id), st = stepOf(m), r = useRef({ k, d: 0, st: -9 }).current;
  // Rodyklė tik po šuolio (bent 4 %), trims žingsniams; tolygus kitimas su laiku jos nerodo
  if (k !== r.k) { if (k && r.k && Math.abs(k / r.k - 1) >= 0.04) { r.d = k - r.k; r.st = st; } r.k = k; } return (
  <button type="button" class="odd" aria-pressed={on} disabled={k === null && !on} onClick={() => toggle(m.no, id, group)} style={`--p:${(q * 100).toFixed(1)}%`}>
    <span>{text}</span><b>{k === null ? '–' : odd(k)}</b><small>{pct(q, 1)}{k !== null && st - r.st < 3 && <i class="mv" aria-hidden="true">{r.d > 0 ? '▲' : '▼'}</i>}</small>
  </button>); };

/** Tikslaus rezultato tikimybių žemėlapis: kuo tamsesnis langelis, tuo labiau tikėtina. */
function ScoreMap({ m, d }: { m: Match; d: Dist }) {
  const N = 5, st = stepOf(m), sc = score(m, st), h0 = Number(sc.a), a0 = Number(sc.b); const q = (x: number, y: number) => { let v = 0; d.p.forEach((p, i) => { if (d.x[i] === x && d.y[i] === y) v += p; }); return v; };
  const cells = Array.from({ length: N * N }, (_, i) => [h0 + Math.floor(i / N), a0 + (i % N)] as const).map(([x, y]) => ({ x, y, v: q(x, y) })), top = Math.max(...cells.map((c) => c.v)), rest = 1 - cells.reduce((s, c) => s + c.v, 0), group = cart.value.filter((l) => l.no === m.no && l.pick[0] === 'c').map((l) => l.pick);
  return <section class="smap"><h3>{L('Tikslus rezultatas', 'Exact score')}</h3><div class="grid5">{cells.map((c) => { const k = openFor(m) ? oddsOf(c.v) : null, id = `c${c.x}:${c.y}`, on = cart.value.some((l) => l.no === m.no && l.pick === id); return <button type="button" key={id} disabled={k === null && !on} aria-pressed={on} style={`--h:${((c.v / top) * 45).toFixed(0)}%`} onClick={() => toggle(m.no, id, group)} aria-label={`${c.x}:${c.y} ${k === null ? '–' : odd(k)}${L(', tikimybė ', ', chance ')}${pct(c.v, 1)}`}><b>{c.x}:{c.y}</b>{" "}<small>{k === null ? '–' : odd(k)}</small></button>; })}</div><p class="soft small">{L(`Kiti rezultatai: ${pct(Math.max(0, rest), 1)}`, `Other scores: ${pct(Math.max(0, rest), 1)}`)}</p></section>;
}

/** Laimėjimo tikimybės kreivė nuo pradžios iki dabar. */
function Curve({ m }: { m: Match }) {
  const st = Math.max(0, stepOf(m)), A = TEAMS[m.s][m.h], B = TEAMS[m.s][m.a], cache = curve(m, st);
  const full = m.s === 'f' ? 90 : m.s === 'k' ? Math.max(152, st) : Math.max(140, st), X = (i: number) => (i / full) * 600, up = cache.map(([p], i) => `${X(i).toFixed(1)},${(p * 120).toFixed(1)}`), dn = cache.map(([, p], i) => `${X(i).toFixed(1)},${(120 - p * 120).toFixed(1)}`), [p, q] = cache[st], x = X(st);
  return <figure class="curve"><figcaption><span><i style={`background:${A.col}`} />{A.name} <b>{pct(p, 1)}</b></span>{m.s === 'f' && <span>{L('Lygiosios', 'Draw')} <b>{pct(Math.max(0, 1 - p - q), 1)}</b></span>}<span><i style={`background:${B.col}`} />{B.name} <b>{pct(q, 1)}</b></span></figcaption>
    <svg viewBox="0 0 600 120" preserveAspectRatio="none" role="img" aria-label={L('Laimėjimo tikimybės kitimas', 'Win probability over time')}><rect width="600" height="120" fill="var(--well)" /><rect width={x} height="120" fill="var(--line)" /><polygon points={`0,0 ${up.join(' ')} ${x},0`} fill={A.col} /><polygon points={`0,120 ${dn.join(' ')} ${x},120`} fill={B.col} /><line x1="0" x2="600" y1="60" y2="60" stroke="var(--panel)" stroke-dasharray="3 5" vector-effect="non-scaling-stroke" /></svg></figure>;
}

function Centre({ m }: { m: Match }) {
  const st = stepOf(m), d = dist(m, st), s = score(m, st), A = TEAMS[m.s][m.h], B = TEAMS[m.s][m.a], ms = markets(info(m).p).map((k) => ({ ...k, q: k.picks.map(([id]) => prob(m.s, d, [id])) })), left = ms.filter((k) => k.q.some((v) => v > 0 && v < 1)), settled = ms.length - left.length, on = openFor(m), [tab, setTab] = useState<'o' | 'e' | 's'>('o');
  return <div class="centre">
    <header class="board" style={`--a:${A.col};--b:${B.col}`}><div class="sideA"><Crest t={A} /><h1><small>{m.s === 't' ? '\u00a0' : A.place}</small>{A.name}</h1></div><div class="sc"><strong key={s.a + s.b}>{s.a || '–'}<i>:</i>{s.b || '–'}</strong><span class={s.live ? 'live' : ''}>{s.when}</span></div><div class="sideB"><h1><small>{m.s === 't' ? '\u00a0' : B.place}</small>{B.name}</h1><Crest t={B} /></div>{s.sub && <p>{s.sub}</p>}</header>
    <div class={'pitch ' + m.s}><Field key={m.hash} m={m} /></div>
    <Curve m={m} /><Last m={m} st={st} />
    <Seg value={tab} onChange={setTab} options={[['o', L('Spėjimai', 'Bets')], ['e', L('Eiga', 'Story')], ['s', L('Statistika', 'Stats')]]} label={L('Rungtynių skiltys', 'Match sections')} />
    {tab === 's' ? <Stats m={m} st={st} /> : (tab === 'e' || !on) && <Story m={m} st={st} />}
    {tab === 'o' && <>{on && <First gone={cart.value.length > 0} />}
    <div class="markets">{left.map((k) => { const ids = k.picks.map((x) => x[0]); return <section key={k.id}><h3>{T(k.name)}</h3><div class={'n' + k.picks.length}>{k.picks.map(([id, t], i) => <Odds key={m.no + id} m={m} id={id} group={ids} q={k.q[i]} text={/^(1|w1|s1)$/.test(id) ? A.name : /^(2|w2|s2)$/.test(id) ? B.name : T(t).replace(/^1 /, A.name + ' ').replace(/^2 /, B.name + ' ')} />)}</div></section>; })}{m.s === 'f' && openFor(m) && <ScoreMap m={m} d={d} />}</div>
    {settled > 0 && <p class="soft small">{on ? L(`Jau aiškūs ir paslėpti spėjimai: ${settled}`, `Bets already decided and hidden: ${settled}`) : L('Rungtynės baigtos, spėjimai įskaityti.', 'The match is over and its bets are settled.')}</p>}</>}
    <p class="soft small hashline">{L(`${league(m)}, rungtynės nr. ${m.no}. Eigos atspaudas (maiša), paskelbtas prieš pradžią: `, `${league(m)}, match no. ${m.no}. Match fingerprint (hash), published before the start: `)}<span class="mono">{m.hash}</span></p>
  </div>;
}

function Slip({ go }: { go: (no: number) => void }) {
  const [mode, setMode] = useState<'k' | 'a'>('k'), legs = cart.value, by = [...new Set(legs.map((l) => l.no))], q = chance(legs), k = legs.every((l) => { const m = known(l.no); return m && openFor(m); }) ? oddsOf(q) : null, solo = mode === 'a' && legs.length > 1, clash = legs.length > 1 && q <= 0 && legs.every((l) => chance([l]) > 0);
  // Koeficientas krito prieš pat paspaudimą: pirmas paspaudimas tik parodo naują, antras spėja
  const jump = useRef({ legs, k, from: 0, at: 0 }).current; if (jump.legs !== legs) Object.assign(jump, { legs, k, at: 0 }); else if (k !== jump.k) { if (k && jump.k && k < jump.k * 0.9) { jump.from = jump.k; jump.at = Date.now(); } jump.k = k; }
  const each = legs.map((l) => ({ l, m: known(l.no)!, p: chance([l]) })), odds = each.map((x) => (openFor(x.m) ? oddsOf(x.p) : null)), ok = solo ? odds.every((x) => x !== null) : k !== null;
  return <>
    <ul class="legs">{each.map(({ l, m, p }, i) => <li key={l.no + l.pick}><button type="button" class="x" aria-label={L('Pašalinti', 'Remove')} onClick={() => (cart.value = legs.filter((x) => x !== l))}>×</button><button type="button" class="t" onClick={() => go(l.no)}><b>{T(label(m, l.pick))}</b><small>{title(m)}</small></button><span><b>{odds[i] === null ? '–' : odd(odds[i]!)}</b><small>{l.k && odds[i] && l.k !== odds[i] ? L(`buvo ${odd(l.k)}`, `was ${odd(l.k)}`) : pct(p, 1)}</small></span></li>)}</ul>
    <button type="button" class="link more" onClick={() => (quick.value = true)}>{L('Pridėti iš kitų rungtynių', 'Add from other matches')}</button>
    {legs.length > 1 && <Seg value={mode} onChange={setMode} options={[['k', L('Vienas kuponas', 'One slip')], ['a', L('Atskirai', 'Separately')]]} label={L('Kupono rūšis', 'Slip type')} />}
    {!solo && legs.length > 1 && by.length < legs.length && <p class="soft small">{L('Tų pačių rungtynių spėjimai susiję, todėl skaičiuojama tikimybė, kad pasitvirtins visi kartu, o ne koeficientų sandauga.', 'Picks from the same match are linked, so the odds use the chance of all of them coming true together, not the odds multiplied.')}</p>}
    {clash && <p class="bad"><b>{L('Šie spėjimai kartu pasitvirtinti negali.', 'These picks cannot all come true.')}</b></p>}
    {!solo && <dl class="price"><div><dt>{L('Koeficientas', 'Odds')}</dt><dd>{k === null ? '–' : odd(k)}</dd></div><div><dt>{L('Tikroji tikimybė', 'True chance')}</dt><dd>{pct(q, q < 0.01 ? 3 : 1)}</dd></div><div><dt>{L('Teisingas koeficientas', 'Fair odds')}</dt><dd>{q > 0 ? odd(1 / q) : '–'}</dd></div><div><dt>{L('Mūsų marža', 'Our margin')}</dt><dd>{k === null ? '–' : pct(1 - k * q, 1)}</dd></div></dl>}
    <BetInput label={solo ? L('Kiekvienam spėjimui', 'Per pick') : undefined} />
    <MainBtn tip={false} disabled={!ok} onClick={() => { if (!solo && k && Date.now() - jump.at < 400) { jump.at = 0; toast(L(`Koeficientas ką tik pasikeitė: ${odd(jump.from)} → ${odd(k)}. Jei tinka, spausk dar kartą.`, `The odds just changed: ${odd(jump.from)} → ${odd(k)}. Press again to accept.`), 'warn'); return; } if (place(solo ? legs.map((l) => [l]) : [legs], bet.value)) cart.value = []; }}>{ok ? solo ? L(`Spėti ${legs.length} kartus`, `Place ${legs.length} bets`) : <>{L('Spėti', 'Bet')} {cr(bet.value)}<em>{L(`galima grąža ${cr(Math.floor(bet.value * k!))}`, `could return ${cr(Math.floor(bet.value * k!))}`)}</em></> : L('Spėti nebegalima', 'Betting closed')}</MainBtn>
  </>;
}
/** Artimiausių rungtynių pagrindinė rinka: spėjimas vienu paspaudimu, neatidarant rungtynių. */
function Quick({ go }: { go: (no: number) => void }) {
  const n = cart.value.length, k = oddsOf(chance(cart.value));
  return <section class="quick"><h3>{L('Gyvos ir artimiausios', 'Live and next')}</h3><ul>{list.value.filter(openFor).slice(0, 7).map((m) => { const st = stepOf(m), s = score(m, st), d = dist(m, st), picks = markets(info(m).p)[0].picks, ids = picks.map((x) => x[0]); return <li key={m.no}>
    <button type="button" class="t" onClick={() => go(m.no)} title={title(m)}><span class={s.live ? 'live' : ''}>{T(SPORT[m.s])}, {s.when}</span><b>{s.a && `${s.a}:${s.b}`}<i aria-hidden="true"> ›</i></b></button>
    <div role="group" aria-label={title(m)}>{ids.map((id) => { const o = oddsOf(prob(m.s, d, [id])), on = cart.value.some((l) => l.no === m.no && l.pick === id), name = id === 'X' ? L('Lygiosios', 'Draw') : TEAMS[m.s][id.endsWith('1') ? m.h : m.a].name; return <button type="button" key={id} aria-pressed={on} disabled={!o && !on} onClick={() => toggle(m.no, id, ids, true)}><span>{name}</span> <b>{o ? odd(o) : '–'}</b></button>; })}</div></li>; })}</ul>
    {n > 0 && <button type="button" class="btn dark wide toslip" onClick={(e) => { const a = e.currentTarget.closest<HTMLElement>('.slip')!; quick.value = false; a.scrollTop = 0; a.focus({ preventScroll: true }); }}>{L('Į kuponą', 'Go to slip')}: {n}, {k ? '×' + odd(k) : '–'}</button>}</section>;
}
const status = (b: Bet) => (b.end!.how === 'won' ? L('Laimėta', 'Won') : b.end!.how === 'cash' ? L('Atsiimta', 'Cashed out') : L('Pralaimėta', 'Lost'));
function BetCard({ b, go }: { b: Bet; go: (no: number) => void }) {
  const p = b.end ? 0 : chance(b.legs), v = b.end ? b.end.payout : cashOf(b), k = num(b.odds, 2, 2);
  return <li class={'betcard ' + (b.end?.how ?? '')}><ul>{b.legs.map((l) => { const m = b.m.find((x) => x.no === l.no)!, st = stepOf(m), s = score(m, st), z = prob(m.s, dist(m, st), [l.pick]); return <li key={l.no + l.pick}><button type="button" class="t" onClick={() => go(l.no)}><b>{T(label(m, l.pick))}</b><small>{title(m)} {s.a !== '' ? `${s.a}:${s.b}, ` : ''}{s.when}</small></button><span class={z >= 1 ? 'good' : z <= 0 ? 'soft' : ''}>{z >= 1 ? L('taip', 'yes') : z <= 0 ? L('ne', 'no') : pct(z, 0)}</span></li>; })}</ul>
    <p>{cr(b.stake)} × {k}{!b.end && <> = <b>{cr(Math.floor(b.stake * b.odds + 1e-6))}</b></>}</p>
    {b.end ? <p class={b.end.payout > b.stake ? 'good' : ''}><b>{status(b)}</b> {signed(b.end.payout - b.stake)}</p> : <><div class="pbar" style={`--p:${(p * 100).toFixed(1)}%;--was:${(b.p * 100).toFixed(1)}%`}><span>{L('Tikimybė', 'Chance')} {pct(p, 1)}<small>{L('spėjant', 'when placed')} {pct(b.p, 1)}</small></span></div><button class="btn dark wide" disabled={!v} onClick={() => cashOut(b)}>{L('Atsiimti', 'Cash out')} {cr(v)}<em>{signed(v - b.stake)}</em></button></>}
  </li>;
}

function Table({ s0 }: { s0: Sport }) {
  const [s, set] = useState<Sport>(s0), rows = standings(s);
  return <div class="stack"><Seg value={s} onChange={set} options={(['f', 'k', 't'] as Sport[]).map((x) => [x, T(SPORT[x])] as const)} label={L('Sportas', 'Sport')} /><h3>{T(LEAGUE[s])}</h3><div class="scroll"><table class="stand"><thead><tr><th /><th>{s === 't' ? L('Žaidėjas', 'Player') : L('Komanda', 'Team')}</th><th class="r">{L('Rungt.', 'Pld')}</th><th class="r">{L('Perg.', 'W')}</th>{s === 'f' && <th class="r">{L('Lyg.', 'D')}</th>}<th class="r">{L('Pral.', 'L')}</th><th class="r">{s === 'f' ? L('Įvarčiai', 'Goals') : s === 'k' ? L('Taškų vid.', 'Avg points') : L('Setai', 'Sets')}</th><th class="r">{s === 'f' ? L('Taškai', 'Pts') : L('Perg. dalis', 'Win rate')}</th></tr></thead><tbody>{rows.map((r, i) => <tr key={r.i}><td>{i + 1}</td><td class="nm"><Crest t={r.t} />{s === 't' ? r.t.name : `${r.t.place} ${r.t.name}`}</td><td class="r">{r.n}</td><td class="r">{r.r[0]}</td>{s === 'f' && <td class="r">{r.r[1]}</td>}<td class="r">{r.r[2]}</td><td class="r">{s === 'k' ? `${num(r.r[3] / r.n, 1, 1)}:${num(r.r[4] / r.n, 1, 1)}` : `${r.r[3]}:${r.r[4]}`}</td><td class="r"><b>{s === 'f' ? r.pts : pct(r.pts / r.n, 0)}</b></td></tr>)}</tbody></table></div><p class="soft small prose">{L('Sezono pradžia sužaista iš viešos sėklos „sezonas“, visiems vienoda. Toliau lentelę pildo tavo matytos rungtynės. Komandos, vietovės ir žaidėjai išgalvoti.', 'The start of the season was played from the public seed “sezonas” and is the same for everyone. After that, the matches you watch fill the table. Teams, places and players are invented.')}</p></div>;
}
function Results({ open }: { open: (m: Match) => void }) {
  return past.value.length ? <div class="scroll"><table><thead><tr><th>{L('Rungtynės', 'Match')}</th><th class="r">{L('Rezultatas', 'Result')}</th><th class="r">{L('Patikra', 'Check')}</th></tr></thead><tbody>{past.value.map((m) => { const e = info(m).c.end; return <tr key={m.hash}><td>{title(m)} <span class="soft small">{T(SPORT[m.s])}, {L('nr.', 'no.')} {m.no}</span></td><td class="r"><b>{e[0]}:{e[1]}</b></td><td class="r"><button type="button" class="link" onClick={() => open(m)}>{L('Tikrinti', 'Verify')}</button></td></tr>; })}</tbody></table></div> : <p class="soft">{L('Pirmos rungtynės dar nesibaigė.', 'No match has finished yet.')}</p>;
}
function Check({ m, close }: { m: Match; close: () => void }) {
  const p = info(m).p, again = run(new FairStream(m.server, m.client, m.no), p), same = commit(m.server) === m.hash && again.end.join() === info(m).c.end.join(), F: [string, string][] = [[L('Maiša, paskelbta prieš pradžią', 'Hash, published before the start'), m.hash], [L('Atskleista rungtynių sėkla', 'Revealed match seed'), m.server], [L('Tavo kliento sėkla', 'Your client seed'), m.client], [L('Rungtynių numeris', 'Match number'), String(m.no)], [L('Modelio parametrai', 'Model parameters'), JSON.stringify(p)]];
  return <Dialog title={title(m)} close={close} big><div class="stack"><p class={same ? 'good' : 'bad'}><b>{same ? L(`Sutampa: iš sėklos vėl gaunama ${again.end[0]}:${again.end[1]}, o sėklos SHA-256 yra ta pati maiša.`, `It matches: the seed gives ${again.end[0]}:${again.end[1]} again, and its SHA-256 is the same hash.`) : L('Nesutampa.', 'It does not match.')}</b></p>{F.map(([a, b]) => <div class="field" key={a}><span class="lab">{a}</span><span class="mono">{b}</span></div>)}<button class="btn dark" onClick={close}>{L('Uždaryti', 'Close')}</button></div></Dialog>;
}
function Calibration() {
  const D = K, col = { f: '#0f7a3e', k: '#d06a10', t: '#2f61a8' };
  return <div class="stack"><p class="prose">{L(`Ar parodyta tikimybė tikra? Sužaista po ${num(D.f.n)} kiekvienos šakos rungtynių ir palyginta, kaip dažnai spėjimai pasitvirtino. Jei modelis teisingas, taškai guli ant įstrižainės.`, `Are the chances we show real? ${num(D.f.n)} matches of each sport were played and we counted how often picks came true. If the model is right, the dots lie on the diagonal.`)}</p>
    <div class="cal"><svg viewBox="-34 -8 348 330" role="img" aria-label={L('Kalibravimo grafikas', 'Calibration chart')}>{[0, 25, 50, 75, 100].map((v) => <g key={v}><line x1="0" x2="300" y1={300 - v * 3} y2={300 - v * 3} stroke="var(--line)" /><text x="-6" y={304 - v * 3} text-anchor="end">{v}</text><text x={v * 3} y="318" text-anchor="middle">{v}</text></g>)}<line x1="0" y1="300" x2="300" y2="0" stroke="var(--ink)" stroke-width="1.5" />{(['f', 'k', 't'] as Sport[]).flatMap((s) => D[s].pre.map(([p, hit], i) => <circle key={s + i} cx={p * 0.003} cy={300 - hit * 0.003} r="4.5" fill={col[s]} stroke="var(--panel)" stroke-width="1.5" />))}</svg>
    <div class="scroll"><table><thead><tr><th>{L('Sportas', 'Sport')}</th><th class="r">{L('Didžiausias skirtumas prieš rungtynes', 'Largest gap before the match')}</th><th class="r">{L('Gyvai patikrinta kainų', 'Live prices checked')}</th></tr></thead><tbody>{(['f', 'k', 't'] as Sport[]).map((s) => <tr key={s}><td><i class="dot" style={`background:${col[s]}`} />{T(SPORT[s])}</td><td class="r">{num(Math.max(...D[s].pre.map(([p, hit]) => Math.abs(hit - p))) / 1000, 2, 2)} {L('proc. p.', 'pp')}</td><td class="r">{num(D[s].live)}</td></tr>)}</tbody></table><p class="soft small">{L('X ašis – parodyta tikimybė, %, Y ašis – kaip dažnai įvyko, %. Pakartoti gali pats: node tools/lyga.mjs', 'X axis: shown probability, %. Y axis: how often it happened, %. Repeat it yourself: node tools/lyga.mjs')}</p></div></div></div>;
}
function Model({ m }: { m: Match }) {
  const p = info(m).p, A = TEAMS[m.s][m.h].name, B = TEAMS[m.s][m.a].name, d = distAt(p, null, 0); let x = 0, y = 0; d.p.forEach((q, i) => { x += q * d.x[i]; y += q * d.y[i]; });
  return <div class="prose"><p><b>{A} – {B}.</b> {p.s === 'f' ? L(`Tikėtini įvarčiai ${num(p.h, 2)} ir ${num(p.a, 2)}. Įvarčiai krinta atsitiktiniu metu (Puasono srautas), likusi tikimybė mažėja tolygiai su laiku.`, `Expected goals ${num(p.h, 2)} and ${num(p.a, 2)}. Goals come at random times (a Poisson process) and the remaining chance shrinks evenly with time.`) : p.s === 'k' ? L(`Po ${p.n} atakas, tikėtina ${num(x, 1)}:${num(y, 1)}. Ataka baigiasi 0, 1, 2 arba 3 taškais; ${A}: ${p.h.map((v) => pct(v, 1)).join(', ')}; ${B}: ${p.a.map((v) => pct(v, 1)).join(', ')}. Po lygiųjų – pratęsimai po ${9} atakas.`, `${p.n} possessions each, expected ${num(x, 1)}:${num(y, 1)}. A possession ends with 0, 1, 2 or 3 points; ${A}: ${p.h.map((v) => pct(v, 1)).join(', ')}; ${B}: ${p.a.map((v) => pct(v, 1)).join(', ')}. A tie goes to overtime periods of ${9} possessions each.`) : L(`Tikimybė laimėti tašką savo padavimu: ${A} ${pct(p.h, 1)}, ${B} ${pct(p.a, 1)}. Viskas kita – geimai, setai, mačas – apskaičiuojama tiksliai pagal teniso taisykles.`, `Chance to win a point on own serve: ${A} ${pct(p.h, 1)}, ${B} ${pct(p.a, 1)}. Everything else, games, sets and the match, follows exactly from the rules of tennis.`)}</p>
    <p>{L(`Koeficientas = ${num(MARGIN, 2)} ÷ tikimybė, apvalinama žemyn iki šimtųjų. Jei išeitų mažiau nei 1,01 arba daugiau nei 1 000, spėti neleidžiama.`, `Odds = ${num(MARGIN, 2)} ÷ probability, rounded down to hundredths. If that is below 1.01 or above 1,000, the bet is not offered.`)}</p></div>;
}

export function LygaView({ sub }: { sub: string[] }) {
  const all = list.value, liveFirst = all.find((m) => openFor(m) && stepOf(m) >= 0) ?? all.find(openFor) ?? all[0], [no, setNo] = useState(Number(sub[0]) || liveFirst?.no), [verify, setVerify] = useState<Match | null>(null), [sheet, setSheet] = useState(false);
  const chosen = all.find((m) => m.no === no) ?? known(no) ?? liveFirst, m = chosen!, open = bets.value.filter((b) => !b.end), done = bets.value.filter((b) => b.end).slice(0, 5), st = stats.value.rungtynes; const go = (n: number) => { setNo(n); setSheet(false); };
  const n = cart.value.length, q = chance(cart.value), k = oddsOf(q), fresh = done.find((b) => b.end!.how !== 'cash' && b.end!.at > (seconds.value - 8) * 1000), wide = sheet || matchMedia('(min-width: 861px)').matches, picking = !n || quick.value;
  return <>
    <Ticker sel={m.no} pick={go} />
    <div class="league">
      <Centre m={m} />
      <aside tabIndex={-1} aria-label={L('Kuponas', 'Slip')} class={'panel slip' + (sheet ? ' up' : '')}>
        <button type="button" class="grab only-m" aria-expanded={sheet} onClick={() => setSheet(!sheet)}><b>{L('Kuponas', 'Slip')}</b><span>{n ? `${n}, ${k ? '×' + odd(k) : '–'}` : fresh ? `${status(fresh)} ${signed(fresh.end!.payout - fresh.stake)}` : open.length ? L(`laukia: ${open.length}`, `open: ${open.length}`) + (open.length === 1 ? ' · ' + pct(chance(open[0].legs), 0) : '') : L('tuščias', 'empty')}</span></button>
        <div class="slip-in"><h2>{L('Kuponas', 'Slip')}</h2>{picking ? <p class="soft">{L('Paspausk koeficientą, ir spėjimas atsiras čia. Juostelė mygtuke rodo tikrąją tikimybę.', 'Tap any odds to add a bet here. The bar in each button shows the true chance.')}</p> : <Slip go={go} />}
          {open.length > 0 && <><h2>{L('Laukia', 'Open')} <small>{open.length}</small></h2><ul class="cards">{open.map((b) => <BetCard key={b.id} b={b} go={go} />)}</ul><p class="soft small">{L('Atsiimti gali nelaukęs pabaigos: gausi statymas × koeficientas × dabartinė tikimybė. Papildomos maržos nėra.', 'You can cash out before the end and get stake × odds × current chance. No extra margin.')}</p></>}
          {picking && wide && <Quick go={go} />}
          {done.length > 0 && <><h2>{L('Baigti', 'Settled')}</h2><ul class="cards">{done.map((b) => <BetCard key={b.id} b={b} go={go} />)}</ul></>}</div>
      </aside>
    </div>
    <div class="rtp"><span>RTP<b>{L('iki', 'up to')} {pct(MARGIN)}</b> <em class="soft">{L('visiems spėjimams ir kuponams, vidutiniškai prarandi 5 iš 100', 'for every bet and slip; on average you lose 5 of every 100')}</em></span><span>{L('Tavo faktinis', 'Your actual')}<b>{st?.wagered ? pct(st.returned / st.wagered, 1) : '–'}</b>{st && <em class="soft"> {num(st.n)} {L('spėj.', 'bets')}</em>}</span></div>
    <GameInfo def={rungtynes} how={<><ul><li>{L('Koeficientas – iš kiek padauginamas statymas atspėjus. 1 – pirma komanda, 2 – antra.', 'Odds are what your bet is multiplied by if you are right. 1 is the first team, 2 the second.')}</li><li>{L('„Daugiau 2,5“ – iš viso bent 3 įvarčiai, „mažiau 2,5“ – daugiausia 2.', '“Over 2.5” means at least 3 goals in total, “under 2.5” at most 2.')}</li><li>{L('Handikapas −1,5 – komandai atimama 1,5, todėl ji turi laimėti bent 2 skirtumu; +1,5 – pridedama. Krepšinyje taškai ir handikapas skaičiuojami be pratęsimo.', 'Handicap −1.5 takes 1.5 off a team’s score, so it must win by at least 2; +1.5 adds it. In basketball, points and handicaps do not count overtime.')}</li><li>{L('Rungtynės vyksta pačios, kas 22 sekundes prasideda naujos. Trunka nuo vienos iki dviejų su puse minutės.', 'Matches run on their own and a new one starts every 22 seconds. Each lasts between one and two and a half minutes.')}</li><li>{L('Spėti gali prieš pradžią ir gyvai. Koeficientai pasikeičia tuo pačiu metu kaip rezultatas.', 'You can bet before the start and live. Odds change at the same moment as the score.')}</li><li>{L('Spėjimas įskaitomas, kai tik baigtis aiški, net jei rungtynės dar vyksta.', 'A bet is settled as soon as its outcome is certain, even if the match is still on.')}</li><li>{L('Kelis spėjimus gali sudėti į vieną kuponą: laimi tik visiems pasitvirtinus. Marža – 5 %, kuriais koeficientas mažesnis už teisingą, – imama vieną kartą, ne už kiekvieną spėjimą.', 'You can combine picks in one slip; it wins only if all of them come true. The margin, the 5% by which our odds fall short of fair odds, is taken once, not for every pick.')}</li><li>{L('Uždarius puslapį rungtynės tęsiasi, o spėjimai bus įskaityti grįžus.', 'If you close the page, the matches go on and your bets are settled when you come back.')}</li></ul><p>{L('Visa eiga nuspręsta prieš pradžią slaptu skaičiumi (sėkla) ir nuo tavo spėjimų nepriklauso. Sėklos atspaudas (maiša) rodomas po spėjimais, o pasibaigus atskleidžiama ir pati sėkla.', 'The whole match is decided before the start by a secret number (the seed) and does not depend on your bets. The seed’s fingerprint (hash) is shown below the bets, and the seed itself is revealed after the match.')}</p></>} extra={[{ label: L('Lentelės', 'Tables'), body: () => <Table s0={m.s} /> }, { label: L('Rezultatai ir patikra', 'Results and checks'), body: () => <Results open={setVerify} /> }, { label: L('Ar tikimybės tikros?', 'Are the chances real?'), body: () => <Calibration /> }, { label: L('Modelis', 'Model'), body: () => <Model m={m} /> }]} />
    {verify && <Check m={verify} close={() => setVerify(null)} />}
  </>;
}
