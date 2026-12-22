import type { Place } from './index.ts';
import { urzadDach } from './urzad-dach.ts';
import { urzadOkolica } from './urzad-okolica.ts';
import { serce } from './urzad-serce.ts';
import { urzadBarwy, urzadWnetrza } from './urzad-wnetrza.ts';

export const urzad: Place = {
  style: { T: 0.44, outer: { t: 'tynk', c: '#9a8c6c', s: 2.4, wear: 0.7 }, core: 'pustak', coreTint: '#a89a90', slab: 'beton', wood: '#6b4f3a', base: { t: 'beton', c: '#8a8a86', s: 2 }, wear: 0.6 },
  lamp: 'swietlowka', lamps: { sekretariat: 'kula', gabinet: 'zyrandol', konferencyjna: 'kula', usc: 'zyrandol', archiwum: 'zarowka', dekoracje: 'zarowka' },
  roof: { shape: () => null, build: urzadDach }, site: urzadOkolica, dress: urzadWnetrza, look: urzadBarwy, heart: serce,
};
