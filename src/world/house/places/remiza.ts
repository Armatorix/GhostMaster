import type { Place } from './index.ts';
import { shade } from '../shade.ts';
import { remizaDach } from './remiza-dach.ts';
import { remizaOkolica } from './remiza-okolica.ts';
import { remizaSerce, remizaWnetrza } from './remiza-wnetrza.ts';

/** Remiza w Kozich Dołach: cegła i odpadający tynk, czerwona lamperia, wieża na węże i sala, w której straż gasi głównie pragnienie. */
export const remiza: Place = {
  style: { T: 0.44, outer: { t: 'tynk', c: '#a2937a', s: 2.2, wear: 0.78 }, core: 'cegla', coreTint: '#a8897c', slab: 'beton', wood: '#6b4f3a', base: { t: 'cegla', c: '#8a6a5e', s: 1.5 }, wear: 0.62 },
  lamp: 'kula', lamps: { garaz: 'swietlowka', szatnia: 'swietlowka', magazyn: 'zarowka', sala: 'disco', kuchnia: 'emalia', tradycja: 'zyrandol', dyzurka: 'metal' },
  floors: { garaz: 'beton', szatnia: 'kafelki', magazyn: 'beton', sala: 'parkiet', kuchnia: 'lino', toaleta: 'kafelki', tradycja: 'parkiet', dyzurka: 'deski' },
  look(r, k) {
    if (r.id === 'garaz') { k.dado = { h: 1.2, boards: false, skin: { t: 'tynk', c: '#6a2c24', s: 2, wear: 0.6, gloss: 0.5 } }; k.lampC = '#cfe0cc'; }
    else if (r.id === 'magazyn') k.wall.c = shade(k.wall.c, 0.85, 0.7);
    else if (r.id === 'sala') { k.lampC = '#ffac84'; k.floorC = '#7d5638'; }
    else if (r.id === 'tradycja') k.crown = 2;
  },
  roof: { build: remizaDach }, site: remizaOkolica, dress: remizaWnetrza, heart: remizaSerce,
};
