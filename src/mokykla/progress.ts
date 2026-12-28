import { each, persisted, plain } from '../app/store';
import { validLive, type Live } from '../core/poker/mokykla';
import { LESSONS } from '../core/poker/pamokos';

/** Pažanga: `done` – baigtos pamokos, `at` – ties kuriuo ekranu sustota (ekranų skaičius reiškia rankas). */
export interface Progress { done: Record<string, 1>; at: Record<string, number> }
const lesson = (k: string) => /^\d$/.test(k) && !!LESSONS[+k];
export const progress = persisted<Progress>('mokykla', { done: {}, at: {} }, (p) =>
  plain(p.done) && plain(p.at) && Object.entries(p.done).every(([k, v]) => lesson(k) && v === 1) && Object.entries(p.at).every(([k, v]) => lesson(k) && Number.isInteger(v) && v >= 0 && v <= LESSONS[+k].steps.length));
/** Pradėtos pamokos rankos. Įrašas, kurio pagal taisykles atkurti neįmanoma, atmetamas. */
export const live = persisted<Record<string, Live>>('mokranka', {}, (o) => each((v: Live, k) => lesson(k) && v.l === +k && validLive(v))(o));
export const setAt = (l: number, n: number) => { progress.value = { ...progress.value, at: { ...progress.value.at, [l]: n } }; };
export const setLive = (l: number, v: Live | null) => { const all = { ...live.value }; if (v) all[l] = v; else delete all[l]; live.value = all; };
export const finishLesson = (l: number) => { const at = { ...progress.value.at }; delete at[l]; progress.value = { done: { ...progress.value.done, [l]: 1 }, at }; setLive(l, null); };
