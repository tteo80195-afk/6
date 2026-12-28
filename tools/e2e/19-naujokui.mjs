import { ROUTES } from './12-prieinamumas.mjs';
/** Pirmo karto eilutė: yra visur, trumpa, telpa, žaidimo neuždengia, antrą kartą nerodoma, po raundo dingsta. */
export default (it) => {
  it('naujokui: viena eilutė prie mygtuko, rodoma tik kartą', async ({ p, go, ok }) => {
    await p.setViewportSize({ width: 390, height: 844 }); const bad = [];
    for (const [y, list] of Object.entries(ROUTES)) for (const s of list) {
      if (y === 'index' || y === 'laboratorija' || y === 'mokykla' || (y === 'dvikova' && s === 'lentele') || (y === 'skrynios' && !s)) continue; const r = y + (s ? '/' + s : ''); await go(r); const t = p.locator('.first-tip');
      if ((await t.count()) !== 1) { bad.push(`${r}: eilučių ${await t.count()}`); continue; } const x = await t.innerText(); if (x.length > 90) bad.push(r + ': per ilga');
      const b = await t.evaluate((e) => { const a = e.getBoundingClientRect(), f = document.querySelector('.table .stage'), c = f?.getBoundingClientRect(); return { over: c && !f.contains(e) && a.top < c.bottom - 1 && a.bottom > c.top + 1 && getComputedStyle(e.closest('.dock') ?? e).position !== 'sticky', wide: e.scrollWidth > e.clientWidth + 1 }; }); if (b.over || b.wide) bad.push(r + ': dengia arba netelpa');
      await p.reload(); await p.waitForTimeout(250); if (await t.count()) bad.push(r + ': rodoma antrą kartą');
    }
    ok(!bad.length, bad.join('; ')); await p.evaluate(() => { delete localStorage['sk:pirmas']; }); await go('blyksnis/crash'); await go('blyksnis/dice'); await p.reload(); await p.waitForTimeout(300);
    await p.evaluate(() => { localStorage['sk:pirmas'] = '{}'; }); await p.reload(); await p.waitForTimeout(300); ok(await p.locator('.first-tip').count() === 1, 'eilutės nėra'); await p.locator('main .btn.main').first().click(); await p.waitForTimeout(1500); ok(await p.locator('.first-tip').count() === 0, 'po raundo nedingo');
    await go('blyksnis/mines'); ok(/Pavyzdys\. Statai 10 su 3 minomis/.test(await p.locator('.prose').first().innerText()), 'nėra pavyzdžio');
  });
};
