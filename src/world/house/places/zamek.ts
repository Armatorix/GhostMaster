import { shade } from '../shade.ts';
import { zamekDach } from './zamek-dach.ts';
import { pozwolenieNaBudowe } from './zamek-napisy.ts';
import { okolica } from './zamek-okolica.ts';
import { wnetrza } from './zamek-wnetrza.ts';
import type { Place } from './index.ts';

/** Każdy pokój świeci inaczej, bo każdy kończyła inna ekipa. */
const SWIATLO: Record<string, string> = { brama: '#d8e4d0', spa: '#a8dcc8', rycerska: '#ffa850', kuchnia: '#f2c070', komnata: '#f0a0a0', kaplica: '#c8d8e4', wieza: '#ffc27c', dokumenty: '#e4dc98' };

export const zamek: Place = {
  style: { T: 0.5, outer: { t: 'kamien', c: '#8d8778', s: 1.5, wear: 0.5 }, core: 'pustak', coreTint: '#a8a29a', slab: 'beton', wood: '#6b4f3a', base: { t: 'beton', c: '#8a8a86', s: 2 }, wear: 0.72 },
  lamp: 'zyrandol', lamps: { brama: 'swietlowka', spa: 'kula', kuchnia: 'metal', komnata: 'zyrandol', kaplica: 'swietlowka', wieza: 'emalia', dokumenty: 'zarowka' }, modern: true,
  look(r, k) { k.lampC = SWIATLO[r.id] ?? k.lampC; k.ceil = 'beton'; k.ceilC = shade('#8f8d86', r.floor > 2 ? 0.95 : 0.82); k.core = 'pustak'; k.coreTint = '#a59f96'; k.crown = r.id === 'rycerska' || r.id === 'komnata' ? 2 : 0; if (r.id === 'wieza' || r.id === 'brama') k.under = 'pustak'; },
  roof: { build: zamekDach }, site: okolica, dress: wnetrza,
  heart(m) { pozwolenieNaBudowe(m, 0, -0.035, 0.085, 1.04, 0.05); },
};
