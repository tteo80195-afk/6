// node tools/botai.mjs [rankų] – botų statistika prie 6 vietų stalo; žetonų suma tikrinama po kiekvienos rankos
import { load } from './bundle.mjs';
const { run, show, STYLES, styleOf } = await load('sim/botai.ts');
const n = +(process.argv[2] ?? 20000), t0 = Date.now(), t = run(STYLES, n, 7);
const f = (x) => x.toFixed(1).padStart(6);
console.log(`${n} rankų, žetonų suma nepakito. ${((Date.now() - t0) / 1000).toFixed(1)} s\nstilius        VPIP (tikslas)  PFR (tikslas)  3-bet (tikslas)  AF (tikslas)  bb/100`);
STYLES.forEach((s, i) => { const x = show(t[i]), g = s.target; console.log(s.id.padEnd(14), f(x.vpip), `(${g.vpip})`, f(x.pfr), `(${g.pfr})`, f(x.three), `(${g.three})`, f(x.af), `(${g.af})`, f(x.bb)); });
for (const id of ['tvarkingas', 'skaiciuotojas']) console.log(`${id} prieš atsitiktinį žaidėją: dviese ${f(show(run([styleOf(id), null], 10000, 3)[0]).bb)}, šešiese ${f(show(run([styleOf(id), null, null, null, null, null], 4000, 3)[0]).bb)} bb/100`);
