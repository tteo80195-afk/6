/** Parašo momentai: kiekvienas smūgio garsas turi prasidėti ne toliau kaip 50 ms nuo to, kas matoma. Garso laikas – iš Web Audio laikrodžio, vaizdo – iš naršyklės animacijų laiko juostos. */
const spy = () => {
  window.__g = []; window.__v = []; navigator.vibrate = (x) => { window.__v.push([performance.now(), x]); return true; };
  const set = AudioParam.prototype.setValueAtTime; AudioParam.prototype.setValueAtTime = function (v, t) { this.__v ??= v; return set.call(this, v, t); };
  const st = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (t = 0) { window.__g.push([performance.now() + (Math.max(t, this.context.currentTime) - this.context.currentTime) * 1000, Math.round(this.frequency.__v ?? 0)]); return st.call(this, t); };
};
export default (it) => {
  const near = (list, t) => Math.min(...list.map((x) => Math.abs(x - t))), start = async (p, go, r) => { await p.addInitScript(spy); await go(r); await p.evaluate(() => { const s = JSON.parse(localStorage['sk:settings']); localStorage['sk:settings'] = JSON.stringify({ ...s, sound: true, volume: 0.3, vibro: true, fast: false }); }); await p.reload(); await p.waitForTimeout(500); };
  const g = (p, hz) => p.evaluate((f) => window.__g.filter((x) => x[1] === f).map((x) => x[0]), hz), anim = (p, sel, name) => p.evaluate(([s, n]) => [...document.querySelectorAll(s)].flatMap((e) => e.getAnimations().filter((a) => a.animationName === n).map((a) => a.startTime + a.effect.getTiming().delay)), [sel, name]);
  const all = (ok, what, sounds, seen) => { ok(sounds.length >= seen.length && seen.length > 0, `${what}: garsų ${sounds.length}, vaizdų ${seen.length}`); const d = Math.max(...seen.map((t) => near(sounds, t))); ok(d <= 50, `${what}: garsas nuo vaizdo ${Math.round(d)} ms`); };
  it('jutimas: moneta ir skrynios dangtis', async ({ p, go, ok }) => {
    await start(p, go, 'dvikova/moneta'); await p.locator('main .btn.main').click(); await p.waitForTimeout(300); const a = await anim(p, '.coin', 'toss'); all(ok, 'moneta', await g(p, 230), [576, 756, 864].map((x) => a[0] + x)); await p.waitForTimeout(500); ok((await p.evaluate(() => window.__v)).length >= 2, 'nėra vibracijos');
    await p.goto(p.url().replace(/dvikova.*/, 'skrynios.html#/pajuris')); await p.waitForTimeout(500); await p.locator('main .btn.main').click(); await p.waitForTimeout(250); const l = await anim(p, '.lid', 'lift'); all(ok, 'dangtis', await g(p, 110), [l[0] + 0.69 * 620]);
  });
  it('jutimas: būgnai ir siūlas', async ({ p, go, ok }) => {
    await start(p, go, 'bugnai/gintaras'); await p.locator('main .btn.main').click(); const t = await p.evaluate(() => performance.now()); await p.waitForTimeout(1900); const s = await g(p, 118); ok(s.length >= 5, 'būgnų garsų ' + s.length); const d = s.slice(1, 5).map((x, i) => x - s[i]); ok(d.every((x) => Math.abs(x - 165) <= 50), 'tarpai ' + d.map(Math.round)); ok(s[0] > t - 200, 'laikas');
    await p.goto(p.url().replace(/bugnai.*/, 'blyksnis.html#/crash')); await p.waitForTimeout(500); await p.evaluate(() => { window.__t = 0; new MutationObserver(() => { if (!window.__t && /Siūlas trūko\./.test(document.querySelector('.stage').innerText)) window.__t = performance.now(); }).observe(document.querySelector('main'), { subtree: true, childList: true, characterData: true }); });
    for (let i = 0; i < 8; i++) { await p.locator('main .btn.main').click(); await p.waitForFunction(() => !JSON.parse(localStorage['sk:active']).crash, null, { timeout: 30000 }); await p.waitForTimeout(80); if (await p.evaluate(() => window.__t)) break; await p.waitForTimeout(900); }
    const seen = await p.evaluate(() => window.__t); if (seen) all(ok, 'siūlas', await g(p, 520), [seen]);
  });
  it('jutimas: rutuliukas', async ({ p, go, ok }) => {
    await start(p, go, 'aksomas/rulete'); const b = await p.locator('.rboard svg').boundingBox(); await p.mouse.click(b.x + b.width * 0.5, b.y + b.height * 0.3); await p.locator('main .btn.main').click(); await p.waitForTimeout(4500); const all2 = await p.evaluate(() => window.__g), k = all2.filter((x) => x[1] > 1450 && x[1] <= 2000).map((x) => x[0]), end = all2.filter((x) => x[1] === 330).map((x) => x[0]);
    ok(k.length === 5 && end.length >= 1, `stuktelėjimų ${k.length}, pabaigų ${end.length}`); const want = [0.745, 0.83, 0.895, 0.94, 0.972].map((x) => (1 - x) * 4000), got = k.map((x) => end.at(-1) - x); ok(want.every((x, i) => Math.abs(x - got[i]) <= 50), 'laikai ' + got.map(Math.round) + ' vietoj ' + want.map(Math.round));
  });
  it('jutimas: kortų dalinimas', async ({ p, go, ok }) => {
    await start(p, go, 'stalas'); await p.getByRole('button', { name: 'Sėsti prie stalo' }).click(); await p.waitForSelector('.hole.fly .card'); const f = await anim(p, '.hole .card', 'fly'); ok(f.length === 12, 'skrendančių kortų ' + f.length); all(ok, 'kortos', await g(p, 150), f.map((x) => x + 240)); const o = await anim(p, '.hole.mine .card', 'over'); all(ok, 'atvertimas', await g(p, 170), [o[0] + 170]);
  });
};
