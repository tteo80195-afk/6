/** Turnyras keliais stalais naršyklėje: žetonai, stalų dydis, žmogaus perkėlimas, perkrovimas, pabaiga ir piniginė. */
export default (it) => {
  it('turnyras 27: iki pabaigos, žetonai ir vietos', async ({ p, go, ok, ls }) => {
    p.on('console', (m) => m.text().startsWith('Puslapio') && console.log('  ', m.text().slice(0, 600))); await go('stalas'); await p.evaluate(() => { const s = JSON.parse(localStorage['sk:settings']); localStorage['sk:settings'] = JSON.stringify({ ...s, fast: true }); }); await p.reload(); const start = await ls('balance') ?? 1e8;
    await p.getByRole('button', { name: 'Turnyras', exact: true }).click(); await p.getByRole('button', { name: '27', exact: true }).click(); await p.getByRole('button', { name: 'Pradėti turnyrą' }).click(); let last = -1, moved = 0, ids = '', reloads = 0; const t0 = Date.now();
    while (Date.now() - t0 < (process.env.FOTO ? 12000 : 70000)) {
      const r = await ls('poker'); if (!r) break; const m = r.mtt.m;
      if (r.hands !== last) { last = r.hands; ok(m.players.reduce((s, x) => s + x.stack, 0) === 27 * 1500, 'žetonai'); const z = m.tables.map((t) => t.ids.length); if (!r.done) ok(Math.max(...z) - Math.min(...z) <= 1, 'stalai ' + z); const k = r.mtt.ids.join(); if (ids && k !== ids) moved++; ids = k; ok(r.seats[0].bot === null, 'žmogus ne savo vietoje'); if (last === 3) { await p.reload(); reloads++; ok((await ls('poker')).mtt.ids.join() === k, 'perkrovus kitas stalas'); } }
      if (r.done) break; const all = p.locator('.presets button').last(), raise = p.locator('.mainacts .btn.main'), call = p.locator('.mainacts .btn.call'), fold = p.locator('.mainacts').getByRole('button', { name: /^Mesti/ }), next = p.getByRole('button', { name: 'Kita ranka' });
      if (await next.count()) await next.click({ timeout: 800 }).catch(() => {}); else if (last >= 6 && await raise.count() && await all.count()) { await all.click({ timeout: 800 }).catch(() => {}); await raise.click({ timeout: 800 }).catch(() => {}); } else if (last < 4 && await fold.count()) await fold.click({ timeout: 800 }).catch(() => {}); /* pirmose rankose nerizikuojama: iškritus nebūtų ko tikrinti */ else if (await call.count()) await call.click({ timeout: 800 }).catch(() => {}); await p.waitForTimeout(60);
    }
    if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO }); const r = await ls('poker'); ok(r?.done && r.done.place >= 1 && r.done.place <= 27, 'nebaigta: rankų ' + last); ok(last > 2 && reloads === 1, 'rankų ' + last); await p.getByRole('button', { name: 'Grįžti prie stalų' }).click(); ok(await ls('balance') === start - 500000 + r.done.prize, 'piniginė'); console.log('   turnyras: rankų', last, 'vieta', r.done.place, 'stalo pokyčių', moved);
  });
};
