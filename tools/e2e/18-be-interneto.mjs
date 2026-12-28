/** Po pirmo apsilankymo viskas veikia be ryšio; nauja versija pakeičia senąją iškart. */
export default (it) => {
  it('be interneto: visi 7 kiemai atsiveria ir juose sužaidžiamas raundas', async ({ p, go, ok, ctx }) => {
    await go('index'); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 });
    ok(await p.evaluate(() => Notification.permission) !== 'granted' && await p.locator('link[rel=manifest]').count() === 1, 'manifestas'); const man = await p.evaluate(async () => (await fetch('./manifestas.webmanifest')).json()); ok(man.icons.length === 3 && man.start_url === './index.html', 'manifesto turinys');
    await p.evaluate(() => { localStorage['sk:settings'] = JSON.stringify({ sound: false, volume: 0.5, theme: 'day', fast: true }); }); await ctx.setOffline(true);
    const n = () => p.evaluate(() => JSON.parse(localStorage['sk:history'] ?? '[]').length);
    for (const r of ['blyksnis/dice', 'skrynios/miskas', 'bugnai/turgus', 'aksomas/bakara', 'dvikova/kauliukai']) {
      await go(r); const was = await n(); if (r === 'aksomas/bakara') await p.locator('main button').filter({ hasText: /Bankininkas/ }).first().click(); await p.locator('main .btn.main').first().click(); for (let i = 0; i < 60 && (await n()) === was; i++) await p.waitForTimeout(200); ok((await n()) > was, r + ': raundas be ryšio neįvyko');
    }
    await go('stalas'); await p.locator('main .btn.main').first().click(); await p.waitForTimeout(800); ok(await p.locator('.stage').count(), 'pokerio stalas neatsivėrė');
    await go('lyga'); ok((await p.locator('main button').count()) > 10, 'lyga neatsivėrė');
    await go('index/tikrinti/sim/dice'); await p.getByRole('button', { name: "Simuliuoti" }).first().click(); await p.waitForTimeout(2500); ok(/ms|raund/.test(await p.locator("main").innerText()), "simuliacija"); ok(!(await p.locator('.toast').allInnerTexts()).join().includes('nepavyko'), 'simuliacija be ryšio');
    ok(await p.evaluate(() => document.fonts.check('16px "Hanken Grotesk Variable"')), 'šriftas'); await p.goto(new URL('tikrintojas.html', p.url()).href); ok((await p.title()).includes('tikrintojas'), 'tikrintojas');
    await ctx.setOffline(false);
  });
  it('be interneto: atnaujinta versija neužstringa', async ({ p, go, ok, ctx }) => {
    await go('blyksnis/dice'); await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 }); const old = await p.evaluate(() => caches.keys()); ok(old.length === 1, 'saugyklų ' + old);
    // Apsimetame, kad serveryje kita versija: pasikeitė puslapis ir sw.js
    await ctx.route('**/blyksnis.html', async (r) => { const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace('<body>', '<body data-nauja="1">') }); });
    await go('stalas'); await go('blyksnis/dice'); ok(await p.locator('body[data-nauja]').count(), 'rodoma sena puslapio versija');
  });
};
