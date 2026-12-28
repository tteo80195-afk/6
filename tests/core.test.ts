import { describe, expect, it } from 'vitest';
import { createHash, createHmac } from 'node:crypto';
import { Hmac, sha256Hex } from '../src/core/sha256';
import { FairStream, draw } from '../src/core/fair';
import { GAMES } from '../src/core/registry';
import { RISKS, ROWS, plinkoTable } from '../src/quick/plinko';
import { kenoP, kenoTable } from '../src/quick/keno';
import { SECTORS, crashFrom, diceMult, diceWins, hiloOption, hiloWins, minesMult, wheel } from '../src/quick/simple';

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
        expect(s.next()).toBe((d.readUInt32BE(k * 8) * 2 ** 20 + (d.readUInt32BE(k * 8 + 4) >>> 12)) / 2 ** 52);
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
    for (let i = 0; i < 500; i++) expect(new Set(draw(s, 40, 10)).size).toBe(10);
  });
});

describe('Greitųjų žaidimų matematika', () => {
  it('crash: P(≥m) tiksli bet kuriam tikslui', () => {
    for (const m of [1.01, 1.5, 2, 3.33, 10, 57.13]) {
      const u = 1 - 0.995 / m; // riba
      expect(crashFrom(u + 1e-9)).toBeGreaterThanOrEqual(m);
      expect(crashFrom(u - 1e-6)).toBeLessThan(m);
    }
  });
  it('plinko: visos 27 lentelės 99,3–99,7 %', () => {
    for (const r of ROWS) for (const k of RISKS) expect(Math.abs(plinkoTable(r, k).rtp - 0.995)).toBeLessThan(0.002);
  });
  it('keno: tikimybės sudeda 1, visos 30 lentelių 99,3–99,7 %', () => {
    for (let n = 1; n <= 10; n++) {
      let s = 0; for (let h = 0; h <= n; h++) s += kenoP(n, h);
      expect(s).toBeCloseTo(1, 12);
      for (const k of RISKS) expect(Math.abs(kenoTable(n, k).rtp - 0.995)).toBeLessThan(0.002);
    }
  });
  it('ratas: visi variantai lygiai 99,5 %', () => {
    for (const n of SECTORS) for (const risk of RISKS) expect(wheel.rtp({ n, risk })).toBeCloseTo(0.995, 10);
  });
  it('dice: daugiklis × tikimybė = 0,995', () => {
    for (const p of [{ mode: 'under', a: 3300, b: 0 }, { mode: 'over', a: 3300, b: 0 }, { mode: 'inside', a: 100, b: 499 }, { mode: 'outside', a: 100, b: 499 }] as const)
      expect((diceMult(p) * diceWins(p)) / 10000).toBeCloseTo(0.995, 12);
  });
  it('hi-lo: laiminčių rangų skaičius sutampa su taisykle', () => {
    for (let r = 0; r < 13; r++) for (const g of ['hi', 'lo'] as const) {
      let w = 0; for (let n = 0; n < 13; n++) if (hiloWins(r, g, n)) w++;
      expect(w).toBe(hiloOption(r, g).win);
      expect(w).toBeLessThan(13);
    }
  });
  it('mines: daugiklis atvirkščias išlikimo tikimybei', () => {
    expect(minesMult(3, 1)).toBeCloseTo(0.995 * 25 / 22, 12);
    expect(minesMult(24, 1)).toBeCloseTo(0.995 * 25, 12);
  });
  it('kiekvienas žaidimas: 200 tūkst. raundų neprieštarauja teorijai', () => {
    for (const g of GAMES) for (const c of g.configs) {
      const s = new FairStream('test', 'x', 0);
      let sum = 0, sq = 0; const n = 200000 / g.configs.length;
      for (let i = 0; i < n; i++) { s.reset('x', i); const m = g.mult(c.p, g.play(s, c.p)); sum += m; sq += m * m; }
      const mean = sum / n, se = Math.sqrt((sq / n - mean * mean) / n);
      expect(Math.abs(mean - g.rtp(c.p)), `${g.id} ${c.key}`).toBeLessThan(5 * se + 0.02);
    }
  }, 60000);
});
