// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import serviceWorker from './src/pwa/integratie.mjs';

// Tweetalige site: Nederlands op vervolging.be, Frans op persecution.be/fr/... (domeinregels: netlify.toml).
// Teksten en paden per taal: src/i18n/.
export default defineConfig({
  site: 'https://vervolging.be',
  trailingSlash: 'never',
  build: { format: 'file' },
  // De bedank-, fout- en offlinepagina's horen niet in zoekmachines.
  // Franse pagina's staan in de sitemap met hun adres op persecution.be.
  integrations: [
    sitemap({
      filter: (page) => !/\/(bedankt|merci|404|offline|hors-ligne)$/.test(page),
      serialize: (item) => ({ ...item, url: item.url.replace(/^https:\/\/vervolging\.be(?=\/fr(\/|$))/, 'https://persecution.be') }),
    }),
    serviceWorker(),
  ],
});
