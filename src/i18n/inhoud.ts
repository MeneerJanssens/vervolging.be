import type { Taal } from './index';

// Content in src/content/ is Nederlands. De Franse vertaling staat in hetzelfde bestand,
// onder `fr:` (bv. fr.titel, fr.samenvatting). Ontbreekt een vertaling, dan toont de
// Franse site de Nederlandse tekst en waarschuwt de build.

type MetFr = { fr?: Record<string, unknown> };

const gemeld = new Set<string>();

/** De velden van een content-item in de gevraagde taal. */
export function vertaal<D extends MetFr>(item: { id: string; collection?: string; data: D }, taal: Taal): Omit<D, 'fr'> {
  const { fr, ...nl } = item.data;
  if (taal === 'nl') return nl;
  if (!fr || Object.keys(fr).length === 0) {
    const sleutel = `${item.collection ?? ''}/${item.id}`;
    if (!gemeld.has(sleutel)) {
      gemeld.add(sleutel);
      console.warn(`[vertaling] Geen Franse vertaling voor ${sleutel}: de Franse site toont de Nederlandse tekst.`);
    }
    return nl;
  }
  return { ...nl, ...fr } as Omit<D, 'fr'>;
}

/** Tekst met lege regels tussen alinea's, als lijst van alinea's. */
export const alineas = (tekst = '') =>
  tekst.split(/\n{2,}/).map((a) => a.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
