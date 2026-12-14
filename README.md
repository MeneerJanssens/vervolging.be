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
Komt later onder `src/pages/fr/`. In `netlify.toml` staat al de (uitgeschakelde) regel die persecution.be naar `/fr/` laat wijzen.
