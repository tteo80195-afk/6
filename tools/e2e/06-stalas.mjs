const START = 100_000_000;
/** Žaidžia, kol istorijoje bus n rankų (arba turnyras baigsis). */
async function playHands(p, ls, n, pick) {
  for (let i = 0; i < 900; i++) {
    const h = (await ls('pokerhist')) ?? []; if (h.length >= n) return; const r = await ls('poker'); if (!r || r.done) return;
    const next = p.locator('.acts-bar .btn.main', { hasText: 'Kita ranka' }); if (await next.count()) { await next.click({ timeout: 500 }).catch(() => {}); continue; }
    const up = p.locator('.acts-bar .btn.main', { hasText: 'Papildyti' }); if (await up.count()) { await up.click({ timeout: 500 }).catch(() => {}); continue; }
    const b = p.locator('.mainacts .btn'), c = await b.count(); if (c) await b.nth(pick(i, c)).click({ timeout: 500 }).catch(() => {}); else await p.waitForTimeout(50);
  }
  throw new Error('rankos nesibaigia');
}
export default (it) => {
  it('pokeris: 5 rankos, kreditai sutampa, perkrovimas ir atsistojimas', async ({ p, go, ok, ls }) => {
    await go('stalas'); await p.getByRole('button', { name: 'Sėsti prie stalo' }).click(); await p.waitForTimeout(200);
    ok(await ls('balance') === START - 2_000_000, 'įnašas');
    await playHands(p, ls, 2, (i, c) => (c > 1 ? 1 : 0));
    await p.reload(); await p.waitForTimeout(500);
    await playHands(p, ls, 5, (i, c) => (i % 5 === 4 ? c - 1 : c > 1 ? 1 : 0));
    const h = await ls('pokerhist'), r = await ls('poker'), me = r.seats[0].stack;
    ok(me - r.buyin === h.reduce((s, x) => s + x.net, 0) || (await ls('active')).pokeris, `stekas ${me} ne ${r.buyin}+${h.map((x) => x.net)}`);
    const rec = (await ls('history')).filter((x) => x.game === 'pokeris'); ok(rec.reduce((s, x) => s + x.payout - x.bet, 0) === h.reduce((s, x) => s + x.net, 0), 'istorija nesutampa');
    ok(await ls('balance') === START - r.buyin, 'balansas pakito žaidžiant');
    for (let i = 0; i < 40 && (await ls('poker')); i++) { const b = p.getByRole('button', { name: /^Atsistoti/ }).first(); if (await b.count()) await b.click({ timeout: 400 }).catch(() => {}); const f = p.locator('.mainacts .btn').first(); if (await f.count()) await f.click({ timeout: 400 }).catch(() => {}); await p.waitForTimeout(400); }
    ok(!(await ls('poker')), 'neatsistojo'); const all = (await ls('pokerhist')).reduce((s, x) => s + x.net, 0);
    ok(await ls('balance') === START + all, `galutinis balansas ${await ls('balance')} ≠ ${START + all}`);
    ok(await p.locator('.verdict-line').count() === 1, 'nėra analizės');
  });
  it('pokeris: turnyras dviese iki galo', async ({ p, go, ok, ls }) => {
    await go('stalas'); await p.getByRole('button', { name: 'Greitas turnyras' }).click(); await p.locator('.lob-form .seg button', { hasText: /^2$/ }).click(); await p.getByRole('button', { name: 'Pradėti turnyrą' }).click();
    await playHands(p, ls, 400, (i, c) => c - 1); await p.waitForTimeout(300);
    const r = await ls('poker'), b = await ls('balance'); ok(r.done, 'nebaigta'); ok(b === START - 500_000 + (r.done.place === 1 ? 1_000_000 : 0), 'balansas ' + b); ok(!(await ls('active')).turnyras, 'raundas liko atviras');
    await p.getByRole('button', { name: 'Grįžti prie stalų' }).click(); ok(await p.locator('.lobby').count() === 1, 'ne lobyje');
  });
};
