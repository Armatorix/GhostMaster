import type { PropKind } from '../../data/types.ts';
import type { Maker } from './index.ts';
import { lampy, makietaHaldy, slusarski } from './odmiany-kopalnia.ts';
import * as nowe from './odmiany-nowe.ts';
import * as mokre from './odmiany-mokre.ts';
import * as rozne from './odmiany-rozne.ts';
import { kontusz, krol, mikolaj, pasterz } from './odmiany-postacie.ts';
import { maszyna, nastawnia, realizator, wieza } from './odmiany-pulpity.ts';
import { kanapa, skrzynia } from './odmiany-siedzi.ts';
import { skad } from './plyta-kit.ts';

/** Meble z własną etykietą: mapa/pokój/numer mebla. Reszta mebli tego rodzaju wygląda po staremu. */
const TU: Partial<Record<PropKind, Record<string, Maker>>> = {
  konsola: { 'kopalnia/nadszybie/1': maszyna, 'dworzec/nastawnia/0': nastawnia, 'telewizja/rezyserka/0': realizator, 'blok/damian/1': wieza },
  regal: { 'kopalnia/lampownia/0': lampy, 'kopalnia/warsztat/3': nowe.regal, 'dworzec/schowki/2': nowe.regal, 'blok/suszarnia/2': nowe.regal, 'plebania/winiarnia/2': nowe.regal, 'januszex/umowy/1': nowe.regal },
  stol: { 'kopalnia/warsztat/0': slusarski, 'osiedle/wiertarka/0': rozne.wiertarki },
  donica: { 'osiedle/taras/1': rozne.tuja, 'osiedle/taras/2': rozne.tuja, 'smazalnia/papa/2': rozne.palma },
  gablota: { 'smazalnia/recepcja/1': rozne.pamiatki },
  telewizor: { 'telewizja/pogoda/1': rozne.pogoda },
  drzwi: { 'januszex/rampa/1': rozne.brama, 'deweloper/garaz/2': rozne.drzwiStalowe, 'blok/klatka/0': rozne.drzwiStalowe, 'kopalnia/cechownia/3': rozne.drzwiStalowe },
  aparatura: { 'telewizja/nadajnik/0': rozne.serwery, 'telewizja/nadajnik/3': rozne.serwery, 'deweloper/serwery/0': rozne.serwery, 'deweloper/serwery/1': rozne.serwery },
  manekin: { 'urzad/dekoracje/1': mikolaj, 'plebania/strych/1': pasterz, 'plebania/strych/2': krol, 'dwor/galeria/2': kontusz },
  okno: { 'telewizja/studio/4': rozne.dykta, 'januszex/biuro/3': nowe.okno },
  winda: { 'blok/klatka/1': nowe.winda },
  lodowka: { 'dworzec/tunel/1': mokre.automat },
  fontanna: { 'zamek/spa/0': mokre.jacuzzi },
  makieta: { 'kopalnia/dyrekcja/2': makietaHaldy },
  skrzynia: { 'dworzec/schowki/1': skrzynia, 'januszex/umowy/2': skrzynia },
};

/** Nowe budynki: zimne, z tanich materiałów, już zużyte. Tu cały rodzaj mebla ma nowszą wersję. */
const NOWE: Partial<Record<PropKind, Maker>> = { wanna: mokre.wanna, umywalka: mokre.umywalka, zlew: mokre.zlew, kuchenka: mokre.kuchenka, lodowka: mokre.lodowka, szafa: nowe.szafa, lozko: nowe.lozko, okno: nowe.okno, lustro: nowe.lustro, winda: nowe.winda, regal: nowe.regal, kanapa, skrzynia }, NOWE_MAPY = new Set(['osiedle', 'telewizja', 'deweloper']);

/** Odmiana mebla w tym miejscu. Ziarno spoza map (podgląd, duchy mebli) daje zwykły mebel. */
export function odmiana(kind: PropKind, seed: number): Maker | undefined { const g = skad(seed); return g && (TU[kind]?.[`${g.mapa}/${g.pokoj}/${g.nr}`] ?? (NOWE_MAPY.has(g.mapa) ? NOWE[kind] : undefined)); }
