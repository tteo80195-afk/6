const START = 100_000_000;
/** Tas pats nebaigtas raundas dviejuose skirtukuose: kitur baigtas neprikeliamas, statymas neskaičiuojamas dukart. */
const wallet = (p) => p.evaluate((START) => {
  const g = (k, d) => JSON.parse(localStorage['sk:' + k] ?? 'null') ?? d, extra = (x) => (x.actions ?? []).reduce((s, a) => s + (a === 'double' || a === 'split' ? x.bet : a === 'insure' ? Math.floor(x.bet / 2) : 0), 0);
  const open = Object.values(g('active', {})).reduce((s, x) => s + (x.p?.fee ?? x.bet) + extra(x), 0) + Object.values(g('pending', {})).reduce((s, x) => s + x.bet, 0);
  return g('balance', START) + open - START - Object.values(g('stats', {})).reduce((s, x) => s + x.returned - x.wagered, 0);
}, START);
export default (it) => { for (const [name, url, deal, moves, cash] of [
  ['blackjack', 'aksomas', 'Dalinti', ['h', 'd', 's'], 's'],
  ['hi-lo', 'blyksnis/hilo', 'Dalinti', ['ArrowUp', 'ArrowDown', 'ArrowRight'], 'Space'],
  ['minos', 'blyksnis/mines', null, ['r', 'r', 'r'], 'Space'],
]) it('du skirtukai: ' + name, async ({ p, go: first, ctx, ok }) => {
  const q = await ctx.newPage(); await first(url); await q.goto(p.url()); await q.waitForTimeout(350);
  const played = () => p.evaluate(() => Object.values(JSON.parse(localStorage['sk:stats'] ?? '{}')).reduce((n, x) => n + x.n, 0));
  for (let i = 0; i < 14 || (i < 42 && !(await played())); i++) {
    const a = i % 2 ? p : q, b = i % 2 ? q : p; await a.bringToFront(); await a.locator('h1, body').first().click({ position: { x: 2, y: 2 } }).catch(() => {}); await a.waitForTimeout(1050);
    if (!Object.keys(await a.evaluate(() => JSON.parse(localStorage['sk:active'] ?? '{}'))).length) await a.keyboard.press('Space');
    await a.waitForTimeout(80); await a.keyboard.press(moves[i % 3]); await a.waitForTimeout(80);
    // tuo pačiu metu veiksmas kitame skirtuke, kurio vaizdas gali būti pasenęs
    await b.evaluate((k) => dispatchEvent(new KeyboardEvent('keydown', { key: k === 'Space' ? ' ' : k, code: k, bubbles: true })), moves[(i + 1) % 3]); await b.waitForTimeout(60);
    if (i % 3 === 2) await a.keyboard.press(cash); await a.waitForTimeout(60); const d = await wallet(a); ok(d === 0, `žingsnis ${i}: skiriasi ${d / 1e4}`);
  }
  ok((await played()) > 0, 'nė vieno baigto raundo'); await q.close();
}); };
