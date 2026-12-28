# UZDUOTYS – „Septyni kiemai“

Šį failą rašo tik vadovas (šaka `uzduotys`). Code dirba savo šakoje `claude/…`, šio failo nekeičia, o savo pažangą rašo `EIGA.md` savo šakoje.
**Code, po kiekvienos užduoties:** `git fetch origin uzduotys && git show origin/uzduotys:UZDUOTYS.md`, imk aukščiausią neatliktą, commit + push po kiekvienos užduoties. Duomenis pasiimk `git checkout origin/uzduotys -- DUOMENYS` (tik skaitymui). Klausimų neužduok, spręsk pats ir sprendimą su priežastimi įrašyk į `EIGA.md`.

## Griežtos ribos (pažeidimas = viskas stabdoma, kol ištaisyta)
1. Kreditai neturi piniginės vertės. Jokių įnešimų, išėmimų, kriptovaliutų, kreditų pirkimo, dovanų kortelių, prizų, kreditų siuntimo kitam. **Jokių tam paruoštų vietų**: nei tuščių funkcijų, nei `TODO`, nei „netrukus“, nei `currency` lauko, nei mokėjimo bibliotekų.
2. 18+: vartai prieš bet kurį žaidimą, žymuo „18+ · žaidimo kreditai be piniginės vertės“ matomas visuose 7 puslapiuose.
3. Savas prekės ženklas. Jokių svetimų vardų (nei kode, nei tekstuose, nei komentaruose), logotipų, nukopijuoto išdėstymo, žaidimų ginklų ar jų apvalkalų, tikrų komandų, lygų, žaidėjų.
4. Kreditai baigiasi – nemokamai papildoma iki pradinės sumos, be laukimo ir be reklamos. Jokio spaudimo grįžti (serijų, „liko 5 min.“, pranešimų).
5. Jokių klaidinančių efektų: grąža mažesnė už statymą nešvenčiama kaip laimėjimas; „beveik laimėjai“ nekuriama dirbtinai; tikras RTP visada matomas.
6. Repozicija vieša: jokių raktų ir asmens duomenų. Niekur nepublikuoti.

## Vadovo sprendimai (su priežastimi)
- **Vardas „Septyni kiemai“**, puslapiai: 1 „Blyksnis“, 2 „Ąžuolo stalas“, 3 „Skrynios“, 4 „Būgnai“, 5 „Aksomas“, 6 „Išgalvota lyga“, 7 „Dvikova“. Kiekvienas – savo spalvos, tipografija, nuotaika, kad tai būtų 7 skirtingi puslapiai, ne vienas šablonas. Priežastis: užsakovas prašė 7 *skirtingų* puslapių.
- **Techninis pagrindas:** TypeScript (strict), Vite, 7 atskiri HTML įėjimai + pradžia, statinis `dist/`, veikiantis be interneto. Priklausomybių minimaliai. Priežastis: greitis ir galima atidaryti be serverio.
- **Variklis atskirai nuo vaizdo:** `src/core/**` – grynos funkcijos be DOM. Žaidimo rezultatas apskaičiuojamas PRIEŠ animaciją, animacija jį tik parodo. Priežastis: galiu tikrinti nepriklausomai.
- **Kreditai – sveikieji skaičiai**, 1 kreditas = 10 000 vienetų; išmoka `floor(statymas × daugiklis)`. Priežastis: jokių slankaus kablelio nuotėkių. Viena bendra piniginė visiems puslapiams (localStorage, sinchronizuojama tarp skirtukų, statymas nurašomas iškart; perkrovus puslapį raundas arba tęsiamas, arba užbaigiamas pagal tą patį seed'ą – ne atšaukiamas).
- **Kalba:** lietuvių, taisyklinga, su visomis raidėmis ir linksniais („1 kreditas, 2 kreditai, 10 kreditų“).
- **Tempas:** rezultatas po paspaudimo iškart (≤ 150 ms), bet kitas raundas greituosiuose ne anksčiau kaip po 1 s, automatuose 2,5 s, ruletėje ir bakaroje 5 s. Priežastis: greitas atsakas yra kokybė, o greitas pralošimas – žala.
- **RTP nepučiamas**, nors kreditai nemokami. Priežastis: padidinta grąža nemokamose versijose sukuria klaidingą įspūdį apie tikrą lošimą.
- **Tikri žmonės 7 puslapyje** – vėliau per mažą Node WebSocket serverį; pirma viskas veikia su aiškiai pažymėtais botais. Botas niekada neapsimeta žmogumi, netikrų „online: 12 483“ skaitiklių nėra.

## Privalomi tikrinimo įrankiai (be jų užduotis nelaikoma atlikta)
- `npm ci && npm run build && npm test` praeina švariai.
- `node tools/raundas.mjs <žaidimas> '<json: serverSeed, clientSeed, nonce, parametrai>'` → stdout vienas JSON su rezultatu ir daugikliu. Naudoja tą patį `src/core` kodą kaip sąsaja.
- `node tools/raundas.mjs --partija <žaidimas> '<json>' --nuo 0 --kiek N` → JSON eilutė kiekvienam nonce.
- `dist/matematika.json` – visos išmokų lentelės ir teoriniai RTP, eksportuoti iš kodo.

---

## Kur kas aprašyta (DUOMENYS)
| Failas | Užduotims |
|---|---|
| `01-saziningumas-SG1.md`, `sg1-vektoriai.json` | visoms, pirmiausia 1 |
| `02-greituju-zaidimu-formules.md`, `lenteles-greitieji.json` | 2, 3 |
| `03-konkurentai.md` – ką žmonės giria ir peikia | visoms |
| `04-pokeris.md`, `pokerio-atvejai.json` (26 atvejai), `pokerio-rankos.tsv` (6000 porų) | 5 |
| `05-stalo-zaidimai.md` | 4 |
| `06-atsakingas-zaidimas.md` – tempo ribos ir tekstai, **privaloma** | visoms |
| `07-automatai.md` | 7 |
| `08-sportas.md`, `sporto-vektoriai.json` | 8 |
| `09-dvikovos.md` | 9 |

`DUOMENYS/tikrinimas/*` – mano nepriklausomi tikrintuvai. Jų nekopijuok į programą: jei abu naudos tą patį kodą, patikra beprasmė.

## Eilė

### K. Klaidos iš 1 rato (14:10) – taisyti PIRMIAUSIA
- **Kodėl:** K3 ir K4 pažeidžia griežtas ribas, K1 ir K2 rodo žaidėjui neteisingą ar uždengtą informaciją.
- **Padaryti:**
  - **K1. Crash didysis skaičius meluoja.** Laimėjus ×2,00 ekrane lieka „×1,99“, trūkus ×1,31 – „×1,30“ (kartota: 2 iš 8 raundų). Priežastis, kiek matau: `big.current.textContent = …` pakeičia teksto mazgą, kurį valdo Preact, todėl vėliau Preact atnaujina jau atkabintą mazgą. Raundui pasibaigus turi būti rodomas tiksliai įrašytas skaičius. Patikrink ir kitas vietas su `textContent`.
  - **K2. Pokeris telefone (390×844): varžovo lentelė ir žetonas uždengia bendras kortas** („Klijuotojas“ dengia pirmos kortos rangą, statymo žetonas – antros). Bendros kortos niekada neturi būti dengiamos, nei 2, nei 6, nei 9 vietų stale. Žyma „nestatė“ po tavo vieta nukirsta.
  - **K3. Prie pokerio stalo telefone dingsta „18+ · žaidimo kreditai be piniginės vertės“.** Privaloma matoma visada, visuose dydžiuose.
  - **K4. „Grynųjų stalas“ → „Laisvas stalas“.** Čia nėra grynųjų. EN: ne „Cash game“, o „Open table“.
  - **K5. „Rezultatas“ juostoje prie pokerio stalo lieka 0,00**, nors žetonai prarandami. Turi keistis po kiekvienos rankos, dienos pralaimėjimo limitas – irgi.
  - **K6. „Išsiimti“ → „Atsiimti“ visur žaidimuose.** 18+ lange parašyta, kad kreditų „negalima išsiimti“, o mygtukas sako „Išsiimti“ – prieštarauja pats sau. Hi-lo jau „Atsiimti“.
  - **K7. `npm run e2e` pats turi paleisti ir sustabdyti serverį** (dabar be jo krenta visi 13).
  - **K8. Smulkmenos:** minose prieš pirmą langelį rodoma „×0 dabar“ (turi būti „–“); „×1,12“, kai tikra 1,125 (iki ×10 rodyti 3–4 skaitmenis, jei jie ne nuliai); mygtukas „Taip, man yra 18“ telefone lūžta į dvi eilutes; paspaudus „Lašinti“ nuslinkus žemyn lentos nematyti – jei matoma mažiau nei pusė, švelniai paslinkti.
  - **K9. „Skrynios“: gotikinis šriftas sunkiai skaitomas** – „Tu“ atrodo kaip „Cu“, „D“ kaip „O“. Palik jį tik dideliems pavadinimams, o trumpiems žodžiams ir vardams naudok įprastą.
- **Tikrinsiu:** 30 crash raundų: didysis skaičius = istorijos skaičius visuose; bendrų kortų stačiakampiai nesikerta su jokiu kitu elementu (matuosiu `getBoundingClientRect` 2/6/9 vietų, 360, 390 ir 1440 pločiu); žyma „18+“ matoma visose būsenose; kode nėra „grynųjų“, „cash game“.
- **Svarba:** kritinė · **Būsena:** **patikrinta, K1–K9 priimta** (2 ratas): crash 11/11 sutampa; bendros kortos neuždengtos 2/6/9 vietų, 360/390/1440 pločiu; „18+“ matoma visada; rezultatas kinta po kiekvienos rankos; e2e pats paleidžia serverį ir praeina

### 1. Karkasas, sąžiningumo branduolys SG1, piniginė, 18+ vartai
- **Kodėl:** visi 7 puslapiai stovi ant to; klaida čia sugadina viską.
- **Padaryti:** projekto karkasas; `src/core/sg1` tiksliai pagal `DUOMENYS/01-saziningumas-SG1.md`; piniginė; 18+ vartai; atsakingo žaidimo juosta (sesijos laikas, grynas rezultatas, priminimas kas 30 min., pertrauka 1 d./7 d./30 d., kurios atšaukti negalima anksčiau); `Tikrinti` langas: statymų istorija, commit, seed keitimas, bet kurio raundo perskaičiavimas; įrankiai iš skyriaus viršuje; `EIGA.md`.
- **Tikrinsiu:** visi 12 įrašų iš `DUOMENYS/sg1-vektoriai.json` sutampa bitas į bitą; piniginė po 100 000 atsitiktinių statymų = pradžia − statymai + išmokos tiksliai; atidarius bet kurį iš 7 adresų tiesiogiai, be 18+ patvirtinimo žaisti negalima; pertraukos neapeina puslapio perkrovimas.
- **Svarba:** kritinė · **Būsena:** **patikrinta, priimta** (1 ratas): 12/12 vektorių, 62 testai, vartai ir limitai veikia; liko smulkmenos K6, K7

### 2. „Blyksnis“ I: dice, limbo, mines, crash
- **Kodėl:** tai dažniausiai žaidžiami greitieji žaidimai; jų pojūtis nulems įspūdį.
- **Padaryti:** pagal `DUOMENYS/02-greituju-zaidimu-formules.md`. Vienodas statymo skydelis (½, 2×, min, maks., klaviatūra: tarpas = statyti, telefone nykščio zonoje). Crash: kreivė Canvas 60 k/s, automatinis atsiėmimas, rankinis, istorija. Mines: 1–24 minos, atsiėmimas bet kada, po raundo parodomos visos. Automatinis žaidimas: raundų skaičius, sustoti ties laimėjimu/pralaimėjimu – pralaimėjimo riba privaloma.
- **Tikrinsiu:** tos pačios įvestys = tas pats rezultatas kaip mano Python etalone 10 000 raundų kiekvienam žaidimui; RTP iš partijos per 2 mln. raundų telpa į 3σ; nuo paspaudimo iki rezultato dice/limbo greituoju režimu ≤ 150 ms; 390×844 ekrane statymo mygtukas matomas be slinkimo; dvigubas paspaudimas nenurašo dviejų statymų.
- **Svarba:** kritinė · **Būsena:** **patikrinta, priimta su klaida K1**: dice, limbo, crash, mines – 180 000 raundų sutampa su mano Python etalonu, dvigubas paspaudimas – vienas statymas

### 3. „Blyksnis“ II: plinko, hi-lo, keno, ratas
- **Kodėl:** užbaigia pirmą puslapį; plinko ir ratas – animacijų egzaminas.
- **Padaryti:** lentelės TIK iš `DUOMENYS/lenteles-greitieji.json`. Plinko: kamuoliukas krenta fiziškai įtikinamai, bet tiksliai pagal iš anksto išvestą kelią `u_i`; vienu metu iki 50 kamuoliukų. Ratas stoja tiksliai ant išvesto segmento.
- **Tikrinsiu:** kamuoliuko duobutė = `plinko_bin` iš vektorių 200 iš 200 metimų; tikrasis lentelės RTP matomas ekrane; 30 kamuoliukų vienu metu telefono dydžiu su 4× CPU lėtinimu – p95 kadro trukmė ≤ 20 ms.
- **Svarba:** aukšta · **Būsena:** **patikrinta, priimta**: 9 plinko, 30 keno ir 9 rato lentelės po 10 000 raundų – 0 nesutapimų; 50 lašų, CPU×4, p95 16,8 ms

### 4. „Aksomas“: blackjack, ruletė, bakara
- **Kodėl:** taisyklės tikslios ir žinomos, todėl kiekviena klaida bus matoma.
- **Padaryti:** Blackjack: 6 kaladės, maišoma kiekvienam raundui, dalytojas stovi ties visais 17 (S17), blackjack 3:2, dubliuoti bet kurias 2 kortas ir po skaidymo (DAS), skaidyti iki 4 rankų, tūzus vieną kartą ir po vieną kortą, vėlyvo pasidavimo nėra, dalytojas tikrina blackjack (peek), draudimas 2:1. Mygtukas „Ką daryti?“ su bazine strategija ir paaiškinimu kodėl. Ruletė: vienas nulis, visi vidiniai ir išoriniai statymai, kelių žetonų dėjimas, atšaukti/pakartoti. Bakara: 8 kaladės, standartinė trečios kortos lentelė, bankininkas −5 % komisinis, lygiosios 8:1; lygiosiomis žaidėjo/bankininko statymas grąžinamas.
- **Tikrinsiu:** ruletės kiekvieno statymo RTP = 36/37 tiksliai; bakara: P(bankininkas) 45,86 %, P(žaidėjas) 44,62 %, P(lygiosios) 9,52 % ±3σ; blackjack su bazine strategija RTP 99,593 % ± 0,12 per 10 mln. rankų (mano C simuliacija, 2 mlrd.); skaidymo ir A+10 po skaidymo (tai 21, ne blackjack) atvejai.
- **Svarba:** aukšta · **Būsena:** **patikrinta, priimta**: ruletė ir bakara 0 nesutapimų; blackjack 10 000 rankų kortą po kortos sutampa su mano nepriklausomu Python žaidėju; RTP žr. pataisą žemiau

### 5. „Ąžuolo stalas“: pokerio variklis ir stalas su botais
- **Kodėl:** sudėtingiausios taisyklės; be teisingų šoninių bankų puslapis bevertis.
- **Padaryti:** No-limit Texas Hold'em, 2–9 vietos, botai ≥ 6 skirtingų stilių, pavadinti botais. Šoniniai bankai, grąžinama neatsakyta statymo dalis, nepilnas all-in raise iš naujo neatidaro lažybų jau veikusiems, min. raise = paskutinis pilnas pakėlimas, dviese mygtukas = mažasis blindas ir pirmas veikia prieš flopą, nelyginis žetonas pirmam laimėtojui į kairę nuo mygtuko. Botai nemato svetimų kortų (variklis jiems paduoda tik viešą būseną). `tools/pokeris.mjs`: iš JSON (stekai, kortos, veiksmai) → bankai ir išmokos.
- **Tikrinsiu:** `pokerio-rankos.tsv` 6000 iš 6000, paskui mano 1 mln. naujų rankų; `DUOMENYS/pokerio-atvejai.json` praeina 100 % (ir `expectError` atvejai, ir `minRaiseTo`); žetonų suma nekinta per 100 000 botų rankų.
- **Svarba:** aukšta · **Būsena:** **variklis priimtas** (27/27 atvejai, 6000/6000 rankų, 20 000 atsitiktinių rankų su iki 9 žaidėjų – 0 nesutapimų; botų stiliai telpa į tikslus); **ekranas grąžinamas: K2–K5**

### 6. „Skrynios“: dėžės ir dėžių dvikovos
- **Kodėl:** trečias puslapis; rinkoje dažniausiai slepiami šansai – čia būsim skaidrūs.
- **Padaryti:** ≥ 12 dėžių su savais, išgalvotais daiktais (gintaras, senoviniai raktai, mechaniniai paukščiai…), savos SVG iliustracijos, ne žaidimų ginklai. Kiekvieno daikto šansas `iš 1 000 000` ir tikėtina vertė matomi PRIEŠ atidarant. RTP 96 %. Juosta sustoja ant išvesto daikto; gretimi daiktai parenkami pagal tikras tikimybes (jokio dirbtinio „beveik“). Dvikovos 2–4 dalyviai, 1–10 raundų, prieš botus, režimai: didžiausia suma, mažiausia suma. Daiktas iškart virsta kreditais, daiktų rinkos ar mainų nėra.
- **Tikrinsiu:** svoriai sumuojasi į 1 000 000, RTP iš svorių = rodomam; 1 mln. atidarymų χ² p > 0,001; dvikovos suma tiksliai pereina laimėtojui, lygiųjų taisyklė aprašyta.
- **Svarba:** vidutinė · **Būsena:** **patikrinta, priimta**: 12 skrynių svoriai = 1 000 000, RTP 96,000 %, 240 000 atidarymų 0 nesutapimų su mano etalonu; dvikovos simetriškos (400 000 raundų, 4 dalyviai 0,962–0,967 ±0,015)

### 7. „Būgnai“: 6 teminiai automatai
- **Kodėl:** animacijų ir garso kokybė čia matomiausia.
- **Padaryti:** 6 temos su SKIRTINGA mechanika (ne perdažytos): pvz. 10 linijų; 243 būdai; krentantys simboliai su augančiu daugikliu; grupės 7×7; laikomi simboliai su pakartotiniais sukimais; nemokami sukimai su plintančiu simboliu. Savos SVG iliustracijos. RTP 96,0 % ±0,3, kintamumas parašytas.
- **Tikrinsiu:** juostos ir išmokos `matematika.json`; perrašysiu C kalba ir palyginsiu RTP per 100 mln. sukimų (skirtumas ≤ 0,15 proc. punkto); grąža < statymo rodoma neutraliai, be fanfarų.
- **Svarba:** vidutinė · **Būsena:** **patikrinta, priimta**: perrašiau visus 6 C kalba vien iš `matematika.json`, 1–5 mlrd. sukimų – visų RTP skirtumai ≤ 0,05 proc. punkto (turgus 100 mln., 0,03); laimėjimo dažniai sutampa

### 8. „Išgalvota lyga“: sporto spėjimai
- **Kodėl:** simuliuotos rungtynės leidžia parodyti tai, ko tikri lažybų puslapiai nerodo – tikrą maržą ir modelį.
- **Padaryti:** ≥ 3 sporto šakos su išgalvotomis lygomis ir komandomis (sutikrinti, kad pavadinimai nesutampa su tikrais klubais); rungtynės simuliuojamos per 60–120 s su gyva eiga; rinkos 1X2, suma, handikapas, abi įmuša; spėjimų kortelė, kombinuoti spėjimai (tų pačių rungtynių susijusios rinkos nedaugiamos kaip nepriklausomos – draudžiama arba skaičiuojama iš bendro skirstinio); atsiėmimas prieš laiką pagal tikrą tikimybę.
- **Tikrinsiu:** koeficientas = `0,95/p` iš to paties modelio, kuris simuliuoja; 200 000 rungtynių kalibracija: spėta ir tikra dalis skiriasi ≤ 0,5 proc. punkto kiekvienai rinkai.
- **Svarba:** vidutinė · **Būsena:** **patikrinta, priimta**: 30 000 rungtynių eiga (futbolas, tenisas, krepšinis) sutampa su mano Python, tikimybės – su tiksliomis; bendra tos pačios rungtynės tikimybė, atsiėmimas ir perkrovimas veikia

### 9. „Dvikova“: žaidėjas prieš žaidėją ir turnyrai
- **Kodėl:** septintas puslapis; vienintelis, kur namai neturi pranašumo.
- **Padaryti:** ≥ 4 dvikovų žaidimai (pvz. kauliukų dvikova, monetos serija iš 5, kortų karas, minų lenktynės), 0 % namų dalis; turnyrai 4/8/16 su tinkleliu, botai aiškiai pažymėti; paskui Node WebSocket kambariai pagal kodą.
- **Tikrinsiu:** 1 mln. dvikovų – kiekvieno dalyvio laimėjimas 50 % ±3σ; į turnyrą įėjusi kreditų suma = išėjusiai; du Playwright langai sužaidžia raundą per serverį; vieno dingimas raundo nesustabdo.
- **Svarba:** vidutinė · **Būsena:** **patikrinta, priimta** (3 ratas): 6 žaidimai × 20 000 raundų sutampa su mano Python, vietos lygiavertės; kambarį dviem naršyklėmis išbandžiau pats, atskleidimo tvarka saugi, balansas nesikeičia; likučiai K14, K16, K17

### 10. Pradžios puslapio vanduo ir bendras šlifas
- **Kodėl:** pirmas įspūdis. Miestelio scena puiki, bet atspindys kompiuteryje apačioje virsta šiurkščiais juodais dryžiais (muaras).
- **Padaryti:** bangelių dažnį ir stiprumą susieti su atstumu ir DPR, glotninti; atspindžio kontrastas mažėja tolstant. Nuorodos į dar nesukurtus kiemus – neaktyvios ir taip pažymėtos, kol puslapio nėra (dabar veda į klaidą 404).
- **Tikrinsiu:** nuotraukos 390, 1440 ir 2560 pločiu be aštrių horizontalių linijų; nė viena matoma nuoroda neveda į neegzistuojantį puslapį.
- **Svarba:** vidutinė · **Būsena:** **patikrinta, priimta**: dryžių nebėra, 1440 px

### 11. Prieinamumas ir klaviatūra visuose 7 puslapiuose
- **Kodėl:** žinomiausi konkurentai čia silpni, o mums tai kainuoja mažai.
- **Padaryti:** visi veiksmai pasiekiami klaviatūra, matomas fokusas, rezultatas skelbiamas `aria-live`, `prefers-reduced-motion`, kontrastas ≥ 4,5:1, lietimo taikiniai ≥ 44 px, tekstas +200 % nesugriauna išdėstymo.
- **Tikrinsiu:** axe-core be „serious“ ir „critical“ klaidų visuose puslapiuose; sužaisiu po raundą vien klaviatūra.
- **Svarba:** vidutinė · **Būsena:** **patikrinta, priimta**: axe ir klaviatūros scenarijai praeina; axe nepastebėjo K14 – automatinė patikra nepakankama

### K2. Smulkios klaidos iš 2 rato
- **Kodėl:** botas negali atrodyti kaip žmogus, o tavo paties lentelė negali būti nukirsta.
- **Padaryti:** **K10.** Telefone prie pokerio stalo varžovams nėra žodžio „botas“ (kompiuteryje yra) – pridėti žymę ar ženkliuką su paaiškinimu. **K11.** 360 px pločiu tavo lentelės apačia ir mygtukas „D“ nukirsti. **K12.** Pirmo sukimo pradžioje „Miško šventė“ praleidžia kadrus (CPU×4: p95 33 ms, kitų 16,8 ms) – simbolius paruošti iš anksto. **K13.** „Observatorijoje“ laimėjimo linija tęsiasi per nelaimėjusius langelius; brėžti tik per laimėjusius.
- **Tikrinsiu:** tie patys matavimai 360/390 pločiu; `svente` p95 ≤ 20 ms su CPU×4.
- **Svarba:** aukšta · **Būsena:** **patikrinta, priimta** (K10–K13)

### K3. Klaidos iš 3 rato – taisyti PIRMIAUSIA
- **Kodėl:** K15 liečia beveik kiekvieną, kas atidarys telefone: „Safari“ su savo juostomis palieka tik apie 390×664 taškų, o iki šiol visi matavome 390×844.
- **Padaryti:**
  - **K14. „Dvikova → Turnyras“ telefone antraštė neįskaitoma:** „PRALAIMĖJIMO TURNYRAS“ juodomis raidėmis išlipa ant juodo fono. Peržiūrėti visas įstrižas „Dvikovos“ korteles 320–430 px pločiu ir EN kalba.
  - **K15. Pagrindinis mygtukas nematomas be slinkimo, kai ekranas 390×664 ir 360×640.** Nematomas: visuose 8 „Blyksnio“ žaidimuose (apačia ties 627–725 px, o ją dengia juostos), blackjack, turnyre, pokerio sėdimo ekrane. Pokerio stalas jau prisitaiko prie aukščio – tą patį padaryti visur: žaidimo laukas mažėja, mygtukas lieka. Naudoti `dvh`, ne `vh`. Minų langeliai lieka ≥ 44 px.
  - **K16. Žodis „prizinėms vietoms“ → „pirmoms vietoms“, „Registruotis“ → „Dalyvauti“.** Prizų nėra, o „registruotis“ skamba kaip paskyros kūrimas. EN irgi.
  - **K17. Kambaryje lieka raudonas „Veiksmas nepriimtas.“** po įprasto užrakinimo, nors raundas pavyko. Klaida turi dingti, kai būsena pasikeičia, ir pasakyti, kas negerai.
- **Tikrinsiu:** visuose 27 žaidimuose 390×664 ir 360×640 mygtuko apačia matoma ir neuždengta (`elementFromPoint`); turnyro nuotraukos 320, 360, 390, 430 px.
- **Svarba:** kritinė · **Būsena:** **patikrinta, priimta**: visuose 27 žaidimuose mygtukas matomas 390×664 ir 360×640

### 12. Pokerio treniruoklis ir rankų peržiūra
- **Kodėl:** čia žinomiausias kambarys giriamas labiausiai, todėl čia ir reikia jį pralenkti.
- **Padaryti:** rankos atkūrimas žingsnis po žingsnio; „Pakartok šį sprendimą“ (ta pati situacija, kitas veiksmas, tikėtinos vertės palyginimas); treniruoklis iš 5 tipų situacijų (prieš flopą pagal vietą, banko šansai, statymas tęsinyje, blefo gaudymas, trumpas stekas); savaitės suvestinė – 3 dažniausios klaidos žmonių kalba. `node tools/pokeris.mjs --lygybe '{"holes":[["As","Ah"],["Kd","Kc"]],"board":[]}'` → tiksli arba Monte Carlo lygybė.
- **Tikrinsiu:** `DUOMENYS/pokerio-lygybes.json` (200 situacijų, tikslus perrinkimas, 2–4 rankos) – skirtumas ≤ 0,3 proc. punkto; kiekvieną patarimo skaičių (reikėjo %, turėjai %) perskaičiuosiu pats 30 rankų.
- **Svarba:** aukšta · **Būsena:** **patikrinta, priimta**: 200/200 lygybių sutampa (skirtumas < 0,000001); visas 48 „Banko šansų“ situacijas perskaičiavau – 0 klaidų

### 13. Savarankiškas tikrintojas viename faile
- **Kodėl:** sąžiningumas vertas tiek, kiek jį gali patikrinti kitas. Tikrintojas neturi priklausyti nuo mūsų programos.
- **Padaryti:** `dist/tikrintojas.html` – vienas failas be jokių išorinių ryšių, skaitomas kodas (ne sutrauktas), `crypto.subtle` HMAC; įklijuoji raundo įrašą iš „Tikrinti“, gauni rezultatą su paaiškinimu žingsnis po žingsnio visiems žaidimams.
- **Tikrinsiu:** veikia atidarius iš disko be tinklo; 12 vektorių ir po 20 tikrų raundų iš kiekvieno žaidimo sutampa; kode nėra importų iš `src`.
- **Svarba:** aukšta · **Būsena:** **patikrinta, priimta**: iš disko be tinklo, 0 užklausų; 6 tikrų žaidimų įrašai sutampa, sugadinta sėkla, maiša, numeris ir išmoka pastebimi

### 14. Veikia be interneto ir greitai užsikrauna
- **Kodėl:** greitis – dažniausias pagyrimas ir dažniausias skundas (žr. `03-konkurentai.md`).
- **Padaryti:** manifestas ir service worker (be jokių pranešimų), atnaujinimas be užstrigusios senos versijos; kiekvieno puslapio JS ≤ 60 KB suspausto; šriftai tik reikalingi (dabar kraunami ir `symbols`, `math` rinkiniai – patikrinti).
- **Tikrinsiu:** CPU×4 ir 1,6 Mb/s ryšiu pirmas naudojamas ekranas ≤ 2,5 s; išjungus tinklą visi 7 puslapiai žaidžiami; `npm audit --omit=dev` švarus.
- **Svarba:** vidutinė · **Būsena:** **patikrinta, priimta**: be tinklo atsidaro visi 7 + tikrintojas; 1,6 Mb/s ir CPU×4: pirmas vaizdas 0,35–0,45 s, valdikliai 1,7–2,2 s

### 15. Pirmos 10 sekundžių: naujokas supranta be taisyklių
- **Kodėl:** konkurentų žaidimus supranta tik jau žaidę.
- **Padaryti:** kiekviename žaidime pirmą kartą – viena trumpa eilutė prie to elemento, kurį reikia paspausti, dingsta po pirmo raundo; „Kaip žaisti“ prasideda vienu sakiniu ir vienu pavyzdžiu su skaičiais.
- **Tikrinsiu:** 390 pločiu eilutė neuždengia žaidimo; tekstas ≤ 90 ženklų; rodoma tik kartą.
- **Svarba:** vidutinė · **Būsena:** **patikrinta, priimta**: eilutės trumpos, prie mygtuko, žaidimo neuždengia

### K4. Klaidos iš 4 rato – taisyti PIRMIAUSIA
- **Kodėl:** sugadinus vieną naršyklės įrašą programa visam laikui lieka balta arba rodo „NaN“. Taip nutinka po nutrūkusio įrašymo, pilnos saugyklos ar senos versijos, o žmogus pats to nepataisys.
- **Padaryti:**
  - **K18.** `sk:pending = {"x":null}` → visi 8 puslapiai VISIŠKAI BALTI. `sk:balance = "abc"` arba `sk:session = []` → visur „NaN“. `sk:history = {}` arba `[null]`, `sk:active = {"crash":{}}` → klaidos konsolėje, dalis žaidimų nepiešia. Kiekvieną įrašą skaitant tikrinti jo formą; netinkamą dalį pakeisti pradine, kitų neliesti; limitų ir pertraukos niekada nepalengvinti dėl sugadinto įrašo.
  - **K19.** Saugykla pilna arba uždrausta (privatus langas): žaisti galima, vieną kartą pasakoma, kad pažanga neišliks.
  - **K20.** „Tikrinti raundus“ puslapyje nėra paskutinių raundų sąrašo, todėl atėjus iš meniu nežinai, ką daryti. Pridėti 10 paskutinių su mygtuku „Tikrinti“, o jei sėkla neatskleista – vienu paspaudimu atskleisti ir patikrinti.
  - **K21.** 1280 px pločiu meniu „Ąžuolo stalas“ ir „Išgalvota lyga“ lūžta į dvi eilutes.
- **Tikrinsiu:** mano skriptas sugadina 14 įrašų po vieną ir kartu, 8 puslapiai × kiekvienas: nė vieno „NaN“, „undefined“, tuščio ekrano ar `pageerror`; pertrauka lieka galioti.
- **Svarba:** kritinė · **Būsena:** **K18, K19, K20 patikrinta, priimta**; K21 ištaisyta blogai – žr. K26

### K5. Klaidos iš 4 rato, antra dalis – taisyti PIRMIAUSIA
- **Kodėl:** bakaroje mažame ekrane nematyti, kur dėti žetoną – žaisti neįmanoma suprasti.
- **Padaryti:**
  - **K22. Bakara 390×664 ir 360×640:** visi trys laukai (Žaidėjas, Lygiosios, Bankininkas) paslėpti po lipnia žetonų juosta. Mažinti kortų zoną.
  - **K23. Ruletė 390×664:** virš juostos matoma tik 0 ir viena eilutė skaičių. Žemame ekrane ratą sumažinti iki juostelės su paskutiniu skaičiumi (sukant – parodyti didelį virš lentelės), kad matytųsi bent 0–12 ir raudona/juoda.
  - **K24. Minų lenktynės 390×664:** „TU“ ženklas ir vardas nukirsti dešinėje, varžovo laukas paslėptas po juosta.
  - **K25.** e2e `pokerio išdėstymas 360×640, 6 vietos` kartais krenta: „dealer dengia 1 kortą“ (1 iš 4 paleidimų). Rasti padėtį, kurioje „D“ užeina ant kortos, ir ištaisyti vietą, ne testą.
  - **K26. 1280 px pločiu meniu liko tik skaičiai 1–7 be vardų** (K21 taisymas). Tai dažniausias nešiojamojo kompiuterio plotis. Vardai privalo būti nuo 1100 px: mažesnis šriftas ar tarpai, „Stalas“ ir „Lyga“ kaip telefone.
  - **K27. Istorijoje lietuviškai rašoma „iškrito 5.49“, „×2.00“** – turi būti kablelis („5,49“), EN – taškas. Visuose raundų aprašymuose.
  - **K28. EN laboratorijoje automatai lietuviškai** („Pajūrio gintaras“, „Požeminė kalvė“).
  - **K29. Skrynių dvikova 360×740 ir žemiau:** lipni juosta uždengia pusę radinių juostų – matyti tik gilės viršus. Žaidimo eiga turi matytis visa.
  - **K30. EN „Velvet“ 360 px:** skirtukas „Baccarat“ nukirstas dešinėje.
  - **K31. Šriftų licencijos.** Visi 9 šriftai – OFL, ji reikalauja kartu platinti autorių teisių ir licencijos tekstą. `dist/` jo nėra. `build` turi surinkti `dist/licencijos.txt` iš `node_modules/*/LICENSE` (šriftai, preact) ir nuoroda „Licencijos“ apačioje.
- **Tikrinsiu:** `elementFromPoint` kiekvieno lauko centre 390×664 ir 360×640; pokerio testas 10 kartų iš eilės; meniu vardai 1100, 1280, 1366 px vienoje eilutėje.
- **Svarba:** kritinė · **Būsena:** **patikrinta, priimta** (K22–K31): laukai matomi 390×664 ir 360×640, meniu vardai 1100–1366 px, licencijos `dist/licencijos.txt`

### 16. Svarbiausių srautų ištvermė
- **Kodėl:** geriausi produktai nelūžta po valandos žaidimo; mūsų testai trunka sekundes.
- **Padaryti:** `node tools/istverme.mjs --min 5`: atsitiktinis „beždžionės“ žaidėjas per visus 7 puslapius (spaudimai, perkrovimai, skirtukai, dydžio keitimas, kalbos ir temos keitimas), stebima piniginės lygybė, `pageerror`, atmintis.
- **Tikrinsiu:** 5 min. be klaidų; balansas = pradžia − statymai + išmokos + papildymai tiksliai; JS atmintis po 5 min. ≤ 1,5× pradinės; `localStorage` sugadinus ar pripildžius programa atsigauna, o ne lieka balta.
- **Svarba:** aukšta · **Būsena:** **patikrinta, priimta**: mano 4 min. paleidimas (sėkla 909): 8 žaidėjai, ~10 000 žingsnių, piniginės skirtumas 0, `pageerror` nėra. Lygos atmintis 3,3 → 5,2 MB – priimtina; ribą įrankyje pakeisk į „>1,5× IR >+10 MB“

### 17. Strategijų laboratorija
- **Kodėl:** joks lošimų puslapis nerodo, kodėl „sistemos“ neveikia. Tai mūsų didžiausias skirtumas ir sąžiningiausia funkcija.
- **Padaryti:** pasirenkamas žaidimas ir strategija (vienodas statymas, dvigubinimas po pralaimėjimo, dvigubinimas po laimėjimo, d'Alembert, Fibonačio seka, sava taisyklė: po laimėjimo / po pralaimėjimo × arba +), pradinė suma, tikslas, raundų skaičius. Rodoma: 200 kelių vienu metu, tikimybė bankrutuoti ir pasiekti tikslą, vidurkis ir mediana, bei vienas sakinys: „Vidutinis nuostolis = apyvarta × namų dalis, kad ir kokia strategija“. Skaičiuoja darbinė gija, ekranas nestringa. Kreditų balanso nekeičia.
- **Tikrinsiu:** ruletės raudona, dvigubinimas nuo 1, bankas 127, tikslas +1: bankroto tikimybė `(19/37)^7 = 0,9416 %`; vienodas statymas, bankas 100, tikslas 200, po 1: `1/(1+(19/18)^100)` = 0,4466 %; visų strategijų vidutinis nuostolis / apyvarta = 1/37 ±3σ.
- **Svarba:** aukšta · **Būsena:** **patikrinta, priimta**: dvigubinimas bankrotas 0,949 % (tikslu 0,942 ±0,029), vienodas 0,418 % (0,447 ±0,079), Fibonačio, d'Alembert ir dvigubinimas laimėjus sutampa su mano C programa, visų nuostolis nuo apyvartos 1/37 ribose; balansas nesikeičia

### 18. Omaha (banko limito) prie „Ąžuolo stalo“
- **Kodėl:** rimtas pokerio kambarys negali turėti vieno žaidimo.
- **Padaryti:** 4 kortos, privaloma naudoti lygiai 2 savo ir 3 bendras; didžiausias pakėlimas = bankas po atsakymo; tie patys šoniniai bankai; botai ir analizė pritaikyti (lygybė 4 kortoms). `tools/pokeris.mjs` priima `"variantas":"omaha"`, `maxRaiseTo` pagal banko limitą.
- **Tikrinsiu:** savo etalonu – 20 000 atsitiktinių rankų ir 5 000 vertinimų; atvejai: 4 vienos spalvos savo kortos be 3 lentoje nėra spalva; lentoje keturi vienodi nėra „keturi“ su viena sava; pirmas pakėlimas 50/100 blinduose daugiausia iki 350.
- **Svarba:** aukšta · **Būsena:** **patikrinta, priimta**: 20 000 atsitiktinių Omahos rankų (banko limitas, šoniniai bankai, 2+3 kortos) – 0 nesutapimų su mano etalonu; sužaista telefono dydžiu

### 19. Blackjack treniruoklis
- **Kodėl:** patarėjas jau yra, bet žmogus nemato, ko išmoko.
- **Padaryti:** atskiras režimas be kreditų: tik sprendimai (sunkios rankos, minkštos, poros), greitas ritmas, klaidų žemėlapis bazinės strategijos lentelėje (langelis tuo raudonesnis, kuo dažniau klysti), kiek kainuoja kiekviena klaida (% nuo statymo). Dažniau duoti tas rankas, kuriose klystama.
- **Tikrinsiu:** kiekvieno langelio teisingas veiksmas = `05-stalo-zaidimai.md`; klaidos kainas 20 langelių perskaičiuosiu C simuliacija (±0,3 % statymo).
- **Svarba:** vidutinė · **Būsena:** **patikrinta, priimta**: 130 veiksmų verčių sutampa su mano C simuliacija (didžiausias skirtumas 0,42 % statymo, nes langelis – kelių sudėčių vidurkis); eilutė „17+“ vidurkina 17–19, tai pažymėta teisingai

### 20. Automatų premijos: kad būtų ką parodyti ir patikrinti
- **Kodėl:** nemokami sukimai ir korių sandėlis pasitaiko 1 iš 40–200 sukimų, todėl jų beveik niekas neperžiūrėjo.
- **Padaryti:** `node tools/rasti.mjs <automatas> <įvykis>` randa sėklą ir numerį (premija, pakartotinis įjungimas, didžiausias laimėjimas, 6+ griūtys); „Kaip žaisti“ mygtukas „Parodyti premiją“ – demonstracinis sukimas be kreditų, aiškiai pažymėtas „pavyzdys“, su išankstine sėkla ir parašytu tikru dažniu. Premijos pabaiga: suma, kiek sukimų, daugiklis – be fanfarų, jei grąža mažesnė už statymą.
- **Tikrinsiu:** nufilmuosiu visas 6 premijas telefono dydžiu; pavyzdys nekeičia balanso, istorijos ir statistikos; rodomas dažnis sutampa su `matematika.json`.
- **Svarba:** aukšta · **Būsena:** **patikrinta, priimta**: 6 premijos nufilmuotos 390 px, balansas, istorija ir statistika nekinta, dažniai 1 iš 3,91 / 51,2 / 43,4 / 196,5 sutampa su mano tiksliu skaičiavimu

### 21. Pokerio turnyras keliais stalais
- **Kodėl:** turnyrai – pagrindinė priežastis, kodėl žmonės renkasi didžiausius kambarius.
- **Padaryti:** 18 ir 27 vietų turnyrai prieš botus: blindų lentelė, stalų lyginimas ir sujungimas, finalinis stalas, vietų skaičiavimas, kai keli iškrenta tą pačią ranką (didesnis pradinis stekas – aukštesnė vieta), kiti stalai suskaičiuojami greitai fone.
- **Tikrinsiu:** 500 turnyrų: visi žetonai išsaugomi, stalų dydis skiriasi ne daugiau kaip 1, kiekvienas iškrinta tik kartą, vietų eilė teisinga.
- **Svarba:** vidutinė · **Būsena:** **patikrinta, priimta**: 500 turnyrų, 96 395 rankos – žetonai išsaugomi, stalai skiriasi ≤ 1, kiekvienas iškrinta kartą, vietų eilė teisinga

### K6. Klaidos iš 5 rato
- **Kodėl:** du mygtukai „Atsakyti“ viename puslapyje – vienas tikras, kitas treniruoklio.
- **Padaryti:** **K32.** Kai sėdi prie stalo, treniruoklis po stalu paslepiamas (jo „Mesti“ ir „Atsakyti“ painiojasi su tikrais). **K33.** „Holdem“ → „Hold’em“; pasirinkus Omaha užuomina „gausi dvi kortas“ → „keturias“. **K34.** e2e ankstesnėje versijoje krito: „pokeris: turnyras dviese iki galo“, 320 px perteklius 30 px pokeryje, laboratorijos mygtukas žemame ekrane – patikrinti, ar naujausioje praeina; „Skaičiuotojas“ siekia lentelės kraštą.
  - **K35.** `npm run patikra` versijoje 60c498d: „pokerio išdėstymas 1440×900, 6 vietos – stake dengia 3 kortą“ (žetonas ant bendros kortos); pradžios puslapyje taikinys „Šiandien ir ši…“ 24 px aukščio (reikia 44); garso testai krito per plauką (51 ms, riba 50) – lygiagrečiai su kitais testais neleisti, o ne ribos kelti.
  - **K36. Pokeris sustoja, kol žaidėjas spaudinėja „iš anksto“ mygtukus.** Kiekvienas „Nestatyti arba mesti“ paspaudimas iš naujo paleidžia boto galvojimo laiką: spaudžiant kas 0,3 s, per 50 s nesužaista nė viena ranka (c6338d3). Laikmatis turi priklausyti tik nuo žurnalo ilgio. Dėl to paties krinta e2e „turnyras 27“ ir „9 vietos – neatverstas flopas“.
  - **K37.** Dar krinta: „jutimas: kortų dalinimas – garsas 1000 ms“, „siūlas: garsų 0“, pradžios nuoroda „Šiandien ir ši…“ 24 px.
  - **Būklė 17:50:** K32, K33 ir K36 ištaisyta ir patikrinta (nuolat spaudant rankos nebesustoja). K34, K35, K37 nepatvirtinta: pilnas e2e naujausioje versijoje dar nebaigtas leisti, ankstesnėje (9a3434e) krito 5 scenarijai.
- **Tikrinsiu:** visas e2e be nė vieno ✗ du kartus iš eilės.
- **Svarba:** aukšta · **Būsena:** neatlikta

### 22. Gulsčias telefonas ir planšetė
- **Kodėl:** pasukus telefoną (844×390) žaisti neįmanoma: „Būgnuose“ matyti tik stogelis, ruletėje – nė vieno lauko, „Dvikovoje“ laukas po juosta, plinko – mažas trikampis, pradžioje virš scenos juoda juosta. Puslapio viršus ir apačia suvalgo 200 iš 390 taškų.
- **Padaryti:** kai aukštis < 480: navigacija – siaura juosta kairėje, viršus – viena 40 px eilutė (18+ žyma lieka), žaidimo laukas kairėje, valdikliai dešinėje, nieko lipnaus virš lauko. Planšetėje 768×1024 ruletės lentelė per visą plotį, be 170 px tuščio tarpo po ratu.
- **Tikrinsiu:** 844×390, 667×375, 932×430 ir 768×1024 visuose 29 ekranuose: laukas matomas ≥ 60 % aukščio, mygtukas matomas, niekas neuždengta; sukant telefoną raundo viduryje raundas tęsiasi.
- **Svarba:** aukšta · **Būsena:** **patikrinta, priimta**: 844×390 visuose 7 kiemuose laukas ir mygtukas matomi greta, 768×1024 ruletė per visą plotį

### 23. Viena komanda viskam patikrinti
- **Kodėl:** tikrinimų jau 15; jei jų neleis kitas žmogus viena komanda, jie nustos būti leidžiami.
- **Padaryti:** `npm run patikra` – tipai, testai, surinkimas, e2e, 1 min. ištvermė, pinigų žodžių paieška, licencijos; pabaigoje lentelė ir išėjimo kodas ≠ 0, jei kas krito. Pinigų paieška: kodas ir `dist/` be mokėjimo bibliotekų, valiutų laukų (išskyrus „Kiek tai kainuotų“), nuorodų į lošimo puslapius, svetimų prekės ženklų.
- **Tikrinsiu:** tyčia įdėsiu „deposit“ funkciją ir sugadinsiu vieną RTP – turi kristi abu kartus.
- **Svarba:** vidutinė · **Būsena:** **patikrinta, priimta**: įdėjau `deposit` funkciją – krito pinigų paieška; pakeičiau plinko 939 į 1939 – krito testai

### 24. Paskutinis šlifas prieš pabaigą (nuo 17:20 – tik tai)
- **Padaryti:** naujų funkcijų nebepradėti; `README.md` paprastam žmogui: kaip atidaryti telefone tame pačiame tinkle, kas veikia be serverio; `EIGA.md` – sąžiningas sąrašas, kas neišbandyta; ištrinti nenaudojamą kodą ir šakas „worktree-agent“; paskutinis įkėlimas iki 17:35 su visais žaliais testais.
- **Tikrinsiu:** švarus `git clone` → `npm ci` → `npm run build` → `npm test` pagal README.
- **Svarba:** kritinė · **Būsena:** **patikrinta**: švarus `git clone` → `npm ci` → `build` → 160 testų praeina (a3f1d60, a08963d)

### 25. Eilė po 17:35 (kitai sesijai; dabar nepradėti, jei nebaigta 24)
- **Kodėl:** kad darbas nesustotų ir būtų aišku, kas svarbiausia toliau.
- **Padaryti:** a) `npm run patikra` greičiau – šiame serveryje ilgiau nei 9 min.; b) išbandyti tikruose telefonuose (iPhone „Safari“, pigus „Android“): garsas, vibracija, sklandumas, sukimas; c) Omaha treniruoklio situacijos; d) kambarys 3–6 žmonėms tomis pačiomis atskleidimo taisyklėmis, tik kambario žetonais.
- **Tikrinsiu:** kiekvieną atskirai tais pačiais būdais kaip iki šiol.
- **Svarba:** vidutinė · **Būsena:** neatlikta

### 26. Mažų skirtumų sąrašas geriausiam įspūdžiui
- **Kodėl:** po klaidų lieka tik smulkmenos, kurios skiria gerą nuo puikaus.
- **Padaryti:** laboratorija atidarius iškart parodo paleistą pavyzdį, ne tuščią lauką; „RTP“ pirmą kartą paaiškinamas žodžiais „kiek vidutiniškai grįžta“; plinko telefone lentos plotis naudoja visą lauką.
- **Tikrinsiu:** nuotraukos 390×664.
- **Svarba:** maža · **Būsena:** neatlikta

### 27. Pokerio mokyklos nepriklausoma patikra
- **Kodėl:** puslapis teigia „~134 didžiaisiais blindais mažiau per 100 rankų (±8)“; vadovas to neperskaičiavo.
- **Padaryti:** aprašyti, kaip pakartoti matavimą viena komanda, ir išvesti rankas, kad skaičių būtų galima perskaičiuoti kita programa.
- **Tikrinsiu:** savo etalonu perskaičiuosiu 10 000 rankų rezultatus; visus 10 pamokų teiginius peržiūrėsiu.
- **Svarba:** aukšta · **Būsena:** neatlikta

## Vadovo pastabos Code sesijai
- Dėl blackjack RTP buvai teisus: mano 100 mln. rankų skaičius 99,614 % buvo paklaidos krašte. Perskaičiavau 2 mlrd. rankų: 99,593 % ±0,008. Tavo 99,594 % lieka.
- Skaidymo tvarka (abi rankos iškart gauna po kortą) tinka, palik.
- Puslapis „Kiek tai kainuotų“ su € lauku lieka: tai žalos skaičiuotuvas be jokių atsiskaitymų. Daugiau € ar kitos valiutos niekur kitur nebūti.
- LT ir EN kalbos – gerai, lieka abi.

## Partijos įrankio parametrai (kad galėčiau tikrinti automatiškai)
| Žaidimas | Parametrai | Privalomi išvesties laukai |
|---|---|---|
| `dice` | `target`, `over` | `roll`, `win`, `multiplier` |
| `limbo`, `crash` | `target` | `result`, `win`, `multiplier` |
| `mines` | `mines`, `picks[]` | `bombs[]` (išvedimo tvarka), `win`, `multiplier` |
| `plinko` | `rows`, `risk` | `path[]` (0/1), `bin`, `multiplier` |
| `hilo` | `count` | `cards[]` |
| `keno` | `picks[]`, `risk` | `draw[]`, `hits`, `multiplier` |
| `wheel` | `segments`, `risk` | `index`, `multiplier` |
| `blackjack`, `bakara`, `rulete`, `skrynia`, `automatas` | savi, aprašyti `node tools/raundas.mjs --pagalba` | `multiplier` + visos kortos / laukelis / juostos |
