import type { Place } from './index.ts';
import { telewizjaDach } from './telewizja-dach.ts';
import { telewizjaOkolica } from './telewizja-okolica.ts';
import { serce } from './telewizja-serce.ts';
import { telewizjaBarwy, telewizjaWnetrza } from './telewizja-wnetrza.ts';

export const telewizja: Place = {
  style: { T: 0.44, outer: { t: 'beton', c: '#6c6886', s: 2.8 }, core: 'beton', coreTint: '#a89a90', slab: 'beton', wood: '#6b4f3a', base: { t: 'beton', c: '#8a8a86', s: 2 }, wear: 0.6 },
  lamp: 'metal', modern: true, lamps: { hol: 'kula', montaz: 'swietlowka', garderoba: 'kula', green: 'abazur', newsroom: 'swietlowka', nadajnik: 'emalia' },
  roof: { shape: () => null, build: telewizjaDach }, site: telewizjaOkolica, dress: telewizjaWnetrza, look: telewizjaBarwy, heart: serce,
};
