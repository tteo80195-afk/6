# Greitieji žaidimai: tikslios formulės (RTP tikslas 99 %)

Lentelės: `lenteles-greitieji.json` (savos, sugeneruotos `tikrinimas/gen.py`, nekopijuotos). Kiekvienos lentelės tikslus RTP įrašytas šalia: 98,90–99,08 %. Sąsajoje rodyti TIKRĄ konkrečios lentelės RTP, ne apvalintą „99 %“.

| Žaidimas | Laimėjimo tikimybė | Daugiklis |
|---|---|---|
| Dice | `p` (0.01–0.98) | `floor4(0.99/p)` |
| Limbo/crash, tikslas `m ≥ 1.01` | `0.99/m` | `m` |
| Mines, `m` minų, `k` atidengta | `C(25−m,k)/C(25,k)` | `floor4(0.99·C(25,k)/C(25−m,k))` |
| Plinko, `r` eilių | `C(r,b)/2^r` | lentelė |
| Keno, `k` pasirinkta, `h` pataikyta | `C(10,h)·C(30,k−h)/C(40,k)` | lentelė |
| Ratas | `segmentų sk./n` | lentelė `[daugiklis, segmentų sk.]` |
| Hi-lo, rangas `r` (0..12) | „didesnė arba lygi“ `(13−r)/13`, „mažesnė arba lygi“ `(r+1)/13` | grandinė `floor4(0.99·∏(1/p_i))` |

`floor4` = nukirsti iki 4 skaitmenų po kablelio.

Hi-lo smulkmenos:
- Prie A (r=0) „didesnė arba lygi“ būtų 100 %, todėl rodoma „didesnė“ (12/13) arba „tokia pati“ (1/13). Prie K – veidrodiškai.
- 0.99 taikomas VIENĄ kartą visai grandinei, ne kiekvienam žingsniui: ilgai žaidžiant RTP nemažėja. Tai pranašumas prieš konkurentus, parodyti jį.
- „Praleisti kortą“ nekeičia daugiklio, max 52 kortos raunde. Neatspėjus nė karto statymas grąžinamas visas.

Crash: raundo pabaiga `x`. Automatinis atsiėmimas ties `m` laimi, jei `x ≥ m`. Rankinis atsiėmimas – pagal laiką kreivėje: daugiklis `e^(0.00006·ms)` nukirstas iki 2 skaitmenų, ir jei jis `≥` nei raundo riba, tai pralaimėta. Lūžis tiksliai `x`, ne kadro laiko.

Tikrinimo taškai: mines 3 minos, 1 langelis `1.1250`; 5 langeliai `1.9973`; 24 minos `24.7500`; dice 49.5 → `2.0000`.
