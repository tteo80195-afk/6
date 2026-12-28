/** Aksomas: statymų apžvalga sutampa su tikra išmoka, kiekvienas statymas atsiskaitomas atskirai. */
const units = (s) => Math.round(parseFloat(s.replace(/[^\d,−+-]/g, '').replace('−', '-').replace(',', '.')) * 1e4);
const slow = async (p) => { await p.evaluate(() => { const s = JSON.parse(localStorage['sk:settings']); localStorage['sk:settings'] = JSON.stringify({ ...s, fast: false }); }); await p.reload(); await p.waitForTimeout(350); };
export default (it) => {
  it('aksomo gylis: ruletės apžvalga ir kiekvieno statymo rezultatas', async ({ p, go, ok, ls }) => {
    await go('aksomas/rulete'); const sel = p.locator('main .row > select'), add = p.locator('main .row > select + .btn'); await p.getByText('Visi statymai', { exact: true }).click();
    for (const id of ['red', 'n4', 'q4']) { await sel.selectOption(id); await add.click(); }
    // raudona 18 skaičių, 4 juodas ir 8 juodas iš kampo 4-5-7-8: iš viso 20; geriausias – 4: 175 + 40 − 5
    const c = await p.locator('.cover dd').allInnerTexts(); ok(c[0] === '20 iš 37' && units(c[1]) === 210e4 && units(c[2]) === -15e4, 'apžvalga ' + c.join(' | '));
    await p.locator('.dock .btn.main').click(); await p.waitForTimeout(1600); const h = (await ls('history'))[0], n = +/\d+$/.exec(h.text[0])[0];
    const nets = await p.locator('.paidlist b').allInnerTexts(); ok(nets.length === 3 && nets.reduce((s, x) => s + units(x), 0) === h.payout - h.bet, `${n}: ${nets.join(' ')} ≠ ${(h.payout - h.bet) / 1e4}`);
    ok(await p.locator('.rboard .chip.paid').count() === nets.filter((x) => x.startsWith('+')).length && await p.locator('.rboard .chip.lost').count() === nets.filter((x) => x.startsWith('−')).length, 'žetonų žymės');
    await sel.selectOption('d1'); await add.click(); ok(await p.locator('.cover').count() === 1 && await p.locator('.chip.lost, .chip.paid').count() === 0, 'pakeitus statymus apžvalga negrįžo');
  });
};
void slow;
