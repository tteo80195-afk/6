/** Dvikovos gylis: gyva galimybė, vietoje patikrinama bendra sėkla, turnyro tinklelis scenoje; nieko neuždengta 320–390 px. */
const slow = (p) => p.evaluate(() => { localStorage['sk:settings'] = JSON.stringify({ ...JSON.parse(localStorage['sk:settings']), fast: false }); });
const main = (p) => p.locator('.dv-dock .btn.main'), wide = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const over = (p) => p.waitForFunction(() => /Laimėjai|Laimi|Lygiosios/.test(document.querySelector('.dv-say strong')?.textContent ?? ''), null, { timeout: 20000 });
export default (it) => {
  it('dvikova gylis: galimybė keičiasi nuo pusės iki tikros baigties', async ({ p, go, ok, ls }) => {
    await go('dvikova/kauliukai'); await slow(p); await p.reload(); await p.waitForTimeout(400);
    await p.evaluate(() => { window.gal = []; new MutationObserver(() => { const b = document.querySelector('.chance'); if (b) { const t = b.textContent; if (gal.at(-1) !== t) gal.push(t); } }).observe(document.querySelector('main'), { subtree: true, childList: true, characterData: true }); });
    await main(p).click(); await over(p); const g = await p.evaluate(() => gal), h = (await ls('history'))[0];
    ok(g[0].startsWith('50'), 'pradžia ' + g[0]); ok(g.length >= 3, 'žingsniai ' + g.join(' | ')); ok(g.at(-1).startsWith(h.payout ? '100' : '0'), 'pabaiga ' + g.at(-1) + ' išmoka ' + h.payout);
  });
  it('dvikova gylis: bendra sėkla patikrinama vietoje', async ({ p, go, ok }) => {
    for (const g of ['moneta', 'minos', 'katilas', 'lenktynes']) {
      await go('dvikova/' + g); await p.waitForTimeout(2300); await p.locator('.locks summary').click(); const lock = await p.locator('.proof li ul').first().locator('code').allInnerTexts(); ok(lock.length > 1, g + ': užraktų ' + lock.length);
      await main(p).click(); await p.waitForFunction(() => /užraktai sutampa/.test(document.querySelector('.locks summary').textContent), null, { timeout: 20000 });
      ok((await p.locator('.proof li ul').first().locator('code').allInnerTexts()).join() === lock.join(), g + ': užraktai pasikeitė'); ok((await p.locator('.proof .bad').count()) === 0, g + ': neatitinka');
      await p.getByRole('button', { name: 'Perskaičiuoti' }).click(); ok(/Sutampa\./.test(await p.locator('.proof [role=status]').innerText()), g + ': neperskaičiuota');
      await p.getByRole('button', { name: /pakeistų/ }).click(); const c = await p.locator('.proof [role=status]').last().locator('code').allInnerTexts(); ok(c[0] !== c[1] && c[1] === lock[0], g + ': klastotė ' + c);
    }
  });
  it('dvikova gylis: tinklelis telpa ir parodo visus rezultatus', async ({ p, go, ok }) => {
    await p.setViewportSize({ width: 320, height: 640 }); await go('dvikova/turnyras'); await p.getByRole('button', { name: '16', exact: true }).click(); await main(p).click(); await p.waitForSelector('.bracket');
    const fit = () => p.evaluate(() => { const s = document.querySelector('.bracket'), b = s.getBoundingClientRect(); return [...s.querySelectorAll('li > span')].filter((e) => { const r = e.getBoundingClientRect(); return r.left < b.left - 1 || r.right > b.right + 1; }).length; });
    ok((await p.locator('.bracket li').count()) === 15, 'porų'); ok((await fit()) === 0 && (await wide(p)) <= 0, 'tinklelis išlenda'); ok((await p.locator('.bracket li.now > .me').count()) === 1, 'tavo pora nepažymėta'); ok(/botai/.test(await p.locator('.bracket').innerText()), 'botai nepaminėti');
    for (let i = 0; i < 4 && (await p.getByRole('button', { name: 'Žaisti dvikovą' }).count()); i++) { await main(p).click(); await p.waitForFunction(() => !document.querySelector('.dv-dock .btn.main').disabled, null, { timeout: 20000 }); }
    await p.waitForSelector('.bracket .champ b', { timeout: 8000 }); ok((await p.locator('.bracket .w').count()) === 15 && (await p.locator('.bracket .x').count()) === 15, 'ne visi rezultatai'); ok((await fit()) === 0 && (await wide(p)) <= 0, 'pabaiga išlenda'); const cut = await p.evaluate(() => { scrollTo(0, 0); return Math.round(Math.max(...[...document.querySelectorAll('.bracket li')].map((e) => e.getBoundingClientRect().bottom)) - document.querySelector('.dv-dock').getBoundingClientRect().top); }); ok(cut <= 1, 'tinklelis po juosta ' + cut);
    await p.getByRole('button', { name: 'Keisti sąlygas' }).click(); ok((await p.getByRole('button', { name: 'Dalyvauti' }).count()) === 1, 'nustatymai negrįžo');
  });
  for (const [w, h] of [[320, 640], [360, 640], [390, 664], [390, 844]]) it(`dvikova gylis ${w}×${h}: scena, eilutė ir juosta neužstoja viena kitos`, async ({ p, go, ok }) => {
    await p.setViewportSize({ width: w, height: h }); const bad = [], look = async (n, sel) => { const r = await p.evaluate((sel) => { const d = document.querySelector('.dv-dock').getBoundingClientRect().top; return [...document.querySelectorAll(sel)].filter((e) => { const b = e.getBoundingClientRect(); return b.height && b.bottom > d + 1; }).map((e) => (e.className.baseVal ?? e.className) + ' ' + Math.round(e.getBoundingClientRect().bottom - d)); }, sel); if (r.length) bad.push(n + ': ' + r.slice(0, 3).join(', ')); if ((await wide(p)) > 0) bad.push(n + ' išlenda'); };
    await go('dvikova/minos'); await look('minos prieš', '.half.a .t'); const row = await p.evaluate(() => { const d = document.querySelector('.dv-dock'), a = d.querySelector('.inp').getBoundingClientRect(), b = d.querySelector('.btn:not(.main)').getBoundingClientRect(); return a.top < b.bottom && b.top < a.bottom && a.width > 120; }); if (!row) bad.push('įnašas ir maršrutas atskirose eilutėse');
    await main(p).click(); await over(p); await look('minos po', '.half .t, .dv-say strong');
    await p.addInitScript(() => { Math.random = () => 0.99; }); await go('dvikova/katilas'); await p.reload(); await p.waitForTimeout(400); ok((await p.locator('.shares li').count()) === 7, 'ne 7 dalyviai'); await look('katilas', '.donut, .shares li'); await go('dvikova/lenktynes'); await look('lenktynės', '.lane'); ok(!bad.length, bad.join('; '));
  });
};
