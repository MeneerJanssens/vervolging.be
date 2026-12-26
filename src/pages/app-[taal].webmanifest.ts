// Het app-manifest per taal: /app-nl.webmanifest (vervolging.be) en /app-fr.webmanifest (persecution.be/fr).
// De schermafbeeldingen in public/app/ verschijnen in het installatievenster (vernieuwen: zie README).
import type { APIRoute } from 'astro';
import { talen, type Taal } from '../i18n';
import { ui } from '../i18n/ui';

export const getStaticPaths = () => talen.map((taal) => ({ params: { taal } }));

const perTaal = {
  nl: {
    start: '/',
    snelkoppelingen: [['Steun ons', '/steun-ons'], ['De Stem', '/de-stem'], ['Bid mee', '/doe-mee/bid-mee'], ['Agenda', '/agenda']],
    scherm: 'Startpagina',
  },
  fr: {
    start: '/fr',
    snelkoppelingen: [['Faire un don', '/fr/soutenez-nous'], ['La Voix', '/fr/la-voix'], ['Priez avec nous', '/fr/agir/priez-avec-nous'], ['Agenda', '/fr/agenda']],
    scherm: "Page d'accueil",
  },
} satisfies Record<Taal, unknown>;

export const GET: APIRoute = ({ params }) => {
  const taal = params.taal as Taal;
  const t = ui[taal];
  const { start, snelkoppelingen, scherm } = perTaal[taal];
  const icoon = (naam: string, maat: number, purpose: string) => ({ src: `/app/${naam}.png`, sizes: `${maat}x${maat}`, type: 'image/png', purpose });
  return new Response(
    JSON.stringify({
      id: start,
      name: t.naam,
      short_name: t.kort,
      description: t.beschrijving,
      lang: `${taal}-BE`,
      dir: 'ltr',
      start_url: start,
      scope: start,
      display: 'standalone',
      background_color: '#ffffff',
      theme_color: '#0a2342',
      categories: ['lifestyle', 'news'],
      icons: [icoon('icoon-192', 192, 'any'), icoon('icoon-512', 512, 'any'), icoon('icoon-rond-512', 512, 'maskable')],
      shortcuts: snelkoppelingen.map(([name, url]) => ({ name, url, icons: [icoon('icoon-192', 192, 'any')] })),
      screenshots: [
        { src: `/app/scherm-${taal}-smal.jpg`, sizes: '780x1688', type: 'image/jpeg', form_factor: 'narrow', label: scherm },
        { src: `/app/scherm-${taal}-breed.jpg`, sizes: '1280x800', type: 'image/jpeg', form_factor: 'wide', label: scherm },
      ],
    }),
  );
};
