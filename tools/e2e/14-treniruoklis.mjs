export default (it) => {
  it('treniruoklis: visų rūšių atsakymai, įsiminimas ir jokių kreditų', async ({ p, go, ok, ls }) => {
    await go('stalas'); const bal = await ls('balance'); await p.getByRole('tab', { name: 'Treniruoklis' }).click();
    for (const t of ['Ranka ir vieta', 'Banko šansai', 'Statymas tęsinyje', 'Blefo gaudymas', 'Trumpas stekas']) { await p.locator('.tr-types button', { hasText: t }).click(); ok((await p.locator('.tr-kind').innerText()).includes(t), 'rūšis ' + t);
      for (const l of ['Aišku', 'Ties riba']) { await p.locator('.tr-set').getByRole('button', { name: l, exact: true }).click(); await p.locator('.tr-ask .btn').first().click(); const w = await p.locator('.tr-why').innerText(); ok(/^(Teisingai|Geriau)/.test(w) && w.length > 60, w); ok(!/NaN|undefined/.test(w), w); } }
    ok(Object.keys(await ls('poktren')).length === 10, 'įsiminta'); ok((await ls('balance')) === bal, 'kreditai pajudėjo'); await p.reload(); await p.waitForTimeout(300); await p.getByRole('tab', { name: 'Treniruoklis' }).click(); ok((await p.locator('.trainer').innerText()).includes('Išspręsta 10 iš 240'), 'po perkrovimo');
  });
  it('po rankos: sprendimas pakartojamas, atsiranda savaitės suvestinė', async ({ p, go, ok, ls }) => {
    await go('stalas'); await p.getByRole('button', { name: 'Sėsti prie stalo' }).click(); const t0 = Date.now(); let r = null;
    while (Date.now() - t0 < 45000 && !r) { const b = p.locator('.mainacts .btn.call'); if (await b.isVisible().catch(() => false)) await b.click({ timeout: 300 }).catch(() => {}); r = ((await ls('pokerhist')) ?? []).find((h) => h.moves.some((m) => m[0] === h.me)); await p.waitForTimeout(80); }
    ok(r, 'nesužaista ranka'); await p.getByRole('tab', { name: 'Rankų analizė' }).click(); await p.locator('.decs button').first().click(); await p.locator('.rt .btn').first().click(); await p.locator('.rt .best').first().waitFor({ timeout: 12000 });
    const t = await p.locator('.retry').innerText(); ok(/paklaida ±\d/.test(t) && !/NaN/.test(t), t); await p.getByRole('tab', { name: 'Silpnos vietos' }).click(); await p.locator('.weak', { hasText: 'Per 7 dienas' }).waitFor({ timeout: 5000 });
  });
};
