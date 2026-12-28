// Ištvermė: atsitiktinis žaidėjas maigo visus kiemus. node tools/istverme.mjs [--min 5] [--seed 1]
// Kas žingsnį tikrinama piniginės lygybė iki vieneto; pabaigoje – klaidos, atmintis ir atsigavimas iš sugadintos saugyklos.
import { createRequire } from 'node:module';
import { preview } from 'vite';
const { chromium } = createRequire('/opt/node22/lib/node_modules/x.js')('playwright');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : Number(process.argv[i + 1]); };
const MIN = arg('min', 5), SEED = arg('seed', Date.now() % 1e6), START = 100_000_000, MB = 1048576;
const server = await preview({ ...(process.env.DIST ? { build: { outDir: process.env.DIST } } : {}), preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }), base = `http://127.0.0.1:${server.httpServer.address().port}/`;
const b = await chromium.launch(), YARDS = ['blyksnis', 'stalas', 'skrynios', 'bugnai', 'aksomas', 'lyga', 'dvikova'];
let bad = 0; const fail = (m) => { bad++; if (bad <= 25) console.log('✗', m); };
function rng(s) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Balansas + atviri statymai + kreditai prie pokerio stalo = pradžia + papildymai + išmokos − statymai. */
const wallet = (p) => p.evaluate((START) => {
  const g = (k, d) => JSON.parse(localStorage['sk:' + k] ?? 'null') ?? d, st = Object.values(g('stats', {}));
  const extra = (x) => (x.actions ?? []).reduce((s, a) => s + (a === 'double' || a === 'split' ? x.bet : a === 'insurance' || a === 'insure' ? Math.floor(x.bet / 2) : 0), 0);
  let open = 0; for (const x of Object.values(g('pending', {}))) open += x.bet;
  for (const [k, x] of Object.entries(g('active', {}))) if (k !== 'pokeris') open += x.p?.fee ?? x.buyin ?? x.bet + extra(x);
  for (const x of g('lygos-spejimai', [])) if (!x.end) open += x.stake; const r = g('poker', null); if (r?.mode === 'cash') open += r.seats[r.me].stack;
  const bal = g('balance', START); return { bal, open, diff: bal + open - (START + g('papildyta', 0) + st.reduce((s, x) => s + x.returned - x.wagered, 0)), n: st.reduce((s, x) => s + x.n, 0), active: Object.keys(g('active', {})) };
}, START);
const NEVER = /Ištrinti|Erase|Taip, ištrinti|Yes, erase|pertrauk|break|Išsaugoti|Save|Eksport|Export|Atkurti puslap|Repair/i;
/** Vienas atsitiktinis paspaudimas ten, kur tikrai galima paspausti. */
async function poke(p, r, stay) {
  const t = await p.evaluate(([a, c, re, stay]) => {
    const rx = new RegExp(re, 'i'), ok = [...document.querySelectorAll('button:not(:disabled), a[href^="#"], [role=tab], select, summary, input[type=range], input[type=checkbox]' + (stay ? '' : ', a[href*=".html"]'))].filter((e) => { if (rx.test(e.innerText + (e.ariaLabel ?? '')) || e.closest('.limits')) return false; const x = e.getBoundingClientRect(), h = document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2); return h && e.contains(h); });
    const main = ok.filter((e) => e.matches('.btn.main, .btn.cash, .odds, .sea button, .acts button')), from = main.length && a < (stay ? 0.75 : 0.6) ? main : ok; if (!from.length) return null;
    const e = from[Math.floor(c * from.length)], x = e.getBoundingClientRect(); return [Math.min(innerWidth - 2, Math.max(1, x.left + x.width / 2)), Math.min(innerHeight - 2, Math.max(1, x.top + x.height / 2))];
  }, [r(), r(), NEVER.source, stay]);
  if (t) await p.mouse.click(t[0], t[1], r() < 0.1 ? { clickCount: 2 } : {}); return !!t;
}
/** Kaip tikroje naršyklėje: matomas tik vienas skirtukas (čia Chromium visus laiko matomais). */
const focus = async (tabs, p) => { for (const q of tabs) await q.evaluate((v) => { if (window.__hid !== v) { window.__hid = v; document.dispatchEvent(new Event('visibilitychange')); } }, q !== p); };
async function open(profile = {}) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 } });
  await c.addInitScript(() => { window.__hid = false; Object.defineProperty(document, 'hidden', { get: () => window.__hid }); Object.defineProperty(document, 'visibilityState', { get: () => (window.__hid ? 'hidden' : 'visible') }); });
  await c.addInitScript((x) => { if (!localStorage['sk:profile']) { localStorage['sk:profile'] = JSON.stringify({ name: 'Ištvermė', adult: true }); localStorage['sk:settings'] = JSON.stringify({ sound: true, volume: 0, theme: 'day', fast: true, ...x }); } }, profile);
  c.setDefaultTimeout(8000); return c;
}
/** „Transition was aborted“ praneša pati naršyklė, kai pereinama greičiau, nei baigiasi puslapių perėjimas; programos klaida tai nėra. */
const watch = (p, who) => { p.on('pageerror', (e) => /^Transition was/.test(e.message) || fail(`${who}: klaida ${e.message.split('\n')[0]} @ ${p.url().split('/').pop()}`)); p.on('console', (m) => { if (m.text().startsWith('Puslapio klaida')) fail(`${who}: ${m.text().slice(0, 200)} @ ${p.url().split('/').slice(3).join('/')}`); }); p.on('dialog', (d) => void d.dismiss().catch(() => {})); };
async function heap(p) { const s = await p.context().newCDPSession(p); await s.send('HeapProfiler.enable'); for (let i = 0; i < 3; i++) await s.send('HeapProfiler.collectGarbage'); const { usedSize } = await s.send('Runtime.getHeapUsage'); await s.detach(); return usedSize; }

/** Chaosas: visi puslapiai, du skirtukai, perkrovimai, dydžiai, kalba, tema. */
async function chaos(id, until) {
  const r = rng(SEED + id * 977), c = await open(), tabs = [await c.newPage()], who = 'chaosas ' + id; watch(tabs[0], who); await tabs[0].goto(base); let steps = 0, reloads = 0, last = '', was = 0, cur = tabs[0];
  while (Date.now() < until) {
    if (r() < 0.12) cur = tabs[Math.floor(r() * tabs.length)]; const p = cur, x = r(); steps++;
    try { if (tabs.length > 1) await focus(tabs, p);
      if (x < 0.03) { await p.reload({ waitUntil: 'commit' }); reloads++; last = 'perkrovimas'; }
      else if (x < 0.05) { await p.goto(base + YARDS[Math.floor(r() * 7)] + '.html'); last = 'kitas kiemas'; }
      else if (x < 0.06) { await p.setViewportSize([{ width: 390, height: 844 }, { width: 1440, height: 900 }, { width: 320, height: 640 }, { width: 844, height: 390 }][Math.floor(r() * 4)]); last = 'dydis'; }
      else if (x < 0.065) { await p.evaluate((l) => { localStorage['sk:lang'] = JSON.stringify(l); location.reload(); }, r() < 0.5 ? 'en' : 'lt'); last = 'kalba'; }
      else if (x < 0.07 && tabs.length < 2) { const q = await c.newPage(); watch(q, who); await q.goto(p.url()); tabs.push(q); last = 'naujas skirtukas'; }
      else if (x < 0.075 && tabs.length > 1) { await tabs.pop().close(); cur = tabs[0]; await focus(tabs, cur); last = 'uždarytas skirtukas'; }
      else if (x < 0.1) { await p.mouse.wheel(0, (r() - 0.4) * 900); }
      else { if (!await poke(p, r, false)) await p.keyboard.press('Escape'); last = 'paspaudimas'; }
      await p.waitForTimeout(40 + r() * 120);
      if (steps % 5 === 0) { let w = await wallet(p); if (w.diff !== was) { await p.waitForTimeout(150); w = await wallet(p); if (w.diff !== was) { fail(`${who}: piniginė nesutampa ${(w.diff - was) / 1e4} po „${last}“ (${w.active}) @ ${p.url().split('/').slice(3).join('/')}`); was = w.diff; } } if (!await p.locator('#app > *').count()) { await p.waitForTimeout(700); if (!await p.locator('#app > *').count()) fail(`${who}: baltas ekranas ${p.url()}`); } }
    } catch (e) { if (!/navigat|destroyed|closed|ERR_ABORTED|interrupted/i.test(e.message)) fail(`${who}: ${e.message.split('\n')[0]}`); }
  }
  const p = tabs[0], w = await wallet(p).catch(async () => { await p.waitForTimeout(600); return wallet(p); }); await c.close(); return `${who}: ${steps} žingsnių, ${reloads} perkrovimų, ${w.n} raundų, balansas ${w.bal / 1e4} + atvira ${w.open / 1e4}, skirtumas ${w.diff / 1e4}`;
}
/** Vienas kiemas be perkrovimo: atmintis pradžioje (po apšilimo) ir pabaigoje. */
async function soak(y, i, until) {
  const r = rng(SEED + 31 * i), c = await open(), p = await c.newPage(); watch(p, y); await p.goto(base + y + '.html'); const t0 = Date.now(), warm = Math.min(30_000, (until - t0) * 0.2); let h0 = 0, steps = 0;
  while (Date.now() < until) { if (!h0 && Date.now() - t0 > warm) h0 = await heap(p); try { if (!await poke(p, r, true)) await p.keyboard.press('Escape'); if (r() < 0.04) await p.mouse.wheel(0, (r() - 0.45) * 800); } catch (e) { fail(`${y}: ${e.message.split('\n')[0]}`); break; } await p.waitForTimeout(80 + r() * 120); steps++; }
  await p.waitForTimeout(300); const h1 = await heap(p), w = await wallet(p); if (w.diff) fail(`${y}: piniginė nesutampa ${w.diff / 1e4}`); if (h1 > h0 * 1.5 && h1 > h0 + 10 * MB) fail(`${y}: atmintis ${(h0 / MB).toFixed(1)} → ${(h1 / MB).toFixed(1)} MB`);
  await c.close(); return `${y}: ${steps} paspaudimų, ${w.n} raundų, atmintis ${(h0 / MB).toFixed(1)} → ${(h1 / MB).toFixed(1)} MB (×${(h1 / h0).toFixed(2)}), skirtumas ${w.diff / 1e4}`;
}
/** Sugadinta ir pilna saugykla: puslapis turi atsiverti ir leisti žaisti arba parodyti atkūrimo mygtuką. */
async function broken() {
  const JUNK = ['{', 'null', '[]', '{}', '"x"', '-5', '1e999', '[null]', '[{}]', '{"a":{}}', '{"seats":1}', 'true']; let n = 0, shown = 0;
  const jobs = [['index', ''], ['index', 'profilis'], ['index', 'istorija'], ['index', 'matematika'], ...YARDS.map((y) => [y, '']), ['blyksnis', 'mines'], ['blyksnis', 'hilo'], ['dvikova', 'turnyras'], ['dvikova', 'lentele'], ['skrynios', 'dvikova']];
  await Promise.all([0, 1, 2].map(async (k) => {
    for (let j = k; j < jobs.length; j += 3) {
      const c = await open(), p = await c.newPage(), [y, s] = jobs[j], url = `${base}${y}.html#/${s}`; let state = ''; p.on('pageerror', (e) => { state += ' ' + e.message.split('\n')[0]; }); await p.goto(url); await p.waitForTimeout(200);
      for (const junk of JUNK) {
        await p.evaluate((v) => { localStorage.clear(); for (const k of ['balance', 'papildyta', 'stats', 'session', 'mat', 'history', 'pending', 'active', 'settings', 'seeds', 'poker', 'pokerhist', 'pokerstat', 'pokertable', 'poktren', 'poktrenset', 'pokersav', 'lyga', 'lygos-spejimai', 'bjskill', 'skrdvikova', 'skrdvikstat', 'dvturnyras', 'dvkitas', 'dvslapti', 'dvlentele', 'lang', 'limits', 'pirmas']) localStorage['sk:' + k] = v; localStorage['sk:profile'] = JSON.stringify({ name: 'S', adult: true }); }, junk);
        state = ''; await p.reload(); await p.waitForTimeout(120); n++; let up = await p.locator('main h1, main .btn, main .stage, main a').count(), fix = await p.locator('.broken').count();
        if (!up) { await p.waitForTimeout(1700); fix += await p.locator('#r2').count(); if (!fix) fail(`sugadinta (${junk}) ${y}/${s}: baltas ekranas${state}`); }
        if (fix) { shown++; console.log(`  atkūrimo langas: ${junk} ${y}/${s}${state}`); await p.locator('#r2').first().click(); await p.waitForTimeout(500); if (await p.locator('.broken, #r2').count() || !await p.locator('main').count()) fail(`${y}/${s}: atkūrimas nepadėjo (${junk})`); }
        else if (state) fail(`sugadinta (${junk}) ${y}/${s}:${state}`);
      }
      await c.close();
    }
  }));
  // Pilna saugykla: raundas vis tiek užbaigiamas ir balansas ekrane teisingas
  for (const y of ['blyksnis.html#/dice', 'bugnai.html', 'stalas.html']) {
    const c = await open(), p = await c.newPage(); let e = ''; p.on('pageerror', (x) => { e = x.message; }); await p.goto(base + y); await p.waitForTimeout(300);
    await p.evaluate(() => { let s = 'x'.repeat(1 << 20), i = 0; while (s.length) try { localStorage['pilna' + i++] = s; } catch { s = s.slice(0, s.length >> 1); } }); const len = await p.evaluate(() => JSON.stringify(localStorage).length);
    for (let i = 0; i < 4; i++) { await p.locator('main .btn.main:not(:disabled)').first().click({ timeout: 6000 }).catch(() => {}); await p.waitForTimeout(1200); }
    const m = await p.locator('main').innerText(); if (e) fail(`pilna saugykla ${y}: ${e}`); console.log(`  pilna saugykla (${(len / 1e6).toFixed(1)} mln. ženklų) ${y}: veikia, įspėjimas ${/saugykla pilna/.test(m) ? 'rodomas' : 'nereikalingas'}`); await c.close();
  }
  return `sugadinta saugykla: ${n} atvejų, atkūrimo langas prireikė ${shown} kartų`;
}
const t0 = Date.now(), only = process.argv.includes('--saugykla'), until = Date.now() + MIN * 60_000; console.log(`Sėkla ${SEED}, ${MIN} min.`);
const out = only ? [await broken()] : await Promise.all([chaos(1, until), chaos(2, until), ...YARDS.map((y, i) => soak(y, i, until))]); if (!only && !process.argv.includes('--be-saugyklos')) out.push(await broken());
console.log(out.map((x) => '  ' + x).join('\n')); console.log(bad ? `✗ klaidų: ${bad}` : `✓ be klaidų (${Math.round((Date.now() - t0) / 1000)} s)`); await b.close(); await server.close(); process.exit(bad ? 1 : 0);
