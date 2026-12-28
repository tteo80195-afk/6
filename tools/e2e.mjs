// Pilni žaidimų eigos patikrinimai tikroje naršyklėje. node tools/e2e.mjs [pavadinimas]
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/x.js')('playwright');
// Be URL testai patys paleidžia ir sustabdo savo serverį su dist/
let server = null, base = process.env.URL;
if (!base) { const { preview } = await import('vite'); server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }); base = `http://127.0.0.1:${server.httpServer.address().port}/`; }
const only = process.argv[2];
const b = await chromium.launch();
let fail = 0;
const ls = (p, k) => p.evaluate((k) => JSON.parse(localStorage['sk:' + k] ?? 'null'), k);
const test = async (name, fn) => {
  if (only && !name.includes(only)) return;
  const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } });
  await ctx.addInitScript(() => { if (!localStorage['sk:profile']) { localStorage['sk:profile'] = JSON.stringify({ name: 'Testas', hue: 1, adult: true }); localStorage['sk:settings'] = JSON.stringify({ sound: false, theme: 'day', fast: true }); } });
  ctx.setDefaultTimeout(5000); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const go = async (r) => { const [pg, ...sub] = r.split('/'); await p.goto(base + pg + '.html#/' + sub.join('/')); await p.waitForTimeout(350); };
  const ok = (c, m) => { if (!c) throw new Error(m); };
  try { await fn({ p, go, ok, ls: (k) => ls(p, k), ctx }); if (errs.length) throw new Error('puslapio klaida: ' + errs[0]); console.log('✓', name); }
  catch (e) { fail++; console.log('✗', name, '–', e.message.split('\n')[0]); }
  await ctx.close();
};
const T = [];
const it = (n, f) => T.push([n, f]);

it('amžiaus vartai: be patvirtinimo žaidimo nėra', async ({ p, ok, ctx }) => {
  const q = await ctx.newPage(); await q.addInitScript(() => localStorage.clear()); await q.goto(base + 'blyksnis.html#/dice'); await q.waitForTimeout(300);
  ok(await q.locator('.gate').count() === 1 && await q.locator('main').count() === 0, 'vartai nerodomi');
  await q.getByRole('button', { name: 'Taip, man yra 18' }).click(); await q.waitForTimeout(300);
  ok(await q.locator('main').count() === 1, 'neįleido'); void p;
});
it('dice: balansas, istorija ir raundo atkūrimas', async ({ p, go, ok, ls }) => {
  await go('blyksnis/dice');
  for (let i = 0; i < 6; i++) { await p.locator('.first .btn.main').dblclick(); await p.waitForTimeout(1060); }
  await p.waitForTimeout(400);
  const h = await ls('history'), bal = await ls('balance');
  ok(h.length === 6, 'raundų ' + h.length);
  ok(bal === 100_000_000 + h.reduce((s, r) => s + r.payout - r.bet, 0), 'balansas nesutampa');
  await go('index/tikrinti'); await p.getByRole('button', { name: /Atskleisti serverio/ }).click();
  for (const r of h) { await go('index/tikrinti/' + r.id); const t = await p.locator('main').innerText(); ok(t.includes('Baigtis: ' + r.text[0].replace(/(\d)\.(?=\d)/g, '$1,')), 'neatkurta: ' + r.text[0]); }
});
it('minos: raundas išlieka perkrovus, išsiėmimas teisingas', async ({ p, go, ok, ls }) => {
  await go('blyksnis/mines');
  for (let tries = 0; tries < 12; tries++) {
    await p.locator('.first .btn.main').click(); await p.locator('.sea button').nth(tries).click(); await p.waitForTimeout(1000);
    if ((await ls('active')).mines) break;
  }
  const before = await ls('active'); await p.reload(); await p.waitForTimeout(400);
  ok(await p.locator('.sea button.ok').count() === before.mines.open.length, 'būsena dingo');
  await p.locator('.btn.cash').click(); await p.waitForTimeout(200);
  const h = (await ls('history'))[0]; ok(h.payout === 112_500, 'išmoka ' + h.payout);
  ok(await p.evaluate(() => !JSON.parse(localStorage['sk:active']).mines), 'raundas neuždarytas');
});
it('crash: automatinis sustojimas ir perkrovimas skrydžio metu', async ({ p, go, ok, ls }) => {
  await go('blyksnis/crash'); await p.locator('.inp input').nth(1).fill('1,05'); await p.keyboard.press('Enter');
  await p.locator('.first .btn.main').click(); await p.waitForTimeout(80); await p.reload(); await p.waitForTimeout(1800);
  const h = await ls('history'); ok(h.length === 1, 'raundas neužbaigtas'); ok([0, 105_000].includes(h[0].payout), 'išmoka ' + h[0].payout);
});
it('hi-lo: spėjimai ir praleidimas', async ({ p, go, ok, ls }) => {
  await go('blyksnis/hilo'); await p.locator('.first .btn.main').click(); await p.waitForTimeout(100);
  for (let i = 0; i < 4 && (await ls('active')).hilo; i++) { await p.getByRole('button', { name: 'Praleisti kortą' }).click(); await p.waitForTimeout(40); }
  await p.locator('.hl-opt').first().click(); await p.waitForTimeout(80);
  if ((await ls('active')).hilo) await p.locator('.btn.cash').click();
  await p.waitForTimeout(100); ok((await ls('history')).length === 1, 'nėra įrašo');
});
it('automatinis: 4 raundai, ne greičiau kaip po 1 s', async ({ p, go, ok, ls }) => {
  await go('blyksnis/limbo'); await p.getByRole('button', { name: 'Automatiškai' }).click(); await p.locator('.inp input').nth(3).fill('4'); await p.keyboard.press('Enter'); await p.locator('.first .btn.main').click(); await p.waitForTimeout(4600);
  const h = await ls('history'); ok(h.length === 4, 'raundų ' + h.length); ok(h[0].at - h[3].at >= 2990, 'per greitai: ' + (h[0].at - h[3].at));
});
it('limitas ir pertrauka blokuoja statymus', async ({ p, go, ok, ls }) => {
  await go('index/limitai'); await p.getByText('Didžiausias statymas').click(); await p.locator('.inp input').first().fill('5'); await p.keyboard.press('Enter');
  await p.getByRole('button', { name: 'Išsaugoti limitus' }).click(); await go('blyksnis/dice'); await p.locator('.first .btn.main').click(); await p.waitForTimeout(100);
  ok((await ls('history'))?.length !== 1, 'limitas neveikia');
  await go('index/limitai'); await p.getByRole('button', { name: '1 valanda' }).click(); await go('blyksnis/keno'); await p.locator('.first .btn.main').click(); await p.waitForTimeout(100);
  ok(!(await ls('history'))?.length, 'pertrauka neveikia'); ok((await p.locator('main').innerText()).includes('Pertrauka'), 'nerodoma');
});
it('visi puslapiai: be 18+ patvirtinimo žaidimo nėra, juosta matoma', async ({ go, p, ok, ctx }) => {
  const { PAGES } = await import('./pages.mjs'); const fs = await import('node:fs');
  for (const pg of PAGES) { if (!fs.existsSync(pg + '.html')) continue;
    const cx = await b.newContext(), q = await cx.newPage(); await q.goto(base + pg + '.html'); await q.waitForTimeout(150);
    ok(await q.locator('.gate').count() === 1 && await q.locator('main').count() === 0, pg + ': vartai'); await cx.close();
    await go(pg); ok((await p.locator('.strip').innerText()).includes('18+ · žaidimo kreditai be piniginės vertės'), pg + ': žymuo'); }
});
it('du skirtukai: bendra piniginė, raundas neišmokamas dukart', async ({ p, go, ok, ls, ctx }) => {
  await go('blyksnis/mines'); await p.locator('.first .btn.main').click(); await p.waitForTimeout(100);
  const q = await ctx.newPage(); await q.goto(base + 'blyksnis.html#/mines'); await q.waitForTimeout(400);
  for (const x of [p, q]) { const t = x.locator('.sea button').nth(3); if (await t.isEnabled()) await t.click(); await x.waitForTimeout(80); } // antrame skirtuke langelis jau atverstas
  for (const x of [p, q]) if (await x.locator('.btn.cash').count()) { await x.locator('.btn.cash').click({ timeout: 800 }).catch(() => {}); await x.waitForTimeout(80); }
  const h = await ls('history'); ok(h.length === 1, 'įrašų ' + h.length); ok(await ls('balance') === 100_000_000 - 100_000 + h[0].payout, 'balansas');
  ok((await q.locator('.bal strong').innerText()) === (await p.locator('.bal strong').innerText()), 'skirtingi balansai');
});
export { it };
for (const f of (await import('node:fs')).readdirSync(new URL('./e2e', import.meta.url)).sort()) (await import('./e2e/' + f)).default(it);
// Po 4 lygiagrečiai
// DALIS=1/2 – tik pirma pusė testų: dvi dalis galima leisti lygiagrečiai
const [part, parts] = (process.env.DALIS ?? '1/1').split('/').map(Number);
// Garso ir vaizdo sutapimas (50 ms) matuojamas po visų kitų, po vieną: kitaip matuotų ne programą, o mašinos apkrovą
const mine = T.filter((_, i) => i % parts === part - 1), alone = mine.filter(([n]) => n.startsWith('jutimas')), q = mine.filter((x) => !alone.includes(x)); await Promise.all([0, 1, 2, 3].map(async () => { while (q.length) { const [n, f] = q.shift(); await test(n, f); } })); for (const [n, f] of alone) await test(n, f);
await b.close(); await server?.close();
process.exit(fail ? 1 : 0);
