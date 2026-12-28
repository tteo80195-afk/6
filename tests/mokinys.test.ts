import { describe, expect, it } from 'vitest';
import data from '../src/data/mokykla.json';
import { viesa } from '../src/core/poker/bots';
import { STREET_CARDS, apply, deal, options, settle } from '../src/core/poker/engine';
import { evalCards, parseCard } from '../src/core/poker/eval';
import { PAMOKOS, SVETIMA, TVARKA, afterLesson, ankstyva, novice, outs, pakopa, pradine, zinios } from '../src/core/poker/mokinys';
import { pick, FairStream } from '../src/core/sg1';
import { BOTAI, SERIJA, antspaudas, rng, serija, serijos, vidurkis } from '../sim/mokykla';

const c = (t: string) => t.split(' ').map(parseCard);
const d = (t: string) => { const [a, b] = t.split(' '), r = '23456789TJQKA', x = r.indexOf(a[0]), y = r.indexOf(b[0]); return { hi: Math.max(x, y), lo: Math.min(x, y), same: a[1] === b[1], pair: x === y }; };
/** Padėtis po flopo dviese: varžovas (0 vieta) statė `bet`, mokinys (1 vieta) sprendžia; prieš tai banke 600. */
function spot(hole: string, board: string, bet: number) {
  const h = deal({ stacks: [10000, 10000], button: 1, sb: 50, bb: 100 }), b = c(board), street = STREET_CARDS.indexOf(b.length);
  apply(h, { seat: 1, kind: 'raiseTo', to: 300 }); apply(h, { seat: 0, kind: 'call' });
  for (let s = 1; s < street; s++) { apply(h, { seat: 0, kind: 'check' }); apply(h, { seat: 1, kind: 'check' }); }
  apply(h, bet ? { seat: 0, kind: 'raiseTo', to: bet } : { seat: 0, kind: 'check' });
  return (n: number) => afterLesson(n)(viesa(h, b), c(hole));
}

describe('Mokyklos mokinys', () => {
  it('žinios tik kaupiasi: n-oji pamoka prideda vieną', () => {
    expect(TVARKA.length).toBe(PAMOKOS);
    for (let n = 0; n <= PAMOKOS; n++) { const z = zinios(n); expect(Object.values(z).filter(Boolean).length).toBe(n); TVARKA.forEach((k, i) => expect(z[k]).toBe(i < n)); }
    expect(() => afterLesson(11)).toThrow(); expect(() => afterLesson(1.5)).toThrow();
  });
  it('atsitiktinėse padėtyse veiksmas visada leistinas, tas pats du kartus, žetonų suma nekinta', () => {
    const r = rng(5), s = new FairStream('mokinys', 'testas', 0); let acts = 0;
    for (let k = 0; k < 1500; k++) {
      const n = 2 + (k % 5), stacks = Array.from({ length: n }, () => 1 + ((r.next() * 20000) | 0)), sum = stacks.reduce((a, b) => a + b, 0);
      s.reset('testas', k); const cards = pick(s, 52, 2 * n + 5), bd = cards.slice(2 * n), hole = (i: number) => [cards[2 * i], cards[2 * i + 1]], h = deal({ stacks, button: k % n, sb: 50, bb: 100 });
      while (!h.over) {
        const o = options(h), v = viesa(h, bd.slice(0, STREET_CARDS[h.street])), pol = afterLesson((r.next() * 11) | 0), a = pol(v, hole(h.toAct));
        expect(pol(v, hole(h.toAct))).toEqual(a); expect(a.seat).toBe(o.seat);
        if (a.kind === 'raiseTo') expect(a.to! >= o.minRaiseTo! && a.to! <= o.maxRaiseTo!).toBe(true); else if (a.kind === 'check') expect(o.toCall).toBe(0); else if (a.kind === 'call') expect(o.toCall).toBeGreaterThan(0);
        // kartais įsiterpia agresyvus varžovas, kad būtų ir didelių pakėlimų
        apply(h, o.minRaiseTo !== null && r.next() < 0.2 ? { seat: o.seat, kind: 'raiseTo', to: r.next() < 0.3 ? o.maxRaiseTo! : o.minRaiseTo } : a); acts++;
      }
      expect(settle(h, stacks.map((_, i) => evalCards([...hole(i), ...bd]))).stacks.reduce((a, b) => a + b, 0)).toBe(sum);
    }
    expect(acts).toBeGreaterThan(5000);
  });
  it('žetonai išlieka ir imitacijoje su botais', () => {
    let n = 0; for (const l of [0, 5, 10]) serija(afterLesson(l), 3, 1, (h, st) => { n++; expect(st.reduce((a, b) => a + b, 0)).toBe(60000); expect(h.log.length).toBeGreaterThan(0); });
    expect(n).toBe(3 * SERIJA);
  });
  it('po 2 pamokos nemeta, kai galima nemokamai', () => {
    for (let n = 2; n <= PAMOKOS; n++) serija((v, h) => { const a = afterLesson(n)(v, h); if (!v.toCall) expect(a.kind).not.toBe('fold'); return a; }, 11, n);
    expect(spot('4c 2d', 'As Kh 9d 8s 7h', 0)(1).kind).toBe('fold'); expect(spot('4c 2d', 'As Kh 9d 8s 7h', 0)(2).kind).toBe('check');
  });
  it('pradinės rankos ir vieta', () => {
    for (const t of ['2c 2d', 'Tc Jd', 'As 4s', 'Ac Kd']) expect(pradine(d(t), false)).toBe(true);
    for (const t of ['As 4c', 'Kc 9c', '9c 8c', '7c 2d']) expect(pradine(d(t), false)).toBe(false);
    expect(pradine(d('8c 7c'), true)).toBe(true); expect(pradine(d('7c 6c'), true)).toBe(false); expect(pradine(d('8c 7d'), true)).toBe(false);
    for (const t of ['7c 7d', 'Ac Kd', 'Ac Qd', 'As Js', 'Ks Qs']) expect(ankstyva(d(t))).toBe(true);
    for (const t of ['6c 6d', 'Ac Jd', 'Kc Qd', 'As Ts']) expect(ankstyva(d(t))).toBe(false);
  });
  it('rankos skaitymas: savos ir stalo poros, pavojinga lenta', () => {
    const p = (h: string, b: string, n: number) => pakopa(c(h), c(b), zinios(n));
    expect(p('Ac Qd', '9s 9h 4d', 0)).toBe(SVETIMA); expect(p('Ac Qd', '9s 9h 4d', 1)).toBe(0);
    expect(p('Kc Qd', 'Ks 8h 4d', 1)).toBe(2); expect(p('Tc Td', 'Ks 8h 4d', 1)).toBe(1); expect(p('Kc 8d', 'Ks 8h 4d', 1)).toBe(3);
    expect(p('8c 7d', 'Ks Kh 8d', 5)).toBe(3); expect(p('8c 7d', 'Ks Kh 8d', 6)).toBe(1); // dvi poros, bet viena – visų
    expect(p('Kc Kd', 'As 9s 4s 2s', 5)).toBe(1); expect(p('Ac Ad', 'Ks 9s 4s 2s', 5)).toBe(2); expect(p('Ac Ad', 'Ks 9s 4s 2s', 6)).toBe(1);
    expect(p('2c 3d', 'As Ks Qs Js Ts', 1)).toBe(0);
  });
  it('outs ir kaina', () => {
    expect(outs(c('As 5s'), c('Ks 9s 2d'))).toBe(9); expect(outs(c('9c 8d'), c('7s 6h 2d'))).toBe(8); expect(outs(c('9c 8d'), c('6s 5h 2d'))).toBe(4); expect(outs(c('9c 8d'), c('7s 6h 2d Kc 3s'))).toBe(0);
    // 9 kortos: 18 % vienai kortai. Statymas 300 į 600 – kaina 25 %, bet kol yra žetonų, užtenka 16,7 %; 600 į 600 – 33 %, reikia 22 %
    expect(spot('8s 5s', 'Ks 9s 2d', 100)(8).kind).toBe('call'); expect(spot('8s 5s', 'Ks 9s 2d', 300)(7).kind).toBe('call'); expect(spot('8s 5s', 'Ks 9s 2d', 300)(8).kind).toBe('call');
    expect(spot('8s 5s', 'Ks 9s 2d', 600)(7).kind).toBe('call'); expect(spot('8s 5s', 'Ks 9s 2d', 600)(8).kind).toBe('fold');
  });
  it('silpnesnė pora ir vertės statymas', () => {
    const f = spot('8s 5d', 'Ks 8c 2d', 300); expect(f(8).kind).toBe('call'); expect(f(9).kind).toBe('fold'); expect(spot('Kh 5d', 'Ks 8c 2d', 300)(10).kind).toBe('call'); expect(spot('8s 5d', 'Ks 8c 2d', 200)(9).kind).toBe('call');
    const b = spot('Kh Qd', 'Ks 8c 2d', 0); expect(b(9).kind).toBe('check'); expect(b(10)).toEqual({ seat: 1, kind: 'raiseTo', to: 400 });
  });
  it('trumpa porinė imitacija: baigęs mokyklą lenkia naujoką, z > 3', () => {
    const r = serijos(99, 0, 240, [0, 10]), v = vidurkis(r.map((x) => x[1].net - x[0].net)); expect(v.bb100 / v.se).toBeGreaterThan(3);
    expect(serija(novice, 99, 7)).toEqual(r[7][0]);
  }, 60000);
  it('src/data/mokykla.json: pavidalas ir ta pati taisyklių versija', () => {
    expect(data.rules, 'taisyklės, botai ar variklis pasikeitė – paleisk node tools/mokykla.mjs').toBe(antspaudas());
    expect(data.bots).toEqual(BOTAI); expect(data.hands % (SERIJA * 6)).toBe(0); expect(data.hands).toBeGreaterThanOrEqual(100000); expect(Number.isInteger(data.seed)).toBe(true);
    expect(data.steps.map((s) => s.lesson)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const s of data.steps) { expect(s.se).toBeGreaterThan(0); for (const k of ['vpip', 'pfr', 'showdown'] as const) expect(s[k] > 0 && s[k] < 100).toBe(true); expect(s.pfr).toBeLessThanOrEqual(s.vpip); }
    expect(data.known.bb100 / data.known.se).toBeGreaterThan(5);
    expect(data.diff.bb100 / data.diff.se).toBeGreaterThan(5); expect(Math.abs(data.steps[10].bb100 - data.steps[0].bb100 - data.diff.bb100)).toBeLessThan(0.02);
  });
});
