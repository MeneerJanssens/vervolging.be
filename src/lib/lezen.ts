import type { CollectionEntry } from 'astro:content';
import type { Taal } from '../i18n';

/** Het adres van een nummer in de eigen bladerlezer, eventueel meteen op een bepaalde pagina. */
export const leesLink = (t: CollectionEntry<'tijdschriften'>, pagina?: number, taal: Taal = 'nl') =>
  `${taal === 'fr' ? '/fr/lire/' : '/lezen/'}${t.id}${pagina ? `#pagina-${pagina}` : ''}`;

const maand = new Intl.DateTimeFormat('fr-BE', { month: 'long', timeZone: 'UTC' });
const jaar = (d: Date) => d.getUTCFullYear();

/** Franse editie van een tweemaandelijks nummer, bv. "janvier–février 2026". */
export function editieFr(datum: Date): string {
  const volgende = new Date(Date.UTC(datum.getUTCFullYear(), datum.getUTCMonth() + 1, 1));
  return `${maand.format(datum)}–${maand.format(volgende)} ${jaar(volgende)}`;
}
