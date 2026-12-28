const START = 100_000_000;
export default (it) => {
  it('automatai: visi šeši, 2,5 s tempas, praleidimas, balansas', async ({ p, go, ok, ls }) => {
    let n = 0, sum = 0;
    for (const id of ['gintaras', 'svente', 'kalve', 'turgus', 'koriai', 'observatorija']) {
      await go('bugnai/' + id); await p.waitForTimeout(100); const b = p.locator('.dock .btn.main');
      const t0 = Date.now(); await b.click(); await p.waitForTimeout(120); await b.click(); // antras paspaudimas praleidžia animaciją, o ne stato
      await p.waitForFunction((k) => JSON.parse(localStorage['sk:history'] ?? '[]').length === k, n + 1, { timeout: 6000 }); n++;
      await b.click(); await p.waitForTimeout(150); ok((await ls('history')).length === n && Object.keys(await ls('pending')).length === 0, id + ': pradėta per anksti'); await p.waitForTimeout(Math.max(0, 2600 - (Date.now() - t0)));
      const h = await ls('history'); sum = h.reduce((a, x) => a + x.payout - x.bet, 0); ok(await ls('balance') === START + sum, id + ' balansas');
    }
    ok(await p.locator('.facts dd').count() === 4, 'nėra dažnių');
  });
  it('automatas: perkrovus sukantis raundas įskaitomas', async ({ p, go, ok, ls }) => {
    await go('bugnai/gintaras'); await p.locator('.dock .btn.main').click(); await p.waitForTimeout(300); ok(Object.keys(await ls('pending')).length === 1, 'nėra laukiančio');
    await p.evaluate(() => { const x = JSON.parse(localStorage['sk:pending']); for (const k in x) x[k].due = Date.now(); localStorage['sk:pending'] = JSON.stringify(x); }); await p.reload(); await p.waitForTimeout(700);
    const h = await ls('history'); ok(h.length === 1 && await ls('balance') === START + h[0].payout - h[0].bet, 'neįskaityta');
  });
};
