import { Hmac, sha256Hex } from './sha256';

/** Atsitiktinių skaičių šaltinis, kurį gauna kiekvienas žaidimas. */
export interface Rng {
  /** Tolygus skaičius [0, 1) 53 bitų tikslumu. */
  next(): number;
}

/**
 * SG1: HMAC-SHA256(serverSeed, "clientSeed:nonce:blokas").
 * 32 baitų blokas → 4 skaičiai po 8 baitus: ((hi >>> 5) · 2^26 + (lo >>> 6)) / 2^53.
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
        this.buf[k] = ((w[k * 2] >>> 5) * 67108864 + (w[k * 2 + 1] >>> 6)) / 9007199254740992;
      this.i = 0;
    }
    return this.buf[this.i++];
  }
}

/** SG1 „pick(n, m)“: m skirtingų iš n (dalinis Fisher–Yates). */
export function pick(r: Rng, n: number, m: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = 0; i < m; i++) {
    const j = i + Math.floor(r.next() * (n - i));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  a.length = m;
  return a;
}

/** Indeksas pagal svorius. */
export function weighted(r: Rng, weights: readonly number[], total?: number): number {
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
/** Kliento sėkla: 1–64 simboliai, be dvitaškio (jis skiria laukus). */
export const cleanClient = (s: string) => [...s.replace(/:/g, '').trim()].slice(0, 64).join('');
