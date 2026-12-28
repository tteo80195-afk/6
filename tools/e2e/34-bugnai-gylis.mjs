/** Būgnų gylis: kas laimėta matyti ant būgnų ir po jais, premija turi savo sceną, niekas neišlenda ir nepasislepia, animacija lengva. */
const IDS = ['gintaras', 'svente', 'kalve', 'turgus', 'koriai', 'observatorija'];
export default (it) => {
  for (const [w, h] of [[320, 640], [390, 844], [1440, 900]]) it(`būgnų gylis ${w}×${h}: baigtis ir mygtukas matomi, niekas neišlenda`, async ({ p, go, ok }) => {
    await p.setViewportSize({ width: w, height: h });
    for (const id of IDS) {
      await go('bugnai/' + id); await p.waitForTimeout(150); const look = () => p.evaluate(() => {
        const R = (s) => document.querySelector(s).getBoundingClientRect(), d = R('.dock'), t = R('.cab-say > span'), c = R('.cab'), b = R('.reelbox'), r = document.createRange(); r.selectNodeContents(document.querySelector('.cab-say > span')); const x = r.getBoundingClientRect(), m = R('.dock .btn.main');
        return { over: document.documentElement.scrollWidth - innerWidth, hidden: x.bottom > d.top + 1 || x.bottom > c.bottom + 1, side: t.left < -0.5 || t.right > innerWidth + 0.5, box: b.left < -0.5 || b.right > innerWidth + 0.5, btn: m.bottom > innerHeight || m.height < 44 }; });
      const bad = (o) => o.over > 1 || o.hidden || o.side || o.box || o.btn; let o = await look(); ok(!bad(o), `${id} ramybėje ${JSON.stringify(o)}`);
      const b = p.locator('.dock .btn.main'); await b.click(); await p.waitForTimeout(120); await b.click(); await p.waitForTimeout(500); o = await look(); ok(!bad(o), `${id} po sukimo ${JSON.stringify(o)}`);
    }
  });
  it('būgnų gylis: premijos kortelė telpa 320 px ekrane, ženklas tikras, pabaigoje lieka suma', async ({ p, go, ok }) => {
    await p.setViewportSize({ width: 320, height: 640 });
    for (const id of ['svente', 'koriai', 'observatorija']) {
      await go('bugnai/' + id); await p.getByRole('button', { name: 'Parodyti premiją' }).click(); // viskas matuojama tame pačiame kadre, kai kortelė atsiranda
      const r = await (await p.waitForFunction(() => { const m = document.querySelector('.moment.run'), q = document.querySelector('.cab .status'); if (!m || !q) return null; m.getAnimations().forEach((x) => x.finish()); const a = m.getBoundingClientRect(), b = document.querySelector('.reelbox').getBoundingClientRect(), s = q.getBoundingClientRect();
        return { in: a.left >= 0 && a.right <= innerWidth && a.top >= b.top && a.bottom <= b.bottom && s.left >= 0 && s.right <= innerWidth && s.height < 50, n: m.querySelectorAll('u').length, on: m.querySelector('u.on svg')?.innerHTML, sign: q.querySelector('svg')?.innerHTML, a: a.toJSON(), s: s.toJSON() }; }, null, { timeout: 12_000, polling: 'raf' })).jsonValue();
      ok(r.in, id + ': netelpa ' + JSON.stringify([r.a, r.s])); if (id === 'observatorija') ok(r.n === 8 && r.on && r.on === r.sign, 'kortelėje kitas ženklas');
      await p.locator('.moment.end').waitFor({ timeout: 45_000 }); ok((await p.locator('.cab-say strong').innerText()).startsWith(await p.locator('.moment.end b').innerText()), id + ': kita suma'); await p.waitForFunction(() => getComputedStyle(document.querySelector('.moment.end')).visibility === 'hidden', null, { timeout: 5000 });
    }
  });
  it('būgnų gylis: išmokos kreditais seka statymą', async ({ p, go, ok }) => {
    await go('bugnai/gintaras'); await p.getByText('Išmokos', { exact: true }).click(); const top = p.locator('.paytable > div').nth(1).locator('.amt').first(); ok((await top.innerText()).replace(/\s/g, '') === '300', await top.innerText());
    await p.locator('.dock .inp input').first().fill('2'); await p.keyboard.press('Enter'); await p.waitForTimeout(80); ok(await top.innerText() === '60', await top.innerText());
    await p.setViewportSize({ width: 320, height: 640 }); await p.locator('.dock .inp input').first().fill('1000'); await p.keyboard.press('Enter'); await p.waitForTimeout(80); ok(await p.evaluate(() => [...document.querySelectorAll('.paytable > div')].every((d) => { const t = d.querySelector('table')?.getBoundingClientRect(), r = d.getBoundingClientRect(); return !t || (t.left >= r.left && t.right <= r.right); })), 'didelės sumos išlenda iš kortelės');
  });
  it('būgnų gylis: kadrui nenaudojami filtrai ir šešėliai', async ({ p, go, ok }) => {
    // Šešėliai kepami ruošiant paveikslėlius; matomose drobėse jų neturi būti
    await p.addInitScript(() => { window.__sh = 0; const D = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'shadowBlur'); Object.defineProperty(CanvasRenderingContext2D.prototype, 'shadowBlur', { get: D.get, set(v) { if (this.canvas.isConnected) window.__sh++; D.set.call(this, v); } }); });
    await go('bugnai/kalve'); await p.getByRole('button', { name: 'Parodyti premiją' }).click(); await p.locator('.moment.end').waitFor({ timeout: 30_000 }); ok(await p.evaluate(() => window.__sh) === 0, 'šešėlis kadre'); ok((await p.locator('.ladder .on').innerText()) !== '×1', 'pabaigoje dingo pasiektas daugiklis');
  });
};
