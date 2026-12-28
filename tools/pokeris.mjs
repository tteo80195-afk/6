// node tools/pokeris.mjs '<json>' | --failas <atvejai.json> | --rankos <poros.tsv>
import { readFileSync } from 'node:fs';
import { load } from './bundle.mjs';
const { run, compare } = await load('src/core/poker/tool.ts');
const [a, b] = process.argv.slice(2);
if (a === '--failas') console.log(JSON.stringify(JSON.parse(readFileSync(b, 'utf8')).map((c) => ({ id: c.id, ...run(c.hand) })), null, 1));
else if (a === '--rankos') process.stdout.write(readFileSync(b, 'utf8').split('\n').filter((l) => l && !l.startsWith('A_')).map(compare).join('\n') + '\n');
else if (a && a[0] === '{') console.log(JSON.stringify(run(JSON.parse(a))));
else console.log(`Naudojimas:\n  node tools/pokeris.mjs '{"stacks":[…],"button":0,"sb":50,"bb":100,"ante":0,"holes":[["As","Ah"],…],"board":["2c",…],"actions":[[0,"raiseTo",300],[1,"call"],…]}'\n  node tools/pokeris.mjs --failas atvejai.json\n  node tools/pokeris.mjs --rankos poros.tsv   (eilutė: A kortos, B kortos, lenta – atskirta tabuliacija)`);
