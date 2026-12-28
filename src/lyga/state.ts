import { computed, signal } from '@preact/signals';
import { L, cr, T, num } from '../app/i18n';
import { each, persisted, syncAll } from '../app/store';
import { begin, seeds, settle, toast } from '../app/bank';
import { sfx } from '../app/audio';
import { FairStream, commit, randomHex } from '../core/sg1';
import { Court, distAt, markets, oddsOf, prob, run, type Course, type Dist, type Params, type Sport } from '../core/games/sportas';
import { payout } from '../core/units';
import { LEAGUE, TEAMS, paramsOf } from './teams';

export interface Match { no: number; s: Sport; h: number; a: number; at: number; server: string; hash: string; client: string }
export interface Leg { no: number; pick: string; /** Koeficientas dedant į kuponą: vėliau matyti, kiek pasikeitė. */ k?: number | null }
export interface Bet { id: number; at: number; stake: number; odds: number; p: number; legs: Leg[]; /** Rungtynių aprašai, kad kuponas liktų ir joms pasibaigus. */ m: Match[]; end?: { how: 'won' | 'lost' | 'cash'; payout: number; at: number } }
type Row = [w: number, d: number, l: number, f: number, a: number];
interface Store { no: number; list: Match[]; past: Match[]; table: Record<Sport, Record<number, Row>> }
const store = persisted<Store>('lyga', { no: 0, list: [], past: [], table: { f: {}, k: {}, t: {} } }, (s) => each((m) => m.hash && m.s)([...s.list, ...s.past]));
export const bets = persisted<Bet[]>('lygos-spejimai', [], each((b) => b.id && b.legs && b.m));
export const GAP = 22_000;
const ORDER: Sport[] = ['f', 'k', 'f', 't'], STEP: Record<Sport, number> = { f: 1000, k: 560, t: 640 };

/* ---------- Eiga ir laikas ---------- */
export interface Info { m: Match; p: Params; c: Course; times: number[]; dists: (Dist | undefined)[]; /** Namų ir svečių laimėjimo tikimybė po kiekvieno žingsnio. */ curve: [number, number][] }
const infos = new Map<string, Info>();
export function info(m: Match): Info {
  let x = infos.get(m.hash); if (x) return x; const p = paramsOf(m.s, m.h, m.a), c = run(new FairStream(m.server, m.client, m.no), p), stop: Record<number, number> = {};
  if (m.s === 'f') stop[45] = 4000; if (m.s === 'k') { [38, 76, 114, 152].forEach((k) => (stop[k] = k === 76 ? 4000 : 2500)); for (let k = 170; k < c.steps; k += 18) stop[k] = 2500; }
  if (m.s === 't') { const t = new Court(); let sets = 0; c.seq.forEach((w, i) => { t.point(w); if (t.done.length > sets) { sets = t.done.length; stop[i + 1] = 2500; } }); }
  const times = [0]; for (let k = 1, t = 0; k <= c.steps; k++) { t += STEP[m.s] + (stop[k - 1] ?? 0); times.push(t); }
  x = { m, p, c, times, dists: [], curve: [] }; infos.set(m.hash, x); if (infos.size > 30) infos.delete(infos.keys().next().value!); return x;
}
/** Kiek žingsnių jau parodyta: −1 – dar neprasidėjo. */
export function stepAt(m: Match, t = Date.now()): number { const { times } = info(m), e = t - m.at; if (e < 0) return -1; let a = 0, b = times.length - 1; while (a < b) { const k = (a + b + 1) >> 1; if (times[k] <= e) a = k; else b = k - 1; } return a; }
export const isOver = (m: Match, st: number) => st >= info(m).c.steps;
export function dist(m: Match, st: number): Dist { const x = info(m), k = Math.max(0, st); if (!x.dists[k]) x.dists.forEach((_, i) => { if (i < k - 3) delete x.dists[i]; }); return (x.dists[k] ??= distAt(x.p, x.c, k)); }
export function curve(m: Match, st: number) { const x = info(m), w = m.s === 'f' ? '' : 'w'; for (let i = x.curve.length; i <= st; i++) { const d = dist(m, i); x.curve.push([prob(m.s, d, [w + 1]), prob(m.s, d, [w + 2])]); if (i < st) x.dists[i] = undefined; } return x.curve; }

/* ---------- Bendras laikrodis: rezultatas, koeficientai ir atsiėmimas keičiasi tuo pačiu žingsniu ---------- */
export const steps = signal<Record<number, number>>({});
export const seconds = signal(Math.floor(Date.now() / 1000));
export const list = computed(() => store.value.list);
export const past = computed(() => store.value.past);
export const stepOf = (m: Match) => steps.value[m.no] ?? stepAt(m);
export const known = (no: number): Match | undefined => store.value.list.find((m) => m.no === no) ?? store.value.past.find((m) => m.no === no) ?? bets.value.flatMap((b) => b.m).find((m) => m.no === no);

function schedule(t: number) {
  const s = store.value; let { no } = s, last = s.list.length ? s.list[s.list.length - 1].at : 0; if (last > t + 5 * GAP) return; syncAll(); if (store.value !== s) return schedule(t);
  const add: Match[] = []; if (last < t - 60_000) last = t - 3.4 * GAP;
  while (last <= t + 5 * GAP) {
    last += GAP; const k = ORDER[no % 4], n = TEAMS[k].length, busy = new Set([...s.list, ...add].filter((m) => m.s === k && m.at > last - 150_000).flatMap((m) => [m.h, m.a])), free = TEAMS[k].map((_, i) => i).filter((i) => !busy.has(i)), u = crypto.getRandomValues(new Uint32Array(2));
    const pool = free.length > 1 ? free : Array.from({ length: n }, (_, i) => i), h = pool.splice(u[0] % pool.length, 1)[0], a = pool[u[1] % pool.length], server = randomHex(32); add.push({ no: no++, s: k, h, a, at: Math.round(last), server, hash: commit(server), client: seeds.value.client });
  }
  store.value = { ...s, no, list: [...s.list, ...add] };
}
function archive(t: number) {
  const s = store.value, out = s.list.filter((m) => m.at + info(m).times[info(m).c.steps] + 14_000 < t); if (!out.length) return; syncAll(); if (store.value !== s) return; const table = structuredClone(s.table);
  for (const m of out) { const [x, y, w] = info(m).c.end, d = m.s === 'f' && x === y, one = m.s === 'k' ? w === 0 : x > y; const put = (i: number, win: boolean, f: number, a: number) => { const r = (table[m.s][i] ??= [0, 0, 0, 0, 0]); r[d ? 1 : win ? 0 : 2]++; r[3] += f; r[4] += a; }; put(m.h, one, x, y); put(m.a, !one, y, x); }
  store.value = { ...s, table, list: s.list.filter((m) => !out.includes(m)), past: [...out.sort((a, b) => b.at - a.at), ...s.past].slice(0, 40) };
}
/** Sezono pradžia: visi žaidė su visais. Rezultatai iš viešos sėklos „sezonas“, todėl visiems vienodi. */
const early = (() => { const o = {} as Record<Sport, { rows: Row[]; form: string[] }>; for (const s of ['f', 'k', 't'] as Sport[]) { const n = TEAMS[s].length, rows: Row[] = TEAMS[s].map(() => [0, 0, 0, 0, 0]), form = TEAMS[s].map(() => ''); let i = 0; for (let h = 0; h < n; h++) for (let k = 1; k < n; k++) { const a = (h + k) % n, [x, y, w] = run(new FairStream('sezonas', s, i++), paramsOf(s, h, a)).end, d = s === 'f' && x === y, one = s === 'k' ? w === 0 : x > y; const put = (q: number, win: boolean, f: number, g: number) => { rows[q][d ? 1 : win ? 0 : 2]++; rows[q][3] += f; rows[q][4] += g; form[q] += d ? 'x' : win ? 'w' : 'l'; }; put(h, one, x, y); put(a, !one, y, x); } o[s] = { rows, form }; } return o; })();
export function standings(s: Sport) { const live = store.value.table[s]; return TEAMS[s].map((t, i) => { const r = early[s].rows[i].map((v, k) => v + (live[i]?.[k] ?? 0)) as Row; return { i, t, r, n: r[0] + r[1] + r[2], pts: s === 'f' ? r[0] * 3 + r[1] : r[0] }; }).sort((a, b) => (s === 'f' ? b.pts - a.pts : b.pts / b.n - a.pts / a.n) || b.r[3] - b.r[4] - a.r[3] + a.r[4]); }
/** Baigtų rungtynių rezultatas: pro bendrą atmintinę neina, kad neišstumtų gyvų rungtynių. */
const endOf = (m: Match) => run(new FairStream(m.server, m.client, m.no), paramsOf(m.s, m.h, m.a)).end;
/** Paskutinės penkios baigtys: w, x, l. Koeficientams įtakos neturi. */
export const formOf = (s: Sport, i: number) => (early[s].form[i] + past.value.filter((m) => m.s === s && (m.h === i || m.a === i)).reverse().map((m) => { const [x, y, w] = endOf(m); return s === 'f' && x === y ? 'x' : (s === 'k' ? w === 0 : x > y) === (m.h === i) ? 'w' : 'l'; }).join('')).slice(-5);
/** Šio sezono tarpusavio rungtynės: [namai, svečiai, rezultatas]. */
export const meets = (s: Sport, a: number, b: number): [number, number, string][] => { const n = TEAMS[s].length; return [...[[a, b], [b, a]].map(([h, g]): [number, number, string] => [h, g, run(new FairStream('sezonas', s, h * (n - 1) + ((g - h + n) % n) - 1), paramsOf(s, h, g)).end.slice(0, 2).join(':')]), ...past.value.filter((m) => m.s === s && [m.h, m.a].includes(a) && [m.h, m.a].includes(b)).reverse().map((m): [number, number, string] => [m.h, m.a, endOf(m).slice(0, 2).join(':')])].slice(-3); };

/* ---------- Kaina ---------- */
export const cart = signal<Leg[]>([]);
/** Spėjimai renkami iš artimiausių rungtynių sąrašo: jis lieka vietoje, kad antras paspaudimas nepataikytų kitur. */
export const quick = signal(false);
/** Tikimybė dabar: tos pačios rungtynės – bendra, skirtingos – sandauga. */
export function chance(legs: Leg[], at: (m: Match) => number = stepOf): number { let q = 1; for (const no of new Set(legs.map((l) => l.no))) { const m = known(no); if (!m) return 0; q *= prob(m.s, dist(m, at(m)), legs.filter((l) => l.no === no).map((l) => l.pick)); } return q; }
export const openFor = (m: Match) => !isOver(m, stepOf(m));
export function toggle(no: number, pick: string, group: string[], fromList = false) { sfx.tap(); quick.value = fromList; const has = cart.value.some((l) => l.no === no && l.pick === pick), rest = cart.value.filter((l) => !(l.no === no && group.includes(l.pick))); if (has) cart.value = rest; else if (rest.length >= 8) toast(L('Kupone telpa 8 spėjimai.', 'A slip holds 8 picks.'), 'warn'); else cart.value = [...rest, { no, pick, k: oddsOf(chance([{ no, pick }])) }]; }
export function place(groups: Leg[][], stake: number): boolean {
  tick(); const all = groups.map((legs) => ({ legs, p: chance(legs), m: [...new Set(legs.map((l) => l.no))].map(known) })), ok = all.map((x) => ({ ...x, odds: x.m.every((m) => m && openFor(m)) ? oddsOf(x.p) : null }));
  if (!ok.length || ok.some((x) => x.odds === null)) { toast(L('Bent vienas spėjimas nebepriimamas. Pašalink jį iš kupono.', 'At least one pick is no longer available. Remove it from the slip.'), 'warn'); return false; }
  if (!begin(stake * ok.length, 1000)) return false; let id = (bets.value[0]?.id ?? 0) + 1;
  bets.value = [...ok.map((x) => ({ id: id++, at: Date.now(), stake, odds: x.odds!, p: x.p, legs: x.legs.map(({ no, pick }) => ({ no, pick })), m: x.m as Match[] })).reverse(), ...bets.value].slice(0, 80); sfx.bet(); return true;
}
export const cashOf = (b: Bet) => Math.floor(b.stake * b.odds * chance(b.legs) + 1e-6);
function close(b: Bet, how: 'won' | 'lost' | 'cash', pay: number) {
  syncAll(); const cur = bets.value.find((x) => x.id === b.id && x.at === b.at); if (!cur || cur.end) return false;
  bets.value = bets.value.map((x) => (x === cur ? { ...x, end: { how, payout: pay, at: Date.now() } } : x));
  const one = b.m.length === 1, name = (m: Match) => `${TEAMS[m.s][m.h].name}–${TEAMS[m.s][m.a].name}`, body = (en: boolean) => b.m.map((m) => `${name(m)}: ${b.legs.filter((l) => l.no === m.no).map((l) => label(m, l.pick)[en ? 1 : 0]).join(' + ')}`).join('; ') + `, ×${num(b.odds, 2, 2)}` + (how === 'cash' ? (en ? ', cashed out' : ', atsiimta') : '');
  settle({ game: 'rungtynes', bet: b.stake, payout: pay, text: [body(false), body(true)], ...(one && how !== 'cash' ? { seed: { hash: b.m[0].hash, client: b.m[0].client, nonce: b.m[0].no }, p: { m: info(b.m[0]).p, picks: b.legs.map((l) => l.pick), odds: b.odds } } : {}) });
  if (pay > b.stake) sfx.win(pay / b.stake); return true;
}
export function cashOut(b: Bet) { tick(); const v = cashOf(b); if (chance(b.legs) >= 1) return check(); if (v > 0 && close(b, 'cash', v)) toast(L(`Atsiimta ${cr(v)}`, `Cashed out ${cr(v)}`)); }
function check() { if (document.hidden) return; for (const b of bets.value) if (!b.end) { const p = chance(b.legs, (m) => stepAt(m)); if (p <= 1e-12) close(b, 'lost', 0); else if (p === 1) close(b, 'won', payout(b.stake, b.odds)); } }

/** Trumpas spėjimo pavadinimas kuponui. */
export function label(m: Match, pick: string): readonly [string, string] {
  const A = TEAMS[m.s][m.h].name, B = TEAMS[m.s][m.a].name, k = markets(info(m).p).find((x) => x.picks.some((q) => q[0] === pick)), v = pick.slice(1), lt = v.replace('.', ',').replace('-', '−'), en = v.replace('-', '−');
  switch (pick[0]) { case '1': return [`${A} laimi`, `${A} to win`]; case '2': return [`${B} laimi`, `${B} to win`]; case 'X': return ['Lygiosios', 'Draw']; case 'w': return v === '1' ? [`${A} laimi`, `${A} to win`] : [`${B} laimi`, `${B} to win`]; case 's': return v === '1' ? [`${A} laimi 1 setą`, `${A} win set 1`] : [`${B} laimi 1 setą`, `${B} win set 1`]; case 'c': return [`Tiksliai ${v}`, `Exactly ${v}`]; case 'b': return v === 'y' ? ['Įmuš abi', 'Both to score'] : ['Neįmuš abi', 'Not both to score']; case 'h': return [`${A} (${lt})`, `${A} (${en})`]; case 'a': return [`${B} (${lt})`, `${B} (${en})`]; case 'o': return [`Daugiau ${lt}`, `Over ${en}`]; case 'u': return [`Mažiau ${lt}`, `Under ${en}`]; }
  return k ? k.name : [pick, pick];
}
export const title = (m: Match) => `${TEAMS[m.s][m.h].name} – ${TEAMS[m.s][m.a].name}`;
export const league = (m: Match) => T(LEAGUE[m.s]);

let awake = false; document.addEventListener('visibilitychange', () => { awake = !document.hidden; }); // kuponus įskaito tik matomas skirtukas: du vienu metu galėtų užrašyti vienas kito statistiką
export function tick() {
  const t = Date.now(); archive(t); schedule(t); const n: Record<number, number> = {}; let diff = false; for (const m of store.value.list) { n[m.no] = stepAt(m, t); if (n[m.no] !== steps.value[m.no]) diff = true; }
  if (diff || awake || Object.keys(n).length !== Object.keys(steps.value).length) { steps.value = n; awake = false; check(); } const s = Math.floor(t / 1000); if (s !== seconds.value) seconds.value = s;
}
tick(); setInterval(tick, 100);
