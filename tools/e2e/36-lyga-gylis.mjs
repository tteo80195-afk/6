/** Lygos gylis: greitas kuponas, rungtynių eiga ir statistika, koeficiento šuolis prieš pat paspaudimą. */
import { readFileSync } from 'node:fs';
import { load } from '../bundle.mjs';
/** Futbolo rungtynės, kuriose iki 40 min. krinta vienintelis įvartis – pusės `side` ir tarp 20 ir 35 min. */
const oneGoal = async (side) => {
  const { FairStream, commit } = await load('src/core/sg1.ts'), { run } = await load('src/core/games/sportas.ts'), { paramsOf } = await load('src/lyga/teams.ts');
  for (let i = 0; ; i++) { const server = i.toString(16).padStart(64, '0'), { seq } = run(new FairStream(server, 'gylis', 9001), paramsOf('f', 0, 1)), g = []; for (let k = 0; k < seq.length; k += 2) if (seq[k] <= 40) g.push([seq[k], seq[k + 1]]); if (g.length === 1 && g[0][1] === side && g[0][0] >= 20 && g[0][0] <= 35) return { min: g[0][0], m: { no: 9001, s: 'f', h: 0, a: 1, server, hash: commit(server), client: 'gylis' } }; }
};
const put = (p, m, ago) => p.evaluate(([m, ago]) => { const s = JSON.parse(localStorage['sk:lyga']); s.no = 9002; s.list = [{ ...m, at: Date.now() - ago }]; localStorage['sk:lyga'] = JSON.stringify(s); }, [m, ago]);
export default (it) => {
  for (const [w, h] of [[320, 640], [390, 844], [1440, 900]]) it(`lygos gylis: greitas kuponas ${w} px`, async ({ p, go, ok, ls }) => {
    p.setDefaultTimeout(15000); await p.setViewportSize({ width: w, height: h }); await go('lyga'); if (w < 861) await p.locator('.grab').click(); const rows = p.locator('.quick li'); ok(await rows.count() === 7, 'eilučių ' + await rows.count());
    // Sąrašas po pirmo paspaudimo nepajuda: antras spėjimas – iškart kitas paspaudimas
    const pickAt = (i) => rows.nth(i).locator('div button').first(); await pickAt(4).scrollIntoViewIfNeeded(); const a = await pickAt(5).boundingBox(); await pickAt(4).click(); await p.waitForTimeout(60); const b = await pickAt(5).boundingBox(); ok(Math.abs(a.y - b.y) < 1, `sąrašas pašoko ${b.y - a.y}`); await pickAt(5).click();
    const bar = p.locator('.toslip'); ok((await bar.innerText()).includes(': 2, ×'), 'juosta'); const box = await bar.boundingBox(); ok(box.y >= 0 && box.y + box.height <= h, 'mygtukas už ekrano');
    const small = await p.evaluate(() => [...document.querySelectorAll('.quick button, .centre > .seg button')].filter((e) => { const r = e.getBoundingClientRect(); return r.height < 43.9 || r.width < 43.9; }).length); ok(!small, 'mažų taikinių ' + small); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'išlenda');
    await bar.click(); await p.locator('.slip .btn.main').click(); await p.waitForTimeout(150); const s = await ls('lygos-spejimai'); ok(s.length === 1 && s[0].legs.length === 2 && s[0].legs.every((l) => Object.keys(l).length === 2) && s[0].odds === Math.floor(95 / s[0].p + 1e-9) / 100, 'kuponas ' + JSON.stringify(s[0]?.legs)); ok(await ls('balance') === 1e8 - s[0].stake, 'balansas');
  });
  it('lygos gylis: statistika sutampa su rezultatu', async ({ p, go, ok }) => {
    p.setDefaultTimeout(15000); await p.setViewportSize({ width: 320, height: 640 }); await go('lyga'); await p.locator('.ticker .live', { hasText: 'Krepšinis' }).first().click(); await p.getByRole('button', { name: 'Statistika', exact: true }).click(); await p.waitForTimeout(100);
    const read = () => p.evaluate(() => ({ sc: document.querySelector('.board .sc strong').textContent.split(':').map(Number), rows: Object.fromEntries([...document.querySelectorAll('.tally dl div')].map((d) => [d.querySelector('dt').textContent, [...d.querySelectorAll('dd')].map((x) => Number(x.textContent.replace(',', '.')))])) }));
    for (let i = 0; i < 6; i++) { const { sc, rows: r } = await read(); for (const s of [0, 1]) ok(2 * r['Dvitaškiai'][s] + 3 * r['Tritaškiai'][s] + r['Baudų taškai'][s] === sc[s], `taškai ${JSON.stringify(r)} ≠ ${sc}`); ok(r['Didžiausia persvara'][sc[0] > sc[1] ? 0 : 1] >= Math.abs(sc[0] - sc[1]), 'persvara'); await p.waitForTimeout(400); }
    ok(await p.locator('.form').count() === 2 && await p.locator('.form i').count() === 10 && await p.locator('.tally ul li').count() >= 2, 'nėra formos ar tarpusavio rungtynių'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.board *, .tally *, .events *')].every((e) => { const r = e.getBoundingClientRect(); return r.left >= -0.5 && r.right <= innerWidth + 0.5; })), 'išlenda 320 px');
  });
  for (const side of [0, 1]) it(`lygos gylis: įvartis prieš pat paspaudimą, ${side ? 'svečiai' : 'namai'}`, async ({ p, go, ok, ls }) => {
    p.setDefaultTimeout(15000); const { min, m } = await oneGoal(side); await go('lyga'); await put(p, m, (min - 12) * 1000); await p.reload(); await p.waitForTimeout(300); ok(await p.locator('.board h1').first().innerText().then((t) => /varpai/i.test(t)), 'ne tos rungtynės');
    await p.getByRole('button', { name: 'Eiga', exact: true }).click(); ok(await p.locator('.story li').count() === 0, 'būsimas įvartis išduotas'); await p.getByRole('button', { name: 'Spėjimai', exact: true }).click();
    // Spėjimas už pusę, kuriai netrukus įmuš. Paspaudžiama iškart, kai koeficientas pasikeičia.
    await p.locator('.markets .odd').nth(side ? 0 : 2).click(); await p.evaluate(() => new Promise((done) => { const n = () => Number(document.querySelector('.price dd').textContent.replace(/\s/g, '').replace(',', '.')), a = n(), t = setInterval(() => { if (n() > a * 1.3) { clearInterval(t); done(); } }, 5); }));
    ok(await p.locator('.markets .mv').count() > 0, 'nėra rodyklės'); ok(/buvo/.test(await p.locator('.legs').innerText()), 'neparodyta, kiek buvo');
    await p.getByRole('button', { name: 'Eiga', exact: true }).click(); const t = await p.locator('.story li').first().innerText(); ok(t.includes(min + '′') && t.includes('išsiveržia į priekį') && t.includes(side ? '0:1' : '1:0') && /\d+ % → \d+ %/.test(t), 'įvykis: ' + t); ok(await p.locator('.story li').count() === 1, 'įvykių skaičius');
    await p.locator('.slip .btn.main').click(); await p.waitForTimeout(150); ok((await ls('lygos-spejimai')).length === 1, 'pakilęs koeficientas neturi stabdyti');
  });
  it('lygos gylis: nukritęs koeficientas pirmu paspaudimu nepriimamas', async ({ p, go, ok, ls }) => {
    p.setDefaultTimeout(15000); const { min, m } = await oneGoal(0); await go('lyga'); await put(p, m, (min - 12) * 1000); await p.reload(); await p.waitForTimeout(300); await p.locator('.markets .odd').first().click();
    await p.evaluate(() => new Promise((done) => { const n = () => Number(document.querySelector('.price dd').textContent.replace(/\s/g, '').replace(',', '.')), a = n(), t = setInterval(() => { if (n() < a * 0.9) { clearInterval(t); document.querySelector('.slip .btn.main').click(); done(); } }, 5); })); await p.waitForTimeout(100);
    ok(!(await ls('lygos-spejimai'))?.length && await p.getByText('Koeficientas ką tik pasikeitė').count() === 1, 'priimta be įspėjimo'); await p.locator('.slip .btn.main').click(); await p.waitForTimeout(150); ok((await ls('lygos-spejimai')).length === 1, 'antras paspaudimas nepriimtas');
  });
  it('lygos gylis: kalibravimo santrauka sutampa su simuliacija', async ({ ok }) => {
    const { K } = await load('src/lyga/kalibravimas.ts'), D = JSON.parse(readFileSync('src/data/kalibravimas.json', 'utf8')); for (const s of ['f', 'k', 't']) ok(K[s].n === D[s].n && K[s].live === D[s].live.reduce((a, b) => a + b.n, 0) && K[s].pre.length === D[s].pre.length && K[s].pre.every(([p, h], i) => p === Math.round(D[s].pre[i].p * 1e5) && h === Math.round(D[s].pre[i].hit * 1e5)), s);
  });
};
