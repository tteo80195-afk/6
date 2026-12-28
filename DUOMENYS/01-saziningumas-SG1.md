# SG1: patikrinamo sąžiningumo protokolas

Savas protokolas. Etalonas: `tikrinimas/sg1.py`; bandomieji vektoriai: `sg1-vektoriai.json` (sugeneruoti Python, nepriklausomai nuo programos).

1. `serverSeed`: 32 atsitiktiniai baitai (`crypto.getRandomValues`), užrašyti 64 mažosiomis hex raidėmis.
2. `commit = SHA256(serverSeed kaip ASCII tekstas)`. Rodomas PRIEŠ pirmą statymą.
3. `clientSeed`: žaidėjo keičiamas tekstas (UTF-8, 1–64 simboliai, be `:`). `nonce`: nuo 0, +1 kiekvienam statymui.
4. Blokas `b = 0,1,2…`: `HMAC_SHA256(raktas = serverSeed ASCII baitai, žinutė = "${clientSeed}:${nonce}:${b}" UTF-8)` → 32 baitai → 4 skaičiai po 8 baitus.
5. `hi`, `lo` – big-endian u32. `u = ((hi>>>5)*67108864 + (lo>>>6)) / 2^53`, taigi `0 ≤ u < 1`, pilnas 53 bitų tikslumas.
6. Pasirinkimas be grąžinimo (`pick(n,m)`): `a=[0..n-1]`; `i=0..m-1`: `j=i+floor(u_i*(n-i))`, sukeisti `a[i]`, `a[j]`; rezultatas – pirmi `m`.
7. Keičiant seed'ą senasis `serverSeed` atskleidžiamas, `nonce` grįžta į 0. Kol yra nebaigtas raundas (mines, hi-lo, blackjack), keisti neleidžiama: antraip žaidėjas pamatytų likusias kortas.

| Žaidimas | Išvedimas |
|---|---|
| Dice | `r = floor(u0*10000)/100` (0.00–99.99). „Mažiau nei t“: laimi, kai `r < t`, šansas `t %`. „Nuo t“: laimi, kai `r ≥ t`, šansas `100−t %` |
| Limbo, crash | `x = min(1e6, max(1, floor(99/(1−u0))/100))`; `P(x ≥ m) = 0.99/m` |
| Mines | `pick(25, minų sk.)` – minų langeliai, 0 = viršus kairė, eilutėmis |
| Plinko | `u_i ≥ 0.5` → dešinėn; duobutė = dešinių skaičius |
| Hi-lo | i-toji korta `c=floor(u_i*52)`, rangas `c%13` (0=A … 12=K), spalva `floor(c/13)`; begalinė kaladė |
| Keno | `pick(40,10)`, +1 |
| Ratas | `floor(u0*segmentų)` |
| 52 kortų maišymas | `pick(52,52)` |

Sekos tikrinimas: tas pats `serverSeed`, kito `commit` neturi būti galima pakeisti po statymo.

**Sąžininga išlyga, kurią privaloma rodyti:** kol žaidimas veikia vien naršyklėje, „namų“ seed'as yra to paties žmogaus įrenginyje. Commit grandinė įrodo, kad programa rezultato nepakeitė po statymo, bet nėra trečiosios šalies garantija. Nerašyti „100 % sąžininga“.
