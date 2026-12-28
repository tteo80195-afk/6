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
| 7. „Būgnai“ | padaryta |
| 8. „Išgalvota lyga“ | padaryta |
| 9. „Dvikova“ | padaryta |
| 10. Vanduo ir šlifas | padaryta |
| 11. Prieinamumas | padaryta |
| 12–15. Pokerio gylis, „Tavo matematika“, žemas ekranas, tikrintojas | padaryta |
| 16. Ištvermė | padaryta, žr. žemiau |
| 17. „Strategijų laboratorija“ | padaryta |
| 18. Pot-limit Omaha | padaryta |
| 19. Blackjack treniruoklis | padaryta |
| 20. Automatų premijos | padaryta |
| 21. Turnyrai keliais stalais | padaryta |
| 22. Gulsčias telefonas ir planšetė | padaryta |
| 23. `npm run patikra` | padaryta |
| Užsakovo 16:55: sveikata, 320 px, pokerio mokykla, taisyklės, anglų kalba | padaryta |
| Užsakovo 17:00: išmatuota mokyklos nauda, 7 nepriklausomi kritikai | padaryta |

## Pataisos po patikrų (K1–K9 ir užsakovo pastabos)
- K1: crash ir limbo didysis skaičius raundo pabaigoje lygus istorijai; e2e tikrina 14 raundų iš eilės.
- K2: 2, 6 ir 9 vietų stale 360, 390 ir 1440 px pločiu niekas nedengia bendrų kortų; matuojami tikri stačiakampiai visą ranką.
- K3: 18+ žyma telefone turi savo juostelę virš apatinės navigacijos ir nebenuslenka.
- K4: „Laisvas stalas“ / „Open table“. K6: „Atsiimti“, o crash žaidime – „Sustoti“ (užsakovo prašymas).
- K5: po rankos rezultatas keitėsi ir anksčiau, bet per ranką likdavo senas. Dabar statymas matomas juostoje iškart, kaip kituose žaidimuose. Dienos pralaimėjimas keičiasi po rankos, o sėdant tikrinama visa prie stalo nešama suma.
- K7: `npm run e2e` pats paleidžia ir sustabdo serverį. K8 ir K9 padaryta.
- Visi 7 kiemai jau yra, todėl laikinos žymos „netrukus“ nebeliko.
- Kreditų tvermė: `node tools/pokeris.mjs --tverme 1000000` – 1 mln. rankų ilgomis sesijomis, 141 491 su šoniniais bankais, suma nepakito nė karto.

## Kaip patikrinta
- `npm test`: 12 iš 12 SG1 vektorių bitas į bitą, SHA-256/HMAC sutikrinta su `node:crypto`, lentelių RTP sutampa su duomenimis.
- `tools/raundas.mjs` palygintas su vadovo Python etalonu: 10 000 iš 10 000 raundų kiekvienam iš 7 išvedimų.
- 46 greitųjų žaidimų nustatymai × 10 mln. raundų (`src/data/rtp.json`).
- Ruletė: 157 laukai, kiekvieno RTP lygiai 36/37. Bakara: tiksli enumeracija 45,8597 / 44,6247 / 9,5156 %, simuliacijos po 10 mln.
- Blackjack: 100 mln. rankų mano varikliu – 99,580 % (±0,035, 3σ). **Užduotyje nurodyta 99,614 % yra šiek tiek per daug:** paleidau `tikrinimas/bj.c` su 4 kitomis sėklomis po 500 mln. rankų ir gavau 99,594 % (±0,008). Programoje įrašyta 99,594 %, ekrane – 99,6 %.
- Pokeris: 26 iš 26 taisyklių atvejų, 6000 iš 6000 rankų porų, visų 2 598 960 penkių kortų rankų kategorijų skaičiai, žetonų suma pastovi per 20 000 atsitiktinių rankų (2–9 žaidėjai) ir 100 000 botų rankų (`node tools/botai.mjs 100000`). Botų VPIP/PFR nuo užsibrėžtų skiriasi ne daugiau kaip 4 proc. punktais.
- Skrynios: svoriai sumuojasi į 1 000 000, RTP 96,000 %. `node tools/skrynios.mjs`: po 1 mln. kiekvienos iš 12 skrynių atidarymų, χ² p nuo 0,13 iki 0,99; dvikovose visos vietos laimi vienodai dažnai (|z| ≤ 2,0).
- Automatai: 4 iš 6 RTP suskaičiuotas tiksliai, 2 krentančių – iš simuliacijos. Nepriklausoma C programa (`tools/automatai.mjs`) kiekvienam sužaidė po 1 mlrd. sukimų. Ji rado tikrą mano klaidą: „Observatorijoje“ teleskopais prasidedanti linija mokėjo per mažai. Ištaisyta, dabar visi skirtumai iki 1,6 paklaidos.
- Išgalvota lyga: visi vadovo futbolo ir teniso vektoriai sutampa iki 0,00005. `node tools/lyga.mjs`: po 200 000 rungtynių, didžiausias rodytos ir tikros tikimybės skirtumas prieš rungtynes 0,46 proc. punkto, gyvos kainos taip pat telpa į paklaidas (|z| ≤ 2,2).
- `npm run e2e`: vartai visuose puslapiuose, balansas = pradžia − statymai + išmokos, dvigubas paspaudimas, raundas po perkrovimo, du skirtukai, tempas, limitai ir pertrauka.
- Lygos raundų simuliacijose po 10 mln. vienas iš baigtų variantų (futbolas „1“) nukrypo z = −2,51; tarp kelių dešimčių bandymų tai tikėtina, bet stebima. Visi 7 variantai suskaičiuoti.
- Dvikova: `node tools/dvikovos.mjs` – po 1 mln. dvikovų, abi vietos laimi po 50 % (|z| ≤ 1,5); 10 mln. simuliacijos kiekvienam iš 7 žaidimų, |z| ≤ 1,9. Turnyrų prizų suma lygi įnašams bet kokiam įnašui.
- Kambariai: `npm run kambariai`. Du tikri naršyklės langai žaidžia per serverį; patikrinta: dingęs langas (raundas baigiasi po 10 s), abu dingę, tas pats vardas, trečias žaidėjas, pakeistas slaptas skaičius, statymas daugiau nei turima, serverio perkrovimas.
- Prieinamumas (`node tools/e2e.mjs prieinamumas`, `… klaviatūra`): axe-core be rimtų ar kritinių klaidų visuose 37 ekranuose ir amžiaus bei piniginės languose (390 px – naktinė tema, 1280 px – dieninė); lietimo taikiniai bent 44×44 px; 200 % mastelis be šoninio slinkimo (640 px, telefone 320 px); kiekviename kieme bent vienas raundas sužaistas vien klaviatūra; fokusas matomas ir neuždengtas.
- Ta pati patikra rado ir ištaisytos tikros klaidos: telefone apatinė juosta dengė puslapio apačią su pagalbos nuoroda; piniginės lange fokusas likdavo už lango; blackjack draudimui nebuvo klavišų; kai kurių lygos komandų spalvos buvo per blankios.
- Greitis: dice ir limbo rezultatas per 112–129 ms (įprastu ir greituoju režimu). Pirmas vaizdas su 4 kartus sulėtintu procesoriumi – 0,25–0,53 s, puslapis 175–248 KB. Matuota šiame serveryje, ne tikrame telefone.
- Pagrindinio puslapio vanduo perrašytas, dryžių nėra 390, 1440 ir 2560 px plotyje (peržiūrėta nuotraukose, programinis WebGL).

### K10–K13 (2 rato pataisos)
- K10: telefone prie kiekvieno varžovo yra žymė „botas“ (ir atkūrimo lange).
- K11: 360×640, 360×740 ir 390×844 ekranuose tavo lentelė, kortos ir „D“ matomi visi: fetro aukštis skaičiuojamas iš likusios vietos, o ne iš fiksuoto dydžio. Tikrina griežtesnis `pokerio išdėstymas` testas (12 variantų).
- K12: „Miško šventė“ su 4× lėtinimu – p95 16,8 ms trijuose matavimuose iš eilės (buvo 33 ms). Pirmi 2–3 kadrai po paspaudimo dar būna 33–67 ms.
- K13: linija jungia tik gretimus laimėjusius langelius.

### 12 užduotis ir 15:30 patikros punktai
- `node tools/pokeris.mjs --lygybe`: žinomos rankos skaičiuojamos tiksliai (dviem prieš flopą – visos 1 712 304 lentos, 0,2 s). 200 atsitiktinių flopo ir turno situacijų sutapo su vadovo nepriklausomu vertintoju. Visos 200 situacijų iš `pokerio-lygybes.json` (2–4 rankos, ir prieš flopą) taip pat sutampa.
- Treniruoklis: 240 situacijų, 5 rūšys × 3 lygiai, atsakymas paprastais žodžiais. Testas tikrina, kad kiekvienas atsakymas išplaukia iš parodytų skaičių.
- „Pakartok šį sprendimą“ rankos atkūrime, „Silpnos vietos“ su savaitės 3 dažniausiomis klaidomis ir treniruoklio rezultatais.
- „Tavo matematika“: vidurkis, sėkmė, nuostolis per valandą kiekviename kieme ir 1 000 žaidėjų animacija.
- Kambariai: kreditų juose ir anksčiau nebuvo, dabar pervadinta į taškus. Testas su dviem atskirais profiliais: vienam tyčia pralaimėjus viską, abiejų balansas, istorija ir limitai nepasikeičia.

### K14–K17 ir 13 užduotis
- K14: turnyro antraštė visada ant geltono pagrindo, už įstrižainės neišlenda nuo 320 iki 1440 px, lietuviškai ir angliškai (testas `antraštė`).
- K15: 390×664 ir 360×640 ekranuose pagrindinis mygtukas matomas ir neuždengtas visuose žaidimuose be slinkimo, statymo suma telpa, minų langeliai bent 44 px (testas `žemas`).
- K16: „pirmoms vietoms“, „Dalyvauti“, angliškai taip pat.
- K17: priežastis – naršyklė savo skaičių kartais atskleisdavo du kartus. Dabar tik kartą, sena klaida dingsta pasikeitus būsenai, o tekstas pasako, kas negerai.
- Savarankiškas tikrintojas `dist/tikrintojas.html`: vienas skaitomas failas be ryšių. Sutampa 12 vektorių, visi žaidimų nustatymai (bent po 20 raundų) ir 24 000 automatų sukimų. Tikroje naršyklėje be tinklo patikrinti tikri 8 žaidimų raundai. Pokeryje tikrinamos tik kortos, ne laimėta suma. Vieno raundo įrašas kopijuojamas „Tikrinti“ puslapyje.

### 14 užduotis: be interneto ir greitai
- Po pirmo apsilankymo per serverį visi 7 kiemai, simuliacija ir tikrintojas veikia išjungus tinklą (testas `be interneto` 5 kiemuose sužaidžia raundą, stalas ir lyga atsidaro). Puslapiai pirma imami iš tinklo, todėl sena versija neužstringa. Pranešimų nėra.
- Suspaustas puslapio JS: 34–59,7 KB (buvo iki 89,6), CSS atskirai 7–10 KB. Šriftų rinkmenų 18 vietoj 40: liko tik lotyniškos.
- 1,6 Mb/s, 150 ms delsa ir 4× lėtesnis procesorius: pirmas vaizdas 0,8–1,2 s, mygtukai naudojami po 1,7–2,0 s. Matuota šiame serveryje, ne tikrame telefone.
- `npm audit --omit=dev`: 0 pažeidžiamumų.

### 15 užduotis: pirmos 10 sekundžių
- Kiekviename iš 29 ekranų pirmą kartą virš mygtuko yra viena eilutė iki 60 ženklų. Dingsta po pirmo raundo, antrą kartą nerodoma (testas `naujokui`).
- „Kaip žaisti“ prasideda vienu sakiniu ir vienu pavyzdžiu. Pavyzdžių skaičius unit testas perskaičiuoja iš tikrų išmokų lentelių. Kur išmoka mažesnė už statymą, taip ir parašyta.

### 16 užduotis: ištvermė
`node tools/istverme.mjs --min 5`: du „chaoso“ žaidėjai (visi puslapiai, du skirtukai, perkrovimai, keturi dydžiai, kalba) ir po vieną žaidėją kiekviename kieme be perkrovimo. Piniginės lygybė tikrinama iki vieneto kas penkis žingsnius.
Pirmi paleidimai rado tikrų klaidų, visos pataisytos:
- iš kito skirtuko gauta reikšmė buvo rašoma atgal ir galėjo užkloti naujesnę (piniginė nesutapo);
- du skirtukai vienu metu įskaitydavo lygos kuponus ir vienas kito statistiką nutrindavo; dabar įskaito tik matomas skirtukas, o automatinis žaidimas sustoja, kai puslapio nematai;
- automatas lūždavo gulsčiame telefone (844×390);
- uždarius skrynią vidury ridenimo atsirasdavo klaida;
- sugadinta naršyklės saugykla kai kuriuose puslapiuose palikdavo baltą ekraną. Dabar netinkamos reikšmės atmetamos, o jei puslapis vis tiek nepasileidžia, rodomas mygtukas „Atkurti“ (kreditai ir limitai lieka). Patikrinta 192 atvejais;
- pilna saugykla: žaisti galima, puslapis apie tai įspėja.

Galutinės versijos 1 min. paleidimas – žr. „Paskutinė patikra“.

### 16:15 patikros radiniai
- „Transition was aborted“: pranešimas sugautas. Kartu paaiškėjo, kad perėjimo animacija dažnai apskritai neįvykdavo, nes stilius ateidavo per vėlai; dabar įvyksta.
- Kupono „×“ – 44×44 px.
- Pirmas vaizdas (1,6 Mb/s, 150 ms delsa, procesorius ×4 lėtesnis): 0,26–0,30 s, buvo 0,8–1,2 s (mano matavimas; tavo 2,1 s matuota kitaip). Didžiausias elementas – iki 1,5 s, naudotis galima po 1,5–2,0 s.

### Jutimas: vienas momentas kiekvienam kiemui
Viršuje – prieš, apačioje – po. Kadrai iš tikros naršyklės, 390 px.

| Kiemas | Kas pasikeitė |
|---|---|
| Blyksnis | Siūlas dreba ir dūzgia tuo aukščiau, kuo labiau įtemptas. Tai priklauso tik nuo aukščio, todėl trūkimo neišduoda. Trūkęs susiraito ir nukrenta, o aitvaras ramiai nusklendžia |
| Ąžuolo stalas | Kortos dalijamos po vieną nuo mygtuko, slysta ir atsigula su garsu; tavosios atverčiamos išdalijus visas. Žetonai nukeliauja laimėtojui |
| Skrynios | Skrynia pritūpia, spragteli skląstis, dangtis girgžda ir atsiremia. Šviesa visada vienoda, radinio neišduoda |
| Būgnai | Būgnas atvažiuoja greitai ir atsitrenkia į fiksatorių. Visi penki sustoja ir skamba vienodai, paskutinis nepristabdomas |
| Aksomas | Telefone ratas sukimo metu priartėja. Ritimosi garsas žemėja kartu su rutuliuku, tada penki vis tylesni stuktelėjimai |
| Išgalvota lyga | Smūgis, kamuolys tinkle, tik tada užrašas ir minios garsas. Vienodai abiem komandoms, nesvarbu, už ką spėta |
| Dvikova | Moneta pakyla, krenta su svoriu ir du kartus atšoka. Taškas užsidega tik jai nukritus |

![Aitvaras](eiga/jutimas-aitvaras.webp)
![Kortos](eiga/jutimas-kortos.webp)
![Skrynia](eiga/jutimas-skrynia.webp)
![Būgnai](eiga/jutimas-bugnai.webp)
![Ruletė](eiga/jutimas-rulete.webp)
![Įvartis](eiga/jutimas-ivartis.webp)
![Moneta](eiga/jutimas-moneta.webp)

- Garsas ir vaizdas: testas `jutimas` matuoja Web Audio ir animacijų laiką, riba 50 ms. Tikro telefono garsiakalbio delsos (ypač „Bluetooth“) taip išmatuoti negalima.
- Vibracija: smūgių metu, vienoda laimint ir pralaimint, išjungiama profilyje. iPhone „Safari“ vibracijos puslapiams neleidžia.
- Garsų ausimis neklausiau – to čia padaryti negaliu, tikrinau tik laiką, aukštį ir garsumą skaičiais.

Kadrų dažnis 390×844 ekrane, procesorius sulėtintas 4 kartus, serveryje be vaizdo plokštės: aitvaras 56, pokeris 59, skrynios 58, lyga 58, moneta 58 kadrai/s. ruletės ratas 58 (buvo 43, dabar ratas nupiešiamas kartą ir tik sukamas). **Lėčiausi – būgnai: 52 kadrai/s**, nes simboliai tapo iškilūs. Tikrame telefone nematuota.

### Nauja po 16:15
- **Strategijų laboratorija** (`laboratorija.html`): 6 statymo sistemos, 9 žaidimai, tūkstančiai žaidėjų. Dvigubinimas ruletėje sutampa su tikslia formule.
- **Omaha**: lygiai 2 savos ir 3 stalo kortos, kėlimo riba – bankas. 20 000 rankų palyginta su visų derinių perrinkimu. Rankų analizė Omahoje tik apytikslė, taip ir parašyta.
- **Blackjack treniruoklis**: kiekvienos klaidos kaina, klaidų žemėlapis. Kainos nuo C simuliacijos skiriasi iki 0,21 % statymo.
- **Automatų premijos**: „Parodyti premiją“ be kreditų ir tikras jos dažnis kiekviename automate.
- **Turnyrai 18 ir 27 vietų** keliais stalais. 500 turnyrų iš eilės: žetonų suma nekinta, stalai skiriasi ne daugiau kaip vienu žaidėju.
- **Maži telefonai (K22–K31)**: bakaros laukai, ruletės 0–12 ir raudona/juoda, minų laukas, skrynių dvikova matomi be slinkimo 390×664 ir 360×640. Meniu vardai matomi nuo 1100 px. Lietuviškoje istorijoje – kablelis. `dist/licencijos.txt` su šriftų ir bibliotekų licencijomis.
- **320 px**: nauja patikra eina per visus ekranus, visas 12 skrynių ir kiekvieno žaidimo simuliaciją abiem kalbomis. Rado 6 per plačius puslapius, visi pataisyti.

### Pokerio mokykla
10 interaktyvių pamokų (`mokykla.html`), kiekviena baigiasi 5 rankomis prieš botą mokyklos žetonais. Nauda išmatuota `node tools/mokykla.mjs`: 120 240 rankų kiekvienam lygiui, 6 vietų stalas, tie patys botai, tos pačios kortos.

| Po pamokos | Didž. blindų per 100 rankų | Pokytis |
|---|---|---|
| 0, naujokas | −123,4 ± 8,1 | |
| 1. Kortos ir kombinacijos | −110,8 | +12,6 ± 1,5 |
| 2. Kaip vyksta ranka | −109,7 | +1,1 ± 0,2 |
| 3. Ką gali daryti | −90,3 | +19,4 ± 6,2 |
| 4. Kurias rankas žaisti | −30,8 | **+59,6 ± 6,0** |
| 5. Vieta prie stalo | −22,4 | +8,3 ± 3,4 |
| 6. Penkios iš septynių | −19,0 | +3,4 ± 1,8, neįrodyta |
| 7. Šansas pagerėti | −12,8 | +6,2 ± 1,4 |
| 8. Banko šansai | −13,7 | −0,9 ± 0,9, naudos nėra |
| 9. Kada mesti | −2,6 | +11,1 ± 2,5 |
| 10. Kiek statyti | +10,3 ± 3,3 | +12,9 ± 1,9 |

Iš viso **+133,7 ± 7,9**. Ankstesnis nepriklausomas paleidimas (kita sėkla, 150 120 rankų) davė +142,8 ± 7,0.

Ko tai neįrodo:
- Mokinys – programa, ne žmogus: taisykles ji taiko be klaidų. Su tikrais naujokais nebandyta.
- Dydis priklauso nuo to, kokį naujoką įsivaizduojame. Mūsiškis žaidžia 62 % rankų ir dažniausiai tik atsako.
- 2 pamokos nauda (nemesti, kai mokėti nereikia) programoje nepasireikštų: tokio mygtuko ten nėra.
- 8 pamokos taisyklė pirmame variante net kenkė (−2,4 ± 0,9), todėl pataisyta: kai abu dar turi žetonų, užtenka dviejų trečdalių kainos.

### Nepriklausoma kritika: 3 silpniausios vietos kiekviename kieme
Septyni atskiri kritikai palygino kiekvieną kiemą su geriausiomis pasaulio svetainėmis, tada savo radinius sutaisė. Šansai, išmokos ir tempo ribos nekeisti. Kiekvienas kiemas gavo savo testą (`tools/e2e/31`–`37`).

| Kiemas | Buvo silpna | Dabar |
|---|---|---|
| Blyksnis | 320 px ekrane lauko turinys nukirptas; sprendimo skaičiai ne ten, kur žiūri; raundas nepalieka pėdsako | telpa viskas; „Sustoti“ rodo gyvą sumą, matuoklėje galima įrašyti tikimybę; kritulys rodo kritimo vietas šalia tikimybės |
| Ąžuolo stalas | tuščias laukimas iki 7 s; grubus statymo dydis; nesimato, kaip žaista | ėjimas iš anksto; − / + ir tiksli suma; rankos eiga ir varžovo įpročiai iš viešų veiksmų |
| Skrynios | blanki radinio akimirka; dvikova be įtampos; šansai tik skaičiais | juostos atsiskleidžia po vieną; gyva galimybė laimėti; šansų juosta ir „vidutiniškai kartą per N“ |
| Būgnai | premija be akimirkos; plokšti simboliai; sunku perskaityti laimėjimą | premija turi savo sceną; iškilūs simboliai; suma ant laimėjusių simbolių |
| Aksomas | ruletė nerodo, ką dengia statymai; kortos tiesiog atsiranda; patarėjas už ekrano | „Dengia 20 iš 37“ ir kiekvieno statymo rezultatas; kortos iš dėžutės; patarimas tarp kortų |
| Išgalvota lyga | lėtas kuponas; rungtynės be pasakojimo; kaina keičiasi tyliai | greitas sąrašas; „Eiga“ ir „Statistika“; ▲/▼ ir perspėjimas, jei koeficientas krito |
| Dvikova | dvikova be įtampos; turnyro tinklelis nematomas telefone; sąžiningumas neskaitomas | gyva galimybės juosta; tinklelis – scena; trys žingsniai ir „O jei kas pakeistų skaičių?“ |

Liko: keno langeliai 320×640 ekrane apie 38×36 px (ne 44); telefone iki 700 px aukščio pokeryje nėra tikslios sumos lauko; skrynių lentynoje dar nematyti, kas viduje.

### Tempas ir sveikata
- Po 30 min. (galima keisti) rodoma sesijos santrauka: laikas, raundai, rezultatas ir kiek būtų vidutiniškai. Mygtukai „Pailsėti 15 min.“, „Baigti“, „Tęsti“. Pasirodo tik raundui pasibaigus ir sustabdo automatinį žaidimą.
- „Tavo matematika“ turi „Šiandien“ ir „Savaitė“: laikas, raundai ir rezultatas kiekvieną dieną.
- Limitas griežtėja iškart, o padidėja arba išsijungia tik po 24 val.; per tą laiką galima persigalvoti. „Ištrinti duomenis“ jo nepanaikina. Testai: `node tools/e2e.mjs sveikata`.
- Ko negalima apsaugoti: kas pakeičia kompiuterio laikrodį arba pats išvalo naršyklės saugyklą, limitą apeina. Be serverio kitaip neišeina.

### Ištvermės radinys: raundas dviejuose skirtukuose
Atsitiktiniai žaidėjai rado, kad vienas skirtukas galėjo prikelti kitame jau baigtą raundą kartu su statymu (balansas nesutapo 10–12 kreditų). Pataisyta minose, hi-lo, aitvare, blackjack ir turnyre. Testas `du skirtukai`: senoje versijoje minų atvejis krenta, naujoje visi praeina.

### Paskutinė patikra (17:52)
- Švarus `git clone` → `npm ci` → `npm run build` → `npm test`: 160 iš 160 testų.
- Visi naršyklės testai: praėjo 210 iš 211. Krito „turnyras 27“: testas pirmoje rankoje pats atsakydavo į „viskas“ ir iškrisdavo. Testas pataisytas ir praėjo 3 iš 3, bet viso rinkinio po to nebekartojau. **Dviejų visiškai žalių paleidimų iš eilės, kurių prašė vadovas (K6), nebuvo.**
- Ištvermė, 1 min. kiekvienam kiemui: visuose balansas sutampa (skirtumas 0), atmintis neauga daugiau kaip 1,34 karto, 192 sugadintos saugyklos atvejai atlaikyti. Ilgesnio nei 1 min. paleidimo su šia versija nebuvo.
- K36 (pokeris sustoja spaudinėjant „iš anksto“): ištaisyta, spaudžiant kas 0,3 s rankos eina toliau.
- Žinomi nepatikimi testai: apkrautoje mašinoje kartais krenta garso laiko ir perkrovimo testai.

## Neveikia arba nebaigta
- Komandų vardus greitai patikrinau paieškoje, sutapimų su tikrais klubais neradau, bet tai nėra išsami patikra.
- Kambariai veikia tik paleidus serverį (`npm run kambariai`); be jo puslapis tai aiškiai parašo. Serveris niekur neskelbiamas, internete nebandytas.
- Ekrano skaitytuvu (NVDA, VoiceOver) ausimis neklausyta, tikrinta tik automatiškai.
- „p95 kadro trukmė su 30 lašų ir 4× lėtinimu“ dar neišmatuota. Būgnai su 4× lėtinimu nesiekia 60 kadrų/s (52).
- Tikrais telefonais niekas nebandyta: nei garsas, nei vibracija, nei sukimas. Visi matavimai – kompiuterio naršyklėje.
- Pokerio mokykla su tikrais naujokais nebandyta. Pradžios ir pabaigos testas turi po 10 sprendimų, todėl vieno žmogaus rezultatą stipriai lemia atsitiktinumas.
- Pokerio rankų analizė apytikslė: varžovų diapazonai spėjami iš jų veiksmų. Mano paties 1 mln. naujų rankų porų nelyginta su nepriklausomu vertintoju.

### Kitai sesijai
- 27 užduotis: matavimas pakartojamas viena komanda (`node tools/mokykla.mjs`, apie 6 min.), bet rankų išvedimo, kad skaičių būtų galima perskaičiuoti kita programa, dar nėra. Kol to nėra, 134 ± 8 patikrintas tik mūsų pačių kodu.
- 25 ir 26 užduotys nepradėtos.
- Du kartus iš eilės paleisti visą `npm run e2e` ramioje mašinoje.

### 17:40 patikros punktai
- Perėjimo klaida „Transition was aborted“: dabar gaudoma prie šaltinio (`pageswap`, `pagereveal`) ir per `unhandledrejection`. Pati klaida mano naršyklėje neatsikartojo (288 greiti perėjimai iš serverio ir iš disko), todėl pataisa pagrįsta kodu, ne atkartotu gedimu.
- 5 svarbiausi kiti darbai: 1) išbandyti tikruose telefonuose; 2) mokykla su tikrais naujokais; 3) mokyklos skaičių perskaičiuoti nepriklausoma programa; 4) du visiškai žali viso e2e paleidimai iš eilės; 5) būgnai 60 kadrų/s lėtame telefone.
