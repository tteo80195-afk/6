/** Strategijų laboratorija, paskutinių raundų tikrinimas ir rankos atkūrimas po žingsnį. */
export default (it) => {
  it('laboratorija: dvigubinimas, visos sistemos, balansas nekinta', async ({ p, go, ok, ls }) => {
    await go('laboratorija'); const before = await p.evaluate(() => JSON.stringify([localStorage['sk:balance'], localStorage['sk:history'], localStorage['sk:stats'], localStorage['sk:seeds']])); const f = (n) => p.getByLabel(n, { exact: true });
    await f('Tikslas').fill('128'); await f('Tikslas').press('Tab'); await p.locator('.laborat .btn.main').click(); await p.waitForSelector('.lb-sum'); const ruin = parseFloat((await p.locator('.lb-sum dd').first().innerText()).replace(',', '.')); ok(Math.abs(ruin - 0.9416) < 0.2, 'bankrotas ' + ruin);
    await p.waitForFunction(() => !document.querySelector('tbody').innerText.includes('…'), null, { timeout: 20000 }); const rows = await p.locator('tbody tr').allInnerTexts(); ok(rows.length === 5, 'eilučių ' + rows.length); ok(!/NaN|undefined/.test(await p.locator('main').innerText()), 'NaN');
    ok(before === await p.evaluate(() => JSON.stringify([localStorage['sk:balance'], localStorage['sk:history'], localStorage['sk:stats'], localStorage['sk:seeds']])), 'pakeista saugykla');
    await p.locator('.laborat select').nth(1).selectOption('sava'); ok(await p.locator('.lb-rule').count() === 2, 'savos taisyklės nėra'); await p.locator('.laborat .btn.main').click(); await p.waitForSelector('.lb-sum'); await f('Tikslas').fill('5'); await f('Tikslas').press('Tab'); await p.locator('.laborat .btn.main').click(); ok(await p.locator('.toast').count() === 1, 'neįspėta');
  });
  it('tikrinti: paskutinis raundas vienu paspaudimu', async ({ p, go, ok }) => {
    await go('index/tikrinti'); ok(/Sužaisk bent vieną/.test(await p.locator('main').innerText()), 'tuščio sąrašo tekstas'); await go('blyksnis/dice'); await p.locator('main .btn.main').click(); await p.waitForTimeout(1500);
    await go('index/tikrinti'); await p.locator('.latest .btn').first().click(); await p.waitForTimeout(300); ok(/Sutampa/.test(await p.locator('main').innerText()), 'nepatikrinta');
  });
  it('rankos atkūrimas: kiekvienas žingsnis nuo pabaigos iki pradžios', async ({ p, go, ok }) => {
    await go('stalas'); await p.getByRole('button', { name: 'Sėsti prie stalo' }).click(); for (let i = 0; i < 120 && !await p.evaluate(() => JSON.parse(localStorage['sk:pokerhist'] ?? '[]').length); i++) { const b = p.locator('.mainacts .btn.call'); if (await b.count()) await b.click().catch(() => {}); await p.waitForTimeout(250); }
    const back = p.locator('.replay').getByRole('button', { name: 'Atgal' }); await back.waitFor(); let n = 0; while (await back.first().isEnabled()) { await back.first().click(); n++; await p.waitForTimeout(30); } ok(n > 1, 'žingsnių ' + n); ok(await p.locator('.replay').count() === 1, 'atkūrimas dingo');
  });
};
