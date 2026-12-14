// Bladerlezer voor De Stem. De pagina's staan al als afbeeldingen (en tekst) in de HTML:
// die worden tijdens het bouwen uit de pdf gemaakt door scripts/pdf-paginas.mjs.
// Dit script laat er alleen een boek van maken met page-flip en kiest per pagina de juiste resolutie.
// Op een breed scherm zie je twee pagina's naast elkaar (zoals een tijdschrift),
// op een smal scherm één pagina tegelijk en blader je door te vegen.

import { PageFlip } from 'page-flip/dist/js/page-flip.module.js';

const MAX_DPR = 2;
const ZOOMSTAPPEN = [1, 1.5, 2, 3];

export function startLezer(root: HTMLElement) {
  const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const podium = $('[data-podium]');
  const maat = $('[data-maat]');
  const boek = $('[data-boek]');
  const melding = $('[data-melding]');
  const knopVorige = $<HTMLButtonElement>('[data-vorige]');
  const knopVolgende = $<HTMLButtonElement>('[data-volgende]');
  const knopZoom = $<HTMLButtonElement>('[data-zoom]');
  const knopVolledig = $<HTMLButtonElement>('[data-volledig]');
  const invoer = $<HTMLInputElement>('[data-pagina-invoer]');
  const totaal = $('[data-totaal]');
  const zoomlaag = $('[data-zoomlaag]');
  const zoomvlak = $('[data-zoomvlak]');

  const map = root.dataset.map!;
  const breedtes = root.dataset.breedtes!.split(',').map(Number).sort((a, b) => a - b);
  const verhouding = Number(root.dataset.verhouding); // breedte / hoogte van één pagina
  const paginas = [...boek.querySelectorAll<HTMLElement>('.pagina')];
  const beelden = paginas.map((p) => p.querySelector('img')!);
  const aantal = paginas.length;

  /** Het adres van pagina i (vanaf 0) in de kleinste breedte die minstens `pixels` breed is. */
  const bron = (i: number, pixels: number) => {
    const b = breedtes.find((w) => w >= pixels * 0.9) ?? breedtes[breedtes.length - 1];
    return { b, url: `${map}${i + 1}-${b}.webp` };
  };
  const nodig = (cssBreedte: number) => cssBreedte * Math.min(window.devicePixelRatio || 1, MAX_DPR);

  // Per pagina de breedte die nu geladen is (of wordt). Een scherpere versie vervangt de vorige
  // pas als ze binnen is, zodat je nooit een lege pagina ziet.
  const geladen = beelden.map(() => breedtes[0]);
  const laadPagina = (i: number, cssBreedte: number) => {
    const { b, url } = bron(i, nodig(cssBreedte));
    const img = beelden[i];
    if (img.loading === 'lazy') img.loading = 'eager';
    if (b <= geladen[i]) return;
    geladen[i] = b;
    const voor = new Image();
    voor.decoding = 'async';
    voor.src = url;
    voor
      .decode()
      .then(() => {
        if (geladen[i] === b) img.src = url;
      })
      .catch(() => {});
  };

  // ---------- Afmetingen ----------
  let liggend = true; // twee pagina's naast elkaar

  const berekenMaat = () => {
    const stijl = getComputedStyle(knopVorige);
    const pijlenNaast = stijl.position !== 'absolute';
    const pijlBreedte = pijlenNaast
      ? knopVorige.offsetWidth + knopVolgende.offsetWidth + 4 * parseFloat(stijl.marginLeft || '0')
      : 0;
    const beschikbaarB = Math.max(100, podium.clientWidth - pijlBreedte - 8);
    const beschikbaarH = Math.max(100, podium.clientHeight - 16);
    const paginaLiggend = Math.min(beschikbaarB / 2, beschikbaarH * verhouding);
    const paginaStaand = Math.min(beschikbaarB, beschikbaarH * verhouding);
    liggend = aantal > 1 && paginaLiggend >= paginaStaand * 0.8;
    const breedte = Math.floor(liggend ? paginaLiggend * 2 : paginaStaand);
    maat.style.width = `${breedte}px`;
    return breedte;
  };

  // ---------- Startpagina uit het adres (#pagina-6, of het oude Heyzine-formaat #page/6) ----------
  const leesHash = () => {
    const m = location.hash.match(/^#(?:pagina-|page\/)(\d+)$/);
    return m ? Math.min(aantal, Math.max(1, parseInt(m[1], 10))) - 1 : 0;
  };

  // Deze luisteraar moet vóór die van page-flip komen: eerst de maat, dan herberekent page-flip zichzelf.
  window.addEventListener('resize', () => {
    berekenMaat();
    zetOrientatie();
  });

  berekenMaat();
  const flip = new PageFlip(boek, {
    width: 1000 * verhouding,
    height: 1000,
    size: 'stretch',
    minWidth: 1,
    maxWidth: 100000,
    minHeight: 1,
    maxHeight: 100000,
    showCover: true,
    usePortrait: true,
    autoSize: true,
    mobileScrollSupport: false,
    maxShadowOpacity: 0.35,
    flippingTime: 700,
    startPage: leesHash(),
  });
  const instellingen = flip.getSettings();

  // page-flip kiest zelf staand of liggend op basis van minWidth. We sturen dat bij via onze eigen berekening.
  const zetOrientatie = () => {
    instellingen.minWidth = liggend ? 1 : 1_000_000;
  };
  zetOrientatie();
  boek.style.minWidth = '0';

  flip.loadFromHTML(paginas);
  boek.style.minWidth = '0';

  const zichtbaar = (): number[] => {
    const i = flip.getCurrentPageIndex();
    if (flip.getOrientation() === 'portrait' || i === 0) return [i];
    // In de liggende stand is de huidige index de linkerpagina van het paar.
    const links = i % 2 === 1 ? i : i - 1;
    return [links, links + 1].filter((p) => p >= 0 && p < aantal);
  };

  const bijwerken = () => {
    const pag = zichtbaar();
    const i = pag[0];
    // Breedte van één pagina op het scherm (getBoundsRect().pageWidth klopt niet in de staande stand).
    const paginaBreedte = flip.getOrientation() === 'portrait' ? maat.clientWidth : maat.clientWidth / 2;
    // Eerst wat je ziet, dan de buren (voor vlot omslaan).
    const volgorde = [...pag];
    for (let d = 1; d <= 2; d++) volgorde.push(pag[pag.length - 1] + d, i - d);
    for (const p of volgorde) if (p >= 0 && p < aantal) laadPagina(p, paginaBreedte);

    paginas.forEach((div, k) => div.setAttribute('aria-hidden', String(!pag.includes(k))));

    invoer.value = String(i + 1);
    totaal.textContent = pag.length > 1 ? `– ${pag[1] + 1} / ${aantal}` : `/ ${aantal}`;
    knopVorige.disabled = i <= 0;
    knopVolgende.disabled = pag[pag.length - 1] >= aantal - 1;
    const hash = i > 0 ? `#pagina-${i + 1}` : '';
    if (location.hash !== hash) history.replaceState(null, '', hash || location.pathname + location.search);
  };

  flip.on('flip', bijwerken);
  flip.on('changeOrientation', bijwerken);
  window.addEventListener('resize', () => requestAnimationFrame(bijwerken));

  // Pas tonen als page-flip de pagina's echt op hun plaats gezet heeft (anders verspringt het beeld).
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      root.classList.add('klaar');
      melding.hidden = true;
    }),
  );
  invoer.disabled = false;
  knopZoom.disabled = false;
  bijwerken();

  // ---------- Bediening ----------
  knopVorige.addEventListener('click', () => flip.flipPrev());
  knopVolgende.addEventListener('click', () => flip.flipNext());

  const gaNaar = (n: number) => {
    const p = Math.min(aantal, Math.max(1, n)) - 1;
    flip.turnToPage(p);
    bijwerken();
  };
  invoer.addEventListener('change', () => gaNaar(parseInt(invoer.value, 10) || 1));
  invoer.addEventListener('keydown', (e) => e.stopPropagation());
  window.addEventListener('hashchange', () => gaNaar(leesHash() + 1));

  // De knop staat standaard in de HTML (zodat de balk niet verspringt); weg waar volledig scherm niet kan (iPhone).
  if (!document.fullscreenEnabled) knopVolledig.hidden = true;
  else {
    knopVolledig.addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen().catch(() => {});
    });
  }

  // ---------- Vergroten ----------
  let zoomStap = 0;
  let zoomPaginas: number[] = [];
  let zoomOpener: HTMLElement | null = null;

  const tekenZoom = (behoudMidden = false) => {
    const vlakB = zoomvlak.clientWidth - 32;
    const vlakH = zoomvlak.clientHeight - 32;
    // Stap 1 = passend op het scherm, daarna groter.
    const pas = Math.min(vlakB / zoomPaginas.length, vlakH * verhouding);
    const cssBreedte = Math.round(pas * ZOOMSTAPPEN[zoomStap]);
    const cssHoogte = Math.round(cssBreedte / verhouding);

    const fx = behoudMidden ? (zoomvlak.scrollLeft + zoomvlak.clientWidth / 2) / zoomvlak.scrollWidth : 0.5;
    const fy = behoudMidden ? (zoomvlak.scrollTop + zoomvlak.clientHeight / 2) / zoomvlak.scrollHeight : 0;

    let rij = zoomvlak.querySelector<HTMLElement>('.zoom-rij');
    if (!rij) {
      rij = document.createElement('div');
      rij.className = 'zoom-rij';
      for (const p of zoomPaginas) {
        const img = document.createElement('img');
        img.alt = '';
        img.draggable = false;
        img.src = beelden[p].currentSrc || beelden[p].src; // meteen iets tonen
        img.dataset.pagina = String(p);
        rij.append(img);
      }
      zoomvlak.append(rij);
    }
    const imgs = [...rij.querySelectorAll('img')];
    imgs.forEach((img) => {
      img.style.width = `${cssBreedte}px`;
      img.style.height = `${cssHoogte}px`;
    });
    rij.style.paddingTop = `${Math.max(0, (vlakH - cssHoogte) / 2)}px`;

    zoomvlak.scrollLeft = fx * zoomvlak.scrollWidth - zoomvlak.clientWidth / 2;
    zoomvlak.scrollTop = fy * zoomvlak.scrollHeight - (behoudMidden ? zoomvlak.clientHeight / 2 : 0);

    // Scherpere versie laden als die nodig is.
    imgs.forEach((img) => {
      const { url } = bron(Number(img.dataset.pagina), nodig(cssBreedte));
      if (img.src.endsWith(url)) return;
      const voor = new Image();
      voor.src = url;
      voor
        .decode()
        .then(() => {
          if (!zoomlaag.hidden && img.isConnected) img.src = url;
        })
        .catch(() => {});
    });
  };

  // Alles achter de vergroting is onbereikbaar zolang die open is.
  const achtergrond = [...root.children].filter((el) => el !== zoomlaag) as HTMLElement[];

  const openZoom = () => {
    zoomOpener = document.activeElement as HTMLElement | null;
    achtergrond.forEach((el) => (el.inert = true));
    zoomPaginas = zichtbaar();
    zoomStap = 0;
    zoomvlak.innerHTML = '';
    zoomlaag.hidden = false;
    zoomvlak.focus();
    tekenZoom();
  };
  const sluitZoom = () => {
    zoomlaag.hidden = true;
    achtergrond.forEach((el) => (el.inert = false));
    zoomvlak.innerHTML = '';
    zoomOpener?.focus();
  };
  const zoom = (richting: number) => {
    const nieuw = Math.min(ZOOMSTAPPEN.length - 1, Math.max(0, zoomStap + richting));
    if (nieuw === zoomStap) return;
    zoomStap = nieuw;
    tekenZoom(true);
  };

  window.addEventListener('resize', () => {
    if (!zoomlaag.hidden) tekenZoom(true);
  });

  knopZoom.addEventListener('click', openZoom);
  $('[data-zoom-sluit]').addEventListener('click', sluitZoom);
  $('[data-zoom-in]').addEventListener('click', () => zoom(1));
  $('[data-zoom-uit]').addEventListener('click', () => zoom(-1));
  boek.addEventListener('dblclick', openZoom);

  // Slepen met de muis in de vergroting (op touchscreens scroll je gewoon).
  let sleep: { x: number; y: number; l: number; t: number } | null = null;
  zoomvlak.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return;
    e.preventDefault();
    sleep = { x: e.clientX, y: e.clientY, l: zoomvlak.scrollLeft, t: zoomvlak.scrollTop };
    zoomvlak.setPointerCapture(e.pointerId);
  });
  zoomvlak.addEventListener('pointermove', (e) => {
    if (!sleep) return;
    zoomvlak.scrollLeft = sleep.l - (e.clientX - sleep.x);
    zoomvlak.scrollTop = sleep.t - (e.clientY - sleep.y);
  });
  zoomvlak.addEventListener('pointerup', () => (sleep = null));
  zoomvlak.addEventListener('pointercancel', () => (sleep = null));

  // ---------- Toetsenbord ----------
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (!zoomlaag.hidden) {
      if (e.key === 'Escape') sluitZoom();
      else if (e.key === '+' || e.key === '=') zoom(1);
      else if (e.key === '-') zoom(-1);
      return;
    }
    switch (e.key) {
      case 'ArrowRight':
      case 'PageDown':
        flip.flipNext();
        break;
      case 'ArrowLeft':
      case 'PageUp':
        flip.flipPrev();
        break;
      case 'Home':
        gaNaar(1);
        break;
      case 'End':
        gaNaar(aantal);
        break;
      case 'z':
      case 'Z':
        openZoom();
        break;
      case 'f':
      case 'F':
        if (!knopVolledig.hidden) knopVolledig.click();
        break;
      default:
        return;
    }
    e.preventDefault();
  });
}
