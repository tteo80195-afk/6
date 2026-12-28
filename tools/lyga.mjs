// node tools/lyga.mjs – kalibravimas: 3 sporto šakos po 200 000 rungtynių, rodyta tikimybė prieš tikrą dažnį
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { load } from './bundle.mjs';
if (!isMainThread) { const m = await load('sim/lyga.ts'); parentPort.postMessage(m.calibrate(...workerData)); }
else {
  const n = Number(process.argv[2] ?? 200_000), seed = process.argv[3] ?? 'lyga'; let bad = 0;
  const out = await Promise.all(['f', 'k', 't'].map((s) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: [s, n, seed] }); w.on('message', ok); w.on('error', no); })));
  for (const r of out) for (const k of ['pre', 'live']) { console.log(`\n${r.s} Σz²=${r[k].reduce((a, b) => a + b.z ** 2, 0).toFixed(1)} iš ${r[k].length} ${k === 'pre' ? 'prieš rungtynes' : 'gyvai'}, ${r.n} rungtynių`); for (const b of r[k]) { const off = (k === 'pre' && Math.abs(b.pp) > 0.5) || Math.abs(b.z) > 3.3; if (off) bad++; console.log(`  rodyta ${(b.p * 100).toFixed(2).padStart(6)} %  įvyko ${(b.hit * 100).toFixed(2).padStart(6)} %  skirtumas ${b.pp.toFixed(3).padStart(7)} p. p.  z ${b.z.toFixed(2).padStart(5)}  (${b.n})${off ? '  !' : ''}`); } }
  if (process.argv.includes('--rasyti')) writeFileSync('src/data/kalibravimas.json', JSON.stringify(Object.fromEntries(out.map((r) => [r.s, { n: r.n, pre: r.pre, live: r.live }]))));
  console.log(bad ? 'NESUTAMPA: ' + bad : '\nviskas ribose'); process.exit(bad ? 1 : 0);
}
