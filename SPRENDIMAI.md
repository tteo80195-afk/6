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

## Limitai
- Griežtinti galima iškart, švelninti – po 24 val. Pertraukos atšaukti negalima. „Ištrinti duomenis“ limitų netrina.
- Pagalbos kontaktas – tik vadovo patikrintas tekstas apie „Vilties liniją“.
- Prie 1/7/30 dienų pertraukos pridėjau ir 1 valandą: trumpą pertrauką lengviau pasirinkti laiku.
- **Tempas**: 1 s tarp greitųjų raundų. Todėl 50 lašų vienu metu paleidžiama vienu paspaudimu (kiekvienas lašas su savo numeriu), o ne 50 paspaudimų.

## Technika
- Preact + signalai, Vite. Kiekvienas puslapis – atskiras HTML su vienu įprastu (ne modulio) scenarijumi, todėl `dist/` veikia ir atidarius failą be serverio.
- Vadovo užduotyse nurodyta lietuvių kalba, bet pradinis prašymas – LT ir EN, todėl abi kalbos lieka.
- Pradžios scena – WebGL šešėliuoklė su atspindžiais, žaidimai – Canvas 2D. Kai niekas nejuda, piešimo ciklas sustoja.
