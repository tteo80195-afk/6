import { expect, test } from 'vitest';
import { diceMult, hiloChain, minesMult, wheelSectors } from '../src/core/games/quick';
import { plinkoTable } from '../src/core/games/plinko';
import { kenoTable } from '../src/core/games/keno';
import { CHESTS } from '../src/core/games/chests';
import { slotById } from '../src/core/games/slots';
import { cupPrizes } from '../src/core/games/dvikovos';
import { bacPays } from '../src/core/games/baccarat';
import { costOf } from '../src/core/games/bjtren';
import { spotPays } from '../src/core/games/roulette';

(globalThis as any).localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} }; (globalThis as any).window ??= globalThis; (globalThis as any).addEventListener ??= () => {}; (globalThis as any).document ??= { documentElement: { dataset: {} }, addEventListener() {} }; (globalThis as any).location ??= { hash: '' };
const { FIRST } = await import('../src/ui/first');
/** Kiekvieno pavyzdžio skaičiai suskaičiuojami iš tikrų išmokų lentelių. */
const n = (x: number) => { const v = Math.round(x * 1e4) / 1e4; return [v, v % 1 ? v.toFixed(Math.max(2, String(v).split('.')[1].length)) : String(v)][1] as string; };
const slot = (id: string, a: [number, number], b: [number, number]) => { const s = slotById(id); return [s.pays[a[0]][a[1]], s.pays[b[0]][b[1]]].map((x) => (x * 10) / 1e4); };
const sea = CHESTS[0].items.map((x) => x.value / 1e4);
const WANT: Record<string, number[]> = {
  'blyksnis/crash': [15], 'blyksnis/dice': [10 * diceMult({ mode: 'under', a: 4950, b: 0 })], 'blyksnis/mines': [10 * minesMult(3, 2)], 'blyksnis/plinko': [10 * plinkoTable(12, 'medium')[6], 10 * plinkoTable(12, 'medium')[0]], 'blyksnis/limbo': [20],
  'blyksnis/hilo': [10 * hiloChain([8])], 'blyksnis/keno': [10 * kenoTable(3, 'low')[2], 10 * kenoTable(3, 'low')[3]], 'blyksnis/wheel': [10 * wheelSectors(10, 'low')[2]], 'aksomas/blackjack': [20, 25], 'aksomas/rulete': [10 * spotPays('n17', 17), 10 * spotPays('red', 1)],
  'aksomas/treniruoklis': [Math.round(costOf('h16', 4, 'hit') * 1e4) / 100], 'aksomas/bakara': [10 * bacPays('banker', 'banker'), 10 * bacPays('player', 'player'), 10 * bacPays('tie', 'tie')], skrynios: [sea[2], sea[0]], 'skrynios/dvikova': [sea[3], sea[1], sea[3] + sea[1]],
  'bugnai/gintaras': slot('gintaras', [0, 3], [5, 5]), 'bugnai/svente': slot('svente', [5, 3], [5, 5]), 'bugnai/kalve': slot('kalve', [0, 0], [7, 0]), 'bugnai/turgus': slot('turgus', [0, 0], [6, 0]), 'bugnai/koriai': slot('koriai', [0, 3], [5, 5]), 'bugnai/observatorija': slot('observatorija', [0, 3], [7, 5]),
  lyga: [21], 'dvikova/turnyras': cupPrizes(8, 500_000).map((x) => x / 1e4),
};
test('pirmo karto eilutės trumpos, pavyzdžių skaičiai tikri', () => {
  expect(Object.keys(FIRST).length).toBe(30);
  for (const [k, [tip, rule, ex]] of Object.entries(FIRST)) {
    for (const x of tip) expect(x.length, k + ': ' + x).toBeLessThanOrEqual(60); for (const x of [...rule, ...ex]) expect(x.length, x).toBeLessThanOrEqual(110);
    const lt = ex[0].replace(/ (?=\d{3}\b)/g, ''), en = ex[1].replace(/(\d),(\d{3})/g, '$1$2');
    for (const v of WANT[k] ?? []) { expect(lt.split(/[^\d,]+/).map((s) => s.replace(/,$/, '')), k + ' LT').toContain(n(v).replace('.', ',')); expect(en.split(/[^\d.]+/).map((s) => s.replace(/\.$/, '')), k + ' EN').toContain(n(v)); }
  }
});
