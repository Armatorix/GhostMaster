import type { Place } from './index.ts';
import { plebaniaDach, plebaniaPolac } from './plebania-dach.ts';
import { plebaniaOkolica } from './plebania-okolica.ts';
import { plebaniaSerce, plebaniaWnetrza } from './plebania-wnetrza.ts';

/** Plebania w Świętej Woli: kremowy tynk na nowym styropianie, czerwona dachówka i wnętrza, na które kuria patrzy z rosnącym zainteresowaniem. */
export const plebania: Place = {
  style: { T: 0.44, outer: { t: 'tynk', c: '#c9b98f', s: 2.2, wear: 0.22 }, core: 'pustak', coreTint: '#a39a90', slab: 'belki', wood: '#6b4a34', base: { t: 'kamien', c: '#8a8680', s: 1.3 }, wear: 0.42 },
  lamp: 'abazur', lamps: { winiarnia: 'latarnia', kotlownia: 'zarowka', jadalnia: 'zyrandol', kuchnia: 'emalia', wikary: 'metal', kaplica: 'zyrandol', strych: 'latarnia' },
  floors: { winiarnia: 'klepisko', kotlownia: 'beton', kancelaria: 'parkiet', jadalnia: 'parkiet', kuchnia: 'kafelki', sypialnia: 'deski', wikary: 'lino', kaplica: 'posadzka', strych: 'deski' },
  look(r, k) { if (r.floor < 3) k.ceil = 'tynk'; if (r.id === 'kaplica') k.crown = 2; else if (r.id === 'strych') k.crown = 0; else if (r.id === 'kancelaria') k.floorC = '#6e4a30'; },
  runner: true, roof: { shape: plebaniaPolac, build: plebaniaDach }, site: plebaniaOkolica, dress: plebaniaWnetrza, heart: plebaniaSerce,
};
