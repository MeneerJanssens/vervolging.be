// Tweetaligheid: Nederlands (standaard) en Frans (onder /fr/).
// Nederlandse pagina's staan op vervolging.be, Franse op persecution.be/fr/... (zie netlify.toml).
//
// Nieuwe pagina? Zet ze hieronder in `paginas` met haar Franse tegenhanger,
// en zet een nieuwe Nederlandse pagina ook bij de domeinregels in netlify.toml,
// zodat de taalknop en de hreflang-links kloppen. `npm run vertalingen` toont wat nog ontbreekt.

import { site } from '../data/site';

export type Taal = 'nl' | 'fr';
export const talen: Taal[] = ['nl', 'fr'];

/** De taal van een pagina, afgeleid uit het pad ("/fr", "/fr/...", ook "/fr.html" tijdens de build). */
export const taalVan = (pathname: string): Taal => (/^\/fr(\/|\.html$|$)/.test(pathname) ? 'fr' : 'nl');

/** Nederlands pad ↔ Frans pad. */
export const paginas: [nl: string, fr: string][] = [
  ['/', '/fr'],
  ['/over-ons', '/fr/qui-sommes-nous'],
  ['/over-ons/ons-verhaal', '/fr/qui-sommes-nous/notre-histoire'],
  ['/over-ons/vrijwilliger-worden', '/fr/qui-sommes-nous/devenir-benevole'],
  ['/ons-werk', '/fr/notre-action'],
  ['/doe-mee', '/fr/agir'],
  ['/doe-mee/bid-mee', '/fr/agir/priez-avec-nous'],
  ['/doe-mee/bemoedig-iemand', '/fr/agir/ecrivez-une-carte'],
  ['/doe-mee/iedereen-een-bijbel', '/fr/agir/une-bible-pour-chacun'],
  ['/doe-mee/gratis-boek', '/fr/agir/livre-gratuit'],
  ['/doe-mee/nodig-ons-uit', '/fr/agir/invitez-nous'],
  ['/getuigenissen', '/fr/temoignages'],
  ['/agenda', '/fr/agenda'],
  ['/de-stem', '/fr/la-voix'],
  ['/noord-korea', '/fr/coree-du-nord'],
  ['/steun-ons', '/fr/soutenez-nous'],
  ['/contact', '/fr/contact'],
  ['/privacy', '/fr/confidentialite'],
  ['/bedankt', '/fr/merci'],
  ['/404', '/fr/404'],
  ['/offline', '/fr/hors-ligne'],
];

// Pagina's met een variabel deel, bv. /lezen/2026-07-de-stem ↔ /fr/lire/2026-07-de-stem
const voorvoegsels: [nl: string, fr: string][] = [['/lezen/', '/fr/lire/']];

/** Het adres van dezelfde pagina in de andere taal (of de startpagina als er geen tegenhanger is). */
export function tegenhanger(pad: string, naar: Taal): string {
  const [hash] = pad.match(/#.*$/) ?? [''];
  const zonder = pad.replace(/#.*$/, '');
  const van = naar === 'fr' ? 0 : 1;
  const doel = naar === 'fr' ? 1 : 0;
  const paar = paginas.find((p) => p[van] === zonder);
  if (paar) return paar[doel] + hash;
  const vv = voorvoegsels.find((p) => zonder.startsWith(p[van]));
  if (vv) return vv[doel] + zonder.slice(vv[van].length) + hash;
  return naar === 'fr' ? '/fr' : '/';
}

/** Een intern adres uit de (Nederlandse) content omzetten naar de taal van de pagina. Externe links blijven ongewijzigd. */
export const lokaal = (href: string, taal: Taal) =>
  taal === 'nl' || !href.startsWith('/') || taalVan(href) === 'fr' ? href : tegenhanger(href, 'fr');

/** Het volledige, officiële adres van een pagina: Frans op persecution.be, Nederlands op vervolging.be. */
export const volledigAdres = (pad: string) => new URL(pad, taalVan(pad) === 'fr' ? site.fransDomein : site.domein);

/**
 * Link voor de taalknop. Op de echte site gaat die naar het andere domein;
 * lokaal en op een deploy preview blijft hij binnen dezelfde site, zodat je beide talen kan nakijken.
 */
export const taalLink = (pad: string) => (process.env.CONTEXT === 'production' ? volledigAdres(pad).href : pad);

/** Datumnotatie per taal. */
export const locale: Record<Taal, string> = { nl: 'nl-BE', fr: 'fr-BE' };
