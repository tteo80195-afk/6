const START = 100_000_000;
export default (it) => {
  it('blackjack: 6 rankos pagal patarėją, perkrovimas, balansas ir atkūrimas', async ({ p, go, ok, ls }) => {
    await go('aksomas/blackjack');
    for (let r = 0; r < 6; r++) {
      await p.waitForTimeout(1000); await p.locator('.first .btn.main').first().click(); await p.waitForTimeout(150);
      for (let i = 0; i < 14 && (await ls('active')).blackjack; i++) {
        if (r === 1 && i === 0) { const a = JSON.stringify((await ls('active')).blackjack), sum = await p.locator('.sum').last().innerText(); await p.reload(); await p.waitForTimeout(350); ok(JSON.stringify((await ls('active')).blackjack) === a && (await p.locator('.sum').last().innerText()) === sum, 'po perkrovimo kita ranka'); }
        if (!(await p.locator('.acts').count())) { await p.waitForTimeout(60); continue; }
        await p.locator('.acts .ask').click(); await p.locator('.acts .hinted').click(); await p.waitForTimeout(150);
      }
      await p.waitForTimeout(200);
    }
    const h = await ls('history'); ok(h.length === 6, 'raundų ' + h.length);
    ok(await ls('balance') === START + h.reduce((s, r) => s + r.payout - r.bet, 0), 'balansas');
    const sk = await ls('bjskill'); ok(sk === null || sk.n === sk.good, 'patarėjas nesutampa su strategija');
    await go('index/tikrinti'); await p.getByRole('button', { name: /Atskleisti serverio/ }).click();
    for (const r of h) { await go('index/tikrinti/' + r.id); ok((await p.locator('main').innerText()).includes('Baigtis: ' + r.text[0].replace(/(\d)\.(?=\d)/g, '$1,')), 'neatkurta ' + r.text[0]); }
  });
  it('blackjack: sėklos keisti raundo metu neleidžiama', async ({ p, go, ok, ls }) => {
    await go('aksomas/blackjack');
    for (let i = 0; i < 8 && !(await ls('active')).blackjack; i++) { await p.locator('.first .btn.main').first().click(); await p.waitForTimeout(1100); }
    const a = await ls('seeds'); await go('index/tikrinti'); await p.getByRole('button', { name: /Atskleisti serverio/ }).click(); await p.waitForTimeout(100);
    ok((await ls('seeds')).hash === a.hash, 'sėkla pakeista');
  });
  it('ruletė: visi laukai, išmoka, atšaukimas, 5 s tempas', async ({ p, go, ok, ls }) => {
    await go('aksomas/rulete'); const svg = p.locator('.rboard svg'), b = await svg.boundingBox(); const k = b.width / 782, at = async (x, y) => { await p.mouse.click(b.x + (x + 1) * k, b.y + (y + 1) * k); };
    await at(58 + 28, 28); await at(58 + 56, 28); await at(58 + 56, 56); await at(58 + 28, 168); await at(58, 112); await at(58 + 2 * 56, 168);
    const lab = await p.locator('.rboard .chip').count(); ok(lab === 6, 'žetonų ' + lab);
    await p.getByRole('button', { name: 'Atšaukti' }).click(); ok(await p.locator('.rboard .chip').count() === 5, 'neatšaukta');
    await p.locator('.dock .btn.main').click(); await p.waitForTimeout(1500); let h = await ls('history'); ok(h.length === 1, 'nėra raundo');
    const bets = h[0].p.bets; ok(JSON.stringify(Object.keys(bets).sort()) === JSON.stringify(['n3', 'q2', 's3-6', 't012', 't1'].sort()), 'laukai ' + Object.keys(bets));
    await p.locator('.dock .btn.main').click(); await p.waitForTimeout(700); ok((await ls('history')).length === 1 && (await ls('balance')) === START + h[0].payout - h[0].bet, 'per anksti');
  });
  it('bakara: statymas, 5 s tempas, istorija', async ({ p, go, ok, ls }) => {
    await go('aksomas/bakara'); await p.locator('.bac-bet.banker').click(); await p.locator('.bac-bet.tie').click(); await p.locator('.dock .btn.main').click(); await p.waitForTimeout(900);
    const h = await ls('history'); ok(h.length === 1, 'nėra raundo'); const m = /\((\d)\).*\((\d)\)/.exec(h[0].text[0]), w = m[1] === m[2] ? 'tie' : +m[1] > +m[2] ? 'player' : 'banker';
    ok(h[0].payout === (w === 'tie' ? 500_000 : w === 'banker' ? 97_500 : 0), 'išmoka ' + h[0].payout);
  });
};
