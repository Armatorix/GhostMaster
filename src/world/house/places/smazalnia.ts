import type { Place } from './index.ts';
import { dach } from './smazalnia-dach.ts';
import { okolica } from './smazalnia-okolica.ts';
import { serce, wystroj } from './smazalnia-wnetrza.ts';

/** Pensjonat U Posejdona: każdy pokój z innego sezonu i z innych resztek. */
export const smazalnia: Place = {
  style: { T: 0.44, outer: { t: 'tynk', c: '#6c8f94', s: 2.2, wear: 0.6 }, core: 'pustak', coreTint: '#a89a90', slab: 'beton', wood: '#6b4f3a', base: { t: 'beton', c: '#8a8a86', s: 2 }, wear: 0.6 },
  lamp: 'zarowka', lamps: { smaz: 'swietlowka', taras: 'latarnia', wc: 'kula', pok1: 'abazur', pok2: 'abazur', recepcja: 'metal', papa: 'zarowka', sklad: 'emalia' },
  floors: { smaz: 'kafelki' },
  look(r, look) {
    if (r.id === 'smaz') { look.wall = { t: 'kafelki', c: '#a19d92', s: 1.2, wear: 0.5, gloss: 0.6 }; look.over = { y: 1.72, skin: { t: 'tynk', c: '#8c8472', s: 1.9, wear: 0.72 } }; look.floorC = '#726c60'; look.trim = '#4a5a58'; look.plaster = '#7d7668'; look.lampC = '#d9dcc8'; } // kafelki po pas, wyżej tłuszcz
    if (r.id === 'taras') { look.wall = { t: 'deski', c: '#5c8088', s: 1.6, wear: 0.75 }; look.floorC = '#7a6a56'; look.trim = '#a39a80'; }
    if (r.id === 'pok1') look.lampC = '#ffb46a'; if (r.id === 'papa') { look.wall = { ...look.wall, c: '#7d705a' }; look.lampC = '#ffb070'; }
    if (r.id === 'sklad') { look.wall = { t: 'falista', c: '#6d7f88', s: 2.2, wear: 0.4, gloss: 0.6 }; look.trim = '#4c4a4a'; look.floorC = '#6d6458'; }
  },
  roof: { build: dach }, site: okolica, dress: wystroj, heart: serce,
};
