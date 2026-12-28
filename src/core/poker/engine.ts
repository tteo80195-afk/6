/** Vienos rankos variklis: No-limit Texas Hold'em arba Pot-limit Omaha. Tik taisyklės: kortų nežino, sumos – sveikieji skaičiai. */
export type Variant = 'holdem' | 'omaha';
export type ActKind = 'fold' | 'check' | 'call' | 'raiseTo';
export interface Action { seat: number; kind: ActKind; to?: number }
export interface Log extends Action { street: number; paid: number; allIn: boolean; raise: boolean }
export interface Setup { stacks: number[]; button: number; sb: number; bb: number; ante?: number; /** Nenurodyta – Holdem. */ variant?: Variant }
export interface Options { seat: number; toCall: number; minRaiseTo: number | null; maxRaiseTo: number | null }
export interface Hand {
  n: number; button: number; sb: number; bb: number; ante: number; start: number[];
  stacks: number[]; put: number[]; bet: number[]; folded: boolean[];
  /** Statymo lygis, kurį žaidėjas matė paskutinį kartą veikdamas šiame rate (null – dar neveikė). */
  seen: (number | null)[];
  street: number; cur: number; full: number; toAct: number; over: boolean; log: Log[]; sbSeat: number; bbSeat: number;
  /** Yra tik Omahoje: pakėlimą riboja bankas. */ variant?: 'omaha';
}
export const STREET_CARDS = [0, 3, 4, 5];

/** Vietos su 0 žetonų rankoje nedalyvauja. */
export function deal(s: Setup): Hand {
  const n = s.stacks.length, live = s.stacks.map((x) => x > 0), next = (i: number) => { do i = (i + 1) % n; while (!live[i]); return i; };
  if (live.filter(Boolean).length < 2) throw new Error('reikia bent dviejų žaidėjų');
  const two = live.filter(Boolean).length === 2, sbSeat = two && live[s.button] ? s.button : next(s.button), bbSeat = next(sbSeat);
  const h: Hand = {
    n, button: s.button, sb: s.sb, bb: s.bb, ante: s.ante ?? 0, start: [...s.stacks], stacks: [...s.stacks], put: Array(n).fill(0), bet: Array(n).fill(0),
    folded: live.map((x) => !x), seen: Array(n).fill(null), street: 0, cur: s.bb, full: s.bb, toAct: -1, over: false, log: [], sbSeat, bbSeat, ...(s.variant === 'omaha' ? { variant: 'omaha' as const } : {}),
  };
  for (let i = 0; i < n; i++) if (live[i]) pay(h, i, h.ante);
  h.bet[sbSeat] = pay(h, sbSeat, s.sb); h.bet[bbSeat] = pay(h, bbSeat, s.bb);
  advance(h, bbSeat);
  return h;
}
function pay(h: Hand, i: number, x: number) { x = Math.min(x, h.stacks[i]); h.stacks[i] -= x; h.put[i] += x; return x; }
export const alive = (h: Hand) => h.folded.flatMap((f, i) => (f ? [] : [i]));

function needs(h: Hand, i: number): boolean {
  if (h.folded[i] || !h.stacks[i]) return false;
  let rivals = false, top = 0;
  for (let j = 0; j < h.n; j++) if (j !== i && !h.folded[j]) { if (h.stacks[j]) rivals = true; if (h.bet[j] > top) top = h.bet[j]; }
  if (h.bet[i] < h.cur) return rivals || h.bet[i] < top;
  return rivals && h.seen[i] === null;
}
function advance(h: Hand, from: number) {
  for (;;) {
    if (alive(h).length === 1) { h.over = true; h.toAct = -1; return; }
    for (let k = 1; k <= h.n; k++) { const i = (from + k) % h.n; if (needs(h, i)) { h.toAct = i; return; } }
    if (h.street === 3) { h.over = true; h.toAct = -1; return; }
    h.street++; h.bet.fill(0); h.seen.fill(null); h.cur = 0; h.full = h.bb; from = h.button;
  }
}
/** Banko riba: iki statymo lygio, prie kurio pridėtas visas bankas po atsakymo. Blindai 50/100, pirmas keliantis: 100 + (150 + 100) = 350. */
export const potCap = (h: Hand) => h.cur + h.put.reduce((a, b) => a + b, 0) + h.cur - h.bet[h.toAct];
export function options(h: Hand): Options {
  const i = h.toAct, all = h.bet[i] + h.stacks[i], top = h.variant ? Math.min(all, potCap(h)) : all, owed = h.cur - h.bet[i];
  const rivals = h.stacks.some((x, j) => j !== i && x > 0 && !h.folded[j]), open = h.seen[i] === null || h.cur - h.seen[i]! >= h.full;
  const can = rivals && open && top > h.cur;
  return { seat: i, toCall: Math.min(owed, h.stacks[i]), minRaiseTo: can ? Math.min(top, h.cur + h.full) : null, maxRaiseTo: can ? top : null };
}
/** Atlieka veiksmą (keičia ranką vietoje). Neleistinas veiksmas – klaida, ranka lieka nepakeista. */
export function apply(h: Hand, a: Action): Hand {
  if (h.over) throw new Error('ranka baigta');
  if (a.seat !== h.toAct) throw new Error('ne ta eilė: laukta ' + h.toAct);
  const i = a.seat, o = options(h); let paid = 0, raise = false;
  if (a.kind === 'fold') h.folded[i] = true;
  else if (a.kind === 'check') { if (o.toCall > 0) throw new Error('negalima check'); }
  else if (a.kind === 'call') { if (o.toCall <= 0) throw new Error('nėra į ką atsakyti'); paid = pay(h, i, o.toCall); h.bet[i] += paid; }
  else if (a.kind === 'raiseTo') {
    const to = a.to;
    if (!Number.isSafeInteger(to) || o.minRaiseTo === null || to! < o.minRaiseTo || to! > o.maxRaiseTo!) throw new Error('neleistinas pakėlimas');
    paid = pay(h, i, to! - h.bet[i]); h.bet[i] = to!; raise = true;
    if (to! - h.cur >= h.full) h.full = to! - h.cur; // tik pilnas pakėlimas keičia mažiausią kitą
    h.cur = to!;
  } else throw new Error('nežinomas veiksmas: ' + a.kind);
  h.seen[i] = h.cur;
  h.log.push({ ...a, street: h.street, paid, allIn: h.stacks[i] === 0, raise });
  advance(h, i);
  return h;
}

export interface Pot { amount: number; eligible: number[] }
/** Neatsakytos dalies grąžinimas ir bankai pagal įnašų lygius. */
export function pots(h: Hand): { pots: Pot[]; refund: number[] } {
  const put = [...h.put], refund = Array<number>(h.n).fill(0), order = [...put].sort((a, b) => b - a), extra = order[0] - order[1];
  if (extra > 0) { const i = put.indexOf(order[0]); refund[i] = extra; put[i] -= extra; }
  const live = alive(h), levels = [...new Set(live.map((i) => put[i]))].sort((a, b) => a - b), out: Pot[] = [];
  let prev = 0;
  for (const lv of levels) {
    let amount = 0; for (const p of put) amount += Math.max(0, Math.min(p, lv) - prev);
    if (amount) out.push({ amount, eligible: live.filter((i) => put[i] >= lv) });
    prev = lv;
  }
  const rest = put.reduce((s, p) => s + Math.max(0, p - prev), 0);
  if (rest && out.length) out[out.length - 1].amount += rest;
  return { pots: out, refund };
}
export interface Result { pots: (Pot & { winners: number[]; share: number[] })[]; refund: number[]; win: number[]; stacks: number[] }
/** scores[i] – vietos i rankos įvertis (nereikalingas, jei visi kiti numetė). */
export function settle(h: Hand, scores: readonly number[]): Result {
  const p = pots(h), win = Array<number>(h.n).fill(0);
  const list = p.pots.map((pot) => {
    const best = pot.eligible.length === 1 ? 0 : Math.max(...pot.eligible.map((i) => scores[i])), share = Array<number>(h.n).fill(0);
    const winners = pot.eligible.length === 1 ? pot.eligible : pot.eligible.filter((i) => scores[i] === best), each = Math.floor(pot.amount / winners.length);
    let odd = pot.amount - each * winners.length;
    for (let k = 1; k <= h.n; k++) { const i = (h.button + k) % h.n; if (!winners.includes(i)) continue; share[i] = each + (odd > 0 ? 1 : 0); if (odd > 0) odd--; win[i] += share[i]; }
    return { ...pot, winners, share };
  });
  return { pots: list, refund: p.refund, win, stacks: h.stacks.map((s, i) => s + p.refund[i] + win[i]) };
}
