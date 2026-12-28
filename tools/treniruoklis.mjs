// node tools/treniruoklis.mjs            – sugeneruoja 240 situacijų (5 tipai × 3 lygiai × 16) į src/data/treniruoklis.json
// node tools/treniruoklis.mjs --rodyti   – išveda visas situacijas su skaičiais (JSON), kad kitas galėtų perskaičiuoti
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { load } from './bundle.mjs';
const { drill, levelOfDrill, DRILLS } = await load('src/core/poker/drill.ts'), file = new URL('../src/data/treniruoklis.json', import.meta.url), N = 16, [, , cmd, only] = process.argv;
if (cmd === '--rodyti') {
  const { fmtCard } = await load('src/core/poker/eval.ts');
  console.log(JSON.stringify(JSON.parse(readFileSync(file, 'utf8')).flatMap(([t, l, seeds]) => seeds.map((s) => { const d = drill(t, s); return { type: t, level: l, seed: s, hero: d.hero.map(fmtCard), board: d.board.map(fmtCard), villain: d.villain?.map(fmtCard), best: d.best, nums: d.nums, spot: d.spot[0], why: d.why[0] }; })), null, 1));
} else if (cmd === '--tipas') { // vienas tipas: po lygiai kiekvieno teisingo atsakymo, kad atsakymo nebūtų galima atspėti iš dažnio
  const got = [1, 2, 3].map(() => ({})), full = (g) => Object.values(g).flat().length >= N;
  for (let s = 1; s < 60000 && !got.every(full); s++) { const d = drill(only, s); if (!d) continue; const a = (got[levelOfDrill(d) - 1][d.best] ??= []); if (a.length < N / 2) a.push(s); }
  console.log(JSON.stringify(got.map((g, l) => [only, l + 1, Object.values(g).flat().sort((a, b) => ((a * 7919) % 1009) - ((b * 7919) % 1009))])));
} else {
  const parts = await Promise.all(DRILLS.map(({ id }) => new Promise((ok, no) => execFile(process.execPath, [fileURLToPath(import.meta.url), '--tipas', id], (e, out) => (e ? no(e) : ok(JSON.parse(out))))))), out = parts.flat(), bad = out.filter((x) => x[2].length !== N);
  if (bad.length) { console.error('trūksta situacijų:', bad.map((x) => x[0] + ' ' + x[1] + ': ' + x[2].length).join('; ')); process.exit(1); }
  writeFileSync(file, JSON.stringify(out) + '\n'); console.log(out.reduce((s, x) => s + x[2].length, 0), 'situacijų');
}
