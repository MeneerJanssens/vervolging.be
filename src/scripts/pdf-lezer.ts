// Bladerlezer voor pdf's: PDF.js tekent de pagina's, page-flip zorgt voor het omslaan.
// Op een breed scherm zie je twee pagina's naast elkaar (zoals een tijdschrift),
// op een smal scherm één pagina tegelijk en blader je door te vegen.
// Brede pdf-pagina's (een dubbele pagina, zoals De Stem die aanlevert) worden in twee losse pagina's gesplitst.

import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from 'pdfjs-dist';
import werkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PageFlip } from 'page-flip/dist/js/page-flip.module.js';

GlobalWorkerOptions.workerSrc = werkerUrl;

const MAX_DPR = 2;
const MAX_CANVAS = 4096; // breedte in pixels; groter vraagt te veel geheugen op gsm's
const ZOOMSTAPPEN = [1, 1.5, 2, 3];

type Getekend = { breedte: number; taak?: Promise<void> };
/** Eén pagina in het boek: pdf-pagina `nr`, helemaal (null) of de linker- (0) of rechterhelft (1). */
type Deel = { nr: number; helft: 0 | 1 | null };

export async function startLezer(root: HTMLElement) {
  const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const podium = $('[data-podium]');
  const maat = $('[data-maat]');
  const boek = $('[data-boek]');
  const melding = $('[data-melding]');
  const meldingTekst = $('[data-melding-tekst]');
  const knopVorige = $<HTMLButtonElement>('[data-vorige]');
  const knopVolgende = $<HTMLButtonElement>('[data-volgende]');
  const knopZoom = $<HTMLButtonElement>('[data-zoom]');
  const knopVolledig = $<HTMLButtonElement>('[data-volledig]');
  const invoer = $<HTMLInputElement>('[data-pagina-invoer]');
  const totaal = $('[data-totaal]');
  const zoomlaag = $('[data-zoomlaag]');
  const zoomvlak = $('[data-zoomvlak]');
  const pdfUrl = root.dataset.pdf!;

  const toonFout = () => {
    melding.classList.add('fout');
    melding.querySelector('.laden')?.remove();
    meldingTekst.innerHTML = '';
    meldingTekst.append('Dit nummer kon niet geladen worden. ');
    const a = document.createElement('a');
    a.href = pdfUrl;
    a.textContent = 'Open de pdf';
    meldingTekst.append(a, '.');
  };

  let doc: PDFDocumentProxy;
  const delen: Deel[] = [];
  let basis = { width: 595, height: 842 }; // afmetingen van één pagina, in pdf-punten
  try {
    doc = await getDocument({ url: pdfUrl }).promise;
    for (let nr = 1; nr <= doc.numPages; nr++) {
      const vp = (await doc.getPage(nr)).getViewport({ scale: 1 });
      if (vp.width > vp.height * 1.2) {
        delen.push({ nr, helft: 0 }, { nr, helft: 1 });
        if (nr === 1) basis = { width: vp.width / 2, height: vp.height };
      } else {
        delen.push({ nr, helft: null });
        if (nr === 1) basis = { width: vp.width, height: vp.height };
      }
    }
  } catch (e) {
    console.error(e);
    toonFout();
    return;
  }

  const aantal = delen.length;
  const verhouding = basis.width / basis.height; // breedte / hoogte van één pagina

  /** Tekent pagina i van het boek op een (nieuw) canvas van de gevraagde breedte in pixels. */
  const tekenOpCanvas = async (i: number, doelBreedte: number) => {
    const { nr, helft } = delen[i];
    const pagina = await doc.getPage(nr);
    const vol = pagina.getViewport({ scale: 1 });
    const breedte = helft === null ? vol.width : vol.width / 2;
    const schaal = doelBreedte / breedte;
    const vp = pagina.getViewport({ scale: schaal, offsetX: helft === 1 ? -(vol.width * schaal) / 2 : 0 });
    const c = document.createElement('canvas');
    c.width = Math.round(breedte * schaal);
    c.height = Math.round(vp.height);
    await pagina.render({ canvas: c, viewport: vp }).promise;
    return c;
  };

  // ---------- Pagina's ----------
  // Elke pagina is een <img> (geen canvas): page-flip kloont pagina's tijdens het omslaan,
  // en bij een kloon van een canvas gaat de inhoud verloren. Een afbeelding blijft wel zichtbaar.
  // Daarnaast krijgt elke pagina de tekst uit de pdf, onzichtbaar maar leesbaar voor schermlezers.
  const paginas: HTMLElement[] = [];
  const beelden: HTMLImageElement[] = [];
  const getekend: (Getekend | undefined)[] = [];
  for (let i = 0; i < aantal; i++) {
    const div = document.createElement('div');
    div.className = 'pagina';
    // Cover en achterkant stijf, de rest buigt bij het omslaan.
    if (i === 0 || i === aantal - 1) div.dataset.density = 'hard';
    const img = document.createElement('img');
    img.alt = '';
    img.draggable = false;
    const tekst = document.createElement('div');
    tekst.className = 'vh';
    tekst.setAttribute('role', 'region');
    tekst.setAttribute('aria-label', `Pagina ${i + 1}`);
    div.append(img, tekst);
    boek.append(div);
    paginas.push(div);
    beelden.push(img);
  }

  // Tekst per pagina (bij een gesplitste dubbele pagina: alleen de tekst op die helft).
  (async () => {
    for (let i = 0; i < aantal; i++) {
      try {
        const { nr, helft } = delen[i];
        const pagina = await doc.getPage(nr);
        const midden = pagina.getViewport({ scale: 1 }).width / 2;
        const inhoud = await pagina.getTextContent();
        let tekst = '';
        for (const item of inhoud.items) {
          if (!('str' in item)) continue;
          const x = item.transform[4] + (item.width ?? 0) / 2;
          if (helft === 0 && x >= midden) continue;
          if (helft === 1 && x < midden) continue;
          tekst += item.str + (item.hasEOL ? '\n' : '');
        }
        const p = document.createElement('p');
        p.textContent = tekst.trim() || 'Op deze pagina staat geen tekst.';
        paginas[i].querySelector('.vh')!.append(p);
      } catch (e) {
        console.error(e);
      }
    }
  })();

  const zetBeeld = (i: number, url: string) => {
    const oud = beelden[i].src;
    beelden[i].src = url;
    if (oud.startsWith('blob:')) URL.revokeObjectURL(oud);
  };

  const naarBlobUrl = (c: HTMLCanvasElement) =>
    new Promise<string>((ok, fout) =>
      c.toBlob((b) => (b ? ok(URL.createObjectURL(b)) : fout(new Error('toBlob mislukt'))), 'image/jpeg', 0.9),
    );

  const tekenPagina = (i: number, cssBreedte: number): Promise<void> => {
    const doel = Math.min(MAX_CANVAS, Math.round(cssBreedte * Math.min(window.devicePixelRatio || 1, MAX_DPR)));
    const huidig = getekend[i];
    if (huidig && huidig.breedte >= doel * 0.9) return huidig.taak ?? Promise.resolve();
    const stand: Getekend = { breedte: doel };
    getekend[i] = stand;
    stand.taak = (async () => {
      // De oude (lagere) resolutie blijft zichtbaar tot de nieuwe klaar is.
      const c = await tekenOpCanvas(i, doel);
      const url = await naarBlobUrl(c);
      c.width = c.height = 0;
      if (getekend[i] !== stand) return URL.revokeObjectURL(url); // intussen opgeruimd of opnieuw aangevraagd
      zetBeeld(i, url);
    })().catch((e) => {
      console.error(e);
      if (getekend[i] === stand) getekend[i] = undefined;
    });
    return stand.taak;
  };

  // Ruim pagina's ver van de huidige op, zodat lange nummers op gsm geen geheugenproblemen geven.
  const ruimOp = (rond: number) => {
    for (let i = 0; i < aantal; i++) {
      if (Math.abs(i - rond) > 10 && getekend[i]) {
        getekend[i] = undefined;
        beelden[i].removeAttribute('src');
      }
    }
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
    width: basis.width,
    height: basis.height,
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
    const paginaBreedte = flip.getBoundsRect()?.pageWidth ?? maat.clientWidth;
    // Eerst wat je ziet, dan de buren (voor vlot omslaan).
    const volgorde = [...pag];
    for (let d = 1; d <= 3; d++) volgorde.push(pag[pag.length - 1] + d, i - d);
    (async () => {
      for (const p of volgorde) if (p >= 0 && p < aantal) await tekenPagina(p, paginaBreedte);
    })();
    ruimOp(i);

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

  melding.hidden = true;
  invoer.disabled = false;
  invoer.max = String(aantal);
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

  if (document.fullscreenEnabled) {
    knopVolledig.hidden = false;
    knopVolledig.addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen().catch(() => {});
    });
  }

  // ---------- Vergroten ----------
  let zoomStap = 0;
  let zoomPaginas: number[] = [];
  let zoomOpener: HTMLElement | null = null;

  let zoomRonde = 0;
  const tekenZoom = async (behoudMidden = false) => {
    const ronde = ++zoomRonde;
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
      zoomvlak.append(rij);
    }
    while (rij.children.length < zoomPaginas.length) rij.append(document.createElement('canvas'));
    const doeken = [...rij.querySelectorAll('canvas')];
    doeken.forEach((c) => {
      c.style.width = `${cssBreedte}px`;
      c.style.height = `${cssHoogte}px`;
    });
    rij.style.paddingTop = `${Math.max(0, (vlakH - cssHoogte) / 2)}px`;

    zoomvlak.scrollLeft = fx * zoomvlak.scrollWidth - zoomvlak.clientWidth / 2;
    zoomvlak.scrollTop = fy * zoomvlak.scrollHeight - (behoudMidden ? zoomvlak.clientHeight / 2 : 0);

    const doel = Math.min(MAX_CANVAS, Math.round(cssBreedte * Math.min(window.devicePixelRatio || 1, MAX_DPR)));
    await Promise.all(
      zoomPaginas.map(async (p, k) => {
        const tijdelijk = await tekenOpCanvas(p, doel);
        if (ronde !== zoomRonde || zoomlaag.hidden) return; // intussen verder gezoomd of gesloten
        const c = doeken[k];
        c.width = tijdelijk.width;
        c.height = tijdelijk.height;
        c.getContext('2d')!.drawImage(tijdelijk, 0, 0);
        tijdelijk.width = tijdelijk.height = 0;
      }),
    );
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
    zoomRonde++;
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
