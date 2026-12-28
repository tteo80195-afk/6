/** Bendrų kortų niekas neturi dengti: matuojami tikri stačiakampiai 2, 6 ir 9 vietų staluose. */
const hits = () => {
  const R = (e) => e.getBoundingClientRect(), felt = document.querySelector('.play .felt'), cards = [...felt.querySelectorAll('.board > *')].map(R), out = [];
  for (const e of felt.querySelectorAll('.seat .hole .card, .plate, .stake, .did, .dealer')) { const r = R(e); for (const [i, c] of cards.entries()) if (Math.min(r.right, c.right) - Math.max(r.left, c.left) > 0.5 && Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top) > 0.5) out.push(`${e.className} dengia ${i + 1} kortą`); }
  for (const q of ['.seat.me .plate', '.dealer']) { const e = felt.querySelector(q); if (!e) continue; const r = R(e); if (R(felt).top < 60) continue; /* testo paspaudimas paslinko puslapį */ if (r.bottom > innerHeight || r.top < 0) { out.push(`${q} už ekrano: ${Math.round(r.top)}–${Math.round(r.bottom)}, slinktis ${Math.round(scrollY)}, sėdi ${e.closest('.seat').className}`); continue; } const at = document.elementFromPoint((r.left + r.right) / 2, r.bottom - 1.5); if (at && !e.contains(at) && !felt.contains(at)) out.push(q + ' nukirsta: ' + at.className); }
  if ([...felt.querySelectorAll('.seat:not(.me) .plate')].some((e) => { const s = e.querySelector('small'); return !s || !R(s).width; })) out.push('botas nepažymėtas');
  const did = felt.querySelector('.seat.me .did'); if (did) { const d = R(did), at = document.elementFromPoint((d.left + d.right) / 2, Math.min(innerHeight - 1, d.bottom - 3)); if (d.bottom < innerHeight && at && !did.contains(at) && !felt.contains(at)) out.push('tavo veiksmo žyma uždengta: ' + at.className); }
  const tag = [...document.querySelectorAll('.tag, .tagbar')].filter((e) => { const r = R(e); if (!r.width || r.top < 0 || r.bottom > innerHeight) return false; const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e.contains(at) || at === e; }); if (!tag.length) out.push('nesimato 18+ žymos');
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push('horizontalus perteklius'); return out;
};
export default (it) => {
  for (const [w, h] of [[360, 640], [360, 740], [390, 844], [1440, 900]]) for (const n of [2, 6, 9]) it(`pokerio išdėstymas ${w}×${h}, ${n} vietos: bendros kortos neuždengtos, 18+ matoma`, async ({ p, go, ok, ls }) => {
    await p.setViewportSize({ width: w, height: h }); await go('stalas'); await p.locator('.lob-form .seg').nth(1).getByRole('button', { name: String(n), exact: true }).click(); await p.getByRole('button', { name: 'Sėsti prie stalo' }).click();
    const seen = new Set(), t0 = Date.now(); let board = 0; while (Date.now() - t0 < 16000) { for (const x of await p.evaluate(hits)) seen.add(x); board = Math.max(board, await p.locator('.play .board .card').count()); const b = p.locator('.mainacts .btn.call'); if (await b.isVisible().catch(() => false)) await b.click({ timeout: 300 }).catch(() => {}); const top = p.getByRole('button', { name: /Papildyti iki/ }).first(); if (await top.isVisible().catch(() => false)) await top.click({ timeout: 300 }).catch(() => {}); await p.waitForTimeout(90); }
    ok(!seen.size, [...seen].slice(0, 5).join('; ')); ok(board >= 3, 'nė karto neatverstas flopas'); void ls;
  });
  it('pokeris: rezultatas juostoje ir dienos limitas keičiasi po rankos', async ({ p, go, ok, ls }) => {
    await go('stalas'); await p.getByRole('button', { name: 'Sėsti prie stalo' }).click(); const t0 = Date.now(); let net = 0;
    while (Date.now() - t0 < 40000) { const h = (await ls('history')) ?? []; net = h.filter((x) => x.game === 'pokeris').reduce((a, x) => a + x.payout - x.bet, 0); if (net) break; const b = p.locator('.mainacts .btn.call'); if (await b.isVisible().catch(() => false)) await b.click({ timeout: 300 }).catch(() => {}); await p.waitForTimeout(100); }
    ok(net !== 0, 'rankos nesibaigė'); await p.waitForTimeout(100); const shown = await p.locator('.strip b').nth(1).innerText(), v = Number(shown.replace('−', '-').replace(/[^\d,-]/g, '').replace(',', '.')) * 10000; const s = await ls('session'), l = await ls('limits');
    ok(Math.abs(v - (s.returned - s.wagered)) < 60 && v !== 0, `juostoje ${shown}, tikra ${s.returned - s.wagered}`); ok(Math.abs(l.dayLoss + (s.returned - s.wagered)) < 1, 'dienos pralaimėjimas ' + l.dayLoss);
  });
  it('crash: didysis skaičius sutampa su istorija', async ({ p, go, ok, ls }) => {
    await go('blyksnis/crash'); let bad = []; for (let i = 0; i < 14; i++) { await p.locator('.first .btn').first().click(); await p.waitForTimeout(250); const cash = p.getByRole('button', { name: 'Sustoti', exact: true }); if (i % 2 && await cash.isVisible()) await cash.click().catch(() => {}); await p.waitForFunction((n) => (JSON.parse(localStorage['sk:history'] ?? '[]')).length > n, i, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(120); const h = (await ls('history'))[0], txt = await p.locator('.huge').innerText(), num = Number(txt.replace(/[^\d,]/g, '').replace(',', '.')), want = h.payout ? h.payout / h.bet : Number(/trūko ×([\d.]+)/.exec(h.text[0])[1]); if (Math.abs(num - want) > 0.0051) bad.push(`${txt} ≠ ${want}`); await p.waitForTimeout(700); }
    ok(!bad.length, bad.join('; '));
  });
};
