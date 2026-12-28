import { ONE, LINES, type Slot, type Step } from '../core/games/slots';
import { clamp, easeOut, lerp, rr, type Frame } from '../ui/canvas';
import { ART } from './art';
import { NIGHT, SKINS, bonus } from './scenes';

interface Reel { reel: number[]; a: number; d: number; t0: number; ms: number; hit?: boolean }
interface Bit { x: number; y: number; vx: number; vy: number; c: string; t0: number; r: number }
const evenodd = (id: string, s: number) => id === 'gintaras' && s === 3;

/** Automato vaizdas: rodo iš anksto žinomus žingsnius ir pats jokių sprendimų nepriima. */
export class Machine {
  grid: number[]; values: number[] = []; fast = 1; skip = false; sound: { stop(): void; pop(): void; grow(): void; comb(): void } | null = null;
  private spins: (Reel | null)[]; private fall = new Map<number, { from: number; t0: number; ms: number }>(); private pop = new Map<number, number>(); private grown = new Map<number, { sym: number; t0: number }>(); private fresh = new Map<number, number>();
  private cells: number[] | null = null; private line = -1; private winT = 0; private bits: Bit[] = []; private holdOn = false;
  private sprites = new Map<string, CanvasImageSource>(); private key = '';
  wake: { current: (() => void) | null } = { current: null }; wakeBack: { current: (() => void) | null } = { current: null };
  /** Premijos scena, 0…1. Fonas perpiešiamas tik jai pasikeitus. */
  private lv = 0; mood(v: number) { if (v === this.lv) return; this.lv = v; this.wakeBack.current?.(); }
  constructor(readonly slot: Slot) { this.spins = Array(slot.cols).fill(null); this.grid = this.rest(); }
  /** Pradinis vaizdas be laimėjimo. */
  private rest() { const s = this.slot, g: number[] = []; for (let c = 0; c < s.cols; c++) for (let k = 0; k < s.rows; k++) { const r = s.reels[s.reels.length > 1 ? c : 0]; g.push(s.reels.length > 1 ? r[(c * 7 + 3 + k) % r.length] : r[(c * 5 + k * 3 + ((c * k) % 4)) % r.length]); } return g; }
  /** Vėl pradinis vaizdas: po pavyzdžio ekrane nelieka baigties, kurios žaidėjas nesukė. */
  reset() { this.clear(); this.mood(0); this.grid = this.rest(); this.values = []; this.holdOn = false; this.gone = null; this.spins.fill(null); this.fall.clear(); this.fresh.clear(); this.grown.clear(); this.bits = []; this.skip = false; this.wake.current?.(); }
  private now = () => performance.now();
  wait(ms: number) { this.wake.current?.(); return new Promise<void>((ok) => { const end = this.now() + ms * this.fast, f = () => (this.skip || this.now() >= end ? ok() : void setTimeout(f, Math.min(40, Math.max(4, end - this.now())))); f(); }); }

  clear() { this.cells = null; this.line = -1; this.tags = []; this.wake.current?.(); }
  showWin(cells: number[] | null, line = -1, sums: { cells: number[]; text: string }[] = []) {
    this.veil = this.cells ? 0 : this.now(); this.cells = cells; this.line = line; this.winT = this.now(); this.tags = [];
    // Suma rašoma prie pačių laimėjusių simbolių: grupei – arčiausiai jos vidurio, eilei – ant paskutinio
    const R = this.slot.rows, far = (i: number, l: number[]) => l.reduce((a, j) => a + Math.abs(Math.floor(i / R) - Math.floor(j / R)) + Math.abs((i % R) - (j % R)), 0);
    if (sums.length < 4) for (const { cells: l, text } of sums) { if (this.holdOn) continue; const order = this.slot.reels.length > 1 ? [...l].reverse() : [...l].sort((a, b) => far(a, l) - far(b, l)), i = order.find((x) => !this.tags.some((q) => q.i === x)); if (i !== undefined) this.tags.push({ i, text }); }
    this.wake.current?.();
  }
  get combs() { return this.values.filter(Boolean).length; }
  private tags: { i: number; text: string }[] = []; private veil = 0;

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
      for (const [i, c] of cols.entries()) { await this.wait(stops[i] - at); at = stops[i]; void c; }
      this.grid = target; if (st.values) this.values = st.values; await this.wait(230); this.spins.fill(null);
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

  /** Paruošti vaizdai (ImageBitmap) piešiami greičiau nei drobės: naršyklei nereikia kas kadrą jų kopijuoti. */
  private sprite(sym: number, px: number, kind: 'n' | 'b'): CanvasImageSource {
    const key = sym + kind + px, old = this.sprites.get(key); if (old) return old; const W = px, H = kind === 'b' ? Math.round(px * 1.7) : px, off = typeof OffscreenCanvas === 'function', el = off ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
    const c = el.getContext('2d') as CanvasRenderingContext2D, q = this.relief(sym, px);
    if (kind === 'b') { c.globalAlpha = 0.115; for (let i = 0; i < 18; i++) c.drawImage(q, 0, Math.round((i / 17) * px * 0.7)); }
    else { // Ypatingi simboliai turi švytintį pagrindą, visi – šešėlį. Tai kepama vieną kartą, ne kas kadrą
      const e = this.slot.extra; if ([e.laukinis, e.laukinisIrSkliaida, e.skliaida, e.korys].includes(sym)) { const g = c.createRadialGradient(px / 2, px / 2, px * 0.2, px / 2, px / 2, px / 2); g.addColorStop(0, SKINS[this.slot.id].glow); g.addColorStop(1, SKINS[this.slot.id].glow + '00'); c.fillStyle = g; c.globalAlpha = 0.75; c.fillRect(0, 0, px, px); c.globalAlpha = 1; }
      c.shadowColor = 'rgb(20 8 30 / 0.5)'; c.shadowBlur = px * 0.05; c.shadowOffsetY = px * 0.035; c.drawImage(q, 0, 0);
    }
    const out = off ? (el as OffscreenCanvas).transferToImageBitmap() : (el as HTMLCanvasElement); this.sprites.set(key, out); return out;
  }
  /** Plokščia iliustracija paverčiama iškilia: šviesi briauna viršuje kairėje, tamsi apačioje dešinėje. Brangesnis simbolis didesnis. */
  private relief(sym: number, px: number): HTMLCanvasElement {
    if (this.made?.key === sym + ':' + px) return this.made.el; // aštrus ir sulietas vaizdas gaminami vienas po kito iš to paties
    const mk = (f: (c: CanvasRenderingContext2D) => void) => { const el = Object.assign(document.createElement('canvas'), { width: px, height: px }); f(el.getContext('2d')!); return el; }, id = this.slot.id, n = this.slot.syms.length - 1;
    const k = (px / 48) * (0.84 + (0.1 * sym) / n), o = (px - 48 * k) / 2, art = mk((c) => { c.setTransform(k, 0, 0, k, o, o); for (const [d, f] of ART[id][sym]) { c.fillStyle = f; c.fill(new Path2D(d), evenodd(id, sym) ? 'evenodd' : 'nonzero'); } });
    const rim = (color: string, d: number) => mk((c) => { c.drawImage(art, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = color; c.fillRect(0, 0, px, px); c.globalCompositeOperation = 'destination-out'; c.drawImage(art, d, d * 1.3); });
    const el = mk((c) => { c.drawImage(art, 0, 0); c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, px * 0.1, 0, px * 0.92); g.addColorStop(0, 'rgb(255 255 255 / 0.26)'); g.addColorStop(0.45, 'rgb(255 255 255 / 0)'); g.addColorStop(1, 'rgb(30 5 50 / 0.3)'); c.fillStyle = g; c.fillRect(0, 0, px, px); c.drawImage(rim('rgb(255 255 255 / 0.62)', px * 0.016), 0, 0); c.drawImage(rim('rgb(30 5 50 / 0.42)', -px * 0.018), 0, 0); }); this.made = { key: sym + ':' + px, el }; return el;
  }
  private made: { key: string; el: HTMLCanvasElement } | null = null;
  /** Simbolių paveikslėliai (aštrūs ir sulieti) paruošiami iš anksto, po vieną laisvu metu, kad pirmas sukimas nestrigtų. */
  private warm(P: number) {
    const key = this.key, blur = this.slot.reels.length > 1, jobs = ART[this.slot.id].flatMap((_, i) => (blur ? [[i, P, 'n'], [i, P, 'b']] : [[i, P, 'n']]) as [number, number, 'n' | 'b'][]);
    const idle = (window as { requestIdleCallback?: (f: () => void, o: { timeout: number }) => void }).requestIdleCallback, next = () => { const j = jobs.shift(); if (!j || key !== this.key) return; const q = this.sprite(...j); this.touch(q); later(); }, later = () => void (idle ? idle(next, { timeout: 60 }) : setTimeout(next, 8)); later();
  }
  /** Nupiešus vieną kartą į mažą drobę, vaizdas atsiduria vaizdo plokštės atmintyje dar prieš animaciją. */
  private probe = document.createElement('canvas').getContext('2d')!;
  private touch(q: CanvasImageSource) { this.probe.drawImage(q, 0, 0, 1, 1); }
  geom = { x: 0, y: 0, s: 0 };
  /** Būgnų lango vieta visame automate; `place` ją perduoda drobei, kad judant būtų perpiešiamas tik langas, o ne visas fonas. */
  private lay: { S: number; W: number; H: number; x0: number; y0: number; dpr: number } | null = null; place: ((b: { x: number; y: number; w: number; h: number }) => void) | null = null; private box = { x: 0, y: 0, w: 0, h: 0 };
  /** Nejudanti dalis: fonas, rėmas, langelių pagrindai. Piešiama tik pasikeitus dydžiui. */
  back = ({ c, w, h }: Frame) => {
    const s = this.slot, sk = SKINS[s.id], small = w < 600, big = s.rows > 5, lv = this.lv, night = lv ? NIGHT[s.id] : undefined; sk.paint(c, w, h);
    const low = small && h < 352, top = low ? 40 : (small ? 46 : 58) + (s.id === 'turgus' ? (small ? 20 : 32) : 0), bot = low ? 44 : small ? 56 : 76, pad = small ? 13 : 24, S = Math.max(16, Math.floor(Math.min((w - pad * 2) / s.cols, (h - top - bot - pad) / s.rows))), W = S * s.cols, H = S * s.rows, x0 = Math.round((w - W) / 2), y0 = Math.round(top + (h - top - bot - H) / 2); this.geom = { x: x0, y: y0, s: S };
    if (lv) bonus(c, w, h, s.id, lv, w / 2, y0 + H / 2);
    const f = small ? 8 : 15; c.fillStyle = 'rgb(0 0 0 / 0.28)'; rr(c, x0 - f, y0 - f + 8, W + f * 2, H + f * 2, f * 1.3); c.fill(); c.fillStyle = sk.frame; rr(c, x0 - f, y0 - f, W + f * 2, H + f * 2, f * 1.3); c.fill(); c.fillStyle = lv ? sk.glow : sk.frame2; rr(c, x0 - f * 0.35, y0 - f * 0.35, W + f * 0.7, H + f * 0.7, f * 0.5); c.fill();
    if (lv) { const n = Math.round(W / 26), m = Math.round(H / 26), e = f * 0.68, q = small ? 2.4 : 4; for (let i = 0; i < (n + m) * 2; i++) { const a = i < n * 2 ? (i % n) / n : 0, b = i < n * 2 ? 0 : ((i - n * 2) % m) / m, far = i < n * 2 ? i >= n : i >= n * 2 + m; c.fillStyle = i % 2 ? sk.glow : '#fffbe2'; c.beginPath(); c.arc(i < n * 2 ? lerp(x0 - e, x0 + W + e, far ? 1 - a : a) : far ? x0 - e : x0 + W + e, i < n * 2 ? (far ? y0 + H + e : y0 - e) : lerp(y0 - e, y0 + H + e, far ? 1 - b : b), q, 0, 7); c.fill(); } }
    else if (!small) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { c.fillStyle = sk.frame2; c.beginPath(); c.arc(lerp(x0 - f * 0.45, x0 + W + f * 0.45, dx), lerp(y0 - f * 0.45, y0 + H + f * 0.45, dy), 4, 0, 7); c.fill(); }
    for (let k = 0; k < s.cols; k++) for (let r = 0; r < s.rows; r++) { const alt = (big || s.reels.length < 2 ? (k + r) % 2 : k % 2) ? 1 : 0; c.fillStyle = night ? night[alt] : alt ? sk.reel2 : sk.reel; c.fillRect(x0 + k * S, y0 + r * S, S, S); }
    if (lv && !night) { c.globalAlpha = 0.3 * lv; c.fillStyle = sk.glow; c.fillRect(x0, y0, W, H); c.globalAlpha = 1; }
    const mg = Math.round(S * 0.9), bx = Math.max(0, x0 - mg), by = Math.max(0, y0 - mg); this.box = { x: bx, y: by, w: Math.min(w, x0 + W + mg) - bx, h: Math.min(h, y0 + H + mg) - by };
    const dpr = c.getTransform().a, key = S + 'x' + dpr; this.lay = { S, W, H, x0, y0, dpr }; if (key !== this.key) { this.key = key; this.sprites.clear(); this.warm(Math.round(S * 0.94 * dpr)); }
    this.place?.(this.box); this.wake.current?.();
  };
  draw = ({ c }: Frame): boolean => {
    if (!this.lay) return false; const { S, W, H, x0, y0, dpr } = this.lay, s = this.slot, sk = SKINS[s.id], t = this.now();
    c.translate(-this.box.x, -this.box.y); c.save(); c.beginPath(); c.rect(x0, y0, W, H); c.clip();
    let busy = false; const P = Math.round(S * 0.94 * dpr), z = S * 0.94, lit = this.cells ? new Set(this.cells) : null, pulse = lit ? 1 + 0.05 * Math.sin((t - this.winT) / 130) : 1;
    // Sukantis paveikslėliai dedami tiksliai ant ekrano taškų ir nekeičiant dydžio
    const px = (v: number) => Math.round(v * dpr) / dpr, zz = P / dpr, zb = Math.round(P * 1.7) / dpr, put = (sym: number, x: number, y: number, k = 1, blur = false) => { if (blur) c.drawImage(this.sprite(sym, P, 'b'), px(x - zz / 2), px(y - zb / 2), zz, zb); else if (k === 1) c.drawImage(this.sprite(sym, P, 'n'), px(x - zz / 2), px(y - zz / 2), zz, zz); else c.drawImage(this.sprite(sym, P, 'n'), x - (z * k) / 2, y - (z * k) / 2, z * k, z * k); };
    for (let k = 0; k < s.cols; k++) {
      const cx = x0 + (k + 0.5) * S, sp = this.spins[k];
      if (sp) {
        busy = true; const p = clamp((t - sp.t0) / sp.ms), w = (p - 0.12) / 0.88, e = p < 0.12 ? (p * p) / 0.0144 * 0.06 : 0.06 + 0.94 * (0.6 * w + 0.4 * (1 - (1 - w) ** 2)), v = p < 0.12 ? p * 8.3 : 1.068 * (0.6 + 0.8 * (1 - w));
        // Būgnas atvažiuoja greitai ir atsitrenkia į fiksatorių: garsas paleidžiamas tame pačiame kadre
        if (p >= 1 && !sp.hit) { sp.hit = true; if (!this.skip) this.sound?.stop(); }
        const speed = (v * sp.d) / (sp.ms / 1000), q = (t - sp.t0 - sp.ms) / 1000, over = p >= 1 && q < 0.4 ? 0.2 * Math.exp(-q * 13) * Math.sin(q * 30) : 0, pos = sp.a + sp.d * (1 - e) - over, i0 = Math.floor(pos), L = sp.reel.length;
        for (let r = -1; r <= s.rows; r++) put(sp.reel[(((i0 + r) % L) + L) % L], cx, y0 + (r - (pos - i0) + 0.5) * S, 1, p < 1 && speed > 20); continue;
      }
      const g = this.grown.get(k); const gp = g ? clamp((t - g.t0) / (380 * this.fast)) : 0;
      for (let r = 0; r < s.rows; r++) {
        const i = k * s.rows + r, sym = this.grid[i]; let y = y0 + (r + 0.5) * S, m = 1; if (this.hide?.has(i)) continue;
        const fl = this.fall.get(i); if (fl) { busy = true; const p = clamp((t - fl.t0) / fl.ms), q = p < 0.82 ? (p / 0.82) ** 2 : 1 - 0.05 * Math.sin(((p - 0.82) / 0.18) * Math.PI); y = y0 + (lerp(fl.from, r, q) + 0.5) * S; }
        const po = this.pop.get(i); if (po !== undefined) { busy = true; const p = clamp((t - po) / 220); m = p < 0.35 ? 1 + p * 0.5 : Math.max(0, 1.17 * (1 - (p - 0.35) / 0.65)); }
        const fr = this.fresh.get(i); if (fr !== undefined) { const p = clamp((t - fr) / 380); busy ||= p < 1; m = 1 + 0.55 * (1 - easeOut(p)); if (p >= 1) this.fresh.delete(i); }
        const comb = s.id === 'koriai' && sym === 7; let a = 1; if (this.holdOn && !comb) a = 0.16; else if (g && gp < 1) a = 1 - gp;
        if (lit?.has(i)) { m *= pulse; if (!g) { c.fillStyle = 'rgb(255 255 255 / 0.5)'; rr(c, x0 + k * S + 2, y0 + r * S + 2, S - 4, S - 4, S * 0.1); c.globalAlpha = s.id === 'observatorija' || (this.lv && s.id !== 'gintaras') ? 0.45 : 1; c.fill(); } } if (this.holdOn && !comb && this.shake) { busy = true; const q = (t - this.shake) / 90 + i * 0.7; c.globalAlpha = 0.3 + 0.2 * Math.sin(q); c.drawImage(this.sprite(7, P, 'n'), cx - z * 0.35, y - z * 0.35, z * 0.7, z * 0.7); c.globalAlpha = 1; continue; }
        if (g && gp >= 1) continue; c.globalAlpha = a; put(sym, cx, y, m); c.globalAlpha = 1;
        if (comb && this.values[i]) { c.fillStyle = '#4a2500'; c.font = `800 ${Math.round(S * 0.31)}px "Big Shoulders Variable", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('×' + this.values[i] / ONE, cx, y + S * 0.02); c.globalAlpha = 1; }
      }
      if (g && gp > 0) {
        busy ||= gp < 1; const hh = H * easeOut(gp), top0 = y0 + (H - hh) / 2, col = s.id === 'gintaras' ? ['#ffc14a', '#e58a12'] : ['#4b53b8', '#8d95ff']; const gr = c.createLinearGradient(0, top0, 0, top0 + hh); gr.addColorStop(0, col[1]); gr.addColorStop(0.5, col[0]); gr.addColorStop(1, col[1]);
        c.fillStyle = gr; rr(c, x0 + k * S + 3, top0 + 3, S - 6, Math.max(0, hh - 6), S * 0.12); c.fill(); for (let r = 0; r < 3; r++) { c.save(); c.beginPath(); c.rect(x0, top0, W, hh); c.clip(); put(g.sym, cx, y0 + (r + 0.5) * S, 1); c.restore(); }
      }
      // Nelaimėję langeliai pritemdomi: laimėjimas atrodo apšviestas, o kiti simboliai lieka įskaitomi
      if (lit) { c.fillStyle = `rgb(24 12 36 / ${0.58 * clamp((t - this.veil) / 160)})`; for (let r = 0; r < s.rows; r++) if (!lit.has(k * s.rows + r)) c.fillRect(x0 + k * S, y0 + r * S, S, S); }
    }
    if (s.reels.length > 1) { c.fillStyle = sk.frame; for (let k = 1; k < s.cols; k++) c.fillRect(x0 + k * S - 1.5, y0, 3, H); const sh = c.createLinearGradient(0, y0, 0, y0 + H); sh.addColorStop(0, 'rgb(0 0 0 / 0.42)'); sh.addColorStop(0.13, 'rgb(0 0 0 / 0)'); sh.addColorStop(0.87, 'rgb(0 0 0 / 0)'); sh.addColorStop(1, 'rgb(0 0 0 / 0.42)'); c.fillStyle = sh; c.fillRect(x0, y0, W, H); }
    if (lit && s.id === 'turgus') { c.strokeStyle = sk.line; c.lineWidth = Math.max(2.5, S * 0.055); c.lineCap = 'round'; c.beginPath(); for (const i of lit) { const k = Math.floor(i / 7), r = i % 7, same = (kk: number, rr2: number) => kk >= 0 && kk < 7 && rr2 >= 0 && rr2 < 7 && lit.has(kk * 7 + rr2) && this.grid[kk * 7 + rr2] === this.grid[i], x = x0 + k * S, y = y0 + r * S; if (!same(k - 1, r)) { c.moveTo(x, y); c.lineTo(x, y + S); } if (!same(k + 1, r)) { c.moveTo(x + S, y); c.lineTo(x + S, y + S); } if (!same(k, r - 1)) { c.moveTo(x, y); c.lineTo(x + S, y); } if (!same(k, r + 1)) { c.moveTo(x, y + S); c.lineTo(x + S, y + S); } } c.stroke(); }
    if (lit && this.line >= 0) { const p = clamp((t - this.winT) / 260); c.lineJoin = 'round'; c.lineCap = 'round'; for (const [col, lw] of [['rgb(255 255 255 / 0.9)', S * 0.1], [sk.line, S * 0.055]] as const) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); const e = 4 * p, on = (k: number) => lit.has(k * 3 + LINES[this.line][k]), px = (k: number) => x0 + (k + 0.5) * S, py = (k: number) => y0 + (LINES[this.line][k] + 0.5) * S;
      // Linija jungia tik gretimus laimėjusius langelius; pavienis laimėjęs langelis pažymimas trumpu brūkšniu
      for (let k = 0; k <= Math.floor(e); k++) if (on(k)) { if (k < 4 && on(k + 1)) { const q = Math.min(1, e - k); c.moveTo(px(k), py(k)); c.lineTo(lerp(px(k), px(k + 1), q), lerp(py(k), py(k + 1), q)); } else if (!k || !on(k - 1)) { c.moveTo(px(k) - S * 0.3, py(k)); c.lineTo(px(k) + S * 0.3, py(k)); } } c.stroke(); } for (const i of lit) put(this.grown.get(Math.floor(i / 3))?.sym ?? this.grid[i], x0 + (Math.floor(i / 3) + 0.5) * S, y0 + ((i % 3) + 0.5) * S, pulse); }
    if (lit && this.tags.length) { const fs = Math.max(14, S * 0.27); c.font = `800 ${fs}px "Big Shoulders Variable", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const { i, text } of this.tags) { const tw = c.measureText(text).width + fs * 0.9, th = fs * 1.35, x = clamp(x0 + (Math.floor(i / s.rows) + 0.5) * S, x0 + tw / 2 + 2, x0 + W - tw / 2 - 2), y = y0 + ((i % s.rows) + 1) * S - th / 2 - 2; c.fillStyle = '#1c1026'; rr(c, x - tw / 2, y - th / 2, tw, th, th / 2); c.fill(); c.fillStyle = '#fff'; c.fillText(text, x, y + fs * 0.05); } }
    c.restore();
    this.bits = this.bits.filter((b) => t - b.t0 < 560); for (const b of this.bits) { busy = true; const u = (t - b.t0) / 1000; c.globalAlpha = 1 - u / 0.56; c.fillStyle = b.c; c.beginPath(); c.arc(x0 + (b.x + b.vx * u) * S, y0 + (b.y + b.vy * u + 6 * u * u) * S, b.r * S, 0, 7); c.fill(); } c.globalAlpha = 1;
    return busy || !!lit;
  };
}
