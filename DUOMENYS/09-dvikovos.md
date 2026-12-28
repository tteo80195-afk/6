# „Dvikova“: žaidėjas prieš žaidėją ir turnyrai

Principas: namų dalis 0 %, laimėtojas gauna visus įnašus. Kiekvieno dalyvio matematinė vertė = jo įnašas.

**Bendras atsitiktinumas be pasitikėjimo namais (commit–reveal).** Kiekvienas dalyvis sugeneruoja 32 baitų `s_i`, paskelbia `SHA256(s_i)`; kai visi paskelbė – atskleidžia. `serverSeed` SG1 formulėje = `SHA256(s_1|s_2|…)` hex (eilė pagal vietą, `|` skyriklis), `clientSeed` = kambario kodas, `nonce` = raundas. Nesulaukus atskleidimo per 10 s – dalyvis pralaimi raundą (kitaip pralaimintis galėtų tiesiog neatsakyti). Botų `s_i` taip pat paskelbiami iš anksto.

Žaidimai (≥ 4): kauliukų dvikova (2 kauliukai, lygu – permetama), monetos serija iki 5, kortų karas (vienoda korta – kita korta), minų lenktynės (ta pati lenta abiem, kas toliau; lygu – dalijama), vėliau greičio žaidimas su įgūdžiu.

Turnyrai: 4/8/16 vietų, vieno pralaimėjimo tinklelis, fondas 100 % grąžinamas (pvz. 8 vietos: 65/35 %; 16: 50/25/12,5/12,5). Trupmenos – į pirmą vietą, suma visada tiksli. Lentelėse – tik pseudonimai, kuriuos žaidėjas pasirenka; jokių el. paštų. **Jokių prizų**: tik kreditai ir vietos lentelė.

Sudėtingi atvejai, kuriuos tikrinsiu: dingęs ryšys vidury raundo; abu dingę; dvigubas prisijungimas tuo pačiu vardu; pakeistas `s_i` (neatitinka commit – pralaimi, raundas pažymimas); bandymas statyti daugiau nei turi; serverio perkrovimas.
