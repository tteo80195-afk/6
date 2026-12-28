/** Viskas viena komanda: npm run patikra. Lentelė pabaigoje, išėjimo kodas ≠ 0, jei kas nors krito. `--greita` – be e2e ir ištvermės. */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { PAGES } from './pages.mjs';
import { load } from './bundle.mjs';

const quick = process.argv.includes('--greita'), still = process.argv.includes('--be-testu'), rows = [];
const run = (name, cmd, args, env = {}) => new Promise((done) => {
  const t = Date.now(), c = spawn(cmd, args, { env: { ...process.env, ...env } }); let out = ''; for (const s of [c.stdout, c.stderr]) s.on('data', (d) => { out += d; });
  c.on('close', (code) => { const bad = out.split('\n').filter((l) => /^\s*(✗|×|FAIL)|error TS/.test(l)).slice(0, 12), sum = out.match(/Tests\s+.*|✓ be klaidų.*/)?.[0]?.trim() ?? (out.match(/^✓/gm)?.length ? `✓ ${out.match(/^✓/gm).length}` : ''); rows.push([name, code === 0, Math.round((Date.now() - t) / 1000), bad.length ? '' : sum]); console.log(`${code === 0 ? '✓' : '✗'} ${name}`); if (code) console.log((bad.length ? bad : out.trim().split('\n').slice(-12)).map((l) => '    ' + l.trim().slice(0, 300)).join('\n')); done(code === 0); });
});
const check = (name, fn) => { const t = Date.now(); let bad; try { bad = fn(); } catch (e) { bad = [e.message]; } rows.push([name, !bad.length, Math.round((Date.now() - t) / 1000), '']); console.log(`${bad.length ? '✗' : '✓'} ${name}`); for (const b of bad.slice(0, 12)) console.log('    ' + b); };
const files = (d, re) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (['node_modules', '.git', '.claude'].includes(e.name) ? [] : e.isDirectory() ? files(d + '/' + e.name, re) : re.test(e.name) ? [d + '/' + e.name] : []));

/** Svetimų lošimo ženklų vardai čia tik maišos pavidalu, kad jų nebūtų net šiame faile. */
const FOREIGN = new Set('027f2547cf0a 08c3f6bb08d0 0a059c3a1e28 0ad9ede50c8a 0de8e1185f89 1762190e3513 190752849481 1c312dd6426a 1db41fc1e1f3 1e6289d844af 2843dabe5df1 28ee793c0f72 2c0c5201b00d 343d42d6f8fb 3d09460a6f3c 408bbfb77e82 408eda41c995 46958b2c27b8 5e0215337730 5fb0b28102be 68bc1c44b93c 6a2917b10544 6a8df6fd94b6 720310aa09f0 74e85dc5d4ed 794b63816fc5 8003a34f79b0 82f5db6f38c7 900883e45b3a 9852707034b7 a148d4b141ca adc2bb20fa50 af6d00b17a68 b14d60ce0f92 b308a462a570 b3f713a4de96 b59c8a33296f bbbc2caf036d bbf3266d6978 c3a4e47e51de c65fc16da3fa c7fe18220357 cb87b7885c94 d5789450f9a0 d5b2bd4bc73b daf2a325d0b3 dda1afb729d4 e85bd0802c1d ea2eed3c9233 f03b4f5c5b36 f1795761a193 f4c33302de48 f5e8c514124c f88c0b762c0b f92dae8422b1 fb5f967a5f38 fca69c220dca'.split(' '));
const foreign = (t) => [...new Set(t.toLowerCase().match(/[a-z0-9]{4,}/g) ?? [])].filter((w) => FOREIGN.has(createHash('sha256').update(w).digest('hex').slice(0, 12)));
/** Tik kreditai: jokių mokėjimų, valiutų ar lošimo svetainių. Išimtis – „Kiek tai kainuotų“ ir README sakinys, kodėl pinigų nėra. */
const money = () => {
  const bad = [], src = files('src', /\.(tsx?|css|json)$/).concat(files('serveris', /\.mjs$/), PAGES.map((p) => p + '.html')), cost = /src\/pages\/cost\.tsx$/;
  const PAY = /\b(stripe|paypal|braintree|adyen|paysera|klarna|metamask|walletconnect|web3|ethers|coinbase|bitcoin|ethereum|usdt|btc|eth)\b/i, FIELD = /currency|deposit|withdraw(?!n)|cashier|\biban\b|card_?number|gift_?card|promo_?code|referral|voucher|payment|checkout(?!s)/i, CASH = /€|\b(EUR|USD|GBP)\b|[£¥₿]/;
  for (const f of src) for (const [i, l] of readFileSync(f, 'utf8').split('\n').entries()) { const m = PAY.exec(l) ?? FIELD.exec(l) ?? (cost.test(f) ? null : CASH.exec(l)); if (m) bad.push(`${f}:${i + 1} „${m[0]}“`); }
  const deps = Object.keys({ ...JSON.parse(readFileSync('package.json', 'utf8')).dependencies }), ok = /^(@fontsource(-variable)?\/|preact$|@preact\/signals$|ws$)/; for (const d of deps) if (!ok.test(d)) bad.push('nežinoma priklausomybė: ' + d);
  // Vienintelės išorinės nuorodos puslapiuose: pagalba ir SVG vardų sritis
  for (const f of files('dist', /\.(html|js)$/)) for (const m of readFileSync(f, 'utf8').matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) if (!/^(www\.)?(w3\.org|viltieslinija\.lt|localhost|127\.0\.0\.1|preactjs\.com|github\.com)$/i.test(m[1])) bad.push(`${f}: nuoroda ${m[1]}`);
  for (const f of [...src, ...files('tools', /\.(mjs|html)$/), ...files('tests', /\.ts$/), ...readdirSync('.').filter((x) => x.endsWith('.md'))]) for (const w of foreign(readFileSync(f, 'utf8'))) bad.push(`${f}: svetimas ženklas „${w}“`);
  return [...new Set(bad)];
};
/** Rodomas RTP turi sutapti su taisyklėmis ir su 10 mln. raundų simuliacija. */
const { RTP_GAMES } = await load('src/core/registry.ts');
const rtps = () => { const D = JSON.parse(readFileSync('src/data/rtp.json', 'utf8')), bad = []; let n = 0;
  for (const g of RTP_GAMES) for (const c of g.configs) { const r = D[g.id]?.[c.key]; if (!r) { bad.push(`${g.id} ${c.key}: nėra simuliacijos`); continue; } n++; const th = g.rtp(c.p); if (Math.abs(th - r.theory) > 2e-6) bad.push(`${g.id} ${c.key}: taisyklės ${th}, įrašyta ${r.theory}`); if (Math.abs(r.sim - th) > 4.5 * r.se) bad.push(`${g.id} ${c.key}: simuliacija ${r.sim} toli nuo ${th}`); }
  if (n < 40) bad.push('palyginta tik ' + n); return bad; };
const label = () => PAGES.filter((p) => !/18\+ · žaidimo kreditai be piniginės vertės/.test(readFileSync(`dist/${p}.html`, 'utf8'))).map((p) => p + '.html be 18+ žymos');
const licences = () => { const t = existsSync('dist/licencijos.txt') ? readFileSync('dist/licencijos.txt', 'utf8') : ''; return Object.keys(JSON.parse(readFileSync('package.json', 'utf8')).dependencies).filter((d) => !t.includes('\n' + d + ' ')).map((d) => 'nėra licencijos: ' + d); };
const secrets = () => files('.', /\.(tsx?|mjs|json|md|html|css)$/).filter((f) => !f.startsWith('./dist') && !f.endsWith('package-lock.json')).flatMap((f) => { const m = /-----BEGIN [A-Z ]*PRIVATE KEY|\bAKIA[0-9A-Z]{16}\b|\bgh[pousr]_[A-Za-z0-9]{30,}|\bsk-[A-Za-z0-9-]{20,}|[a-z0-9._%+-]+@(gmail|outlook|yahoo|hotmail)\.[a-z]+/i.exec(readFileSync(f, 'utf8')); return m ? [`${f}: „${m[0].slice(0, 12)}…“`] : []; });
const weight = async () => { const { gzipSync } = await import('node:zlib'); return readdirSync('dist/assets').filter((f) => f.endsWith('.js')).map((f) => [f, gzipSync(readFileSync('dist/assets/' + f)).length]).filter(([, n]) => n > 60_000).map(([f, n]) => `${f}: ${n} B`); };

const t0 = Date.now(), node = process.execPath, built = await run('tipai ir surinkimas', 'npm', ['run', 'build']);
if (!still) await run('vienetų testai', 'npx', ['vitest', 'run']);
if (built) {
  const heavy = await weight(); check('puslapio dydis iki 60 KB', () => heavy); check('tik kreditai: jokių mokėjimų, valiutų ir svetimų nuorodų', money); check('RTP: ekranas, taisyklės ir simuliacija sutampa', rtps); check('18+ žyma visuose puslapiuose', label); check('šriftų ir bibliotekų licencijos', licences); check('jokių raktų ir asmens duomenų', secrets);
  if (!quick && !still) { await Promise.all([1, 2].map((i) => run(`naršyklės testai ${i}/2`, node, ['tools/e2e.mjs'], { DALIS: `${i}/2` }))); await run('ištvermė, 1 min.', node, ['tools/istverme.mjs', '--min', '1']); }
}
const w = Math.max(...rows.map((r) => r[0].length)); console.log('\n' + rows.map(([n, ok, s, x]) => `${ok ? '✓' : '✗'} ${n.padEnd(w)}  ${String(s).padStart(4)} s  ${x}`).join('\n')); const bad = rows.filter((r) => !r[1]).length;
console.log(bad ? `\n✗ krito: ${bad} iš ${rows.length}` : `\n✓ viskas gerai: ${rows.length} iš ${rows.length} (${Math.round((Date.now() - t0) / 1000)} s)`); process.exit(bad ? 1 : 0);
