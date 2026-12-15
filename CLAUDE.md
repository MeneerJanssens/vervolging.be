# Werkafspraken voor deze repository

- Site van Hulp aan de Verdrukte Kerk (HVK), Astro op Netlify. Eigenaar spreekt Nederlands: commits, PR's en uitleg in het Nederlands.
- **Tweetalig (vaste regel):** elke nieuwe of gewijzigde Nederlandse tekst krijgt in dezelfde wijziging een Franse vertaling.
  - Pagina's: `src/pages/<pad>.astro` hoort bij `src/pages/fr/<frans-pad>.astro`; het paar staat in `src/i18n/index.ts` (`paginas`). Nieuwe pagina = beide bestanden + paar toevoegen (+ menu in `src/data/site.ts` als nodig).
  - Content (`src/content/**`): vertaling in hetzelfde bestand onder `fr:` (velden zie `src/content.config.ts`).
  - Gedeelde teksten (menu, voettekst, formulieren): `src/i18n/ui.ts`.
  - Franse pagina's spreken de lezer aan met "vous". De Franse naam is Aide aux Églises Martyres (AEM); wettelijke naam blijft Hulp aan de Verdrukte Kerk vzw.
  - Formulieren: zelfde `naam` en veldnamen als de Nederlandse versie (Netlify bundelt ze); keuzewaarden in het Nederlands laten waar dat kan.
  - Controle: `npm run vertalingen`.
- De Stem heet in het Frans *La Voix des chrétiens persécutés* (pagina /fr/la-voix); ook *Een jas met kogelgaten* bestaat in het Frans. Een Franse uitgave: pdf als `public/pdf/<jjjj-mm>-la-voix.pdf`, cover als `src/assets/maandblad/<jjjj-mm>-fr.jpg`, en in het content-bestand `fr.pdf` (+ eventueel `fr.cover`). Zonder `fr.pdf` toont de Franse site de Nederlandse pdf met "en néerlandais".
- *Kalifaat of de kogel* en de meeste video's zijn alleen Nederlandstalig; vermeld "(en néerlandais)" op de Franse site.
