/**
 * Tikslios blackjack vertės be grąžinimo: žinant iš likusių kortų sudėties, kiek verta kiekviena galimybė.
 * cnt[1..10] – kiek kiekvienos vertės kortų liko (dalytojo užversta korta dar tarp jų).
 * Peek sąlyga: jei dalytojas rodo A ar 10, žinoma, kad blackjack jis neturi.
 */
import { STRATEGY, type Act } from './blackjack';

type Cnt = Int32Array;
const size = (c: Cnt) => { let n = 0; for (let v = 1; v <= 10; v++) n += c[v]; return n; };

/** Dalytojo baigties skirstinys: [17,18,19,20,21,per daug]. */
export function dealer(cnt: Cnt, up: number): Float64Array {
  const out = new Float64Array(6);
  let n = size(cnt);
  const rec = (hard: number, ace: boolean, p: number, first: boolean) => {
    const t = ace && hard <= 11 ? hard + 10 : hard;
    if (!first && t >= 17) { out[t > 21 ? 5 : t - 17] += p; return; }
    // Užversta korta negali sudaryti blackjack
    const ban = first ? (up === 1 ? 10 : up === 10 ? 1 : 0) : 0, m = n - (ban ? cnt[ban] : 0);
    for (let v = 1; v <= 10; v++) {
      const c = cnt[v]; if (!c || v === ban) continue;
      cnt[v]--; n--; rec(hard + v, ace || v === 1, (p * c) / m, false); cnt[v]++; n++;
    }
  };
  rec(up, up === 1, 1, true);
  return out;
}
export function standEv(t: number, d: Float64Array) {
  if (t > 21) return -1;
  let e = d[5];
  for (let i = 0; i < 5; i++) e += t > i + 17 ? d[i] : t < i + 17 ? -d[i] : 0;
  return e;
}
const tot = (h: number, a: boolean) => (a && h <= 11 ? h + 10 : h);

/** Kitos kortos tikimybė, kai dalytojas po peek neturi blackjack (Bajeso pataisa dėl užverstos kortos). */
function nextP(cnt: Cnt, up: number, v: number) {
  const n = size(cnt), ban = up === 1 ? 10 : up === 10 ? 1 : 0;
  if (!ban) return cnt[v] / n;
  const free = n - cnt[ban]; // užverstos kortos galimybės
  return v === ban ? cnt[v] / (n - 1) : (cnt[v] * (free - 1)) / (free * (n - 1));
}

export interface Policy { (hard: number, ace: boolean, n: number, up: number, canDouble: boolean): 'S' | 'H' | 'D' }
export const basicPolicy: Policy = (hard, ace, _n, up, canDouble) => {
  const t = tot(hard, ace), soft = ace && hard <= 11, col = up === 1 ? 9 : up - 2;
  const k = soft ? (t >= 19 ? 'S' : STRATEGY.SOFT[t]?.[col] ?? 'H') : t >= 17 ? 'S' : t <= 8 ? 'H' : STRATEGY.HARD[t][col];
  return k === 'D' ? (canDouble ? 'D' : 'H') : k === 'd' ? (canDouble ? 'D' : 'S') : (k as 'S' | 'H');
};

/** Vertė toliau žaidžiant geriausiai (policy = null) arba pagal strategiją. Vertės – pradinio statymo dalimis. */
export function solver(cnt: Cnt, up: number, policy: Policy | null) {
  const memoD = new Map<string, Float64Array>(), memo = new Map<string, number>();
  const key = () => cnt.join();
  const D = () => { const k = key(); let d = memoD.get(k); if (!d) memoD.set(k, (d = dealer(cnt, up))); return d; };
  const stand = (h: number, a: boolean) => standEv(tot(h, a), D());
  const draw = (f: (v: number) => number) => { let e = 0; for (let v = 1; v <= 10; v++) if (cnt[v]) { const p = nextP(cnt, up, v); cnt[v]--; e += p * f(v); cnt[v]++; } return e; };
  const hit = (h: number, a: boolean): number => draw((v) => { const nh = h + v, na = a || v === 1; return nh > 21 ? -1 : tot(nh, na) === 21 ? stand(nh, na) : best(nh, na); });
  const dbl = (h: number, a: boolean) => 2 * draw((v) => (h + v > 21 ? -1 : stand(h + v, a || v === 1)));
  /** Ne pirmas veiksmas: imti arba stovėti. */
  const best = (h: number, a: boolean): number => {
    const k = h + (a ? 'a' : '') + key(); let r = memo.get(k);
    if (r === undefined) { r = policy ? (policy(h, a, 3, up, false) === 'S' ? stand(h, a) : hit(h, a)) : Math.max(stand(h, a), hit(h, a)); memo.set(k, r); }
    return r;
  };
  /** Dviejų kortų ranka be skaidymo. */
  const two = (h: number, a: boolean): number => {
    if (tot(h, a) === 21) return stand(h, a);
    if (policy) { const c = policy(h, a, 2, up, true); return c === 'S' ? stand(h, a) : c === 'H' ? hit(h, a) : dbl(h, a); }
    return Math.max(stand(h, a), hit(h, a), dbl(h, a));
  };
  /** Skaidymas: rankos laikomos nepriklausomomis, pakartotinis skaidymas – iki `left` papildomų rankų. */
  const split = (v: number, left: number): number => {
    if (v === 1) return 2 * draw((x) => stand(1 + x, true));
    const one = draw((x) => {
      const a = x === 1, keep = two(v + x, a);
      if (x !== v || left <= 1) return keep;
      const again = split(v, left / 2);
      return policy ? again : Math.max(keep, again);
    });
    return 2 * one;
  };
  /**
   * Skaidymas pagal lentelę su tikra 4 rankų riba (treniruokliui). Riba bendra visoms rankoms, todėl skaičiuojama eilė:
   * `more` – kiek dar skaidymų galima, `wait` – kiek rankų dar laukia antros kortos. Poros, kurių lentelė neskaido, pakartotinai neskaidomos.
   */
  const splitChart = (v: number): number => {
    if (v === 1) return split(1, 1);
    const rec = (more: number, wait: number): number => {
      if (!wait) return 0;
      const pv = cnt[v] ? nextP(cnt, up, v) : 0; let e = (1 - pv) * rec(more, wait - 1);
      e += draw((x) => (x !== v ? two(v + x, x === 1) : more ? rec(more - 1, wait + 1) : two(2 * v, false) + rec(0, wait - 1)));
      return e;
    };
    return rec(STRATEGY.PAIR[v]?.[up === 1 ? 9 : up - 2] === 'P' ? 2 : 0, 2);
  };
  return { stand, hit, dbl, two, split, splitChart };
}

export const fullCount = () => { const c = new Int32Array(11).fill(24); c[0] = 0; c[10] = 96; return c; };
/** Visų galimų veiksmų vertės konkrečiai rankai: patarėjui ir klaidos kainai. */
export function actionEvs(cards: number[], up: number, seen: number[], can: readonly Act[]): Partial<Record<Act, number>> {
  const cnt = fullCount(); for (const v of seen) cnt[v]--;
  const s = solver(cnt, up, null), h = cards.reduce((a, b) => a + b, 0), a = cards.includes(1), out: Partial<Record<Act, number>> = {};
  if (can.includes('stand')) out.stand = s.stand(h, a);
  if (can.includes('hit')) out.hit = s.hit(h, a);
  if (can.includes('double')) out.double = s.dbl(h, a);
  if (can.includes('split')) out.split = s.split(cards[0], 2);
  return out;
}

/** Teorinis RTP žaidžiant bazine strategija nuo pilnų 6 kaladžių. */
export function theory(): number {
  const cnt = fullCount(); let ev = 0;
  for (let up = 1; up <= 10; up++) for (let a = 1; a <= 10; a++) for (let b = a; b <= 10; b++) {
    const n = 312, full = fullCount();
    let p = full[up] / n; full[up]--;
    p *= full[a] / (n - 1); full[a]--;
    p *= full[b] / (n - 2); full[b]--;
    if (a !== b) p *= 2;
    cnt.set(full);
    const pbj = a === 1 && b === 10;
    // Dalytojo blackjack tikimybė, žinant matomas kortas
    const dbj = up === 1 ? cnt[10] / (n - 3) : up === 10 ? cnt[1] / (n - 3) : 0;
    let e: number;
    if (pbj) e = (1 - dbj) * 1.5;
    else {
      const s = solver(cnt, up, basicPolicy), col = up === 1 ? 9 : up - 2;
      const sp = a === b && STRATEGY.PAIR[a]?.[col] === 'P';
      e = -dbj + (1 - dbj) * (sp ? s.split(a, 2) : s.two(a + b, a === 1));
    }
    ev += p * e;
  }
  return 1 + ev;
}
