/** Viskas viena komanda: npm run patikra. Lentelė pabaigoje, išėjimo kodas ≠ 0, jei kas nors krito. `--greita` – be e2e ir ištvermės. */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { PAGES } from './pages.mjs';

const quick = process.argv.includes('--greita'), rows = [];
const run = (name, cmd, args, env = {}) => new Promise((done) => {
  const t = Date.now(), c = spawn(cmd, args, { env: { ...process.env, ...env } }); let out = ''; for (const s of [c.stdout, c.stderr]) s.on('data', (d) => { out += d; });
  c.on('close', (code) => { const bad = out.split('\n').filter((l) => /^\s*(✗|×|FAIL)|error TS/.test(l)).slice(0, 12), sum = out.match(/Tests\s+.*|✓ be klaidų.*/)?.[0]?.trim() ?? (out.match(/^✓/gm)?.length ? `✓ ${out.match(/^✓/gm).length}` : ''); rows.push([name, code === 0, Math.round((Date.now() - t) / 1000), bad.length ? '' : sum]); console.log(`${code === 0 ? '✓' : '✗'} ${name}`); if (code) console.log((bad.length ? bad : out.trim().split('\n').slice(-12)).map((l) => '    ' + l.trim().slice(0, 300)).join('\n')); done(code === 0); });
});
const check = (name, fn) => { const t = Date.now(); let bad; try { bad = fn(); } catch (e) { bad = [e.message]; } rows.push([name, !bad.length, Math.round((Date.now() - t) / 1000), '']); console.log(`${bad.length ? '✗' : '✓'} ${name}`); for (const b of bad.slice(0, 12)) console.log('    ' + b); };
const files = (d, re) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (['node_modules', '.git', '.claude'].includes(e.name) ? [] : e.isDirectory() ? files(d + '/' + e.name, re) : re.test(e.name) ? [d + '/' + e.name] : []));

/** Tik kreditai: jokių mokėjimų, valiutų ar lošimo svetainių. Išimtis – „Kiek tai kainuotų“ ir README sakinys, kodėl pinigų nėra. */
const money = () => {
  const bad = [], src = files('src', /\.(tsx?|css|json)$/).concat(files('serveris', /\.mjs$/), PAGES.map((p) => p + '.html')), cost = /src\/pages\/cost\.tsx$/;
  const PAY = /\b(stripe|paypal|braintree|adyen|paysera|klarna|metamask|walletconnect|web3|ethers|coinbase|bitcoin|ethereum|usdt|btc|eth)\b/i, FIELD = /\b(currency|deposit|withdraw(?!n)\w*|iban|cardNumber|giftcard|promo_?code|referral|voucher)\b|\b(įneš\w*|išsiimti pinig\w*|pirkti kredit\w*|buy credits)\b/i, CASH = /€|\b(EUR|USD|GBP)\b|[£¥₿]/;
  for (const f of src) for (const [i, l] of readFileSync(f, 'utf8').split('\n').entries()) { const m = PAY.exec(l) ?? FIELD.exec(l) ?? (cost.test(f) ? null : CASH.exec(l)); if (m) bad.push(`${f}:${i + 1} „${m[0]}“`); }
  const deps = Object.keys({ ...JSON.parse(readFileSync('package.json', 'utf8')).dependencies }), ok = /^(@fontsource(-variable)?\/|preact$|@preact\/signals$|ws$)/; for (const d of deps) if (!ok.test(d)) bad.push('nežinoma priklausomybė: ' + d);
  // Vienintelės išorinės nuorodos puslapiuose: pagalba ir SVG vardų sritis
  for (const f of files('dist', /\.(html|js)$/)) for (const m of readFileSync(f, 'utf8').matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) if (!/^(www\.)?(w3\.org|viltieslinija\.lt|localhost|127\.0\.0\.1|preactjs\.com|github\.com)$/i.test(m[1])) bad.push(`${f}: nuoroda ${m[1]}`);
  return [...new Set(bad)];
};
const label = () => PAGES.filter((p) => !/18\+ · žaidimo kreditai be piniginės vertės/.test(readFileSync(`dist/${p}.html`, 'utf8'))).map((p) => p + '.html be 18+ žymos');
const licences = () => { const t = existsSync('dist/licencijos.txt') ? readFileSync('dist/licencijos.txt', 'utf8') : ''; return Object.keys(JSON.parse(readFileSync('package.json', 'utf8')).dependencies).filter((d) => !t.includes('\n' + d + ' ')).map((d) => 'nėra licencijos: ' + d); };
const secrets = () => files('.', /\.(tsx?|mjs|json|md|html|css)$/).filter((f) => !f.startsWith('./dist') && !f.endsWith('package-lock.json')).flatMap((f) => { const m = /-----BEGIN [A-Z ]*PRIVATE KEY|\bAKIA[0-9A-Z]{16}\b|\bgh[pousr]_[A-Za-z0-9]{30,}|\bsk-[A-Za-z0-9-]{20,}|[a-z0-9._%+-]+@(gmail|outlook|yahoo|hotmail)\.[a-z]+/i.exec(readFileSync(f, 'utf8')); return m ? [`${f}: „${m[0].slice(0, 12)}…“`] : []; });
const weight = async () => { const { gzipSync } = await import('node:zlib'); return readdirSync('dist/assets').filter((f) => f.endsWith('.js')).map((f) => [f, gzipSync(readFileSync('dist/assets/' + f)).length]).filter(([, n]) => n > 60_000).map(([f, n]) => `${f}: ${n} B`); };

const t0 = Date.now(), node = process.execPath, built = await run('tipai ir surinkimas', 'npm', ['run', 'build']);
await run('vienetų testai', 'npx', ['vitest', 'run']);
if (built) {
  const heavy = await weight(); check('puslapio dydis iki 60 KB', () => heavy); check('tik kreditai: jokių mokėjimų, valiutų ir svetimų nuorodų', money); check('18+ žyma visuose puslapiuose', label); check('šriftų ir bibliotekų licencijos', licences); check('jokių raktų ir asmens duomenų', secrets);
  if (!quick) { await Promise.all([1, 2].map((i) => run(`naršyklės testai ${i}/2`, node, ['tools/e2e.mjs'], { DALIS: `${i}/2` }))); await run('ištvermė, 1 min.', node, ['tools/istverme.mjs', '--min', '1']); }
}
const w = Math.max(...rows.map((r) => r[0].length)); console.log('\n' + rows.map(([n, ok, s, x]) => `${ok ? '✓' : '✗'} ${n.padEnd(w)}  ${String(s).padStart(4)} s  ${x}`).join('\n')); const bad = rows.filter((r) => !r[1]).length;
console.log(bad ? `\n✗ krito: ${bad} iš ${rows.length}` : `\n✓ viskas gerai: ${rows.length} iš ${rows.length} (${Math.round((Date.now() - t0) / 1000)} s)`); process.exit(bad ? 1 : 0);
