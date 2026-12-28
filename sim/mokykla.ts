import { STYLES, count, decide, tally, viesa } from '../src/core/poker/bots';
import { STREET_CARDS, apply, deal, settle, type Hand } from '../src/core/poker/engine';
import { evalCards } from '../src/core/poker/eval';
import { PAMOKOS, afterLesson, type Politika } from '../src/core/poker/mokinys';
import type { Rng } from '../src/core/sg1';

/** Serija – 60 rankų su tais pačiais varžovais: jų stebėjimai kaupiasi kaip programoje, kiekviena ranka pradedama su 100 bb. */
export const SERIJA = 60, VIETOS = 6, BB = 100, LENTOS = 40;
export const BOTAI = STYLES.map((s) => s.id);
const mix = (...xs: number[]) => { let h = 0x9e3779b9; for (const x of xs) { h = Math.imul(h ^ (x + 0x7f4a7c15), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; } return h >>> 0; };
export function rng(...seed: number[]): Rng { let a = mix(1, ...seed) | 1, b = mix(2, ...seed), c = mix(3, ...seed), d = mix(4, ...seed); return { next: () => { const t = a ^ (a << 11); a = b; b = c; c = d; d = (d ^ (d >>> 19) ^ t ^ (t >>> 8)) | 0; return (d >>> 0) / 4294967296; } } as Rng; }
function shuffle<T>(a: T[], r: Rng, k = a.length) { for (let i = 0; i < k; i++) { const j = i + ((r.next() * (a.length - i)) | 0); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export interface Suma { hands: number; /** Mokinio rezultatas didžiaisiais blindais. */ net: number; vpip: number; pfr: number; showdown: number }
/** Vienas mokinys, viena serija. Kortos, varžovai, jų vietos ir jų atsitiktinumas priklauso tik nuo (seed, no) – visiems mokiniams vienodi. */
export function serija(pol: Politika, seed: number, no: number, onHand?: (h: Hand, stacks: readonly number[]) => void): Suma {
  const n = VIETOS, me = no % n, r0 = rng(seed, no), bots = shuffle([...STYLES], r0), start = (r0.next() * n) | 0, seen = Array.from({ length: n }, () => ({ hands: 0, vpip: 0, pfr: 0 })), out: Suma = { hands: SERIJA, net: 0, vpip: 0, pfr: 0, showdown: 0 };
  for (let k = 0; k < SERIJA; k++) {
    const c = shuffle(Array.from({ length: 52 }, (_, i) => i), rng(seed, no, k), 2 * n + 5), hole = (i: number) => [c[2 * i], c[2 * i + 1]], bd = c.slice(2 * n, 2 * n + 5);
    const h = deal({ stacks: Array<number>(n).fill(100 * BB), button: (start + k) % n, sb: BB / 2, bb: BB }), nth = Array<number>(n).fill(0); let lock = -1;
    while (!h.over) {
      // Mokinys metė ir priešflopis baigtas: jo rezultatas jau aiškus, stebėjimai irgi (jie tik iš priešflopio)
      if (h.folded[me] && h.street > 0 && !onHand) break;
      const i = h.toAct, st = h.street, v = viesa(h, bd.slice(0, STREET_CARDS[st]), seen);
      apply(h, i === me ? pol(v, hole(me)) : decide(v, hole(i), bots[(i - me + n) % n - 1], rng(seed, no, k, i, st, nth[i]++)));
      if (h.over || h.street !== st) lock = h.log.some((l) => l.allIn) && h.over && st < 3 ? STREET_CARDS[st] : -1;
    }
    let stack: number;
    if (h.folded[me]) stack = h.stacks[me];
    else {
      const scores = (b: readonly number[]) => Array.from({ length: n }, (_, i) => evalCards([...hole(i), ...b])), live = h.folded.filter((f) => !f).length;
      stack = settle(h, scores(bd)).stacks[me];
      if (live > 1) {
        out.showdown++;
        if (lock >= 0) { // viskas pastatyta anksčiau nei upėje: likusios lentos vidurkis (tikėtinas dydis nesikeičia, triukšmo mažiau)
          const known = bd.slice(0, lock), used = new Set([...known, ...h.folded.flatMap((_, i) => hole(i))]), left = Array.from({ length: 52 }, (_, i) => i).filter((x) => !used.has(x)), q = rng(seed, no, k, 99); let s = 0;
          if (lock === 4) { for (const x of left) s += settle(h, scores([...known, x])).stacks[me]; stack = s / left.length; }
          else { for (let t = 0; t < LENTOS; t++) { shuffle(left, q, 5 - lock); s += settle(h, scores([...known, ...left.slice(0, 5 - lock)])).stacks[me]; } stack = s / LENTOS; }
        }
      }
    }
    if (onHand) onHand(h, settle(h, Array.from({ length: n }, (_, i) => evalCards([...hole(i), ...bd]))).stacks);
    out.net += stack / BB - 100;
    for (let i = 0; i < n; i++) { const t = tally(); count(t, h.log, i, 0); seen[i].hands++; seen[i].vpip += t.vpip; seen[i].pfr += t.pfr; if (i === me) { out.vpip += t.vpip; out.pfr += t.pfr; } }
  }
  return out;
}
/** Serijos nuo from iki to su kiekvienu mokiniu: grąžina kiekvienos serijos rezultatus. */
export function serijos(seed: number, from: number, to: number, lessons: readonly number[]): Suma[][] {
  const pol = lessons.map(afterLesson), out: Suma[][] = [];
  for (let no = from; no < to; no++) out.push(pol.map((p) => serija(p, seed, no)));
  return out;
}
/** Vidurkis ir jo standartinė paklaida bb/100 rankų; nepriklausomas vienetas – visa serija. */
export function vidurkis(net: readonly number[]) {
  const n = net.length, m = net.reduce((a, b) => a + b, 0) / n, v = net.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, n - 1), k = 100 / SERIJA;
  return { bb100: m * k, se: Math.sqrt(v / n) * k };
}
/** Taisyklių, botų ir variklio piršto atspaudas: kelių pastovių serijų veiksmai. Pasikeitus elgesiui, skaičius reikia matuoti iš naujo. */
export function antspaudas(): string {
  let a = 1; for (let n = 0; n <= PAMOKOS; n++) for (let no = 0; no < 3; no++) serija(afterLesson(n), 2026, no, (h) => { for (const l of h.log) a = mix(a, l.seat, l.paid, l.street, l.raise ? 1 : 0, l.kind === 'fold' ? 1 : 0); });
  return a.toString(16).padStart(8, '0');
}
