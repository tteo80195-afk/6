import { define, type Text } from '../game';
import type { Rng } from '../sg1';

/** Išgalvotų lygų rungtynės: eiga iš SG1, tikimybės – tikslios iš likusios eigos skirstinio. */
export type Sport = 'f' | 'k' | 't';
/** f: λ namų ir svečių; k: atakos baigčių (0–3 taškai) tikimybės ir atakų skaičius; t: taško tikimybė savo padavimu. */
export type Params = { s: 'f'; h: number; a: number } | { s: 'k'; h: number[]; a: number[]; n: number } | { s: 't'; h: number; a: number };
/** Eigos seka: f – [minutė, pusė]; k ir t – kiekvienos atakos ar taško baigtis. */
export interface Course { s: Sport; seq: number[]; end: [x: number, y: number, w: number]; steps: number }
/** Galutinių baigčių skirstinys: x, y – rezultatas (krepšinyje – pagrindinio laiko), w – kas laimi (krepšinis) arba kas laimi 1 setą (tenisas), 0 – pirmas dalyvis. */
export interface Dist { p: number[]; x: number[]; y: number[]; w: number[] }
export const MARGIN = 0.95, OT = 9, MIN_ODDS = 1.01, MAX_ODDS = 1000;
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/* ---------- Stiprumai → parametrai ---------- */
export const football = (attH: number, defA: number, attA: number, defH: number): Params => ({ s: 'f', h: r3(1.35 * attH * defA * 1.15), a: r3(1.2 * attA * defH) });
const poss = (f: number) => { const p = [0.05 * f, 0.355 * f, 0.115 * f].map(r3); return [r3(1 - p[0] - p[1] - p[2]), ...p]; };
export const basketball = (attH: number, defA: number, attA: number, defH: number): Params => ({ s: 'k', h: poss(attH * defA * 1.02), a: poss(attA * defH), n: 76 });
export const tennis = (srvA: number, retA: number, srvB: number, retB: number): Params => ({ s: 't', h: r3(srvA - retB), a: r3(srvB - retA) });

/* ---------- Eiga ---------- */
export function run(r: Rng, p: Params): Course {
  if (p.s === 'f') {
    const seq: number[] = []; const n = [0, 0];
    for (const side of [0, 1]) for (let t = 0; ;) { t -= Math.log(1 - r.next()) / (side ? p.a : p.h); if (t >= 1) break; seq.push(Math.floor(t * 90) + 1, side); n[side]++; }
    return { s: 'f', seq, end: [n[0], n[1], n[0] > n[1] ? 0 : 1], steps: 90 };
  }
  if (p.s === 'k') {
    const seq: number[] = [], n = [0, 0]; let reg: number[] | null = null;
    for (let i = 0, end = p.n * 2; ;) {
      for (; i < end; i++) { const w = i % 2 ? p.a : p.h; let u = r.next(), k = 0; while (k < 3 && u >= w[k]) u -= w[k++]; seq.push(k); n[i % 2] += k; }
      reg ??= [...n]; if (n[0] !== n[1]) return { s: 'k', seq, end: [reg[0], reg[1], n[0] > n[1] ? 0 : 1], steps: seq.length }; end += OT * 2;
    }
  }
  const seq: number[] = [], t = new Court(); while (!t.over) { const w = r.next() < (t.serving ? 1 - p.a : p.h) ? 0 : 1; seq.push(w); t.point(w); }
  return { s: 't', seq, end: [t.sets[0], t.sets[1], t.first], steps: seq.length };
}

/** Teniso rezultatas: setas iki 6, esant 6:6 – pratęsimas iki 7, geriausias iš 3. */
export class Court {
  sets = [0, 0]; games = [0, 0]; pts = [0, 0]; srv = 0; first = 0; done: number[][] = [];
  get tb() { return this.games[0] === 6 && this.games[1] === 6; }
  get over() { return this.sets[0] === 2 || this.sets[1] === 2; }
  /** Kas paduoda dabar (pratęsime – 1, tada po 2). */
  get serving() { return this.tb ? (Math.floor((this.pts[0] + this.pts[1] + 1) / 2) % 2 ? 1 - this.srv : this.srv) : this.srv; }
  point(w: number) {
    const p = this.pts, o = 1 - w; p[w]++; if (p[w] < (this.tb ? 7 : 4) || p[w] - p[o] < 2) return;
    const g = this.games; g[w]++; this.pts = [0, 0]; this.srv = 1 - this.srv; if (!(g[w] === 7 || (g[w] === 6 && g[o] <= 4))) return;
    if (!this.done.length) this.first = w; this.done.push([...g]); this.sets[w]++; this.games = [0, 0];
  }
}

/* ---------- Skirstiniai ---------- */
const memo = new Map<string, any>();
const once = <T>(k: string, f: () => T): T => { let v = memo.get(k); if (v === undefined) { if (memo.size > 1200) memo.clear(); memo.set(k, (v = f())); } return v; };
const poisson = (l: number) => { const o: number[] = []; let v = Math.exp(-l); for (let k = 0; k < 40 && (k < l + 3 || v > 1e-13); k++) { o.push(v); v *= l / (k + 1); } return o; };
/** Teniso porų lentelės didelės, todėl laikomos tik kelios paskutinės. */
const pairs = new Map<string, Tennis>();
const pairOf = (a: number, b: number) => { const k = a + '|' + b; let t = pairs.get(k); if (!t) { t = new Tennis(a, b); if (pairs.size > 5) pairs.delete(pairs.keys().next().value!); } else pairs.delete(k); pairs.set(k, t); return t; };
/** n atakų taškų skirstiniai visiems 0…n. */
const powers = (w: number[], n: number) => once('w' + w + '/' + n, () => { const out = [[1]]; for (let i = 0; i < n; i++) { const a = out[i], b = Array(a.length + 3).fill(0); a.forEach((v, k) => { for (let j = 0; j < 4; j++) b[k + j] += v * w[j]; }); out.push(b); } return out; });
/** Tikimybė, kad namų komanda laimi pratęsimą, kai skirtumas d, liko nh ir na atakų. */
function overtime(p: Extract<Params, { s: 'k' }>, d: number, nh: number, na: number): number {
  const H = powers(p.h, OT)[nh], A = powers(p.a, OT)[na]; let w = 0, t = 0;
  H.forEach((u, i) => A.forEach((v, j) => { const x = d + i - j; if (x > 0) w += u * v; else if (x === 0) t += u * v; }));
  const full = d === 0 && nh === OT && na === OT; return full ? w / (1 - t) : w + (t ? t * overtime(p, 0, OT, OT) : 0);
}
class Tennis {
  constructor(private a: number, private b: number) {}
  private m = new Map<string, any>(); private o<T>(k: string, f: () => T): T { let v = this.m.get(k); if (v === undefined) this.m.set(k, (v = f())); return v; }
  /** Paduodantysis laimi geimą nuo x:y. */
  game(p: number, x = 0, y = 0): number { if (x >= 4 && x - y >= 2) return 1; if (y >= 4 && y - x >= 2) return 0; if (x >= 3 && x === y) return (p * p) / (p * p + (1 - p) * (1 - p)); return this.o(`g${p}|${x}|${y}`, () => p * this.game(p, x + 1, y) + (1 - p) * this.game(p, x, y + 1)); }
  tie(s: number, x = 0, y = 0): number {
    if (x >= 7 && x - y >= 2) return 1; if (y >= 7 && y - x >= 2) return 0; if (x === y && x >= 6) { const w = this.a * (1 - this.b), l = (1 - this.a) * this.b; return w / (w + l); }
    return this.o(`t${s}|${x}|${y}`, () => { const v = Math.floor((x + y + 1) / 2) % 2 ? 1 - s : s, p = v ? 1 - this.b : this.a; return p * this.tie(s, x + 1, y) + (1 - p) * this.tie(s, x, y + 1); });
  }
  /** [A laimi ir toliau paduoda A, A ir B, B ir A, B ir B]. */
  set(g: number, h: number, s: number, x = 0, y = 0): number[] {
    if ((g === 6 && h <= 4) || g === 7) return s ? [0, 1, 0, 0] : [1, 0, 0, 0]; if ((h === 6 && g <= 4) || h === 7) return s ? [0, 0, 0, 1] : [0, 0, 1, 0];
    return this.o(`s${g}|${h}|${s}|${x}|${y}`, () => { if (g === 6 && h === 6) { const t = this.tie(s, x, y); return s ? [t, 0, 1 - t, 0] : [0, t, 0, 1 - t]; } const w = s ? 1 - this.game(this.b, y, x) : this.game(this.a, x, y), u = this.set(g + 1, h, 1 - s), v = this.set(g, h + 1, 1 - s); return u.map((z, i) => w * z + (1 - w) * v[i]); });
  }
}
/** Galutinių baigčių skirstinys po `step` žingsnių. */
export function distAt(p: Params, c: Course | null, step: number): Dist {
  const d: Dist = { p: [], x: [], y: [], w: [] }, add = (q: number, x: number, y: number, w: number) => { if (q > 1e-12) { d.p.push(q); d.x.push(x); d.y.push(y); d.w.push(w); } };
  if (p.s === 'f') {
    let h = 0, a = 0; if (c) for (let i = 0; i < c.seq.length; i += 2) if (c.seq[i] <= step) c.seq[i + 1] ? a++ : h++;
    const l = Math.max(0, 1 - step / 90), H = poisson(p.h * l), A = poisson(p.a * l); H.forEach((u, i) => A.forEach((v, j) => add(u * v, h + i, a + j, h + i > a + j ? 0 : 1)));
  } else if (p.s === 'k') {
    let h = 0, a = 0, n = Math.min(step, p.n * 2); for (let i = 0; i < n; i++) i % 2 ? (a += c!.seq[i]) : (h += c!.seq[i]);
    if (step < p.n * 2) { const H = powers(p.h, p.n)[p.n - Math.ceil(n / 2)], A = powers(p.a, p.n)[p.n - Math.floor(n / 2)], o = overtime(p, 0, OT, OT); H.forEach((u, i) => { if (u > 1e-10) A.forEach((v, j) => { const q = u * v, x = h + i, y = a + j; if (x === y) { add(q * o, x, y, 0); add(q * (1 - o), x, y, 1); } else add(q, x, y, x > y ? 0 : 1); }); }); }
    else if (h !== a) add(1, h, a, h > a ? 0 : 1);
    else { let e = 0; for (let i = n; i < step; i++) e += i % 2 ? -c!.seq[i] : c!.seq[i]; const k = (step - n) % (OT * 2), fin = step - n > 0 && k === 0; const w = fin && e ? (e > 0 ? 1 : 0) : fin ? overtime(p, 0, OT, OT) : overtime(p, e, OT - Math.ceil(k / 2), OT - Math.floor(k / 2)); add(w, h, a, 0); add(1 - w, h, a, 1); }
  } else {
    const t = new Court(); for (let i = 0; i < step; i++) t.point(c!.seq[i]); const T = pairOf(p.h, p.a), acc = new Map<string, number>();
    const go = (q: number, x: number, y: number, f: number, g: number[] | null) => { if (x === 2 || y === 2) { const k = x + '|' + y + '|' + f; acc.set(k, (acc.get(k) ?? 0) + q); return; } g!.forEach((z, i) => { if (z) { const w = i < 2 ? 0 : 1, nx = x + (1 - w), ny = y + w; go(q * z, nx, ny, x + y ? f : w, nx < 2 && ny < 2 ? T.set(0, 0, i % 2) : null); } }); };
    go(1, t.sets[0], t.sets[1], t.first, t.over ? null : T.set(t.games[0], t.games[1], t.srv, t.pts[0], t.pts[1])); acc.forEach((q, k) => { const [x, y, f] = k.split('|').map(Number); add(q, x, y, f); });
  }
  return d;
}

/* ---------- Spėjimai ---------- */
/** 1 X 2 · w1 w2 · o2.5 u2.5 · h-1.5 a+1.5 · by bn · c2:1 · s1 s2 */
export function test(s: Sport, pick: string): (x: number, y: number, w: number) => boolean {
  const v = Number(pick.slice(1));
  switch (pick[0]) {
    case '1': return (x, y) => x > y; case 'X': return (x, y) => x === y; case '2': return (x, y) => x < y;
    case 'w': return s === 'k' ? (_x, _y, w) => w === v - 1 : v === 1 ? (x, y) => x > y : (x, y) => x < y;
    case 'o': return (x, y) => x + y > v; case 'u': return (x, y) => x + y < v; case 'h': return (x, y) => x + v > y; case 'a': return (x, y) => y + v > x;
    case 'b': return pick === 'by' ? (x, y) => x > 0 && y > 0 : (x, y) => !x || !y;
    case 'c': { const [a, b] = pick.slice(1).split(':').map(Number); return (x, y) => x === a && y === b; }
    case 's': return (_x, _y, w) => w === v - 1; default: throw new Error('nežinomas spėjimas ' + pick);
  }
}
/** Bendra tikimybė, kad pasitvirtins visi tos pačios rungtynės spėjimai (iš to paties skirstinio, ne sandauga). */
export function prob(s: Sport, d: Dist, picks: string[]): number { const f = picks.map((k) => test(s, k)); let q = 0; for (let i = 0; i < d.p.length; i++) if (f.every((g) => g(d.x[i], d.y[i], d.w[i]))) q += d.p[i]; return q > 1 - 1e-9 ? 1 : q; }
/** Koeficientas: floor2(0,95 / p); null – rinka uždaryta. */
export function oddsOf(p: number): number | null { if (!(p > 0) || p > MARGIN / MIN_ODDS + 1e-12) return null; const k = Math.floor((MARGIN * 100) / p + 1e-9) / 100; return k > MAX_ODDS ? null : k; }

export interface Market { id: string; name: Text; picks: [id: string, label: Text][] }
const g = (v: number, sign = false) => ((sign && v > 0 ? '+' : '') + v).replace('-', '−'), lt = (v: number, s = false) => g(v, s).replace('.', ',');
const total = (v: number, w: Text): Market => ({ id: 't' + v, name: [`${w[0]}: ${lt(v)}`, `${w[1]}: ${g(v)}`], picks: [['o' + v, ['Daugiau', 'Over']], ['u' + v, ['Mažiau', 'Under']]] });
const hcap = (v: number): Market => ({ id: 'h' + v, name: [`Handikapas ${lt(v, true)} / ${lt(-v, true)}`, `Handicap ${g(v, true)} / ${g(-v, true)}`], picks: [['h' + (v > 0 ? '+' : '') + v, [`1 (${lt(v, true)})`, `1 (${g(v, true)})`]], ['a' + (v < 0 ? '+' : '') + -v, [`2 (${lt(-v, true)})`, `2 (${g(-v, true)})`]]] });
export function markets(p: Params): Market[] {
  if (p.s === 'f') return [
    { id: 'm', name: ['Rungtynių baigtis', 'Match result'], picks: [['1', ['1', '1']], ['X', ['Lygiosios', 'Draw']], ['2', ['2', '2']]] }, total(1.5, ['Įvarčių', 'Goals']), total(2.5, ['Įvarčių', 'Goals']), total(3.5, ['Įvarčių', 'Goals']),
    { id: 'b', name: ['Įmuš abi komandos', 'Both teams to score'], picks: [['by', ['Taip', 'Yes']], ['bn', ['Ne', 'No']]] }, hcap(-1.5), hcap(1.5)];
  if (p.s === 't') return [
    { id: 'm', name: ['Mačo nugalėtojas', 'Match winner'], picks: [['w1', ['1', '1']], ['w2', ['2', '2']]] }, { id: 's', name: ['Pirmas setas', 'First set'], picks: [['s1', ['1', '1']], ['s2', ['2', '2']]] }, total(2.5, ['Setų', 'Sets']),
    { id: 'c', name: ['Tikslus rezultatas setais', 'Exact score in sets'], picks: ['2:0', '2:1', '1:2', '0:2'].map((x) => ['c' + x, [x, x]]) }];
  const m = (w: number[]) => (w[1] + 2 * w[2] + 3 * w[3]) * p.n, T = Math.floor(m(p.h) + m(p.a)) + 0.5, D = Math.floor(m(p.a) - m(p.h)) + 0.5;
  return [{ id: 'm', name: ['Nugalėtojas (su pratęsimu)', 'Winner (incl. overtime)'], picks: [['w1', ['1', '1']], ['w2', ['2', '2']]] }, ...[T - 8, T, T + 8].map((v) => total(v, ['Taškų be pratęsimo', 'Points excl. overtime'])), ...[D - 5, D, D + 5].map(hcap)];
}

/* ---------- Aprašas tikrinimui ir simuliacijai ---------- */
export interface SportP { m: Params; picks?: string[]; odds?: number }
const cfg = (key: string, label: Text, m: Params, picks: string[]) => ({ key, label, p: { m, picks, odds: oddsOf(prob(m.s, distAt(m, null, 0), picks))! } });
const F: Params = { s: 'f', h: 1.55, a: 1.1 }, K: Params = basketball(1.04, 0.98, 1, 1.01), T: Params = { s: 't', h: 0.65, a: 0.6 };
const K2 = markets(K);
export const rungtynes = define<SportP, Course>({
  id: 'rungtynes', name: ['Rungtynės', 'Match'], play: (r, p) => run(r, p.m), mult: (p, o) => (p.picks?.length && p.picks.every((k) => test(p.m.s, k)(...o.end)) ? p.odds! : 0), rtp: (p) => (p.picks?.length ? prob(p.m.s, distAt(p.m, null, 0), p.picks) * p.odds! : 0),
  configs: [cfg('f-1', ['Futbolas: 1', 'Football: 1'], F, ['1']), cfg('f-abi', ['Futbolas: daugiau 2,5 ir abi įmuš', 'Football: over 2.5 and both to score'], F, ['o2.5', 'by']), cfg('k-1', ['Krepšinis: nugalėtojas 1', 'Basketball: winner 1'], K, ['w1']), cfg('k-h', ['Krepšinis: handikapas ir suma', 'Basketball: handicap and total'], K, [K2[5].picks[0][0], K2[2].picks[0][0]]), cfg('t-2', ['Tenisas: nugalėtojas 2', 'Tennis: winner 2'], T, ['w2']), cfg('t-21', ['Tenisas: 2:1', 'Tennis: 2:1'], T, ['c2:1'])],
  note: ['Vienas spėjimas. Marža 5 % ta pati visoms rinkoms ir kombinacijoms, koeficientas apvalinamas žemyn iki šimtųjų.', 'One bet. The 5% margin is the same for every market and combination; odds are rounded down to hundredths.'],
  show: (p, o) => { const [x, y, w] = o.end, n = { f: ['Futbolas', 'Football'], k: ['Krepšinis', 'Basketball'], t: ['Tenisas', 'Tennis'] }[p.m.s], e = p.m.s === 'k' && x === y ? [` (po pratęsimo laimi ${w + 1})`, ` (${w + 1} wins in overtime)`] : ['', '']; return [`${n[0]} ${x}:${y}${e[0]}`, `${n[1]} ${x}:${y}${e[1]}`]; },
});
