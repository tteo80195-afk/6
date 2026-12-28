/** Automatų įvykių paieška ir premijos pavyzdžio sėklos: tas pats kodas įrankiui tools/rasti.mjs, ekranui ir testams. */
import { FairStream } from './sg1';
import { ONE, type Slot, type SlotO } from './games/slots';

/** Vieša pavyzdžių serverio sėkla (SHA-256 iš „Septyni kiemai: pavyzdys“); kliento sėkla – automato vardas. Tikriems raundams nenaudojama. */
export const DEMO_SEED = '49a8e5e88bc4ad4e0e03dc01f7954a0e7121c998881e23571f4de4a7bcb2e92b';
/** Vidurinė pagal išmoką iš pirmų 101 premijų (nonce nuo 0), kad pavyzdys nebūtų nei geriausias, nei blogiausias: `node tools/rasti.mjs <automatas> premija --vidurine 101`. */
export const DEMO_OF = 101;
export const DEMO: Record<string, number> = { gintaras: 342, svente: 3647, kalve: 363, turgus: 11283, koriai: 3342, observatorija: 15731 };
export const demoOf = (s: Slot): SlotO => s.spin(new FairStream(DEMO_SEED, s.id, DEMO[s.id]));

export const falls = (o: SlotO) => o.steps.filter((x) => x.wins.length).length;
const free = (s: Slot) => 'pakartotinai' in s.extra, tumbles = (s: Slot) => 'ribos' in s.extra;
type Event = { help: string; has(s: Slot): boolean; none: string; is(s: Slot, o: SlotO): boolean };
export const EVENTS: Record<string, Event> = {
  premija: { help: 'automato premija', has: () => true, none: '', is: (s, o) => s.bonus.is(o) },
  pakartotinis: { help: 'premijos metu vėl iškrenta premija ir prideda sukimų', has: free, none: 'jo premija sukimų neprideda', is: (_s, o) => o.steps.some((x) => x.kind === 'free' && !!x.add) },
  griūtys: { help: '6 ar daugiau griūčių iš eilės', has: tumbles, none: 'jo simboliai nekrenta', is: (_s, o) => falls(o) >= 6 },
  didžiausias: { help: 'didžiausias laimėjimas per --n sukimų', has: () => true, none: '', is: () => false },
};
export interface Found { nonce: number; o: SlotO; tried: number }
/** Pirmas įvykis nuo `from` (arba didžiausias laimėjimas) per n sukimų; null – nerasta. */
export function find(s: Slot, event: string, n: number, server = DEMO_SEED, client: string = s.id, from = 0): Found | null {
  const e = EVENTS[event]; if (!e) throw new Error(`nežinomas įvykis „${event}“; yra: ${Object.keys(EVENTS).join(', ')}`); if (!e.has(s)) throw new Error(`${s.name[0]}: įvykio „${event}“ nėra, ${e.none}`);
  const r = new FairStream(server, client, from); let best: Found | null = null;
  for (let k = 0; k < n; k++) { r.reset(client, from + k); const o = s.spin(r); if (event === 'didžiausias') { if (!best || o.total > best.o.total) best = { nonce: from + k, o, tried: n }; } else if (e.is(s, o)) return { nonce: from + k, o, tried: k + 1 }; }
  return best;
}
/** Vidurinė pagal išmoką iš pirmų k premijų. */
export function middle(s: Slot, k: number, n: number, server = DEMO_SEED, client: string = s.id, from = 0): Found | null {
  const all: Found[] = []; let at = from; while (all.length < k) { const f = find(s, 'premija', from + n - at, server, client, at); if (!f) return null; all.push(f); at = f.nonce + 1; }
  return { ...all.sort((a, b) => a.o.total - b.o.total || a.nonce - b.nonce)[k >> 1], tried: at - from };
}
export const input = (s: Slot, f: Found, server = DEMO_SEED, client: string = s.id) => ({ slot: s.id, serverSeed: server, clientSeed: client, nonce: f.nonce });
export const describe = (f: Found) => ({ daugiklis: f.o.total / ONE, zingsniu: f.o.steps.length, eiga: f.o.steps.map((x) => x.kind).filter((x, i, a) => x !== a[i - 1]).join(' → '), ...(f.o.star === undefined ? {} : { zenklas: f.o.star }) });
