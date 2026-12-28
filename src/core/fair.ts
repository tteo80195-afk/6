import { Hmac, sha256Hex } from './sha256';

/** Atsitiktinių skaičių šaltinis, kurį gauna kiekvienas žaidimas. */
export interface Rng {
  /** Tolygus skaičius [0, 1) 52 bitų tikslumu. */
  next(): number;
}

/**
 * Patikrinamas srautas: HMAC-SHA256(serverio sėkla, "kliento sėkla:numeris:blokas").
 * Kiekvienas 32 baitų blokas duoda 4 skaičius: 32 aukštesni + 20 žemesnių bitų.
 */
export class FairStream implements Rng {
  private hmac: Hmac;
  private buf = new Float64Array(4);
  private i = 4;
  private block = 0;
  private prefix = '';

  constructor(server: string | Hmac, client: string, nonce: number) {
    this.hmac = typeof server === 'string' ? new Hmac(server) : server;
    this.reset(client, nonce);
  }

  reset(client: string, nonce: number) {
    this.prefix = client + ':' + nonce + ':';
    this.block = 0;
    this.i = 4;
  }

  next(): number {
    if (this.i === 4) {
      const w = this.hmac.words(this.prefix + this.block++);
      for (let k = 0; k < 4; k++)
        this.buf[k] = ((w[k * 2] >>> 0) * 1048576 + (w[k * 2 + 1] >>> 12)) / 4503599627370496;
      this.i = 0;
    }
    return this.buf[this.i++];
  }
}

export const randInt = (r: Rng, n: number) => Math.floor(r.next() * n);

/** Iš n elementų traukia k skirtingų indeksų (dalinis Fisher–Yates). */
export function draw(r: Rng, n: number, k: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = 0; i < k; i++) {
    const j = i + Math.floor(r.next() * (n - i));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  a.length = k;
  return a;
}

/** Indeksas pagal svorius. */
export function pick(r: Rng, weights: readonly number[], total?: number): number {
  let sum = total ?? 0;
  if (total === undefined) for (const w of weights) sum += w;
  let x = r.next() * sum;
  for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x < 0) return i; }
  return weights.length - 1;
}

export function randomHex(bytes: number): string {
  const b = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

export const commit = (serverSeed: string) => sha256Hex(serverSeed);
