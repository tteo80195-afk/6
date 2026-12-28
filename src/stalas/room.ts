import { batch, computed, signal } from '@preact/signals';
import { active, balance, inPot, closeRound, drawStream, fromTable, setActive, settings, stopReason, streamOf, tableRound, take, toast, toTable, type SeedRef } from '../app/bank';
import { each, persisted, syncAll } from '../app/store';
import { L, crs } from '../app/i18n';
import { sfx } from '../app/audio';
import { buzz, chips as clink, slide, turn } from '../app/moments';
import { reduced as calm } from '../ui/canvas';
import { UNIT } from '../core/units';
import { STREET_CARDS, alive, apply, deal, options, settle, type Hand, type Result, type Variant } from '../core/poker/engine';
import { evalHand } from '../core/poker/eval';
import { STYLES, count, decide, styleOf, tally, viesa, type Seen, type Tally } from '../core/poker/bots';
import { pokeris, type PokerDeal } from '../core/poker/deck';
import type { Move, Played } from '../core/poker/review';
import type { ActKind } from '../core/poker/engine';
import { botHand, create, finishRound, left, tableOf, type Moves, type Mtt } from '../core/poker/turnyras';

export interface Seat { bot: string | null; stack: number; place?: number }
export interface Room { mode: 'cash' | 'sng'; seats: Seat[]; me: number; button: number; sb: number; bb: number; hands: number; buyin: number; seen: Seen[]; /** Turnyras keliais stalais: `ids` – kas sėdi prie šio stalo, `note` – kas pasikeitė prieš kitą ranką. */ mtt?: { m: Mtt; n: number; ids: number[]; note?: Moves & { out: number } }; done?: { place: number; prize: number }; /** Senuose įrašuose nėra – tai Holdem. */ variant?: Variant }
interface Live { ref: SeedRef; start: number[]; button: number; sb: number; bb: number; moves: Move[]; variant?: Variant }
export interface HandRec extends Played { id: number; at: number; ref: SeedRef; bots: (string | null)[]; mode: 'cash' | 'sng'; net: number; win: number[]; shown: number[] }

export const room = persisted<Room | null>('poker', null, (r) => !r || (Array.isArray(r.seats) && Array.isArray(r.seen) && r.bb > 0 && r.seats.every((s) => s?.stack >= 0) && !!r.seats[r.me] && (!r.mtt || (Array.isArray(r.mtt.m?.players) && Array.isArray(r.mtt.m.tables) && Array.isArray(r.mtt.ids)))));
export const hands = persisted<HandRec[]>('pokerhist', [], each((x) => x.ref && x.moves && x.holes));
export const mine = persisted<Tally>('pokerstat', tally());
export const table = persisted('pokertable', { odds: false, auto: true });

/* ---------- Turnyras ---------- */
export const START_CHIPS = 1500;
export const LEVELS = [[10, 20], [15, 30], [25, 50], [40, 80], [60, 120], [100, 200], [150, 300], [250, 500], [400, 800], [600, 1200], [1000, 2000]];
export const LEVEL_HANDS = 7;
export const PAYS: Record<number, number[]> = { 2: [100], 6: [65, 35], 9: [50, 30, 20], 18: [40, 30, 20, 10], 27: [35, 25, 18, 13, 9] };
export const levelOf = (h: number) => Math.min(LEVELS.length - 1, Math.floor(h / LEVEL_HANDS));
export const prizeOf = (buyin: number, n: number, place: number) => Math.floor((buyin * n * (PAYS[n][place - 1] ?? 0)) / 100);

/* ---------- Dabartinė ranka ---------- */
const live = computed(() => (active.value.pokeris as Live | undefined) ?? null);
let cacheKey = '', cached: PokerDeal | null = null;
export function dealOf(ref: SeedRef, n: number, variant?: Variant): PokerDeal { const k = ref.hash + ref.nonce + '/' + n + variant; if (k !== cacheKey || !cached) { cached = pokeris.play(streamOf(ref)!, { n, variant }); cacheKey = k; } return cached; }
export function handOf(l: Live): Hand { const h = deal({ stacks: l.start, button: l.button, sb: l.sb, bb: l.bb, variant: l.variant }); for (const m of l.moves) apply(h, { seat: m[0], kind: m[1], to: m[2] }); return h; }
/** Kiek lentos kortų jau matoma, kai visi all-in ir lenta dalijama iki galo. */
export const boardShown = signal(0);
/** Kelinta ranka dalijama šiame apsilankyme: 0 – perkrauta ranka, jos kortos nebeskrenda. */
export const dealNo = signal(0);
/** Kiek kortų gauna kiekvienas. */
export const handSize = (v?: Variant) => (v === 'omaha' ? 4 : 2);
const isOmaha = (v?: Variant) => (v === 'omaha' ? { variant: v } : {});
/** Dalinimo tvarka nuo mygtuko, po vieną kortą du (Omahoje – keturis) ratus. Tie patys laikai naudojami vaizdui ir garsui. */
export const GAP = 0.085, FLY = 0.3;
export const dealAt = (button: number, stacks: number[], i: number, round: number) => { const n = stacks.length, order = Array.from({ length: n }, (_, k) => (button + 1 + k) % n).filter((k) => stacks[k] > 0); return (round * order.length + order.indexOf(i)) * GAP; };
const dealEnd = (stacks: number[], v?: Variant) => handSize(v) * stacks.filter((x) => x > 0).length * GAP + FLY;
export interface View { hand: Hand; cards: PokerDeal; board: number[]; result: Result | null; shown: number[]; live: boolean }
const finished = signal<View | null>(null);
export const view = computed<View | null>(() => {
  const l = live.value, r = room.value; if (!r) return null; if (!l) return finished.value;
  const h = handOf(l), c = dealOf(l.ref, h.n, l.variant); return { hand: h, cards: c, board: c.board.slice(0, h.over ? Math.max(boardShown.value, 0) : STREET_CARDS[h.street]), result: null, shown: h.over && alive(h).length > 1 ? alive(h) : [], live: true };
});
inPot.value = () => { const v = view.value, r = room.value; return v?.live && r?.mode === 'cash' ? v.hand.put[r.me] : 0; };
export const myTurn = computed(() => { const v = view.value, r = room.value; return !!(v && r && v.live && !v.hand.over && v.hand.toAct === r.me); });

/** Iš anksto pasirinktas ėjimas. Galioja tik šiai rankai ir gatvei, o „nestatyti“ ir „atsakyti“ – tik kol statymas nepasikeitė: kitaip sutiktum su suma, kurios nematei. */
export interface Plan { kind: 'fold' | 'check' | 'call'; hand: number; street: number; cur: number }
export const plan = signal<Plan | null>(null);
const planned = (l: Live, h: Hand) => { const p = plan.value; return p && p.hand === l.ref.nonce && p.street === h.street && (p.kind === 'fold' || p.cur === h.cur) ? p : null; };
/** Ką galima pasirinkti dar negavus eilės: null, kai šioje gatvėje tavęs gali nebeklausti. */
export const ahead = computed(() => {
  const v = view.value, r = room.value; if (!v?.live || !r) return null; const h = v.hand, me = r.me;
  if (h.over || h.toAct === me || h.folded[me] || !h.stacks[me] || (h.seen[me] !== null && h.bet[me] >= h.cur)) return null;
  return { owed: Math.min(h.cur - h.bet[me], h.stacks[me]), picked: planned(live.value!, h)?.kind ?? null };
});
export function planAct(kind: Plan['kind']) {
  const l = live.value, a = ahead.value; if (!l || !a) return; const h = view.value!.hand;
  plan.value = a.picked === kind ? null : { kind, hand: l.ref.nonce, street: h.street, cur: h.cur };
  // laukimas tik trumpėja: kad ir kiek kartų persigalvotum, botas ilgiau negalvos
  if (plan.value && due - Date.now() > 260) { clearTimeout(timer); due = Date.now() + 260; timer = setTimeout(botMove, 260) as unknown as number; }
}

const between = (a: number, b: number) => a + Math.random() * (b - a);
let timer = 0, due = 0; // `due` – kada žengs botas
export const waiting = signal(0); // iki kada laukiama kitos rankos (ekrano juostelei)
export const leaving = signal(false);
/** Vienintelis variklis, kuris stumia stalą į priekį: boto ėjimas, lentos atvertimas arba kita ranka. */
export function pump() {
  clearTimeout(timer); const r = room.value, l = live.value; if (!r || r.done || document.hidden) return; // stalas gyvas tik matomame skirtuke: du vienu metu galėtų užrašyti skirtingą piniginę
  const fast = settings.value.fast;
  if (l) {
    const h = handOf(l);
    if (!h.over) {
      const p = planned(l, h);
      if (h.toAct === r.me) { plan.value = null; if (p) act(options(h).toCall ? (p.kind === 'fold' ? 'fold' : 'call') : 'check'); return; }
      const quick = h.folded[r.me];
      const ms = quick ? 170 : fast || (p && l.moves.length) ? 260 : between(600, 1500) + (h.log.length && h.street ? 300 : 0) + (dealNo.value && !l.moves.length ? dealEnd(l.start, l.variant) * 1000 : 0);
      due = Date.now() + ms; timer = setTimeout(botMove, ms) as unknown as number;
      return;
    }
    const target = alive(h).length > 1 ? 5 : STREET_CARDS[h.street], from = Math.max(boardShown.value, STREET_CARDS[h.log.length ? h.log[h.log.length - 1].street : 0]);
    if (from < target) { timer = setTimeout(() => { boardShown.value = from < 3 ? 3 : from + 1; pump(); }, fast || h.folded[r.me] ? 320 : 950) as unknown as number; return; }
    boardShown.value = target; timer = setTimeout(finish, fast || h.folded[r.me] ? 150 : 700) as unknown as number;
    return;
  }
  if (!finished.value) { timer = setTimeout(newHand, 200) as unknown as number; return; }
  if (leaving.value) { timer = setTimeout(leave, 1200) as unknown as number; return; }
  if (table.value.auto && r.seats[r.me].stack >= (r.mode === 'cash' ? r.bb : 1)) { const ms = fast ? 2200 : 4200; waiting.value = Date.now() + ms; timer = setTimeout(newHand, ms) as unknown as number; }
}
function push(m: Move, expect: number) {
  syncAll(); const l = live.value; if (!l || l.moves.length !== expect) { pump(); return; } // kitas skirtukas jau žengė šį ėjimą
  setActive('pokeris', { ...l, moves: [...l.moves, m] });
  if (m[1] === 'raiseTo' || m[1] === 'call') sfx.chip(); else if (m[1] === 'check') sfx.tap(); else sfx.card();
  pump();
}
function botMove() {
  syncAll(); const l = live.value, r = room.value; if (!l || !r) return; const h = handOf(l); if (h.over || h.toAct === r.me) return pump();
  const c = dealOf(l.ref, h.n, l.variant), i = h.toAct, v = viesa(h, c.board.slice(0, STREET_CARDS[h.street]), r.seen), a = decide(v, c.holes[i], styleOf(r.seats[i].bot!), { next: Math.random });
  if (a.kind === 'raiseTo') { const s = h.bb / 2; a.to = Math.max(v.minRaiseTo!, Math.min(v.maxRaiseTo!, Math.round(a.to! / s) * s)); }
  push(a.to === undefined ? [i, a.kind] : [i, a.kind, a.to], l.moves.length);
}
export function act(kind: ActKind, to?: number) {
  const l = live.value; if (!l || !myTurn.value) return;
  push(to === undefined ? [room.value!.me, kind] : [room.value!.me, kind, to], l.moves.length);
}
export const myOptions = computed(() => (myTurn.value ? options(view.value!.hand) : null));

/** Po atvertimo rodomos laimėjusios rankos ir paskutinio kėlusiojo; kiti pralaimėjusių kortų nerodo. */
function reveal(h: Hand, res: Result): number[] {
  const a = alive(h); if (a.length < 2) return [];
  if (h.log.some((x) => x.allIn) && h.stacks.filter((x, i) => x > 0 && !h.folded[i]).length < 2) return a;
  const win = res.win.flatMap((x, i) => (x ? [i] : [])), last = [...h.log].reverse().find((x) => x.street === 3 && x.raise)?.seat;
  let first = last ?? -1; if (first < 0) for (let k = 1; k <= h.n && first < 0; k++) { const i = (h.button + k) % h.n; if (!h.folded[i]) first = i; }
  return [...new Set([...win, first])];
}
function finish() {
  syncAll(); const l = live.value, r = room.value; if (!l || !r) return;
  const h = handOf(l), c = dealOf(l.ref, h.n, l.variant), res = settle(h, c.holes.map((x) => evalHand(x, c.board))), me = r.me, shown = reveal(h, res), bet = h.put[me] - res.refund[me], net = res.stacks[me] - l.start[me];
  const rec: HandRec = { id: (hands.value[0]?.id ?? 0) + 1, at: Date.now(), ref: l.ref, n: h.n, me, start: l.start, button: l.button, sb: l.sb, bb: l.bb, ante: 0, holes: c.holes, board: c.board, moves: l.moves, seen: r.seen, bots: r.seats.map((s) => s.bot), mode: r.mode, net, win: res.win, shown, ...isOmaha(l.variant) };
  const seats = r.seats.map((s, i) => ({ ...s, stack: res.stacks[i] })), seen = r.seen.map((s, i) => { const t = tally(); if (l.start[i] > 0) count(t, h.log, i, 0); return { hands: s.hands + t.hands, vpip: s.vpip + t.vpip, pfr: s.pfr + t.pfr }; });
  let done: Room['done'], mtt = r.mtt; const field = r.mtt?.n ?? h.n;
  batch(() => {
    if (r.mtt) { // kiti stalai per tą laiką irgi sužaidžia po vieną ranką
      const m = structuredClone(r.mtt.m), ids = r.mtt.ids, was = left(m); ids.forEach((id, i) => { m.players[id].seen = seen[i]; });
      const note = finishRound(m, m.tables.map((t) => (t.ids.includes(0) ? t.ids.map((id) => res.stacks[ids.indexOf(id)]) : botHand(m, t, l.sb, l.bb, { next: Math.random })))); mtt = { ...r.mtt, m, note: { ...note, out: was - left(m) } };
      ids.forEach((id, i) => { seats[i].place = m.players[id].place; }); const p = m.players[0].place; if (p) done = { place: p, prize: prizeOf(r.buyin, r.mtt.n, p) };
    } else if (r.mode === 'sng') { // iškritę tą pačią ranką rikiuojami pagal pradinį steką
      const out = seats.flatMap((s, i) => (s.stack === 0 && !s.place ? [i] : [])).sort((a, b) => l.start[a] - l.start[b]); let left = seats.filter((s) => !s.place).length;
      for (const i of out) seats[i].place = left--;
      if (left === 1) seats.find((s) => !s.place)!.place = 1;
      const p = seats[me].place; if (p) done = { place: p, prize: prizeOf(r.buyin, h.n, p) };
    }
    if (!l.variant) { const t = { ...mine.value }; count(t, h.log, me, net / h.bb); mine.value = t; } // stiliaus statistika – tik Holdem
    hands.value = [rec, ...hands.value].slice(0, 60);
    finished.value = { hand: { ...h, stacks: res.stacks }, cards: c, board: c.board.slice(0, boardShown.value), result: res, shown, live: false };
    room.value = { ...r, seats, seen, hands: r.hands + 1, done, ...(mtt ? { mtt } : {}) };
    setActive('pokeris', null);
    if (r.mode === 'cash' && bet > 0) tableRound({ game: 'pokeris', bet, payout: res.win[me], text: pokeris.show({ n: h.n, me }, c), seed: l.ref, p: { n: h.n, me, ...isOmaha(l.variant) } });
    if (done) closeRound('turnyras', { bet: r.buyin, payout: done.prize, text: [`${done.place}-a vieta iš ${field}`, `place ${done.place} of ${field}`] });
  });
  if (!settings.value.fast) clink(0.12, Math.min(8, 3 + Math.round(Math.log2(1 + res.win.reduce((a, x) => a + x, 0) / h.bb)))); if (net > 0) sfx.win(1 + net / Math.max(1, bet)); else if (net < 0) sfx.lose();
  pump();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncAll(); pump(); });
export function newHand() {
  syncAll(); const r = room.value; if (!r || live.value || r.done) return;
  const stop = stopReason(); if (stop) { toast(stop, 'warn'); return; }
  let { seats, sb, bb, seen, mtt } = r;
  if (r.mode === 'cash') {
    if (seats[r.me].stack < bb) return;
    seats = seats.map((s) => (s.bot && (s.stack < 30 * bb || s.stack > 400 * bb) ? { ...s, stack: 100 * bb } : s)); // botas nusiperka iš naujo
  } else [sb, bb] = LEVELS[levelOf(r.hands)];
  let button = r.button; if (mtt) ({ seats, seen, button, mtt } = place(mtt.m, mtt.n)); do button = (button + 1) % seats.length; while (!seats[button].stack);
  batch(() => {
    room.value = { ...r, seats, seen, button, sb, bb, ...(mtt ? { mtt } : {}) }; finished.value = null; boardShown.value = 0; waiting.value = 0;
    setActive('pokeris', { ref: drawStream().ref, start: seats.map((s) => s.stack), button, sb, bb, moves: [], ...isOmaha(r.variant) } satisfies Live);
  });
  if (settings.value.fast || calm()) { dealNo.value = 0; sfx.card(); } else {
    dealNo.value++; const st = seats.map((s) => s.stack); st.forEach((x, i) => { if (x) for (let k = 0; k < handSize(r.variant); k++) slide(dealAt(button, st, i, k) + FLY * 0.8, i === r.me ? 1 : 0.55); }); turn(dealEnd(st, r.variant)); buzz(8, dealEnd(st, r.variant) + 0.17);
  }
  pump();
}

/* ---------- Atsisėsti ir atsistoti ---------- */
const fill = (n: number, pick?: string[]): Seat[] => { const ids = pick ?? STYLES.map((s) => s.id).sort(() => Math.random() - 0.5); return Array.from({ length: n }, (_, i) => ({ bot: i ? ids[(i - 1) % ids.length] : null, stack: 0 })); };
export function sitCash(n: number, bb: number, buyin: number, variant?: Variant) {
  syncAll(); if (room.value || !toTable(buyin)) return;
  finished.value = null; leaving.value = false;
  room.value = { mode: 'cash', seats: fill(n).map((s) => ({ ...s, stack: s.bot ? 100 * bb : buyin })), me: 0, button: Math.floor(Math.random() * n), sb: bb / 2, bb, hands: 0, buyin, seen: Array.from({ length: n }, () => ({ hands: 0, vpip: 0, pfr: 0 })), ...isOmaha(variant) };
  pump();
}
export function sitSng(n: number, buyin: number, variant?: Variant) {
  syncAll(); if (room.value || !take(buyin)) return;
  finished.value = null; leaving.value = false; setActive('turnyras', { buyin });
  room.value = { mode: 'sng', seats: fill(n).map((s) => ({ ...s, stack: START_CHIPS })), me: 0, button: Math.floor(Math.random() * n), sb: 10, bb: 20, hands: 0, buyin, seen: Array.from({ length: n }, () => ({ hands: 0, vpip: 0, pfr: 0 })), ...isOmaha(variant) };
  pump();
}
/** Žmogaus stalas iš turnyro būsenos: žmogus visada nulinėje vietoje, `button` – vieta prieš kitą dalintoją. */
function place(m: Mtt, n: number) {
  const t = m.tables[tableOf(m, 0)], at = t.ids.indexOf(0), ids = [...t.ids.slice(at), ...t.ids.slice(0, at)], who = ids.map((i) => m.players[i]);
  return { seats: who.map((p): Seat => ({ bot: p.bot, stack: p.stack })), seen: who.map((p) => p.seen), button: (ids.indexOf(t.next) - 1 + ids.length) % ids.length, mtt: { m, n, ids } as Room['mtt'] };
}
export function sitMtt(n: number, buyin: number) {
  syncAll(); if (room.value || !take(buyin)) return;
  finished.value = null; leaving.value = false; setActive('turnyras', { buyin });
  room.value = { mode: 'sng', me: 0, sb: 10, bb: 20, hands: 0, buyin, ...place(create(n, START_CHIPS, { next: Math.random }), n) };
  pump();
}
export function topUp() { const r = room.value; if (!r || r.mode !== 'cash' || live.value) return; const need = 100 * r.bb - r.seats[r.me].stack, x = Math.min(need, balance.value); if (x <= 0 || !toTable(x)) return; room.value = { ...r, buyin: r.buyin + x, seats: r.seats.map((s, i) => (i === r.me ? { ...s, stack: s.stack + x } : s)) }; pump(); }
export function leave() {
  syncAll(); const r = room.value; if (!r) return;
  if (live.value) { leaving.value = !leaving.value; return; }
  clearTimeout(timer);
  if (r.mode === 'cash') fromTable(r.seats[r.me].stack);
  else if (!r.done) closeRound('turnyras', { bet: r.buyin, payout: 0, text: [`turnyras paliktas (${r.mtt ? left(r.mtt.m) : r.seats.filter((s) => !s.place).length} likę)`, `left the tournament (${r.mtt ? left(r.mtt.m) : r.seats.filter((s) => !s.place).length} remaining)`] });
  leaving.value = false; finished.value = null; room.value = null;
}
export const chips = (x: number, r: Pick<Room, 'mode'>) => (r.mode === 'cash' ? crs(x) : Math.round(x).toLocaleString(L('lt-LT', 'en-GB')));
export const STAKES = [1, 2, 10, 50].map((x) => x * UNIT);
