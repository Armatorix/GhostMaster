import type { Place } from './index.ts';
import { dachKopalni } from './kopalnia-dach.ts';
import { okolicaKopalni } from './kopalnia-okolica.ts';
import { serceKopalni, wnetrzaKopalni } from './kopalnia-wnetrza.ts';

/** Kopalnia „Święty Spokój” w noc przed zamknięciem szybu. */
export const kopalnia: Place = {
  style: { T: 0.44, outer: { t: 'cegla', c: '#96584a', s: 1.5 }, core: 'cegla', coreTint: '#a89a90', slab: 'beton', wood: '#6b4f3a', base: { t: 'beton', c: '#8a8a86', s: 2 }, wear: 0.6 },
  lamp: 'latarnia', lamps: { warsztat: 'emalia', cechownia: 'kula', lampownia: 'kula', nadszybie: 'metal', laznia: 'zarowka', dyrekcja: 'zyrandol', orkiestra: 'abazur' },
  look: (r, look) => { if (r.id === 'chodnik' || r.id === 'komora') look.obudowa = false; }, // te dwa wyrobiska mają własną obudowę w dress
  roof: { build: dachKopalni }, site: okolicaKopalni, dress: wnetrzaKopalni, heart: serceKopalni,
};
