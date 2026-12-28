import { batch, computed, signal } from '@preact/signals';
import { persisted, each, syncAll } from './store';
import { FairStream, cleanClient, commit, randomHex } from '../core/sg1';
import type { GameDef, Text } from '../core/game';
import { UNIT, payout as pay } from '../core/units';
import { L, cr } from './i18n';

/* ============ Sėklos ============ */
export interface Revealed { server: string; hash: string; client: string; from: number; to: number; at: number }
interface SeedState { server: string; hash: string; next: string; nextHash: string; client: string; nonce: number; from: number; revealed: Revealed[] }
function freshSeeds(): SeedState {
  const server = randomHex(32), next = randomHex(32);
  return { server, hash: commit(server), next, nextHash: commit(next), client: randomHex(8), nonce: 0, from: 0, revealed: [] };
}
export const seeds = persisted<SeedState>('seeds', freshSeeds(), (s) => commit(s.server) === s.hash && commit(s.next) === s.nextHash && Number.isSafeInteger(s.nonce) && s.nonce >= 0 && s.client !== '');

/** Atskleidžia dabartinę serverio sėklą ir pereina prie kitos, kurios maiša buvo parodyta iš anksto. */
export function rotateSeeds(client?: string): boolean {
  if (Object.keys(active.value).length) return false;
  const s = seeds.value, next = randomHex(32);
  seeds.value = {
    server: s.next, hash: s.nextHash, next, nextHash: commit(next), client: cleanClient(client ?? s.client) || randomHex(8), nonce: 0, from: 0,
    revealed: s.nonce ? [{ server: s.server, hash: s.hash, client: s.client, from: 0, to: s.nonce - 1, at: Date.now() }, ...s.revealed].slice(0, 100) : s.revealed,
  };
  return true;
}
/** Kliento sėklos keitimas visada keičia ir serverio sėklą – kitaip nauja sėkla galiotų jau matytai maišai. */
export function drawStream() {
  const s = seeds.value;
  const ref: SeedRef = { hash: s.hash, client: s.client, nonce: s.nonce };
  seeds.value = { ...s, nonce: s.nonce + 1 };
  return { ref, stream: new FairStream(s.server, ref.client, ref.nonce) };
}
export interface SeedRef { hash: string; client: string; nonce: number }
/** Srautas tęsiamam raundui (pvz., perkrovus puslapį). */
export function streamOf(ref: SeedRef) {
  const s = seeds.value;
  const server = s.hash === ref.hash ? s.server : s.revealed.find((r) => r.hash === ref.hash)?.server;
  return server ? new FairStream(server, ref.client, ref.nonce) : null;
}

/* ============ Piniginė, sesija, statistika ============ */
export const START_BALANCE = 10_000 * UNIT;
export const REFILL_BELOW = 1_000 * UNIT;
export const balance = persisted<number>('balance', START_BALANCE, (b) => Number.isSafeInteger(b) && b >= 0);
/** Kiek kreditų iš viso papildyta nemokamai: su ja balansas visada susiskaičiuoja iki vieneto. */
export const refilled = persisted<number>('papildyta', 0);

export interface GameStat { n: number; wagered: number; returned: number; best: number }
export const stats = persisted<Record<string, GameStat>>('stats', {}, each((x) => x.n >= 0 && x.wagered >= 0 && x.returned >= 0));
/** Vieno kiemo sąskaita: raundai, statymai, rezultatas, teorinis nuostolis ir žaidimo laikas. */
export interface Tab { n: number; w: number; net: number; exp: number; ms: number }
interface Session { by: Record<string, Tab>; start: number; last: number; from: number; added: number; n: number; wagered: number; returned: number; curve: number[] }
const newSession = (): Session => ({ by: {}, start: Date.now(), last: Date.now(), from: balance.value, added: 0, n: 0, wagered: 0, returned: 0, curve: [0] });
export const session = persisted<Session>('session', newSession(), (s) => each((x) => x.n >= 0)(s.by));
/** Tos pačios sąskaitos nuo pat pradžių. */
export const ledger = persisted<Record<string, Tab>>('mat', {}, each((x) => x.n >= 0));
/** Kiekvienos dienos sąskaita, paskutinės 14 dienų: iš jos „Šiandien“ ir „Ši savaitė“. */
export const days = persisted<Record<string, Record<string, Tab>>>('dienos', {}, each((x) => Object.values(x).every((t: any) => t?.n >= 0 && t.ms >= 0)));
export const dayKey = (d = new Date()) => d.toLocaleDateString('sv');
const bumpDay = (y: string, d: Partial<Tab>) => { const k = dayKey(), all = days.value; days.value = { ...Object.fromEntries(Object.entries(all).sort().slice(-14)), [k]: bump(all[k] ?? {}, y, d) }; };
const YARD_OF = (g: string) => g === 'pokeris' || g === 'turnyras' ? 'stalas' : g.startsWith('dv-') ? 'dvikova' : g.startsWith('skryni') ? 'skrynios' : g === 'automatas' ? 'bugnai' : g === 'rungtynes' ? 'lyga' : ['blackjack', 'rulete', 'bakara'].includes(g) ? 'aksomas' : 'blyksnis';
const USUAL: Record<string, number> = { blackjack: 0.99594, rulete: 36 / 37, bakara: 0.989, skrynia: 0.96, 'skryniu-dvikova': 0.96, automatas: 0.96, rungtynes: 0.95 };
const theory = (g: string) => (YARD_OF(g) === 'stalas' || YARD_OF(g) === 'dvikova' ? 1 : USUAL[g] ?? 0.99);
const bump = (t: Record<string, Tab>, y: string, d: Partial<Tab>) => { const a = t[y] ?? { n: 0, w: 0, net: 0, exp: 0, ms: 0 }; return { ...t, [y]: { n: a.n + (d.n ?? 0), w: a.w + (d.w ?? 0), net: a.net + (d.net ?? 0), exp: a.exp + (d.exp ?? 0), ms: a.ms + (d.ms ?? 0) } }; };
export const endSession = () => { session.value = newSession(); };
if (Date.now() - session.value.last > 30 * 60_000) session.value = newSession();
/** Kiek kreditų jau įdėta į dar nebaigtą pokerio ranką (kituose žaidimuose statymas nurašomas iškart). */
export const inPot = signal<() => number>(() => 0);
export const sessionNet = computed(() => session.value.returned - session.value.wagered - inPot.value());

export interface Rec {
  id: number; game: string; at: number; bet: number; payout: number; text: Text;
  seed?: SeedRef; p?: unknown;
  /** Teorinė grąža šiam raundui; istorijoje nesaugoma. */ th?: number;
}
export const history = persisted<Rec[]>('history', [], each((x) => x.id > 0 && x.text && x.game));
const nextId = () => (history.value[0]?.id ?? 0) + 1;

/* ============ Limitai ir pertrauka ============ */
export interface Limits { loss: number | null; minutes: number | null; maxBet: number | null; remind: number }
interface LimitState { now: Limits; pending: { v: Limits; at: number } | null; breakUntil: number; day: string; dayLoss: number; dayMs: number }
const today = () => dayKey();
export const limits = persisted<LimitState>('limits', {
  now: { loss: null, minutes: null, maxBet: null, remind: 30 }, pending: null, breakUntil: 0, day: today(), dayLoss: 0, dayMs: 0,
});
export const now = signal(Date.now());
export const onBreak = computed(() => limits.value.breakUntil > now.value);

function rollDay() {
  const l = limits.value;
  let n = l;
  if (l.pending && l.pending.at <= Date.now()) n = { ...n, now: l.pending.v, pending: null };
  if (l.day !== today()) n = { ...n, day: today(), dayLoss: 0, dayMs: 0 };
  if (n !== l) limits.value = n;
}
rollDay();

const tighter = (a: number | null, b: number | null) => (a === null ? b === null : b === null || a <= b);
/** Griežtesnis limitas galioja iškart, švelnesnis – tik po 24 valandų. */
export function setLimits(v: Limits): 'now' | 'later' {
  const c = limits.value.now;
  if (tighter(v.loss, c.loss) && tighter(v.minutes, c.minutes) && tighter(v.maxBet, c.maxBet)) {
    limits.value = { ...limits.value, now: v, pending: null };
    return 'now';
  }
  const strict = (a: number | null, b: number | null) => (tighter(a, b) ? a : b);
  limits.value = {
    ...limits.value,
    now: { loss: strict(v.loss, c.loss), minutes: strict(v.minutes, c.minutes), maxBet: strict(v.maxBet, c.maxBet), remind: v.remind },
    pending: { v, at: Date.now() + 24 * 3600_000 },
  };
  return 'later';
}
/** Laukiantis švelnesnis limitas atšaukiamas iškart: griežtesnis lieka. */
export const keepLimits = () => { limits.value = { ...limits.value, pending: null }; };
export function takeBreak(ms: number) {
  limits.value = { ...limits.value, breakUntil: Math.max(limits.value.breakUntil, Date.now() + ms) };
}

let lastTick = Date.now(), lastRound = 0; // laikas skaičiuojamas tik žaidžiant: minutę po paskutinio raundo
export const remindAt = signal(0);
if (typeof window !== 'undefined') setInterval(() => {
  const t = Date.now(), d = Math.min(t - lastTick, 5000);
  lastTick = t; now.value = t;
  rollDay();
  if (document.visibilityState === 'visible' && !onBreak.value) {
    limits.value = { ...limits.value, dayMs: limits.value.dayMs + d };
    const y = document.documentElement.dataset.yard, play = !!y && y !== 'index' && t - lastRound < 60_000;
    session.value = { ...session.value, last: t, ...(play ? { by: bump(session.value.by, y, { ms: d }) } : {}) };
    if (play) { ledger.value = bump(ledger.value, y, { ms: d }); bumpDay(y, { ms: d }); }
  }
}, 1000);

/* ============ Pranešimai ============ */
export interface Toast { id: number; text: string; kind: 'info' | 'warn' }
export const toasts = signal<Toast[]>([]);
export function toast(text: string, kind: Toast['kind'] = 'info') {
  if (toasts.value.some((t) => t.text === text)) return;
  const id = Math.random();
  toasts.value = [...toasts.value.slice(-2), { id, text, kind }];
  setTimeout(() => (toasts.value = toasts.value.filter((t) => t.id !== id)), 4200);
}

/** Pertrauka arba dienos laiko limitas: naujų raundų pradėti negalima. */
export function stopReason(): string | null {
  rollDay();
  const l = limits.value;
  if (l.breakUntil > Date.now()) return L('Dabar tavo pertrauka. Statymai išjungti.', 'You are on a break. Betting is off.');
  if (l.now.minutes !== null && l.dayMs >= l.now.minutes * 60_000) return L('Pasiektas šios dienos laiko limitas.', "Today's time limit is reached.");
  return null;
}
export function blockReason(amount: number): string | null {
  const stop = stopReason(); if (stop) return stop;
  const l = limits.value;
  if (l.now.maxBet !== null && amount > l.now.maxBet) return L(`Tavo statymo limitas – ${cr(l.now.maxBet)}.`, `Your bet limit is ${cr(l.now.maxBet)}.`);
  if (l.now.loss !== null && l.dayLoss + amount > l.now.loss) return L('Šis statymas viršytų dienos pralaimėjimo limitą.', 'This bet would exceed your daily loss limit.');
  if (!(amount > 0)) return L('Įvesk statymą.', 'Enter a bet.');
  if (amount > balance.value) return L('Neužtenka kreditų. Juos nemokamai papildysi paspaudęs balansą.', 'Not enough credits. Tap your balance for a free top-up.');
  return null;
}

/**
 * Tempas: atsakymas greitas, bet kitas raundas – ne anksčiau kaip po nustatyto laiko.
 * Greitieji 1 s, automatai 2,5 s, ruletė ir bakara 5 s.
 */
export const readyAt = signal(0);
export const gapMs = signal(1000);
export function begin(amount: number, gap = 1000): boolean {
  if (Date.now() < readyAt.value) return false; // per ankstyvas arba dvigubas paspaudimas
  if (!take(amount)) return false;
  gapMs.value = gap; readyAt.value = Date.now() + gap;
  return true;
}

/** Nuskaito kreditus (be tempo ribos – papildomiems to paties raundo statymams). */
export function take(amount: number): boolean {
  syncAll();
  if (!Number.isSafeInteger(amount)) amount = Math.floor(amount);
  const r = blockReason(amount);
  if (r) { toast(r, 'warn'); return false; }
  batch(() => {
    balance.value -= amount;
    session.value = { ...session.value, wagered: session.value.wagered + amount };
    limits.value = { ...limits.value, dayLoss: limits.value.dayLoss + amount };
  });
  return true;
}
/** Grąžina kreditus be raundo įrašo (atšauktas statymas). */
export function giveBack(amount: number) {
  batch(() => {
    balance.value += amount;
    session.value = { ...session.value, wagered: session.value.wagered - amount };
    limits.value = { ...limits.value, dayLoss: limits.value.dayLoss - amount };
  });
}
/** Užbaigia raundą: išmoka, statistika, istorija. */
export function settle({ th, ...r }: Omit<Rec, 'id' | 'at'>, count = true, credit = true) {
  const payout = r.payout, y = YARD_OF(r.game), d = { n: 1, w: r.bet, net: payout - r.bet, exp: r.bet * (1 - (th ?? theory(r.game))) }; lastRound = Date.now();
  batch(() => {
    if (credit) balance.value += payout;
    const s = session.value;
    const net = s.returned + payout - s.wagered;
    const curve = s.curve.length >= 240 ? [...s.curve.filter((_, i) => i % 2 === 0), net] : [...s.curve, net];
    ledger.value = bump(ledger.value, y, d); bumpDay(y, d);
    session.value = { ...s, by: bump(s.by, y, d), returned: s.returned + payout, n: s.n + 1, last: Date.now(), curve };
    limits.value = { ...limits.value, dayLoss: limits.value.dayLoss - payout };
    if (count) {
      const g = stats.value[r.game] ?? { n: 0, wagered: 0, returned: 0, best: 0 };
      stats.value = { ...stats.value, [r.game]: { n: g.n + 1, wagered: g.wagered + r.bet, returned: g.returned + payout, best: Math.max(g.best, r.bet ? payout / r.bet : 0) } };
    }
    history.value = [{ ...r, payout, id: nextId(), at: Date.now() }, ...history.value].slice(0, 300);
  });
}
/** Pokerio stalas: kreditai pernešami prie stalo ir atgal (tai ne statymas). Riboms tikrinama visa suma, nes tiek galima pralaimėti. */
export function toTable(amount: number): boolean {
  syncAll(); const r = blockReason(amount); if (r) { toast(r, 'warn'); return false; }
  balance.value -= amount; return true;
}
export const fromTable = (amount: number) => { syncAll(); balance.value += amount; };
/** Prie stalo sužaista ranka: kreditai jau prie stalo, todėl keičiasi tik statistika ir limitai. */
export function tableRound(r: Omit<Rec, 'id' | 'at'>) {
  batch(() => {
    session.value = { ...session.value, wagered: session.value.wagered + r.bet };
    limits.value = { ...limits.value, dayLoss: limits.value.dayLoss + r.bet };
    settle(r, true, false);
  });
}
export function refill() {
  syncAll(); if (balance.value >= REFILL_BELOW) return;
  refilled.value += START_BALANCE - balance.value;
  session.value = { ...session.value, added: session.value.added + START_BALANCE - balance.value };
  balance.value = START_BALANCE;
}

/** Kuriuose žaidimuose pirmo karto eilutė jau parodyta. */
export const firstSeen = persisted<Record<string, 1>>('pirmas', {});

/* ============ Raundai ============ */
/**
 * Jau nulemti, bet dar animuojami raundai. Uždarius ar perkrovus puslapį jie užbaigiami pagal tą patį rezultatą.
 * Įrašas šalinamas prieš išmokant, todėl du skirtukai to paties raundo dukart neišmokės.
 */
type Pend = Omit<Rec, 'id' | 'at'> & { due: number };
const pending = persisted<Record<string, Pend>>('pending', {}, each((x) => x.game && x.text && x.bet >= 0 && x.payout >= 0 && x.due));
/** Raundas dar rodomas: priminimas palaukia, kol jis baigsis. */
export const midRound = computed(() => Object.keys(pending.value).length > 0 || !!active.value.crash || !!active.value.pokeris);
export const reminding = signal(false);
function claim(key: string) {
  if (document.hidden) { document.addEventListener('visibilitychange', () => claim(key), { once: true }); return; } // piniginę keičia tik matomas skirtukas
  syncAll();
  const r = pending.value[key];
  if (!r) return;
  const { [key]: _, ...rest } = pending.value;
  pending.value = rest;
  const { due: _d, ...rec } = r;
  settle(rec);
}
for (const [k, r] of Object.entries(pending.value)) setTimeout(() => claim(k), Math.max(0, r.due - Date.now()));

export interface Played<O> { o: O; mult: number; payout: number; net: number; finish(): void }
/** Momentinis raundas: baigtis nulemta iškart, kreditai įskaitomi pasibaigus animacijai (`show` ms atsarga). */
export function play<P, O>(def: GameDef<P, O>, p: P, bet: number, gap = 1000, show = 8000, draw = drawStream): Played<O> | null {
  if (!begin(bet, gap)) return null;
  return resolve(def, p, bet, show, draw);
}
/** Raundas jau nuskaičius statymą (kelių lašų serijai). */
export function resolve<P, O>(def: GameDef<P, O>, p: P, bet: number, show = 8000, draw = drawStream): Played<O> {
  const { ref, stream } = draw();
  const o = def.play(stream, p), mult = def.mult(p, o), payout = def.pay ? def.pay(p, o) : pay(bet, mult);
  const key = ref.hash.slice(0, 8) + ref.nonce;
  pending.value = { ...pending.value, [key]: { game: def.id, bet, payout, text: def.show(p, o), seed: ref, p, th: def.rtp(p), due: Date.now() + show } };
  return { o, mult, payout, net: payout - bet, finish: () => claim(key) };
}

/** Pradėti, bet nebaigti raundai (minos, hi-lo, blackjack…), išliekantys perkrovus puslapį. */
export const active = persisted<Record<string, any>>('active', {}, each((x) => x.ref?.hash || x.buyin));
export function setActive(game: string, v: unknown | null) {
  if (v === null) { const { [game]: _, ...rest } = active.value; active.value = rest; }
  else active.value = { ...active.value, [game]: v };
}

export const profile = persisted('profile', { name: L('Svečias', 'Guest') + ' ' + (1000 + Math.floor(Math.random() * 9000)), adult: false });
export const settings = persisted('settings', { sound: false, vibro: true, volume: 0.5, theme: 'day' as 'day' | 'night', fast: false });

/** Uždaro pradėtą raundą ir išmoka. Jei jį jau uždarė kitas skirtukas – nieko nedaro. */
export function closeRound(game: string, r: Omit<Rec, 'id' | 'at' | 'game'>): boolean {
  syncAll();
  if (!active.value[game]) return false;
  setActive(game, null);
  settle({ ...r, game });
  return true;
}
