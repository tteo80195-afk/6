# Blackjack, ruletė, bakara

## Blackjack: 6 kaladės, S17, DAS, skaidymas iki 4 rankų, tūzai vieną kartą po 1 kortą, peek, 3:2, be pasidavimo
Nepriklausoma C simuliacija (`tikrinimas/bj.c`, 2 mlrd. rankų): **99,593 % ± 0,008 nuo pradinio statymo**; nuo visų pastatytų kreditų 99,640 %. (Ankstesnis 99,614 % iš 100 mln. rankų buvo paklaidos krašte; pastebėjo Code.) Sąsajoje rodyti „99,6 % žaidžiant bazine strategija“, ne be išlygos.

Bazinė strategija (stulpelis – dalytojo korta; H imti, S stovėti, D dubliuoti (jei negalima – imti), Ds dubliuoti (jei negalima – stovėti), P skaidyti):

| Ranka | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | A |
|---|---|---|---|---|---|---|---|---|---|---|
| 5–8 | H | H | H | H | H | H | H | H | H | H |
| 9 | H | D | D | D | D | H | H | H | H | H |
| 10 | D | D | D | D | D | D | D | D | H | H |
| 11 | D | D | D | D | D | D | D | D | D | H |
| 12 | H | H | S | S | S | H | H | H | H | H |
| 13–16 | S | S | S | S | S | H | H | H | H | H |
| 17+ | S | S | S | S | S | S | S | S | S | S |
| A2, A3 | H | H | H | D | D | H | H | H | H | H |
| A4, A5 | H | H | D | D | D | H | H | H | H | H |
| A6 | H | D | D | D | D | H | H | H | H | H |
| A7 | S | Ds | Ds | Ds | Ds | S | S | H | H | H |
| A8+ | S | S | S | S | S | S | S | S | S | S |
| 22, 33, 77 | P | P | P | P | P | P | H | H | H | H |
| 44 | H | H | H | P | P | H | H | H | H | H |
| 55 | = 10 | | | | | | | | | |
| 66 | P | P | P | P | P | H | H | H | H | H |
| 88, AA | P | P | P | P | P | P | P | P | P | P |
| 99 | P | P | P | P | P | S | P | P | S | S |
| 10,10 | S | S | S | S | S | S | S | S | S | S |

Draudimas visada nuostolingas (RTP 92,6 % su 6 kaladėmis): patarimas – „Ne“. Lygus blackjack = grąžinama. Po skaidymo A+10 yra 21, ne blackjack. Visos 10 vertės kortos (10 J Q K) skaidomos tarpusavyje.

Maišymas SG1: `pick(312,312)`, kaladė `c%52`, tada eilė: žaidėjas, dalytojas, žaidėjas, dalytojas (užversta). Nebaigto raundo seed'o keisti neleidžiama.

## Ruletė (vienas nulis): laukelis `floor(u0*37)`
| Statymas | Išmoka | Skaičių |
|---|---|---|
| Vienas skaičius | 35:1 | 1 |
| Du / trys / keturi / šeši | 17 / 11 / 8 / 5 :1 | 2 / 3 / 4 / 6 |
| Tuzinas, stulpelis | 2:1 | 12 |
| Raudona, juoda, lyginis, nelyginis, 1–18, 19–36 | 1:1 | 18 |

Visų RTP lygiai 36/37 = 97,297 %. 0 pralaimi visus išorinius. Trio 0-1-2 ir 0-2-3 leidžiami (11:1), pirmas ketvertas 0-1-2-3 (8:1). Raudoni: 1 3 5 7 9 12 14 16 18 19 21 23 25 27 30 32 34 36. Rato eilė: 0 32 15 19 4 21 2 25 17 34 6 27 13 36 11 30 8 23 10 5 24 16 33 1 20 14 31 9 22 18 29 7 28 12 35 3 26.

## Bakara: 8 kaladės, `pick(416,6)`, vertė pagal `c%13`
Tiksli enumeracija (`tikrinimas/bakara.py`): bankininkas 45,8597 %, žaidėjas 44,6247 %, lygiosios 9,5156 %. RTP: bankininkas 98,942 % (−5 % komisinis), žaidėjas 98,765 %, **lygiosios 8:1 – 85,640 %** (sąsajoje įspėti, kad tai blogiausias statymas).
Eilė: Ž, B, Ž, B, tada trečios. 8/9 – natūrali, niekas netraukia. Žaidėjas traukia 0–5. Jei žaidėjas netraukė – bankininkas traukia 0–5. Jei traukė kortą t: bankas 0–2 visada; 3, jei t≠8; 4, jei t 2–7; 5, jei t 4–7; 6, jei t 6–7; 7 stovi.

## Klaidų kainos treniruokliui
`blackjack-ev.json`: 40 situacijų, kiekvieno pirmo veiksmo vertė pradinio statymo dalimis (mano C simuliacija po 4 mln., paklaida ≈ ±0,0015–0,003; dalytojas neturi blackjack; toliau žaidžiama bazine strategija). Klaidos kaina = geriausio ir pasirinkto skirtumas.
Žinoma išimtis: 10+2 prieš 4 tiksliai geriau imti (−0,2105 prieš −0,2120), nors lentelė pagal bendrą sumą sako „stovėti“ (kitos 12 sudėtys nusveria). Treniruoklis moko lentelės, bet šios klaidos kainą rodo ≈ 0.
