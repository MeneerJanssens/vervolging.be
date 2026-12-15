// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Tweetalige site op vervolging.be: Nederlands op /, Frans op /fr/.
// persecution.be stuurt door naar /fr/ (zie netlify.toml). Teksten en paden per taal: src/i18n/.
export default defineConfig({
  site: 'https://vervolging.be',
  trailingSlash: 'never',
  build: { format: 'file' },
  // De bedank- en foutpagina's horen niet in zoekmachines.
  integrations: [sitemap({ filter: (page) => !/\/(bedankt|merci|404)$/.test(page) })],
});
