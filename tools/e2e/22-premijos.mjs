import { createHash } from 'node:crypto';
import { load } from '../bundle.mjs';
// Laikas puslapyje ir taip skaičiuojamas kas sekundę, todėl lyginama viskas, išskyrus laikrodžius
const SNAP = () => { const o = {}; for (const k of Object.keys(localStorage).sort()) { const v = JSON.parse(localStorage[k]); if (k === 'sk:limits') delete v.dayMs; if (k === 'sk:session') delete v.last; o[k] = v; } return JSON.stringify(o); };
export default (it) => {
  it('automatų premijos pavyzdys: balansas, istorija, statistika, sėklos ir ribos nepaliesti', async ({ p, go, ok }) => {
    // Kiekvienas rašymas į saugyklą sekamas: net ir laikinai negali keistis niekas, išskyrus laikrodžius
    await p.addInitScript(() => { window.__w = []; const f = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { const strip = (x) => { try { const o = JSON.parse(x); delete o.dayMs; delete o.last; return JSON.stringify(o); } catch { return x; } }; if (strip(this.getItem(k)) !== strip(v)) window.__w.push(k); return f.call(this, k, v); }; });
    for (const id of ['gintaras', 'svente', 'kalve', 'turgus', 'koriai', 'observatorija']) {
      await go('bugnai/' + id); await p.waitForTimeout(1100); const before = await p.evaluate(SNAP), bal = await p.locator('.bal strong').innerText(); await p.evaluate(() => { window.__w = []; });
      ok(/1 iš \d/.test(await p.locator('.bonus').innerText()), id + ': nėra dažnio');
      await p.getByRole('button', { name: 'Parodyti premiją' }).click(); ok(await p.locator('.cab .ex').innerText() === 'pavyzdys', id + ': nepažymėta');
      ok(await p.locator('.dock .btn.main').count() === 0 && await p.locator('.dock .inp').count() === 0 && await p.getByRole('button', { name: 'Parodyti premiją' }).isDisabled(), id + ': galima statyti');
      await p.keyboard.press('Tab'); await p.locator('body').click({ position: { x: 3, y: 3 } }); await p.keyboard.press(' '); // tarpo klavišas pavyzdžio metu nestato
      await p.getByRole('button', { name: 'Baigti pavyzdį' }).waitFor({ timeout: 45_000 }); ok(await p.locator('.cab .ex').count() === 1, id + ': žymė dingo anksčiau laiko');
      const say = await p.locator('.cab-say').innerText(); ok(/×[\d,]+/.test(say) && /(sukimų|Griūčių|Kartojimų): \d+ · iš 100 grįžtų/.test(say), id + ': ' + say);
      await p.getByRole('button', { name: 'Baigti pavyzdį' }).click(); await p.locator('.dock .btn.main').waitFor(); ok(await p.locator('.cab .ex').count() === 0, id + ': žymė liko');
      ok(await p.evaluate(SNAP) === before && await p.locator('.bal strong').innerText() === bal, id + ': saugykla pasikeitė'); const w = await p.evaluate(() => window.__w); ok(!w.length, id + ': rašyta ' + w);
    }
  });
  it('automatų premijos pavyzdį galima sustabdyti, po jo sukama tikrai', async ({ p, go, ok, ls }) => {
    await go('bugnai/observatorija'); await p.getByRole('button', { name: 'Parodyti premiją' }).click(); await p.waitForTimeout(500); const t = Date.now(); await p.getByRole('button', { name: 'Sustabdyti pavyzdį' }).click(); await p.locator('.dock .btn.main').waitFor({ timeout: 1000 }); ok(Date.now() - t < 900, 'stabdo lėtai');
    ok(await p.locator('.cab .ex').count() === 0 && !(await ls('history'))?.length, 'liko pavyzdys'); await p.locator('.dock .btn.main').click(); await p.waitForTimeout(120); await p.locator('.dock .btn.main').click(); await p.waitForTimeout(300); ok((await ls('history')).length === 1, 'nesuko');
  });
  it('automatų premija mažesnė už statymą: suvestinė be šventimo', async ({ p, go, ok, ls }) => {
    const { slotById, ONE } = await load('src/core/games/slots.ts'), { FairStream } = await load('src/core/sg1.ts'), { DEMO_SEED } = await load('src/core/premijos.ts'), s = slotById('svente'); let n = 0; for (; ; n++) { const o = s.spin(new FairStream(DEMO_SEED, 'svente', n)); if (s.bonus.is(o) && o.total < 3 * ONE) break; }
    const H = (x) => createHash('sha256').update(x).digest('hex'), set = async (id, nonce) => { await go('index'); await p.evaluate((v) => { localStorage['sk:seeds'] = v; }, JSON.stringify({ server: DEMO_SEED, hash: H(DEMO_SEED), next: H('a'), nextHash: H(H('a')), client: id, nonce, from: 0, revealed: [] })); await go('bugnai/' + id); };
    const g = slotById('gintaras'); let k = 0; for (; ; k++) { const o = g.spin(new FairStream(DEMO_SEED, 'gintaras', k)); if (g.bonus.is(o) && o.total > 0 && o.total < ONE) break; }
    for (const [id, nonce] of [['gintaras', k], ['svente', n]]) { await set(id, nonce); const b = p.locator('.dock .btn.main'); await b.click(); await p.waitForTimeout(150); await b.click(); await p.waitForTimeout(400); const h = (await ls('history'))[0], say = await p.locator('.cab-say').innerText(); ok(h.seed.nonce === nonce, 'ne ta sėkla'); ok(/(Kartojimų: 1|Nemokamų sukimų: \d+) · iš viso ×[\d,]+ statymo/.test(say), say); ok((await p.locator('.cab-say .plus').count() === 1) === (h.payout > h.bet), 'spalva'); }
  });
};
