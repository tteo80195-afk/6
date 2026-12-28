import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
/** Tikras kambarių serveris atskiru procesu; kiekvienas testas turi savo prievadą ir savo būsenos failą. */
const start = (port, dir) => new Promise((ok, no) => { const c = spawn(process.execPath, ['serveris/kambariai.mjs'], { env: { ...process.env, PORT: port, BUSENA: join(dir, 'b.json') } }); c.stdout.on('data', (d) => /Kambariai/.test(d) && ok(c)); c.stderr.on('data', (d) => no(new Error(String(d)))); setTimeout(() => no(new Error('serveris nepasileido')), 8000).unref(); });
const pair = async (ctx, p, port, names = ['Ona', 'Jonas']) => {
  const u = `http://localhost:${port}/dvikova.html#/kambarys`, q = await ctx.newPage(); for (const x of [p, q]) { await x.goto(u); await x.waitForTimeout(300); }
  await p.getByLabel(/Vardas/).fill(names[0]); await q.getByLabel(/Vardas/).fill(names[1]); await p.getByRole('button', { name: 'Sukurti kambarį' }).click(); const code = await p.locator('.code').innerText();
  await q.getByLabel('Kambario kodas').fill(code); await q.getByRole('button', { name: 'Prisijungti' }).click(); return { q, code };
};
const chips = async (x) => (await x.locator('.chips').allInnerTexts()).map((t) => +t.replace(/\D/g, ''));
const lockBtn = (x) => x.getByRole('button', { name: /^Užrakinti/ }), done = (x) => x.waitForFunction(() => /Laimėjai|Laimi|Lygiosios/i.test(document.querySelector('.dv-say')?.textContent ?? ''), null, { timeout: 20000 });
const withServer = async (port, f) => { const dir = mkdtempSync(join(tmpdir(), 'kamb-')); let c = await start(port, dir); try { await f({ restart: async () => { await new Promise((r) => { c.on('exit', r); c.kill('SIGTERM'); }); c = await start(port, dir); }, stop: () => c.kill('SIGTERM') }); } finally { await new Promise((r) => { c.on('exit', r); c.kill('SIGTERM'); }); rmSync(dir, { recursive: true, force: true }); } };

export default (it) => {
  it('kambarys: du langai sužaidžia raundus per serverį, balansas nesikeičia', ({ p, ok, ls, ctx }) => withServer(8791, async () => {
    const { q } = await pair(ctx, p, 8791), b0 = await ls('balance'); for (const g of ['Moneta', 'Kauliukai', 'Minos']) {
      await p.getByRole('button', { name: g, exact: true }).click(); await q.waitForFunction((g) => document.querySelector('.room-set .seg [aria-pressed=true]')?.textContent === g, g); const old = await p.locator('.dv-say').innerText(); await lockBtn(p).click(); await q.waitForFunction(() => /jau užrakino/.test(document.querySelector('.dv-say').textContent)); await lockBtn(q).click(); void old;
      await Promise.all([done(p), done(q)]); const [a, b] = [await chips(p), await chips(q)]; ok(a[0] + a[1] === 2000 && a[0] === b[1] && a[1] === b[0], g + ' taškai ' + a + ' / ' + b); ok(/Baigtį perskaičiavo/.test(await p.locator('.dv-say').innerText()) && /Baigtį perskaičiavo/.test(await q.locator('.dv-say').innerText()), g + ': naršyklė nepatvirtino'); for (const x of [p, q]) ok(!(await x.locator('.note.bad').count()), g + ': liko klaida ' + (await x.locator('.note.bad').allInnerTexts()));
    } ok((await ls('balance')) === b0, 'pasikeitė kreditų balansas');
  }));
  it('kambarys: tyčia pralaimėjus viską abiejų kreditai lieka tie patys', ({ p, ok, ls, ctx }) => withServer(8794, async () => {
    const other = await ctx.browser().newContext({ viewport: { width: 390, height: 844 } }); await other.addInitScript(() => { localStorage['sk:profile'] ??= JSON.stringify({ name: 'B', adult: true }); }); const { q } = await pair({ newPage: () => other.newPage() }, p, 8794, ['Ona', 'Tycia']);
    const money = (x) => x.evaluate(() => { const g = (k) => JSON.parse(localStorage['sk:' + k] ?? 'null'); return JSON.stringify([g('balance'), g('stats'), g('history'), g('mat'), g('session')?.wagered, g('session')?.returned, g('limits')?.dayLoss]); }), A = await money(p), B = await money(q); void ls;
    await q.evaluate(() => { const s = WebSocket.prototype.send; WebSocket.prototype.send = function (x) { if (!String(x).includes('atskleisti')) s.call(this, x); }; }); await p.locator('.room-set').getByRole('button', { name: '500', exact: true }).click(); await q.waitForFunction(() => /500/.test(document.querySelector('.dv-dock .btn.main').textContent));
    for (const want of [1500, 2000]) { await lockBtn(q).click(); await lockBtn(p).click(); await p.waitForFunction((w) => +document.querySelector('.chips').textContent.replace(/\D/g, '') === w, want, { timeout: 14000 }); }
    ok((await money(p)) === A, 'laimėtojo kreditai pasikeitė'); ok((await money(q)) === B, 'pralaimėjusiojo kreditai pasikeitė'); await other.close();
  }));
  it('kambarys: dingus vienam raundas baigiasi per 10 s, serverio perkrovimas kambario nesugriauna', ({ p, ok, ctx }) => withServer(8792, async ({ restart }) => {
    const { q, code } = await pair(ctx, p, 8792); await p.waitForFunction(() => document.querySelectorAll('.chips').length === 2);
    await restart(); await p.waitForFunction(() => !/nutrūko/.test(document.querySelector('.room-bar').textContent) && !/dingo/.test(document.querySelector('.ring').textContent), null, { timeout: 12000 }); ok((await p.locator('.code').innerText()) === code, 'dingo kambarys');
    // Antras langas užrakina, bet atskleidimo žinutės neišsiunčia – lyg būtų dingęs ryšys
    await q.evaluate(() => { const s = WebSocket.prototype.send; WebSocket.prototype.send = function (x) { if (!String(x).includes('atskleisti')) s.call(this, x); }; }); await lockBtn(q).click(); await lockBtn(p).click(); await p.waitForTimeout(300); await q.close(); const t = Date.now(); await p.waitForFunction(() => /neatskleidė/.test(document.querySelector('.dv-say').textContent), null, { timeout: 14000 }); ok(Date.now() - t < 11500, 'per ilgai'); ok((await chips(p))[0] === 1050, 'taškai ' + (await chips(p)));
  }));
  it('kambarys: tas pats vardas, trečias žaidėjas ir pakeistas skaičius', ({ p, ok, ctx }) => withServer(8793, async () => {
    const { q, code } = await pair(ctx, p, 8793), z = await ctx.newPage(); await z.goto('http://localhost:8793/dvikova.html#/kambarys'); await z.waitForTimeout(300); await z.getByLabel(/Vardas/).fill('ONA'); await z.getByLabel('Kambario kodas').fill(code); await z.getByRole('button', { name: 'Prisijungti' }).click(); await z.waitForSelector('[role=alert]'); ok(/toks vardas/.test(await z.locator('[role=alert]').innerText()), 'priimtas tas pats vardas'); await z.getByLabel(/Vardas/).fill('Petras'); await z.getByRole('button', { name: 'Prisijungti' }).click(); await z.waitForFunction(() => /du žaidėjai/.test(document.querySelector('[role=alert]')?.textContent ?? '')); 
    await q.evaluate(() => { const s = WebSocket.prototype.send; WebSocket.prototype.send = function (x) { s.call(this, String(x).includes('atskleisti') ? String(x).replace(/[0-9a-f]{64}/, 'ab'.repeat(32)) : x); }; }); await lockBtn(q).click(); await lockBtn(p).click(); await p.waitForFunction(() => /pakeitė savo skaičių/.test(document.querySelector('.dv-say').textContent)); ok((await chips(p))[0] === 1050, 'žetonai');
  }));
  it('dvikova: keturi žaidimai, balansas ir atkūrimas tikrinimo puslapyje', async ({ p, go, ok, ls }) => {
    for (const g of ['moneta', 'kauliukai', 'kortos', 'minos']) { await go('dvikova/' + g); await p.waitForTimeout(2300); await p.locator('.dv-dock .btn.main').dblclick(); await p.waitForFunction((g) => JSON.parse(localStorage['sk:history'] ?? '[]')[0]?.game === 'dv-' + g, g, { timeout: 15000 }); }
    const h = await ls('history'); ok(h.length === 4, 'raundų ' + h.length); ok((await ls('balance')) === 100_000_000 + h.reduce((s, r) => s + r.payout - r.bet, 0), 'balansas'); for (const r of h) { await go('index/tikrinti/' + r.id); const t = await p.locator('main').innerText(); ok(t.includes('Baigtis: ' + r.text[0].replace(/(\d)\.(?=\d)/g, '$1,')) && t.includes('Slapti dalyvių skaičiai'), 'neatkurta ' + r.game + ' ' + r.text[0]); }
  });
  it('dvikova: katilas, lenktynės ir turnyras su perkrovimu viduryje', async ({ p, go, ok, ls }) => {
    await go('dvikova/katilas'); await p.locator('.dv-dock .btn.main').click(); await p.waitForFunction(() => JSON.parse(localStorage['sk:history'] ?? '[]').length === 1, null, { timeout: 15000 }); await go('dvikova/lenktynes'); await p.waitForTimeout(2300); await p.locator('.dv-dock .btn.main').click(); await p.waitForFunction(() => JSON.parse(localStorage['sk:history']).length === 2, null, { timeout: 15000 });
    await go('dvikova/turnyras'); await p.locator('.dv-dock .btn.main').click(); ok((await ls('active'))['dv-turnyras'], 'neprasidėjo'); await p.reload(); await p.waitForTimeout(400); for (let i = 0; i < 4 && (await ls('history')).length < 3; i++) { await p.getByRole('button', { name: 'Žaisti dvikovą' }).click(); await p.waitForFunction(() => !document.querySelector('.dv-dock .btn.main').disabled, null, { timeout: 20000 }); }
    const h = await ls('history'); ok(h.length === 3 && h[0].game === 'dv-turnyras', 'nebaigta'); ok((await ls('balance')) === 100_000_000 + h.reduce((s, r) => s + r.payout - r.bet, 0), 'balansas'); await go('dvikova/lentele'); ok((await p.locator('.board tbody tr').count()) >= 8, 'lentelė');
  });
};
