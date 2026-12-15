# Werkafspraken voor deze repository

- Site van Hulp aan de Verdrukte Kerk (HVK), Astro op Netlify. Eigenaar spreekt Nederlands: commits, PR's en uitleg in het Nederlands.
- **Tweetalig (vaste regel):** elke nieuwe of gewijzigde Nederlandse tekst krijgt in dezelfde wijziging een Franse vertaling.
  - Pagina's: `src/pages/<pad>.astro` hoort bij `src/pages/fr/<frans-pad>.astro`; het paar staat in `src/i18n/index.ts` (`paginas`). Nieuwe pagina = beide bestanden + paar toevoegen (+ menu in `src/data/site.ts` als nodig).
  - Content (`src/content/**`): vertaling in hetzelfde bestand onder `fr:` (velden zie `src/content.config.ts`).
  - Gedeelde teksten (menu, voettekst, formulieren): `src/i18n/ui.ts`.
  - Franse pagina's spreken de lezer aan met "vous". De Franse naam is Aide à l'Église Martyre (AEM); wettelijke naam blijft Hulp aan de Verdrukte Kerk vzw.
  - Formulieren: zelfde `naam` en veldnamen als de Nederlandse versie (Netlify bundelt ze); keuzewaarden in het Nederlands laten waar dat kan.
  - Controle: `npm run vertalingen`.
- Het tijdschrift De Stem, de boeken en de meeste video's zijn Nederlandstalig; vermeld "(en néerlandais)" op de Franse site.
