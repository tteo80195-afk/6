import { signal } from '@preact/signals';
import { commit, randomHex } from '../core/sg1';
import type { RoomView } from '../core/kambarys';

/** Ryšys su kambarių serveriu. Slaptas skaičius iki atskleidimo nesiunčiamas; jis laikomas tik šiame lange. */
interface Mine { code: string; token: string; name: string; nr: number; s: string }
const KEY = 'sk:kambarys', load = (): Mine | null => { try { return JSON.parse(sessionStorage.getItem(KEY) ?? 'null'); } catch { return null; } };
const store = (m: Mine | null) => { try { if (m) sessionStorage.setItem(KEY, JSON.stringify(m)); else sessionStorage.removeItem(KEY); } catch { /* be saugyklos kambarys veiks, tik neišliks perkrovus */ } };
export const status = signal<'ne' | 'jungiasi' | 'yra' | 'dingo'>('ne');
export const room = signal<RoomView | null>(null);
export const fault = signal<string | null>(null);
/** Kada baigsis dabartinis laukimas (vietos laikrodžiu). */
export const deadline = signal(0);
export const secret = () => load()?.s ?? null;
export const serverUrl = () => (/^https?:$/.test(location.protocol) ? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}` : 'ws://localhost:8787') + '/kambariai';
let ws: WebSocket | null = null, tries = 0, timer = 0, opened = ''; // kuriam raundui skaičius šiuo ryšiu jau išsiųstas

export function enter(code: string, name: string) { const old = load(); store(old?.code === code ? { ...old, name } : { code, name, token: randomHex(32), nr: 0, s: '' }); tries = 0; dial(); }
export const resume = () => { if (load() && !ws) dial(); };
export function quit() { clearTimeout(timer); store(null); const w = ws; ws = null; w?.close(); room.value = null; status.value = 'ne'; fault.value = null; }
function dial() {
  clearTimeout(timer); const m = load(); if (!m) return; const old = ws; ws = null; old?.close(); fault.value = null; status.value = room.value ? 'dingo' : 'jungiasi';
  let w: WebSocket; try { w = new WebSocket(serverUrl()); } catch { fault.value = 'serveris'; status.value = 'ne'; return; } ws = w; let was = false;
  w.onopen = () => { was = true; opened = ''; w.send(JSON.stringify({ t: 'jungtis', kodas: m.code, vardas: m.name, raktas: m.token })); };
  w.onmessage = (e) => { if (ws !== w) return; const x = JSON.parse(e.data); if (x.t === 'klaida') { fault.value = x.e; if (!room.value) { ws = null; w.close(); status.value = 'ne'; store(null); } return; } tries = 0; status.value = 'yra'; got(x.v); };
  w.onclose = (e) => { if (ws !== w) return; ws = null; if (e.code === 4000) { room.value = null; status.value = 'ne'; fault.value = 'kitas-langas'; return; } if (!was && !room.value) { status.value = 'ne'; fault.value = 'serveris'; store(null); return; } status.value = 'dingo'; timer = setTimeout(dial, Math.min(4000, 400 * 2 ** tries++)) as unknown as number; };
}
function got(v: RoomView) {
  const o = room.value; if (o && (o.nr !== v.nr || o.phase !== v.phase || o.game !== v.game || o.stake !== v.stake || o.hashes[o.me] !== v.hashes[v.me])) fault.value = null; // būsena pasikeitė – sena klaida nebegalioja
  room.value = v; deadline.value = v.left ? Date.now() + v.left : 0; const m = load(); if (!m) return;
  // Kai užrakinta abiejų pusių, savo skaičius atskleidžiamas iškart
  if (v.phase === 'atskleidimas' && !v.opened[v.me] && m.nr === v.nr && m.s && opened !== v.code + v.nr) { opened = v.code + v.nr; send({ t: 'atskleisti', skaicius: m.s }); }
}
const send = (x: object) => { if (ws?.readyState === 1) ws.send(JSON.stringify(x)); };
export const setup = (game: string, stake: number) => { fault.value = null; send({ t: 'tvarka', zaidimas: game, statymas: stake }); };
export function lock(route: number[] | null) { const v = room.value, m = load(); if (!v || !m) return; fault.value = null; const s = m.nr === v.nr && m.s ? m.s : randomHex(32); store({ ...m, nr: v.nr, s }); send({ t: 'uzraktas', maisa: commit(s), marsrutas: route, ka: `${v.nr}/${v.game}/${v.stake}` }); }
export const restart = () => send({ t: 'is-naujo' });
