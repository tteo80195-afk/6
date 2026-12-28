# Septyni kiemai

Septyni kazino principo žaidimų puslapiai lietuvių ir anglų kalbomis, **tik su nemokamais žaidimo kreditais**. 18+.

> **Tikrų pinigų čia nėra ir be licencijos nebus.** Lošimams iš pinigų Lietuvoje reikia licencijos, o šis projektas jos neturi ir jos nesiekia. Todėl kode nėra nei įnešimų, nei išėmimų, nei kriptovaliutų, nei prizų, nei jiems paliktos vietos. Kreditai neturi piniginės vertės, jų negalima nusipirkti, parduoti ar perduoti kitam žmogui.

## Kaip paleisti

Reikia Node.js 22 ar naujesnės versijos.

```bash
npm install
npm run dev        # kūrimui: atidaryk parodytą adresą
npm run build      # statiniai failai aplanke dist/
npm run preview    # surinktas variantas: http://localhost:4173
```

`dist/` veikia iš bet kurio statinio serverio arba tiesiog atidarius `dist/index.html` iš disko. Duomenys lieka naršyklėje, niekur nesiunčiami. Serverio reikia tik kambariams dviem:

```bash
npm run kambariai  # http://localhost:8787, kiemas „Dvikova“ → „Kambarys“
```

Kambariuose žaidžiama taškais, ne kreditais. Taip tyčia pralaimint kreditų perduoti neįmanoma.

**Telefone:** kompiuteris ir telefonas turi būti tame pačiame „Wi-Fi“ tinkle.

```bash
npm run preview -- --host   # telefone atidaryk eilutę „Network“, pvz., http://192.168.1.20:4173
```

**Be serverio** veikia viskas, išskyrus kambarį dviem: visi žaidimai, pokerio mokykla, treniruokliai, limitai ir raundų tikrinimas.

## Kas viduje

| Kiemas | Kas jame |
|---|---|
| Blyksnis | crash, dice, mines, plinko, limbo, hi-lo, keno, ratas |
| Ąžuolo stalas | Texas Hold’em ir Pot-limit Omaha, turnyrai iki 27 vietų prieš 6 stilių botus, rankų analizė, sprendimo pakartojimas, 240 situacijų treniruoklis |
| Skrynios | 12 skrynių su matomais šansais, skrynių dvikovos |
| Būgnai | 6 automatai su skirtingomis mechanikomis |
| Aksomas | blackjack, ruletė, bakara su patarėju, blackjack treniruoklis |
| Išgalvota lyga | išgalvotos komandos ir gyvai simuliuojamos rungtynės |
| Dvikova | dvikovos, lenktynės ir turnyrai prieš botus, kambarys dviem |

**Pokerio mokykla** (`mokykla.html`) – 10 interaktyvių pamokų žmogui, kuris niekada nežaidė; kiekviena baigiasi 5 rankomis prieš botą. Imitacijoje naujokas prieš tuos pačius 6 stilių botus ir tomis pačiomis kortomis per 100 rankų praranda 123 didžiuosius blindus, o laikydamasis visų pamokų gauna 10: skirtumas **134 ± 8**. Tai skaičiuotas mokinys, kuris taisykles taiko be klaidų; žmogaus rezultatas skirsis.

Bendri puslapiai: „Strategijų laboratorija“ (kodėl jokia statymo sistema neaplenkia vidurkio), „Tikrinti raundus“, „Tavo matematika“ (kiek nulėmė vidurkis, o kiek sėkmė), „Kiek tai kainuotų tikrais pinigais“, limitai ir pertrauka.

## Kaip patikrinti

```bash
npm test                                 # vienetų testai
npm run patikra                          # viskas viena komanda, pabaigoje lentelė (-- --greita: be naršyklės testų)
npm run e2e                              # žaidimų eiga tikroje naršyklėje
npm run sim                              # po 10 mln. raundų kiekvienam nustatymui → src/data/rtp.json
node tools/raundas.mjs --pagalba         # vieno raundo perskaičiavimas
node tools/pokeris.mjs --lygybe '{"holes":[["As","Ah"],["Kd","Kc"]],"board":[]}'
node tools/pokeris.mjs '{"variantas":"omaha","stacks":[…],…}'   # Pot-limit Omaha: rankos po 4 kortas, maxRaiseTo riboja bankas
node tools/treniruoklis.mjs --rodyti     # visos treniruoklio situacijos su skaičiais
node tools/istverme.mjs --min 5          # atsitiktiniai žaidėjai: piniginė, atmintis, sugadinta saugykla
node tools/rasti.mjs                     # automato premijos paieška ir jos dažnis
node tools/mokykla.mjs                   # kiek kiekviena pokerio pamoka pagerina naujoko rezultatą (apie 6 min.)
node tools/bjkaina.mjs                   # blackjack klaidų kainos
```

Planas – `PLANAS.md`, eiga ir žinomi trūkumai – `EIGA.md`, sprendimai – `SPRENDIMAI.md`.
