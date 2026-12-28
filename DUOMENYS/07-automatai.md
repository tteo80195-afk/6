# „Būgnai“: 6 automatai su skirtinga matematika

Bendra: sustojimai iš SG1 (`floor(u_i * juostos ilgis)`, `u` vartojami iš kairės į dešinę, paskui krintantys simboliai eilės tvarka). RTP 96,0 % ±0,3. Juostos, išmokos, linijos, funkcijų tikimybės – `dist/matematika.json`, kad galėčiau perrašyti C kalba neskaitydamas programos kodo. Jei šiame faile ir JSON nepakanka atkurti žaidimą, užduotis neatlikta.

| # | Darbinis pavadinimas | Mechanika | Kaip skaičiuojamas RTP | Kintamumas |
|---|---|---|---|---|
| 1 | Pajūrio gintaras | 5×3, 10 linijų iš kairės, plintantis laukinis tik 2–4 juostose + 1 pakartotinis sukimas | pilna juostų sandauga (tiksliai) + pakartojimo sąlyginė vertė | mažas |
| 2 | Miško šventė | 5×3, 243 būdai, 3+ žvaigždės = 10 nemokamų sukimų ×2 | tiksliai: `Σ išmoka·∏ būdų`; nemokamų sukimų tikėtina vertė su pakartotiniu įjungimu `N/(1−N·p)` | vidutinis |
| 3 | Požeminė kalvė | 5×4, krentantys simboliai, daugiklis +1 už kiekvieną griūtį | simuliacija ≥ 1 mlrd. arba tiksli pirmai griūčiai + simuliacija | didelis |
| 4 | Vaisių turgus | 7×7 grupės ≥ 5 (tik kraštinėmis), krentantys | simuliacija | vidutinis |
| 5 | Bitininko sandėlis | laikyk ir suk: 6+ korių, 3 pakartojimai, kiekvienas naujas koris atstato skaitiklį | Markovo grandinė pagal pilnų langelių skaičių | didelis |
| 6 | Observatorija | 5×3, 10 linijų, nemokami sukimai su išplečiamu atsitiktiniu simboliu | tiksliai kiekvienam simboliui, vidurkis | labai didelis |

Papildomi reikalavimai:
- Rodyti: RTP, laimėjimo dažnį (kiek % sukimų grąžina ką nors IR kiek % grąžina daugiau nei statymą – abu atskirai), didžiausią galimą laimėjimą ir jo šansą.
- Maksimalus laimėjimas ribojamas (pvz. 5 000×) ir riba įskaičiuota į RTP.
- Juostos sustoja iš eilės, pagreitis/lėtėjimas natūralus; jokio dirbtinio paskutinės juostos tempimo, jei laimėti nebeįmanoma. Ilginti leidžiama tik kai premijinis laimėjimas dar tikrai galimas, ir ne ilgiau 1 s.
- Simboliai atskiriami forma, ne vien spalva (daltonizmas); `prefers-reduced-motion` gerbiamas.
- Garsas pagal nutylėjimą išjungtas, sugeneruotas WebAudio (jokių svetimų įrašų).
