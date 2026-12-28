// node tools/pokeris.mjs '<json>' | --failas <atvejai.json> | --rankos <poros.tsv>
import { readFileSync } from 'node:fs';
import { load } from './bundle.mjs';
const { run, compare, lygybe } = await load('src/core/poker/tool.ts');
const [a, b] = process.argv.slice(2);
if (a === '--failas') console.log(JSON.stringify(JSON.parse(readFileSync(b, 'utf8')).map((c) => ({ id: c.id, ...run(c.hand) })), null, 1));
else if (a === '--rankos') process.stdout.write(readFileSync(b, 'utf8').split('\n').filter((l) => l && !l.startsWith('A_')).map(compare).join('\n') + '\n');
else if (a === '--lygybe') { const x = JSON.parse(b); console.log(JSON.stringify(Array.isArray(x) ? x.map(lygybe) : lygybe(x))); }
else if (a && a[0] === '{') console.log(JSON.stringify(run(JSON.parse(a))));
else if (a === '--tverme') { // N rankų keturiuose procesuose: žetonų suma po kiekvieno ėjimo ir po padalijimo, ir atskirai per ilgas sesijas
  const n = +(b ?? 1e6), { execFile } = await import('node:child_process'), t0 = Date.now(), part = process.argv[4];
  if (part) console.log(JSON.stringify((await load('sim/tverme.ts')).run(+part, n)));
  else { const r = (await Promise.all([1, 2, 3, 4].map((k) => new Promise((ok, no) => execFile(process.execPath, [process.argv[1], '--tverme', String(Math.ceil(n / 4)), String(k)], (e, o) => (e ? no(e) : ok(JSON.parse(o)))))))).reduce((x, y) => { for (const k in y) x[k] += y[k]; return x; }); console.log(r, `– kreditų suma nepakito nė karto. ${((Date.now() - t0) / 1000).toFixed(0)} s`); }
}
else console.log(`Naudojimas:\n  node tools/pokeris.mjs '{"stacks":[…],"button":0,"sb":50,"bb":100,"ante":0,"holes":[["As","Ah"],…],"board":["2c",…],"actions":[[0,"raiseTo",300],[1,"call"],…]}'\n  node tools/pokeris.mjs --failas atvejai.json\n  node tools/pokeris.mjs --rankos poros.tsv   (eilutė: A kortos, B kortos, lenta – atskirta tabuliacija; po 4 kortas – Omaha)\n  node tools/pokeris.mjs --lygybe '{"holes":[["As","Ah"],["Kd","Kc"]],"board":[]}'   (tiksli tikimybė; null vietoj rankos – atsitiktinė; galima paduoti masyvą)\n  Pot-limit Omaha: pridėk "variantas":"omaha" ir rankas po 4 kortas; maxRaiseTo tada riboja bankas\n  node tools/pokeris.mjs --tverme 1000000`);
