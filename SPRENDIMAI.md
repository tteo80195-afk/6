# Sprendimai ir abejonės

## Ribos
- **Tik žaidimo kreditai.** Nėra įnešimų, išėmimų, kriptovaliutų, pirkimo, prizų ar kvietimų, ir kode tam nepalikta vietų. Kreditai nemokamai papildomi iki 10 000, kai lieka mažiau nei 1 000. Dienos premijų nėra: jos skirtos žmogui sugrąžinti.
- **Kiti žaidėjai – botai.** Visur, kur atrodo, kad žaidžia kiti, parašyta „botas“.
- Prekės ženklas „Septyni kiemai“ (vadovo sprendimas; pirminis mano variantas buvo „Molas 7“). Bendriniai žanrų vardai (crash, keno, blackjack) palikti kaip paaiškinimai.

## Sąžiningumas
- **„Serverio“ sėkla be serverio.** Puslapis veikia naršyklėje, todėl serverio sėklą sukuria ir saugo ta pati naršyklė. Ją galima rasti `localStorage`. Taip ir parašyta tikrinimo puslapyje. Pilnam įrodymui reikėtų tikro serverio.
- Protokolas SG1 pagal vadovo specifikaciją: 53 bitų skaičiai.
- Keičiant kliento sėklą visada keičiama ir serverio sėkla. Su pradėtu raundu keisti negalima, nes atskleistų, pvz., minų vietas.
- **RTP 99 % greituosiuose žaidimuose** pagal vadovo lenteles; žaidime rodomas tikslus konkretaus nustatymo RTP su nukirtimo iki 4 skaitmenų paklaida.
- Garsas pagal nutylėjimą išjungtas. Laimėjimo garsas ir spalva – tik kai grąžinta **daugiau** nei pastatyta. ×0,5 išmoka nešvenčiama.
- Ratas stoja ties sektoriaus viduriu, būgnai nelėtėja „laukdami“ – jokių dirbtinių „beveik“.
- Aitvarui (crash) suveikus automatiniam išėmimui iškart parodoma, kur siūlas trūko, ir galima žaisti toliau.
- Perkrovus puslapį skrydžio metu raundas tęsiasi pagal laikrodį, kaip būtų serveryje.

## „Aksomas“
- Blackjack RTP skaičiuojamas nuo pradinio statymo: 1 + grynasis rezultatas. Papildomi dubliavimo ir skaidymo statymai grąža nelaikomi (kitaip išeitų klaidinantys 113 %). „Tavo faktinis“ rodomas nuo visų pastatytų kreditų.
- Patarėjas rekomenduoja lentelės ėjimą, o šalia rodo kiekvieno veiksmo vertę, suskaičiuotą iš tiksliai likusių kortų. Skaidymo vertė – artinys (rankos laikomos nepriklausomomis). Kai lentelė ir tiksli vertė skiriasi, tai parašoma.
- Ruletės „paskutiniai skaičiai“ rodomi be „karštų“ ir „šaltų“ skaičių: jie nieko nereiškia.

## „Ąžuolo stalas“
- Banko mokesčio (rake) nėra: botai žaidžia išgalvotais kreditais, imti iš ko nėra prasmės. Todėl RTP čia nerodomas, rodomas tik rezultatas.
- Kreditai pernešami prie stalo kaip žetonai ir atsistojus grįžta. Pralaimėjimo limitas tikrinamas visai atsinešamai sumai.
- Botams paduodama tik vieša būsena, tipas `VieszaBusena` svetimų kortų lauko neturi. Botų stekai papildomi patys.
- Analizė naudoja spėjamus varžovų diapazonus, ne tikras jų kortas. Taip vertinamas sprendimas, o ne sėkmė. Atkūrime tikros tikimybės rodomos atskirai.
- Kol skirtukas nematomas, nauja ranka nepradedama, kad blindai nemokėtų už tave.

## „Skrynios“
- Dažniausio radinio vertė ir svoris išvesti taip, kad RTP būtų 96,000 %, todėl kai kurios vertės neapvalios (pvz., 161,66).
- Tarp atidarymų 2,5 s, kaip automatuose: pagal pojūtį tai artimiausias žaidimas.
- Juostos kaimynai yra piešinys ir traukiami naršyklės atsitiktiniais skaičiais pagal tikrus svorius. Apie tai parašyta žaidime.
- Dvikovos lygiosios: bankas dalijamas po lygiai, o ne metamas papildomas burtas. Taip paprasčiau patikrinti.
- Daiktų inventoriaus nėra: radinys iškart virsta kreditais.

## „Būgnai“
- Automatinio sukimo ir „turbo“ nėra. Mygtukas „Praleisti animaciją“ tik sutrumpina rodymą, tarp sukimų vis tiek 2,5 s.
- Būgnai stoja vienodu ritmu. Du premijiniai simboliai paskutinio būgno nelėtina.
- Atskirai rodoma, kokia dalis sukimų grąžina bent kiek ir kokia – daugiau nei pastatyta. Įprastai skelbiamas tik pirmas skaičius.
- „Kalvės“ ir „Turgaus“ RTP – iš 1 mlrd. sukimų simuliacijos: krentančių simbolių tikslios formulės neturiu. „Observatorijos“ RTP tikslus, atėmus išmatuotą 5 000× ribos nuostolį.

## „Išgalvota lyga“
- Kiekvienos rungtynės turi atskirą sėklą: jos maiša rodoma iš anksto, o sėkla atskleidžiama iškart po rungtynių. Bendra žaidėjo sėkla netiko, nes ją atskleidus būtų žinomos būsimos rungtynės.
- Kupone marža imama vieną kartą, ne už kiekvieną spėjimą, todėl RTP visur iki 95 %.
- Krepšinio taškų suma ir handikapas skaičiuojami be pratęsimo, nugalėtojas – su pratęsimu. Tai parašyta rinkų pavadinimuose.
- Vaizdas lauke yra piešinys. Jo judesiai priklauso tik nuo parodyto žingsnio, todėl būsimo įvarčio neišduoda. Taškas ar metimas atkuriamas jau pasikeitus rezultatui ir koeficientams.
- Teniso mačo trukmė priklauso nuo eigos, todėl pabaigos laikas nerodomas: jis būtų užuomina.
- Įskaitoma tik atvertame lygos puslapyje. Grįžus įskaitoma viskas, kas baigėsi per tą laiką.

## Limitai
- Griežtinti galima iškart, švelninti – po 24 val. Pertraukos atšaukti negalima. „Ištrinti duomenis“ limitų netrina.
- Pagalbos kontaktas – tik vadovo patikrintas tekstas apie „Vilties liniją“.
- Prie 1/7/30 dienų pertraukos pridėjau ir 1 valandą: trumpą pertrauką lengviau pasirinkti laiku.
- **Tempas**: 1 s tarp greitųjų raundų. Todėl 50 lašų vienu metu paleidžiama vienu paspaudimu (kiekvienas lašas su savo numeriu), o ne 50 paspaudimų.

## Technika
- Preact + signalai, Vite. Kiekvienas puslapis – atskiras HTML su vienu įprastu (ne modulio) scenarijumi, todėl `dist/` veikia ir atidarius failą be serverio.
- Vadovo užduotyse nurodyta lietuvių kalba, bet pradinis prašymas – LT ir EN, todėl abi kalbos lieka.
- Pradžios scena – WebGL šešėliuoklė su atspindžiais, žaidimai – Canvas 2D. Kai niekas nejuda, piešimo ciklas sustoja.
- **Žodžiai crash žaidime:** vadovas siūlė „Atsiimti“, užsakovas – „sustok“. Laikausi užsakovo: „Sustoti“, „Sustabdyti pusę“. Kituose žaidimuose – „Atsiimti“.

## Dvikova
- **Kambariuose su žmonėmis – taškai, ne kreditai.** Abu gauna po 1 000, taškai dingsta išėjus, balanso nekeičia. Priežastis: žaidžiant tikrais kreditais jie pereitų iš žmogaus žmogui, o kreditų siųsti kitam negalima.
- Raundas prasideda tik abiem užrakinus. Užrakinama būtent tai, ką žaidėjas matė (raundas, žaidimas, statymas), todėl varžovas negali paskutinę akimirką pakeisti statymo.
- Žaidžiant prieš botus visi slapti skaičiai sukuriami žaidėjo naršyklėje. Tai parašyta ekrane: čia tai patikrina programą, o ne apsaugo nuo kito žmogaus.
- Minų lenktynėse boto maršrutas traukiamas iš bendros sėklos, todėl negali priklausyti nuo žaidėjo pasirinkto.
- Botai pavadinti metalais, jų ženklas – cheminis simbolis: aišku, kad tai ne žmonės.
- 4 vietų turnyro prizai – 65/35 %, kaip 8 vietų (užduotyje nenurodyta).
- Serveriui pridėta viena priklausomybė `ws`, prieinamumo patikrai – `axe-core` (tik kūrimui).
## Pokerio treniruoklis
- Treniruoklio atsakymai suskaičiuoti, ne surašyti ranka. Prielaidos paprastos ir parodytos ekrane: varžovas meta, kai nepataikė, o vėliau daugiau nestatoma. „Trumpo steko“ atsakymo dažniai – apytiksliai, ne tikslios pusiausvyros lentelės. „Rankos ir vietos“ ribos – tos pačios kaip rankų analizėje.
- Kiekviename lygyje teisingų „taip“ ir „ne“ po lygiai, kad atsakymo nebūtų galima atspėti iš dažnio.
- „Pakartok šį sprendimą“ rodo vidurkį iš iki 6 000 kartojimų ir paklaidą. Jei skirtumas mažesnis už paklaidą, taip ir parašoma.
- Banko dydis analizėje dabar be tos varžovo statymo dalies, kurios žaidėjas neturi iš ko atsakyti (ji vis tiek grįžta varžovui).
## „Tavo matematika“
- Pokeris į bendrą vidurkį neįtraukiamas: ten nėra namų dalies, lemia sprendimai.
- 1 000 žaidėjų raundai traukiami iš iki 60 000 tikrų raundų imties, o jos vidurkis pakoreguotas iki tikslaus RTP. Laimėjusiųjų skaičius kiekvieną kartą šiek tiek skiriasi.

- Žemuose ekranuose aukštis skaičiuojamas `svh`, ne `dvh`. `svh` yra mažiausias matomas aukštis, todėl mygtukas telpa ir su išskleista naršyklės juosta, o laukas slenkant nešokinėja.
- Tikrintojas naudoja tas pačias viešas išmokų lenteles, kaip `matematika.json` (jos įdedamos kompiliuojant). Taisyklės jame parašytos atskirai, kad klaida žaidimo kode nepasikartotų patikroje.
- Seni minų, aukštyn žemyn, aitvaro ir blackjack įrašai (iki šio pakeitimo) neturi visų ėjimų, todėl jų suma tikrintojuje gali nesutapti arba būti netikrinama.

## Jutimas ir ištvermė (16:00–17:00)
- Siūlo garsas ir drebėjimas priklauso tik nuo daugiklio. Įspėti prieš trūkimą būtų arba melas, arba baigties nutekinimas.
- Smūgių garsai ir vibracija aprašo daiktą (dangtį, būgną, monetą), ne rezultatą, todėl laimint ir pralaimint vienodi.
- Paskutinis būgnas nelėtinamas, kad ir kas būtų iškritę: lėtinimas ir būtų „beveik laimėjai“.
- Automatinis žaidimas sustoja, kai skirtukas nematomas. Taip pat sąžiningiau: nežiūrint niekas nestatoma.
- Jei žmogus tą pačią milisekundę žaidžia dviejuose greta atvertuose languose, naršyklės saugykla vis dar gali prarasti vieną įrašą. Tai būtų sprendžiama tik serveriu; kreditai vertės neturi, todėl palikta.
- Stiliai įdėti į patį HTML: puslapis didesnis apie 8 KB, bet pirmas vaizdas ateina viena užklausa anksčiau.

## Po 16:15
- **Laboratorija** raundus skaičiuoja greitu atsitiktinių skaičių generatoriumi, ne SG1: tūkstančiams žaidėjų HMAC būtų per lėtas. Tikimybės tos pačios.
- **„Tavo matematika“** perkelta prie laboratorijos, nes pradžios puslapis buvo pasiekęs 60 KB ribą. Sena nuoroda nukreipia.
- **Turnyruose keliais stalais** kiti stalai sužaidžia po vieną ranką, kol žaidi savąją. Prizai: 18 vietų – 40/30/20/10, 27 – 35/25/18/13/9 %. Omaha – tik iki 9 vietų.
- **Omahos** rankos nepatenka į „Silpnas vietas“ ir stiliaus statistiką: tie vertinimai sukurti Holdemui.
- **Automatų premijos pavyzdys** rodo vidurinę pagal išmoką (iš 101 rastos), o ne pačią dosniausią premiją, kad nesužadintų per didelių lūkesčių.
- Blackjack patarėjas skaidymo vertę kai kur nuvertina iki 1 % statymo; treniruoklis naudoja tikslesnę lentelę. Patarėjo neperrašiau: palyginus 540 rankų, jo siūlomas veiksmas sutampa 539. Skiriasi tik 10 ir 2 prieš 4: patarėjas mato tikslias kortas ir siūlo imti, skirtumas – 0,07 % statymo.
- **Priminimas ilsėtis** pasirodo tik tarp raundų. Nutraukti raundą per vidurį būtų ir nemalonu, ir nesąžininga.
- Priminimo dažnį galima keisti iškart: tai pagalba, ne limitas. 24 val. taisyklė galioja pralaimėjimo, laiko ir statymo limitams.
- **Pokerio mokykla**: naudą matuojame kompiuteriniu naujoku, nes tikrų naujokų neturime. Puslapyje parašyta, kad tai imitacija ir žmogaus rezultatas skirsis. Mokyklos rankos žaidžiamos žetonais, ne kreditais, todėl mokytis nieko nekainuoja.
- **8 pamoka**: griežta banko šansų taisyklė imitacijoje kenkė, tad mokome švelnesnės. Išmatuotos naudos ji nedavė ir tai rodoma atvirai.
- **Treniruoklis** sėdint prie stalo paslėptas: du mygtukai „Atsakyti“ viename ekrane klaidino.
- **Gulsčias išdėstymas** įsijungia tik nuo 560 px pločio, kad stačiame telefone jo neįjungtų iškilusi klaviatūra.
- **Garso ir vaizdo sutapimo** testai leidžiami po visų kitų: 50 ms riba lygiagrečiai matuotų mašinos apkrovą.
