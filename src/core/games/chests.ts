import { define, type Text } from '../game';
import type { Rng } from '../sg1';
import { UNIT } from '../units';

/** Radinys: piešinys, spalvos, vardas, vertė (vienetais) ir svoris iš 1 000 000. */
export interface Item { g: string; p: string; name: Text; value: number; weight: number; tier: number }
export interface Chest { id: string; name: Text; price: number; kind: Text; g: string; p: string; body: [string, string, string]; items: Item[] }
export const TOTAL = 1_000_000;

type Shape = { kind: Text; w: number[]; m: number[] };
/** Keturi svyravimų tipai. Pirmo (dažniausio) radinio vertė išvedama taip, kad skrynios RTP būtų 96 %. */
const SHAPES: Record<string, Shape> = {
  a: { kind: ['ramūs svyravimai', 'gentle swings'], w: [360000, 270000, 190000, 110000, 55000, 14000, 1000], m: [0, 0.6, 1, 1.6, 3, 10, 60] },
  b: { kind: ['vidutiniai svyravimai', 'medium swings'], w: [450000, 250000, 160000, 90000, 40000, 9000, 1000], m: [0, 0.4, 0.8, 1.8, 4.4, 18, 100] },
  c: { kind: ['dideli svyravimai', 'large swings'], w: [560000, 250000, 120000, 55000, 13000, 1900, 100], m: [0, 0.5, 0.9, 3, 12, 70, 800] },
  d: { kind: ['labai dideli svyravimai', 'very large swings'], w: [600000, 280000, 95000, 20000, 4500, 480, 20], m: [0, 0.4, 1.2, 8, 40, 250, 4000] },
};
type Row = [g: string, p: string, lt: string, en: string];
function chest(id: string, lt: string, en: string, credits: number, shape: string, body: [string, string, string], rows: Row[]): Chest {
  const s = SHAPES[shape], price = credits * UNIT, w = [...s.w], v = s.m.map((x) => Math.round(price * x)), goal = 0.96 * TOTAL * price;
  const rest = () => goal - w.reduce((t, x, i) => (i ? t + x * v[i] : t), 0);
  v[0] = Math.floor(rest() / w[0] / 100) * 100; // apvali 0,01 kredito vertė…
  const lack = goal - w.reduce((t, x, i) => t + x * v[i], 0), move = Math.round(lack / (v[1] - v[0])); w[0] -= move; w[1] += move; // …o likutį padengia svoris
  const items = rows.map(([g, p, a, b], i) => ({ g, p, name: [a, b] as Text, value: v[i], weight: w[i], tier: i < 2 ? 0 : i - 1 }));
  const top = rows[rows.length - 1];
  return { id, name: [lt, en], price, kind: s.kind, g: top[0], p: top[1], body, items };
}
export const CHESTS: Chest[] = [
  chest('pajuris', 'Pajūrio dėžutė', 'Seaside Box', 1, 'a', ['#3f8fae', '#1f556f', '#e9dfc8'], [['kriaukle', 'kaulas', 'Balta kriauklė', 'White shell'], ['kriaukle', 'rozine', 'Rausva kriauklė', 'Pink shell'], ['butelis', 'miskas', 'Butelis su laiveliu', 'Ship in a bottle'], ['gintaras', 'gintaro', 'Gintaro lašas', 'Amber drop'], ['zibintas', 'jura', 'Žvejo žibintas', 'Fisherman’s lantern'], ['sage', 'jura', 'Bangų sagė', 'Wave brooch'], ['gintaras', 'raudona', 'Raudonas gintaras su skruzde', 'Red amber with an ant']]),
  chest('mociute', 'Močiutės skrynelė', 'Grandma’s Chest', 2, 'a', ['#b0553f', '#6d2a1c', '#e8b45a'], [['saga', 'kaulas', 'Kaulinė saga', 'Bone button'], ['rite', 'raudona', 'Raudonų siūlų ritė', 'Spool of red thread'], ['puodelis', 'jura', 'Mėlynas puodelis', 'Blue cup'], ['zvake', 'gintaro', 'Žvakidė su ąsele', 'Chamber candlestick'], ['medalionas', 'sidabras', 'Sidabrinis medalionas', 'Silver locket'], ['ziedas', 'rozine', 'Sužadėtuvių žiedas', 'Engagement ring'], ['dezute', 'violetine', 'Grojanti dėžutė', 'Music box']]),
  chest('miskas', 'Miško slėptuvė', 'Forest Cache', 3, 'b', ['#4a7a46', '#24452a', '#c9a15a'], [['gile', 'medis', 'Ruda gilė', 'Brown acorn'], ['grybas', 'medis', 'Baravykas', 'Porcini'], ['plunksna', 'miskas', 'Žalia plunksna', 'Green feather'], ['grybas', 'raudona', 'Raudonoji musmirė', 'Red toadstool'], ['kaukas', 'medis', 'Medinė pelėda', 'Wooden owl'], ['drugys', 'violetine', 'Violetinis drugys', 'Violet moth'], ['gile', 'auksas', 'Auksinė gilė', 'Golden acorn']]),
  chest('laikrodis', 'Laikrodininko stalčius', 'Watchmaker’s Drawer', 5, 'b', ['#7b5a3c', '#412a17', '#d9b36a'], [['vinis', 'anglis', 'Plieninė vinis', 'Steel nail'], ['raktas', 'varis', 'Varinis raktelis', 'Copper key'], ['smelis', 'medis', 'Smėlio laikrodis', 'Hourglass'], ['laikrodis', 'varis', 'Varinis laikrodis', 'Copper watch'], ['laikrodis', 'sidabras', 'Sidabrinis laikrodis', 'Silver watch'], ['paukstis', 'varis', 'Prisukamas strazdas', 'Wind-up thrush'], ['laikrodis', 'auksas', 'Auksinis chronometras', 'Golden chronometer']]),
  chest('zaislai', 'Žaislų dėžė', 'Toy Box', 8, 'c', ['#d95d4a', '#8c2d22', '#f6d060'], [['saga', 'raudona', 'Raudona saga', 'Red button'], ['batukas', 'medis', 'Lėlės batukas', 'Doll’s boot'], ['arkliukas', 'medis', 'Supamas arkliukas', 'Rocking horse'], ['arkliukas', 'violetine', 'Dažytas arkliukas', 'Painted horse'], ['kaukas', 'raudona', 'Mechaninė pelėda', 'Clockwork owl'], ['paukstis', 'jura', 'Giedantis paukštis', 'Singing bird'], ['arkliukas', 'auksas', 'Auksinis žirgelis', 'Golden horse']]),
  chest('teatras', 'Teatro dėžė', 'Theatre Trunk', 10, 'b', ['#8a2f4c', '#4b1226', '#e8a92c'], [['zvake', 'kaulas', 'Rampos žvakė', 'Footlight candle'], ['plunksna', 'raudona', 'Skrybėlės plunksna', 'Hat feather'], ['batukas', 'raudona', 'Aktorės batelis', 'Actress’s shoe'], ['kauke', 'kaulas', 'Balta kaukė', 'White mask'], ['kauke', 'violetine', 'Karnavalo kaukė', 'Carnival mask'], ['karuna', 'varis', 'Butaforinė karūna', 'Prop crown'], ['kauke', 'auksas', 'Auksinė kaukė', 'Golden mask']]),
  chest('svyturys', 'Švyturio sandėlis', 'Lighthouse Store', 15, 'b', ['#cfd9e4', '#8393ab', '#c9402f'], [['vinis', 'varis', 'Laivo vinis', 'Ship nail'], ['zibintas', 'anglis', 'Aprūkęs žibintas', 'Sooty lantern'], ['kompasas', 'varis', 'Varinis kompasas', 'Copper compass'], ['ziuronas', 'medis', 'Kapitono žiūronas', 'Captain’s spyglass'], ['varpas', 'varis', 'Rūko varpas', 'Fog bell'], ['svyturys', 'raudona', 'Švyturio modelis', 'Lighthouse model'], ['kompasas', 'auksas', 'Auksinis kompasas', 'Golden compass']]),
  chest('pauksciai', 'Paukščių dirbtuvė', 'Bird Workshop', 25, 'c', ['#2f8f86', '#12504b', '#e9dfc8'], [['plunksna', 'kaulas', 'Balta plunksna', 'White feather'], ['kiausinis', 'jura', 'Mėlynas kiaušinis', 'Blue egg'], ['paukstis', 'medis', 'Medinis kėkštas', 'Wooden jay'], ['paukstis', 'miskas', 'Žaliasis čiulbuonis', 'Green warbler'], ['kaukas', 'sidabras', 'Sidabrinė pelėda', 'Silver owl'], ['kiausinis', 'raudona', 'Prisukamas kiaušinis', 'Clockwork egg'], ['paukstis', 'auksas', 'Auksinis paukštis', 'Golden bird']]),
  chest('observatorija', 'Observatorijos spinta', 'Observatory Cabinet', 50, 'c', ['#3a3f8f', '#1a1d52', '#b9c6d8'], [['zemelapis', 'kaulas', 'Žvaigždžių lapas', 'Star sheet'], ['smelis', 'sidabras', 'Tikslus smėlio laikrodis', 'Precise hourglass'], ['ziuronas', 'varis', 'Kišeninis žiūronas', 'Pocket telescope'], ['gaublys', 'jura', 'Žemės gaublys', 'Earth globe'], ['gaublys', 'violetine', 'Dangaus gaublys', 'Celestial globe'], ['ziuronas', 'auksas', 'Astronomo žiūronas', 'Astronomer’s telescope'], ['kristalas', 'ledas', 'Meteorito kristalas', 'Meteorite crystal']]),
  chest('akmenys', 'Akmenų kolekcija', 'Stone Collection', 100, 'c', ['#566179', '#2a3246', '#76c6e8'], [['kristalas', 'anglis', 'Tamsus kvarcas', 'Dark quartz'], ['kristalas', 'kaulas', 'Pieninis kvarcas', 'Milky quartz'], ['kristalas', 'miskas', 'Žalias berilas', 'Green beryl'], ['gintaras', 'miskas', 'Žalsvas gintaras', 'Green amber'], ['kristalas', 'violetine', 'Ametistas', 'Amethyst'], ['ziedas', 'sidabras', 'Žiedas su topazu', 'Topaz ring'], ['kristalas', 'raudona', 'Ugninis rubinas', 'Fire ruby']]),
  chest('karunos', 'Karūnų kambarys', 'Crown Room', 250, 'd', ['#7a4bb8', '#3b2170', '#ffe29a'], [['saga', 'auksas', 'Paauksuota saga', 'Gilded button'], ['raktas', 'sidabras', 'Rūmų raktas', 'Palace key'], ['medalionas', 'auksas', 'Auksinis medalionas', 'Golden locket'], ['zirgas', 'kaulas', 'Kaulinis žirgas', 'Bone knight'], ['karuna', 'sidabras', 'Sidabrinė karūna', 'Silver crown'], ['karuna', 'violetine', 'Karalienės karūna', 'Queen’s crown'], ['karuna', 'auksas', 'Pirmoji karūna', 'First crown']]),
  chest('skliautas', 'Paskutinis skliautas', 'Last Vault', 500, 'd', ['#262d42', '#0d111d', '#ef9a1e'], [['raktas', 'anglis', 'Juodas raktas', 'Black key'], ['zvake', 'anglis', 'Skliauto žvakė', 'Vault candle'], ['zirgas', 'anglis', 'Juodas žirgas', 'Black knight'], ['kiausinis', 'violetine', 'Violetinis kiaušinis', 'Violet egg'], ['sage', 'raudona', 'Rubininė sagė', 'Ruby brooch'], ['dezute', 'auksas', 'Auksinė skrynelė', 'Golden casket'], ['kiausinis', 'auksas', 'Prisukamas pasaulis', 'Clockwork world']]),
];
export const chestById = (id: string) => CHESTS.find((c) => c.id === id)!;
export const chestRtp = (c: Chest) => c.items.reduce((s, x) => s + x.weight * x.value, 0) / TOTAL / c.price;
const CUM = new Map(CHESTS.map((c) => { let n = 0; return [c.id, c.items.map((x) => (n += x.weight))] as const; }));
/** Radinio numeris iš vieno skaičiaus: floor(u · 1 000 000) pagal sukauptus svorius. */
export function drawItem(c: Chest, u: number) { const x = Math.floor(u * TOTAL), w = CUM.get(c.id)!; let i = 0; while (x >= w[i]) i++; return i; }

export const skrynia = define<{ chest: string }, { item: number }>({
  id: 'skrynia', name: ['Skrynia', 'Chest'],
  play: (r, p) => ({ item: drawItem(chestById(p.chest), r.next()) }),
  mult: (p, o) => { const c = chestById(p.chest); return c.items[o.item].value / c.price; },
  pay: (p, o) => chestById(p.chest).items[o.item].value,
  rtp: (p) => chestRtp(chestById(p.chest)),
  configs: CHESTS.map((c) => ({ key: c.id, label: c.name, p: { chest: c.id } })),
  show: (p, o) => { const c = chestById(p.chest), i = c.items[o.item]; return [`${c.name[0]}: ${i.name[0]}, vertė ${i.value / UNIT}`, `${c.name[1]}: ${i.name[1]}, worth ${i.value / UNIT}`]; },
});

export type BattleMode = 'most' | 'least';
export interface BattleP { chests: string[]; n: number; mode: BattleMode }
/** draws[raundas][dalyvis] – radinio numeris. Skaičiai imami raundas po raundo, dalyvis po dalyvio. */
export interface BattleO { draws: number[][] }
export function battleResult(p: BattleP, o: BattleO) {
  const sums = Array<number>(p.n).fill(0); o.draws.forEach((row, r) => row.forEach((i, j) => (sums[j] += chestById(p.chests[r]).items[i].value)));
  const pot = sums.reduce((a, b) => a + b, 0), best = p.mode === 'most' ? Math.max(...sums) : Math.min(...sums), win = sums.flatMap((s, j) => (s === best ? [j] : []));
  // Lygiosios: bankas dalijamas po lygiai, nedalus vienetas – anksčiau sėdinčiam
  const each = Math.floor(pot / win.length), odd = pot - each * win.length, pays = sums.map((_, j) => { const k = win.indexOf(j); return k < 0 ? 0 : each + (k < odd ? 1 : 0); });
  return { sums, pot, win, pays };
}
export const battleCost = (p: BattleP) => p.chests.reduce((s, c) => s + chestById(c).price, 0);
export const skryniuDvikova = define<BattleP, BattleO>({
  id: 'skryniu-dvikova', name: ['Skrynių dvikova', 'Chest battle'],
  play: (r: Rng, p) => ({ draws: p.chests.map((c) => Array.from({ length: p.n }, () => drawItem(chestById(c), r.next()))) }),
  mult: (p, o) => battleResult(p, o).pays[0] / battleCost(p),
  pay: (p, o) => battleResult(p, o).pays[0],
  // Visi dalyviai lygiaverčiai, todėl kiekvieno tikėtina išmoka – vieno dalyvio skrynių vertė
  rtp: (p) => p.chests.reduce((s, c) => s + chestRtp(chestById(c)) * chestById(c).price, 0) / battleCost(p),
  configs: [
    { key: '2-1', label: ['2 dalyviai, 1 skrynia', '2 players, 1 chest'], p: { chests: ['pajuris'], n: 2, mode: 'most' } },
    { key: '3-5', label: ['3 dalyviai, 5 skrynios', '3 players, 5 chests'], p: { chests: ['miskas', 'miskas', 'laikrodis', 'laikrodis', 'teatras'], n: 3, mode: 'most' } },
    { key: '4-10', label: ['4 dalyviai, 10 skrynių, mažiausia suma', '4 players, 10 chests, lowest total'], p: { chests: Array(10).fill('mociute'), n: 4, mode: 'least' } },
  ],
  show: (p, o) => { const x = battleResult(p, o), s = x.sums.map((v) => v / UNIT).join(' / '); return [`sumos ${s}, laimi ${x.win.map((w) => (w ? 'botas ' + w : 'tu')).join(', ')}`, `totals ${s}, winner ${x.win.map((w) => (w ? 'bot ' + w : 'you')).join(', ')}`]; },
});
