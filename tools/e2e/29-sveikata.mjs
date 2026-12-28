/** Tempas ir sveikata: priminimas po 30 min., poilsis, šiandien ir savaitė, limitas, kurio įkarštyje nepadidinsi. */
export default (it) => {
  it('sveikata: po 30 min. ramus priminimas su santrauka, tik tarp raundų, ir 15 min. poilsis', async ({ p, go, ok, ls }) => {
    await go('blyksnis/mines'); await p.locator('.first .btn.main').click(); await p.waitForTimeout(200); await p.keyboard.press('r'); await p.waitForTimeout(100);
    ok(!(await p.locator('dialog, [role=dialog]').count()), 'priminta per anksti');
    await p.evaluate(() => { const s = JSON.parse(localStorage['sk:session']); s.start = Date.now() - 31 * 60_000; localStorage['sk:session'] = JSON.stringify(s); }); await p.reload(); await p.waitForTimeout(1500);
    const d = p.getByRole('dialog'); ok(await d.count() === 1, 'nepriminta'); const t = await d.innerText(); ok(/31:|0:31/.test(t) && /Raundų/.test(t) && /Vidutiniškai/.test(t), t); ok(!/NaN|undefined|laimėk|grįžk/i.test(t), t);
    await p.getByRole('button', { name: 'Tęsti' }).click(); await p.waitForTimeout(1300); ok(!(await d.count()), 'neužsidarė'); await go('blyksnis/dice'); await p.waitForTimeout(1300); ok(!(await d.count()), 'kitame puslapyje priminta antrą kartą');
    await p.evaluate(() => { const s = JSON.parse(localStorage['sk:session']); s.start -= 30 * 60_000; localStorage['sk:session'] = JSON.stringify(s); localStorage['sk:priminta'] = JSON.stringify({ s: s.start, k: 1 }); }); await p.reload(); await p.waitForTimeout(1500);
    const b = await ls('balance'); await p.getByRole('button', { name: 'Pailsėti 15 min.' }).click(); await p.waitForTimeout(200); await p.locator('.first .btn.main').click(); await p.waitForTimeout(300); ok(await ls('balance') === b, 'poilsio metu pastatyta'); const left = (await ls('limits')).breakUntil - Date.now(); ok(left > 14 * 60_000 && left <= 15 * 60_000, 'poilsis ' + left);
  });
  it('sveikata: šiandien ir ši savaitė sutampa su istorija', async ({ p, go, ok, ls }) => {
    await go('blyksnis/dice'); for (let i = 0; i < 4; i++) { await p.locator('.first .btn.main').click(); await p.waitForTimeout(1100); }
    const h = await ls('history'), net = h.reduce((s, x) => s + x.payout - x.bet, 0), k = await p.evaluate(() => new Date().toLocaleDateString('sv')), d = (await ls('dienos'))[k].blyksnis; ok(h.length === 4 && d.n === 4 && d.net === net, JSON.stringify(d));
    await go('index/matematika'); await p.waitForTimeout(500); ok(/laboratorija\.html#\/matematika/.test(p.url()), 'sena nuoroda: ' + p.url());
    for (const n of ['Šiandien', 'Savaitė']) { await p.getByRole('button', { name: n, exact: true }).click(); await p.waitForTimeout(100); ok(/4 raundai/.test(await p.locator('.yardsum').innerText()), n); } ok(await p.locator('.wk tbody tr').count() === 7 && /4/.test(await p.locator('.wk .on').innerText()), 'savaitės lentelė');
  });
  it('sveikata: limitas padidėja tik po 24 val., griežtėja iškart, galima persigalvoti', async ({ p, go, ok, ls }) => {
    const H = 3600_000, set = async (v) => { await p.evaluate((v) => { const l = JSON.parse(localStorage['sk:limits'] ?? '{}'); localStorage['sk:limits'] = JSON.stringify({ ...l, now: { loss: 100 * 1e4, minutes: null, maxBet: null, remind: 30 }, pending: null, breakUntil: 0, day: new Date().toLocaleDateString('sv'), dayLoss: 0, dayMs: 0, ...v }); }, v); await p.reload(); await p.waitForTimeout(400); };
    await go('index/limitai'); await set({}); const inp = p.getByLabel(/Daugiausia per dieną/); await inp.fill('5000'); await inp.press('Tab'); await p.getByRole('button', { name: 'Išsaugoti limitus' }).click(); await p.waitForTimeout(150);
    let l = await ls('limits'); ok(l.now.loss === 100 * 1e4 && l.pending && Math.abs(l.pending.at - Date.now() - 24 * H) < 10_000, 'padidintas iškart: ' + JSON.stringify(l.now)); await p.getByRole('button', { name: 'Palikti griežtesnius' }).click(); await p.waitForTimeout(100); ok((await ls('limits')).pending === null, 'neatšaukta');
    await inp.fill('50'); await inp.press('Tab'); await p.getByRole('button', { name: 'Išsaugoti limitus' }).click(); await p.waitForTimeout(150); l = await ls('limits'); ok(l.now.loss === 50 * 1e4 && !l.pending, 'griežtesnis neįsigaliojo');
    const v = { loss: 900 * 1e4, minutes: null, maxBet: null, remind: 30 }; await set({ pending: { v, at: Date.now() + 60_000 } }); ok((await ls('limits')).now.loss === 100 * 1e4, 'per anksti'); await set({ pending: { v, at: Date.now() - 1 } }); await p.waitForTimeout(1200); ok((await ls('limits')).now.loss === 900 * 1e4, 'po 24 val. neįsigaliojo');
  });
};
