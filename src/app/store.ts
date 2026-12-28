import { effect, signal, type Signal } from '@preact/signals';

const PREFIX = 'sk:';
const known = new Map<string, () => void>();

/** Signalas, kuris pats išsisaugo naršyklėje ir seka pakeitimus kituose skirtukuose. */
export function persisted<T>(key: string, init: T): Signal<T> {
  const full = PREFIX + key;
  const read = (): T | undefined => {
    try {
      const raw = localStorage.getItem(full);
      if (raw === null) return undefined;
      const v = JSON.parse(raw);
      return v && typeof v === 'object' && !Array.isArray(v) && init && typeof init === 'object' ? { ...init, ...v } : v;
    } catch { return undefined; }
  };
  const s = signal<T>(read() ?? init);
  let raw = '';
  effect(() => {
    const next = JSON.stringify(s.value);
    if (next === raw) return;
    raw = next;
    try { localStorage.setItem(full, next); } catch { /* pilna arba uždrausta saugykla */ }
  });
  known.set(full, () => { const v = read(); if (v !== undefined && JSON.stringify(v) !== raw) s.value = v; });
  return s;
}
/** Prieš liečiant piniginę perskaitoma tai, ką galėjo pakeisti kitas skirtukas. */
export const syncAll = () => known.forEach((f) => f());
window.addEventListener('storage', (e) => { if (e.key) known.get(e.key)?.(); });

/** Limitai ir pertrauka paliekami: ištrynimas neturi būti būdas juos apeiti. */
export function wipeAll() {
  for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX) && k !== PREFIX + 'limits') localStorage.removeItem(k);
}
