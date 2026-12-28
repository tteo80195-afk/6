/** Skrynių gylis: radinys ir jo vertė visada matomi, pigus radinys nešvenčiamas, galimybė laimėti teisinga, šansai paaiškinti. */
const num = (t) => +t.replace(/[^\d,−-]/g, '').replace('−', '-').replace(',', '.');
const slow = async (p) => { await p.evaluate(() => { localStorage['sk:settings'] = JSON.stringify({ ...JSON.parse(localStorage['sk:settings']), fast: false }); }); await p.reload(); await p.waitForTimeout(350); };
export default (it) => {
  for (const [w, h] of [[320, 640], [360, 640], [390, 844]]) it(`skrynių gylis ${w}×${h}: radinys ir rezultatas matomi virš juostos`, async ({ p, go, ok }) => {
    await p.setViewportSize({ width: w, height: h }); await go('skrynios/laikrodis');
    for (const k of [0, 1, 2]) {
      await p.locator('.dock .seg button').nth(k).click(); await p.waitForTimeout(k ? 2100 : 0); await p.locator('.dock .btn.main').click(); await p.waitForFunction((n) => document.querySelectorAll('.reel.lit').length === n && !document.querySelector('.dock .btn.main').disabled, k + 1); await p.waitForTimeout(450);
      const r = await p.evaluate(() => { const box = (e) => e.getBoundingClientRect(), top = box(document.querySelector('.dock')).top; return { over: document.documentElement.scrollWidth - innerWidth, hid: [...document.querySelectorAll('.o-say > span, .reel, .plate')].filter((e) => box(e).bottom > top + 1).length, cut: [...document.querySelectorAll('.plate')].filter((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1).length, plates: document.querySelectorAll('.plate').length }; });
      ok(r.over <= 0 && !r.hid && !r.cut && r.plates === (k ? k + 1 : 0), `${k + 1} iš karto: ${JSON.stringify(r)}`);
    }
  });
  it('skrynių gylis: iki sustojimo jokios užuominos, pigesnis už kainą radinys nešvenčiamas', async ({ p, go, ok, ls }) => {
    await go('skrynios/pajuris'); await slow(p); await p.locator('.dock .seg button').nth(2).click();
    // Renkama kiekvieną kadrą: kiek juostų sustojo ir ar nesustojusi neturi spindulių, vardo ar vertės
    await p.evaluate(() => { window.bad = []; window.steps = []; const f = () => { const r = [...document.querySelectorAll('.reel')], lit = r.filter((x) => x.classList.contains('lit')).length; if (window.steps.at(-1) !== lit) window.steps.push(lit); for (const x of r) if (!x.classList.contains('lit') && (x.classList.contains('gain') || x.querySelector('.plate, .hit'))) window.bad.push('užuomina'); requestAnimationFrame(f); }; f(); });
    for (let i = 0; i < 2; i++) { await p.locator('.dock .btn.main').click(); await p.waitForFunction(() => document.querySelectorAll('.reel.lit').length === 3, null, { timeout: 9000 }); await p.waitForTimeout(200);
      const h = (await ls('history')).slice(0, 3).reverse(), gain = await p.locator('.reel').evaluateAll((x) => x.map((e) => e.classList.contains('gain'))); ok(h.every((r, k) => gain[k] === r.payout > r.bet), 'švenčiama ne tai: ' + gain); const v = await p.locator('.plate span').allInnerTexts(); ok(v.every((t, k) => Math.abs(num(t.split(/\s/)[0]) - h[k].payout / 1e4) < 0.011), 'vertės ' + v); }
    ok(!(await p.evaluate(() => window.bad.length)), 'juosta išdavė radinį'); ok((await p.evaluate(() => window.steps.join())).startsWith('0,1,2,3'), 'juostos stoja ne po vieną: ' + (await p.evaluate(() => window.steps.join())));
  });
  it('skrynių gylis: galimybė laimėti dvikovoje, sumos ir raundų lentelė', async ({ p, go, ok, ls }) => {
    await go('skrynios/dvikova'); await slow(p); await p.locator('.dock .seg button').nth(1).click();
    await p.evaluate(() => { window.log = []; let old = ''; const f = () => { const s = document.querySelectorAll('.finds span').length, t = document.querySelector('.chances').getAttribute('aria-label'); if (s + t !== old) { old = s + t; window.log.push([s, t]); } requestAnimationFrame(f); }; f(); });
    ok((await p.locator('.chances').getAttribute('aria-label')).match(/33 %/g)?.length === 3, 'prieš pradžią ne po lygiai'); await p.locator('.dock .btn.main').click(); await p.waitForSelector('.side.won', { timeout: 20000 }); await p.waitForTimeout(300);
    const log = await p.evaluate(() => window.log), seen = [...new Set(log.map((x) => x[0]))]; ok(seen.join() === '0,1,2,3,4,5,6,7,8,9', 'radiniai atverčiami ne po vieną: ' + seen);
    for (const [s, t] of log) { const v = [...t.matchAll(/([<>]?)(\d+) %/g)]; ok(v.length === 3 && Math.abs(v.reduce((a, x) => a + (x[1] === '<' ? 0.5 : +x[2]), 0) - 100) <= 2, s + ': ' + t); }
    const won = await p.locator('.side').evaluateAll((x) => x.map((e) => e.classList.contains('won'))), end = [...log.at(-1)[1].matchAll(/(\d+) %/g)].map((x) => +x[1]), n = won.filter(Boolean).length; ok(won.every((x, j) => end[j] === (x ? Math.round(100 / n) : 0)), 'pabaiga ' + end);
    const T = await p.locator('.rounds tbody tr').evaluateAll((r) => r.map((e) => [...e.querySelectorAll('td b')].map((b) => +b.textContent.replace(/\s/g, '').replace(',', '.')))), S = (await p.locator('.rounds tfoot td').allInnerTexts()).map(num); ok(T.length === 3 && S.every((s, j) => Math.abs(s - T.reduce((a, r) => a + r[j], 0)) < 0.031), 'lentelės sumos'); ok((await p.locator('.rounds .turn').count()) === 1, 'lemiama skrynia');
    const pay = S.reduce((x, y) => x + y, 0) / n; ok((await p.locator('.side.won:not(.flat)').count()) === (pay > 11 ? n : 0), 'švenčiamas nuostolis, bankui esant ' + pay);
    const h = (await ls('history'))[0]; ok(Math.abs(h.payout / 1e4 - (won[0] ? S.reduce((a, b) => a + b, 0) / n : 0)) < 0.05, 'bankas');
  });
  it('skrynių gylis: turinio juosta atitinka šansus, paaiškinimas ir savo istorija', async ({ p, go, ok }) => {
    await p.setViewportSize({ width: 320, height: 640 }); await go('skrynios/laikrodis'); const w = await p.locator('.ribbon i').evaluateAll((x) => x.map((e) => e.getBoundingClientRect().width)), all = w.reduce((a, b) => a + b, 0), want = [0.001, 0.009, 0.04, 0.09, 0.16, 0.255556, 0.444444]; ok(w.every((x, i) => Math.abs(x / all - want[i]) < 0.004), 'juosta ' + w);
    await p.locator('.dock .btn.main').click(); await p.waitForFunction(() => document.querySelector('.reel.lit')); const small = await p.locator('.odds li').evaluateAll((x) => x.filter((e) => e.getBoundingClientRect().height < 44).length); ok(!small, 'per mažų eilučių ' + small);
    await p.locator('.odds .nm').first().click(); const t = await p.locator('.odds .more').innerText(); ok(/kartą per 1.000 atidarymų/.test(t) && /kainuotų 5.000/.test(t) && /grąžintų 4.800/.test(t) && /iš 1 atidarymo/.test(t), t); ok(await p.locator('.odds .nm').first().getAttribute('aria-expanded') === 'true', 'aria'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'išlenda');
    await p.keyboard.press('Enter'); ok(await p.locator('.odds .more').count() === 0, 'neužsidaro');
  });
};
