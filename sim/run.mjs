// Naudojimas: npm run sim -- [žaidimas,...] [--rounds=10000000]
import { build } from 'esbuild';
import { Worker } from 'node:worker_threads';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdtempSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const rounds = Number(args.find((a) => a.startsWith('--rounds='))?.slice(9) ?? 10_000_000);
const only = args.find((a) => !a.startsWith('--'))?.split(',');
const dir = mkdtempSync(join(tmpdir(), 'sim-'));
await build({ entryPoints: ['sim/worker.ts', 'src/core/registry.ts'], outdir: dir, bundle: true, platform: 'node', format: 'esm', outExtension: { '.js': '.mjs' }, outbase: '.', logLevel: 'error' });
const { GAMES } = await import(pathToFileURL(join(dir, 'src/core/registry.mjs')));
const file = 'src/data/rtp.json';
const out = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
const threads = availableParallelism();
let bad = 0;
for (const g of GAMES) {
  if (g.dealOnly || (only && !only.includes(g.id))) continue;
  out[g.id] = {};
  for (const c of g.configs) {
    const t0 = Date.now();
    const per = Math.ceil(rounds / threads);
    const parts = await Promise.all(Array.from({ length: threads }, (_, i) => new Promise((ok, no) => {
      // Sėkla išvedama iš pavadinimo – rezultatą gali atkartoti bet kas.
      const seed = createHash('sha256').update(`septyni-kiemai:${g.id}:${c.key}:${i}`).digest('hex');
      const w = new Worker(join(dir, 'sim/worker.mjs'), { workerData: { game: g.id, config: c.key, rounds: per, seed } });
      w.on('message', ok); w.on('error', no);
    })));
    const n = per * threads;
    const s = parts.reduce((a, b) => ({ sum: a.sum + b.sum, sq: a.sq + b.sq, wins: a.wins + b.wins, max: Math.max(a.max, b.max) }));
    const mean = s.sum / n, sd = Math.sqrt(s.sq / n - mean * mean), se = sd / Math.sqrt(n);
    const theory = g.rtp(c.p), z = se ? (mean - theory) / se : 0;
    if (Math.abs(z) > 4) bad++;
    out[g.id][c.key] = { theory: +theory.toFixed(6), sim: +mean.toFixed(6), se: +se.toFixed(6), sd: +sd.toFixed(3), hit: +(s.wins / n).toFixed(5), max: +s.max.toFixed(2), rounds: n };
    console.log(`${g.id.padEnd(10)} ${c.key.padEnd(14)} teorija ${(theory * 100).toFixed(3)}%  simuliacija ${(mean * 100).toFixed(3)}%  ±${(se * 100).toFixed(3)}  z=${z.toFixed(2)}  ${((Date.now() - t0) / 1000).toFixed(1)}s${Math.abs(z) > 4 ? '  <<< NESUTAMPA' : ''}`);
    writeFileSync(file, JSON.stringify(out, null, 1) + '\n');
  }
}
process.exit(bad ? 1 : 0);
