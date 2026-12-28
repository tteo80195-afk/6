// Pokerio mokyklos pradžios ir pabaigos testai: node tools/mokyklostestas.mjs → src/data/mokyklostestas.json
// Paliekamos tik situacijos, kuriose skaičiavimas aiškiai sutampa su pamokos taisykle; kiekvienai temai parenkama panašaus sunkumo pora.
import { execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { load } from './bundle.mjs';
const part = process.argv[2];
if (part !== undefined) { const { topic } = await load('sim/egzaminas.ts'); console.log(JSON.stringify(topic(+part, +process.argv[3], +process.argv[4], +process.argv[5]))); process.exit(0); }
const q = [...Array(10).keys()], out = [], t0 = Date.now();
await Promise.all([0, 1, 2].map(async () => { while (q.length) { const t = q.shift(); const r = JSON.parse(await new Promise((ok, no) => execFile(process.execPath, [process.argv[1], t, 6, 300, 6000], { maxBuffer: 1e8 }, (e, o) => (e ? no(e) : ok(o))))); out[t] = r; console.log(`tema ${t}: tinka ${r.good.length} iš ${r.tried}, ${Math.round((Date.now() - t0) / 1000)} s`, r.good.map((s) => s.opts.map((o) => o[0][0] + o[2]).join(' ') + ' ±' + s.err).join(' | ')); } }));
/** Sunkumas – vidutinė klaidos kaina: poros kuo artimesnės, o likęs skirtumas tarp testų išlyginamas. */
const cost = (s) => s.opts.reduce((a, o) => a + o[2], 0) / (s.opts.length - 1), A = [], B = []; let d = 0;
for (const { t, good } of out) { let best = null; if (good.length < 2) throw new Error('per mažai situacijų: tema ' + t); for (let i = 0; i < good.length; i++) for (let j = i + 1; j < good.length; j++) { const k = Math.abs(cost(good[i]) - cost(good[j])); if (!best || k < best.k) best = { k, x: good[i], y: good[j] }; } let { x, y } = best; if ((cost(x) - cost(y)) * d > 0) [x, y] = [y, x]; d += cost(x) - cost(y); A.push(x); B.push(y); }
writeFileSync('src/data/mokyklostestas.json', JSON.stringify({ a: A, b: B }) + '\n');
console.log('vidutinė klaidos kaina, šimtosios blindo:', Math.round(A.reduce((x, s) => x + cost(s), 0) / 10), Math.round(B.reduce((x, s) => x + cost(s), 0) / 10));
