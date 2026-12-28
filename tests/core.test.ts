import { describe, expect, it } from 'vitest';
import { createHash, createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { payout } from '../src/core/units';
import { Hmac, sha256Hex } from '../src/core/sha256';
import { FairStream, commit, pick } from '../src/core/sg1';
import { RTP_GAMES } from '../src/core/registry';
import { RISKS, ROWS, plinko, plinkoRtp } from '../src/core/games/plinko';
import { keno, kenoP, kenoRtp } from '../src/core/games/keno';
import { SECTORS, crashFrom, cardOf, diceMult, diceWins, hiloChain, hiloOption, hiloWins, minesField, minesMult, wheel, wheelSectors } from '../src/core/games/quick';

describe('SHA-256 / HMAC sutampa su node:crypto', () => {
  it('įvairaus ilgio pranešimai', () => {
    for (let n = 0; n < 300; n++) {
      const s = 'ąž9' + 'x'.repeat(n);
      expect(sha256Hex(s)).toBe(createHash('sha256').update(s).digest('hex'));
      const key = 'k'.repeat(n % 130);
      expect(new Hmac(key).hex(s)).toBe(createHmac('sha256', key).update(s).digest('hex'));
    }
  });
  it('ASCII kelias ir pakartotinis naudojimas', () => {
    const h = new Hmac('raktas');
    for (const m of ['a', 'b'.repeat(55), 'c'.repeat(56), 'd'.repeat(119), 'e'.repeat(256), 'f'.repeat(257)])
      expect(h.hex(m)).toBe(createHmac('sha256', 'raktas').update(m).digest('hex'));
  });
});

describe('Sąžiningas srautas', () => {
  it('skaičiai atkuriami iš viešos formulės', () => {
    const s = new FairStream('serveris', 'klientas', 7);
    for (let b = 0; b < 3; b++) {
      const d = createHmac('sha256', 'serveris').update(`klientas:7:${b}`).digest();
      for (let k = 0; k < 4; k++)
        expect(s.next()).toBe(((d.readUInt32BE(k * 8) >>> 5) * 2 ** 26 + (d.readUInt32BE(k * 8 + 4) >>> 6)) / 2 ** 53);
    }
  });
  it('tolygus: chi kvadratas 100 krepšių', () => {
    const bins = Array(100).fill(0), n = 200000, s = new FairStream('a', 'b', 1);
    for (let i = 0; i < n; i++) bins[Math.floor(s.next() * 100)]++;
    const chi = bins.reduce((a, x) => a + (x - n / 100) ** 2 / (n / 100), 0);
    expect(chi).toBeLessThan(150);
  });
  it('traukimas be pasikartojimų', () => {
    const s = new FairStream('a', 'b', 2);
    for (let i = 0; i < 500; i++) expect(new Set(pick(s, 40, 10)).size).toBe(10);
  });
});

describe('SG1 vektoriai (nepriklausomas etalonas)', () => {
  const V = JSON.parse(readFileSync('tests/vektoriai/sg1-vektoriai.json', 'utf8'));
  const at = (v: any) => new FairStream(v.serverSeed, v.clientSeed, v.nonce);
  it(`visi ${V.length} įrašų sutampa bitas į bitą`, () => {
    expect(V.length).toBe(12);
    for (const v of V) {
      expect(commit(v.serverSeed)).toBe(v.commit);
      let r = at(v); for (const f of v.floats) expect(r.next()).toBe(Number(f));
      expect(Math.floor(at(v).next() * 10000) / 100).toBe(v.dice);
      expect(crashFrom(at(v).next())).toBe(v.limbo_crash);
      expect(minesField(at(v), 3)).toEqual(v.mines_3);
      expect(minesField(at(v), 24)).toEqual(v.mines_24);
      for (const rows of ROWS) expect(plinko.play(at(v), { rows, risk: 'low' }).bin).toBe(v.plinko_bin[rows]);
      r = at(v); expect(v.hilo_cards.map(() => cardOf(r.next()))).toEqual(v.hilo_cards);
      expect(keno.play(at(v), { picks: [1], risk: 'low' }).draw).toEqual(v.keno_draw);
      for (const n of SECTORS) expect(wheel.play(at(v), { n, risk: 'low' }).i).toBe(v.wheel_index[n]);
      expect(pick(at(v), 52, 52)).toEqual(v.shuffle52);
    }
  });
});

describe('Išmokos sveikaisiais vienetais', () => {
  it('sutampa su BigInt ir niekada nesuapvalina į viršų', () => {
    const s = new FairStream('a', 'b', 3);
    for (let i = 0; i < 20000; i++) {
      const stake = Math.floor(s.next() ** 3 * 1e12), m = Math.floor(s.next() ** 5 * 1e10) / 1e4;
      expect(payout(stake, m)).toBe(Number((BigInt(stake) * BigInt(Math.round(m * 1e4))) / 10000n));
    }
  });
});

describe('Greitųjų žaidimų matematika', () => {
  it('crash: P(≥m) tiksli bet kuriam tikslui', () => {
    for (const m of [1.01, 1.5, 2, 3.33, 10, 57.13]) {
      const u = 1 - 0.99 / m;
      expect(crashFrom(u + 1e-9)).toBeGreaterThanOrEqual(m);
      expect(crashFrom(u - 1e-6)).toBeLessThan(m);
    }
  });
  it('lentelės: perskaičiuotas RTP sutampa su duomenyse nurodytu', () => {
    const T = JSON.parse(readFileSync('tests/vektoriai/lenteles-greitieji.json', 'utf8'));
    for (const r of ROWS) for (const k of RISKS) expect(plinkoRtp(r, k)).toBeCloseTo(T.plinko[`${r}_${k}`].rtp, 5);
    for (let n = 1; n <= 10; n++) for (const k of RISKS) expect(kenoRtp(n, k)).toBeCloseTo(T.keno[`${n}_${k}`].rtp, 5);
    for (const n of SECTORS) for (const risk of RISKS) { expect(wheelSectors(n, risk).length).toBe(n); expect(Math.abs(wheel.rtp({ n, risk }) - 0.99)).toBeLessThan(0.002); }
  });
  it('keno tikimybės sudeda 1', () => { for (let n = 1; n <= 10; n++) { let s = 0; for (let h = 0; h <= n; h++) s += kenoP(n, h); expect(s).toBeCloseTo(1, 12); } });
  it('tikrinimo taškai', () => {
    expect(minesMult(3, 1)).toBe(1.125); expect(minesMult(3, 5)).toBe(1.9973); expect(minesMult(24, 1)).toBe(24.75);
    expect(diceMult({ mode: 'under', a: 4950, b: 0 })).toBe(2);
    expect(hiloChain([12])).toBe(Math.floor((9900 * 13) / 12) / 10000);
  });
  it('dice: daugiklis × tikimybė ≤ 0,99 ir netoli jo', () => {
    for (let a = 100; a <= 9800; a += 37) { const p = { mode: 'under', a, b: 0 } as const, r = (diceMult(p) * diceWins(p)) / 10000; expect(r).toBeLessThanOrEqual(0.99 + 1e-12); expect(r).toBeGreaterThan(0.9899); }
  });
  it('hi-lo: laiminčių rangų skaičius sutampa su taisykle', () => {
    for (let r = 0; r < 13; r++) for (const g of ['hi', 'lo'] as const) {
      let w = 0; for (let n = 0; n < 13; n++) if (hiloWins(r, g, n)) w++;
      expect(w).toBe(hiloOption(r, g).win);
      expect(w).toBeLessThan(13);
    }
  });
  it('kiekvienas žaidimas: 200 tūkst. raundų neprieštarauja teorijai', () => {
    for (const g of RTP_GAMES) for (const c of g.configs) {
      const s = new FairStream('test', 'x', 0);
      let sum = 0, sq = 0; const n = 200000 / g.configs.length;
      for (let i = 0; i < n; i++) { s.reset('x', i); const m = g.mult(c.p, g.play(s, c.p)); sum += m; sq += m * m; }
      const mean = sum / n, se = Math.sqrt((sq / n - mean * mean) / n);
      expect(Math.abs(mean - g.rtp(c.p)), `${g.id} ${c.key}`).toBeLessThan(5 * se + 0.02);
    }
  }, 60000);
});
