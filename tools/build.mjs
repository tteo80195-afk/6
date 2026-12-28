// Kiekvienas puslapis – atskiras HTML su vienu įprastu scenarijumi (ne moduliu), todėl dist/ veikia
// ir iš statinio serverio, ir tiesiog atidarius failą be interneto.
import { build } from 'vite';
import preact from '@preact/preset-vite';
import { build as esbuild } from 'esbuild';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
import { readdirSync, rmSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { PAGES } from './pages.mjs';
import { load } from './bundle.mjs';

/** Iš šriftų paketų lieka tik lotyniškos raidės (lietuviškos yra latin-ext): kitų raštų puslapiuose nėra. */
const fonts = { name: 'fonts', enforce: 'pre', transform: (c, id) => (id.includes('@fontsource') && id.endsWith('.css') ? c.replace(/@font-face\s*{[^}]*}/g, (b) => (/-latin(-ext)?-/.test(b) ? b : '')) : null) };
/** Iš simuliacijų santraukos puslapiams reikia tik šių laukų, o kiemui – tik savo žaidimų. */
const OWN = { blyksnis: /^(crash|dice|mines|plinko|limbo|hilo|keno|wheel)$/, stalas: /^$/, mokykla: /^$/, skrynios: /^skryn/, bugnai: /^automatas$/, aksomas: /^(blackjack|rulete|bakara)$/, lyga: /^rungtynes$/, dvikova: /^dv-/ };
const slim = (page) => ({ name: 'slim', enforce: 'pre', transform: (c, id) => (id.endsWith('data/rtp.json') ? JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(c)).filter(([g]) => !OWN[page] || OWN[page].test(g))), (k, v) => (['theory', 'max', 'sd', ...(page === 'index' ? ['se', 'hit'] : [])].includes(k) ? undefined : v)) : null) });
rmSync('dist', { recursive: true, force: true });
/** Jei puslapis nepasileido ar sulūžo, vietoj balto lapo – kelias atgal. Atkūrimas palieka kreditus, limitus, statistiką, kalbą. */
const RESCUE = `<script>function gelbek(a){a.innerHTML='<div style="font:17px/1.5 system-ui;max-width:36em;margin:6vh auto;padding:0 20px"><h1>Puslapis sugedo</h1><p>Pirma perkrauk. Jei nepadeda, atkurk: nebaigti raundai ir istorija bus ištrinti, o kreditai, limitai ir statistika liks.</p><p lang="en">This page broke. Reload first. If that does not help, repair it: unfinished rounds and the history will be erased; credits, limits and statistics stay.</p><p><button class="btn dark" style="padding:12px 18px">Perkrauti / Reload</button> <button class="btn" id="r2" style="padding:12px 18px">Atkurti / Repair</button></p></div>';var b=a.querySelectorAll('button');b[0].onclick=function(){location.reload()};b[1].onclick=function(){Object.keys(localStorage).forEach(function(k){if(k.indexOf('sk:')===0&&['limits','balance','papildyta','stats','mat','profile','settings','lang'].indexOf(k.slice(3))<0)localStorage.removeItem(k)});location.reload()}}addEventListener('load',function(){setTimeout(function(){var a=document.getElementById('app');if(a.hasAttribute('data-laukia'))gelbek(a)},1500)})</script>`;
/** Prieš viską: tema be blyksnio, o nutrauktas puslapių perėjimas (naršyklė jį atmeta, kai spaudžiama greitai) nelaikomas klaida. */
const EARLY = `<style>@view-transition{navigation:auto}</style><script>addEventListener('unhandledrejection',function(e){if(/transition/i.test(e.reason&&e.reason.message))e.preventDefault()});['pageswap','pagereveal'].forEach(function(n){addEventListener(n,function(e){var v=e.viewTransition;if(v)[v.ready,v.finished,v.updateCallbackDone].forEach(function(x){x&&x.catch(function(){})})})});try{if(JSON.parse(localStorage['sk:settings']).theme==='night'&&/^(index|blyksnis|bugnai|lyga)$/.test(document.documentElement.dataset.yard))document.documentElement.dataset.theme='night'}catch(e){}</script>`;
const classic = { name: 'classic', enforce: 'post', transformIndexHtml: (h) => h.replace(/<script type="module" crossorigin/g, '<script defer').replace(/<link rel="stylesheet" crossorigin/g, '<link rel="stylesheet"').replace('</head>', EARLY + '</head>').replace('</body>', RESCUE + '</body>') };
const t0 = Date.now();
await Promise.all(PAGES.filter((p) => existsSync(p + '.html')).map((p, i) => build({
  configFile: false, base: './', logLevel: 'warn', plugins: [preact(), fonts, slim(p), classic], publicDir: i ? false : 'public',
  build: { target: 'es2022', outDir: 'dist', emptyOutDir: false, cssCodeSplit: false, chunkSizeWarningLimit: 900, modulePreload: false, assetsInlineLimit: 0,
    rollupOptions: { input: p + '.html', output: { format: 'iife', entryFileNames: `assets/${p}-[hash].js`, assetFileNames: 'assets/[name]-[hash][extname]' } } },
})));
/** Stiliai įdedami į patį HTML, o viršus ir „18+“ eilutė nupiešiami dar prieš programą: pirmas vaizdas – vos atėjus puslapiui, be papildomų užklausų. */
const { YARDS } = await load('src/app/yards.ts'), used = new Set();
for (const p of PAGES) {
  let h = readFileSync(`dist/${p}.html`, 'utf8'); const y = YARDS.find((x) => x.id === p), css = h.match(/<link rel="stylesheet" href="\.\/(assets\/[^"]+)">/); if (!css) throw new Error('nėra stiliaus: ' + p);
  const text = readFileSync('dist/' + css[1], 'utf8').replace(/url\((["']?)(?!data:|#)(?:\.\/)?/g, 'url($1./assets/'); used.add('dist/' + css[1]);
  const top = `<header><div class="top"><div class="top-in"><span class="brand"><b>7</b><span><strong>${y ? y.name[0] : 'Septyni kiemai'}</strong>${y ? '<small>Septyni kiemai</small>' : ''}</span></span></div></div><p class="tagbar only-m">18+ · žaidimo kreditai be piniginės vertės</p><div class="strip"><div class="strip-in"><span class="tag">18+ · žaidimo kreditai be piniginės vertės</span></div></div></header>`;
  h = h.replace(css[0], () => `<style>${text}</style>`).replace('<div id="app"></div>', () => `<div id="app" data-laukia>${top}</div>`); writeFileSync(`dist/${p}.html`, h);
}
for (const f of used) rmSync(f);
// Simuliacijos gija – atskiras failas, kurį „Tikrinti“ puslapis įkelia tik paspaudus „Simuliuoti“
const sim = await esbuild({ entryPoints: ['src/app/simworker.ts'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022' });
writeFileSync('dist/assets/simuliacija.js', 'window.simuliacija=' + JSON.stringify(sim.outputFiles[0].text));
const { mathExport, verifierTables } = await load('src/core/export.ts');
writeFileSync('dist/matematika.json', JSON.stringify(mathExport(), null, 1));
// Savarankiškas tikrintojas: vienas skaitomas failas, į kurį įdedamos tik viešos lentelės
const rows = (o, d) => (d && o && typeof o === 'object' && !Array.isArray(o) ? `{\n${Object.entries(o).map(([k, v]) => ' '.repeat(3 - d) + JSON.stringify(k) + ': ' + rows(v, d - 1)).join(',\n')}\n}` : JSON.stringify(o));
writeFileSync('dist/tikrintojas.html', readFileSync('tools/tikrintojas/tikrintojas.html', 'utf8').replace('/*LENTELES*/', () => rows(verifierTables(), 2)));
/** Šriftų (OFL) ir bibliotekų licencijos platinamos kartu: tekstai imami iš pačių paketų. */
const deps = Object.keys(JSON.parse(readFileSync('package.json', 'utf8')).dependencies), lic = ['@preact/signals-core', ...deps].map((d) => { const dir = `node_modules/${d}`, f = readdirSync(dir).find((x) => /^licen[cs]e/i.test(x)); if (!f) throw new Error('nėra licencijos: ' + d); const p = JSON.parse(readFileSync(dir + '/package.json', 'utf8')); return `${'='.repeat(78)}\n${d} ${p.version} (${p.license})\n${'='.repeat(78)}\n\n${readFileSync(dir + '/' + f, 'utf8').trim()}\n`; });
writeFileSync('dist/licencijos.txt', '\ufeffSeptyni kiemai: naudojamų šriftų ir bibliotekų licencijos / licences of the fonts and libraries used\n\n' + lic.join('\n'));
writeFileSync('dist/manifestas.webmanifest', JSON.stringify({ name: 'Septyni kiemai', short_name: 'Septyni kiemai', description: 'Žaidimai tik su nemokamais žaidimo kreditais be piniginės vertės. 18+.', lang: 'lt', start_url: './index.html', scope: './', display: 'standalone', background_color: '#0f2a30', theme_color: '#0f2a30', icons: [{ src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml' }, { src: 'zenklas-192.png', sizes: '192x192', type: 'image/png' }, { src: 'zenklas-512.png', sizes: '512x512', type: 'image/png' }] }, null, 1));
// Saugyklos versija – visų failų turinio maiša: pasikeitus bent vienam failui, senoji saugykla ištrinama
const files = readdirSync('dist', { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => './' + relative('dist', join(f.parentPath, f.name)).replaceAll('\\', '/')).sort(), sum = createHash('sha256'); for (const f of files) sum.update(f).update(readFileSync('dist/' + f));
writeFileSync('dist/sw.js', readFileSync('tools/sw.js', 'utf8').replace('/*VERSIJA*/', sum.digest('hex').slice(0, 12)).replace('/*FAILAI*/[]', () => JSON.stringify(files)));
console.log(`dist/ paruoštas per ${((Date.now() - t0) / 1000).toFixed(1)} s`);
