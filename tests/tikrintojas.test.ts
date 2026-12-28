import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { expect, test } from 'vitest';
import { GAMES } from '../src/core/registry';
import { FairStream, commit, randomHex } from '../src/core/sg1';
import { payout as pay, UNIT } from '../src/core/units';
import { verifierTables } from '../src/core/export';
import { act, basic, legal, settleBj, shoe, start } from '../src/core/games/blackjack';
import { hiloChain, hiloOption, hiloWins } from '../src/core/games/quick';
import { DUELS, jointSeed } from '../src/core/games/dvikovos';
import { CHESTS } from '../src/core/games/chests';

/** Tikrintojo kodas paleidžiamas atskirame kontekste: jis gauna tik naršyklės įrankius. */
const html = readFileSync('tools/tikrintojas/tikrintojas.html', 'utf8'), code = html.split('<script>')[1].split('</script>')[0];
const el = (): any => ({ textContent: JSON.stringify(verifierTables()), append() {}, classList: { add() {} } });
const box: any = vm.createContext({ document: { getElementById: el, createElement: el, documentElement: {} }, crypto: webcrypto, TextEncoder, BigInt, console });
vm.runInContext(code + ';globalThis.tikrinti = tikrinti; globalThis.Srautas = Srautas; globalThis.Kalade = Kalade; globalThis.minuDaugiklis = minuDaugiklis;', box);
const plain = (x: unknown) => JSON.parse(JSON.stringify(x));

test('tikrintojas nenaudoja nei tinklo, nei programos kodo', () => {
  expect(html).not.toMatch(/\bimport\s*[({'"]|\bimport .* from|<script[^>]+src=|<link|https?:\/\/|fetch\(|XMLHttp|WebSocket/);
});

test('tikrintojas: 12 vadovo vektorių', async () => {
  const V = JSON.parse(readFileSync('tests/vektoriai/sg1-vektoriai.json', 'utf8')); expect(V.length).toBe(12);
  for (const v of V) {
    const s = new box.Srautas(v.serverSeed, v.clientSeed, v.nonce); for (const f of v.floats) expect(await s.u()).toBe(+f);
    const at = (game: string, params: object) => box.tikrinti({ game, params, serverSeed: v.serverSeed, hash: v.commit, clientSeed: v.clientSeed, nonce: v.nonce });
    expect((await at('dice', { mode: 'under', a: 5000, b: 0 })).o.x).toBe(Math.round(v.dice * 100)); const c = await at('crash', { target: 2 }); expect(c.o.point).toBe(v.limbo_crash); expect(c.gerai).toBe(true);
    expect(plain((await at('mines', { mines: 3, open: 0 })).o.field)).toEqual(v.mines_3); expect(plain((await at('keno', { picks: [1], risk: 'low' })).o.draw)).toEqual(v.keno_draw);
    expect(plain((await at('hilo', { steps: v.hilo_cards.length - 1 })).o.cards)).toEqual(v.hilo_cards);
    for (const n of [8, 12, 16]) expect((await at('plinko', { rows: n, risk: 'low' })).o.bin).toBe(v.plinko_bin[n]); for (const n of [10, 30, 50]) expect((await at('wheel', { n, risk: 'low' })).o.i).toBe(v.wheel_index[n]);
  }
});

const R = (n: number) => Math.floor(Math.random() * n), same = async (r: any, o: unknown, key = r.game) => { const x = await box.tikrinti(r); expect(x.gerai, `${key} ${JSON.stringify(r)} → ${x.moka}`).toBe(true); expect(plain(x.o), key).toMatchObject(plain(o) as object); return x; };
const keep = (game: string, o: any) => (game === 'automatas' ? { steps: o.steps.map((s: any) => ({ grid: s.grid, gain: s.gain })), total: o.total } : game === 'rungtynes' ? { seq: o.seq, end: o.end } : game === 'bakara' ? { player: o.player, banker: o.banker, winner: o.winner } : game === 'dv-turnyras' ? { place: o.place } : game.startsWith('dv-') ? (({ score: _, ...x }) => x)(o) : o);
test('tikrintojas: visų žaidimų visi nustatymai, bent po 20 atsitiktinių raundų', async () => {
  for (const g of GAMES) for (const c of g.configs) for (let k = 0; k < (g.id === 'automatas' ? +(process.env.SUKIMU ?? 150) : Math.max(3, Math.ceil(24 / g.configs.length))); k++) {
    if (g.id === 'blackjack' || g.id === 'hilo') continue;
    const secrets = g.id.startsWith('dv-') ? [randomHex(32), randomHex(32)] : undefined, server = secrets ? jointSeed(secrets) : randomHex(32), client = 'klientas ė' + k, nonce = R(5000);
    const p: any = JSON.parse(JSON.stringify(c.p)), unit = 1 + R(50 * UNIT); let bet = unit;
    if (g.id === 'rulete' || g.id === 'bakara') { for (const b in p.bets) p.bets[b] *= unit; bet = (Object.values(p.bets) as number[]).reduce((a, b) => a + b, 0); } if (g.id === 'dv-katilas') { p.stakes = p.stakes.map((x: number) => x * unit); bet = p.stakes[0]; } if (g.id === 'dv-turnyras') p.fee = unit;
    const o = g.play(new FairStream(server, client, nonce), p), payout = g.dealOnly ? 0 : g.pay ? g.pay(p, o) : pay(bet, g.mult(p, o));
    await same({ game: g.id, params: p, serverSeed: server, hash: commit(server), clientSeed: client, nonce, bet, payout, secrets }, keep(g.id, o), g.id + ' ' + c.key);
  }
}, 120_000);

test('tikrintojas: minos, aitvaras, aukštyn žemyn ir blackjack su tikrais ėjimais', async () => {
  for (let k = 0; k < 400; k++) {
    const server = randomHex(32), base = { serverSeed: server, hash: commit(server), clientSeed: 'k', nonce: k }, st = () => new FairStream(server, 'k', k), bet = 1 + R(90 * UNIT);
    { const s = st(), cards = [Math.floor(s.next() * 52)], wins: number[] = [], guesses: string[] = []; let dead = false; for (let i = 0; i < 6 && !dead; i++) { const g = (['hi', 'lo', 'skip'] as const)[R(3)], cur = cards[cards.length - 1] % 13, n = Math.floor(s.next() * 52); cards.push(n); guesses.push(g); if (g === 'skip') continue; if (hiloWins(cur, g, n % 13)) wins.push(hiloOption(cur, g).win); else dead = true; }
      await same({ game: 'hilo', params: { steps: guesses.length, policy: 'likely', guesses }, ...base, bet, payout: dead ? 0 : pay(bet, hiloChain(wins)) }, { cards }); }
    { const draw = shoe(st()), s = start(draw), actions: any[] = [], go = (a: any) => { actions.push(a); act(s, a, draw); }; if (s.phase === 'insurance') go(R(2) ? 'insure' : 'noinsure'); while (s.phase === 'play') { const c = legal(s), a = basic(s.hands[s.at].cards, s.dealer[0], c); go(c.includes('split') ? 'split' : R(4) ? a : c[R(c.length)]); }
      await same({ game: 'blackjack', params: { actions, base: bet }, ...base, bet: 1, payout: pay(bet, settleBj(s).back) }, { dealer: s.dealer, hands: s.hands.map((h) => ({ cards: h.cards })) }); }
    if (k < 60) { const routes = [0, 1].map(() => { const a = [...Array(25).keys()].sort(() => Math.random() - 0.5); return a.slice(0, 10); }), o = DUELS.minos(st(), { routes }); await same({ game: 'dv-minos', params: { routes }, ...base, bet, payout: o.win < 0 ? bet : o.win ? 0 : 2 * bet }, { win: o.win }); }
  }
}, 120_000);

test('tikrintojas pastebi pakeistą sėklą, išmoką ir numerį', async () => {
  const r = { game: 'mines', params: { mines: 3, open: 2, tiles: [0, 1], hit: -1 }, serverSeed: '0'.repeat(64), hash: commit('0'.repeat(64)), clientSeed: 'klientas', nonce: 0, bet: 100000, payout: 128571 };
  const ok = await box.tikrinti({ ...r, payout: (await box.tikrinti(r)).moka }); expect(ok.gerai).toBe(true);
  for (const bad of [{ payout: ok.moka + 1 }, { serverSeed: '1' + '0'.repeat(63) }, { params: { ...r.params, tiles: [14, 1] } }, { params: { ...r.params, hit: 3 }, payout: 0 }]) expect((await box.tikrinti({ ...r, payout: ok.moka, ...bad })).gerai, JSON.stringify(bad)).toBe(false);
  await expect(box.tikrinti({ ...r, game: 'kitas' })).rejects.toThrow(); expect(CHESTS.length).toBe(12);
});
