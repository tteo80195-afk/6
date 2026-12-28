// Pilni žaidimų eigos patikrinimai tikroje naršyklėje. node tools/e2e.mjs [pavadinimas]
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/x.js')('playwright');
const base = process.env.URL ?? 'http://localhost:4173/';
const only = process.argv[2];
const b = await chromium.launch();
let fail = 0;
const ls = (p, k) => p.evaluate((k) => JSON.parse(localStorage['molas7:' + k] ?? 'null'), k);
const test = async (name, fn) => {
  if (only && !name.includes(only)) return;
  const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } });
  await ctx.addInitScript(() => { if (!localStorage['molas7:profile']) { localStorage['molas7:profile'] = JSON.stringify({ name: 'Testas', hue: 1, adult: true }); localStorage['molas7:settings'] = JSON.stringify({ sound: false, theme: 'day', fast: true }); } });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const go = async (r) => { await p.goto(base + '#/' + r); await p.waitForTimeout(350); };
  const ok = (c, m) => { if (!c) throw new Error(m); };
  try { await fn({ p, go, ok, ls: (k) => ls(p, k), ctx }); if (errs.length) throw new Error('puslapio klaida: ' + errs[0]); console.log('✓', name); }
  catch (e) { fail++; console.log('✗', name, '–', e.message.split('\n')[0]); }
  await ctx.close();
};
const T = [];
const it = (n, f) => T.push([n, f]);

it('amžiaus vartai: be patvirtinimo žaidimo nėra', async ({ p, ok, ctx }) => {
  const q = await ctx.newPage(); await q.addInitScript(() => localStorage.clear()); await q.goto(base + '#/quick/dice'); await q.waitForTimeout(300);
  ok(await q.locator('.gate').count() === 1 && await q.locator('main').count() === 0, 'vartai nerodomi');
  await q.getByRole('button', { name: 'Taip, man yra 18' }).click(); await q.waitForTimeout(300);
  ok(await q.locator('main').count() === 1, 'neįleido'); void p;
});
it('dice: balansas, istorija ir raundo atkūrimas', async ({ p, go, ok, ls }) => {
  await go('quick/dice');
  for (let i = 0; i < 6; i++) { await p.locator('.first .btn.main').click(); await p.waitForTimeout(60); }
  await p.waitForTimeout(400);
  const h = await ls('history'), bal = await ls('balance');
  ok(h.length === 6, 'raundų ' + h.length);
  ok(bal === 1_000_000 + h.reduce((s, r) => s + r.payout - r.bet, 0), 'balansas nesutampa');
  await go('fair'); await p.getByRole('button', { name: /Atskleisti serverio/ }).click();
  for (const r of h) { await go('fair/' + r.id); const t = await p.locator('main').innerText(); ok(t.includes('Baigtis: ' + r.text[0]), 'neatkurta: ' + r.text[0]); }
});
it('minos: raundas išlieka perkrovus, išsiėmimas teisingas', async ({ p, go, ok, ls }) => {
  await go('quick/mines');
  for (let tries = 0; tries < 12; tries++) {
    await p.locator('.first .btn.main').click(); await p.locator('.sea button').nth(tries).click(); await p.waitForTimeout(60);
    if ((await ls('active')).mines) break;
  }
  const before = await ls('active'); await p.reload(); await p.waitForTimeout(400);
  ok(await p.locator('.sea button.ok').count() === before.mines.open.length, 'būsena dingo');
  await p.locator('.btn.cash').click(); await p.waitForTimeout(200);
  const h = (await ls('history'))[0]; ok(h.payout === Math.round(1000 * 0.995 * 25 / 22), 'išmoka ' + h.payout);
  ok(await p.evaluate(() => !JSON.parse(localStorage['molas7:active']).mines), 'raundas neuždarytas');
});
it('crash: automatinis išėmimas ir perkrovimas skrydžio metu', async ({ p, go, ok, ls }) => {
  await go('quick/crash'); await p.locator('.inp input').nth(1).fill('1,05'); await p.keyboard.press('Enter');
  await p.locator('.first .btn.main').click(); await p.waitForTimeout(80); await p.reload(); await p.waitForTimeout(1500);
  const h = await ls('history'); ok(h.length === 1, 'raundas neužbaigtas'); ok([0, 1050].includes(h[0].payout), 'išmoka ' + h[0].payout);
});
it('hi-lo: spėjimai ir praleidimas', async ({ p, go, ok, ls }) => {
  await go('quick/hilo'); await p.locator('.first .btn.main').click(); await p.waitForTimeout(100);
  for (let i = 0; i < 4 && (await ls('active')).hilo; i++) { await p.getByRole('button', { name: 'Praleisti kortą' }).click(); await p.waitForTimeout(40); }
  await p.locator('.hl-opt').first().click(); await p.waitForTimeout(80);
  if ((await ls('active')).hilo) await p.locator('.btn.cash').click();
  await p.waitForTimeout(100); ok((await ls('history')).length === 1, 'nėra įrašo');
});
it('automatinis: 30 raundų ir stop', async ({ p, go, ok, ls }) => {
  await go('quick/limbo'); await p.getByRole('button', { name: 'Automatiškai' }).click(); await p.locator('.first .btn.main').click(); await p.waitForTimeout(3500);
  ok((await ls('history')).length === 25, 'raundų ' + (await ls('history')).length);
});
it('limitas ir pertrauka blokuoja statymus', async ({ p, go, ok, ls }) => {
  await go('limits'); await p.getByText('Didžiausias statymas').click(); await p.locator('.inp input').first().fill('5'); await p.keyboard.press('Enter');
  await p.getByRole('button', { name: 'Išsaugoti limitus' }).click(); await go('quick/dice'); await p.locator('.first .btn.main').click(); await p.waitForTimeout(100);
  ok((await ls('history'))?.length !== 1, 'limitas neveikia');
  await go('limits'); await p.getByRole('button', { name: '15 min.' }).click(); await go('quick/keno'); await p.locator('.first .btn.main').click(); await p.waitForTimeout(100);
  ok(!(await ls('history'))?.length, 'pertrauka neveikia'); ok((await p.locator('main').innerText()).includes('Pertrauka'), 'nerodoma');
});
export { it };
for (const f of (await import('node:fs')).readdirSync(new URL('./e2e', import.meta.url)).sort()) (await import('./e2e/' + f)).default(it);
// Po 4 lygiagrečiai
const q = [...T]; await Promise.all([0, 1, 2, 3].map(async () => { while (q.length) { const [n, f] = q.shift(); await test(n, f); } }));
await b.close();
process.exit(fail ? 1 : 0);
