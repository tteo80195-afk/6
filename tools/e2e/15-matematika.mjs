export default (it) => {
  it('tavo matematika: sesijos skaičiai iš tikrų raundų ir 1000 žaidėjų', async ({ p, go, ok, ls }) => {
    await go('blyksnis/dice'); for (let i = 0; i < 4; i++) { await p.locator('.first .btn').first().click(); await p.waitForTimeout(1150); }
    const s = await ls('session'), t = s.by.blyksnis; ok(t.n === 4 && t.w === s.wagered && t.net === s.returned - s.wagered, JSON.stringify(t)); ok(Math.abs(t.exp - t.w * 0.01) < 1, 'teorinis nuostolis ' + t.exp); ok(t.ms > 2000, 'laikas ' + t.ms);
    await go('index/matematika'); const m = await p.locator('main').innerText(); ok(/Vidutiniškai būtum/.test(m) && !/NaN|undefined/.test(m) && !/€/.test(m), m.slice(0, 300));
    await p.getByRole('button', { name: 'Leisti mėnesį' }).click(); await p.getByText(/Pliuse liko/).waitFor({ timeout: 15000 }); const n = +(await p.getByText(/Pliuse liko/).innerText()).match(/liko (\d+)/)[1]; ok(n > 0 && n < 200, 'pliuse ' + n);
    await p.getByRole('button', { name: 'Baigti sesiją' }).click(); ok(!Object.keys((await ls('session')).by).length, 'sesija nebaigta');
  });
};
