/** Įrankio tools/raundas.mjs išvestis: rezultatas iš tų pačių funkcijų, kurias naudoja sąsaja. */
import { FairStream } from './sg1';
import { Hmac } from './sha256';
import { crashFrom, diceHit, diceMult, minesField, minesMult, wheelSectors, cardOf, HILO_MAX } from './games/quick';
import { plinko } from './games/plinko';
import { keno } from './games/keno';
import { blackjack, settleBj, outcome } from './games/blackjack';
import { roulette, SPOTS } from './games/roulette';
import { run, type Params } from './games/sportas';
import { ONE, SLOTS } from './games/slots';
import { baccarat } from './games/baccarat';
import { CHESTS, battleResult, chestById, skrynia, skryniuDvikova } from './games/chests';
import { DV_GAMES, jointSeed } from './games/dvikovos';

import type { GameDef } from './game';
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
  blackjack: { help: 'actions[] iš hit|stand|double|split|insure|noinsure; be jo žaidžiama bazine strategija. multiplier – visa išmoka pradinio statymo dalimis, staked – kiek iš viso pastatyta, net = multiplier − staked; RTP nuo pradinio statymo = 1 + vidutinis net', run: (r, i) => {
    const s = blackjack.play(r, { actions: i.actions }), x = settleBj(s);
    return { player: s.hands.map((h) => h.cards), dealer: s.dealer, outcomes: s.hands.map((h) => outcome(s, h)), bets: s.hands.map((h) => h.bet), finished: s.phase === 'done', staked: x.staked, multiplier: x.back, net: x.back - x.staked }; } },
  rulete: { help: 'bets { laukas: suma }: ' + 'n0–n36, s1-2 (du), t1 t012 t023 (trys), q1 q0 (keturi), x1 (šeši), d1–d3, c1–c3, red black even odd low high', run: (r, i) => {
    for (const k in i.bets) need(SPOTS[k] && i.bets[k] > 0, 'nežinomas laukas ' + k); const o = roulette.play(r, i as any); return { number: o.number, multiplier: i.bets ? roulette.mult(i as any, o) : 0 }; } },
  skrynia: { help: 'chest: ' + CHESTS.map((c) => c.id).join(' | '), run: (r, i) => { const c = CHESTS.find((x) => x.id === i.chest); need(c, 'nežinoma skrynia'); const o = skrynia.play(r, i as any), it = c!.items[o.item]; return { index: o.item, item: it.name[0], value: it.value / 1e4, multiplier: it.value / c!.price }; } },
  'skryniu-dvikova': { help: 'chests[] (1–10), n 2–4, mode most|least', run: (r, i) => { need(i.chests?.length >= 1 && i.chests.length <= 10 && i.n >= 2 && i.n <= 4 && ['most', 'least'].includes(i.mode), 'blogi parametrai'); i.chests.forEach((c: string) => need(chestById(c), 'nežinoma skrynia')); const o = skryniuDvikova.play(r, i as any), x = battleResult(i as any, o); return { draws: o.draws, sums: x.sums.map((v) => v / 1e4), winners: x.win, payouts: x.pays.map((v) => v / 1e4), multiplier: skryniuDvikova.mult(i as any, o) }; } },
  rungtynes: { help: 'm: {"s":"f","h":1.55,"a":1.1} (parametrai iš matematika.json, lyga.poros), nonce – rungtynių numeris', run: (r, i) => { need(i.m && 'fkt'.includes((i.m as { s: string }).s), 'reikia m'); const c = run(r, i.m as Params); return { x: c.end[0], y: c.end[1], w: c.end[2], seq: c.seq }; } },
  automatas: { help: 'slot: ' + SLOTS.map((s) => s.id).join(' | ') + '; steps[].grid – langeliai stulpeliais iš viršaus žemyn (simbolių numeriai kaip matematika.json)', run: (r, i) => { const s = SLOTS.find((x) => x.id === i.slot); need(s, 'nežinomas automatas'); const o = s!.spin(r); return { steps: o.steps.map((x) => ({ kind: x.kind, grid: x.grid, gain: x.gain / ONE, ...(x.values ? { values: x.values.map((v) => v / ONE) } : {}) })), ...(o.star === undefined ? {} : { star: o.star }), capped: o.capped, multiplier: o.total / ONE }; } },
  bakara: { help: 'bets { player, banker, tie: suma }', run: (r, i) => { const o = baccarat.play(r, i as any); return { player: o.player, banker: o.banker, playerTotal: o.pt, bankerTotal: o.bt, winner: o.winner, multiplier: i.bets ? baccarat.mult(i as any, o) : 0 }; } },
};
for (const g of DV_GAMES) TOOLS[g.id] = { help: ({ 'dv-katilas': 'stakes[] – visų įnašai, pirmas – žaidėjo', 'dv-lenktynes': 'n 2–6', 'dv-turnyras': 'n 4|8|16, game moneta|kauliukai|kortos, fee – įnašas vienetais', 'dv-minos': 'routes[2][10] – maršrutai (nebūtina)' } as Record<string, string>)[g.id] ?? 'be parametrų', run: (r, i) => { const d = g as GameDef, p = { ...d.configs[0].p, ...i }, o = d.play(r, p); return { ...o, multiplier: d.mult(p, o) }; } };
/** Dvikovose vietoj serverSeed galima duoti secrets[] – dalyvių slaptus skaičius. */
const joint = (i: In): In => (i.secrets ? { ...i, serverSeed: jointSeed(i.secrets) } : i);

export function round(game: string, input: In) {
  const t = TOOLS[game]; need(t, 'nežinomas žaidimas: ' + game);
  input = joint(input); return t.run(new FairStream(input.serverSeed, input.clientSeed, input.nonce ?? 0), input);
}
export function batch(game: string, input: In, from: number, count: number, out: (line: string) => void) {
  const t = TOOLS[game]; need(t, 'nežinomas žaidimas: ' + game);
  input = joint(input); const s = new FairStream(new Hmac(input.serverSeed), input.clientSeed, from);
  for (let n = from; n < from + count; n++) { s.reset(input.clientSeed, n); out(JSON.stringify({ nonce: n, ...t.run(s, input) })); }
}
