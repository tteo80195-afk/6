// node tools/mokykla.mjs [--hands 120000] [--seed 2027] [--threads 2] [--dry] – ar mokyklos pamokos padeda: naujokas ir jis po kiekvienos pamokos
// tomis pačiomis kortomis prieš tuos pačius botus (6 vietos, 100 bb, blindai 0,5/1). Įrašo src/data/mokykla.json (diff – 10 pamokų minus naujokas, known – 10 minus 2 pamokos, gain – minus ankstesnė pamoka, visur porinis skirtumas); --dry – tik parodo.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { load } from './bundle.mjs';
const m = await load('sim/mokykla.ts'), L = Array.from({ length: 11 }, (_, i) => i), BLOKAS = 20;
if (!isMainThread) {
  parentPort.on('message', (from) => (from === null ? process.exit(0) : parentPort.postMessage({ from, rows: m.serijos(workerData.seed, from, Math.min(workerData.total, from + BLOKAS), L) })));
  parentPort.postMessage(null);
} else {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : +process.argv[i + 1]; };
  const seed = arg('seed', 2027), want = arg('hands', 120000), threads = Math.max(1, Math.min(3, arg('threads', 2))), step = m.SERIJA * m.VIETOS;
  if (!Number.isSafeInteger(seed) || !(want >= step)) throw new Error('netinkami --hands arba --seed');
  const total = Math.ceil(want / step) * m.VIETOS, rows = Array(total), t0 = Date.now(); let next = 0, done = 0, told = 0;
  await Promise.all(Array.from({ length: threads }, () => new Promise((ok, bad) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { seed, total } });
    w.on('error', bad); w.on('exit', ok);
    w.on('message', (x) => {
      if (x) { x.rows.forEach((r, i) => { rows[x.from + i] = r; }); done += x.rows.length; const p = Math.floor((10 * done) / total); if (p > told) { told = p; console.error(`${p * 10} %, ${((Date.now() - t0) / 1000).toFixed(0)} s`); } }
      w.postMessage(next < total ? next : null); next += BLOKAS;
    });
  })));
  const hands = total * m.SERIJA, r2 = (x) => Math.round(x * 100) / 100, r1 = (x) => Math.round(x * 10) / 10, est = (f) => { const v = m.vidurkis(rows.map(f)); return { bb100: r2(v.bb100), se: r2(v.se) }; };
  const pc = (l, k) => r1((100 * rows.reduce((a, r) => a + r[l][k], 0)) / hands);
  const steps = L.map((l) => ({ lesson: l, ...est((r) => r[l].net), vpip: pc(l, 'vpip'), pfr: pc(l, 'pfr'), showdown: pc(l, 'showdown'), gain: l ? est((r) => r[l].net - r[l - 1].net) : { bb100: 0, se: 0 } }));
  const out = { hands, bots: m.BOTAI, seed, rules: m.antspaudas(), steps, diff: est((r) => r[10].net - r[0].net), known: est((r) => r[10].net - r[2].net) };
  const f = (x, n = 8) => x.toFixed(1).padStart(n);
  console.log(`${hands} rankų kiekvienam, sėkla ${seed}, ${((Date.now() - t0) / 1000).toFixed(0)} s\npamoka  bb/100   ± pakl.    VPIP     PFR  iki atvertimo   nuo ankstesnės (± pakl.)`);
  for (const s of steps) console.log(String(s.lesson).padStart(6), f(s.bb100), f(s.se), f(s.vpip), f(s.pfr), f(s.showdown, 13), f(s.gain.bb100, 14), `(± ${s.gain.se.toFixed(1)})`);
  console.log(`baigęs mokyklą minus naujokas: ${out.diff.bb100} ± ${out.diff.se} bb/100, z = ${(out.diff.bb100 / out.diff.se).toFixed(1)}`);
  console.log(`palyginti su tuo, kas jau moka rankas ir eigą (po 2 pamokos): ${out.known.bb100} ± ${out.known.se} bb/100`);
  if (!process.argv.includes('--dry')) writeFileSync(fileURLToPath(new URL('../src/data/mokykla.json', import.meta.url)), JSON.stringify(out, null, 1) + '\n');
}
