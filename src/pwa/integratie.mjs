// Astro-integratie: schrijft na elke build dist/sw.js op basis van src/pwa/sw.js.
// Vult in welke bestanden meteen bewaard worden: per taal de start- en offlinepagina,
// plus de opmaak, lettertypes en logo's die ze nodig hebben. Al de rest wordt pas bewaard als iemand ze bezoekt.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';

// [startpagina, offlinepagina] per taal
const paginas = { nl: ['/', '/offline'], fr: ['/fr', '/fr/hors-ligne'] };

export default function serviceWorker() {
  return {
    name: 'hvk-service-worker',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const lees = (pad) => readFile(new URL('.' + pad, dir), 'utf8');
        const htmlVan = (pad) => lees(pad === '/' ? '/index.html' : `${pad}.html`);
        const verwijzingen = (tekst) => tekst.match(/\/_astro\/[\w.~-]+\.\w+/g) ?? [];

        const opmaak = new Set();
        const inhoud = [];
        for (const [start, offline] of Object.values(paginas)) {
          const startHtml = await htmlVan(start);
          const offlineHtml = await htmlVan(offline);
          inhoud.push(startHtml, offlineHtml);
          verwijzingen(startHtml).filter((b) => /\.(css|js)$/.test(b)).forEach((b) => opmaak.add(b));
          // De offlinepagina heeft alleen de logo's als afbeelding.
          verwijzingen(offlineHtml).forEach((b) => opmaak.add(b));
        }
        for (const css of [...opmaak].filter((b) => b.endsWith('.css'))) {
          verwijzingen(await lees(css)).filter((b) => /-latin-wght-normal\..*woff2$/.test(b)).forEach((b) => opmaak.add(b));
        }

        const sjabloon = await readFile(new URL('./sw.js', import.meta.url), 'utf8');
        const kern = JSON.stringify({ paginas, opmaak: [...opmaak].sort() });
        const versie = createHash('sha256').update([sjabloon, kern, ...inhoud].join('\0')).digest('hex').slice(0, 12);
        const uit = new URL('./sw.js', dir);
        await writeFile(uit, sjabloon.replace("'__VERSIE__'", () => `'${versie}'`).replace('__KERN__;', () => `${kern};`));
        logger.info(`${basename(uit.pathname)} gemaakt (versie ${versie}, ${opmaak.size} bestanden vooraf bewaard)`);
      },
    },
  };
}
