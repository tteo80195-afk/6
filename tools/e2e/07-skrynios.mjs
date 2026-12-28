const START = 100_000_000;
export default (it) => {
  it('skrynia: 3 iš karto, suma, perkrovimas sukantis', async ({ p, go, ok, ls }) => {
    await go('skrynios/teatras'); ok(await p.locator('.odds li').count() === 7, 'šansai nematomi');
    await p.locator('.dock .seg button').nth(2).click(); await p.locator('.dock .btn.main').click();
    ok(await ls('balance') === START - 300_000, 'nenuskaityta 30'); await p.waitForTimeout(5200);
    let h = (await ls('history')).filter((x) => x.game === 'skrynia'); ok(h.length === 3, 'raundų ' + h.length);
    ok(await ls('balance') === START - 300_000 + h.reduce((s, x) => s + x.payout, 0), 'balansas');
    // Juosta sustoja ant to radinio, kuris įrašytas istorijoje
    const names = await p.locator('.o-say strong').innerText(); ok(h.slice().reverse().every((x) => names.includes(x.text[0].split(': ')[1].split(', vertė')[0])), 'rodomas kitas radinys');
    const mid = await p.locator('.reel').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(), t = e.querySelector('.hit').getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - t.left - t.width / 2); })); ok(mid.every((x) => x < 2), 'juosta ne centre ' + mid);
    await p.locator('.dock .btn.main').click(); await p.waitForTimeout(400); await p.reload(); await p.waitForTimeout(9200);
    h = (await ls('history')).filter((x) => x.game === 'skrynia'); ok(h.length === 6, 'po perkrovimo ' + h.length); ok(await ls('balance') === START - 600_000 + h.reduce((s, x) => s + x.payout, 0), 'balansas po perkrovimo');
  });
  it('skrynių dvikova: 4 dalyviai, bankas laimėtojui, antras paspaudimas neveikia', async ({ p, go, ok, ls }) => {
    await go('skrynios/dvikova'); await p.locator('.dock .seg button').nth(2).click(); await p.locator('.pick button').first().click(); ok(await p.locator('.queue li').count() === 4, 'eilė');
    await p.locator('.dock .btn.main').dblclick(); ok(await ls('balance') === START - 120_000, 'kaina'); await p.waitForTimeout(13500);
    const h = (await ls('history')).filter((x) => x.game === 'skryniu-dvikova'); ok(h.length === 1, 'dvikovų ' + h.length); ok(await ls('balance') === START - 120_000 + h[0].payout, 'balansas');
    const sums = (await p.locator('.side .sum').allInnerTexts()).map((x) => +x.replace(/\s/g, '').replace(',', '.')), won = await p.locator('.side.won').count();
    ok(won >= 1 && Math.abs(Math.max(...sums) - Math.max(...(await p.locator('.side.won .sum').allInnerTexts()).map((x) => +x.replace(/\s/g, '').replace(',', '.')))) < 0.001, 'ne tas laimėtojas');
    ok(h[0].payout === 0 || Math.abs(h[0].payout * won - sums.reduce((a, b) => a + b, 0) * 1e4) < 400, 'bankas');
  });
};
