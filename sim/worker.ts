import { parentPort, workerData } from 'node:worker_threads';
import { GAMES } from '../src/core/registry';
import { FairStream } from '../src/core/fair';
import { Hmac } from '../src/core/sha256';

// Kiekviena gija ima savo serverio sėklą ir eina per numerius – lygiai taip pat, kaip žaidžiant.
const { game, config, rounds, seed } = workerData as { game: string; config: string; rounds: number; seed: string };
const g = GAMES.find((x) => x.id === game)!;
const p = g.configs.find((c) => c.key === config)!.p;
const s = new FairStream(new Hmac(seed), 'simuliacija', 0);
let sum = 0, sq = 0, wins = 0, max = 0;
for (let n = 0; n < rounds; n++) {
  s.reset('simuliacija', n);
  const m = g.mult(p, g.play(s, p));
  sum += m; sq += m * m;
  if (m > 0) wins++;
  if (m > max) max = m;
}
parentPort!.postMessage({ sum, sq, wins, max });
