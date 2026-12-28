import { readFileSync } from 'node:fs';
const EV = JSON.parse(readFileSync(new URL('../../src/data/bjkaina.json', import.meta.url), 'utf8'));
const KEY = ['h', 's', 'd', 'p'];
/** Langelis iš to, kas matoma ekrane: dvi žaidėjo kortos ir dalytojo korta. */
const spot = (p) => p.evaluate(() => { const v = (e) => { const t = e.querySelector('b').textContent; return t === 'A' ? 1 : /[JQK]/.test(t) ? 10 : +t; }, s = [...document.querySelectorAll('.bjt .bj-side')], up = v(s[0].querySelector('.card')), [a, b] = [...s[1].querySelectorAll('.card')].map(v).sort((x, y) => x - y); return { col: up === 1 ? 9 : up - 2, row: a === b ? 'p' + a : a === 1 ? 's' + (b >= 8 ? 19 : b + 11) : 'h' + (a + b <= 8 ? 8 : a + b >= 17 ? 17 : a + b) }; });
const best = (x) => { const e = EV[x.row][x.col]; return e.indexOf(Math.max(...e)); };
const money = (p) => p.evaluate(() => JSON.stringify(['balance', 'history', 'stats', 'active', 'session', 'ledger', 'bjskill'].map((k) => { const v = JSON.parse(localStorage['sk:' + k] ?? 'null'); if (k === 'session' && v) { delete v.last; delete v.by; } return k === 'ledger' ? null : v; })));
export default (it) => {
  it('aksomas treniruoklis: klaviatūra, kaina, žemėlapis, kreditai nejuda', async ({ p, go, ok, ls }) => {
    await go('aksomas/treniruoklis'); const before = await money(p); let n = 0, bad = 0;
    for (let i = 0; i < 24; i++) { const x = await spot(p), b = best(x), wrong = i % 3 === 0, m = wrong ? (b === 0 ? 1 : 0) : b; await p.keyboard.press(KEY[m]); n++;
      const v = await p.locator('.bjt .verdict').innerText();
      if (wrong) { bad++; const c = ((EV[x.row][x.col][b] - EV[x.row][x.col][m]) / 1000).toFixed(1).replace('.', ','); ok(/^Geriau/.test(v) && v.includes(`${c} %`), `${JSON.stringify(x)}: ${v}, laukta ${c}`); ok(+(await p.locator(`[data-k="${x.row}-${x.col}"] b`).innerText()) >= 1, 'žemėlapyje klaidos nėra'); await p.waitForTimeout(270); ok(await p.locator('.bjt .tip').count() === 1, 'paaiškinimas dingo pats'); }
      else ok(/^Teisingai/.test(v), `${JSON.stringify(x)}: ${v}`);
      if (i === 1) { await p.waitForTimeout(950); ok(!/^Teisingai/.test(await p.locator('.bjt .verdict').innerText()), 'kita ranka neatėjo pati'); } else { if (!wrong) await p.waitForTimeout(270); await p.keyboard.press('Space'); } }
    const c = Object.values(await ls('bjtren')); ok(c.reduce((s, x) => s + x.n, 0) === n && c.reduce((s, x) => s + x.bad, 0) === bad, 'atsakymai neįsiminti');
    ok((await money(p)) === before, 'treniruoklis pakeitė kreditus, istoriją ar statistiką'); await p.reload(); await p.waitForTimeout(350); ok((await p.locator('.bjt .kv').innerText()).includes(`${n - bad} / ${n}`), 'po perkrovimo dingo'); ok((await money(p)) === before, 'po perkrovimo');
    await p.getByRole('button', { name: 'Klaidų kaina' }).click(); await p.locator('.bjmap-top').getByRole('button', { name: 'Imti' }).click(); ok(await p.locator('[data-k="h16-4"]').innerText() === '27', 'kainų lentelė');
    await p.getByRole('button', { name: 'Pradėti žemėlapį iš naujo' }).click(); await p.getByRole('button', { name: 'Ištrinti', exact: true }).click(); ok(!Object.keys(await ls('bjtren')).length, 'neištrinta');
  });
  it('aksomas treniruoklis: telefone telpa, rinkiniai veikia, sugadinti įrašai atmetami', async ({ p, go, ok, ls }) => {
    const bad = []; await go('aksomas/treniruoklis'); await p.evaluate(() => { localStorage['sk:bjtren'] = '{"h99-1":{"n":1}}'; }); await p.reload(); await p.waitForTimeout(300); ok(!(await p.locator('main').innerText()).match(/NaN|undefined/), 'sugadintas įrašas');
    for (const en of [0, 1]) { await p.evaluate((en) => { localStorage['sk:lang'] = en ? '"en"' : '"lt"'; }, en); await p.reload();
      for (const [w, h] of [[320, 568], [360, 640], [390, 844], [1440, 900]]) { await p.setViewportSize({ width: w, height: h }); await p.reload(); await p.waitForTimeout(300); await p.evaluate(() => scrollTo(0, 0));
        const look = () => p.evaluate(() => { const o = [], R = (e) => e.getBoundingClientRect(); if (document.documentElement.scrollWidth > innerWidth) o.push('perteklius ' + document.documentElement.scrollWidth); for (const b of document.querySelectorAll('.bjt button, .bjmap button')) { const r = R(b); if (innerWidth < 860 && (r.height < 43.5 || r.width < 43.5)) o.push(`${b.textContent} ${Math.round(r.width)}×${Math.round(r.height)}`); if (b.scrollWidth > b.clientWidth + 1) o.push('netelpa: ' + b.textContent); }
          for (const b of document.querySelectorAll('.bjt .acts .btn')) { const r = R(b), e = document.elementFromPoint(r.x + r.width / 2, r.bottom - 4); if (innerHeight > 600 && !b.contains(e)) o.push('nepasiekiamas: ' + b.textContent); } for (const e of document.querySelectorAll('.mc')) if (e.scrollWidth > e.clientWidth + 1) { o.push('langelis ' + e.textContent); break; } return o; });
        const add = async (s) => { for (const x of await look()) bad.push(`${en ? 'EN' : 'LT'} ${w}×${h} ${s}: ${x}`); }; await add('klausimas'); const x = await spot(p); await p.locator('.bjt .acts .btn').nth(best(x) === 0 ? 1 : 0).click(); await p.evaluate(() => scrollTo(0, 0)); await add('klaida'); await p.locator('.bjmap-top .seg button').nth(1).click(); await p.evaluate(() => scrollTo(0, 0)); await add('kaina'); } }
    ok(!bad.length, bad.slice(0, 6).join('; ')); await p.evaluate(() => { localStorage['sk:lang'] = '"lt"'; }); await p.reload();
    for (const [name, re] of [['Be tūzo', /^h/], ['Su tūzu', /^s/], ['Poros', /^p/]]) { await p.locator('.bjt .seg').getByRole('button', { name, exact: true }).click(); for (let i = 0; i < 12; i++) { const x = await spot(p); ok(re.test(x.row), `${name}: ${x.row}`); await p.getByRole('button', { name: 'Kita ranka' }).click(); } } ok((await ls('bjtrenset')).kind === 'pair', 'rinkinys neįsimintas');
  });
};
