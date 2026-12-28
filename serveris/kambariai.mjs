// npm run kambariai – dalija dist/ ir laiko dviejų žmonių kambarius (WebSocket). Nieko apie žaidėjus neišsaugo, tik kambario būseną.
// PORT (8787), BUSENA (failas kambarių būsenai; perkrovus serverį kambariai tęsiasi)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { load } from '../tools/bundle.mjs';

const K = await load('src/core/kambarys.ts');
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), dist = join(root, 'dist'), port = +(process.env.PORT ?? 8787), file = process.env.BUSENA ?? join(root, '.kambariai', 'busena.json');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const rooms = new Map(), socks = new Map(); // kodas → kambarys; kodas → [lizdas, lizdas]
if (existsSync(file)) { try { for (const r of JSON.parse(readFileSync(file, 'utf8'))) { const now = Date.now(); r.seats.forEach((s) => s && ((s.on = false), (s.left = now))); if (r.until) r.until = Math.max(r.until, now + K.REVEAL_MS); rooms.set(r.code, r); } } catch (e) { console.error('būsena neperskaityta:', e.message); } }
let dirty = false;
const save = () => { if (!dirty) return; dirty = false; mkdirSync(dirname(file), { recursive: true }); writeFileSync(file + '.tmp', JSON.stringify([...rooms.values()])); renameSync(file + '.tmp', file); };
const tell = (r) => { dirty = true; save(); (socks.get(r.code) ?? []).forEach((w, i) => w && w.readyState === 1 && r.seats[i] && w.send(JSON.stringify({ t: 'busena', v: K.viewOf(r, i, Date.now()) }))); };

const http = createServer(async (q, s) => {
  let path; try { path = normalize(decodeURIComponent((q.url ?? '/').split('?')[0])).replace(/^[/\\]+/, '') || 'index.html'; } catch { s.writeHead(400).end(); return; }
  if (path.startsWith('..')) { s.writeHead(403).end(); return; }
  try { const b = await readFile(join(dist, path)); s.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', 'x-content-type-options': 'nosniff' }).end(b); } catch { s.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Tokio puslapio nėra'); }
});
const wss = new WebSocketServer({ server: http, path: '/kambariai', maxPayload: 4096 });
wss.on('connection', (w) => {
  let room = null, seat = -1, budget = 40; w.alive = true; w.on('pong', () => (w.alive = true)); w.on('error', () => {});
  const refill = setInterval(() => (budget = Math.min(40, budget + 10)), 1000), err = (e) => w.readyState === 1 && w.send(JSON.stringify({ t: 'klaida', e }));
  w.on('message', (raw) => {
    if (--budget < 0) { w.close(1008); return; } let m; try { m = JSON.parse(raw); } catch { return err('zinute'); } if (!m || typeof m !== 'object') return err('zinute'); const now = Date.now();
    if (m.t === 'jungtis') {
      if (room) return err('jau-kambaryje'); if (!K.okCode(m.kodas)) return err('kodas'); let r = rooms.get(m.kodas);
      if (!r) { if (rooms.size >= 500) return err('per-daug-kambariu'); r = K.newRoom(m.kodas); }
      const j = K.join(r, m.vardas, m.raktas, now); if ('error' in j) return err(j.error); rooms.set(r.code, r);
      const list = socks.get(r.code) ?? [null, null], old = list[j.seat]; room = r; seat = j.seat; list[seat] = w; socks.set(r.code, list); if (old && old !== w) old.close(4000, 'kitas langas'); return tell(r);
    }
    if (!room || socks.get(room.code)?.[seat] !== w) return err('ne-kambaryje');
    const e = m.t === 'tvarka' ? K.setup(room, m.zaidimas, m.statymas) : m.t === 'uzraktas' ? K.lock(room, seat, m.maisa, m.marsrutas, m.ka, now) : m.t === 'atskleisti' ? K.open(room, seat, m.skaicius) : m.t === 'is-naujo' ? (K.refillRoom(room) ? null : 'negalima') : 'zinute';
    if (e) err(e); tell(room);
  });
  w.on('close', () => { clearInterval(refill); if (room && socks.get(room.code)?.[seat] === w) { socks.get(room.code)[seat] = null; K.leave(room, seat, Date.now()); tell(room); } });
});
setInterval(() => { const now = Date.now(); for (const r of rooms.values()) { if (K.tick(r, now)) tell(r); if (r.seats.every((s) => !s)) { rooms.delete(r.code); socks.delete(r.code); dirty = true; } } save(); }, 250);
setInterval(() => wss.clients.forEach((w) => { if (!w.alive) return w.terminate(); w.alive = false; w.ping(); }), 5000);
http.listen(port, () => console.log(`Kambariai: http://localhost:${port}/dvikova.html#/kambarys`));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { dirty = true; save(); process.exit(0); });
