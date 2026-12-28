// node tools/raundas.mjs <žaidimas> '<json>'
// node tools/raundas.mjs --partija <žaidimas> '<json>' --nuo 0 --kiek N
// node tools/raundas.mjs --pagalba
import { load } from './bundle.mjs';
import { writeSync } from 'node:fs';
const a = process.argv.slice(2);
const opt = (k, d) => { const i = a.indexOf(k); return i < 0 ? d : a.splice(i, 2)[1]; };
const nuo = +opt('--nuo', 0), kiek = +opt('--kiek', 1);
const part = a.indexOf('--partija'); if (part >= 0) a.splice(part, 1);
const { TOOLS, round, batch } = await load('src/core/cli.ts');
if (!a.length || a.includes('--pagalba')) {
  console.log('Įvestis visada turi serverSeed, clientSeed, nonce.\n' + Object.entries(TOOLS).map(([k, v]) => `${k.padEnd(12)} ${v.help}`).join('\n'));
  process.exit(0);
}
try {
  const input = JSON.parse(a[1] ?? '{}');
  if (part < 0) console.log(JSON.stringify(round(a[0], input)));
  else {
    let buf = [], put = () => { let b = Buffer.from(buf.join('\n') + '\n'); while (b.length) { try { b = b.subarray(writeSync(1, b)); } catch (e) { if (e.code !== 'EAGAIN') throw e; } } buf = []; };
    batch(a[0], input, nuo, kiek, (l) => { buf.push(l); if (buf.length >= 5000) put(); });
    if (buf.length) put();
  }
} catch (e) { console.error('klaida: ' + e.message); process.exit(1); }
