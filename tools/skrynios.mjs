// node tools/skrynios.mjs – χ² patikra: 12 skrynių po 1 mln. atidarymų ir dvikovų vietų lygybė (kiekviena atskiroje gijoje)
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { load } from './bundle.mjs';
if (!isMainThread) { const m = await load('sim/skrynios.ts'); parentPort.on('message', (j) => parentPort.postMessage(m[j[0]](...j[1]))); }
else {
  const jobs = [...Array.from({ length: 12 }, (_, k) => ['chest', [k]]), ...[2, 3, 4].flatMap((n) => ['most', 'least'].map((m) => ['battle', [n, m]]))]; let bad = 0;
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), jobs.length) }, () => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url)), next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else { void w.terminate(); ok(); } };
    w.on('error', no); w.on('message', (r) => { if (r.id) { if (r.p <= 0.001) bad++; console.log(`${r.id.padEnd(14)} χ²=${r.chi2.toFixed(2).padStart(6)}  p=${r.p.toFixed(3)}  ${r.seen.join(' ')}`); } else { if (r.z.some((z) => Math.abs(z) > 3.5)) bad++; console.log(`dvikova ${r.n} ${r.mode.padEnd(6)} vietų z: ${r.z.join(' ')}`); } next(); }); next();
  }))); console.log(bad ? 'NESUTAMPA: ' + bad : 'viskas sutampa'); process.exit(bad ? 1 : 0);
}
