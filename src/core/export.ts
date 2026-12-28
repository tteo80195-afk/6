import { RTP_GAMES } from './registry';
import { PLINKO, KENO } from './games/tables';
import { RISKS, ROWS, plinkoRtp } from './games/plinko';
import { kenoRtp } from './games/keno';
import { STRATEGY } from './games/blackjack';
import { SPOTS, WHEEL_ORDER } from './games/roulette';
import { CHESTS, chestRtp } from './games/chests';
import { LINES, ONE, SLOTS } from './games/slots';
import { DEMO, DEMO_SEED } from './premijos';
import { TEAMS, paramsOf } from '../lyga/teams';
import { MARGIN, type Sport } from './games/sportas';
import { CUP_PAYS } from './games/dvikovos';
import { bacExact } from './games/baccarat';
import { SECTORS, minesMult, wheel, wheelSectors } from './games/quick';

/** Lentelės savarankiškam tikrintojui (dist/tikrintojas.html): tik skaičiai ir pavadinimai, jokio kodo. Išmokos – 1/10 000 statymo. */
export function verifierTables() {
  const EXTRA = ['laukinis', 'skliaida', 'laukinisIrSkliaida', 'skliaidosIsmokos', 'nemokami', 'daugiausiaSukimu', 'daugiklisNemokamuose', 'ribos', 'korys', 'reikia', 'kartojimai', 'naujoKorioTikimybe', 'vertes', 'verciuSvoriai', 'pilnaLentyna'];
  return {
    plinko: PLINKO, keno: KENO, wheel: Object.fromEntries(SECTORS.flatMap((n) => RISKS.map((k) => [`${n}_${k}`, wheelSectors(n, k)]))),
    rulete: Object.fromEntries(Object.values(SPOTS).map((s) => [s.id, s.nums])),
    skrynios: Object.fromEntries(CHESTS.map((c) => [c.id, { vardas: c.name, kaina: c.price, radiniai: c.items.map((i) => ({ vardas: i.name, verte: i.value, svoris: i.weight })) }])),
    linijos: LINES, automatai: Object.fromEntries(SLOTS.map((s) => [s.id, { vardas: s.name, stulpeliai: s.cols, eiles: s.rows, riba: s.cap, simboliai: s.syms, juostos: s.reels, ismokos: s.pays, ...Object.fromEntries(EXTRA.filter((k) => k in s.extra).map((k) => [k, s.extra[k]])) }])),
    prizai: CUP_PAYS,
  };
}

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
    automatai: { vienetai: 'išmokos nurodytos viso statymo dalimis (1 = ×1); linijų išmoka – už vieną liniją; masyvo indeksas – vienodų kiekis, krentančiuose – ribų eilės numeris', stabdys: 'floor(u · juostos ilgis); matomi langeliai (stabdys + eilė) mod ilgis, iš viršaus žemyn; juostoje – simbolių numeriai',
      zaidimai: Object.fromEntries(SLOTS.map((s) => [s.id, { vardas: s.name[0], stulpeliai: s.cols, eiles: s.rows, rtp: s.rtp, rtpTikslus: s.exact, premija: { kas: s.bonus.name[0], tikimybe: s.bonus.p, vienasIs: 1 / s.bonus.p, tikslu: s.bonus.exact, pavyzdys: { serverSeed: DEMO_SEED, clientSeed: s.id, nonce: DEMO[s.id] } }, riba: s.cap / ONE, simboliai: s.syms.map((x) => x[0]), juostos: s.reels, ismokos: Object.fromEntries(Object.entries(s.pays).map(([k, v]) => [k, v.map((x) => x / ONE)])), ...s.extra, ...Object.fromEntries(['skliaidosIsmokos', 'vertes'].flatMap((k) => (s.extra[k] ? [[k, (s.extra[k] as number[]).map((x) => x / ONE)]] : []))), ...(s.extra.pilnaLentyna ? { pilnaLentyna: (s.extra.pilnaLentyna as number) / ONE } : {}) }])) },
    lyga: { koeficientas: `floor2(${MARGIN} / p), nuo 1.01 iki 1000; p – tiksli tikimybė iš likusios eigos skirstinio`, atsiemimas: 'floor(statymas · koeficientas · p dabar)', seklos: 'kiekvienos rungtynės turi savo sėklą: HMAC(sėkla, "klientas:rungtynių nr.:blokas")',
      futbolas: 'laikas t = 0; kol t < 1: t -= ln(1-u)/λ, įvartis minutę floor(90t)+1; pirma namų, paskui svečių komanda', krepsinis: 'atakos pakaitomis nuo namų komandos; u lyginamas su sukauptomis 0/1/2/3 taškų tikimybėmis; po lygiųjų – pratęsimai po 9 atakas kiekvienai', tenisas: 'taškas: u < tikimybė, kad jį laimi pirmasis žaidėjas (jo padavimas – h, varžovo padavimas – 1-a); padavimas nuo pirmojo, keičiasi kas geimą ir per visą mačą; setas iki 6, 6:6 – pratęsimas iki 7; iš 3 setų',
      poros: Object.fromEntries((['f', 'k', 't'] as Sport[]).map((s) => [s, Object.fromEntries(TEAMS[s].flatMap((h, i) => TEAMS[s].flatMap((a, j) => (i === j ? [] : [[`${h.name}–${a.name}`, paramsOf(s, i, j)]]))))])) },
    dvikovos: { sekla: 'serverSeed = SHA256(s_1|s_2|…) hex, eilė pagal vietą; clientSeed – kambario kodas; nonce – raundas', namuDalis: 0, minos: { langeliai: 25, minos: 5, marsrutas: 10 }, lenktynes: { distancija: 40, yris: '1 + floor(6u)' }, prizai: CUP_PAYS },
    bakara: { kalades: 8, tikimybes: bacExact(), daugikliai: { player: 2, banker: 1.95, tie: 9, lygiosiomis: 1 } },
  };
}
