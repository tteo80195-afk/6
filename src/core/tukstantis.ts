import type { GameDef } from './game';
import { FairStream } from './sg1';

/**
 * „1000 tokių žaidėjų“: pirma sužaidžiama imtis tikrų raundų tuo pačiu žaidimo kodu, tada kiekvieno žaidėjo raundai traukiami iš jos.
 * Imties vidurkis pakoreguojamas iki tikslaus teorinio RTP, kad atsitiktinė imties paklaida neatrodytų kaip žaidimo savybė.
 */
export const PEOPLE = 1000;
export class Crowd {
  day = 0; readonly days: Float32Array[] = [new Float32Array(PEOPLE)]; private pool: Float32Array; private x = 0x2545f491;
  constructor(def: GameDef, p: unknown, readonly perDay: number, seed = 'minia', size = 60000) {
    const s = new FairStream('minia', seed, 0), a = new Float32Array(size); let sum = 0, n = 0; const t0 = Date.now();
    for (; n < size && (n < 2000 || Date.now() - t0 < 500); n++) { s.reset(seed, n + 1); sum += a[n] = def.mult(p, def.play(s, p)); }
    const fix = def.rtp(p) - sum / n - 1; this.pool = a.subarray(0, n).map((m) => m + fix); for (const c of seed) this.x = Math.imul(this.x ^ c.charCodeAt(0), 16777619) | 1;
  }
  /** Viena diena visiems; rezultatas statymo vienetais. */
  next() {
    const prev = this.days[this.day], out = new Float32Array(PEOPLE), { pool, perDay } = this, n = pool.length; let x = this.x;
    for (let i = 0; i < PEOPLE; i++) { let v = 0; for (let k = 0; k < perDay; k++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; v += pool[(x >>> 0) % n]; } out[i] = prev[i] + v; }
    this.x = x; this.days.push(out); return ++this.day;
  }
}
