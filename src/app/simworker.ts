import { gameById } from '../core/registry';
import { FairStream, randomHex } from '../core/sg1';
import { Hmac } from '../core/sha256';
import { SYSTEMS, odds, rng, simulate, type Plan } from '../core/strategijos';

/** Naršyklės simuliacija: tas pats kodas kaip žaidime, tik be ekrano. */
self.onmessage = (e: MessageEvent<{ game: string; config: string; rounds: number; plan?: Plan }>) => {
  if (e.data.plan) return lab(e.data.game, e.data.config, e.data.plan);
  const { game, config, rounds } = e.data;
  const g = gameById(game)!, p = g.configs.find((c) => c.key === config)!.p;
  const s = new FairStream(new Hmac(randomHex(32)), 'narsykle', 0);
  let sum = 0, sq = 0, hit = 0;
  const step = Math.max(1000, Math.floor(rounds / 60)), t0 = performance.now();
  for (let n = 1; n <= rounds; n++) {
    s.reset('narsykle', n);
    const m = g.mult(p, g.play(s, p));
    sum += m; sq += m * m; if (m > 0) hit++;
    if (n % step === 0 || n === rounds) {
      const mean = sum / n;
      self.postMessage({ n, mean, se: Math.sqrt(Math.max(0, sq / n - mean * mean) / n), hit: hit / n, ms: performance.now() - t0, done: n === rounds });
    }
  }
};

/** „Strategijų laboratorija“: pirma pasirinkta sistema (su keliais piešiniui), tada likusios palyginimui. */
function lab(game: string, config: string, plan: Plan) {
  const g = gameById(game)!, o = odds(g, g.configs.find((c) => c.key === config)!.p), rand = rng(crypto.getRandomValues(new Int32Array(4)));
  for (const system of [plan.system, ...SYSTEMS.filter((s) => s !== plan.system && s !== 'sava')]) { const main = system === plan.system, r = simulate({ ...plan, system }, o, rand, 200_000, performance.now() + (main ? 2500 : 900)); if (!main) r.paths = []; self.postMessage({ system, r, rtp: o.rtp }); }
  self.postMessage({ done: true });
}
