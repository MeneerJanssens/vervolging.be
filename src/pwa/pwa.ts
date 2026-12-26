// Draait op elke pagina: service worker aanmelden, installatieknop in de voettekst en formulieren zonder internet.

interface InstallatieVraag extends Event {
  prompt(): Promise<unknown>;
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

const blok = document.querySelector<HTMLElement>('[data-app]');
const knop = blok?.querySelector<HTMLElement>('[data-app-knop]');
const uitleg = blok?.querySelector<HTMLElement>('[data-app-ios]');
const alsApp = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

if (blok && knop && uitleg && !alsApp) {
  // Chrome, Edge, Samsung Internet: de browser meldt zelf dat installeren kan.
  let vraag: InstallatieVraag | undefined;
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    vraag = e as InstallatieVraag;
    knop.hidden = blok.hidden = false;
  });
  knop.addEventListener('click', () => {
    vraag?.prompt();
    vraag = undefined; // een vraag kan maar één keer gesteld worden
    blok.hidden = true;
  });
  addEventListener('appinstalled', () => (blok.hidden = true));

  // iPhone en iPad kennen geen installatieknop: daar leggen we uit hoe het moet.
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) uitleg.hidden = blok.hidden = false;
}

// Zonder internet zou versturen op een foutpagina eindigen; zo blijft wat je typte staan.
document.addEventListener('submit', (e) => {
  const melding = (e.target as HTMLElement).querySelector<HTMLElement>('[data-geen-internet]');
  if (!melding) return;
  melding.hidden = navigator.onLine;
  if (!navigator.onLine) e.preventDefault();
});
