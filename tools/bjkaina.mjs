// node tools/bjkaina.mjs            – suskaičiuoja visų strategijos langelių veiksmų vertes į src/data/bjkaina.json
// node tools/bjkaina.mjs --rodyti   – išveda lentelę: eilutė, dalytojo korta, veiksmas, vertė ir klaidos kaina % statymo (TSV)
import { writeFileSync } from 'node:fs';
import { load } from './bundle.mjs';
const { ROWS, COLS, cellEvs, movesOf, right } = await load('src/core/games/bjtren.ts'), t0 = Date.now(), show = process.argv.includes('--rodyti');
const out = Object.fromEntries(ROWS.map((r) => [r.id, COLS.map((_, c) => { const e = cellEvs(r, c); return movesOf(r).map((m) => Math.round(e[m] * 1e5)); })]));
if (show) for (const r of ROWS) COLS.forEach((c, i) => movesOf(r).forEach((m, k) => { const v = out[r.id][i], best = right(r.id, i); console.log([r.id, c, m, (v[k] / 1e3).toFixed(3), ((v[movesOf(r).indexOf(best)] - v[k]) / 1e3).toFixed(3), m === best ? '*' : ''].join('\t')); }));
else { writeFileSync(new URL('../src/data/bjkaina.json', import.meta.url), JSON.stringify(out) + '\n'); console.log(ROWS.length * COLS.length, 'langelių,', ((Date.now() - t0) / 1000).toFixed(1), 's'); }
