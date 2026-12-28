/** Blyksnio kiemo gylis: laukas nenukerpamas mažiausiame telefone, sprendimo skaičiai matomi lauke, raundo eiga lieka perskaitoma. */
const GAMES = ['crash', 'dice', 'mines', 'plinko', 'limbo', 'hilo', 'keno', 'wheel'];
/** .stage turi overflow: hidden, todėl tikrinami patys elementai, ne puslapio plotis. */
const cut = () => {
  const st = document.querySelector('.stage'), s = st.getBoundingClientRect(), out = [];
  for (const e of st.querySelectorAll('button, .side div, .pays div, .hl-main > *, .readout > *, .facts > *, .last span, .note')) {
    const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden') continue;
    if (r.left < s.left - 0.5 || r.right > s.right + 0.5 || r.bottom > s.bottom + 0.5) out.push(`${e.className || e.tagName} „${e.textContent.slice(0, 16)}“ ${Math.round(r.right)} > ${Math.round(s.right)}`);
    if (e.matches('button, .pays div, .hl-opt') && e.scrollWidth > e.clientWidth + 1) out.push(`tekstas netelpa „${e.textContent.slice(0, 16)}“`);
  }
  if (document.documentElement.scrollWidth > innerWidth) out.push('puslapis slenka į šoną');
  const m = [...document.querySelectorAll('.first .btn')].find((e) => e.getBoundingClientRect().width), q = m.getBoundingClientRect();
  if (scrollY < 1 && !m.contains(document.elementFromPoint(q.left + 8, q.bottom - 3))) out.push(`mygtukas uždengtas (${Math.round(q.top)}–${Math.round(q.bottom)})`);
  return out;
};
export default (it) => {
  for (const lang of ['lt', 'en']) it(`blyksnis: 320–390 px lauke niekas nenukerpama (${lang})`, async ({ p, go, ok }) => {
    const bad = []; await go('blyksnis/crash'); await p.evaluate((l) => { localStorage['sk:lang'] = JSON.stringify(l); }, lang);
    for (const [w, h] of [[320, 640], [360, 640], [390, 844]]) { await p.setViewportSize({ width: w, height: h });
      for (const g of GAMES) { await go('blyksnis/' + g); await p.reload(); await p.waitForTimeout(250); const see = async (t) => { for (const x of await p.evaluate(cut)) bad.push(`${w} ${g} ${t}: ${x}`); };
        await see('pradžia'); const m = p.locator('.first .btn.main'); if (await m.count()) await m.click(); await p.waitForTimeout(g === 'mines' || g === 'hilo' ? 120 : 400); if (g === 'mines') await p.locator('.sea button').nth(w === 320 ? 3 : w === 360 ? 5 : 8).click(); if (g === 'hilo') await p.locator('.hl-opt').first().click(); await p.waitForTimeout(150); await see('žaidžiant'); } }
    ok(!bad.length, bad.slice(0, 6).join('; '));
  });
  const val = (t) => +t.replace(/[\s\u00a0]/g, '').replace(',', '.').replace(/[^\d.]/g, '');
  it('blyksnis: aitvaro mygtukas rodo sumą, kurią ir gausi', async ({ p, go, ok, ls }) => {
    await go('blyksnis/crash'); await p.locator('.switch input').first().uncheck();
    for (let n = 0; n < 8; n++) {
      await p.locator('.first .btn.main').click(); await p.waitForTimeout(700); const c = p.locator('.btn.cash'); if (!await c.count()) { await p.waitForTimeout(600); continue; }
      const half = p.locator('.first .btn').nth(1); await half.click({ timeout: 2000 }).catch(() => {}); if (!await c.count()) { await p.waitForTimeout(600); continue; }
      const t = await p.evaluate(() => { const b = document.querySelector('.btn.cash'), x = b?.querySelector('.sum').textContent ?? ''; b?.click(); return x; }), seen = val(t); if (!t) { await p.waitForTimeout(600); continue; } await p.waitForTimeout(150);
      const r = (await ls('history'))?.[0]; if (!r?.payout) { await p.waitForTimeout(600); continue; } const paid = r.payout / 10000;
      ok(seen >= 10 && paid >= seen && paid - seen < 0.35, `rodė ${seen}, gauta ${paid}`); return;
    } throw new Error('nepavyko sustoti nė karto iš 8');
  });
  it('blyksnis: matuoklės tikimybė ir daugiklis keičia ribą', async ({ p, go, ok, ls }) => {
    await go('blyksnis/dice'); const f = (n) => p.locator('.controls label.field').filter({ hasText: n }).locator('input'), set = async (n, v) => { await f(n).fill(v); await p.keyboard.press('Enter'); await p.waitForTimeout(60); };
    await set('Tikimybė', '25'); ok(val(await f('Riba').inputValue()) === 75, 'riba ' + await f('Riba').inputValue()); ok(val(await f('Daugiklis').inputValue()) === 3.96, 'daugiklis ' + await f('Daugiklis').inputValue());
    await set('Daugiklis', '9,9'); ok(val(await f('Riba').inputValue()) === 90, 'riba pagal daugiklį');
    for (const m of ['tarp', 'už ribų']) { await p.getByRole('button', { name: m, exact: true }).click(); for (const c of ['98', '0,01', '12,5']) { await set('Tikimybė', c); ok(val(await f('Tikimybė').inputValue()) === val(c), `${m} ${c}: ${await f('Tikimybė').inputValue()}`); } }
    await p.locator('.first .btn.main').click(); await p.waitForTimeout(300); const r = (await ls('history'))[0]; ok(r.p.mode === 'outside' && 10000 - (r.p.b - r.p.a + 1) === 1250, 'sužaista ne tuo, kas rodyta');
  });
  it('blyksnis: kritulio skaitiklis, indo tikimybė ir vėjarodžio paaiškinimas telefone', async ({ p, go, ok, ls }) => {
    await p.setViewportSize({ width: 390, height: 844 }); await go('blyksnis/plinko'); await p.getByRole('button', { name: '30', exact: true }).click(); await p.locator('.first .btn.main').click(); await p.waitForTimeout(400);
    ok((await ls('history')).length === 30 && (await p.locator('.note').innerText()).startsWith('30'), 'skaitiklis'); await p.evaluate(() => scrollTo(0, 0)); const b = await p.locator('.stage canvas').boundingBox(); await p.mouse.click(b.x + 24, b.y + b.height - 40); await p.waitForTimeout(100);
    ok(/1 iš 4.096/.test(await p.locator('.note').innerText()), 'indo tikimybė: ' + await p.locator('.note').innerText()); await p.mouse.click(b.x + 24, b.y + b.height - 40); await p.waitForTimeout(100); ok((await p.locator('.note').innerText()).startsWith('30'), 'nepaslėpta');
    await go('blyksnis/wheel'); for (const n of ['10', '30', '50']) for (const k of ['Maža', 'Vidutinė', 'Didelė']) { await p.getByRole('button', { name: n, exact: true }).click(); await p.getByRole('button', { name: k, exact: true }).click(); const s = (await p.locator('.odds small').allInnerTexts()).reduce((a, x) => a + val(x), 0); ok(Math.abs(s - 100) < 0.31, `${n} ${k}: ${s} %`); }
  });
  it('blyksnis: aukštyn žemyn raundo eiga sutampa su išmoka', async ({ p, go, ok, ls }) => {
    await go('blyksnis/hilo');
    for (let n = 0; n < 12; n++) {
      await p.locator('.first .btn.main').click(); await p.waitForTimeout(80); await p.getByRole('button', { name: 'Praleisti kortą' }).click();
      for (let i = 0; i < 2 && (await ls('active')).hilo; i++) { const o = await p.locator('.hl-opt .small').allInnerTexts(); await p.locator('.hl-opt').nth(val(o[0]) >= val(o[1]) ? 0 : 1).click(); await p.waitForTimeout(60); }
      const li = await p.locator('.hl-chain li').allInnerTexts(); ok(/→/.test(li[0]), 'praleista korta nepažymėta');
      if (!(await ls('active')).hilo) { ok(await p.locator('.hl-chain .miss').count() === 1, 'neatspėta nepažymėta'); await p.waitForTimeout(1000); continue; }
      await p.locator('.btn.cash').click(); await p.waitForTimeout(100); const r = (await ls('history'))[0], m = val((/×([\d,]+)/.exec(li[2]) ?? [])[1] ?? '0'); ok(li.length === 3 && Math.abs(r.payout / r.bet - m) < 0.0002, `eiga ×${m}, gauta ×${r.payout / r.bet}`); return;
    } throw new Error('nė karto neatspėta');
  });
};
