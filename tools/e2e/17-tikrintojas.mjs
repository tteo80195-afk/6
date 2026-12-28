import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
/** Tikri raundai iš žaidimų → „Kopijuoti įrašą“ → atskiras failas iš disko be tinklo. */
export default (it) => {
  it('tikrintojas iš disko be tinklo: tikri raundai sutampa, pakeistas įrašas pastebimas', async ({ p, go, ok }) => {
    const n = () => p.evaluate(() => JSON.parse(localStorage['sk:history'] ?? '[]').length);
    const press = async (r, f) => { await go(r); await p.waitForTimeout(800); const was = await n(); await f(); for (let i = 0; i < 80 && (await n()) === was; i++) await p.waitForTimeout(200); };
    await go('blyksnis/dice'); await p.evaluate(() => { localStorage['sk:settings'] = JSON.stringify({ sound: false, volume: 0.5, theme: 'day', fast: true }); }); await p.reload();
    const main = () => p.locator('main .btn.main').first();
    await press('blyksnis/dice', () => main().click());
    await press('blyksnis/mines', async () => { await main().click(); await p.locator('.sea button').first().click(); await p.waitForTimeout(150); const b = p.getByRole('button', { name: /^Atsiimti/ }); if (await b.count() && await b.first().isEnabled()) await b.first().click(); });
    await press('blyksnis/hilo', async () => { await main().click(); await p.locator('.hl-opt').first().click(); await p.waitForTimeout(500); const b = p.getByRole('button', { name: /^Atsiimti/ }); if (await b.count() && await b.first().isEnabled()) await b.first().click(); });
    await press('blyksnis/crash', async () => { await main().click(); await p.waitForTimeout(700); const b = p.getByRole('button', { name: 'Sustoti' }); if (await b.count()) await b.click().catch(() => {}); }); await press('bugnai/turgus', () => main().click()); await press('skrynios/miskas', () => main().click());
    await press('aksomas/blackjack', async () => { await main().click(); for (let i = 0; i < 8; i++) { await p.waitForTimeout(400); const s = p.getByRole('button', { name: /^(Stovėti|Nedrausti|Ne, )/ }).first(); if (!(await s.count()) || !(await s.isEnabled())) break; await s.click(); } });
    await press('dvikova/kauliukai', () => main().click());
    await p.waitForTimeout(1500);
    await go('index/tikrinti'); await p.getByRole('button', { name: 'Atskleisti serverio sėklą' }).click(); await p.waitForTimeout(150);
    const all = await p.evaluate(() => JSON.parse(localStorage['sk:history']).map((r) => ({ id: r.id, game: r.game }))); ok(new Set(all.map((x) => x.game)).size >= 7, 'per mažai raundų: ' + all.map((x) => x.game));
    const recs = []; await p.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__t = t; } }, configurable: true }); });
    for (const x of all) { await p.evaluate((id) => { location.hash = '#/tikrinti/' + id; }, x.id); await p.waitForTimeout(150); await p.getByRole('button', { name: 'Kopijuoti įrašą' }).click(); await p.waitForTimeout(50); recs.push(await p.evaluate(() => window.__t)); }
    ok(new Set(recs).size === all.length, 'nukopijuoti ne visi įrašai');
    const q = await p.context().newPage(), out = []; await q.context().setOffline(true); q.on('request', (r) => { if (!r.url().startsWith('file:')) out.push(r.url()); }); const errs = []; q.on('pageerror', (e) => errs.push(e.message));
    await q.goto(pathToFileURL(resolve('dist/tikrintojas.html')).href);
    for (const r of recs) { await q.fill('#irasas', r); await q.waitForSelector('.isvada'); await q.waitForTimeout(60); const s = await q.locator('.isvada').innerText(); ok(s.startsWith('Sutampa'), JSON.parse(r).game + ': ' + s + ' ' + r); }
    const f = JSON.parse(recs[0]); f.payout += 1; await q.fill('#irasas', JSON.stringify(f)); await q.waitForTimeout(150); ok((await q.locator('.isvada').innerText()).startsWith('Nesutampa'), 'pakeista išmoka nepastebėta');
    await q.click('#kalba'); await q.click('#pavyzdys'); await q.waitForTimeout(100); ok((await q.locator('.isvada').innerText()).startsWith('It matches'), 'pavyzdys EN'); ok(!out.length && !errs.length, out.concat(errs).join()); await q.context().setOffline(false); await q.close();
  });
};
