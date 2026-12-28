import { GAMES } from './registry';
import { PLINKO, KENO } from './games/tables';
import { RISKS, ROWS, plinkoRtp } from './games/plinko';
import { kenoRtp } from './games/keno';
import { SECTORS, minesMult, wheel, wheelSectors } from './games/quick';

/** Visos išmokų lentelės ir teoriniai RTP – dist/matematika.json. */
export function mathExport() {
  return {
    protokolas: 'SG1',
    vienetai: '1 kreditas = 10000 vienetų, išmoka = floor(statymas × daugiklis)',
    rtp: Object.fromEntries(GAMES.map((g) => [g.id, Object.fromEntries(g.configs.map((c) => [c.key, g.rtp(c.p)]))])),
    dice: { daugiklis: 'floor4(0.99/p)', baigtys: 10000 },
    limbo: { rezultatas: 'min(1e6, max(1, floor(99/(1-u0))/100))', tikimybe: '0.99/m' },
    crash: { rezultatas: 'kaip limbo', kreive: 'e^(0.00006·ms), nukirsta iki 2 skaitmenų' },
    hilo: { daugiklis: 'floor4(0.99·∏(13/laiminčių rangų))' },
    mines: { langeliai: 25, daugikliai: Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i + 1, Array.from({ length: 24 - i }, (_, k) => minesMult(i + 1, k + 1))])) },
    plinko: Object.fromEntries(ROWS.flatMap((r) => RISKS.map((k) => [`${r}_${k}`, { mult: PLINKO[`${r}_${k}`], rtp: plinkoRtp(r, k) }]))),
    keno: Object.fromEntries(Object.entries(KENO).map(([k, mult]) => [k, { mult, rtp: kenoRtp(+k.split('_')[0], k.split('_')[1] as 'low') }])),
    wheel: Object.fromEntries(SECTORS.flatMap((n) => RISKS.map((risk) => [`${n}_${risk}`, { sektoriai: wheelSectors(n, risk), rtp: wheel.rtp({ n, risk }) }]))),
  };
}
