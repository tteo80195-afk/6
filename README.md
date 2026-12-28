# Septyni kiemai

Septyni kazino principo žaidimų puslapiai **tik su nemokamais žaidimo kreditais**. Kreditai neturi jokios piniginės vertės: jų negalima nusipirkti, išsiimti ar iškeisti. 18+.

```bash
npm install
npm run dev        # kūrimui
npm run build      # statiniai failai aplanke dist/
npm test           # vienetų testai
npm run e2e        # žaidimų eiga tikroje naršyklėje (serverį paleidžia pats)
npm run kambariai  # „Dvikovos“ kambariai dviem: http://localhost:8787
npm run sim        # 10 mln. raundų simuliacijos kiekvienam nustatymui → src/data/rtp.json
```

`dist/` veikia iš bet kurio statinio serverio arba tiesiog atidarius `dist/index.html`. Vieno raundo patikra: `node tools/raundas.mjs --pagalba`. Planas – `PLANAS.md`, eiga – `EIGA.md`, sprendimai – `SPRENDIMAI.md`.
