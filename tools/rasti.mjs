// node tools/rasti.mjs <automatas> <premija|pakartotinis|griūtys|didžiausias> [--n 1000000] [--nuo 0] [--vidurine 101] [--serverio <sėkla>] [--kliento <sėkla>]
// --vidurine K (tik premijai): ne pirma, o vidurinė pagal išmoką iš pirmų K premijų – taip parinkti „Parodyti premiją“ pavyzdžiai.
// Randa sėklas, su kuriomis įvykis tikrai įvyksta. Paieška be atsitiktinumo: tie patys parametrai visada duoda tą patį atsakymą.
import { load } from './bundle.mjs';
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a.splice(i, 2)[1]; };
const { SLOTS } = await load('src/core/games/slots.ts'), { DEMO_SEED, EVENTS, describe, find, input, middle } = await load('src/core/premijos.ts'), { round } = await load('src/core/cli.ts');
const n = +opt('n', 1_000_000), nuo = +opt('nuo', 0), vid = +opt('vidurine', 0), server = opt('serverio', DEMO_SEED), [id, ev] = a, client = opt('kliento', id), s = SLOTS.find((x) => x.id === id);
try {
  if (!id || a.includes('--pagalba')) { console.log(`node tools/rasti.mjs <automatas> <įvykis> [--n 1000000] [--nuo 0] [--vidurine 101] [--serverio sėkla] [--kliento sėkla]\nAutomatai: ${SLOTS.map((x) => x.id).join(', ')}\n${Object.entries(EVENTS).map(([k, v]) => `${k.padEnd(13)} ${v.help}`).join('\n')}`); process.exit(0); }
  if (!s) throw new Error(`nežinomas automatas „${id}“; yra: ${SLOTS.map((x) => x.id).join(', ')}`); if (!ev) throw new Error('nenurodytas įvykis; yra: ' + Object.keys(EVENTS).join(', ')); if (!(Number.isSafeInteger(n) && n > 0 && Number.isSafeInteger(nuo) && nuo >= 0)) throw new Error('--n turi būti teigiamas, --nuo – neneigiamas sveikasis skaičius');
  if (vid && (ev !== 'premija' || !Number.isSafeInteger(vid) || vid < 1)) throw new Error('--vidurine – teigiamas skaičius ir tik įvykiui „premija“');
  const f = vid ? middle(s, vid, n, server, client, nuo) : find(s, ev, n, server, client, nuo); if (!f) { console.error(`nerasta per ${n} sukimų (nonce ${nuo}–${nuo + n - 1}); bandyk didesnį --n arba kitą --nuo`); process.exit(2); }
  const x = input(s, f, server, client), chk = round('automatas', x); if (chk.multiplier !== describe(f).daugiklis) throw new Error('raundas.mjs duoda kitą rezultatą');
  console.log(JSON.stringify({ automatas: s.id, ivykis: ev, ...x, ...describe(f), patikrinta: f.tried, ...(ev === 'premija' ? { premija: s.bonus.name[0], vienasIs: +(1 / s.bonus.p).toFixed(2) } : {}) }, null, 1));
  console.log(`\nPatikra: node tools/raundas.mjs automatas '${JSON.stringify(x)}'`);
} catch (e) { console.error('klaida: ' + e.message); process.exit(1); }
