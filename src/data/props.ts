import type { AnchorType, PropKind } from './types.ts';

export interface PropInfo {
  label: string;
  anchor?: AnchorType;
  w: number;
  h: number;
  /** floor = stoi na podłodze, wall = wisi (y = wysokość dolnej krawędzi nad podłogą). */
  lift: number;
  /** Miejsce do spania lub siedzenia. */
  rest?: 'sleep' | 'sit';
}

export const PROPS: Record<PropKind, PropInfo> = {
  wanna: { label: 'Wanna', anchor: 'woda', w: 104, h: 52, lift: 0 },
  umywalka: { label: 'Umywalka', anchor: 'woda', w: 44, h: 62, lift: 0 },
  zlew: { label: 'Zlew', anchor: 'woda', w: 74, h: 72, lift: 0 },
  studnia: { label: 'Stara studnia', anchor: 'woda', w: 80, h: 96, lift: 0 },
  beczka: { label: 'Beczka', anchor: 'woda', w: 46, h: 58, lift: 0 },
  akwarium: { label: 'Akwarium', anchor: 'woda', w: 78, h: 88, lift: 0 },
  fontanna: { label: 'Fontanna', anchor: 'woda', w: 100, h: 90, lift: 0 },
  kolo: { label: 'Koło młyńskie', anchor: 'woda', w: 130, h: 136, lift: 0 },
  piec: { label: 'Piec kaflowy', anchor: 'ogien', w: 62, h: 128, lift: 0 },
  kominek: { label: 'Kominek', anchor: 'ogien', w: 96, h: 96, lift: 0 },
  kuchenka: { label: 'Kuchenka', anchor: 'ogien', w: 54, h: 72, lift: 0 },
  swiece: { label: 'Świece', anchor: 'ogien', w: 40, h: 92, lift: 0 },
  okno: { label: 'Okno', anchor: 'szklo', w: 66, h: 78, lift: 54 },
  lustro: { label: 'Lustro', anchor: 'szklo', w: 44, h: 76, lift: 48 },
  gablota: { label: 'Gablota', anchor: 'szklo', w: 78, h: 104, lift: 0 },
  telewizor: { label: 'Telewizor', anchor: 'prad', w: 76, h: 84, lift: 0 },
  bezpieczniki: { label: 'Bezpieczniki', anchor: 'prad', w: 40, h: 50, lift: 66 },
  komputer: { label: 'Komputer', anchor: 'prad', w: 84, h: 88, lift: 0 },
  gramofon: { label: 'Gramofon', anchor: 'prad', w: 54, h: 98, lift: 0 },
  ksero: { label: 'Ksero', anchor: 'prad', w: 62, h: 68, lift: 0 },
  lodowka: { label: 'Lodówka', anchor: 'prad', w: 50, h: 112, lift: 0 },
  aparatura: { label: 'Aparatura', anchor: 'prad', w: 70, h: 96, lift: 0 },
  konsola: { label: 'Konsola DJ-a', anchor: 'prad', w: 100, h: 76, lift: 0 },
  szafa: { label: 'Szafa', anchor: 'graty', w: 76, h: 126, lift: 0 },
  skrzynia: { label: 'Skrzynia', anchor: 'graty', w: 74, h: 46, lift: 0 },
  regal: { label: 'Regał', anchor: 'graty', w: 80, h: 122, lift: 0 },
  zegar: { label: 'Stary zegar', anchor: 'graty', w: 38, h: 126, lift: 0 },
  manekin: { label: 'Manekin', anchor: 'graty', w: 40, h: 106, lift: 0 },
  biurko: { label: 'Biurko', anchor: 'graty', w: 96, h: 56, lift: 0, rest: 'sit' },
  stol: { label: 'Stół', anchor: 'graty', w: 112, h: 50, lift: 0, rest: 'sit' },
  bar: { label: 'Bar', anchor: 'graty', w: 120, h: 112, lift: 0 },
  lozko: { label: 'Łóżko', anchor: 'sen', w: 116, h: 58, lift: 0, rest: 'sleep' },
  kanapa: { label: 'Kanapa', anchor: 'sen', w: 112, h: 54, lift: 0, rest: 'sit' },
  lezanka: { label: 'Leżanka', anchor: 'sen', w: 108, h: 48, lift: 0, rest: 'sleep' },
  drzwi: { label: 'Stare drzwi', anchor: 'prog', w: 56, h: 112, lift: 0 },
  winda: { label: 'Winda', anchor: 'prog', w: 70, h: 120, lift: 0 },
  donica: { label: 'Paproć', anchor: 'ziemia', w: 46, h: 80, lift: 0 },
  klepisko: { label: 'Klepisko', anchor: 'ziemia', w: 92, h: 22, lift: 0 },
  worki: { label: 'Worki', anchor: 'ziemia', w: 86, h: 56, lift: 0 },
  obraz: { label: 'Obraz', w: 48, h: 40, lift: 84 },
  krzeslo: { label: 'Krzesło', w: 34, h: 58, lift: 0, rest: 'sit' },
  tort: { label: 'Tort', w: 50, h: 92, lift: 0 },
  makieta: { label: 'Makieta osiedla', anchor: 'graty', w: 120, h: 82, lift: 0 },
};
