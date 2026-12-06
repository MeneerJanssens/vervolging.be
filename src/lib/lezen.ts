import type { CollectionEntry } from 'astro:content';

/** Het adres van een nummer in de eigen bladerlezer, eventueel meteen op een bepaalde pagina. */
export const leesLink = (t: CollectionEntry<'tijdschriften'>, pagina?: number) =>
  `/lezen/${t.id}${pagina ? `#pagina-${pagina}` : ''}`;
