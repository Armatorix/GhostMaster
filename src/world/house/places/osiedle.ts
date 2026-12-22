import type { RoomLook } from '../plan.ts';
import { dach } from './osiedle-dach.ts';
import { okolica } from './osiedle-okolica.ts';
import { serce } from './osiedle-serce.ts';
import { wystroj } from './osiedle-wnetrza.ts';
import type { Place } from './index.ts';

/** Barwa światła i ścian: wszędzie zimno jak w lodówce, ciepło tylko tam, gdzie ktoś naprawdę mieszka. */
const POKOJ: Record<string, { sciana: string; swiatlo: string; podloga: string }> = {
  garaz: { sciana: '#989ea1', swiatlo: '#bfdccf', podloga: '#74787b' }, komorka: { sciana: '#7a8086', swiatlo: '#cfe0f4', podloga: '#6a6d70' }, ochrona: { sciana: '#6d7f95', swiatlo: '#c4dcf0', podloga: '#63686e' },
  mikro: { sciana: '#aaa9a0', swiatlo: '#ffd2a0', podloga: '#8d8272' }, inwest: { sciana: '#a3a8ac', swiatlo: '#dfe8f2', podloga: '#75787b' }, salon: { sciana: '#b5a6a9', swiatlo: '#f0dde2', podloga: '#9a938a' },
  lazienka: { sciana: '#acb9b9', swiatlo: '#d8ecf2', podloga: '#7f8b8c' }, wiertarka: { sciana: '#aca48f', swiatlo: '#e6e2d0', podloga: '#857a69' }, taras: { sciana: '#6b7d70', swiatlo: '#cfe2ea', podloga: '#6b716e' }, antresola: { sciana: '#b0b3b2', swiatlo: '#cddcf4', podloga: '#85807a' },
};
/** Nowe osiedle: białe, równe i puste. Zimny LED, beton, szkło i ani jednego śladu, że ktoś tu był. */
export const osiedle: Place = {
  style: { T: 0.44, outer: { t: 'tynk', c: '#b4babf', s: 3.4, wear: 0.05 }, core: 'pustak', coreTint: '#b7bdc4', slab: 'beton', wood: '#7e8184', base: { t: 'beton', c: '#6e7276', s: 2.6 }, wear: 0.12 },
  lamp: 'metal', lamps: { garaz: 'swietlowka', ochrona: 'swietlowka', mikro: 'zarowka', inwest: 'zarowka', salon: 'kula', lazienka: 'kula', antresola: 'kula' }, floors: { inwest: 'beton', taras: 'deski' }, modern: true,
  look(r, look: RoomLook) {
    const k = POKOJ[r.id]; if (!k) return; look.wall = { ...look.wall, c: k.sciana, wear: 0.05 }; look.lampC = k.swiatlo; look.floorC = k.podloga; look.dado = undefined; look.crown = 0; look.trim = '#5d6268'; look.ceilC = '#959a9f'; look.plaster = '#8b9094';
    if (r.id === 'garaz') { look.dado = { h: 1.05, boards: false, linia: '#8f7f3a', skin: { t: 'tynk', c: '#4f625c', s: 2.4, gloss: 0.5 } }; look.pas = { y: 2.62, h: 0.16, skin: { t: 'tynk', c: '#4f625c', s: 2 } }; }
    if (r.id === 'inwest') look.wall = { t: 'beton', c: '#a3a8ac', s: 2.6, wear: 0.08 }; // stan deweloperski: ściany w cenie, tynk w dopłacie
    if (r.id === 'ochrona') look.dado = { h: 1.1, boards: false, linia: '#2c3542', skin: { t: 'tynk', c: '#3d4a5c', s: 2.2, gloss: 0.6 } };
  },
  roof: { shape: () => null, build: dach }, site: okolica, dress: wystroj, heart: serce,
};
