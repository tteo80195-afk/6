# Pokeris: taisyklės ir botai

Etalonas `tikrinimas/pokeris_etalonas.py`. Atvejai `pokerio-atvejai.json`, 6000 rankų porų `pokerio-rankos.tsv`.

## Taisyklių subtilybės (pagal turnyrų direktorių asociacijos principus)
1. Min. pakėlimas = dabartinis statymas + didžiausias PILNAS šio rato pakėlimas. Naujame rate pradinis – didysis blindas.
2. Nepilnas all-in neatidaro lažybų tam, kas jau veikė, NEBENT nuo jo paskutinio veiksmo statymas iš viso paaugo bent per pilną pakėlimą (kelių trumpų all-in suma). Dar neveikęs gali kelti.
3. Šoniniai bankai pagal kiekvieno įnašo lygius; numetusio žetonai lieka banke, bet jis banke nedalyvauja. Kiekvienas bankas dalijamas atskirai.
4. Niekieno neatsakyta dalis grąžinama prieš dalijimą ir nerodoma kaip laimėjimas.
5. Nelyginis žetonas – pirmam laimėtojui į kairę nuo mygtuko, kiekvienam bankui atskirai.
6. Dviese mygtukas moka mažąjį blindą, prieš flopą veikia pirmas, po jo – paskutinis.
7. Trumpas didysis blindas: kitiems atsakymo suma lieka pilnas blindas.
8. Kai visi likę priešininkai all-in, kelti negalima; lenta išdalijama be veiksmų.
9. Atvertimas: pirmas rodo paskutinis kėlęs, kiti gali nerodyti pralaimėjusių kortų.

## `tools/pokeris.mjs` sutartis
Įvestis = `hand` laukas iš atvejų failo: `stacks, button, sb, bb, ante?, holes, board, actions [[vieta, "fold"|"check"|"call"|"raiseTo", suma?]]`. `raiseTo` – bendra šio rato suma. Statymas po flopo – irgi `raiseTo`. Žingsnių, kai lenta dalijama be veiksmų, sąraše nėra.
Išvestis: `{pots:[{amount,eligible}], refund[], win[], stacks[], decisions:[{seat,toCall,minRaiseTo|null,maxRaiseTo|null}]}`; neleistinas veiksmas – `{error:"…"}`. `minRaiseTo` = min(visas stekas, min. suma). `node tools/pokeris.mjs --failas <atvejai.json>` išveda masyvą `[{id, …}]`.
Vertintojas: `node tools/pokeris.mjs --rankos <tsv>` → kiekvienai eilutei `A_kat B_kat rezultatas`, kategorijos 0 aukšta korta … 8 eilė su spalva (karališkoji irgi 8).

## Botų stiliai (tikslas, 6 vietų stalas, tikrinsiu per ≥ 20 000 rankų, paklaida ±4 proc. punktai)
| Stilius | VPIP | PFR | 3-bet | Agresija (AF) | Charakteris |
|---|---|---|---|---|---|
| Uola | 12 | 9 | 3 | 2,0 | žaidžia mažai, nemoka blefuoti |
| Tvarkingas | 23 | 19 | 8 | 3,0 | geriausias bendras lygis |
| Spaudėjas | 31 | 26 | 11 | 3,5 | daug blefo, vėlyvos pozicijos |
| Klijuotojas | 45 | 8 | 2 | 0,8 | atsako per dažnai |
| Audra | 55 | 40 | 17 | 4,5 | kelia beveik viską |
| Skaičiuotojas | 24 | 20 | 8 | 2,8 | renkasi pagal banko šansus ir tikimybę laimėti (Monte Carlo ≥ 500) |

VPIP – savo noru įdėjo į banką prieš flopą; PFR – kėlė prieš flopą; AF = (statymai+pakėlimai)/atsakymai po flopo. Prieš visiškai atsitiktinį žaidėją „Tvarkingas“ ir „Skaičiuotojas“ turi laimėti > 30 bb/100. Botas sprendžia per 0,6–2,5 s (žmogiškas ritmas, išjungiamas). Botas gauna TIK savo kortas ir viešą būseną: tipų lygiu atskiras `VieszaBusena` tipas be svetimų kortų ir be seed'o.

## Rankų analizė (kuo būsime geresni)
Po rankos: kiekviename sprendime lygybė (equity) prieš tikėtiną diapazoną, reikalinga lygybė `atsakyti / (bankas + atsakyti)`, tikėtinos vertės skirtumas ir viena eilutė žmonių kalba: „Riverye mokėjai 300 į 500 banką: reikėjo 27 %, turėjai apie 12 %.“
