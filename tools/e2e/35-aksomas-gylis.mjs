/** Aksomas: statymų apžvalga sutampa su tikra išmoka, kiekvienas statymas atsiskaitomas atskirai. */
const units = (s) => Math.round(parseFloat(s.replace(/[^\d,−+-]/g, '').replace('−', '-').replace(',', '.')) * 1e4);
/** Žinoma sėkla: 14 742-oje rankoje du aštuonetai virsta keturiomis rankomis, 0-inėje – blackjack iš karto. */
const seed = async (p, go, nonce, lang = 'lt') => { await go('index'); await p.evaluate(([nonce, lang]) => { const s = JSON.parse(localStorage['sk:seeds'] ?? '{}'); localStorage['sk:lang'] = JSON.stringify(lang); localStorage['sk:seeds'] = JSON.stringify({ next: '22'.repeat(32), nextHash: '', from: 0, revealed: [], ...s, server: '11'.repeat(32), hash: '3138bb9bc78df27c473ecfd1410f7bd45ebac1f59cf3ff9cfe4db77aab7aedd3', client: 'klaviatura', nonce }); }, [nonce, lang]); };
/** Ar visas elementas ekrane ir niekas jo nedengia (juosta, meniu). */
const hidden = (p, sel) => p.evaluate((sel) => { const a = [...document.querySelectorAll(sel)]; return a.length ? a.filter((e) => { const r = e.getBoundingClientRect(); return [[0.5, 0.1], [0.5, 0.9]].some(([x, y]) => { const h = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); return !h || !(e.contains(h) || h.contains(e) && h.closest('.table, .stage')); }) || r.left < 0 || r.right > innerWidth + 0.5; }).map((e) => e.className || e.textContent) : ['nerasta ' + sel]; }, sel);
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
  for (const [w, h, lang] of [[320, 640, 'lt'], [390, 664, 'en'], [390, 844, 'lt']]) it(`aksomo gylis: patarimas prie kortų, keturios rankos ${w}×${h} ${lang}`, async ({ p, go, ok, ls }) => {
    await seed(p, go, 14742, lang); await p.setViewportSize({ width: w, height: h }); await go('aksomas/blackjack'); await p.locator('.first .btn.main').click(); await p.waitForTimeout(500);
    await p.keyboard.press('a'); await p.waitForTimeout(150); ok(await p.locator('.verdict.say small').count() === 1, 'paaiškinimo nėra prie kortų');
    const nums = await p.locator('.acts .btn:not(.ask) small').allInnerTexts(); ok(nums.length === 4 && nums.every((x) => /^[+−]?\d[.,]\d\d$/.test(x)), 'vertės ' + nums);
    const far = await hidden(p, '.bj .card, .verdict small, .acts .btn'); ok(!far.length, 'nematyti be slinkimo: ' + far.join('; '));
    for (const k of 'pphspssh') { await p.keyboard.press(k); await p.waitForTimeout(140); } await p.waitForTimeout(500); ok(await p.locator('.hands .bj-side').count() === 4, 'ne keturios rankos');
    if (process.env.FOTO) await p.screenshot({ path: `${process.env.FOTO}-${w}x${h}.png` });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.hands .bj-side')].every((e) => { const r = e.getBoundingClientRect(), s = e.closest('.stage').getBoundingClientRect(); return r.left >= s.left && r.right <= s.right + 0.5; })), 'rankos išlenda');
    const low = await hidden(p, '.first .btn.main'); ok(!low.length, 'su keturiomis rankomis mygtukas nematomas');
    for (let i = 0; i < 6 && (await ls('active')).blackjack; i++) { await p.keyboard.press('s'); await p.waitForTimeout(200); } await p.waitForTimeout(400);
    const r = (await ls('history'))[0], win = await p.locator('.hands .chip.paid').count(), lost = await p.locator('.hands .chip.lost').count(); ok(r.bet === 40e4 && (win - lost) * 10e4 === r.payout - r.bet, `rankos ${win}:${lost}, išmoka ${(r.payout - r.bet) / 1e4}`);
  });
  it('aksomo gylis: bakaros laukų rezultatas ir trečios kortos paaiškinimas', async ({ p, go, ok, ls }) => {
    await p.setViewportSize({ width: 320, height: 640 }); await go('aksomas/bakara'); for (const s of ['player', 'banker', 'tie']) await p.locator('.bac-bet.' + s).click(); await p.locator('.dock .btn.main').click(); await p.waitForTimeout(1500);
    const h = (await ls('history'))[0], w = /\((\d)\).*\((\d)\)/.exec(h.text[0]), win = w[1] === w[2] ? 'tie' : +w[1] > +w[2] ? 'player' : 'banker';
    ok(await p.locator(`.bac-bet.${win} .chip.paid`).count() === 1 && await p.locator('.bac-bet .chip.lost').count() === (win === 'tie' ? 0 : 2), 'laukų žymės ' + win);
    const three = await p.locator('.bac-hand').evaluateAll((a) => a.map((e) => e.querySelectorAll('.card').length > 2)), why = await p.locator('.why').innerText(), says = why.includes('niekas netraukia') ? [false, false] : [/Žaidėjas su \d traukia/.test(why), /Bankininkas .*traukia\.$/.test(why)]; ok(String(three) === String(says), `${three}: ${why}`);
    const cut = await p.evaluate(() => [...document.querySelectorAll('.bac-bet strong')].filter((e) => { const r = e.getBoundingClientRect(), b = e.parentElement.getBoundingClientRect(); return r.left < b.left || r.right > b.right; }).map((e) => e.textContent)); ok(!cut.length, 'pavadinimas išlenda: ' + cut);
    await p.locator('.bac-bet.player').click(); ok(await p.locator('.chip.lost, .chip.paid').count() === 0, 'žymės liko pakeitus statymus');
  });
};
