/** Gulsčias telefonas ir planšetė: laukas matomas, mygtukas pasiekiamas, niekas neslenka į šoną, pasukus raundas tęsiasi. */
const GAMES = { blyksnis: ['crash', 'dice', 'mines', 'plinko', 'limbo', 'hilo', 'keno', 'wheel'], stalas: [''], skrynios: ['miskas', 'dvikova'], bugnai: ['gintaras', 'svente', 'kalve', 'turgus', 'koriai', 'observatorija'], aksomas: ['blackjack', 'rulete', 'bakara', 'treniruoklis'], lyga: [''], dvikova: ['moneta', 'kauliukai', 'kortos', 'minos', 'katilas', 'lenktynes', 'turnyras', 'kambarys', 'lentele'] };
const FIELD = 'main .stage, main .ring, main .pot-stage, main .race, main .cup-start, main .arena, main .o-reels, main .lobby, main .pitch', LABEL = '18+ · žaidimo kreditai be piniginės vertės';
/** Matuojama tai, ką mato žmogus: 9 × 9 taškų tinklelis lauke, elementFromPoint mygtukui ir 18+ eilutei. */
const look = ([sel, label]) => {
  const bad = [], H = innerHeight, W = innerWidth, seen = (e) => { const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, h = document.elementFromPoint(x, y); return r.width > 0 && r.top >= 0 && r.bottom <= H && !!h && (e === h || e.contains(h)); };
  if (document.documentElement.scrollWidth > W + 1) bad.push('slenka į šoną ' + (document.documentElement.scrollWidth - W));
  if (![...document.querySelectorAll('.tag, .tagbar')].some((e) => e.textContent.trim() === label && seen(e))) bad.push('nėra 18+ eilutės');
  if (![...document.querySelectorAll('.strip-in > span')].some((e) => e.textContent.startsWith('Sesija') && seen(e))) bad.push('nematyti sesijos laiko'); if (!seen(document.querySelector('.bal'))) bad.push('nematyti balanso');
  const out = [...document.querySelectorAll('.pier a')].filter((e) => !seen(e) || e.getBoundingClientRect().height < 43.5); if (out.length) bad.push('kiemų juosta: ' + out.map((e) => e.textContent).join());
  const f = document.querySelector(sel); if (!f) return bad; const r = f.getBoundingClientRect(), top = Math.max(0, r.top), end = Math.min(H, r.bottom), low = H < 480; let hid = 0;
  for (let i = 1; i < 10; i++) for (let k = 1; k < 10; k++) { const h = document.elementFromPoint(r.x + (r.width * i) / 10, top + ((end - top) * k) / 10); if (!h || !(f.contains(h) || h.contains(f))) hid++; }
  if (low && (end - top) / H < 0.6) bad.push(`matoma lauko ${Math.round(((end - top) / H) * 100)} % aukščio`); if (hid) bad.push(`laukas uždengtas ${hid} taškuose iš 81`);
  if (!low && (end - top) < Math.min(r.height, H * 0.6) - 1) bad.push('laukas nematomas');
  const b = [...document.querySelectorAll('main .btn.main')]; if (b.length ? !b.some(seen) : !document.querySelector('.slip')) bad.push('nematyti pagrindinio mygtuko'); return bad;
};
export default (it) => {
  for (const [w, h] of [[844, 390], [667, 375], [932, 430], [768, 1024]]) it(`gulsčias ekranas ${w}×${h}: laukas, mygtukas, 18+`, async ({ p, go, ok }) => {
    await p.setViewportSize({ width: w, height: h }); const bad = [];
    for (const [yard, subs] of Object.entries(GAMES)) for (const s of subs) { await go('index/kaina'); await go(yard + '/' + s); for (const x of await p.evaluate(look, [FIELD, LABEL])) bad.push(`${yard}/${s}: ${x}`); }
    await go('stalas'); await p.locator('.lob-form .btn.main').click(); await p.waitForTimeout(300); for (const x of await p.evaluate(look, [FIELD, LABEL])) if (!/mygtuko/.test(x)) bad.push('stalas, ranka: ' + x);
    if (process.env.VISI) for (const x of bad) console.log('  ', w, x); ok(!bad.length, `${bad.length}: ` + bad.slice(0, 4).join(' | '));
  });
  it('gulsčias: lygos kuponas šalia aikštės, o statymo mygtukas matomas', async ({ p, go, ok }) => {
    await p.setViewportSize({ width: 844, height: 390 }); await go('lyga'); await p.locator('.odd:not(:disabled)').first().click(); await p.waitForTimeout(200);
    for (const y of [0, 9999]) { await p.evaluate((y) => scrollTo(0, y && document.querySelector('.markets').offsetTop), y); await p.waitForTimeout(150); ok(await p.evaluate(() => { const e = document.querySelector('.slip .btn.main'), r = e.getBoundingClientRect(), h = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.bottom <= innerHeight && e.contains(h); }), 'mygtukas nematomas, slinktis ' + y); }
  });
  it('gulsčias: planšetėje ruletės lentelė per visą plotį, be tuščio tarpo po ratu', async ({ p, go, ok }) => {
    await p.setViewportSize({ width: 768, height: 1024 }); await go('aksomas/rulete'); const m = await p.evaluate(() => { const b = (s) => document.querySelector(s).getBoundingClientRect(), s = b('.stage.rl'), t = b('.rboard svg'), w = b('.rl-wheel canvas'); return { part: t.width / s.width, gap: t.top - w.bottom }; });
    ok(m.part > 0.9, 'lentelės plotis ' + m.part.toFixed(2)); ok(m.gap >= 0 && m.gap < 40, 'tarpas po ratu ' + Math.round(m.gap));
  });
  const turn = async (p, lie) => { await p.setViewportSize(lie ? { width: 844, height: 390 } : { width: 390, height: 844 }); await p.waitForTimeout(250); };
  it('gulsčias: pasukus telefoną minos, blackjack ir pokeris tęsiasi', async ({ p, go, ok, ls }) => {
    await turn(p, false); await go('blyksnis/mines'); let n = 0;
    for (; n < 10 && !(await ls('active'))?.mines?.open?.length; n++) { await p.locator('.first .btn.main').click(); await p.locator('.sea button').nth(n).click(); await p.waitForTimeout(1050); }
    const was = JSON.stringify((await ls('active')).mines), paid = await ls('balance'); await turn(p, true); ok(JSON.stringify((await ls('active')).mines) === was, 'minų raundas pasikeitė'); ok(await p.locator('.sea button.ok').count() === JSON.parse(was).open.length, 'atversti langeliai dingo');
    await turn(p, false); await turn(p, true); ok(await ls('balance') === paid, 'balansas pakito vien pasukus'); await p.locator('.btn.cash').click(); await p.waitForTimeout(150); ok(!(await ls('active')).mines && (await ls('history'))[0].payout > 0, 'neišsiimta');
    await go('aksomas/blackjack'); for (let i = 0; i < 8 && !await p.getByRole('button', { name: 'Stovėti' }).count(); i++) { if (await p.getByRole('button', { name: 'Be draudimo' }).count()) await p.getByRole('button', { name: 'Be draudimo' }).click(); else await p.getByRole('button', { name: /^Dalinti/ }).click(); await p.waitForTimeout(1300); }
    const bj = () => p.locator('.bj .card').evaluateAll((l) => l.map((c) => c.textContent + c.className.replace(/\s+/g, ' ')).join('|')), cards = await bj(), len = (await ls('history')).length; await turn(p, false); ok(await bj() === cards, 'blackjack kortos pasikeitė'); await turn(p, true); ok(await bj() === cards, 'blackjack kortos pasikeitė'); await p.getByRole('button', { name: 'Stovėti' }).click(); await p.waitForTimeout(1200); ok((await ls('history')).length === len + 1, 'blackjack raundas nebaigtas');
    await go('stalas'); await p.locator('.lob-form .btn.main').click(); await p.locator('.mainacts .btn.call').waitFor({ timeout: 8000 }); const me = () => p.locator('.seat.me .hole').innerText(), mine = await me(); await turn(p, false); ok(await p.locator('.felt.up').count() === 1, 'stačias stalas nepersipiešė'); ok(await me() === mine, 'pokerio kortos pasikeitė'); await turn(p, true); ok(await p.locator('.felt.up').count() === 0, 'gulsčias stalas nepersipiešė'); ok(await me() === mine, 'pokerio kortos pasikeitė'); await p.locator('.mainacts .btn.call').click();
  });
  it('gulsčias: pasukus skrydžio, sukimo ir dvikovos viduryje raundas baigiasi vieną kartą', async ({ p, go, ok, ls }) => {
    await turn(p, false); await go('blyksnis/crash'); await p.locator('.inp input').nth(1).fill('1,3'); await p.keyboard.press('Enter'); await p.locator('.first .btn.main').click(); await p.waitForTimeout(150); await turn(p, true); await turn(p, false); await turn(p, true);
    for (let i = 0; i < 40 && !(await ls('history'))?.length; i++) await p.waitForTimeout(200); ok((await ls('history'))?.length === 1, 'aitvaro raundas nebaigtas');
    await go('aksomas/rulete'); await p.locator('.rboard g.spot').nth(5).click(); await p.locator('.dock .btn.main').click(); await p.waitForTimeout(200); ok(await p.locator('.rl.busy').count() === 1, 'ratas nesisuka'); await turn(p, false); ok(await p.locator('.rl.busy').count() === 1, 'pasukus ratas sustojo'); await turn(p, true); await p.waitForTimeout(1200); ok((await ls('history')).length === 2 && await p.locator('.rl-res .big').count() === 1, 'ruletės raundas nebaigtas');
    await go('dvikova/kortos'); await p.locator('.dock .btn.main').click(); await p.waitForTimeout(100); await turn(p, false); await turn(p, true); await p.waitForTimeout(1800); const h = await ls('history'); ok(h.length === 3, 'dvikovų ' + h.length); ok(await ls('balance') === 100_000_000 + h.reduce((s, r) => s + r.payout - r.bet, 0), 'balansas');
  });
};
