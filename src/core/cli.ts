/** Įrankio tools/raundas.mjs išvestis: rezultatas iš tų pačių funkcijų, kurias naudoja sąsaja. */
import { FairStream } from './sg1';
import { Hmac } from './sha256';
import { crashFrom, diceHit, diceMult, minesField, minesMult, wheelSectors, cardOf, HILO_MAX } from './games/quick';
import { plinko } from './games/plinko';
import { keno } from './games/keno';

type In = Record<string, any>;
type Fn = (r: FairStream, i: In) => Record<string, unknown>;
const need = (c: unknown, m: string) => { if (!c) throw new Error(m); };

const limbo: Fn = (r, i) => { need(i.target >= 1.01, 'target ≥ 1.01'); const x = crashFrom(r.next()), win = x >= i.target; return { result: x, win, multiplier: win ? i.target : 0 }; };
export const TOOLS: Record<string, { help: string; run: Fn }> = {
  dice: { help: 'target (0.01–99.99), over (true – „nuo target“, false – „mažiau nei target“)', run: (r, i) => {
    const a = Math.round(i.target * 100); need(a > 0 && a < 10000, 'target 0.01–99.99');
    const p = { mode: i.over ? 'over' : 'under', a, b: 9999 } as const, x = Math.floor(r.next() * 10000), win = diceHit(p, x);
    return { roll: x / 100, win, multiplier: win ? diceMult(p) : 0 }; } },
  limbo: { help: 'target ≥ 1.01', run: limbo },
  crash: { help: 'target ≥ 1.01 (automatinis atsiėmimas)', run: limbo },
  mines: { help: 'mines 1–24, picks[] – langeliai 0–24', run: (r, i) => {
    need(i.mines >= 1 && i.mines <= 24, 'mines 1–24'); const bombs = minesField(r, i.mines), picks: number[] = [...new Set<number>(i.picks ?? [])];
    const win = !picks.some((x) => bombs.includes(x)); return { bombs, win, multiplier: win ? minesMult(i.mines, picks.length) : 0 }; } },
  plinko: { help: 'rows 8|12|16, risk low|medium|high', run: (r, i) => { const p = { rows: i.rows, risk: i.risk }, o = plinko.play(r, p); return { ...o, multiplier: plinko.mult(p, o) }; } },
  hilo: { help: 'count – kiek kortų (iki 52)', run: (r, i) => ({ cards: Array.from({ length: Math.min(i.count ?? HILO_MAX, HILO_MAX) }, () => cardOf(r.next())) }) },
  keno: { help: 'picks[] 1–40 (1–10 skaičių), risk low|medium|high', run: (r, i) => { const p = { picks: i.picks, risk: i.risk }, o = keno.play(r, p); return { ...o, multiplier: keno.mult(p, o) }; } },
  wheel: { help: 'segments 10|30|50, risk low|medium|high', run: (r, i) => { const index = Math.floor(r.next() * i.segments); return { index, multiplier: wheelSectors(i.segments, i.risk)[index] }; } },
};

export function round(game: string, input: In) {
  const t = TOOLS[game]; need(t, 'nežinomas žaidimas: ' + game);
  return t.run(new FairStream(input.serverSeed, input.clientSeed, input.nonce ?? 0), input);
}
export function batch(game: string, input: In, from: number, count: number, out: (line: string) => void) {
  const t = TOOLS[game]; need(t, 'nežinomas žaidimas: ' + game);
  const s = new FairStream(new Hmac(input.serverSeed), input.clientSeed, from);
  for (let n = from; n < from + count; n++) { s.reset(input.clientSeed, n); out(JSON.stringify({ nonce: n, ...t.run(s, input) })); }
}
