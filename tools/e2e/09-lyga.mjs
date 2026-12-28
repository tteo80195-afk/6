const START = 100_000_000;
export default (it) => {
  it('lyga: gyvas spėjimas, atsiėmimas, įskaitymas perkrovus, balansas', async ({ p, go, ok, ls }) => {
    await go('lyga'); await p.waitForTimeout(400); ok(await p.locator('.ticker .live').count() >= 2, 'nėra gyvų rungtynių');
    const up = p.locator('.ticker button:not(.live):not(.over)').first(); await up.click(); await p.waitForTimeout(150); await p.locator('.markets .odd:not(:disabled)').first().click(); await p.locator('.slip .btn.main').click(); await p.waitForTimeout(200);
    let b = await ls('lygos-spejimai'); ok(b.length === 1 && b[0].odds === Math.floor(95 / b[0].p + 1e-9) / 100, 'koeficientas ' + JSON.stringify(b[0]?.odds)); ok(await ls('balance') === START - b[0].stake, 'nenuskaityta');
    // Atsiėmimas prieš pradžią: statymas × koeficientas × tikimybė
    const want = Math.floor(b[0].stake * b[0].odds * b[0].p + 1e-6); await p.locator('.betcard .btn').click(); await p.waitForTimeout(150); b = await ls('lygos-spejimai'); ok(b[0].end?.how === 'cash' && b[0].end.payout === want, 'atsiėmimas ' + b[0].end?.payout + ' ≠ ' + want);
    ok(await ls('balance') === START - b[0].stake + want, 'balansas po atsiėmimo');
    // Dviejų rungtynių kuponas ir laiko pasukimas
    await p.waitForTimeout(1000); for (const i of [0, 1]) { await p.locator('.ticker button:not(.live):not(.over)').nth(i).click(); await p.waitForTimeout(120); await p.locator('.markets .odd:not(:disabled)').first().click(); }
    const before = await ls('balance'); await p.locator('.slip .btn.main').click(); await p.waitForTimeout(200); b = await ls('lygos-spejimai'); ok(b.length === 2 && b[0].legs.length === 2 && Math.abs(b[0].odds - Math.floor(95 / b[0].p + 1e-9) / 100) < 1e-9, 'kuponas'); ok(await ls('balance') === before - b[0].stake, 'kupono statymas');
    
    await p.evaluate(() => { for (const k of ['sk:lyga', 'sk:lygos-spejimai']) { const s = JSON.parse(localStorage[k]); for (const m of s.list ?? s.flatMap((x) => x.m)) m.at -= 400_000; localStorage[k] = JSON.stringify(s); } }); await p.reload(); await p.waitForTimeout(600);
    b = await ls('lygos-spejimai'); ok(['won', 'lost'].includes(b[0].end?.how), 'neįskaityta: ' + JSON.stringify(b[0].end)); ok(await ls('balance') === before - b[0].stake + b[0].end.payout && b[0].end.payout === (b[0].end.how === 'won' ? Math.floor(b[0].stake * b[0].odds + 1e-6) : 0), 'balansas po rungtynių');
    ok(Object.keys((await ls('lyga')).past).length > 0, 'nėra rezultatų'); await p.getByRole('tab', { name: 'Rezultatai ir patikra' }).click(); await p.getByRole('button', { name: 'Tikrinti' }).first().click(); ok(await p.locator('.dialog .good').count() === 1, 'patikra nesutampa');
  });
  it('lyga: prieštaraujantys spėjimai ir baigtos rungtynės nepriimami', async ({ p, go, ok, ls }) => {
    await go('lyga'); await p.waitForTimeout(300); await p.locator('.ticker button:not(.live)', { hasText: 'Futbolas' }).first().click(); await p.waitForTimeout(150);
    const m = p.locator('.markets section'); await m.filter({ hasText: 'Įvarčių: 1,5' }).locator('.odd').nth(1).click(); await m.filter({ hasText: 'Įvarčių: 3,5' }).locator('.odd').nth(0).click(); ok(await p.locator('.slip .btn.main').isDisabled(), 'priima neįmanomą kuponą'); ok(await p.getByText('kartu pasitvirtinti negali').count() === 1, 'nepaaiškinta');
    await p.getByRole('button', { name: 'Atskirai' }).click(); await p.locator('.slip .btn.main').click(); await p.waitForTimeout(200); const b = await ls('lygos-spejimai'); ok(b.length === 2 && await ls('balance') === START - 2 * b[0].stake, 'atskiri');
  });
};
