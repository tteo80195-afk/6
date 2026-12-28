/** Blyksnio kiemo gylis: laukas nenukerpamas mažiausiame telefone, sprendimo skaičiai matomi lauke, raundo eiga lieka perskaitoma. */
const GAMES = ['crash', 'dice', 'mines', 'plinko', 'limbo', 'hilo', 'keno', 'wheel'];
/** .stage turi overflow: hidden, todėl tikrinami patys elementai, ne puslapio plotis. */
const cut = () => {
  const st = document.querySelector('.stage'), s = st.getBoundingClientRect(), out = [];
  for (const e of st.querySelectorAll('button, .side div, .pays div, .hl-main > *, .readout > *, .facts > *, .last span, .note')) {
    const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden') continue;
    if (r.left < s.left - 0.5 || r.right > s.right + 0.5 || r.bottom > s.bottom + 0.5) out.push(`${e.className || e.tagName} „${e.textContent.slice(0, 16)}“ ${Math.round(r.right)} > ${Math.round(s.right)}`);
    if (e.matches('button, .pays div, .hl-opt') && e.scrollWidth > e.clientWidth + 1) out.push(`tekstas netelpa „${e.textContent.slice(0, 16)}“`);
  }
  if (document.documentElement.scrollWidth > innerWidth) out.push('puslapis slenka į šoną');
  return out;
};
export default (it) => {
  for (const lang of ['lt', 'en']) it(`blyksnis: 320 ir 390 px lauke niekas nenukerpama (${lang})`, async ({ p, go, ok }) => {
    const bad = []; await go('blyksnis/crash'); await p.evaluate((l) => { localStorage['sk:lang'] = JSON.stringify(l); }, lang);
    for (const [w, h] of [[320, 640], [390, 844]]) { await p.setViewportSize({ width: w, height: h });
      for (const g of GAMES) { await go('blyksnis/' + g); await p.reload(); await p.waitForTimeout(250); const see = async (t) => { for (const x of await p.evaluate(cut)) bad.push(`${w} ${g} ${t}: ${x}`); };
        await see('pradžia'); const m = p.locator('.first .btn.main'); if (await m.count()) await m.click(); await p.waitForTimeout(g === 'mines' || g === 'hilo' ? 120 : 400); if (g === 'mines') await p.locator('.sea button').nth(w === 320 ? 3 : 8).click(); if (g === 'hilo') await p.locator('.hl-opt').first().click(); await p.waitForTimeout(150); await see('žaidžiant'); } }
    ok(!bad.length, bad.slice(0, 6).join('; '));
  });
};
