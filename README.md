# vervolging.be

Website van Hulp aan de Verdrukte Kerk (HVK), gebouwd met [Astro](https://astro.build), gehost op Netlify, met bezoekersstatistieken via [GoatCounter](https://hvk.goatcounter.com).

## Lokaal werken

```powershell
npm install
npm run dev      # http://localhost:4321
npm run build    # bouwt de site naar dist/
```

## Waar staat wat?

| Wat | Waar |
|---|---|
| Algemene gegevens (e-mail, IBAN, adres, Ko-fi, menu) | `src/data/site.ts` |
| Pagina's en hun teksten | `src/pages/` |
| Projecten (lopend en afgerond) | `src/content/projecten/` |
| Agenda | `src/content/evenementen/` (`concept: true` = verborgen) |
| De Stem (archief) | `src/content/tijdschriften/` + pdf's in `public/pdf/` + covers in `src/assets/maandblad/` |
| Video's | `src/content/videos/` + miniaturen in `src/assets/video/` |
| Gratis boeken | `src/content/boeken/` |
| Foto's | `src/assets/foto/` |
| Kleuren en lettertypes | `src/styles/global.css` |
| Doorverwijzingen van de oude Google Site | `netlify.toml` |

### Een nieuw nummer van De Stem toevoegen
1. Zet de pdf in `public/pdf/`, bv. `public/pdf/2026-09-de-stem.pdf`. Hou hem liefst onder 5 MB (exporteer als "kleinste bestand" of voor scherm).
2. Sla de cover op in `src/assets/maandblad/`, bv. `2026-09.jpg`.
3. Kopieer een bestand in `src/content/tijdschriften/`, geef het dezelfde naam als de pdf (`2026-09-de-stem.md`) en pas titel, editie, datum, cover en pdf aan.

Het nummer is dan te lezen op `/lezen/2026-09-de-stem`, met bladeren, vergroten, volledig scherm en een downloadknop. Het nieuwste nummer verschijnt automatisch op de homepage en bovenaan de pagina De Stem.
Dubbele pagina's in de pdf (zoals de drukker ze aanlevert) worden automatisch in twee gesplitst.

Bij elke build zet `scripts/pdf-paginas.mjs` de pdf's om naar afbeeldingen per pagina (`public/paginas/`) en haalt de tekst eruit (`src/data/paginas/`). Zo hoeft de browser geen pdf te verwerken en laadt de lezer ook op een gsm snel. Die mappen staan niet in git; Netlify bewaart ze tussen builds, dus alleen een nieuwe pdf wordt omgezet (ongeveer 10 seconden per nummer).
Linken naar een bepaalde pagina kan met `#pagina-6`, bv. `/lezen/2025-09-de-stem#pagina-7` (zo doen de projecten het met `leesMeer`).

### Een project toevoegen of afsluiten
Kopieer een bestand in `src/content/projecten/`. Zet `status: afgerond` en het juiste `jaar` om het naar het archief te verplaatsen.

## Formulieren (Netlify Forms)
De zeven formulieren worden bij de eerste deploy automatisch herkend. In Netlify: **Project configuration → Notifications → Emails and webhooks → Form submission notifications** om inzendingen naar info@hvk-aem.be te laten sturen. Het gratis plan dekt 100 inzendingen per maand.

## Franse versie
De site is tweetalig: Nederlands op `vervolging.be`, Frans op `persecution.be/fr/`. Rechtsboven (op gsm naast het menu) staat een knop **FR / NL** die naar dezelfde pagina in de andere taal gaat.

| Wat | Waar |
|---|---|
| Franse pagina's | `src/pages/fr/` (bovenaan elke pagina staat welke Nederlandse pagina erbij hoort) |
| Welke pagina bij welke hoort (voor de taalknop en Google) | `src/i18n/index.ts` |
| Menu, voettekst, knoppen | `src/i18n/ui.ts` en `navigatieFr` in `src/data/site.ts` |
| Franse naam (Aide aux Églises Martyres) | `src/data/site.ts` |
| Vertaling van projecten, agenda, video's, boeken, De Stem | in hetzelfde bestand onder `fr:` |

**Afspraak:** elke nieuwe of gewijzigde tekst krijgt meteen ook een Franse vertaling, in dezelfde wijziging. Ontbreekt er een, dan toont de Franse site de Nederlandse tekst.
`npm run vertalingen` (draait ook bij elke build) meldt pagina's of content zonder Franse versie, en Franse pagina's die ouder zijn dan hun Nederlandse.

## Installeerbare app (PWA)
Bezoekers kunnen de site als app op hun gsm, tablet of computer zetten. Bezochte pagina's en geopende nummers van De Stem blijven leesbaar zonder internet.

| Wat | Waar |
|---|---|
| Naam, snelkoppelingen en iconen van de app (per taal) | `src/pages/app-[taal].webmanifest.ts` |
| Wat er op het toestel bewaard wordt | `src/pwa/sw.js` (de build maakt er `dist/sw.js` van) |
| Installatieknop en melding bij formulieren zonder internet | `src/pwa/pwa.ts` |
| Pagina zonder internet | `src/pages/offline.astro` en `src/pages/fr/hors-ligne.astro` |
| Iconen en schermafbeeldingen | `public/app/` |

- vervolging.be en persecution.be zijn twee aparte apps (HVK en AEM), elk in hun eigen taal.
- Nieuwe inhoud verschijnt meteen: met internet wordt altijd de nieuwste pagina geladen.
- Een service worker werkt niet met `npm run dev`; test met `npm run build` en `npm run preview`.
- De schermafbeeldingen (780×1688 en 1280×800) tonen de startpagina in het installatievenster. Vervang ze als die er heel anders uitziet.

## Domeinen
- **vervolging.be** is het hoofddomein. `site` in `astro.config.mjs`, de sitemap en `public/robots.txt` gebruiken het al.
- **persecution.be** (domeinalias) toont de Franse pagina's, op `https://persecution.be/fr/...`. Bezoekers blijven er terwijl ze doorklikken.
- De regels bovenaan `netlify.toml` sturen elke taal naar haar eigen domein: `vervolging.be/fr/...` gaat naar persecution.be, een Nederlandse pagina op persecution.be gaat naar vervolging.be. Zet een nieuwe Nederlandse pagina daar ook bij.
- De knop FR / NL wisselt van domein op de echte site. Lokaal en op een deploy preview blijft hij binnen dezelfde site.

Wat je zelf moet doen bij de overstap staat in de pull request "Franse versie en domeinen".
