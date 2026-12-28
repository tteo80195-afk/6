import type { Rng } from '../sg1';
import { STREET_CARDS, apply, deal, settle } from './engine';
import { evalCards } from './eval';
import { STYLES, count, decide, styleOf, tally, viesa, type Seen } from './bots';

/**
 * Turnyras keliais stalais, rankomis sutartinai: kol žmogus sužaidžia vieną ranką, kiekvienas kitas stalas irgi sužaidžia lygiai vieną.
 * Todėl blindai visur vienodi, o iškritusių vietos aiškios: tą pačią ranką iškritę rikiuojami pagal tai, kiek žetonų turėjo ją pradėdami.
 */
export const SEATS = 6;
export interface Player { bot: string | null; stack: number; seen: Seen; place?: number }
/** `ids` – žaidėjai ratu; `next` – kas dalins kitą ranką. */
export interface Table { ids: number[]; next: number }
export interface Mtt { players: Player[]; tables: Table[] }
/** Kas nutiko tarp rankų: kas perkeltas, ar uždarytas stalas. */
export interface Moves { moved: number[]; closed: number }

const pick = (r: Rng, n: number) => Math.min(n - 1, Math.floor(r.next() * n));
export const left = (m: Mtt) => m.players.filter((p) => p.stack > 0).length;
export const tableOf = (m: Mtt, id: number) => m.tables.findIndex((t) => t.ids.includes(id));

/** Žmogus – nulinis žaidėjas; vietos ir botų stiliai išdalijami atsitiktinai. */
export function create(n: number, chips: number, r: Rng): Mtt {
  const players: Player[] = Array.from({ length: n }, (_, i) => ({ bot: i ? STYLES[pick(r, STYLES.length)].id : null, stack: chips, seen: { hands: 0, vpip: 0, pfr: 0 } })), order = players.map((_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = pick(r, i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  const k = Math.ceil(n / SEATS), tables = Array.from({ length: k }, (_, t) => { const ids = order.filter((_, i) => i % k === t); return { ids, next: ids[pick(r, ids.length)] }; });
  return { players, tables };
}

/** Viena ranka stalui, prie kurio žmogaus nėra. Grąžina naujus žetonus ta pačia tvarka kaip `ids`. */
export function botHand(m: Mtt, t: Table, sb: number, bb: number, r: Rng): number[] {
  const n = t.ids.length, start = t.ids.map((i) => m.players[i].stack), deck = Array.from({ length: 52 }, (_, i) => i); for (let i = 0; i < 2 * n + 5; i++) { const j = i + pick(r, 52 - i); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const holes = t.ids.map((_, i) => [deck[2 * i], deck[2 * i + 1]]), board = deck.slice(2 * n, 2 * n + 5), h = deal({ stacks: start, button: t.ids.indexOf(t.next), sb, bb }), seen = t.ids.map((i) => m.players[i].seen);
  while (!h.over) {
    const i = h.toAct, v = viesa(h, board.slice(0, STREET_CARDS[h.street]), seen), a = decide(v, holes[i], styleOf(m.players[t.ids[i]].bot!), r);
    if (a.kind === 'raiseTo') { const s = bb / 2; a.to = Math.max(v.minRaiseTo!, Math.min(v.maxRaiseTo!, Math.round(a.to! / s) * s)); }
    apply(h, a);
  }
  t.ids.forEach((id, i) => { const c = tally(), s = m.players[id].seen; count(c, h.log, i, 0); m.players[id].seen = { hands: s.hands + c.hands, vpip: s.vpip + c.vpip, pfr: s.pfr + c.pfr }; });
  return settle(h, holes.map((x) => evalCards([...x, ...board]))).stacks;
}

/** Įrašo rankos rezultatą: `after[t]` – stalo t žetonai po rankos. Paskirsto vietas, parenka kitą dalintoją, sulygina stalus. */
export function finishRound(m: Mtt, after: number[][]): Moves {
  let rank = left(m); const start = m.players.map((p) => p.stack), out: number[] = [];
  m.tables.forEach((t, k) => { t.ids.forEach((id, i) => { m.players[id].stack = after[k][i]; if (!after[k][i]) out.push(id); }); });
  for (const id of out.sort((a, b) => start[a] - start[b] || a - b)) m.players[id].place = rank--;
  if (rank === 1) m.players.find((p) => p.stack > 0)!.place = 1;
  for (const t of m.tables) { const n = t.ids.length, at = t.ids.indexOf(t.next); for (let k = 1; k <= n; k++) { const id = t.ids[(at + k) % n]; if (m.players[id].stack) { t.next = id; break; } } t.ids = t.ids.filter((id) => m.players[id].stack); }
  return balance(m);
}

const bySize = (m: Mtt) => [...m.tables].sort((a, b) => a.ids.length - b.ids.length);
/** Naujokas sodinamas ten, kur netrukus mokės didįjį blindą: persėdęs jo neišvengia ir dukart nemoka. */
function seat(t: Table, id: number) { if (!t.ids.length) t.next = id; t.ids.splice(t.ids.indexOf(t.next) + Math.min(2, t.ids.length), 0, id); }
function balance(m: Mtt): Moves {
  const moved: number[] = [], need = Math.max(1, Math.ceil(m.tables.reduce((s, t) => s + t.ids.length, 0) / SEATS)); let closed = 0;
  while (m.tables.length > need) { const t = bySize(m)[0]; m.tables = m.tables.filter((x) => x !== t); closed++; for (const id of t.ids) { seat(bySize(m)[0], id); moved.push(id); } }
  for (;;) {
    const s = bySize(m), a = s[0], b = s[s.length - 1]; if (b.ids.length - a.ids.length <= 1) return { moved: [...new Set(moved)], closed };
    const id = b.ids[(b.ids.indexOf(b.next) + 2) % b.ids.length]; if (id === b.next) b.next = b.ids[(b.ids.indexOf(id) + 1) % b.ids.length]; b.ids = b.ids.filter((x) => x !== id); seat(a, id); moved.push(id);
  }
}
