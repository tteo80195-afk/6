import { describe, expect, it } from 'vitest';
import { CUP_PAYS, DUEL_DEFS, DV_GAMES, cupPrizes, cupPlace, cupPrize, jointSeed, katilas, lenktynes, turnyras, type CupGame, type DuelId } from '../src/core/games/dvikovos';
import { CHIPS, IDLE_MS, REVEAL_MS, join, leave, lock, newRoom, open, setup, tick, viewOf, type Room } from '../src/core/kambarys';
import { FairStream, commit, randomHex } from '../src/core/sg1';
import { sha256Hex } from '../src/core/sha256';

describe('dvikovos: namų dalis 0', () => {
  it('bendra sėkla = SHA256(s_1|s_2)', () => { const a = 'a'.repeat(64), b = 'b'.repeat(64); expect(jointSeed([a, b])).toBe(sha256Hex(a + '|' + b)); expect(jointSeed([b, a])).not.toBe(jointSeed([a, b])); });
  it('išmokų suma visada lygi įnašams', () => {
    const r = new FairStream('t', 'dv', 0);
    for (const g of Object.keys(DUEL_DEFS) as DuelId[]) for (let k = 0; k < 4000; k++) { r.reset('dv' + g, k); const o = DUEL_DEFS[g].play(r, {}) as any, m = DUEL_DEFS[g].mult({}, o); expect(m).toBe(o.win < 0 ? 1 : o.win ? 0 : 2); if (g === 'minos') expect(new Set(o.routes[0]).size).toBe(10); }
    for (let k = 0; k < 3000; k++) { r.reset('k', k); const p = { stakes: [12345, 777, 90001] }, o = katilas.play(r, p); expect(katilas.pay!(p, o)).toBe(o.win ? 0 : 103123); expect(o.ticket).toBeLessThan(103123); const x = lenktynes.play(r, { n: 5 }), e = x.steps.at(-1)!; expect(e.filter((v, i) => i !== x.win && v >= e[x.win]).length).toBe(0); }
  });
  it('turnyras: išdalijama lygiai tiek, kiek sumokėta, bet kokiam įnašui', () => {
    const r = new FairStream('t', 'cup', 0);
    for (const n of [4, 8, 16]) for (const fee of [1, 7, 33333, 100_000, 99_999_999]) { expect(cupPrizes(n, fee).reduce((a, b) => a + b, 0)).toBe(n * fee); expect(CUP_PAYS[n].reduce((a, b) => a + b, 0)).toBe(100);
      for (let k = 0; k < 40; k++) { r.reset('c' + n + fee, k); const p = { n, game: ['moneta', 'kauliukai', 'kortos'][k % 3] as CupGame, fee }, o = turnyras.play(r, p); expect(o.rounds.flat().length).toBe(n - 1); expect(Array.from({ length: n }, (_, i) => cupPrize(p, cupPlace(o.rounds, i))).reduce((a, b) => a + b, 0)).toBe(n * fee); expect(o.rounds.every((x) => x[0].a === 0 || !x.some((m) => m.b === 0))).toBe(true); } }
  });
  it('visi žaidimai atkuriami iš tos pačios sėklos', () => { for (const g of DV_GAMES) for (const c of g.configs) { const f = () => g.play(new FairStream('x', 'y', 7), c.p as never); expect(f()).toEqual(f()); } });
});

describe('kambarys', () => {
  const T = [randomHex(32), randomHex(32), randomHex(32)], want = (r: Room) => `${r.nr}/${r.game}/${r.stake}`;
  const two = () => { const r = newRoom('ABCDE'); join(r, 'Ona', T[0], 0); join(r, 'Jonas', T[1], 0); return r; };
  const locked = () => { const r = two(), s = [randomHex(32), randomHex(32)]; expect(lock(r, 0, commit(s[0]), null, want(r), 0)).toBeNull(); expect(lock(r, 1, commit(s[1]), null, want(r), 0)).toBeNull(); return { r, s }; };
  const sum = (r: Room) => r.seats.reduce((a, s) => a + (s?.chips ?? 0), 0) + (r.phase === 'atskleidimas' ? r.stake * 2 : 0);
  it('raundas iki galo, sėkla iš abiejų skaičių, suma pastovi', () => { const { r, s } = locked(); expect(sum(r)).toBe(2 * CHIPS); expect(viewOf(r, 1, 0).opened).toEqual([false, false]); open(r, 0, s[0]); expect(JSON.stringify(viewOf(r, 1, 0))).not.toContain(s[0]); open(r, 1, s[1]); expect(r.last!.seed).toBe(jointSeed(s)); expect(sum(r)).toBe(2 * CHIPS); expect(r.nr).toBe(2); expect(JSON.stringify(viewOf(r, 0, 0))).not.toContain(T[1]); });
  it('dingęs po užrakinimo pralaimi po 10 s', () => { const { r, s } = locked(); open(r, 0, s[0]); leave(r, 1, 100); expect(tick(r, REVEAL_MS - 1)).toBe(false); expect(tick(r, REVEAL_MS)).toBe(true); expect(r.last!.win).toBe(0); expect(r.last!.why).toBe('neatskleide'); expect(r.seats[0]!.chips).toBe(CHIPS + r.last!.stake); });
  it('abu dingę – statymai grąžinami, vėliau vietos atlaisvinamos', () => { const { r } = locked(); leave(r, 0, 5); leave(r, 1, 5); tick(r, REVEAL_MS); expect(r.last!.why).toBe('nutraukta'); expect(r.seats.map((s) => s!.chips)).toEqual([CHIPS, CHIPS]); tick(r, IDLE_MS + 5); expect(r.seats).toEqual([null, null]); });
  it('tas pats vardas neįleidžiamas, tas pats raktas grįžta į vietą, trečias netelpa', () => { const r = two(); expect(join(newRoom('A'.repeat(5)), '', T[0], 0)).toEqual({ error: 'vardas' }); expect(join(r, 'ona', T[2], 0)).toEqual({ error: 'vardas-uzimtas' }); expect(join(r, 'Petras', T[2], 0)).toEqual({ error: 'pilnas' }); leave(r, 0, 1); expect(join(r, 'Ona', T[0], 2)).toEqual({ seat: 0 }); expect(r.seats[0]!.on).toBe(true); });
  it('pakeistas skaičius – pralaimi, raundas pažymimas', () => { const { r, s } = locked(); open(r, 0, s[0]); expect(open(r, 1, randomHex(32))).toBe('pakeistas'); expect(r.last).toMatchObject({ win: 0, why: 'pakeistas', bad: [1] }); expect(sum(r)).toBe(2 * CHIPS); });
  it('daugiau nei turi statyti negalima, blogi duomenys nepriimami', () => { const r = two(); expect(setup(r, 'moneta', CHIPS + 1)).toBe('per-daug'); for (const x of [0, -5, 1.5, NaN, '50', null]) expect(setup(r, 'moneta', x)).toBe('statymas'); expect(setup(r, 'constructor', 5)).toBe('zaidimas'); expect(lock(r, 0, 'x', null, want(r), 0)).toBe('maisa'); expect(lock(r, 0, commit('a'), null, '1/moneta/999', 0)).toBe('pasikeite'); setup(r, 'minos', 10); expect(lock(r, 0, commit('a'), [1, 1, 2], want(r), 0)).toBe('marsrutas'); expect(lock(r, 0, commit('a'), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], want(r), 0)).toBeNull(); expect(lock(r, 1, commit('a'), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], want(r), 0)).toBe('maisa'); expect(setup(r, 'moneta', 5)).toBe('raundas-vyksta'); });
  it('5000 raundų: žetonų suma nekinta, abiejų galimybės vienodos', () => { const r = two(); let w = 0; const f = new FairStream('sek', 'k', 0); const hex = () => sha256Hex('x' + f.next()); for (let k = 0; k < 5000; k++) { if (r.seats.some((s) => s!.chips < 50)) r.seats.forEach((s) => (s!.chips = CHIPS)); r.stake = 50; const s = [hex(), hex()]; lock(r, 0, commit(s[0]), null, want(r), k); lock(r, 1, commit(s[1]), null, want(r), k); open(r, 1, s[1]); open(r, 0, s[0]); w += r.last!.win; if (sum(r) !== 2 * CHIPS) throw new Error('suma'); } expect(Math.abs(w - 2500)).toBeLessThan(3 * Math.sqrt(1250)); });
});
