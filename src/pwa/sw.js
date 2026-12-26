// Service worker: maakt de site installeerbaar en leesbaar zonder internet.
// Dit is een sjabloon. src/pwa/integratie.mjs vult bij elke build VERSIE en KERN in en schrijft dist/sw.js.
//
// Eén bestand voor twee domeinen (vervolging.be en persecution.be/fr/...). Een service worker geldt
// per domein, dus elk domein bewaart alleen zijn eigen taal. Doorverwijzingen (netlify.toml) gaan
// ongewijzigd naar de browser en worden nooit bewaard.
//
// - Pagina's: altijd eerst het internet, zodat iedereen meteen de nieuwste versie ziet. Lukt dat niet,
//   dan de bewaarde versie en anders de offlinepagina.
// - Opmaak, lettertypes en afbeeldingen in /_astro/ (naam verandert mee met de inhoud): eerst de bewaarde versie.
// - De Stem: wie een nummer opent, krijgt alle pagina's in de kleinste maat bewaard (ca. 400 kB per nummer).
// - Pdf's, formulieren en andere websites (GoatCounter, YouTube) blijven ongemoeid.

const VERSIE = '__VERSIE__';
const KERN = __KERN__;

const KERNCACHE = `hvk-kern-${VERSIE}`;
// Deze drie blijven bestaan bij een nieuwe versie, zodat bewaarde pagina's hun opmaak houden.
const OPMAAK = 'hvk-opmaak';
const PAGINAS = 'hvk-paginas';
const BEELDEN = 'hvk-beelden';
const MAXIMUM = { [OPMAAK]: 80, [PAGINAS]: 60, [BEELDEN]: 250 };

const host = self.location.hostname;
// Lokaal en op een deploy preview staan beide talen op hetzelfde adres.
const talen = host.endsWith('persecution.be') ? ['fr'] : host.endsWith('vervolging.be') ? ['nl'] : ['nl', 'fr'];
const taalVan = (pad) => (/^\/fr(\/|$)/.test(pad) ? 'fr' : 'nl');
const NIET_BEWAREN = ['/bedankt', '/fr/merci'];

const bruikbaar = (r) => r && r.status === 200 && r.type === 'basic' && !r.redirected;

async function bewaar(cacheNaam, sleutel, antwoord) {
  try {
    const cache = await caches.open(cacheNaam);
    await cache.put(sleutel, antwoord);
    const max = MAXIMUM[cacheNaam];
    if (!max) return;
    const sleutels = await cache.keys(); // oudste eerst
    await Promise.all(sleutels.slice(0, Math.max(0, sleutels.length - max)).map((s) => cache.delete(s)));
  } catch {
    // Geen plaats meer op het toestel: dan gewoon niet bewaren.
  }
}

self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      const kern = await caches.open(KERNCACHE);
      const opmaak = await caches.open(OPMAAK);
      const haal = async (cache, pad, opties) => {
        const r = await fetch(pad, opties);
        if (!bruikbaar(r)) throw new Error(`Niet te bewaren: ${pad}`);
        await cache.put(pad, r);
      };
      await Promise.all([
        ...talen.flatMap((t) => KERN.paginas[t]).map((p) => haal(kern, p, { cache: 'reload' })),
        ...KERN.opmaak.map((p) => haal(opmaak, p)),
      ]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      const houden = [KERNCACHE, OPMAAK, PAGINAS, BEELDEN];
      const namen = await caches.keys();
      await Promise.all(namen.filter((n) => n.startsWith('hvk-') && !houden.includes(n)).map((n) => caches.delete(n)));
      await self.registration.navigationPreload?.enable();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || request.headers.has('range')) return;
  const pad = url.pathname;

  if (request.mode === 'navigate') {
    if (pad.startsWith('/pdf/')) return;
    e.respondWith(pagina(e, pad));
  } else if (pad.startsWith('/_astro/')) {
    e.respondWith(eerstBewaard(e, pad, /\.(css|js|woff2?)$/.test(pad) ? OPMAAK : BEELDEN));
  } else if (pad.startsWith('/paginas/')) {
    e.respondWith(bewaardEnVernieuw(e, pad));
  }
});

async function pagina(e, pad) {
  try {
    const antwoord = (await e.preloadResponse) || (await fetch(e.request));
    if (bruikbaar(antwoord) && !NIET_BEWAREN.includes(pad) && antwoord.headers.get('content-type')?.includes('text/html')) {
      const kopie = antwoord.clone();
      e.waitUntil(bewaarPagina(pad, kopie));
    }
    return antwoord;
  } catch (fout) {
    const [start, offline] = KERN.paginas[talen.length === 1 ? talen[0] : taalVan(pad)];
    // persecution.be/ verwijst online door naar /fr; offline tonen we die pagina meteen.
    const zoek = pad === '/' ? start : pad;
    const bewaard =
      (await caches.match(zoek, { cacheName: PAGINAS, ignoreVary: true })) ||
      (await caches.match(zoek, { cacheName: KERNCACHE, ignoreVary: true })) ||
      (await caches.match(offline, { cacheName: KERNCACHE, ignoreVary: true }));
    if (bewaard) return bewaard;
    throw fout;
  }
}

async function bewaarPagina(pad, antwoord) {
  const nummer = /^\/(lezen|fr\/lire)\//.test(pad) && !navigator.connection?.saveData;
  const html = nummer ? await antwoord.clone().text() : '';
  await bewaar(PAGINAS, pad, antwoord);
  // Het hele nummer van De Stem bewaren, zodat je ook zonder internet kan doorbladeren.
  for (const [, bron] of html.matchAll(/<img[^>]*\ssrc="(\/paginas\/[^"]+)"/g)) {
    if (await caches.match(bron, { cacheName: BEELDEN, ignoreVary: true })) continue;
    const r = await fetch(bron).catch(() => undefined);
    if (bruikbaar(r)) await bewaar(BEELDEN, bron, r);
  }
}

async function eerstBewaard(e, pad, cacheNaam) {
  const bewaard = await caches.match(pad, { ignoreVary: true }); // in elke cache: de logo's zitten bij de opmaak
  if (bewaard) return bewaard;
  const antwoord = await fetch(e.request);
  if (bruikbaar(antwoord)) e.waitUntil(bewaar(cacheNaam, pad, antwoord.clone()));
  return antwoord;
}

// Een pdf kan vervangen worden onder dezelfde naam: toon wat er is en haal intussen de nieuwste versie op.
async function bewaardEnVernieuw(e, pad) {
  const bewaard = await caches.match(pad, { cacheName: BEELDEN, ignoreVary: true });
  const nieuw = fetch(e.request).then((antwoord) => {
    if (bruikbaar(antwoord)) e.waitUntil(bewaar(BEELDEN, pad, antwoord.clone()));
    return antwoord;
  });
  if (!bewaard) return nieuw;
  e.waitUntil(nieuw.catch(() => {}));
  return bewaard;
}
