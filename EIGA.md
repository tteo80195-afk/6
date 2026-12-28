# Eiga

Atnaujinama po kiekvieno gabalo. Užduotys – šakos `uzduotys` faile `UZDUOTYS.md`.

| Užduotis | Būsena |
|---|---|
| 1. Karkasas, SG1, piniginė, vartai | padaryta |
| 2. „Blyksnis“ I: dice, limbo, mines, crash | padaryta |
| 3. „Blyksnis“ II: plinko, hi-lo, keno, ratas | padaryta |
| 4. „Aksomas“ | daroma |
| 5. „Ąžuolo stalas“ | nepradėta |
| 6. „Skrynios“ | nepradėta |
| 7. „Būgnai“ | nepradėta |
| 8. „Išgalvota lyga“ | nepradėta |
| 9. „Dvikova“ | nepradėta |

## Kaip patikrinta
- `npm test`: 12 iš 12 SG1 vektorių bitas į bitą, SHA-256/HMAC sutikrinta su `node:crypto`, lentelių RTP sutampa su duomenimis.
- `tools/raundas.mjs` palygintas su vadovo Python etalonu: 10 000 iš 10 000 raundų kiekvienam iš 7 išvedimų.
- 46 greitųjų žaidimų nustatymai × 10 mln. raundų (`src/data/rtp.json`).
- `npm run e2e`: vartai visuose puslapiuose, balansas = pradžia − statymai + išmokos, dvigubas paspaudimas, raundas po perkrovimo, du skirtukai, tempas, limitai ir pertrauka.

## Neveikia arba nebaigta
- 2–7 kiemų puslapių dar nėra, nuorodos į juos neveikia.
- „p95 kadro trukmė su 30 lašų ir 4× lėtinimu“ dar neišmatuota.
