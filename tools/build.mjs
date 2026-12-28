// Kiekvienas iš 8 puslapių – atskiras HTML su vienu įprastu scenarijumi (ne moduliu), todėl dist/ veikia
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
rmSync('dist', { recursive: true, force: true });
const classic = { name: 'classic', enforce: 'post', transformIndexHtml: (h) => h.replace(/<script type="module" crossorigin/g, '<script defer').replace(/<link rel="stylesheet" crossorigin/g, '<link rel="stylesheet"') };
const t0 = Date.now();
await Promise.all(PAGES.filter((p) => existsSync(p + '.html')).map((p, i) => build({
  configFile: false, base: './', logLevel: 'warn', plugins: [preact(), fonts, classic], publicDir: i ? false : 'public',
  build: { target: 'es2022', outDir: 'dist', emptyOutDir: false, cssCodeSplit: false, chunkSizeWarningLimit: 900, modulePreload: false, assetsInlineLimit: 0,
    rollupOptions: { input: p + '.html', output: { format: 'iife', entryFileNames: `assets/${p}-[hash].js`, assetFileNames: 'assets/[name]-[hash][extname]' } } },
})));
// Simuliacijos gija – atskiras failas, kurį „Tikrinti“ puslapis įkelia tik paspaudus „Simuliuoti“
const sim = await esbuild({ entryPoints: ['src/app/simworker.ts'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022' });
writeFileSync('dist/assets/simuliacija.js', 'window.simuliacija=' + JSON.stringify(sim.outputFiles[0].text));
const { mathExport, verifierTables } = await load('src/core/export.ts');
writeFileSync('dist/matematika.json', JSON.stringify(mathExport(), null, 1));
// Savarankiškas tikrintojas: vienas skaitomas failas, į kurį įdedamos tik viešos lentelės
const rows = (o, d) => (d && o && typeof o === 'object' && !Array.isArray(o) ? `{\n${Object.entries(o).map(([k, v]) => ' '.repeat(3 - d) + JSON.stringify(k) + ': ' + rows(v, d - 1)).join(',\n')}\n}` : JSON.stringify(o));
writeFileSync('dist/tikrintojas.html', readFileSync('tools/tikrintojas/tikrintojas.html', 'utf8').replace('/*LENTELES*/', () => rows(verifierTables(), 2)));
writeFileSync('dist/manifestas.webmanifest', JSON.stringify({ name: 'Septyni kiemai', short_name: 'Septyni kiemai', description: 'Žaidimai tik su nemokamais žaidimo kreditais be piniginės vertės. 18+.', lang: 'lt', start_url: './index.html', scope: './', display: 'standalone', background_color: '#0f2a30', theme_color: '#0f2a30', icons: [{ src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml' }, { src: 'zenklas-192.png', sizes: '192x192', type: 'image/png' }, { src: 'zenklas-512.png', sizes: '512x512', type: 'image/png' }] }, null, 1));
// Saugyklos versija – visų failų turinio maiša: pasikeitus bent vienam failui, senoji saugykla ištrinama
const files = readdirSync('dist', { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => './' + relative('dist', join(f.parentPath, f.name)).replaceAll('\\', '/')).sort(), sum = createHash('sha256'); for (const f of files) sum.update(f).update(readFileSync('dist/' + f));
writeFileSync('dist/sw.js', readFileSync('tools/sw.js', 'utf8').replace('/*VERSIJA*/', sum.digest('hex').slice(0, 12)).replace('/*FAILAI*/[]', () => JSON.stringify(files)));
console.log(`dist/ paruoštas per ${((Date.now() - t0) / 1000).toFixed(1)} s`);
