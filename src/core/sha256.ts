/** Sinchroninis SHA-256 ir HMAC-SHA256. Sutikrinta su node:crypto testuose. */
const K = new Int32Array(64);
const H0 = new Int32Array(8);
(() => {
  // Konstantos skaičiuojamos iš pirminių skaičių šaknų trupmenų, ne perrašomos ranka.
  let n = 2, i = 0;
  const frac = (x: number) => ((x - Math.floor(x)) * 0x100000000) | 0;
  while (i < 64) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
    if (prime) {
      if (i < 8) H0[i] = frac(Math.sqrt(n));
      K[i++] = frac(Math.cbrt(n));
    }
    n++;
  }
})();

const W = new Int32Array(64);

function compress(state: Int32Array, m: Uint8Array, off: number) {
  for (let i = 0; i < 16; i++, off += 4)
    W[i] = (m[off] << 24) | (m[off + 1] << 16) | (m[off + 2] << 8) | m[off + 3];
  for (let i = 16; i < 64; i++) {
    const x = W[i - 15], y = W[i - 2];
    const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
    const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
    W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
  }
  let a = state[0], b = state[1], c = state[2], d = state[3], e = state[4], f = state[5], g = state[6], h = state[7];
  for (let i = 0; i < 64; i++) {
    const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
    const t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
    const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
    const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
  }
  state[0] += a; state[1] += b; state[2] += c; state[3] += d; state[4] += e; state[5] += f; state[6] += g; state[7] += h;
}

const enc = new TextEncoder();
const tail = new Uint8Array(128);

/** Užbaigia maišą: būsena po `prior` baitų (64 kartotinis), likęs pranešimas `m`. */
function finish(state: Int32Array, m: Uint8Array, len: number, prior: number) {
  let off = 0;
  while (len - off >= 64) { compress(state, m, off); off += 64; }
  const rem = len - off;
  tail.fill(0);
  for (let i = 0; i < rem; i++) tail[i] = m[off + i];
  tail[rem] = 0x80;
  const size = rem < 56 ? 64 : 128;
  const bits = (prior + len) * 8;
  const hi = Math.floor(bits / 0x100000000), lo = bits >>> 0;
  tail[size - 8] = hi >>> 24; tail[size - 7] = hi >>> 16; tail[size - 6] = hi >>> 8; tail[size - 5] = hi;
  tail[size - 4] = lo >>> 24; tail[size - 3] = lo >>> 16; tail[size - 2] = lo >>> 8; tail[size - 1] = lo;
  compress(state, tail, 0);
  if (size === 128) compress(state, tail, 64);
}

export function toHex(words: Int32Array): string {
  let s = '';
  for (const w of words) s += (w >>> 0).toString(16).padStart(8, '0');
  return s;
}

function digestWords(m: Uint8Array): Int32Array {
  const st = H0.slice();
  finish(st, m, m.length, 0);
  return st;
}

export const sha256Hex = (text: string) => toHex(digestWords(enc.encode(text)));

function wordsToBytes(w: Int32Array, out: Uint8Array) {
  for (let i = 0, j = 0; i < 8; i++) {
    const v = w[i];
    out[j++] = v >>> 24; out[j++] = v >>> 16; out[j++] = v >>> 8; out[j++] = v;
  }
}

/** HMAC su iš anksto paruoštu raktu: vienam blokui tereikia dviejų suspaudimų. */
export class Hmac {
  private inner = H0.slice();
  private outer = H0.slice();
  private msg = new Uint8Array(256);
  private digest = new Uint8Array(32);
  private st = new Int32Array(8);

  constructor(key: string) {
    let k = enc.encode(key);
    if (k.length > 64) { const d = new Uint8Array(32); wordsToBytes(digestWords(k), d); k = d; }
    const pad = new Uint8Array(64);
    for (let i = 0; i < 64; i++) pad[i] = (k[i] ?? 0) ^ 0x36;
    compress(this.inner, pad, 0);
    for (let i = 0; i < 64; i++) pad[i] = (k[i] ?? 0) ^ 0x5c;
    compress(this.outer, pad, 0);
  }

  /** Grąžina 8 žodžius; masyvas perrašomas kito kvietimo metu. */
  words(message: string): Int32Array {
    let m = this.msg, n = message.length, ascii = n <= 256;
    if (ascii) for (let i = 0; i < n; i++) {
      const c = message.charCodeAt(i);
      if (c > 127) { ascii = false; break; }
      m[i] = c;
    }
    if (!ascii) { m = enc.encode(message); n = m.length; }
    const st = this.st;
    st.set(this.inner);
    finish(st, m, n, 64);
    wordsToBytes(st, this.digest);
    st.set(this.outer);
    finish(st, this.digest, 32, 64);
    return st;
  }

  hex(message: string) { return toHex(this.words(message)); }
}
