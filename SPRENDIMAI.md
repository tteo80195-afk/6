# Sprendimai ir abejonės

## Ribos
- **Tik žaidimo kreditai.** Nėra įnešimų, išėmimų, kriptovaliutų, pirkimo, prizų ar kvietimų, ir kode tam nepalikta vietų. Kreditai nemokamai papildomi iki 10 000, kai lieka mažiau nei 1 000. Dienos premijų nėra: jos skirtos žmogui sugrąžinti.
- **Kiti žaidėjai – botai.** Visur, kur atrodo, kad žaidžia kiti, parašyta „botas“.
- Žaidimų pavadinimai ir temos savi (pajūrio molas, septyni paviljonai). Bendriniai žanrų vardai (crash, keno, blackjack) palikti kaip paaiškinimai.

## Sąžiningumas
- **„Serverio“ sėkla be serverio.** Puslapis veikia naršyklėje, todėl serverio sėklą sukuria ir saugo ta pati naršyklė. Ją galima rasti `localStorage`. Taip ir parašyta tikrinimo puslapyje. Pilnam įrodymui reikėtų tikro serverio.
- Skaičius sudaromas iš 52 bitų (ne 32), kad ir labai reti daugikliai būtų tikslūs.
- Keičiant kliento sėklą visada keičiama ir serverio sėkla. Su pradėtu raundu keisti negalima, nes atskleistų, pvz., minų vietas.
- **RTP 99,5 % greituosiuose žaidimuose.** Suapvalintos lentelės (lašai, keno) svyruoja 99,3–99,7 %; tikslus skaičius rodomas žaidime.
- Laimėjimo garsas ir spalva – tik kai grąžinta **daugiau** nei pastatyta. ×0,5 išmoka nešvenčiama.
- Ratas stoja ties sektoriaus viduriu, būgnai nelėtėja „laukdami“ – jokių dirbtinių „beveik“.
- Aitvarui (crash) suveikus automatiniam išėmimui iškart parodoma, kur siūlas trūko, ir galima žaisti toliau.
- Perkrovus puslapį skrydžio metu raundas tęsiasi pagal laikrodį, kaip būtų serveryje.

## Limitai
- Griežtinti galima iškart, švelninti – po 24 val. Pertraukos atšaukti negalima. „Ištrinti duomenis“ limitų netrina.
- Pagalbos nuorodos: Vilties linija 116 123, LPT, findahelpline.com, gamblingtherapy.org. Adresus radau paieškoje, bet numerio aktualumą prieš skelbiant verta patikrinti.

## Technika
- Preact + signalai (~23 KB gzip karkasas), Vite. Tikrų serverio dalių nėra.
- Pradžios scena – WebGL šešėliuoklė su atspindžiais, žaidimai – Canvas 2D. Kai niekas nejuda, piešimo ciklas sustoja.
