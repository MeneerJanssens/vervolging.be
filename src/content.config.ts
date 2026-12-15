import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Elk item is een Markdown-bestand in src/content/<collectie>/.
// Nieuw project, evenement of nummer van De Stem? Kopieer een bestaand bestand en pas het aan.
// De Franse vertaling staat in hetzelfde bestand onder `fr:` (zie src/i18n/inhoud.ts).

const projecten = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projecten' }),
  schema: ({ image }) =>
    z.object({
      land: z.string(),
      titel: z.string(),
      samenvatting: z.string(),
      status: z.enum(['lopend', 'afgerond']),
      jaar: z.number(),
      foto: image().optional(),
      fotoAlt: z.string().optional(),
      // true = geen foto van het project zelf, maar een sfeerbeeld
      fotoIllustratie: z.boolean().default(false),
      // Link naar het verhaal in De Stem, bv. "/lezen/2025-09-de-stem#pagina-6"
      leesMeer: z.string().optional(),
      volgorde: z.number().default(100),
      fr: z.object({ land: z.string(), titel: z.string(), samenvatting: z.string(), fotoAlt: z.string() }).partial().optional(),
    }),
});

const evenementen = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/evenementen' }),
  schema: ({ image }) =>
    z.object({
      titel: z.string(),
      datum: z.coerce.date(),
      einddatum: z.coerce.date().optional(),
      plaats: z.string().optional(),
      samenvatting: z.string(),
      foto: image().optional(),
      fotoAlt: z.string().optional(),
      link: z.string().optional(),
      linkTekst: z.string().optional(),
      video: z.string().optional(),
      concept: z.boolean().default(false),
      fr: z
        .object({ titel: z.string(), plaats: z.string(), samenvatting: z.string(), fotoAlt: z.string(), linkTekst: z.string() })
        .partial()
        .optional(),
    }),
});

const tijdschriften = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/tijdschriften' }),
  schema: ({ image }) =>
    z.object({
      titel: z.string(),
      reeks: z.enum(['de-stem']),
      editie: z.string(),
      datum: z.coerce.date(),
      cover: image(),
      // De pdf in public/pdf/, bv. "/pdf/2026-05-de-stem.pdf". Wordt getoond in de eigen lezer op /lezen/<bestandsnaam>.
      pdf: z.string().regex(/^\/pdf\/.+\.pdf$/, 'Gebruik de vorm /pdf/<naam>.pdf'),
      // Franse site: vertaalde titel/editie, en de Franse uitgave als die er is
      // (fr.pdf = /pdf/<naam>.pdf, fr.cover = Franse cover). Zonder fr.pdf toont de Franse site de Nederlandse pdf.
      fr: z
        .object({
          titel: z.string(),
          editie: z.string(),
          pdf: z.string().regex(/^\/pdf\/.+\.pdf$/, 'Gebruik de vorm /pdf/<naam>.pdf'),
          cover: image(),
        })
        .partial()
        .optional(),
    }),
});

const videos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/videos' }),
  schema: ({ image }) =>
    z.object({
      titel: z.string(),
      youtubeId: z.string(),
      thumbnail: image(),
      samenvatting: z.string(),
      volgorde: z.number().default(100),
      uitgelicht: z.boolean().default(false),
      fr: z.object({ titel: z.string(), samenvatting: z.string() }).partial().optional(),
    }),
});

const boeken = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/boeken' }),
  schema: ({ image }) =>
    z.object({
      titel: z.string(),
      auteur: z.string().optional(),
      cover: image().optional(),
      kort: z.string(),
      beschikbaar: z.boolean().default(true),
      volgorde: z.number().default(100),
      // fr.tekst = vertaling van de tekst onder de frontmatter (lege regel = nieuwe alinea)
      fr: z.object({ titel: z.string(), kort: z.string(), tekst: z.string() }).partial().optional(),
    }),
});

export const collections = { projecten, evenementen, tijdschriften, videos, boeken };
