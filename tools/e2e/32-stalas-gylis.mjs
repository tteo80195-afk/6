/** Stalo gylis: ėjimas iš anksto, tikslus statymo dydis, rankos eiga ir varžovo įpročiai prie stalo. */
import { readFileSync } from 'node:fs';
const SIZES = [[320, 640], [360, 640], [360, 740], [390, 844], [1440, 900]];
/** Ne greitasis režimas: botai galvoja, todėl spėjama pasirinkti iš anksto. */
const seat = async ({ p, go }, w, h, n = '6') => {
  await p.setViewportSize({ width: w, height: h }); await go('stalas'); await p.evaluate(() => { localStorage['sk:settings'] = JSON.stringify({ sound: false, theme: 'day', fast: false }); }); await p.reload();
  await p.locator('.lob-form .seg').nth(1).getByRole('button', { name: n, exact: true }).click(); await p.getByRole('button', { name: 'Sėsti prie stalo' }).click();
};
/** Laukia mano eilės; pasibaigus rankai pradeda kitą, kitaip atsako. `stop` nutraukia laukimą. */
const until = async (p, stop, move = true) => {
  const t0 = Date.now(); while (Date.now() - t0 < 60000) {
    if (await stop()) return true; const next = p.getByRole('button', { name: 'Kita ranka' }), up = p.getByRole('button', { name: /Papildyti iki/ }).first(), call = p.locator('.bets .btn.call');
    for (const b of [next, up, ...(move ? [call] : [])]) if (await b.isVisible().catch(() => false)) { await b.click({ timeout: 300 }).catch(() => {}); break; } await p.waitForTimeout(40);
  } return false;
};
/** Mygtukai telpa ekrane, tekstas jų neišlenda, lytėjimo plotas bent 44 px. */
const fits = (p, sel, touch) => p.evaluate(([sel, touch]) => {
  const out = [], b = [...document.querySelectorAll(sel)].filter((e) => e.getBoundingClientRect().width); if (!b.length) out.push('nerasta ' + sel);
  for (const e of b) { const r = e.getBoundingClientRect(), t = (e.textContent || e.className).slice(0, 18); if (r.left < 0 || r.right > innerWidth + 0.5) out.push(`${t}: už ekrano`); if (e.scrollWidth > e.clientWidth + 1) out.push(`${t}: tekstas netelpa`); if (touch && (r.width < 43.5 || r.height < 43.5)) out.push(`${t}: ${Math.round(r.width)}×${Math.round(r.height)}`); }
  for (const [i, x] of b.entries()) for (const y of b.slice(i + 1)) { if (x.contains(y)) continue; const a = x.getBoundingClientRect(), c = y.getBoundingClientRect(); if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 0.5 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 0.5) out.push(`dengiasi: ${x.textContent} ir ${y.textContent}`); }
  if (document.documentElement.scrollWidth > innerWidth) out.push('horizontalus perteklius'); return out;
}, [sel, touch]);
/** Kontrastas, vardai ir ARIA prie gyvo stalo (prieinamumo testas tikrina tik lobį). */
const axe = readFileSync(new URL('../../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const clean = async (p, at) => { await p.waitForTimeout(400); await p.evaluate(axe); return (await p.evaluate(async () => (await axe.run(document.querySelector('.play'), { resultTypes: ['violations'] })).violations.filter((v) => ['serious', 'critical'].includes(v.impact)).flatMap((v) => v.nodes.map((n) => v.id + ' ' + n.target.join(' '))))).map((x) => at + ': ' + x); };
export default (it) => {
  it('stalo gylis: prieinamumas prie gyvo stalo', async (t) => {
    const { p, ok } = t; await seat(t, 390, 844); await p.emulateMedia({ reducedMotion: 'reduce' }); const bad = [], a = p.locator('.ahead .btn').first();
    ok(await until(p, () => a.isVisible()), 'nebuvo progos rinktis'); await a.click(); bad.push(...await clean(p, 'pasirinkta')); ok(await until(p, async () => (await p.locator('.bets').isVisible()) && (await p.locator('.board .card').count()) > 0), 'nėra flopo'); bad.push(...await clean(p, 'statymas'));
    await p.locator('.tapseat').nth(2).click(); bad.push(...await clean(p, 'eiga')); ok(!bad.length, bad.slice(0, 5).join('; '));
  });
  for (const [w, h] of SIZES) it(`stalo gylis ${w}×${h}: dydis, eiga ir ėjimas iš anksto telpa`, async (t) => {
    const { p, ok } = t, touch = w < 860; await seat(t, w, h, w === 320 ? '9' : '6'); const bad = [];
    ok(await until(p, () => p.locator('.stp').first().isVisible()), 'nebuvo progos kelti'); bad.push(...await fits(p, '.bets button, .bets .exact', touch));
    await p.locator('.pot button').click(); await p.waitForSelector('.peek'); bad.push(...await fits(p, '.peek, .peek .btn', touch));
    ok(await p.evaluate(() => { const a = document.querySelector('.peek').getBoundingClientRect(), b = document.querySelector('.seat.me .hole').getBoundingClientRect(), d = document.querySelector('.acts-bar').getBoundingClientRect(); return a.bottom <= b.top + 1 && a.bottom <= d.top; }), 'eiga dengia tavo kortas arba mygtukus');
    await p.keyboard.press('Escape'); ok(!(await p.locator('.peek').count()), 'Esc neuždaro');
    ok(await until(p, () => p.locator('.ahead').isVisible()), 'nebuvo progos rinktis iš anksto'); bad.push(...await fits(p, '.ahead button', touch)); ok(!bad.length, [...new Set(bad)].join('; '));
  });
  it('stalo gylis: iš anksto pasirinktas metimas įvykdomas, o atsakymas į pasikeitusią sumą – ne', async (t) => {
    const { p, ok, ls } = t; await seat(t, 390, 844); let folds = 0, kept = 0, dropped = 0, wrong = [];
    const t0 = Date.now(); while (Date.now() - t0 < 58000 && (!folds || !kept || !dropped)) {
      const a = p.locator('.ahead .btn'); if (!(await a.first().isVisible().catch(() => false))) { await until(p, async () => (await a.first().isVisible().catch(() => false)) || Date.now() - t0 > 58000); continue; }
      const want = !kept || !dropped ? 1 : 0, live = (await ls('active')).pokeris; if (!live) continue; const n = live.moves.length, id = live.ref.nonce, label = await a.nth(want).innerText().catch(() => ''); await a.nth(want).click({ timeout: 300 }).catch(() => {});
      if (await a.nth(want).getAttribute('aria-pressed', { timeout: 200 }).catch(() => null) !== 'true') continue;
      const mine = await p.waitForFunction(([n, id]) => { const l = JSON.parse(localStorage['sk:active'] ?? '{}').pokeris; if (!l || l.ref.nonce !== id) return 'kita'; const m = l.moves.slice(n), k = m.findIndex((x) => x[0] === 0); if (k >= 0) return JSON.stringify([m[k], m.slice(0, k).some((x) => x[1] === 'raiseTo')]); return document.querySelector('.bets') ? JSON.stringify([null, m.some((x) => x[1] === 'raiseTo')]) : null; }, [n, id], { timeout: 15000 }).then((x) => x.jsonValue()).catch(() => 'kita');
      if (mine === 'kita') continue; const [m, raised] = JSON.parse(mine);
      if (!want) { if (m && ['fold', 'check'].includes(m[1])) folds++; else if (m) wrong.push('vietoj metimo ' + m); } else if (raised) { if (m) wrong.push(`„${label}“ po pakėlimo: ${m}`); else dropped++; } else if (m && ['call', 'check'].includes(m[1])) kept++;
    }
    ok(!wrong.length, wrong.join('; ')); ok(folds && kept, `metimų ${folds}, atsakymų ${kept}`); console.log('   iš anksto: metimų', folds, 'atsakymų', kept, 'atšaukta po pakėlimo', dropped);
  });
  it('stalo gylis: nuolat persigalvojant stalas nesustoja', async (t) => {
    const { p, ok, ls } = t; await seat(t, 390, 844); ok(await until(p, () => p.locator('.ahead').isVisible(), false), 'nebuvo progos'); const n = (await ls('active')).pokeris.moves.length;
    await p.evaluate(() => { const k = setInterval(() => document.querySelector('.ahead .btn')?.click(), 50); setTimeout(() => clearInterval(k), 6000); }); await p.waitForTimeout(6000); const l = (await ls('active')).pokeris; ok(!l || l.moves.length > n, 'botas nebežengia');
  });
  it('stalo gylis: tiksli suma, ± mygtukai ir tas pats skaičius žurnale', async (t) => {
    const { p, ok, ls } = t; await seat(t, 390, 844); ok(await until(p, () => p.locator('.exact').isVisible()), 'nebuvo progos kelti'); const main = p.locator('.bets .btn.main'), val = async () => Number((await main.locator('b').innerText()).replace(/\s/g, '').replace(',', '.'));
    const a = await val(); await p.getByRole('button', { name: 'Daugiau' }).click(); ok(await val() === a + 1, `+ davė ${await val()} iš ${a}`); await p.getByRole('button', { name: 'Mažiau' }).click(); ok(await val() === a, '− negrąžino');
    await p.getByRole('button', { name: 'Daugiau' }).hover(); await p.mouse.down(); await p.waitForTimeout(900); await p.mouse.up(); ok(await val() > a + 4, 'laikant nedidėja'); const held = await val(); await p.waitForTimeout(300); ok(await val() === held, 'atleidus nesustojo');
    await p.locator('.presets button').last().click(); const top = await val(); await p.getByRole('button', { name: 'Mažiau' }).click(); ok(await val() < top, 'nuo „viskas“ nesumažėja'); await p.locator('.exact').fill('999999'); ok(await val() === top, 'viršytas stekas');
    await p.locator('.exact').fill('37'); ok(await val() === 37, 'įrašyta 37, rodo ' + await val()); await p.keyboard.press('Enter'); await p.waitForTimeout(260); const before = (await ls('active')).pokeris.moves.length; await main.click(); await p.waitForTimeout(60); const m = (await ls('active')).pokeris?.moves[before]; ok(m?.[0] === 0 && m[1] === 'raiseTo' && m[2] === 370000, 'žurnale ' + m);
    await p.locator('.pot button').click(); const log = await p.locator('.peek').innerText(); ok(/Tu kėlei iki 37|Tu statei 37/.test(log), 'eigoje nėra pakėlimo: ' + log); await p.keyboard.press('Escape');
    await p.locator('.tapseat').nth(1).click(); const who = await p.locator('.peek').innerText(); ok(/botas/.test(who) && /didžiųjų blindų/.test(who), 'varžovo kortelė: ' + who);
  });
};
