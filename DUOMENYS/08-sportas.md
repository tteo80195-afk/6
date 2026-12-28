# „Išgalvota lyga“: modeliai ir tikrinimo reikšmės

Tikslios reikšmės: `sporto-vektoriai.json` (`tikrinimas/sportas.py`, be simuliacijos). Programa turi sutapti ≤ 0,0005.

**Futbolas.** Įvarčiai – Puasono: `λ_n = 1,35·puola_n·gina_s·1,15`, `λ_s = 1,20·puola_s·gina_n`, stiprumai 0,6–1,6. Gyvai: likusi `λ·(1−t/90)`, prie esamo rezultato. Rinkos: 1X2, daugiau/mažiau 1,5/2,5/3,5, abi įmuš, handikapas −1,5/+1,5, tikslus rezultatas.
**Tenisas.** Taško tikimybė padavėjui `p`; geimas `p⁴(1+4q+10q²)+20p³q³·p²/(p²+q²)`; setas iki 6, 6:6 – pratęsimas iki 7; geriausias iš 3. Simuliuoti taškas po taško: tada gyva tikimybė visada tiksli iš tos pačios formulės.
**Krepšinis.** Atakos: kiekviena komanda ~N atakų, ataka baigiasi 0/1/2/3 taškais su komandos tikimybėmis; rezultatų skirstinys – sąsūka (tiksliai), pratęsimai po 5 min. Rinkos: nugalėtojas, taškų suma, handikapas (,5, kad nebūtų grąžinimų).

Kaina: `koef = floor2(0,95/p)`, min. 1,01; jei `0,95/p < 1,01` – rinka uždaroma. **Rodyti tikrą tikimybę ir maržą šalia koeficiento** – to niekas rinkoje nedaro. Atsiėmimas prieš laiką: `statymas·koef·p_dabar`, be papildomos maržos, nes ji jau sumokėta; parašyti tai.
Kombinuoti: skirtingos rungtynės – dauginama; tos pačios rungtynės – bendra tikimybė iš to paties rezultatų skirstinio, niekada ne sandauga.
Rungtynių eiga išvedama iš SG1 (atskiras `nonce` rungtynėms), todėl patikrinama; eiga nepriklauso nuo žaidėjo spėjimo.
Statymai stabdomi, kai įvykis jau rodomas (kad nebūtų galima spėti po įvarčio pagal seną koeficientą): koeficientas ir būsena keičiasi tuo pačiu žingsniu.

Pavadinimai: išgalvotos vietovės ir komandos (pvz. „Rasakiemio Vėjūnai“, „Tolmiesčio Varpai“, „Ūkanų Švyturiai“, „Akmenupio Bebrai“), jokių tikrų miestų + tikrų klubų derinių. Vadovas sutikrins sąrašą internete.

## Pavadinimų patikra (2026-12-28)
„Rasakiemis“, „Tolmiestis“, „Akmenupis“ su siūlytais vardais – tikrų klubų paieška nerado. Vengti: „Rasai“ (tikra Raseinių krepšinio komanda), „Vytis“ (Šakiai), „Vėjas“, „Viesulas“, „Vėtra“, „Svajoklis“, „Todos“ – tai registruoti sporto klubai. Taisyklė: išgalvota vietovė + vardas, kurio Lietuvos lygose nėra; tikri miestai neleidžiami.
„Septyni kiemai“ – akivaizdaus sutampančio žaidimo ar prekės ženklo paieška nerado; tai ne teisinė ženklo patikra.
