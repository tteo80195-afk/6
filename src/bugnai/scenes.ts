import { rr } from '../ui/canvas';
type C = CanvasRenderingContext2D;
export interface Skin { sky: string; reel: string; reel2: string; frame: string; frame2: string; line: string; ink: string; glow: string; paint(c: C, w: number, h: number): void }
const poly = (c: C, f: string, p: number[]) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.fill(); };
const dot = (c: C, f: string, x: number, y: number, r: number) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const grad = (c: C, h: number, ...s: string[]) => { const g = c.createLinearGradient(0, 0, 0, h); s.forEach((x, i) => g.addColorStop(i / (s.length - 1), x)); return g; };
/** Pastovus „atsitiktinumas“ piešiniams. */
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
function pine(c: C, f: string, x: number, y: number, s: number) { poly(c, f, [x, y - s * 2.6, x + s * 0.62, y - s * 1.5, x + s * 0.34, y - s * 1.5, x + s * 0.86, y - s * 0.6, x + s * 0.44, y - s * 0.6, x + s, y, x - s, y, x - s * 0.44, y - s * 0.6, x - s * 0.86, y - s * 0.6, x - s * 0.34, y - s * 1.5, x - s * 0.62, y - s * 1.5]); }

export const SKINS: Record<string, Skin> = {
  gintaras: { sky: '#8fd0d3', reel: '#eef8f5', reel2: '#ddf0ec', frame: '#23607a', frame2: '#f4ead2', line: '#d8541f', ink: '#123a4c', glow: '#ffb12b', paint(c, w, h) {
    c.fillStyle = grad(c, h * 0.75, '#6cb8c9', '#bfe5dc', '#ffe4bd'); c.fillRect(0, 0, w, h); dot(c, '#fff4d6', w * 0.82, h * 0.3, h * 0.12);
    for (let k = 0; k < 6; k++) { c.fillStyle = ['#4fa3b5', '#3f92a8', '#33829a', '#28708a', '#1f6079', '#185069'][k]; const y = h * (0.52 + k * 0.055); c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 20; x += 20) c.lineTo(x, y + Math.sin(x / (46 + k * 9) + k * 2) * 6); c.lineTo(w, h); c.fill(); }
    c.fillStyle = '#ecd39c'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * 0.74); c.bezierCurveTo(w * 0.12, h * 0.7, w * 0.2, h * 0.93, w * 0.46, h * 0.95); c.bezierCurveTo(w * 0.7, h * 0.97, w * 0.86, h * 0.72, w, h * 0.8); c.lineTo(w, h); c.fill();
    c.strokeStyle = '#7d9a55'; c.lineWidth = 3; for (let i = 0; i < 26; i++) { const x = (i < 13 ? rnd(i) * 0.12 : 0.9 + rnd(i) * 0.1) * w, y = h * (i < 13 ? 0.76 + x / w * 0.6 : 0.8); c.beginPath(); c.moveTo(x, y + 14); c.quadraticCurveTo(x + 3, y - 20, x + (rnd(i + 40) - 0.5) * 40, y - 34); c.stroke(); }
    c.strokeStyle = '#fff'; c.lineWidth = 3; for (const [x, y, s] of [[0.1, 0.16, 15], [0.16, 0.24, 10], [0.9, 0.13, 12]]) { c.beginPath(); c.arc(w * x - s, h * y, s, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); c.beginPath(); c.arc(w * x + s, h * y, s, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } } },
  svente: { sky: '#12302a', reel: '#f0ead0', reel2: '#e2dcbd', frame: '#6d3a1c', frame2: '#ffce5c', line: '#c22f22', ink: '#fff3cf', glow: '#ffb52b', paint(c, w, h) {
    c.fillStyle = grad(c, h, '#0d2338', '#1c4a4a', '#2d6a4a'); c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) dot(c, '#d9ecd0', rnd(i) * w, rnd(i + 99) * h * 0.45, 0.8 + rnd(i + 7) * 1.3); dot(c, '#f7eec4', w * 0.13, h * 0.17, h * 0.06);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 26; i++) pine(c, ['#1f5547', '#174335', '#0f3026'][k], ((i + rnd(i + k * 50) * 0.7) / 25) * w, h * (0.72 + k * 0.13), h * (0.13 + rnd(i * 3 + k) * 0.09));
    const g = c.createRadialGradient(w / 2, h * 1.05, 10, w / 2, h * 1.05, w * 0.45); g.addColorStop(0, 'rgb(255 160 50 / 0.75)'); g.addColorStop(1, 'rgb(255 160 50 / 0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#0b1e18'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, h * 0.05); c.quadraticCurveTo(w * 0.25, h * 0.17, w * 0.5, h * 0.035); c.quadraticCurveTo(w * 0.75, h * 0.17, w, h * 0.05); c.stroke();
    for (let i = 1; i < 14; i++) { const u = i / 14; if (Math.abs(u - 0.5) < 0.2) continue; const v = (u * 2) % 1, y = h * (0.05 + 0.055 * Math.sin(v * Math.PI) - (u > 0.5 ? 0.0 : 0)); dot(c, ['#ffce5c', '#ef6a4a', '#8fd08a'][i % 3], u * w, y + 9, 8); } } },
  kalve: { sky: '#1b1313', reel: '#f0dfcd', reel2: '#e2cdb8', frame: '#3a3f4d', frame2: '#ff8a2a', line: '#d63a12', ink: '#ffe9d2', glow: '#ff8a2a', paint(c, w, h) {
    c.fillStyle = grad(c, h, '#17100f', '#38201a', '#7a3312'); c.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { const x = (i / 15) * w, s = w * 0.06, d = h * (0.09 + rnd(i) * 0.2); poly(c, i % 2 ? '#2b1b18' : '#231614', [x - s, 0, x + s, 0, x + s * 0.12, d]); }
    for (let i = 0; i < 14; i++) { const x = (i / 13) * w, s = w * 0.07, d = h * (0.12 + rnd(i + 30) * 0.24); poly(c, i % 2 ? '#1d1211' : '#281815', [x - s, h, x + s, h, x + s * 0.2, h - d, x - s * 0.24, h - d * 0.86]); }
    c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 24; x += 24) c.lineTo(x, h * 0.955 + Math.sin(x / 50) * 5); c.lineTo(w, h); c.fill(); c.fillStyle = '#ffd257'; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 24; x += 24) c.lineTo(x, h * 0.98 + Math.sin(x / 38 + 2) * 4); c.lineTo(w, h); c.fill();
    for (let i = 0; i < 40; i++) dot(c, i % 3 ? '#ff9a3a' : '#ffd98a', rnd(i + 3) * w, h * (0.35 + rnd(i + 70) * 0.6), 1 + rnd(i) * 1.8); } },
  turgus: { sky: '#fbe9c6', reel: '#fffaf0', reel2: '#f8efdc', frame: '#2f7a4a', frame2: '#fff3da', line: '#d8322d', ink: '#3b2410', glow: '#ffb52b', paint(c, w, h) {
    c.fillStyle = grad(c, h, '#a9dbe8', '#ffeccb', '#ffe0ae'); c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { const x = (i / 9) * w, bw = w / 9, bh = h * (0.3 + rnd(i + 5) * 0.24); c.fillStyle = ['#f2b98e', '#f7d49a', '#e7a48e', '#f5c7a0'][i % 4]; c.fillRect(x, h * 0.8 - bh, bw + 1, bh); poly(c, '#c7674c', [x - 4, h * 0.8 - bh, x + bw / 2, h * 0.8 - bh - 34, x + bw + 4, h * 0.8 - bh]); c.fillStyle = '#8f5a48'; for (let k = 0; k < 2; k++) for (let j = 0; j < 3; j++) c.fillRect(x + bw * (0.2 + k * 0.38), h * 0.8 - bh + 22 + j * 46, bw * 0.17, 24); }
    c.fillStyle = '#c99a5f'; c.fillRect(0, h * 0.8, w, h * 0.2); for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#b98549' : '#c28f52'; c.fillRect((i / 12) * w, h * 0.8, w / 12, h * 0.2); }
    const n = Math.max(9, Math.round(w / 74) | 1), s = w / n; for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#fff6e4' : '#d8322d'; c.fillRect(i * s, 0, s + 1, 26); c.beginPath(); c.arc((i + 0.5) * s, 26, s / 2, 0, Math.PI); c.fill(); } } },
  koriai: { sky: '#eab54d', reel: '#fff6dc', reel2: '#faeac0', frame: '#7a4a1c', frame2: '#ffd566', line: '#a8380f', ink: '#3a2209', glow: '#ffb91f', paint(c, w, h) {
    c.fillStyle = '#d8993a'; c.fillRect(0, 0, w, h); const n = Math.max(5, Math.round(w / 110)); for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#d08f32' : '#dba046'; c.fillRect((i * w) / n, 0, w / n + 1, h); c.fillStyle = '#b67a26'; c.fillRect((i * w) / n, 0, 3, h); }
    const s = 34; for (let j = 0; j < 9; j++) for (let i = -1; i < w / (s * 1.75) + 1; i++) { if (rnd(i * 13 + j * 7) > 0.3 + 0.5 * Math.abs((i * s * 1.75) / w - 0.5) * 1.6) continue; const x = (i + (j % 2) / 2) * s * 1.75, y = j * s * 1.52 + 8; c.strokeStyle = 'rgb(255 220 120 / 0.55)'; c.lineWidth = 5; c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(x + s * 0.9 * Math.sin((k * Math.PI) / 3), y - s * 0.9 * Math.cos((k * Math.PI) / 3)); c.closePath(); c.stroke(); }
    c.fillStyle = '#6a3d14'; c.fillRect(0, h * 0.9, w, 14); c.fillStyle = '#8a5522'; c.fillRect(0, h * 0.9, w, 5); for (let i = 0; i < w / 58; i++) { const x = i * 58 + 14; if (rnd(i + 21) < 0.25) continue; c.fillStyle = ['#ffb91f', '#f29a12', '#ffd25e'][i % 3]; rr(c, x, h * 0.9 - 40, 34, 40, 8); c.fill(); c.fillStyle = '#c14b30'; c.fillRect(x + 4, h * 0.9 - 47, 26, 9); } } },
  observatorija: { sky: '#12163a', reel: '#2b3070', reel2: '#242960', frame: '#c99a3a', frame2: '#f6dc96', line: '#7fe0ff', ink: '#eef0ff', glow: '#ffd25e', paint(c, w, h) {
    c.fillStyle = grad(c, h, '#0a0d2b', '#1b2058', '#4a3a86'); c.fillRect(0, 0, w, h); c.save(); c.translate(w * 0.5, h * 0.4); c.rotate(-0.42); for (let i = 0; i < 260; i++) { const u = (rnd(i) - 0.5) * w * 1.5, v = (rnd(i + 500) + rnd(i + 900) - 1) * h * 0.3; dot(c, `rgb(210 220 255 / ${0.15 + rnd(i + 77) * 0.6})`, u, v, 0.6 + rnd(i + 5) * 1.5); } c.restore();
    for (let i = 0; i < 120; i++) dot(c, '#fff', rnd(i + 11) * w, rnd(i + 311) * h * 0.85, 0.5 + rnd(i + 44) * 1.4);
    poly(c, '#0c0f2a', [0, h, 0, h * 0.82, w * 0.14, h * 0.76, w * 0.3, h * 0.9, w * 0.62, h * 0.88, w * 0.8, h * 0.79, w, h * 0.86, w, h]);
    for (const [x, s] of [[0.09, 0.15], [0.93, 0.11]]) { const r = h * s; c.fillStyle = '#c9cde8'; c.beginPath(); c.arc(w * x, h * 0.83, r, Math.PI, 0); c.fill(); c.fillStyle = '#8d93c2'; c.fillRect(w * x - r, h * 0.83, r * 2, h * 0.2); c.fillStyle = '#12163a'; c.save(); c.translate(w * x, h * 0.83); c.rotate(x < 0.5 ? 0.5 : -0.5); c.fillRect(-r * 0.13, -r * 1.02, r * 0.26, r * 0.95); c.restore(); } } },
};

/** Premijos būgnų spalvos: tas pats automatas kitu paros metu. */
export const NIGHT: Record<string, [string, string]> = { gintaras: ['#ffe9b8', '#ffdc97'], svente: ['#2f5a4a', '#274c3f'], koriai: ['#6b3d14', '#5a310e'], observatorija: ['#4a3590', '#3e2b7c'] };
/** Premijos scena: piešiama vieną kartą įėjus (arba pakilus daugikliui), ne kas kadrą. `v` – 0…1, cx, cy – lango vidurys. */
export function bonus(c: C, w: number, h: number, id: string, v: number, cx: number, cy: number) {
  const dark = id === 'observatorija' || id === 'svente', glow = dark ? (id === 'svente' ? '#ff6a1f' : '#8f6bff') : SKINS[id].glow, R = Math.hypot(w, h), g = c.createRadialGradient(cx, cy, h * 0.2, cx, cy, Math.max(w * 0.6, h)); g.addColorStop(0, glow); g.addColorStop(1, glow + '00'); c.save();
  c.globalAlpha = 0.5 * v; c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalAlpha = (dark ? 0.09 : 0.2) * v; for (let i = 0; i < 18; i++) { const a = (i * Math.PI) / 9; poly(c, '#fff3c4', [cx, cy, cx + R * Math.cos(a), cy + R * Math.sin(a), cx + R * Math.cos(a + 0.15), cy + R * Math.sin(a + 0.15)]); } c.globalAlpha = 1;
  if (id === 'svente' || id === 'kalve') for (const [col, k] of [['#d9400f', 1], ['#ff8a1f', 0.68], ['#ffd95e', 0.36]] as const) { c.fillStyle = col; const n = Math.max(9, Math.round(w / 46)); for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n) * w, s = (w / n) * 0.8, t = h * (0.1 + 0.17 * rnd(i + 3)) * v * k * (1 + 1.1 * Math.abs(x / w - 0.5) * 2); c.beginPath(); c.moveTo(x - s * k, h); c.quadraticCurveTo(x - s * k, h - t * 0.5, x + (rnd(i) - 0.5) * s, h - t); c.quadraticCurveTo(x + s * k, h - t * 0.5, x + s * k, h); c.fill(); } }
  else if (id === 'koriai') { const n = Math.round(w / 34); for (let i = 0; i < n; i++) { const x = (i / n) * w, s = w / n, t = 10 + rnd(i + 8) * h * 0.13 * (0.5 + Math.abs(x / w - 0.5) * 3); c.fillStyle = '#ffb91f'; rr(c, x, -20, s + 1, t + 20, s / 2); c.fill(); c.fillStyle = '#ffe08a'; rr(c, x + s * 0.22, -20, s * 0.16, t + 8, 3); c.fill(); } }
  else for (let i = 0; i < 70; i++) { const x = rnd(i + 21) * w, y = rnd(i + 61) * h, r = 1.5 + rnd(i) * 3.5; if (i / 70 > v) break; poly(c, '#fffbe2', [x, y - r * 2, x + r * 0.5, y - r * 0.5, x + r * 2, y, x + r * 0.5, y + r * 0.5, x, y + r * 2, x - r * 0.5, y + r * 0.5, x - r * 2, y, x - r * 0.5, y - r * 0.5]); }
  c.restore();
}
