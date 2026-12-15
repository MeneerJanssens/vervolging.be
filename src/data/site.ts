// Centrale gegevens van HVK. Pas hier aan, dan verandert het overal op de site.

export const site = {
  naam: 'Hulp aan de Verdrukte Kerk',
  kort: 'HVK',
  rechtsvorm: 'vzw',
  tagline: 'De stem van vervolgde christenen',
  email: 'info@hvk-aem.be',
  adres: {
    straat: 'Romboutsstraat 7',
    postcode: '1932',
    gemeente: 'Zaventem',
  },
  // TODO: ondernemingsnummer aanvullen (verplicht op de website van een vzw)
  ondernemingsnummer: '',
  iban: 'BE28 4162 0287 8120',
  bic: 'KREDBBEB',
  // Mededeling bij een gift (ook in de betaal-QR-code op Steun ons)
  mededeling: 'Gift HVK',
  kofi: 'https://ko-fi.com/hulpaandeverdruktekerk',
  facebook: 'https://www.facebook.com/HVKAEM/',
  // TODO: YouTube-kanaal-URL aanvullen
  youtube: '',
  // Franse versie (onder /fr/, persecution.be stuurt daarheen door)
  fr: {
    naam: "Aide aux Églises Martyres",
    kort: 'AEM',
    rechtsvorm: 'asbl',
    tagline: 'La voix des chrétiens persécutés',
    // De rekening en de vzw blijven dezelfde; ook de mededeling (voor de boekhouding).
  },
  // Het Franse domein (alleen voor documentatie en doorverwijzing in netlify.toml)
  fransDomein: 'https://persecution.be',
  goatcounter: 'https://hvk.goatcounter.com/count',
};

export type NavItem = { label: string; href: string; children?: { label: string; href: string }[] };

// Menu per taal. Een nieuwe pagina ook in src/i18n/index.ts (paginas) zetten.
export const navigatie: NavItem[] = [
  {
    label: 'Over ons',
    href: '/over-ons',
    children: [
      { label: 'Wie we zijn', href: '/over-ons' },
      { label: 'Ons verhaal', href: '/over-ons/ons-verhaal' },
      { label: 'Vrijwilliger worden', href: '/over-ons/vrijwilliger-worden' },
    ],
  },
  { label: 'Ons werk', href: '/ons-werk' },
  {
    label: 'Doe mee',
    href: '/doe-mee',
    children: [
      { label: 'Bid mee', href: '/doe-mee/bid-mee' },
      { label: 'Schrijf een kaart', href: '/doe-mee/bemoedig-iemand' },
      { label: 'Iedereen een Bijbel', href: '/doe-mee/iedereen-een-bijbel' },
      { label: 'Gratis boek', href: '/doe-mee/gratis-boek' },
      { label: 'Nodig ons uit', href: '/doe-mee/nodig-ons-uit' },
    ],
  },
  { label: 'Getuigenissen', href: '/getuigenissen' },
  { label: 'Agenda', href: '/agenda' },
  { label: 'De Stem', href: '/de-stem' },
];

export const navigatieFr: NavItem[] = [
  {
    label: 'Qui sommes-nous',
    href: '/fr/qui-sommes-nous',
    children: [
      { label: 'Qui nous sommes', href: '/fr/qui-sommes-nous' },
      { label: 'Notre histoire', href: '/fr/qui-sommes-nous/notre-histoire' },
      { label: 'Devenir bénévole', href: '/fr/qui-sommes-nous/devenir-benevole' },
    ],
  },
  { label: 'Notre action', href: '/fr/notre-action' },
  {
    label: 'Agir',
    href: '/fr/agir',
    children: [
      { label: 'Priez avec nous', href: '/fr/agir/priez-avec-nous' },
      { label: 'Écrivez une carte', href: '/fr/agir/ecrivez-une-carte' },
      { label: 'Une Bible pour chacun', href: '/fr/agir/une-bible-pour-chacun' },
      { label: 'Livre gratuit', href: '/fr/agir/livre-gratuit' },
      { label: 'Invitez-nous', href: '/fr/agir/invitez-nous' },
    ],
  },
  { label: 'Témoignages', href: '/fr/temoignages' },
  { label: 'Agenda', href: '/fr/agenda' },
  { label: 'Magazine', href: '/fr/magazine' },
];
