import QRCode from 'qrcode';
import { site } from '../data/site';

// Betaal-QR-code volgens de EPC-standaard (SEPA-overschrijving).
// Belgische bankapps lezen hem en vullen begunstigde, IBAN en mededeling in.
// Het bedrag blijft leeg, zodat de gever het zelf kiest.
export function epcTekst(): string {
  return [
    'BCD', // vaste code
    '002', // versie
    '1', // tekenset UTF-8
    'SCT', // SEPA Credit Transfer
    site.bic,
    `${site.naam} ${site.rechtsvorm}`.slice(0, 70),
    site.iban.replace(/\s/g, ''),
    '', // bedrag: leeg
    '', // doel
    '', // gestructureerde mededeling
    site.mededeling.slice(0, 140),
  ].join('\n');
}

export async function betaalQrSvg(): Promise<string> {
  return QRCode.toString(epcTekst(), {
    type: 'svg',
    errorCorrectionLevel: 'M', // voorgeschreven door de EPC-standaard
    margin: 2,
    color: { dark: '#0a2342', light: '#ffffff' },
  });
}
