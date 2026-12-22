import { shade } from '../shade.ts';
import { dach } from './blok-dach.ts';
import { okolica } from './blok-okolica.ts';
import { serce } from './blok-serce.ts';
import { wystroj } from './blok-wnetrza.ts';
import type { Place } from './index.ts';

/** Stary blok: zmęczony, zagracony, ludzki. Ciepłe światło sodowe, spękany beton i każdy balkon jak strych. */
export const blok: Place = {
  style: { T: 0.44, outer: { t: 'beton', c: '#8b8c88', s: 3, wear: 0.38 }, core: 'beton', coreTint: '#a89a90', slab: 'beton', wood: '#6b4f3a', base: { t: 'beton', c: '#75756f', s: 2 }, wear: 0.66 },
  lamp: 'kula', lamps: { pralnia: 'swietlowka', klatka: 'zarowka', krysia: 'abazur', adm: 'swietlowka', kawalerka: 'abazur', kuchnia: 'emalia', damian: 'zarowka', suszarnia: 'zarowka', salon: 'zyrandol', golebnik: 'latarnia' },
  look(r, look) {
    if (r.id === 'klatka') look.dado = { h: 1.5, boards: false, linia: '#28423a', skin: { t: 'tynk', s: 2, c: '#4a6a5c', wear: 0.6, gloss: 0.6 } }; // olejna lamperia
    if (r.id === 'klatka') { look.wall = { t: 'tynk', c: '#8f927c', s: 1.9, wear: 0.72 }; }
    if (r.id === 'suszarnia') look.floorC = '#6f6e68'; if (r.id === 'adm') { look.lampC = '#cfe0bc'; } if (r.id === 'damian') look.floorC = '#565a5e';
    if (r.id === 'salon' || r.id === 'kawalerka') look.floorC = shade(look.floorC, 0.85); if (r.id === 'piwnica') look.floorC = '#5f5e5a';
  },
  roof: { shape: () => null, build: dach }, site: okolica, dress: wystroj, heart: serce,
};
