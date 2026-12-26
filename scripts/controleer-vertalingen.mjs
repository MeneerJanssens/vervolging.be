// Controleert of de Franse versie bij is met de Nederlandse.
//   npm run vertalingen
// Toont:
//  - Nederlandse pagina's zonder Franse tegenhanger (in src/i18n/index.ts of als bestand);
//  - Franse pagina's die ouder zijn dan hun Nederlandse versie (volgens git);
//  - Nederlandse pagina's die in netlify.toml niet van persecution.be naar vervolging.be gestuurd worden;
//  - content-bestanden zonder `fr:`-blok.
// Het script laat de build nooit mislukken; het waarschuwt alleen.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// Een fout in deze controle mag de build nooit stoppen.
process.on('uncaughtException', (e) => {
  console.warn(`[vertalingen] De controle kon niet lopen: ${e.message}`);
  process.exit(0);
});

const root = fileURLToPath(new URL('..', import.meta.url));
const pagesDir = join(root, 'src/pages');
const meldingen = [];

const bestanden = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? bestanden(p) : [p];
  });

// Pad van een paginabestand, bv. src/pages/over-ons/index.astro -> /over-ons
const padVan = (bestand) => {
  const r = '/' + relative(pagesDir, bestand).replace(/\.astro$/, '').replace(/(^|\/)index$/, '');
  return r.length > 1 ? r.replace(/\/$/, '') : '/';
};
const bestandVan = (pad) =>
  [join(pagesDir, pad + '.astro'), join(pagesDir, pad, 'index.astro')].find((p) => existsSync(p));

// Paren uit src/i18n/index.ts
const i18n = readFileSync(join(root, 'src/i18n/index.ts'), 'utf8');
const paren = new Map([...i18n.matchAll(/\['(\/[^']*)',\s*'(\/fr[^']*)'\]/g)].map((m) => [m[1], m[2]]));

const laatsteCommit = (bestand) => {
  try {
    const uit = execFileSync('git', ['log', '-1', '--format=%ct', '--', bestand], { cwd: root, encoding: 'utf8' }).trim();
    return uit ? Number(uit) : undefined;
  } catch {
    return undefined;
  }
};

const nlPaginas = bestanden(pagesDir).filter((b) => b.endsWith('.astro') && !relative(pagesDir, b).startsWith('fr/') && !b.includes('['));
for (const nl of nlPaginas) {
  const pad = padVan(nl);
  const frPad = paren.get(pad);
  if (!frPad) {
    meldingen.push(`Pagina ${pad} heeft geen Franse tegenhanger in src/i18n/index.ts.`);
    continue;
  }
  const fr = bestandVan(frPad);
  if (!fr) {
    meldingen.push(`Pagina ${pad}: het Franse bestand voor ${frPad} ontbreekt.`);
    continue;
  }
  const tNl = laatsteCommit(nl);
  const tFr = laatsteCommit(fr);
  if (tNl && tFr && tNl > tFr) meldingen.push(`Pagina ${pad} is gewijzigd na de laatste Franse vertaling (${frPad}).`);
}

// Domeinregels in netlify.toml: persecution.be/<nl-pagina> -> vervolging.be/<nl-pagina>
const toml = readFileSync(join(root, 'netlify.toml'), 'utf8');
const domeinregels = [...toml.matchAll(/from = "https:\/\/persecution\.be(\/[^"]*)"\s+to = "https:\/\/vervolging\.be/g)].map((m) => m[1]);
for (const pad of nlPaginas.map(padVan)) {
  if (pad === '/' || pad === '/404') continue;
  const gedekt = domeinregels.some((r) => r === pad || (r.endsWith('/*') && pad.startsWith(r.slice(0, -1))));
  if (!gedekt) meldingen.push(`Pagina ${pad} staat nog niet bij de domeinregels in netlify.toml.`);
}

const contentDir = join(root, 'src/content');
for (const b of bestanden(contentDir).filter((b) => b.endsWith('.md'))) {
  const tekst = readFileSync(b, 'utf8');
  const fm = tekst.split(/^---$/m)[1] ?? '';
  if (/^concept:\s*true/m.test(fm)) continue;
  const naam = relative(root, b);
  if (!/^fr:/m.test(fm)) meldingen.push(`${naam} heeft nog geen Franse vertaling (fr:).`);
}

if (meldingen.length) {
  console.warn(`\n[vertalingen] ${meldingen.length} punt(en) voor de Franse versie:`);
  for (const m of meldingen) console.warn('  - ' + m);
  console.warn('');
} else {
  console.log('[vertalingen] De Franse versie is volledig.');
}
