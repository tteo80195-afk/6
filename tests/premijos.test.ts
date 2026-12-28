import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { round } from '../src/core/cli';
import { mathExport } from '../src/core/export';
import { ONE, SLOTS, slotById } from '../src/core/games/slots';
import { DEMO, DEMO_OF, DEMO_SEED, EVENTS, demoOf, falls, find, input, middle } from '../src/core/premijos';
import { FairStream, commit } from '../src/core/sg1';
import { Hmac } from '../src/core/sha256';
import DATA from '../src/data/automatai.json';

const N = 60_000, all = mathExport().automatai.zaidimai as Record<string, any>;
describe('premijos', () => {
  it('pavyzdžio sėkla vieša, kiekvienas pavyzdys tikrai duoda premiją ir yra vidurinis iš 101', () => {
    expect(DEMO_SEED).toBe(commit('Septyni kiemai: pavyzdys')); expect(Object.keys(DEMO)).toEqual(SLOTS.map((s) => s.id));
    for (const s of SLOTS) { const o = demoOf(s); expect(s.bonus.is(o), s.id).toBe(true); expect(o.steps.length).toBeGreaterThan(1); expect(middle(s, DEMO_OF, 1_000_000)!.nonce, s.id).toBe(DEMO[s.id]); expect((round('automatas', { slot: s.id, serverSeed: DEMO_SEED, clientSeed: s.id, nonce: DEMO[s.id] }) as any).multiplier).toBe(o.total / ONE); }
  }, 60_000);
  it('dažnis ekrane ir eksporte – tas pats skaičius', () => {
    for (const s of SLOTS) expect(all[s.id].premija).toEqual({ kas: s.bonus.name[0], tikimybe: s.bonus.p, vienasIs: 1 / s.bonus.p, tikslu: s.bonus.exact, pavyzdys: { serverSeed: DEMO_SEED, clientSeed: s.id, nonce: DEMO[s.id] } });
    for (const id of ['kalve', 'turgus'] as const) { expect(slotById(id).bonus.exact).toBe(false); expect(slotById(id).bonus.p).toBe(DATA[id].prem / DATA[id].rounds); expect(DATA[id].rounds).toBe(1e9); }
    for (const id of ['koriai', 'observatorija']) expect((slotById(id).extra.dalys as { dazni: number }).dazni).toBe(slotById(id).bonus.p);
  });
  it('dažnis sutampa su tikrais sukimais (iki 4,5 σ)', () => {
    for (const s of SLOTS) { const r = new FairStream(new Hmac('dažnis'), s.id, 0); let k = 0; for (let n = 0; n < N; n++) { r.reset(s.id, n); if (s.bonus.is(s.spin(r))) k++; } const p = s.bonus.p; expect(Math.abs(k / N - p) / Math.sqrt((p * (1 - p)) / N), `${s.id} ${k / N} ${p}`).toBeLessThan(4.5); }
  }, 60_000);
  it('paieška: įvykis tikras, kur jo nėra – aiški klaida', () => {
    for (const s of SLOTS) for (const e in EVENTS) {
      if (!EVENTS[e].has(s)) { expect(() => find(s, e, 10)).toThrow(/nėra/); continue; } const f = find(s, e, e === 'didžiausias' ? 3000 : 60_000)!, o = s.spin(new FairStream(DEMO_SEED, s.id, f.nonce)); expect(o).toEqual(f.o); expect(input(s, f).nonce).toBe(f.nonce);
      if (e === 'griūtys') expect(falls(o)).toBeGreaterThanOrEqual(6); if (e === 'pakartotinis') expect(o.steps.length).toBeGreaterThan(11); if (e === 'didžiausias') for (let n = 0; n < 3000; n += 7) expect(s.spin(new FairStream(DEMO_SEED, s.id, n)).total).toBeLessThanOrEqual(o.total);
    }
    expect(() => find(SLOTS[0], 'nesamas', 1)).toThrow(/nežinomas/); expect(find(slotById('observatorija'), 'premija', 3)).toBeNull();
  }, 60_000);
  it('įrankio išvestis pakartojama su raundas.mjs', () => {
    const out = execFileSync('node', ['tools/rasti.mjs', 'koriai', 'premija'], { encoding: 'utf8' }), j = JSON.parse(out.slice(0, out.indexOf('\n}') + 2)), cmd = out.match(/automatas '(.+)'/)![1];
    expect(JSON.parse(execFileSync('node', ['tools/raundas.mjs', 'automatas', cmd], { encoding: 'utf8' })).multiplier).toBe(j.daugiklis);
  }, 30_000);
});
