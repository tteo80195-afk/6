// Septyni kiemai be interneto. Vienintelė užduotis – laikyti šio puslapio failus. Jokių pranešimų ir sekimo.
const VERSIJA = '/*VERSIJA*/', FAILAI = /*FAILAI*/[];
const SAUGYKLA = 'kiemai-' + VERSIJA;

self.addEventListener('install', (e) => {
  // Failai, kurių varde yra turinio maiša, imami iš ankstesnės saugyklos, jei jau yra
  e.waitUntil((async () => {
    const nauja = await caches.open(SAUGYKLA);
    await Promise.all(FAILAI.map(async (f) => {
      const senas = pastovus(f) && (await caches.match(f));
      if (senas) return nauja.put(f, senas);
      const r = await fetch(f, { cache: 'no-cache' });
      if (!r.ok) throw new Error(f + ' ' + r.status);
      return nauja.put(f, r);
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('kiemai-') && k !== SAUGYKLA) await caches.delete(k);
    await self.clients.claim();
  })());
});
const pastovus = (kelias) => /-[\w-]{8}\.(js|css|woff2|svg|png)$/.test(kelias);

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), saknis = new URL('./', self.registration.scope);
  if (e.request.method !== 'GET' || u.origin !== saknis.origin || !u.pathname.startsWith(saknis.pathname)) return;
  const f = './' + (u.pathname.slice(saknis.pathname.length) || 'index.html');
  if (!FAILAI.includes(f)) return;
  e.respondWith(pastovus(f) ? is(f).then((r) => r ?? fetch(e.request)) : tinklas(f, e.request));
});
const is = async (f) => (await caches.open(SAUGYKLA)).match(f);
/** Puslapiai: pirma tinklas, kad sena versija neužstrigtų; po 2,5 s laukimo arba be ryšio – saugykla. */
async function tinklas(f, uzklausa) {
  const saugomas = is(f), laukti = new Promise((ok) => setTimeout(ok, 2500));
  const naujas = fetch(uzklausa).then((r) => (r.ok ? r : null), () => null);
  return (await Promise.race([naujas, laukti])) || (await saugomas) || (await naujas) || Response.error();
}
