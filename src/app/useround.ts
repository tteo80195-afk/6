import { useEffect } from 'preact/hooks';
import { effect } from '@preact/signals';
import { active } from './bank';
import { syncAll } from './store';

/**
 * Pradėtas raundas gali būti atidarytas keliuose skirtukuose. Jei kitas skirtukas jį pradėjo, tęsė ar baigė,
 * šis perima naujausią būseną – pasenusi nebeprikeliama ir statymas neskaičiuojamas antrą kartą.
 * Grąžinta funkcija kviečiama prieš kiekvieną veiksmą.
 */
export function useRound<T>(game: string, live: { current: T | null }, set: (x: T | null) => void): () => void {
  useEffect(() => effect(() => {
    const x = (active.value[game] as T | undefined) ?? null;
    if (x !== live.current && JSON.stringify(x) !== JSON.stringify(live.current)) { live.current = x; set(x); }
  }), []);
  return syncAll;
}
