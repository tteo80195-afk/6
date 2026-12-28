// Kiekvienas iš 8 puslapių – atskiras HTML su vienu įprastu scenarijumi (ne moduliu), todėl dist/ veikia
// ir iš statinio serverio, ir tiesiog atidarius failą be interneto.
import { build } from 'vite';
import preact from '@preact/preset-vite';
import { rmSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { PAGES } from './pages.mjs';
import { load } from './bundle.mjs';

rmSync('dist', { recursive: true, force: true });
const classic = { name: 'classic', enforce: 'post', transformIndexHtml: (h) => h.replace(/<script type="module" crossorigin/g, '<script defer').replace(/<link rel="stylesheet" crossorigin/g, '<link rel="stylesheet"') };
const t0 = Date.now();
await Promise.all(PAGES.filter((p) => existsSync(p + '.html')).map((p, i) => build({
  configFile: false, base: './', logLevel: 'warn', plugins: [preact(), classic], publicDir: i ? false : 'public',
  build: { target: 'es2022', outDir: 'dist', emptyOutDir: false, chunkSizeWarningLimit: 900, modulePreload: false, assetsInlineLimit: 0,
    rollupOptions: { input: p + '.html', output: { format: 'iife', entryFileNames: `assets/${p}-[hash].js`, assetFileNames: 'assets/[name]-[hash][extname]' } } },
})));
const { mathExport, verifierTables } = await load('src/core/export.ts');
writeFileSync('dist/matematika.json', JSON.stringify(mathExport(), null, 1));
// Savarankiškas tikrintojas: vienas skaitomas failas, į kurį įdedamos tik viešos lentelės
const rows = (o, d) => (d && o && typeof o === 'object' && !Array.isArray(o) ? `{\n${Object.entries(o).map(([k, v]) => ' '.repeat(3 - d) + JSON.stringify(k) + ': ' + rows(v, d - 1)).join(',\n')}\n}` : JSON.stringify(o));
writeFileSync('dist/tikrintojas.html', readFileSync('tools/tikrintojas/tikrintojas.html', 'utf8').replace('/*LENTELES*/', () => rows(verifierTables(), 2)));
console.log(`dist/ paruoštas per ${((Date.now() - t0) / 1000).toFixed(1)} s`);
