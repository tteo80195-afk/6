/** Pokerio mokykla: visa pamoka su penkiomis rankomis, perkrovimas viduryje, piniginė ir sėklos nepaliestos, 320 px kiekviename ekrane. */
const KEYS = ['balance', 'history', 'stats', 'seeds', 'limits', 'mat', 'poker', 'pokerhist', 'pokerstat'];
/** `dayMs` – šiandien puslapyje praleistas laikas: jis eina visur, todėl nelyginamas. */
const money = (p) => p.evaluate((ks) => Object.fromEntries(ks.map((k) => [k, (localStorage['sk:' + k] ?? null)?.replace(/"dayMs":\d+/, '') ?? null])), KEYS);
const wide = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
/** Atsako bet ką ir eina toliau; grąžina, ar paspaustas perėjimas. */
export async function step(p) {
  const next = p.locator('.mk-foot .btn.main'), c = p.locator('.mk-step');
  if (!(await next.count())) {
    if (await c.locator('.mk-sort').count()) for (let i = 0; i < 4; i++) await c.locator('.mk-hand').nth(i).click();
    else if (await c.locator('.mk-opts .btn, .mk-hand').count()) await c.locator('.mk-opts .btn, .mk-hand').first().click();
    else if (await c.locator('.mk-pick').count()) { for (let i = 0; i < 5; i++) await c.locator('.mk-pick').nth(i).click(); await p.getByRole('button', { name: 'Tikrinti', exact: true }).click(); }
    else if (await c.locator('.mk-start').count()) while (await c.locator('.mk-start').count()) await c.locator('.mk-start').click();
    else await p.getByRole('button', { name: 'Versti šimtą kartų' }).click();
  }
}
export default (it) => {
  it('mokykla: visa pamoka, perkrovimas viduryje, kreditai nepaliesti', async ({ p, go, ok, ls }) => {
    await go('stalas'); await p.getByRole('link', { name: 'Niekada nežaidei? Pradėk nuo mokyklos' }).click(); await p.waitForSelector('.mk-list'); ok(await p.locator('.foot a[href="./mokykla.html"]').count() === 1, 'nėra nuorodos apačioje');
    const before = await money(p); await p.getByRole('link', { name: 'Pradėti 1 pamoką' }).click(); await p.waitForSelector('.mk-step');
    for (let i = 0; i < 20 && !(await p.getByRole('button', { name: 'Dalyti kortas' }).count()); i++) { await step(p); if (i === 2) { const at = (await ls('mokykla')).at[0], t = await p.locator('.mk-step h2').innerText(); ok(at === 2, 'ekranas ' + at); await p.reload(); await p.waitForSelector('.mk-step'); ok(await p.locator('.mk-step h2').innerText() === t, 'perkrovus kitas ekranas'); await step(p); } await p.locator('.mk-foot .btn.main').click(); }
    await p.getByRole('button', { name: 'Dalyti kortas' }).click(); let hands = 0, reload = false;
    for (let i = 0; i < 400 && !(await p.locator('.mk-end').count()); i++) {
      const next = p.locator('.mk-coach .btn.main'), v = (await ls('mokranka'))?.[0];
      if (await next.count()) { ok((await p.locator('.mk-coach p').innerText()).length > 20, 'nėra sakinio'); hands++; await next.click(); }
      else if (await p.locator('.mainacts .call').count()) { if (v?.k === 2 && !reload) { reload = true; await p.reload(); await p.waitForSelector('.mk-play'); ok(JSON.stringify((await ls('mokranka'))[0]) === JSON.stringify(v), 'perkrovus kita ranka'); } await p.locator('.mainacts .call').click({ timeout: 900 }).catch(() => {}); }
      await p.waitForTimeout(60);
    }
    ok(hands === 5 && reload, `rankų ${hands}, perkrauta ${reload}`); const s = await ls('mokykla'); ok(s.done[0] === 1 && s.at[0] === undefined && !(await ls('mokranka'))[0], 'pažanga neįrašyta'); const after = await money(p); for (const k of KEYS) ok(after[k] === before[k], `pasikeitė ${k}: ${before[k]?.slice(0, 80)} → ${after[k]?.slice(0, 80)}`);
    await p.locator('.mk-end').getByRole('link', { name: 'Visos pamokos' }).click(); ok((await p.locator('.mk-prog').innerText()).includes('Baigta 1 iš 10'), 'bendra pažanga');
  });
  it('mokykla: klaviatūra ir sugadinta pažanga', async ({ p, go, ok, ls }) => {
    await go('mokykla/3'); await p.locator('.mk-opts .btn').nth(1).focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(80); ok((await p.locator('.mk-why').innerText()).startsWith('Teisingai'), 'neatsakyta'); await p.keyboard.press('Enter'); await p.waitForTimeout(120); ok((await ls('mokykla')).at[2] === 1, 'Enter netęsia');
    for (const bad of ['{"done":{"x":1},"at":{}}', '{"done":[],"at":5}', 'null', '{"done":{},"at":{"2":99}}']) { await p.evaluate((b) => { localStorage['sk:mokykla'] = b; localStorage['sk:mokranka'] = '{"2":{"l":2,"k":0,"seed":3,"moves":[["raiseTo",3]],"net":[]}}'; }, bad); await p.reload(); await p.waitForTimeout(200); ok(await p.locator('.mk-step').count() === 1 && !(await p.locator('.broken').count()), 'sugedo: ' + bad); }
  });
  it('mokykla: pradžios ir pabaigos testai, perkrovimas, palyginimas greta, 320 px', async ({ p, go, ok, ls }) => {
    await p.setViewportSize({ width: 320, height: 640 }); await go('mokykla'); const before = await money(p), run = async (k, pick) => { for (let i = 0; i < 10; i++) { ok(await wide(p) <= 0, `${k} ${i + 1}: platu`); if (i === 4) { await p.reload(); await p.waitForSelector('.mk-opts'); ok((await ls('moktestas'))[k].length === 4, 'perkrovus dingo atsakymai'); } const o = p.locator('.mk-opts .btn'); await (pick ? o.last() : o.first()).click(); await p.waitForTimeout(50); } ok(await wide(p) <= 0, k + ' rezultatas: platu'); };
    await p.getByRole('link', { name: 'Spręsti pradžios testą' }).click(); await p.waitForSelector('.mk-opts'); await run('a', false); ok((await p.locator('.mk-two').innerText()).includes('dar nespręsta'), 'antras testas dar nespręstas');
    await go('mokykla/pabaiga'); await p.waitForSelector('.mk-opts'); await run('b', true); const t = await p.locator('main').innerText(); ok(/iš 10 teisingai[\s\S]*iš 10 teisingai/.test(t) && /Klaidos dabar kainuoja mažiau|Šįkart klaidos kainavo daugiau|nepasikeitė/.test(t), 'nėra palyginimo');
    await go('mokykla'); ok(await p.locator('.mk-tests .mk-res').count() === 2 && await wide(p) <= 0, 'pradžioje nerodoma'); const after = await money(p); for (const k of KEYS) ok(after[k] === before[k], 'pasikeitė ' + k);
  });
  for (const half of [0, 1]) it(`mokykla: 320 px visuose ekranuose, ${half ? '6–10' : '1–5'} pamokos`, async ({ p, go, ok }) => {
    await p.setViewportSize({ width: 320, height: 640 }); const bad = [];
    for (let l = 1 + 5 * half; l <= 5 + 5 * half; l++) {
      await go('mokykla/' + l); for (let i = 0; i < 20 && !(await p.getByRole('button', { name: 'Dalyti kortas' }).count()); i++) { await step(p); await p.waitForTimeout(40); const w = await wide(p); if (w > 0) bad.push(`${l} pamoka, ${i + 1} ekranas: ${w}`); await p.locator('.mk-foot .btn.main').click(); }
      await p.getByRole('button', { name: 'Dalyti kortas' }).click(); await p.waitForTimeout(400); for (let i = 0; i < 25 && !(await p.locator('.mk-coach').count()); i++) { if (await p.locator('.mainacts .call').count()) await p.locator('.mainacts .call').click({ timeout: 900 }).catch(() => {}); await p.waitForTimeout(100); const w = await wide(p); if (w > 0) bad.push(`${l} pamokos ranka: ${w}`); } ok(await p.locator('.mk-coach').count() === 1, l + ': ranka nesibaigė');
    }
    ok(!bad.length, bad.join('; '));
  });
};
