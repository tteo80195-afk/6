/** Kalibravimas: rodyta tikimybė (prieš rungtynes ir gyvai) prieš tikrą dažnį. Paleidžiama per tools/lyga.mjs. */
import { distAt, football, basketball, tennis, markets, prob, run, test, type Params, type Sport } from '../src/core/games/sportas';
import { FairStream } from '../src/core/sg1';
import { Hmac } from '../src/core/sha256';
export function calibrate(s: Sport, n: number, seed: string) {
  const r = new FairStream(new Hmac(seed + s), 'kalibravimas', 0), bins = Array.from({ length: 20 }, () => ({ n: 0, p: 0, v: 0, hit: 0 })), live = bins.map((b) => ({ ...b }));
  let x = 1; for (const ch of seed + s) x = (x * 31 + ch.charCodeAt(0)) >>> 0; const u = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2 ** 32; };
  const pool: Params[] = Array.from({ length: 24 }, () => (s === 'f' ? football(0.6 + u(), 0.6 + u(), 0.6 + u(), 0.6 + u()) : s === 'k' ? basketball(0.93 + u() * 0.14, 0.95 + u() * 0.1, 0.93 + u() * 0.14, 0.95 + u() * 0.1) : tennis(0.6 + u() * 0.08, u() * 0.05, 0.6 + u() * 0.08, u() * 0.05)));
  // Prieš rungtynes: visos rinkos, tikimybė apskaičiuota vieną kartą porai
  const pre = pool.map((m) => { const d = distAt(m, null, 0); return markets(m).flatMap((k) => k.picks).map(([id]) => ({ q: prob(s, d, [id]), f: test(s, id) })); });
  for (let i = 0; i < n; i++) {
    const j = i % 24, m = pool[j]; r.reset('kalibravimas', i); const c = run(r, m); for (const k of pre[j]) { const b = bins[Math.min(19, Math.floor(k.q * 20))]; b.n++; b.p += k.q; b.v += k.q * (1 - k.q); if (k.f(...c.end)) b.hit++; }
    if (i % (s === 'k' ? 8 : 2) === 0) { const st = Math.floor(u() * (s === 't' ? 200 : c.s === 'k' ? 152 : 90)); if (st >= c.steps) continue; // žingsnis negali priklausyti nuo mačo ilgio, nes ilgis jau yra ateities žinia
      const d = distAt(m, c, st), list = markets(m).flatMap((k) => k.picks), id = list[Math.floor(u() * list.length)][0], q = prob(s, d, [id]); if (q > 0 && q < 1) { const b = live[Math.min(19, Math.floor(q * 20))]; b.n++; b.p += q; b.v += q * (1 - q); if (test(s, id)(...c.end)) b.hit++; } }
  }
  const fold = (a: typeof bins) => a.filter((b) => b.n > 200).map((b) => ({ n: b.n, p: +(b.p / b.n).toFixed(5), hit: +(b.hit / b.n).toFixed(5), pp: +((b.hit - b.p) / b.n * 100).toFixed(3), z: +((b.hit - b.p) / Math.sqrt(b.v)).toFixed(2) }));
  return { s, n, pre: fold(bins), live: fold(live) };
}
