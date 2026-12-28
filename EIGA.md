# Eiga

Atnaujinama po kiekvieno gabalo. Užduotys – šakos `uzduotys` faile `UZDUOTYS.md`.

| Užduotis | Būsena |
|---|---|
| 1. Karkasas, SG1, piniginė, vartai | padaryta |
| 2. „Blyksnis“ I: dice, limbo, mines, crash | padaryta |
| 3. „Blyksnis“ II: plinko, hi-lo, keno, ratas | padaryta |
| 4. „Aksomas“ | padaryta |
| 5. „Ąžuolo stalas“ | padaryta |
| 6. „Skrynios“ | padaryta |
| 7. „Būgnai“ | daroma |
| 8. „Išgalvota lyga“ | nepradėta |
| 9. „Dvikova“ | nepradėta |

## Kaip patikrinta
- `npm test`: 12 iš 12 SG1 vektorių bitas į bitą, SHA-256/HMAC sutikrinta su `node:crypto`, lentelių RTP sutampa su duomenimis.
- `tools/raundas.mjs` palygintas su vadovo Python etalonu: 10 000 iš 10 000 raundų kiekvienam iš 7 išvedimų.
- 46 greitųjų žaidimų nustatymai × 10 mln. raundų (`src/data/rtp.json`).
- Ruletė: 157 laukai, kiekvieno RTP lygiai 36/37. Bakara: tiksli enumeracija 45,8597 / 44,6247 / 9,5156 %, simuliacijos po 10 mln.
- Blackjack: 100 mln. rankų mano varikliu – 99,580 % (±0,035, 3σ). **Užduotyje nurodyta 99,614 % yra šiek tiek per daug:** paleidau `tikrinimas/bj.c` su 4 kitomis sėklomis po 500 mln. rankų ir gavau 99,594 % (±0,008). Programoje įrašyta 99,594 %, ekrane – 99,6 %.
- Pokeris: 26 iš 26 taisyklių atvejų, 6000 iš 6000 rankų porų, visų 2 598 960 penkių kortų rankų kategorijų skaičiai, žetonų suma pastovi per 20 000 atsitiktinių rankų (2–9 žaidėjai) ir 100 000 botų rankų (`node tools/botai.mjs 100000`). Botų VPIP/PFR nuo užsibrėžtų skiriasi ne daugiau kaip 4 proc. punktais.
- Skrynios: svoriai sumuojasi į 1 000 000, RTP 96,000 %. `node tools/skrynios.mjs`: po 1 mln. kiekvienos iš 12 skrynių atidarymų, χ² p nuo 0,13 iki 0,99; dvikovose visos vietos laimi vienodai dažnai (|z| ≤ 2,0).
- `npm run e2e`: vartai visuose puslapiuose, balansas = pradžia − statymai + išmokos, dvigubas paspaudimas, raundas po perkrovimo, du skirtukai, tempas, limitai ir pertrauka.

## Neveikia arba nebaigta
- 4, 6, 7 kiemų puslapių dar nėra, nuorodos į juos neveikia.
- „p95 kadro trukmė su 30 lašų ir 4× lėtinimu“ dar neišmatuota.
- Pokerio rankų analizė apytikslė: varžovų diapazonai spėjami iš jų veiksmų. Mano paties 1 mln. naujų rankų porų nelyginta su nepriklausomu vertintoju.
