import { useMemo } from 'preact/hooks';
import { L, num, pct } from '../app/i18n';
import { Court } from '../core/games/sportas';
import { curve, formOf, info, isOver, meets, past, standings, type Match } from './state';
import { inkOn, TEAMS } from './teams';

/** Rungtynių pasakojimas ir statistika – tik iš jau parodytų žingsnių, todėl būsimos eigos neišduoda. */
interface Moment { when: string; text: string; score: string; side?: number; /** Šios pusės laimėjimo tikimybė prieš ir po. */ from?: number; to?: number }
const points = (n: number) => L(`${n} ${n % 10 === 0 || (n % 100 > 10 && n % 100 < 20) ? 'taškų' : n % 10 === 1 ? 'taškas' : 'taškai'} iš eilės`, `${n} points in a row`);
/** Naujausi viršuje. */
function moments(m: Match, st: number): Moment[] {
  const { c } = info(m), v = st < 0 ? [] : curve(m, st), n = [TEAMS[m.s][m.h].name, TEAMS[m.s][m.a].name], out: Moment[] = [], q = [0, 0];
  if (m.s === 'f') {
    const g = Array.from({ length: c.seq.length / 2 }, (_, i) => [c.seq[i * 2], c.seq[i * 2 + 1]]).filter((x) => x[0] <= st).sort((x, y) => x[0] - y[0]); let rest = st >= 45;
    const half = () => { rest = false; out.push({ when: '45′', text: L('Pertrauka', 'Half-time'), score: q.join(':') }); };
    g.forEach(([min, s], i) => {
      if (min > 45 && rest) half(); const d = q[s] - q[1 - s]; q[s]++; const alone = g[i - 1]?.[0] !== min && g[i + 1]?.[0] !== min;
      out.push({ when: min + '′', text: n[s] + ' ' + (d === 0 ? L('išsiveržia į priekį', 'take the lead') : d === -1 ? L('išlygina', 'equalise') : d > 0 ? L('didina persvarą', 'extend the lead') : L('mažina skirtumą', 'pull one back')), score: q.join(':'), side: s, ...(alone && { from: v[min - 1][s], to: v[min][s] }) });
    }); if (rest) half();
  } else if (m.s === 'k') {
    let side = 0, run = 0, start = 0, last = 0, at = ''; const quarter = (i: number) => (i >= 152 ? L('pratęsimas', 'overtime') : L(`${Math.floor(i / 38) + 1} kėl.`, `Q${Math.floor(i / 38) + 1}`));
    const flush = () => { if (run >= 8) out.push({ when: quarter(last), text: `${n[side]}: ${points(run)}`, score: at, side, from: v[start][side], to: v[last + 1][side] }); run = 0; };
    for (let i = 0; i < Math.min(st, c.steps); i++) { const s = i % 2, k = c.seq[i]; if (k) { if (s !== side || !run) { flush(); side = s; start = i; } run += k; last = i; q[s] += k; at = q.join(':'); } if (i < 152 && i % 38 === 37) { const w = q[0] < q[1] ? 1 : 0; out.push({ when: quarter(i), text: L('Kėlinio pabaiga', 'End of quarter'), score: q.join(':'), ...(q[0] !== q[1] && { side: w, to: v[i + 1][w] }) }); } }
    flush();
  } else {
    const t = new Court(); let g0 = 0; for (let i = 0; i < st; i++) {
      const w = c.seq[i], srv = t.serving, tb = t.tb, games = t.games[0] + t.games[1], sets = t.done.length, when = L(`${sets + 1} setas`, `Set ${sets + 1}`); t.point(w); const x = { when, side: w, from: v[g0][w], to: v[i + 1][w] };
      if (t.done.length > sets) out.push({ ...x, text: L(`Setą laimi ${n[w]}`, `${n[w]} wins the set`), score: t.done[sets].join(':') }); else if (t.games[0] + t.games[1] === games) continue; else if (!tb && srv !== w) out.push({ ...x, text: L(`${n[w]} laimi varžovo padavimą`, `${n[w]} breaks serve`), score: t.games.join(':') }); g0 = i + 1;
    }
  }
  return out.reverse();
}
const Line = ({ m, x }: { m: Match; x: Moment }) => { const col = x.side === undefined ? '' : TEAMS[m.s][x.side ? m.a : m.h].col; return <li><b style={col ? `background:${col};color:${inkOn(col)}` : ''}>{x.when}</b><span>{x.text}</span><strong>{x.score}</strong>{x.to !== undefined && <small>{TEAMS[m.s][x.side ? m.a : m.h].name} {L('laimi', 'to win')}: {x.from !== undefined && pct(x.from, 0) + ' → '}{pct(x.to, 0)}</small>}</li>; };
export function Last({ m, st }: { m: Match; st: number }) { const x = moments(m, st)[0]; return x ? <ul class="events">{<Line m={m} x={x} />}</ul> : null; }
export function Story({ m, st }: { m: Match; st: number }) {
  const all = moments(m, st); return all.length ? <ul class="events story">{all.map((x, i) => <Line key={all.length - i} m={m} x={x} />)}</ul> : <p class="events soft">{st < 0 ? L('Eiga atsiras rungtynėms prasidėjus.', 'The story starts with the match.') : L('Svarbių įvykių dar nebuvo.', 'Nothing important has happened yet.')}</p>;
}

type Stat = [name: string, a: number, b: number, show?: (v: number) => string];
function tally(m: Match, st: number): Stat[] {
  const { c, p } = info(m), end = Math.min(st, c.steps), run = [0, 0], best = [0, 0], streak = (s: number, k: number) => { run[1 - s] = 0; best[s] = Math.max(best[s], (run[s] += k)); }, inRow = L('Daugiausia taškų iš eilės', 'Most points in a row');
  if (p.s === 'f') { const q = [0, 0], led = [0, 0]; for (let t = 0; t <= end; t++) { if (t && q[0] !== q[1]) led[q[0] > q[1] ? 0 : 1]++; for (let i = 0; i < c.seq.length; i += 2) if (c.seq[i] === t) q[c.seq[i + 1]]++; } const left = 1 - end / 90, two = (v: number) => num(v, 2, 2); return [[L('Įvarčiai', 'Goals'), q[0], q[1]], [L('Minutės pirmaujant', 'Minutes in the lead'), led[0], led[1]], [L('Dar tikėtina įvarčių', 'Goals still expected'), p.h * left, p.a * left, two]]; }
  if (p.s === 'k') {
    const n = [[0, 0, 0, 0], [0, 0, 0, 0]], q = [0, 0], lead = [0, 0]; for (let i = 0; i < end; i++) { const s = i % 2, k = c.seq[i]; n[s][k]++; if (!k) continue; q[s] += k; lead[s] = Math.max(lead[s], q[s] - q[1 - s]); streak(s, k); }
    const row = (name: string, k: number): Stat => [name, n[0][k], n[1][k]], per = (s: number) => q[s] / Math.max(1, s ? Math.floor(end / 2) : Math.ceil(end / 2));
    return [row(L('Dvitaškiai', 'Two-pointers'), 2), row(L('Tritaškiai', 'Three-pointers'), 3), row(L('Baudų taškai', 'Free-throw points'), 1), [L('Taškai per ataką', 'Points per possession'), per(0), per(1), (v) => num(v, 2, 2)], [L('Didžiausia persvara', 'Biggest lead'), lead[0], lead[1]], [inRow, best[0], best[1]]];
  }
  const t = new Court(), won = [0, 0], own = [0, 0], srvd = [0, 0], brk = [0, 0]; for (let i = 0; i < end; i++) { const w = c.seq[i], s = t.serving, tb = t.tb, g = t.games[0] + t.games[1]; won[w]++; srvd[s]++; if (s === w) own[w]++; streak(w, 1); t.point(w); if (!tb && s !== w && t.games[0] + t.games[1] !== g) brk[w]++; }
  return [[L('Laimėti taškai', 'Points won'), won[0], won[1]], [L('Taškai savo padavimu', 'Points won on own serve'), own[0] / (srvd[0] || 1), own[1] / (srvd[1] || 1), (v) => pct(v, 0)], [L('Laimėti varžovo padavimai', 'Breaks of serve'), brk[0], brk[1]], [inRow, best[0], best[1]]];
}
const SIGN: Record<string, string> = { w: '+', x: '=', l: '−' };
const Form = ({ f }: { f: string }) => <span class="form" role="img" aria-label={[...f].map((k) => (k === 'w' ? L('pergalė', 'win') : k === 'x' ? L('lygiosios', 'draw') : L('pralaimėjimas', 'loss'))).join(', ')}>{[...f].map((k, j) => <i key={j} class={k}>{SIGN[k]}</i>)}</span>;
export function Stats({ m, st }: { m: Match; st: number }) {
  const A = TEAMS[m.s][m.h], B = TEAMS[m.s][m.a], rows = standings(m.s), at = (i: number) => rows.findIndex((r) => r.i === i), a = rows[at(m.h)], b = rows[at(m.a)], [fa, fb, met] = useMemo(() => [formOf(m.s, m.h), formOf(m.s, m.a), meets(m.s, m.h, m.a)] as const, [m.hash, past.value]), avg = (r: typeof a, k: number) => num(r.r[k] / r.n, 1, 1);
  return <div class="tally" style={`--a:${A.col};--b:${B.col}`}>
    {st > 0 && <><h3>{isOver(m, st) ? L('Rungtynių suvestinė', 'Match summary') : L('Rungtynės iki šiol', 'The match so far')}</h3><dl>{tally(m, st).map(([name, x, y, show = String]) => <div key={name}><dd>{show(x)}</dd><dt>{name}</dt><dd>{show(y)}</dd><i style={`--x:${x + y ? ((x / (x + y)) * 100).toFixed(1) : 50}%`} class={x + y ? '' : 'none'} /></div>)}</dl></>}
    <h3>{L('Šis sezonas', 'This season')}</h3><dl>
      <div><dd>{at(m.h) + 1}</dd><dt>{L('Vieta lentelėje', 'Table position')}</dt><dd>{at(m.a) + 1}</dd></div>
      <div><dd><Form f={fa} /></dd><dt>{L('Paskutinės 5', 'Last 5')}</dt><dd><Form f={fb} /></dd></div>
      {m.s !== 't' && [L('Vidutiniškai pelno', 'Scored per match'), L('Vidutiniškai praleidžia', 'Conceded per match')].map((name, k) => <div key={name}><dd>{avg(a, 3 + k)}</dd><dt>{name}</dt><dd>{avg(b, 3 + k)}</dd></div>)}</dl>
    <h3>{L('Tarpusavio rungtynės', 'Head to head')}</h3><ul>{met.map(([h, g, r], i) => <li key={i}><span>{TEAMS[m.s][h].name}</span><b>{r}</b><span>{TEAMS[m.s][g].name}</span></li>)}</ul>
    <p class="soft small">{L('Koeficientai skaičiuojami iš pastovaus stiprumo ir rezultato. Forma ir serijos jų nekeičia.', 'Odds come from fixed strength and the score. Form and streaks do not change them.')}</p></div>;
}
