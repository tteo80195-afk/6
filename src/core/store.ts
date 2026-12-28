import { effect, signal, type Signal } from '@preact/signals';

const PREFIX = 'molas7:';

/** Signalas, kuris pats išsisaugo naršyklėje. */
export function persisted<T>(key: string, init: T): Signal<T> {
  let start = init;
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw) {
      const v = JSON.parse(raw);
      start = v && typeof v === 'object' && !Array.isArray(v) && init && typeof init === 'object' ? { ...init, ...v } : v;
    }
  } catch { /* sugadintas ar draudžiamas įrašas – pradedame iš naujo */ }
  const s = signal<T>(start);
  let first = true;
  effect(() => {
    const v = s.value;
    if (first) { first = false; return; }
    try { localStorage.setItem(PREFIX + key, JSON.stringify(v)); } catch { /* pilna saugykla */ }
  });
  return s;
}

/** Limitai ir pertrauka paliekami: ištrynimas neturi būti būdas juos apeiti. */
export function wipeAll() {
  for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX) && k !== PREFIX + 'limits') localStorage.removeItem(k);
}
