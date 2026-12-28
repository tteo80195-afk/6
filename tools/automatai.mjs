// node tools/automatai.mjs [--sukimu=100000000] [--sekla=1] [--rasyti] [žaidimai,...]
// Nepriklausoma patikra C kalba: lentelės imamos iš matematikos eksporto, taisyklės perrašytos atskirai. Reikia gcc.
import { execFileSync, execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { load } from './bundle.mjs';
const a = process.argv.slice(2), opt = (k, d) => a.find((x) => x.startsWith(`--${k}=`))?.split('=')[1] ?? d;
const N = opt('sukimu', '100000000'), only = a.find((x) => !x.startsWith('--'))?.split(',');
const m = JSON.parse(JSON.stringify((await load('src/core/export.ts')).mathExport())).automatai.zaidimai, ids = Object.keys(m), g = Object.values(m), dir = mkdtempSync(join(tmpdir(), 'aut-'));
const arr = (x) => (Array.isArray(x) ? '{' + (x.length ? x.map(arr).join(',') : '0') + '}' : x);
const pay = g.map((z) => Array.from({ length: 9 }, (_, s) => z.ismokos[s] ?? [0]));
writeFileSync(join(dir, 'lenteles.h'), `static const int REEL[6][5][64]=${arr(g.map((z) => z.juostos))};static const int LEN[6][5]=${arr(g.map((z) => z.juostos.map((r) => r.length)))};static const int NS[6]=${arr(g.map((z) => z.simboliai.length))};static const double PAY[6][9][8]=${arr(pay)};static const int LINE[10][5]=${arr(m.gintaras.linijos)};static const double SCAT[6][16]=${arr(g.map((z) => z.skliaidosIsmokos ?? [0]))};static const int LIM[6][8]=${arr(g.map((z) => z.ribos ?? [0]))};static const double CAP[6]=${arr(g.map((z) => z.riba))};static const double VAL[8]=${arr(m.koriai.vertes)};static const int VW[8]=${arr(m.koriai.verciuSvoriai)};static const double QNEW=${m.koriai.naujoKorioTikimybe},FULL=${m.koriai.pilnaLentyna};\n`);
writeFileSync(join(dir, 'a.c'), readFileSync(new URL('../sim/automatai.c', import.meta.url)));
execFileSync('gcc', ['-O3', '-march=native', '-o', join(dir, 'a'), join(dir, 'a.c'), '-lm', '-lpthread'], { stdio: 'inherit' });
const file = new URL('../src/data/automatai.json', import.meta.url), T = availableParallelism(); let out = {}, bad = 0; try { out = JSON.parse(readFileSync(file)); } catch { /* dar nėra */ }
for (const [i, id] of ids.entries()) {
  if (only && !only.includes(id)) continue; const t0 = Date.now(), { stdout } = await promisify(execFile)(join(dir, 'a'), [i, N, T, opt('sekla', '1')]), r = JSON.parse(stdout), z = (r.rtp - m[id].rtp) / r.se, P = m[id].premija, f = r.prem / r.rounds, zp = (f - P.tikimybe) / Math.sqrt((P.tikimybe * (1 - P.tikimybe)) / r.rounds);
  out[id] = r; if (m[id].rtpTikslus ? Math.abs(z) > 4 : Math.abs(r.rtp - 0.96) > 0.003) bad++; if (P.tikslu && Math.abs(zp) > 4) bad++;
  console.log(`${id.padEnd(14)} ${m[id].rtpTikslus ? 'tiksliai' : 'įrašyta '} ${(m[id].rtp * 100).toFixed(3)}%  C ${(r.rtp * 100).toFixed(3)}% ±${(r.se * 100).toFixed(3)} z=${z.toFixed(2)} sd ${r.sd} moka ${(r.hit * 100).toFixed(2)}% daugiau nei statymą ${(r.over * 100).toFixed(2)}% ≥1000× ${r.big} riba ${r.cap} maks ${r.max} premija 1 iš ${(1 / f).toFixed(3)} (${P.tikslu ? 'tiksliai' : 'įrašyta'} ${P.vienasIs.toFixed(3)}, z=${zp.toFixed(2)})  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
if (a.includes("--rasyti")) writeFileSync(file, JSON.stringify(out, null, 1) + '\n'); rmSync(dir, { recursive: true }); process.exit(bad ? 1 : 0);
