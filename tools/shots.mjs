// Nuotraukos ir greita patikra: node tools/shots.mjs <aplankas> [maršrutai,...] [--en] [--night]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/x.js' : '/opt/node22/lib/node_modules/x.js')('playwright')); }
const argv = process.argv.slice(2), flags = argv.filter((a) => a.startsWith('--')), [dir = 'shots', routes] = argv.filter((a) => !a.startsWith('--'));
const base = process.env.URL ?? 'http://localhost:4173/';
mkdirSync(dir, { recursive: true });
const list = (routes ?? 'index,blyksnis/crash,blyksnis/dice,blyksnis/mines,blyksnis/plinko,blyksnis/limbo,blyksnis/hilo,blyksnis/keno,blyksnis/wheel,index/tikrinti,index/limitai,index/kaina,index/profilis').split(',');
const click = process.env.CLICK; // CSS parinktis, spaudžiama prieš nuotrauką
const wait = +(process.env.WAIT ?? 700);
const b = await chromium.launch();
let bad = 0;
const sizes = [['m', 390, 844], ['d', 1440, 900]].filter((x) => !process.env.ONLY || process.env.ONLY === x[0]);
// Du dydžiai × dvi eilės lygiagrečiai
await Promise.all(sizes.flatMap((s) => [0, 1].map(async (lane) => {
  const [tag, w, h] = s;
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: tag === 'm' });
  await ctx.addInitScript(([l, th]) => { if (!localStorage['sk:profile']) localStorage['sk:profile'] = JSON.stringify({ name: 'Svečias 1234', hue: 1, adult: true }); localStorage['sk:lang'] = JSON.stringify(l); localStorage['sk:settings'] = JSON.stringify({ sound: false, theme: th }); }, [flags.includes('--en') ? 'en' : 'lt', flags.includes('--night') ? 'night' : 'day']);
  const p = await ctx.newPage();
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text())) { bad++; console.log(tag, p.url(), m.type(), m.text().slice(0, 300)); } });
  p.on('pageerror', (e) => { bad++; console.log(tag, p.url(), 'KLAIDA', e.message, e.stack?.split('\n')[1]); });
  for (const [i, r] of list.entries()) {
    if (i % 2 !== lane) continue;
    const [pg, ...sub] = r.split('/'); await p.goto(base + pg + '.html#/' + sub.join('/')); await p.reload(); await p.waitForTimeout(600);
    if (click) for (const sel of click.split(';;')) { try { await p.locator(sel).first().click({ timeout: 1500 }); await p.waitForTimeout(120); } catch (e) { console.log(tag, r, 'nepaspausta', sel); } }
    await p.waitForTimeout(wait);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (over > 1) { bad++; console.log(tag, r, 'horizontalus perteklius', over); }
    await p.screenshot({ path: `${dir}/${tag}-${(r || 'home').replace(/\//g, '-')}.png`, fullPage: flags.includes('--full') });
  }
  await ctx.close();
})));
await b.close();
console.log(bad ? `problemų: ${bad}` : 'be klaidų');
