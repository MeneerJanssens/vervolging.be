// Zet elke pdf in public/pdf/ om naar afbeeldingen per pagina (WebP, in een paar breedtes)
// en haalt de tekst per pagina eruit. Draait automatisch vóór `npm run build` en `npm run dev`.
//
// Waarom: zo hoeft de lezer in de browser geen pdf meer te verwerken (PDF.js is zwaar op een gsm).
// De browser laadt gewoon afbeeldingen, en de tekst staat meteen in de HTML (voor schermlezers en Google).
//
// Uitvoer (niet in git, wordt telkens opnieuw gemaakt als de pdf verandert):
//   public/paginas/<naam>/<pagina>-<breedte>.webp
//   src/data/paginas/<naam>.json   (afmetingen, breedtes en tekst per pagina)

import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import sharp from 'sharp';

const BREEDTES = [480, 960, 1800]; // breedte van één pagina in pixels
const VERSIE = 1; // ophogen als de uitvoer anders moet, zodat alles opnieuw gemaakt wordt

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const pdfMap = path.join(root, 'public/pdf');
const beeldMap = path.join(root, 'public/paginas');
const dataMap = path.join(root, 'src/data/paginas');

await mkdir(beeldMap, { recursive: true });
await mkdir(dataMap, { recursive: true });

const pdfs = (await readdir(pdfMap)).filter((f) => f.toLowerCase().endsWith('.pdf'));
const namen = new Set(pdfs.map((f) => f.slice(0, -4)));

// Opruimen wat bij een verwijderde pdf hoorde.
for (const f of await readdir(dataMap)) {
  const naam = f.replace(/\.json$/, '');
  if (!namen.has(naam)) {
    await rm(path.join(dataMap, f));
    await rm(path.join(beeldMap, naam), { recursive: true, force: true });
  }
}

for (const bestand of pdfs) {
  const naam = bestand.slice(0, -4);
  const bytes = await readFile(path.join(pdfMap, bestand));
  const hash = createHash('sha1').update(bytes).digest('hex').slice(0, 12) + `-v${VERSIE}`;
  const jsonPad = path.join(dataMap, `${naam}.json`);
  if (existsSync(jsonPad)) {
    const oud = JSON.parse(await readFile(jsonPad, 'utf8'));
    if (oud.hash === hash && existsSync(path.join(beeldMap, naam))) continue;
  }

  const start = Date.now();
  const doc = await getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise;

  // Brede pdf-pagina's (een dubbele pagina zoals de drukker ze aanlevert) worden in twee gesplitst.
  const delen = [];
  for (let nr = 1; nr <= doc.numPages; nr++) {
    const vp = (await doc.getPage(nr)).getViewport({ scale: 1 });
    if (vp.width > vp.height * 1.2) delen.push({ nr, helft: 0 }, { nr, helft: 1 });
    else delen.push({ nr, helft: null });
  }

  const doel = path.join(beeldMap, naam);
  await rm(doel, { recursive: true, force: true });
  await mkdir(doel, { recursive: true });

  const grootste = Math.max(...BREEDTES);
  const paginas = [];
  let maat;
  for (let i = 0; i < delen.length; i++) {
    const { nr, helft } = delen[i];
    const pagina = await doc.getPage(nr);
    const vol = pagina.getViewport({ scale: 1 });
    const breedte = helft === null ? vol.width : vol.width / 2;
    if (!maat) maat = { breedte, hoogte: vol.height };

    // Eén keer tekenen op de grootste breedte, daarna verkleinen.
    const schaal = grootste / breedte;
    const vp = pagina.getViewport({ scale: schaal, offsetX: helft === 1 ? -(vol.width * schaal) / 2 : 0 });
    const w = Math.round(breedte * schaal);
    const h = Math.round(vp.height);
    const { canvas, context } = doc.canvasFactory.create(w, h);
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, w, h);
    await pagina.render({ canvasContext: context, canvas, viewport: vp }).promise;
    const png = canvas.toBuffer('image/png');
    doc.canvasFactory.destroy({ canvas, context });
    for (const b of BREEDTES) {
      await sharp(png).resize({ width: b }).webp({ quality: b >= 1800 ? 70 : 76 }).toFile(path.join(doel, `${i + 1}-${b}.webp`));
    }

    // Tekst (bij een gesplitste dubbele pagina: alleen wat op die helft staat).
    const midden = vol.width / 2;
    const inhoud = await pagina.getTextContent();
    let tekst = '';
    for (const item of inhoud.items) {
      if (!('str' in item)) continue;
      const x = item.transform[4] + (item.width ?? 0) / 2;
      if (helft === 0 && x >= midden) continue;
      if (helft === 1 && x < midden) continue;
      tekst += item.str + (item.hasEOL ? '\n' : '');
    }
    paginas.push({ tekst: tekst.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim() });
  }
  await doc.cleanup();

  await writeFile(
    jsonPad,
    JSON.stringify({ hash, breedte: maat.breedte, hoogte: maat.hoogte, breedtes: BREEDTES, paginas }, null, 1),
  );
  console.log(`pdf-paginas: ${naam} → ${paginas.length} pagina's (${((Date.now() - start) / 1000).toFixed(1)} s)`);
}
