import { ONE, LINES, type Slot, type Step } from '../core/games/slots';
import { clamp, easeOut, lerp, rr, type Frame } from '../ui/canvas';
import { ART } from './art';
import { SKINS } from './scenes';

interface Reel { reel: number[]; a: number; d: number; t0: number; ms: number }
interface Bit { x: number; y: number; vx: number; vy: number; c: string; t0: number; r: number }
const evenodd = (id: string, s: number) => id === 'gintaras' && s === 3;

/** Automato vaizdas: rodo iš anksto žinomus žingsnius ir pats jokių sprendimų nepriima. */
export class Machine {
  grid: number[]; values: number[] = []; fast = 1; skip = false; sound: { stop(): void; pop(): void; grow(): void; comb(): void } | null = null;
  private spins: (Reel | null)[]; private fall = new Map<number, { from: number; t0: number; ms: number }>(); private pop = new Map<number, number>(); private grown = new Map<number, { sym: number; t0: number }>(); private fresh = new Map<number, number>();
  private cells: number[] | null = null; private line = -1; private winT = 0; private bits: Bit[] = []; private holdOn = false;
  private sprites = new Map<string, HTMLCanvasElement>(); private bg: HTMLCanvasElement | null = null; private key = '';
  wake: { current: (() => void) | null } = { current: null };
  constructor(readonly slot: Slot) { this.spins = Array(slot.cols).fill(null); this.grid = this.rest(); }
  /** Pradinis vaizdas be laimėjimo. */
  private rest() { const s = this.slot, g: number[] = []; for (let c = 0; c < s.cols; c++) for (let k = 0; k < s.rows; k++) { const r = s.reels[s.reels.length > 1 ? c : 0]; g.push(s.reels.length > 1 ? r[(c * 7 + 3 + k) % r.length] : r[(c * 5 + k * 3 + ((c * k) % 4)) % r.length]); } return g; }
  private now = () => performance.now();
  wait(ms: number) { this.wake.current?.(); return new Promise<void>((ok) => { const end = this.now() + ms * this.fast, f = () => (this.skip || this.now() >= end ? ok() : void setTimeout(f, Math.min(40, Math.max(4, end - this.now())))); f(); }); }

  clear() { this.cells = null; this.line = -1; this.wake.current?.(); }
  showWin(cells: number[] | null, line = -1) { this.cells = cells; this.line = line; this.winT = this.now(); this.wake.current?.(); }

  async play(st: Step, first: boolean) {
    this.clear(); const s = this.slot, n = this.now();
    if (s.reels.length > 1 && st.kind !== 'hold') {
      const keep = st.kind === 'respin' ? st.held ?? [] : []; if (!keep.length) this.grown.clear(); this.holdOn = false; this.values = [];
      const cols: number[] = []; for (let c = 0; c < s.cols; c++) if (!keep.includes(c)) cols.push(c);
      const target = [...this.grid]; let end = 0;
      cols.forEach((c, i) => {
        const L = s.reels[c].length, a0 = this.find(c, this.grid), a1 = this.find(c, st.grid), least = 13 + i * 5; let d = (a0 - a1 + L) % L; while (d < least) d += L;
        const ms = (st.kind === 'free' ? 520 : 680) + i * (st.kind === 'free' ? 110 : 165); this.spins[c] = { reel: s.reels[c], a: a1, d, t0: n, ms: ms * this.fast }; end = Math.max(end, ms);
        for (let k = 0; k < s.rows; k++) target[c * s.rows + k] = st.grid[c * s.rows + k];
      });
      const stops = cols.map((_, i) => (st.kind === 'free' ? 520 : 680) + i * (st.kind === 'free' ? 110 : 165)); let at = 0;
      for (const [i, c] of cols.entries()) { await this.wait(stops[i] - at); at = stops[i]; if (!this.skip) this.sound?.stop(); void c; }
      this.grid = target; if (st.values) this.values = st.values; await this.wait(90); this.spins.fill(null);
      const grow = (st.grown ?? []).filter((c) => !keep.includes(c));
      if (grow.length && s.id === 'gintaras') { grow.forEach((c) => this.grown.set(c, { sym: 6, t0: this.now() })); if (!this.skip) this.sound?.grow(); await this.wait(430); }
    } else if (st.kind === 'hold') {
      this.holdOn = true; const old = this.grid; this.shake = this.now(); await this.wait(first ? 700 : 520); this.shake = 0; this.grid = st.grid; this.values = st.values ?? [];
      for (const i of st.grown ?? []) if (old[i] !== st.grid[i]) this.fresh.set(i, this.now()); if (st.grown?.length && !this.skip) this.sound?.comb(); await this.wait(st.grown?.length ? 420 : 160);
    } else {
      // Krentantys simboliai: laimėjusius jau pašalino burst(), belieka nukristi
      const rows = s.rows, gone = this.gone; this.gone = null; this.grid = st.grid; const t = this.now(); let end = 0;
      for (let c = 0; c < s.cols; c++) {
        let below = 0; const miss = gone ? gone.filter((x) => Math.floor(x / rows) === c).length : rows; let src = rows - 1;
        for (let k = rows - 1; k >= 0; k--) {
          let from: number; if (gone) { while (src >= 0 && gone.includes(c * rows + src)) src--; from = src >= 0 ? src-- : -1 - (miss - 1 - k) - 0 ; if (from < 0) from = k - miss; if (from === k) continue; } else from = k - rows - 0.6;
          const delay = (gone ? 0 : c * (s.cols > 5 ? 38 : 60)) + below++ * 22, ms = 210 + 70 * Math.sqrt(k - from); this.fall.set(c * rows + k, { from, t0: t + delay * this.fast, ms: ms * this.fast }); end = Math.max(end, delay + ms);
        }
      }
      await this.wait(end * 0.8); if (!this.skip) this.sound?.stop(); await this.wait(end * 0.2 + 40); this.fall.clear();
    }
    if (this.skip) { this.spins.fill(null); this.fall.clear(); this.fresh.clear(); }
  }
  /** Žvaigždės ženklas užpildo stulpelius (observatorija). */
  async expand(cols: number[], sym: number) { this.clear(); cols.forEach((c, i) => this.grown.set(c, { sym, t0: this.now() + i * 120 * this.fast })); if (!this.skip) this.sound?.grow(); await this.wait(380 + cols.length * 120); }
  private gone: number[] | null = null; private shake = 0;
  async burst(cells: number[]) {
    this.gone = [...new Set(cells)]; const t = this.now(), rows = this.slot.rows; this.clear();
    if (!this.skip) { this.sound?.pop(); for (const i of this.gone) { this.pop.set(i, t); const col = ART[this.slot.id][this.grid[i]][0][1]; for (let k = 0; k < 5; k++) { const a = Math.random() * 7, v = 1 + Math.random() * 2.6; this.bits.push({ x: Math.floor(i / rows) + 0.5, y: (i % rows) + 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.6, c: col, t0: t, r: 0.05 + Math.random() * 0.06 }); } } }
    await this.wait(230); this.gone.forEach((i) => (this.pop.set(i, -1))); this.pop.clear(); this.hide = new Set(this.gone); await this.wait(10); this.hide = null;
  }
  private hide: Set<number> | null = null;
  private find(c: number, g: number[]) { const r = this.slot.reels[c], n = this.slot.rows; for (let a = 0; a < r.length; a++) { let ok = true; for (let k = 0; k < n && ok; k++) ok = r[(a + k) % r.length] === g[c * n + k]; if (ok) return a; } return 0; }

  private sprite(sym: number, px: number, kind: 'n' | 'b' | 'tall', rows = 1) {
    const key = sym + kind + px; let el = this.sprites.get(key); if (el) return el; el = document.createElement('canvas'); el.width = px; el.height = kind === 'b' ? Math.round(px * 1.7) : px * rows; const c = el.getContext('2d')!, k = px / 48;
    const draw = (y: number) => { c.setTransform(k, 0, 0, k, 0, y); for (const [d, f] of ART[this.slot.id][sym]) { c.fillStyle = f; c.fill(new Path2D(d), evenodd(this.slot.id, sym) ? 'evenodd' : 'nonzero'); } };
    if (kind === 'b') { for (let i = 0; i < 18; i++) { c.globalAlpha = 0.115; draw((i / 17) * px * 0.7); } } else draw((el.height - px) / 2);
    this.sprites.set(key, el); return el;
  }
  geom = { x: 0, y: 0, s: 0 };
  draw = ({ c, w, h }: Frame): boolean => {
    const s = this.slot, sk = SKINS[s.id], t = this.now(), small = w < 600, dpr = c.getTransform().a, big = s.rows > 5;
    const key = w + 'x' + h + 'x' + dpr; if (key !== this.key) { this.key = key; this.sprites.clear(); this.bg = document.createElement('canvas'); this.bg.width = Math.round(w * dpr); this.bg.height = Math.round(h * dpr); const b = this.bg.getContext('2d')!; b.scale(dpr, dpr); sk.paint(b, w, h); }
    c.drawImage(this.bg!, 0, 0, w, h);
    const top = (small ? 46 : 58) + (s.id === 'turgus' ? 32 : 0), bot = small ? 56 : 76, pad = small ? 13 : 24, S = Math.floor(Math.min((w - pad * 2) / s.cols, (h - top - bot - pad) / s.rows)), W = S * s.cols, H = S * s.rows, x0 = Math.round((w - W) / 2), y0 = Math.round(top + (h - top - bot - H) / 2); this.geom = { x: x0, y: y0, s: S };
    const f = small ? 8 : 15; c.fillStyle = 'rgb(0 0 0 / 0.28)'; rr(c, x0 - f, y0 - f + 8, W + f * 2, H + f * 2, f * 1.3); c.fill(); c.fillStyle = sk.frame; rr(c, x0 - f, y0 - f, W + f * 2, H + f * 2, f * 1.3); c.fill(); c.fillStyle = sk.frame2; rr(c, x0 - f * 0.35, y0 - f * 0.35, W + f * 0.7, H + f * 0.7, f * 0.5); c.fill();
    if (!small) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { c.fillStyle = sk.frame2; c.beginPath(); c.arc(lerp(x0 - f * 0.45, x0 + W + f * 0.45, dx), lerp(y0 - f * 0.45, y0 + H + f * 0.45, dy), 4, 0, 7); c.fill(); }
    c.save(); c.beginPath(); c.rect(x0, y0, W, H); c.clip();
    for (let k = 0; k < s.cols; k++) for (let r = 0; r < s.rows; r++) { c.fillStyle = (big || s.reels.length < 2 ? (k + r) % 2 : k % 2) ? sk.reel2 : sk.reel; c.fillRect(x0 + k * S, y0 + r * S, S, S); }
    let busy = false; const P = Math.round(S * 0.84 * dpr), z = S * 0.84, lit = this.cells ? new Set(this.cells) : null, pulse = lit ? 1 + 0.05 * Math.sin((t - this.winT) / 130) : 1;
    const put = (sym: number, x: number, y: number, k = 1, blur = false) => { if (blur) { const q = this.sprite(sym, Math.round(P / 2), 'b'); c.drawImage(q, x - z / 2, y - z * 0.85, z, z * 1.7); } else c.drawImage(this.sprite(sym, P, 'n'), x - (z * k) / 2, y - (z * k) / 2, z * k, z * k); };
    for (let k = 0; k < s.cols; k++) {
      const cx = x0 + (k + 0.5) * S, sp = this.spins[k];
      if (sp) {
        busy = true; const p = clamp((t - sp.t0) / sp.ms), e = p < 0.12 ? (p * p) / 0.0144 * 0.06 : 0.06 + 0.94 * (1 - (1 - (p - 0.12) / 0.88) ** 2.1), v = p < 0.12 ? p * 8.3 : 2.24 * (1 - (p - 0.12) / 0.88) ** 1.1;
        const speed = (v * sp.d) / (sp.ms / 1000), over = p >= 1 ? 0.07 * Math.sin(clamp((t - sp.t0 - sp.ms) / 110) * Math.PI) : 0, pos = sp.a + sp.d * (1 - e) - over, i0 = Math.floor(pos), L = sp.reel.length;
        for (let r = -1; r <= s.rows; r++) put(sp.reel[(((i0 + r) % L) + L) % L], cx, y0 + (r - (pos - i0) + 0.5) * S, 1, speed > 17); continue;
      }
      const g = this.grown.get(k); const gp = g ? clamp((t - g.t0) / (380 * this.fast)) : 0;
      for (let r = 0; r < s.rows; r++) {
        const i = k * s.rows + r, sym = this.grid[i]; let y = y0 + (r + 0.5) * S, m = 1; if (this.hide?.has(i)) continue;
        const fl = this.fall.get(i); if (fl) { busy = true; const p = clamp((t - fl.t0) / fl.ms), q = p < 0.82 ? (p / 0.82) ** 2 : 1 - 0.05 * Math.sin(((p - 0.82) / 0.18) * Math.PI); y = y0 + (lerp(fl.from, r, q) + 0.5) * S; }
        const po = this.pop.get(i); if (po !== undefined) { busy = true; const p = clamp((t - po) / 220); m = p < 0.35 ? 1 + p * 0.5 : Math.max(0, 1.17 * (1 - (p - 0.35) / 0.65)); }
        const fr = this.fresh.get(i); if (fr !== undefined) { const p = clamp((t - fr) / 380); busy ||= p < 1; m = 1 + 0.55 * (1 - easeOut(p)); if (p >= 1) this.fresh.delete(i); }
        const comb = s.id === 'koriai' && sym === 7; let a = 1; if (lit && !lit.has(i)) a = 0.26; else if (this.holdOn && !comb) a = 0.16; else if (g && gp < 1) a = 1 - gp;
        if (lit?.has(i)) m *= pulse; if (this.holdOn && !comb && this.shake) { busy = true; const q = (t - this.shake) / 90 + i * 0.7; c.globalAlpha = 0.3 + 0.2 * Math.sin(q); c.drawImage(this.sprite(7, P, 'n'), cx - z * 0.35, y - z * 0.35, z * 0.7, z * 0.7); c.globalAlpha = 1; continue; }
        if (g && gp >= 1) continue; c.globalAlpha = a; put(sym, cx, y, m); c.globalAlpha = 1;
        if (comb && this.values[i]) { c.globalAlpha = lit && !lit.has(i) ? 0.35 : 1; c.fillStyle = '#4a2500'; c.font = `800 ${Math.round(S * 0.31)}px "Big Shoulders Variable", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('×' + this.values[i] / ONE, cx, y + S * 0.02); c.globalAlpha = 1; }
      }
      if (g && gp > 0) {
        busy ||= gp < 1; const hh = H * easeOut(gp), top0 = y0 + (H - hh) / 2, col = s.id === 'gintaras' ? ['#ffc14a', '#e58a12'] : ['#4b53b8', '#8d95ff']; const gr = c.createLinearGradient(0, top0, 0, top0 + hh); gr.addColorStop(0, col[1]); gr.addColorStop(0.5, col[0]); gr.addColorStop(1, col[1]);
        c.globalAlpha = lit && ![0, 1, 2].some((r) => lit.has(k * 3 + r)) ? 0.4 : 1; c.fillStyle = gr; rr(c, x0 + k * S + 3, top0 + 3, S - 6, Math.max(0, hh - 6), S * 0.12); c.fill(); for (let r = 0; r < 3; r++) { c.save(); c.beginPath(); c.rect(x0, top0, W, hh); c.clip(); put(g.sym, cx, y0 + (r + 0.5) * S, 0.94); c.restore(); } c.globalAlpha = 1;
      }
    }
    if (s.reels.length > 1) { c.fillStyle = sk.frame; for (let k = 1; k < s.cols; k++) c.fillRect(x0 + k * S - 1.5, y0, 3, H); const sh = c.createLinearGradient(0, y0, 0, y0 + H); sh.addColorStop(0, 'rgb(0 0 0 / 0.3)'); sh.addColorStop(0.1, 'rgb(0 0 0 / 0)'); sh.addColorStop(0.9, 'rgb(0 0 0 / 0)'); sh.addColorStop(1, 'rgb(0 0 0 / 0.3)'); c.fillStyle = sh; c.fillRect(x0, y0, W, H); }
    if (lit && s.id === 'turgus') { c.strokeStyle = sk.line; c.lineWidth = Math.max(2.5, S * 0.055); c.lineCap = 'round'; c.beginPath(); for (const i of lit) { const k = Math.floor(i / 7), r = i % 7, same = (kk: number, rr2: number) => kk >= 0 && kk < 7 && rr2 >= 0 && rr2 < 7 && lit.has(kk * 7 + rr2) && this.grid[kk * 7 + rr2] === this.grid[i], x = x0 + k * S, y = y0 + r * S; if (!same(k - 1, r)) { c.moveTo(x, y); c.lineTo(x, y + S); } if (!same(k + 1, r)) { c.moveTo(x + S, y); c.lineTo(x + S, y + S); } if (!same(k, r - 1)) { c.moveTo(x, y); c.lineTo(x + S, y); } if (!same(k, r + 1)) { c.moveTo(x, y + S); c.lineTo(x + S, y + S); } } c.stroke(); }
    if (lit && this.line >= 0) { const p = clamp((t - this.winT) / 260); c.lineJoin = 'round'; c.lineCap = 'round'; for (const [col, lw] of [['rgb(255 255 255 / 0.9)', S * 0.1], [sk.line, S * 0.055]] as const) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); const e = 4 * p; for (let k = 0; k <= Math.floor(e); k++) c.lineTo(x0 + (k + 0.5) * S, y0 + (LINES[this.line][k] + 0.5) * S); const k = Math.floor(e); if (k < 4) { const q = e - k; c.lineTo(x0 + (k + 0.5 + q) * S, y0 + (lerp(LINES[this.line][k], LINES[this.line][k + 1], q) + 0.5) * S); } c.stroke(); } for (const i of lit) put(this.grown.get(Math.floor(i / 3))?.sym ?? this.grid[i], x0 + (Math.floor(i / 3) + 0.5) * S, y0 + ((i % 3) + 0.5) * S, 0.8 * pulse); }
    c.restore();
    this.bits = this.bits.filter((b) => t - b.t0 < 560); for (const b of this.bits) { busy = true; const u = (t - b.t0) / 1000; c.globalAlpha = 1 - u / 0.56; c.fillStyle = b.c; c.beginPath(); c.arc(x0 + (b.x + b.vx * u) * S, y0 + (b.y + b.vy * u + 6 * u * u) * S, b.r * S, 0, 7); c.fill(); } c.globalAlpha = 1;
    return busy || !!lit;
  };
}
