import { define, type GameDef, type Text } from '../game';
import type { Rng } from '../sg1';
import DATA from '../../data/automatai.json';

/** Automatai. Visos išmokos – sveikieji 1/10 000 viso statymo (10000 = ×1). Langelis: stulpelis · eilės + eilė (iš viršaus). */
export const ONE = 10_000;
export interface Win { sym: number; n: number; cells: number[]; pay: number; line?: number; ways?: number }
export interface Step {
  kind: 'spin' | 'respin' | 'fall' | 'free' | 'hold';
  grid: number[]; wins: Win[]; mult: number; gain: number;
  /** Laikomi stulpeliai (gintaras) arba langeliai (koriai). */
  held?: number[]; values?: number[]; left?: number; add?: number; grown?: number[];
}
export interface SlotO { steps: Step[]; total: number; capped: boolean; star?: number }
/** Premija – būdingiausias automato įvykis. `p` – jo dažnis: tikslus arba iš didžiosios simuliacijos (src/data/automatai.json); jį rodo ir ekranas, ir matematika.json. */
export interface Bonus { name: Text; p: number; exact: boolean; is(o: SlotO): boolean }
export interface Slot {
  id: string; name: Text; mech: Text; vol: Text; cols: number; rows: number; syms: Text[];
  reels: number[][]; pays: Record<number, number[]>; cap: number;
  spin(r: Rng): SlotO; rtp: number; exact: boolean; bonus: Bonus; extra: Record<string, unknown>;
}
export const LINES = [[1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2], [0, 0, 1, 2, 2], [2, 2, 1, 0, 0], [1, 0, 0, 0, 1], [1, 2, 2, 2, 1], [1, 0, 1, 2, 1]];

/** Juosta iš kiekių: simboliai išdėstomi kuo tolygiau, tas pats nepasikartoja per 3 langelius. Visada ta pati. */
export function strip(counts: number[], shift = 0): number[] {
  const L = counts.reduce((a, b) => a + b, 0), left = [...counts], out: number[] = [], last = counts.map(() => -99);
  for (let i = 0; i < L; i++) {
    let best = -1, score = -1e9;
    for (let s = 0; s < counts.length; s++) { if (!left[s] || i - last[s] < 3 || (i + 3 > L && out.slice(0, i + 3 - L).includes(s))) continue; const v = left[s] / counts[s] + left[s] * 0.021 + ((s * 7 + shift * 3) % 5) * 0.013; if (v > score) { score = v; best = s; } }
    if (best < 0) { for (let s = 0; s < counts.length; s++) if (left[s] && (best < 0 || i - last[s] > i - last[best])) best = s; }
    out.push(best); left[best]--; last[best] = i;
  }
  return out;
}
const stop = (r: Rng, reel: number[]) => Math.floor(r.next() * reel.length);
function column(grid: number[], c: number, reel: number[], at: number, rows: number) { for (let k = 0; k < rows; k++) grid[c * rows + k] = reel[(at + k) % reel.length]; }
const share = (reel: number[], s: number) => reel.reduce((n, x) => n + (x === s ? 1 : 0), 0) / reel.length;
/** Kiek kartų simbolis matomas 3 eilių lange: tikimybės 0, 1, 2, 3. */
export function windowCounts(reel: number[], ok: (s: number) => boolean, rows = 3) { const p = Array<number>(rows + 1).fill(0); for (let a = 0; a < reel.length; a++) { let n = 0; for (let k = 0; k < rows; k++) if (ok(reel[(a + k) % reel.length])) n++; p[n] += 1 / reel.length; } return p; }

/** Linijos iš kairės. `wild` keičia bet kurį paprastą simbolį; jei jis moka pats, imama didesnė išmoka. */
export function lineWins(grid: number[], pays: Record<number, number[]>, wild: number, wildCols?: boolean[]): Win[] {
  const out: Win[] = [];
  for (let l = 0; l < LINES.length; l++) {
    const L = LINES[l], at = (c: number) => (wildCols?.[c] ? wild : grid[c * 3 + L[c]]);
    let sym = at(0), n = 1, w = sym === wild ? 1 : 0;
    for (; n < 5; n++) { const x = at(n); if (x === wild) { if (w === n) w++; continue; } if (sym === wild) sym = x; else if (x !== sym) break; }
    // n – kiek stulpelių iš eilės tinka; w – kiek iš eilės laukinių pradžioje
    let pay = pays[sym]?.[n] ?? 0, len = n, who = sym; const own = w ? pays[wild]?.[w] ?? 0 : 0; if (own > pay) { pay = own; len = w; who = wild; }
    if (pay) out.push({ sym: who, n: len, pay, line: l, cells: Array.from({ length: len }, (_, c) => c * 3 + L[c]) });
  }
  return out;
}
const sumPay = (w: Win[]) => { let s = 0; for (const x of w) s += x.pay; return s; };
/** Tikėtina vienos linijos išmoka: kiekviename langelyje simbolių dalys tokios pačios kaip juostoje. */
function lineValue(p: number[][], pays: Record<number, number[]>, wild: number) {
  const S = p[0].length; let e = 0;
  const walk = (c: number, sym: number, w: number, q: number) => { // sym = −1: kol kas vien laukiniai (w iš eilės)
    const own = pays[wild]?.[w] ?? 0;
    if (c === 5) { e += q * Math.max(sym < 0 ? 0 : pays[sym]?.[5] ?? 0, own); return; }
    for (let x = 0; x < S; x++) { const q2 = q * p[c][x]; if (!q2) continue; if (x === wild) walk(c + 1, sym, sym < 0 ? w + 1 : w, q2); else if (sym < 0 || sym === x) walk(c + 1, x, w, q2); else e += q2 * Math.max(pays[sym]?.[c] ?? 0, own); }
  };
  walk(0, -1, 0, 1); return e;
}
const P = (three: number, four: number, five: number, two = 0) => [0, 0, two, three, four, five];
/** Nemokamų sukimų tikėtinas skaičius: po `n`, pakartotinai +n, daugiausia `cap`. */
export function freeCount(n: number, p: number, cap: number) {
  // būsena: liko a, jau skirta t
  const memo = new Map<number, number>(), f = (a: number, t: number): number => { if (!a) return 0; const k = a * 1000 + t; let v = memo.get(k); if (v === undefined) { const add = Math.min(n, cap - t); v = 1 + p * f(a - 1 + add, t + add) + (1 - p) * f(a - 1, t); memo.set(k, v); } return v; };
  return f(n, n);
}
const more = (o: SlotO) => o.steps.length > 1, exactly = (lt: string, en: string, p: number): Bonus => ({ name: [lt, en], p, exact: true, is: more });
function finish(steps: Step[], cap: number, star?: number): SlotO { let t = 0; for (const s of steps) t += s.gain; return { steps, total: Math.min(t, cap), capped: t > cap, ...(star === undefined ? {} : { star }) }; }

/* ============ 1. Pajūrio gintaras ============ */
function gintaras(): Slot {
  // 0 kriauklė 1 žvaigždė 2 žuvis 3 inkaras 4 valtis 5 švyturys 6 gintaras (laukinis)
  const counts = [[7, 7, 6, 5, 4, 3, 0], [7, 6, 6, 5, 4, 3, 1], [6, 7, 6, 5, 4, 3, 1], [7, 6, 5, 6, 4, 3, 1], [6, 7, 6, 5, 4, 4, 0]], reels = counts.map((c, i) => strip(c, i)), WILD = 6, cap = 5000 * ONE;
  const pays: Record<number, number[]> = { 0: P(2500, 6000, 20000), 1: P(2500, 6000, 20000), 2: P(3000, 9000, 25000), 3: P(5000, 12000, 40000), 4: P(6000, 25000, 80000), 5: P(12000, 60000, 300000) };
  const show = (r: Rng, grid: number[], held: boolean[]) => { for (let c = 0; c < 5; c++) if (!held[c]) column(grid, c, reels[c], stop(r, reels[c]), 3); const w = [0, 1, 2, 3, 4].map((c) => held[c] || (c > 0 && c < 4 && [0, 1, 2].some((k) => grid[c * 3 + k] === WILD))); return w; };
  const spin = (r: Rng) => {
    const g = Array<number>(15), w = show(r, g, []), wins = lineWins(g, pays, WILD, w), steps: Step[] = [{ kind: 'spin', grid: [...g], wins, mult: 1, gain: sumPay(wins), grown: w.flatMap((x, c) => (x ? [c] : [])) }];
    if (w.some(Boolean)) { const h = w.flatMap((x, c) => (x ? [c] : [])), w2 = show(r, g, w), v = lineWins(g, pays, WILD, w2); steps.push({ kind: 'respin', grid: g, wins: v, mult: 1, gain: sumPay(v), held: h, grown: w2.flatMap((x, c) => (x ? [c] : [])) }); }
    return finish(steps, cap);
  };
  // Tiksliai: pagal tai, kurie iš 2–4 stulpelių virto laukiniais
  const pw = [0, 1, 2, 3, 4].map((c) => 1 - windowCounts(reels[c], (s) => s === WILD)[0]);
  const base = (W: number[]) => { const p = reels.map((reel, c) => pays && Array.from({ length: 7 }, (_, s) => (W.includes(c) ? (s === WILD ? 1 : 0) : s === WILD ? 0 : pCond(reel, s)))); return 10 * lineValue(p, pays, WILD); };
  /** Simbolio dalis lange, kai laukinio lange nėra. */
  const pCond = (reel: number[], s: number) => { let a = 0, n = 0; for (let i = 0; i < reel.length; i++) { const v = [0, 1, 2].map((k) => reel[(i + k) % reel.length]); if (v.includes(WILD)) continue; n++; a += v.filter((x) => x === s).length / 3; } return a / n; };
  const sets = [[], [1], [2], [3], [1, 2], [1, 3], [2, 3], [1, 2, 3]], val = sets.map((W) => lineByRow(W));
  // Eilių dalys skiriasi tik laukiniam esant lange, todėl skaičiuojama kiekvienai linijai atskirai
  function lineByRow(W: number[]) { let e = 0; for (const L of LINES) { const p = reels.map((reel, c) => { const q = Array<number>(7).fill(0); if (W.includes(c)) { q[WILD] = 1; return q; } let n = 0; for (let i = 0; i < reel.length; i++) { if ([0, 1, 2].some((k) => reel[(i + k) % reel.length] === WILD)) continue; n++; q[reel[(i + L[c]) % reel.length]]++; } return q.map((x) => x / n); }); e += lineValue(p, pays, WILD); } return e; }
  void base; const prob = (W: number[], given: number[]) => [1, 2, 3].reduce((q, c) => (given.includes(c) ? (W.includes(c) ? q : 0) : q * (W.includes(c) ? pw[c] : 1 - pw[c])), 1);
  let e = 0; sets.forEach((W, i) => { let v = val[i]; if (W.length) v += sets.reduce((t, X, k) => t + prob(X, W) * val[k], 0); e += prob(W, []) * v; });
  return { id: 'gintaras', name: ['Pajūrio gintaras', 'Seaside Amber'], mech: ['10 linijų, plintantis gintaras ir pakartotinis sukimas', '10 lines, spreading amber and a respin'], vol: ['mažas', 'low'], bonus: exactly('Gintaras ir pakartotinis sukimas', 'Amber and a respin', 1 - prob([], [])), cols: 5, rows: 3, reels, pays, cap, spin, rtp: e / ONE, exact: true,
    syms: [['Kriauklė', 'Shell'], ['Jūrų žvaigždė', 'Starfish'], ['Žuvis', 'Fish'], ['Inkaras', 'Anchor'], ['Valtis', 'Boat'], ['Švyturys', 'Lighthouse'], ['Gintaras', 'Amber']],
    extra: { linijos: LINES, laukinis: WILD, taisykle: 'Pirmas u – 1 juostos stabdys ir t. t. Jei 2–4 stulpelio lange yra gintaras, jis užpildo visą stulpelį ir keičia bet kurį simbolį. Išmokamos linijos iš kairės (3–5 vienodi). Jei buvo bent vienas gintaro stulpelis, vieną kartą persukami kiti stulpeliai (u po vieną, iš kairės į dešinę); nauji gintarai taip pat užpildo stulpelį. Abi išmokos sudedamos.' } };
}

/* ============ 2. Miško šventė ============ */
export function waysWins(grid: number[], pays: Record<number, number[]>, wild: number, rows: number): Win[] {
  const out: Win[] = [];
  for (const k in pays) {
    const s = +k; let ways = 1, n = 0; const cells: number[] = [];
    for (; n < 5; n++) { let m = 0; for (let i = 0; i < rows; i++) { const x = grid[n * rows + i]; if (x === s || x === wild) { m++; cells.push(n * rows + i); } } if (!m) break; ways *= m; }
    const p = pays[s][n] ?? 0; if (p) out.push({ sym: s, n, ways, pay: p * ways, cells });
  }
  return out;
}
function svente(): Slot {
  // 0 lapas 1 gilė 2 uoga 3 grybas 4 drugys 5 pelėda 6 būgnas (laukinis, 2–4) 7 žvaigždė (skliaida)
  const counts = [[7, 6, 6, 4, 3, 3, 0, 1], [6, 7, 5, 4, 4, 2, 1, 2], [6, 6, 6, 4, 3, 3, 1, 1], [7, 5, 6, 4, 3, 3, 1, 2], [6, 6, 6, 4, 4, 3, 0, 1]], reels = counts.map((c, i) => strip(c, i)), WILD = 6, STAR = 7, cap = 5000 * ONE, MAX = 100;
  const pays: Record<number, number[]> = { 0: P(0, 2000, 8000), 1: P(0, 2000, 8000), 2: P(0, 2500, 10000), 3: P(1000, 5000, 20000), 4: P(3000, 10000, 50000), 5: P(8000, 32000, 200000) }, scat = P(10000, 60000, 500000);
  const one = (r: Rng, mult: number, kind: Step['kind']): Step => {
    const g = Array<number>(15); for (let c = 0; c < 5; c++) column(g, c, reels[c], stop(r, reels[c]), 3);
    const wins = waysWins(g, pays, WILD, 3), st = g.flatMap((x, i) => (x === STAR ? [i] : [])); if (st.length > 2) wins.push({ sym: STAR, n: st.length, cells: st, pay: scat[st.length] });
    return { kind, grid: g, wins, mult, gain: sumPay(wins) * mult, add: st.length > 2 ? 10 : 0 };
  };
  const spin = (r: Rng) => { const s = [one(r, 1, 'spin')]; let left = s[0].add!, given = left; while (left) { const f = one(r, 2, 'free'); f.add = Math.min(f.add!, MAX - given); given += f.add; left += f.add - 1; f.left = left; s.push(f); } return finish(s, cap); };
  const cnt = (s: number) => reels.map((reel) => windowCounts(reel, (x) => x === s || x === WILD)); let e = 0;
  for (const k in pays) { const w = cnt(+k), mean = w.map((p) => p.reduce((a, x, i) => a + x * i, 0)); for (let n = 3; n <= 5; n++) e += pays[k][n] * mean.slice(0, n).reduce((a, b) => a * b, 1) * (n < 5 ? w[n][0] : 1); }
  let d = [1, 0, 0, 0, 0, 0]; for (const reel of reels) { const q = 1 - windowCounts(reel, (x) => x === STAR)[0]; d = d.map((x, i) => x * (1 - q) + (i ? d[i - 1] * q : 0)); }
  e += [3, 4, 5].reduce((a, n) => a + d[n] * scat[n], 0); const trig = d[3] + d[4] + d[5];
  return { id: 'svente', name: ['Miško šventė', 'Forest Feast'], mech: ['243 būdai, nemokami sukimai su dvigubomis išmokomis', '243 ways, free spins with doubled pays'], vol: ['vidutinis', 'medium'], bonus: exactly('Nemokami sukimai', 'Free spins', trig), cols: 5, rows: 3, reels, pays, cap, spin, rtp: (e * (1 + 2 * trig * freeCount(10, trig, MAX))) / ONE, exact: true,
    syms: [['Lapas', 'Leaf'], ['Gilė', 'Acorn'], ['Uoga', 'Berry'], ['Grybas', 'Mushroom'], ['Drugys', 'Moth'], ['Pelėda', 'Owl'], ['Būgnas', 'Drum'], ['Žvaigždė', 'Star']],
    extra: { laukinis: WILD, skliaida: STAR, skliaidosIsmokos: scat, nemokami: 10, pakartotinai: 10, daugiausiaSukimu: MAX, daugiklisNemokamuose: 2, taisykle: '243 būdai: simbolio išmoka × jo (ir būgnų) kiekių gretimuose stulpeliuose nuo pirmojo sandauga. 3+ žvaigždės bet kur moka savo išmoką ir duoda 10 nemokamų sukimų tomis pačiomis juostomis, kuriuose visos išmokos ×2; juose 3+ žvaigždės prideda dar 10 (iš viso iki 100). Kiekvienam sukimui 5 u.' } };
}

/* ============ 3. Požeminė kalvė ============ */
function kalve(): Slot {
  // 0 pasaga 1 žibintas 2 kūjis 3 priekalas 4 anglis… 8 simboliai, visi langeliai iš vienos juostos
  const reel = strip([9, 9, 8, 8, 6, 5, 4, 3]), reels = [reel], cap = 5000 * ONE, T = [6, 8, 10, 12];
  const pays: Record<number, number[]> = { 0: [2500, 8000, 40000, 400000], 1: [2500, 8000, 40000, 400000], 2: [4000, 12000, 60000, 600000], 3: [5000, 15000, 80000, 800000], 4: [10000, 50000, 300000, 2000000], 5: [25000, 120000, 1000000, 5000000], 6: [60000, 500000, 3000000, 20000000], 7: [300000, 2500000, 10000000, 50000000] };
  const eva = (g: number[]) => { const n = Array<number>(8).fill(0); for (const x of g) n[x]++; const w: Win[] = []; for (let s = 0; s < 8; s++) if (n[s] >= T[0]) { let t = 3; while (n[s] < T[t]) t--; w.push({ sym: s, n: n[s], pay: pays[s][t], cells: g.flatMap((x, i) => (x === s ? [i] : [])) }); } return w; };
  return { id: 'kalve', name: ['Požeminė kalvė', 'Underground Forge'], mech: ['krentantys simboliai, daugiklis +1 už kiekvieną griūtį', 'tumbling symbols, +1 multiplier for every collapse'], vol: ['didelis', 'high'], bonus: { name: ['4 ar daugiau griūčių, daugiklis ×4', '4 or more collapses, multiplier ×4'], p: DATA.kalve.prem / DATA.kalve.rounds, exact: false, is: (o) => o.steps.some((x) => x.mult > 3 && x.wins.length > 0) }, cols: 5, rows: 4, reels, pays, cap, spin: (r) => finish(tumble(r, reel, 5, 4, eva, true), cap), rtp: DATA.kalve.rtp, exact: false,
    syms: [['Pasaga', 'Horseshoe'], ['Vinis', 'Nail'], ['Kūjis', 'Hammer'], ['Priekalas', 'Anvil'], ['Skydas', 'Shield'], ['Varpas', 'Bell'], ['Luitas', 'Ingot'], ['Rubinas', 'Ruby']],
    extra: { ribos: T, taisykle: 'Kiekvienas langelis – juosta[floor(u·ilgis)], stulpeliais iš kairės, stulpelyje iš viršaus žemyn. Moka 6 ar daugiau vienodų bet kur (ribos 6, 8, 10, 12). Laimėję dingsta, likę nukrenta, tuščios vietos pildomos stulpeliais iš kairės, stulpelyje iš apačios į viršų, po vieną u. n-tos griūties išmokos dauginamos iš n (pirmas laimėjimas ×1, antras ×2…). Tęsiama, kol yra laimėjimų arba pasiekta riba.' } };
}
/** Krentančių simbolių eiga: laimėję dingsta, likę krenta, viršus pildomas iš apačios į viršų. */
function tumble(r: Rng, reel: number[], cols: number, rows: number, eva: (g: number[]) => Win[], grow: boolean): Step[] {
  const n = cols * rows; let g = Array<number>(n); for (let i = 0; i < n; i++) g[i] = reel[stop(r, reel)];
  const steps: Step[] = []; let k = 1, sum = 0;
  for (;;) {
    const wins = eva(g), m = grow ? k : 1, gain = sumPay(wins) * m; steps.push({ kind: k === 1 ? 'spin' : 'fall', grid: g, wins, mult: m, gain }); sum += gain;
    if (!wins.length || sum >= 5000 * ONE) return steps;
    const gone = new Uint8Array(n); for (const w of wins) for (const c of w.cells) gone[c] = 1;
    const h = Array<number>(n); for (let c = 0; c < cols; c++) { let at = rows - 1; for (let i = rows - 1; i >= 0; i--) if (!gone[c * rows + i]) h[c * rows + at--] = g[c * rows + i]; for (; at >= 0; at--) h[c * rows + at] = reel[stop(r, reel)]; }
    g = h; k++;
  }
}

/* ============ 4. Vaisių turgus ============ */
function turgus(): Slot {
  const reel = strip([9, 9, 8, 8, 7, 6, 5]), reels = [reel], cap = 5000 * ONE, T = [5, 6, 8, 10, 13, 17, 25];
  const pays: Record<number, number[]> = { 0: [8000, 12000, 25000, 60000, 200000, 1000000, 10000000], 1: [8000, 12000, 25000, 60000, 200000, 1000000, 10000000], 2: [10000, 16000, 40000, 100000, 300000, 1500000, 15000000], 3: [10000, 16000, 40000, 100000, 300000, 1500000, 15000000], 4: [20000, 40000, 100000, 300000, 1000000, 5000000, 30000000], 5: [60000, 125000, 300000, 1000000, 4000000, 15000000, 50000000], 6: [200000, 400000, 1200000, 5000000, 15000000, 50000000, 50000000] };
  const NEAR = Array.from({ length: 49 }, (_, i) => { const c = Math.floor(i / 7), k = i % 7, o: number[] = []; if (c) o.push(i - 7); if (c < 6) o.push(i + 7); if (k) o.push(i - 1); if (k < 6) o.push(i + 1); return o; });
  const eva = (g: number[]) => { const seen = new Uint8Array(49), w: Win[] = []; for (let i = 0; i < 49; i++) { if (seen[i]) continue; const s = g[i], q = [i]; seen[i] = 1; for (let h = 0; h < q.length; h++) for (const x of NEAR[q[h]]) if (!seen[x] && g[x] === s) { seen[x] = 1; q.push(x); } if (q.length >= 5) { let t = 6; while (q.length < T[t]) t--; w.push({ sym: s, n: q.length, pay: pays[s][t], cells: q }); } } return w; };
  return { id: 'turgus', name: ['Vaisių turgus', 'Fruit Market'], mech: ['7×7 laukas, moka 5 ir didesnės grupės', '7×7 field, groups of 5 or more pay'], vol: ['vidutinis', 'medium'], bonus: { name: ['10 ar daugiau vaisių grupė', 'A group of 10 or more fruits'], p: DATA.turgus.prem / DATA.turgus.rounds, exact: false, is: (o) => o.steps.some((x) => x.wins.some((w) => w.n > 9)) }, cols: 7, rows: 7, reels, pays, cap, spin: (r) => finish(tumble(r, reel, 7, 7, eva, false), cap), rtp: DATA.turgus.rtp, exact: false,
    syms: [['Slyva', 'Plum'], ['Citrina', 'Lemon'], ['Obuolys', 'Apple'], ['Kriaušė', 'Pear'], ['Vyšnios', 'Cherries'], ['Vynuogės', 'Grapes'], ['Arbūzas', 'Watermelon']],
    extra: { ribos: T, taisykle: 'Kiekvienas langelis – juosta[floor(u·ilgis)], stulpeliais iš kairės, stulpelyje iš viršaus žemyn. Grupė – 5 ar daugiau vienodų, susilietusių kraštinėmis. Grupės dydžio ribos 5, 6, 8, 10, 13, 17, 25. Laimėjusios grupės dingsta, likę nukrenta, tuščios vietos pildomos stulpeliais iš kairės, iš apačios į viršų, po vieną u. Daugiklio nėra. Tęsiama, kol yra grupių arba pasiekta riba.' } };
}

/* ============ 5. Bitininko sandėlis ============ */
function koriai(): Slot {
  // 0 gėlė 1 lapas 2 šaukštas 3 stiklainis 4 dūminė 5 avilys 6 bitė (laukinė 2–4) 7 korys
  const counts = [[7, 7, 6, 5, 4, 3, 0, 5], [7, 6, 6, 5, 4, 3, 1, 5], [6, 7, 6, 5, 4, 3, 1, 5], [7, 6, 5, 6, 4, 3, 1, 5], [6, 7, 6, 5, 4, 4, 0, 5]], WILD = 6, COMB = 7, cap = 5000 * ONE, Q = 0.055, FULL = 1000 * ONE;
  // Koriai juostoje guli po vieną ir po tris
  const reels = counts.map((c, i) => { const base = strip([...c.slice(0, 7), 0], i), a = 4 + i, b = 21 + ((i * 2) % 5); return [...base.slice(0, a), 7, 7, 7, ...base.slice(a, b), 7, ...base.slice(b)]; });
  const pays: Record<number, number[]> = { 0: P(4000, 12000, 50000), 1: P(4000, 12000, 50000), 2: P(5000, 15000, 80000), 3: P(8000, 30000, 100000), 4: P(15000, 60000, 250000), 5: P(30000, 150000, 1000000) };
  const VAL = [10000, 20000, 30000, 50000, 100000, 250000, 1000000], W = [450, 270, 150, 80, 36, 12, 2], cum: number[] = []; W.reduce((a, x, i) => (cum[i] = a + x), 0);
  const worth = (r: Rng) => { const x = Math.floor(r.next() * 1000); let i = 0; while (x >= cum[i]) i++; return VAL[i]; };
  const spin = (r: Rng) => {
    let g = Array<number>(15); for (let c = 0; c < 5; c++) column(g, c, reels[c], stop(r, reels[c]), 3);
    const v = Array<number>(15).fill(0); let n = 0; for (let i = 0; i < 15; i++) if (g[i] === COMB) { v[i] = worth(r); n++; }
    const wins = lineWins(g, pays, WILD), steps: Step[] = [{ kind: 'spin', grid: g, wins, mult: 1, gain: sumPay(wins), values: [...v] }]; if (n < 6) return finish(steps, cap);
    let left = 3;
    while (left && n < 15) { g = [...g]; const fresh: number[] = []; for (let i = 0; i < 15; i++) if (g[i] !== COMB && r.next() < Q) { g[i] = COMB; v[i] = worth(r); n++; fresh.push(i); } left = fresh.length ? 3 : left - 1; steps.push({ kind: 'hold', grid: g, wins: [], mult: 1, gain: 0, values: [...v], left: n === 15 ? 0 : left, grown: fresh }); }
    const all = v.reduce((a, b) => a + b, 0), end = steps[steps.length - 1]; end.gain += all + (n === 15 ? FULL : 0); end.wins = [{ sym: COMB, n, pay: end.gain, cells: g.flatMap((x, i) => (x === COMB ? [i] : [])) }];
    return finish(steps, cap);
  };
  const p = reels.map((reel) => Array.from({ length: 8 }, (_, s) => share(reel, s))), base = 10 * lineValue(p, pays, WILD);
  let d = [1]; for (const reel of reels) { const w = windowCounts(reel, (s) => s === COMB), o = Array<number>(d.length + 3).fill(0); d.forEach((x, i) => w.forEach((y, k) => (o[i + k] += x * y))); d = o; }
  const memo = new Map<number, [number, number]>(), chain = (n: number, left: number): [number, number] => { // [tikėtinas korių skaičius, P(pilna)]
    if (n === 15) return [15, 1]; if (!left) return [n, 0]; const key = n * 4 + left; let v = memo.get(key); if (v) return v; v = [0, 0]; const e = 15 - n; let b = (1 - Q) ** e;
    for (let k = 0; k <= e; k++) { const [a, f] = k ? chain(n + k, 3) : chain(n, left - 1); v[0] += b * a; v[1] += b * f; b *= ((e - k) / (k + 1)) * (Q / (1 - Q)); } memo.set(key, v); return v; };
  const mean = VAL.reduce((a, x, i) => a + (x * W[i]) / 1000, 0); let hold = 0, trig = 0; for (let n = 6; n <= 15; n++) { const [a, f] = chain(n, 3); hold += d[n] * (a * mean + f * FULL); trig += d[n]; }
  return { id: 'koriai', name: ['Bitininko sandėlis', 'Beekeeper’s Shed'], mech: ['laikyk ir suk: 6 koriai pradeda pildyti lentyną', 'hold and spin: 6 combs start filling the shelf'], vol: ['didelis', 'high'], bonus: exactly('Lentynos pildymas', 'Filling the shelf', trig), cols: 5, rows: 3, reels, pays, cap, spin, rtp: (base + hold) / ONE, exact: true,
    syms: [['Gėlė', 'Flower'], ['Dobilas', 'Clover'], ['Medaus šaukštas', 'Honey dipper'], ['Stiklainis', 'Jar'], ['Dūminė', 'Smoker'], ['Avilys', 'Hive'], ['Bitė', 'Bee'], ['Korys', 'Honeycomb']],
    extra: { linijos: LINES, laukinis: WILD, korys: COMB, reikia: 6, kartojimai: 3, naujoKorioTikimybe: Q, vertes: VAL, verciuSvoriai: W, pilnaLentyna: FULL, dalys: { linijos: base / ONE, koriai: hold / ONE, dazni: trig }, taisykle: '5 u – juostų stabdžiai. Tada kiekvienam matomam koriui (stulpeliais iš kairės, iš viršaus žemyn) po vieną u jo vertei: x = floor(u·1000) pagal verciuSvoriai. Linijos mokamos kaip įprasta. Jei korių 6 ar daugiau, jie lieka, o kiekvienam kitam langeliui ta pačia tvarka imamas u: u < naujoKorioTikimybe – atsiranda korys, kitas u – jo vertė. Naujas korys grąžina 3 kartojimus, be naujo lieka vienu mažiau. Pabaigoje mokama visų korių verčių suma, užpildžius visus 15 – dar pilnaLentyna. Jei korių mažiau nei 6, jų vertės nemokamos.' } };
}

/* ============ 6. Observatorija ============ */
function observatorija(): Slot {
  // 0 mėnulis 1 kometa 2 smėlio laikrodis 3 žemėlapis 4 planeta 5 gaublys 6 žvaigždynas 7 saulė 8 teleskopas (laukinis ir skliaida)
  const counts = [[6, 6, 6, 5, 5, 3, 2, 2, 1], [6, 6, 5, 6, 5, 3, 3, 1, 1], [6, 5, 6, 5, 5, 4, 2, 2, 1], [5, 6, 6, 6, 5, 3, 2, 2, 1], [6, 6, 5, 5, 6, 3, 3, 1, 1]], reels = counts.map((c, i) => strip(c, i)), SC = 8, cap = 5000 * ONE, MAX = 100;
  const pays: Record<number, number[]> = { 0: P(3000, 20000, 100000), 1: P(3000, 20000, 100000), 2: P(3000, 20000, 100000), 3: P(5000, 30000, 150000), 4: P(5000, 30000, 150000), 5: P(25000, 120000, 750000, 3000), 6: P(45000, 300000, 1500000, 3000), 7: P(90000, 1000000, 10000000, 5000), 8: [0, 0, 0, 0, 0, 0] }, scat = P(20000, 200000, 2000000);
  // Linija, prasidedanti vien teleskopais, moka kaip brangiausias simbolis (saulė), jei tai daugiau nei su kitu simboliu
  const linePays = { ...pays, 8: pays[7] };
  const one = (r: Rng, kind: Step['kind'], star: number): Step => {
    const g = Array<number>(15); for (let c = 0; c < 5; c++) column(g, c, reels[c], stop(r, reels[c]), 3);
    const wins = lineWins(g, linePays, SC), sc = g.flatMap((x, i) => (x === SC ? [i] : [])); if (sc.length > 2) wins.push({ sym: SC, n: sc.length, cells: sc, pay: scat[sc.length] });
    const st: Step = { kind, grid: g, wins, mult: 1, gain: 0, add: sc.length > 2 ? 10 : 0 };
    if (star >= 0) { const cols = [0, 1, 2, 3, 4].filter((c) => [0, 1, 2].some((k) => g[c * 3 + k] === star)), pay = pays[star][cols.length] ?? 0; if (pay) { st.grown = cols; wins.push({ sym: star, n: cols.length, pay: pay * 10, cells: cols.flatMap((c) => [c * 3, c * 3 + 1, c * 3 + 2]) }); } }
    st.gain = sumPay(wins); return st;
  };
  const spin = (r: Rng) => { const s = [one(r, 'spin', -1)]; let left = s[0].add!, given = left; if (!left) return finish(s, cap); const star = Math.floor(r.next() * 8); while (left) { const f = one(r, 'free', star); f.add = Math.min(f.add!, MAX - given); given += f.add; left += f.add - 1; f.left = left; s.push(f); } return finish(s, cap, star); };
  const p = reels.map((reel) => Array.from({ length: 9 }, (_, s) => share(reel, s))); let base = 10 * lineValue(p, linePays, SC);
  const dist = (s: number) => { let d = [1, 0, 0, 0, 0, 0]; for (const reel of reels) { const q = 1 - windowCounts(reel, (x) => x === s)[0]; d = d.map((x, i) => x * (1 - q) + (i ? d[i - 1] * q : 0)); } return d; };
  const ds = dist(SC), trig = ds[3] + ds[4] + ds[5]; base += [3, 4, 5].reduce((a, n) => a + ds[n] * scat[n], 0);
  const stars = Array.from({ length: 8 }, (_, s) => { const d = dist(s); return pays[s].reduce((a, x, n) => a + (n ? 10 * x * d[n] : 0), 0); }), free = base + stars.reduce((a, b) => a + b, 0) / 8;
  return { id: 'observatorija', name: ['Observatorija', 'Observatory'], mech: ['10 linijų, nemokami sukimai su išsiplečiančiu ženklu', '10 lines, free spins with an expanding sign'], vol: ['labai didelis', 'very high'], bonus: exactly('Nemokami sukimai', 'Free spins', trig), cols: 5, rows: 3, reels, pays, cap, spin, rtp: (base + trig * freeCount(10, trig, MAX) * free) / ONE - DATA.observatorija.lost, exact: true, // riba atima nedaug: vidutinis perteklius virš 5 000× išmatuotas atskirai
    syms: [['Mėnulis', 'Moon'], ['Kometa', 'Comet'], ['Smėlio laikrodis', 'Hourglass'], ['Žvaigždėlapis', 'Star map'], ['Planeta', 'Planet'], ['Gaublys', 'Globe'], ['Žvaigždynas', 'Constellation'], ['Saulė', 'Sun'], ['Teleskopas', 'Telescope']],
    extra: { linijos: LINES, laukinisIrSkliaida: SC, skliaidosIsmokos: scat, nemokami: 10, pakartotinai: 10, daugiausiaSukimu: MAX, dalys: { pagrindinis: base / ONE, nemokamas: free / ONE, dazni: trig, pagalZenkla: stars.map((x) => x / ONE) }, taisykle: 'Teleskopas keičia bet kurį simbolį linijose (vien teleskopais prasidedanti linija atstoja ir brangiausią simbolį – mokama didžiausia galima išmoka) ir yra skliaida: 3+ bet kur moka skliaidosIsmokos ir duoda 10 nemokamų sukimų. Tada vienas u parenka ženklą floor(u·8) iš 0–7. Kiekviename nemokamame sukime (5 u, tos pačios juostos) pirma mokamos įprastos linijos, paskui, jei ženklas yra tiek stulpelių, už kiek jis moka, jis užpildo tuos stulpelius ir moka 10 × linijos išmoką (stulpeliai gali būti negretimi). 3+ teleskopai prideda 10 sukimų (iš viso iki 100).' } };
}

export const SLOTS: Slot[] = [gintaras(), svente(), kalve(), turgus(), koriai(), observatorija()];
export const slotById = (id: string) => SLOTS.find((s) => s.id === id)!;

export const automatas: GameDef<{ slot: string }, SlotO> = define({
  id: 'automatas', name: ['Automatai', 'Reels'],
  play: (r, p) => slotById(p.slot).spin(r), mult: (_p, o) => o.total / ONE, rtp: (p) => slotById(p.slot).rtp,
  configs: SLOTS.map((s) => ({ key: s.id, label: s.name, p: { slot: s.id } })),
  show: (p, o) => { const s = slotById(p.slot), k = o.steps.length > 1 ? o.steps.length : 0; return [`${s.name[0]}: ×${o.total / ONE}${k ? `, žingsnių ${k}` : ''}`, `${s.name[1]}: ×${o.total / ONE}${k ? `, ${k} steps` : ''}`]; },
});
