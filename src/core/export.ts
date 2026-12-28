import { RTP_GAMES } from './registry';
import { PLINKO, KENO } from './games/tables';
import { RISKS, ROWS, plinkoRtp } from './games/plinko';
import { kenoRtp } from './games/keno';
import { STRATEGY } from './games/blackjack';
import { SPOTS, WHEEL_ORDER } from './games/roulette';
import { CHESTS, chestRtp } from './games/chests';
import { bacExact } from './games/baccarat';
import { SECTORS, minesMult, wheel, wheelSectors } from './games/quick';

/** Visos išmokų lentelės ir teoriniai RTP – dist/matematika.json. */
export function mathExport() {
  return {
    protokolas: 'SG1',
    vienetai: '1 kreditas = 10000 vienetų, išmoka = floor(statymas × daugiklis)',
    rtp: Object.fromEntries(RTP_GAMES.map((g) => [g.id, Object.fromEntries(g.configs.map((c) => [c.key, g.rtp(c.p)]))])),
    dice: { daugiklis: 'floor4(0.99/p)', baigtys: 10000 },
    limbo: { rezultatas: 'min(1e6, max(1, floor(99/(1-u0))/100))', tikimybe: '0.99/m' },
    crash: { rezultatas: 'kaip limbo', kreive: 'e^(0.00006·ms), nukirsta iki 2 skaitmenų' },
    hilo: { daugiklis: 'floor4(0.99·∏(13/laiminčių rangų))' },
    mines: { langeliai: 25, daugikliai: Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i + 1, Array.from({ length: 24 - i }, (_, k) => minesMult(i + 1, k + 1))])) },
    plinko: Object.fromEntries(ROWS.flatMap((r) => RISKS.map((k) => [`${r}_${k}`, { mult: PLINKO[`${r}_${k}`], rtp: plinkoRtp(r, k) }]))),
    keno: Object.fromEntries(Object.entries(KENO).map(([k, mult]) => [k, { mult, rtp: kenoRtp(+k.split('_')[0], k.split('_')[1] as 'low') }])),
    wheel: Object.fromEntries(SECTORS.flatMap((n) => RISKS.map((risk) => [`${n}_${risk}`, { sektoriai: wheelSectors(n, risk), rtp: wheel.rtp({ n, risk }) }]))),
    blackjack: { kalades: 6, taisykles: 'S17, 3:2, DAS, iki 4 rankų, tūzai kartą po 1 kortą, peek, draudimas 2:1', strategija: STRATEGY, stulpeliai: '2,3,4,5,6,7,8,9,10,A; H imti, S stovėti, D dubliuoti (kitaip imti), d dubliuoti (kitaip stovėti), P skaidyti' },
    rulete: { ratas: WHEEL_ORDER, laukai: Object.fromEntries(Object.values(SPOTS).map((s) => [s.id, { skaiciai: s.nums, daugiklis: 36 / s.nums.length }])) },
    skrynios: { traukimas: 'x = floor(u0 · 1000000); radinys – pirmas, kurio sukauptas svoris > x', skrynios: Object.fromEntries(CHESTS.map((c) => [c.id, { kaina: c.price / 1e4, rtp: chestRtp(c), radiniai: c.items.map((i) => ({ vardas: i.name[0], verte: i.value / 1e4, svoris: i.weight })) }])),
      dvikova: 'skaičiai imami skrynia po skrynios, dalyvis po dalyvio; laimi didžiausia (most) arba mažiausia (least) suma ir gauna visų radinių vertę; lygiosiomis dalijama po lygiai, nedalus 0,0001 kredito – mažesnio numerio dalyviui' },
    bakara: { kalades: 8, tikimybes: bacExact(), daugikliai: { player: 2, banker: 1.95, tie: 9, lygiosiomis: 1 } },
  };
}
