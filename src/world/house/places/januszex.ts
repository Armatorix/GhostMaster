import type { Place } from './index.ts';
import { dach } from './januszex-dach.ts';
import { okolica } from './januszex-okolica.ts';
import { serce, wystroj } from './januszex-wnetrza.ts';

/** Januszpol: na dole blacha i jarzeniówki, w gabinecie boazeria i żyrandol, na górze ludzie w dawnym kurniku. */
export const januszex: Place = {
  style: { T: 0.44, outer: { t: 'falista', c: '#74806a', s: 2.2, wear: 0.4 }, core: 'pustak', coreTint: '#a89a90', slab: 'beton', wood: '#6b4f3a', base: { t: 'beton', c: '#8a8a86', s: 2 }, wear: 0.6 },
  lamp: 'swietlowka', lamps: { rampa: 'metal', gabinet: 'zyrandol', umowy: 'metal', kwatera: 'zarowka' },
  look(r, look) {
    if (look.lamp === 'swietlowka') look.lampC = r.id === 'szatnia' ? '#cfe0d4' : '#d9dcc6';
    if (r.id === 'hala') { look.wall = { ...look.wall, c: '#7d868a' }; look.floorC = '#74767a'; } if (r.id === 'rampa') look.wall = { ...look.wall, c: '#806a60' };
    if (r.id === 'szatnia') { look.wall = { ...look.wall, c: '#8fa39c' }; if (look.over) look.over.skin = { ...look.over.skin, c: '#8f9284' }; look.floorC = '#8a8a80'; } if (r.id === 'biuro') { look.wall = { ...look.wall, c: '#a08f6c' }; look.floorC = '#7d705a'; }
    if (r.id === 'kuchnia') { look.wall = { ...look.wall, c: '#a39668' }; if (look.over) look.over.skin = { ...look.over.skin, c: '#94865c' }; } if (r.id === 'umowy') look.wall = { ...look.wall, c: '#8a8674' }; if (r.id === 'kwatera') look.wall = { ...look.wall, c: '#84705a' };
  },
  modern: true, roof: { build: dach }, site: okolica, dress: wystroj, heart: serce,
};
