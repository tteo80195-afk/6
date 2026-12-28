import { effect, signal, type Signal } from '@preact/signals';

const PREFIX = 'sk:';
interface Slot { sync: () => void; halve: () => boolean }
const known = new Map<string, Slot>();
/** Raktai, kurių paskutinės reikšmės į saugyklą įrašyti nepavyko: atmintyje esanti reikšmė naujesnė, todėl saugykla neskaitoma. */
const unsaved = new Set<string>();
/** Naršyklės saugykla pilna arba uždrausta. */
export const storageFull = signal(false);

export const plain = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Sugadintos reikšmės neperimamos: tipas turi sutapti su pradine, trūkstami ar blogi laukai pakeičiami pradiniais. */
export function sane<T>(v: unknown, init: T): T | undefined {
  if (init === null || init === undefined) return (v === null || plain(v) || typeof v === 'number' ? v : undefined) as T | undefined;
  if (typeof init === 'number') return (typeof v === 'number' && Number.isFinite(v) ? v : undefined) as T | undefined;
  if (Array.isArray(init)) return (Array.isArray(v) && v.every((x) => x !== null && x !== undefined) ? v : undefined) as T | undefined;
  if (plain(init)) {
    if (!plain(v)) return undefined; const out: Record<string, unknown> = { ...v };
    for (const k in init) if (!(init[k] === undefined && v[k] === undefined)) { const x = sane(v[k], init[k]); out[k] = x === undefined ? init[k] : x; }
    return out as T;
  }
  return typeof v === typeof init ? (v as T) : undefined;
}

/** Ar kiekvienas sąrašo ar žodyno narys yra tinkamas objektas. */
export const each = (ok: (x: any, k: string) => unknown) => (v: object | null) => Object.entries(v ?? {}).every(([k, x]) => plain(x) && ok(x, k));

/** Signalas, kuris pats išsisaugo naršyklėje ir seka pakeitimus kituose skirtukuose. */
export function persisted<T>(key: string, init: T, valid: (v: T) => boolean = () => true): Signal<T> {
  const full = PREFIX + key;
  const read = (): T | undefined => {
    try {
      const raw = localStorage.getItem(full); if (raw === null) return undefined;
      const v = sane(JSON.parse(raw), init); return v !== undefined && valid(v) ? v : undefined;
    } catch { return undefined; }
  };
  const s = signal<T>(read() ?? init);
  let raw = '';
  effect(() => {
    const next = JSON.stringify(s.value);
    if (next === raw) return;
    raw = next;
    if (write(full, next)) unsaved.delete(full); else unsaved.add(full);
  });
  known.set(full, {
    // `raw` pažymima prieš keičiant signalą: iš kito skirtuko gauta reikšmė atgal nerašoma, kitaip ji galėtų užkloti dar naujesnę
    sync: () => { if (unsaved.has(full)) return; const v = read(), t = v === undefined ? raw : JSON.stringify(v); if (t !== raw) { raw = t; s.value = v!; } },
    halve: () => { const v = s.peek(); if (!Array.isArray(v) || v.length < 20) return false; const cut = v.slice(0, v.length >> 1); raw = JSON.stringify(cut); try { localStorage.setItem(full, raw); } catch { return false; } queueMicrotask(() => { s.value = (s.peek() as unknown[]).slice(0, cut.length) as T; }); return true; },
  });
  return s;
}
/** Kai saugykla pilna, vietos padaro senesnė istorija: piniginė ir pradėti raundai svarbiau. */
const LONG = [PREFIX + 'pokerhist', PREFIX + 'history'];
function write(key: string, text: string): boolean {
  for (let i = 0; ; i++) {
    try { localStorage.setItem(key, text); if (storageFull.peek()) storageFull.value = false; return true; } catch { /* pilna arba uždrausta */ }
    if (i >= 6 || !LONG.some((k) => k !== key && known.get(k)?.halve())) { storageFull.value = true; return false; }
  }
}
/** Prieš liečiant piniginę perskaitoma tai, ką galėjo pakeisti kitas skirtukas. */
export const syncAll = () => known.forEach((f) => f.sync());
window.addEventListener('storage', (e) => { if (e.key) known.get(e.key)?.sync(); });

/** Limitai ir pertrauka paliekami: ištrynimas neturi būti būdas juos apeiti. */
export function wipeAll() {
  for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX) && k !== PREFIX + 'limits') localStorage.removeItem(k);
}
