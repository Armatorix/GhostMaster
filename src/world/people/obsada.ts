import type { Look, PersonDef } from '../../data/types.ts';
import { hashStr } from '../units.ts';

export type GlowaId = 'zwykly' | 'kanciasty' | 'kluska' | 'dziad' | 'patyk' | 'panna' | 'dama' | 'matrona' | 'babcia';
/** Szkielety: m mężczyzna, k kobieta, g gruby, gk gruba, c chudy. */
export type Sylwetka = 'm' | 'k' | 'g' | 'gk' | 'c';
export type Stroj = 'koszula' | 'bluza' | 'garnitur' | 'kitel' | 'kurtka' | 'fartuch' | 'kamizelka' | 'sweter' | 'bluzka' | 'sukienka' | 'dluga' | 'slubna' | 'habit' | 'sutanna';
/** Fryzury wypalone w `lud-wlosy`. */
export type Fryz = 'krotkie' | 'przedzialek' | 'rozczochrane' | 'jez' | 'bob' | 'bobik' | 'kok' | 'wianek' | 'dlugie' | 'afro' | 'szopa' | 'kucyk' | 'kitka' | 'kaszkiet' | 'daszek' | 'kucharska' | 'chusta' | 'welonik' | 'kapelusz' | 'rondo' | 'welon' | 'irokez';
export type Wzor = 'gladki' | 'pasy' | 'krata' | 'kwiaty' | 'prazki' | 'dzianina' | 'groszki' | 'jodelka';
export type Rzecz = 'telefon' | 'miernik' | 'notes' | 'kubek' | 'latarka' | 'klucze' | 'chochla' | 'kieliszek' | 'tasma' | 'chusteczka' | 'kadzielnica';
/** Co robi, gdy nic się nie dzieje. */
export type Nawyk = 'okulary' | 'telefon' | 'foto' | 'wlosy' | 'wasy' | 'broda' | 'krawat' | 'biodra' | 'zalozone' | 'plecy' | 'zegarek' | 'drapie' | 'taniec' | 'rzecz' | 'kieszenie' | 'modlitwa' | 'brzuch' | 'sluchawki';

export interface Rola {
  glowa: GlowaId; sylw: Sylwetka; stroj: Stroj; fryz: Fryz;
  /** Wiek 0..1: garbienie, tempo, siwe brwi. */ wiek: number;
  wzor?: Wzor; wzorKol?: string; dol?: 'gladki' | 'prazki' | 'krata'; oczy: string; usta?: string; brwi?: number; powieki?: string; rzesy?: number;
  /** Drugi kolor stroju (kołnierz, podszewka, kamizelka) i koszula pod spodem. */ kol2?: string; koszula?: string; buty?: 'polbuty' | 'trampki' | 'czolenka' | 'robocze'; butyKol?: string;
  rzecz?: Rzecz; nawyki: Nawyk[];
  /** Odchyłki twarzy: szerokość, żuchwa, broda, nos (długość, szerokość), wielkość oczu. */ tw?: number; zu?: number; br?: number; no?: number; nw?: number; oc?: number;
  wzrost?: number; czapkaKol?: string;
}

const R = (glowa: GlowaId, sylw: Sylwetka, stroj: Stroj, fryz: Fryz, wiek: number, oczy: string, nawyki: Nawyk[], o: Partial<Rola> = {}): Rola => ({ glowa, sylw, stroj, fryz, wiek, oczy, nawyki, ...o });
const PIWNE = '#5a3517', ORZECH = '#6b5426', ZIELONE = '#4a6b4a', SZARE = '#6f8290', NIEBIESKIE = '#466f96', CZARNE = '#33211a';

/** Ręcznie dobrane role wszystkich gości. Kto tu nie jest, dostaje rolę z samego wyglądu. */
export const OBSADA: Record<string, Rola> = {
  darek: R('zwykly', 'm', 'koszula', 'krotkie', 0.25, NIEBIESKIE, ['telefon', 'okulary', 'drapie'], { rzecz: 'telefon', wzor: 'krata', wzorKol: '#1c2440', buty: 'trampki', zu: 1.04, koszula: '#c9c3b4' }),
  kinga: R('panna', 'k', 'bluzka', 'kucyk', 0.05, ZIELONE, ['foto', 'wlosy', 'foto'], { wzor: 'groszki', wzorKol: '#e8d8c8', usta: '#a8453f', rzesy: 1, buty: 'trampki', oc: 1.06 }),
  zenon: R('kluska', 'g', 'koszula', 'wianek', 0.65, SZARE, ['brzuch', 'wasy', 'biodra', 'drapie'], { wzor: 'krata', wzorKol: '#20321f', buty: 'robocze', brwi: 1.35 }),
  ola: R('panna', 'k', 'sukienka', 'afro', 0.05, PIWNE, ['rzecz', 'wlosy', 'zalozone'], { rzecz: 'notes', wzor: 'kwiaty', wzorKol: '#7a2c2a', usta: '#7d3a35', rzesy: 1, nw: 1.25, no: 1.12, tw: 1.03, zu: 1.08, buty: 'polbuty' }),

  profesorowa: R('babcia', 'k', 'dluga', 'kok', 1, SZARE, ['okulary', 'zalozone', 'zegarek'], { wzor: 'jodelka', wzorKol: '#231b30', kol2: '#d8cfba', usta: '#8a4a48', rzesy: 0.4, buty: 'czolenka' }),
  dozorca: R('kluska', 'g', 'kurtka', 'kaszkiet', 0.6, PIWNE, ['rzecz', 'wasy', 'biodra'], { rzecz: 'klucze', koszula: '#8d8672', buty: 'robocze', brwi: 1.2, tw: 0.97, no: 1.12, czapkaKol: '#3a3a34' }),
  krawiec: R('dziad', 'c', 'kamizelka', 'wianek', 0.55, CZARNE, ['broda', 'rzecz', 'zegarek'], { rzecz: 'kieliszek', koszula: '#d6cfbf', kol2: '#4c1f33', zu: 0.95 }),
  bartek: R('zwykly', 'm', 'bluza', 'irokez', 0, ZIELONE, ['kieszenie', 'drapie', 'telefon'], { rzecz: 'telefon', kol2: '#1d1d22', buty: 'trampki', dol: 'gladki', tw: 0.95, no: 1.1, brwi: 1.1 }),
  hania: R('panna', 'k', 'sweter', 'dlugie', 0, PIWNE, ['wlosy', 'rzecz', 'zegarek'], { rzecz: 'notes', wzor: 'dzianina', rzesy: 0.8, buty: 'trampki', oc: 1.08, tw: 0.96, no: 0.95 }),
  agent: R('kanciasty', 'm', 'garnitur', 'przedzialek', 0.25, PIWNE, ['krawat', 'zegarek', 'telefon'], { rzecz: 'telefon', wzor: 'prazki', wzorKol: '#6b76a6', koszula: '#d8d4cb', zu: 0.92 }),

  mloda: R('panna', 'k', 'slubna', 'welon', 0.05, NIEBIESKIE, ['zalozone', 'wlosy', 'zegarek'], { usta: '#a83a44', rzesy: 1.2, buty: 'czolenka', butyKol: '#cfc8bc', powieki: '#b08a86' }),
  mlody: R('zwykly', 'm', 'garnitur', 'przedzialek', 0.15, PIWNE, ['krawat', 'zegarek', 'plecy'], { koszula: '#e2ded4', no: 1.25, tw: 1.02, buty: 'polbuty', brwi: 1.15 }),
  tesciowa: R('matrona', 'gk', 'sukienka', 'bob', 0.6, ZIELONE, ['zalozone', 'biodra', 'zegarek'], { wzor: 'kwiaty', wzorKol: '#0b2f33', usta: '#a02832', powieki: '#5d7f86', rzesy: 1, buty: 'czolenka', no: 1.25, zu: 1.06, brwi: 0.8 }),
  wujek: R('kluska', 'g', 'koszula', 'wianek', 0.65, NIEBIESKIE, ['rzecz', 'brzuch', 'taniec'], { rzecz: 'kieliszek', wzor: 'prazki', wzorKol: '#7d86a5', nw: 1.15, no: 1.1, tw: 1.04 }),
  ciocia: R('matrona', 'gk', 'sukienka', 'kok', 0.7, ORZECH, ['rzecz', 'wlosy', 'brzuch'], { rzecz: 'chusteczka', wzor: 'groszki', wzorKol: '#e9d7c2', usta: '#9c2f3f', powieki: '#8c7a9c', rzesy: 0.8, buty: 'czolenka', tw: 1.04, no: 0.85 }),
  dj: R('kanciasty', 'm', 'bluza', 'irokez', 0.35, CZARNE, ['sluchawki', 'taniec', 'zalozone'], { kol2: '#17151d', buty: 'trampki', nw: 1.12, zu: 0.95 }),
  druhna: R('panna', 'k', 'sukienka', 'dlugie', 0.05, PIWNE, ['zalozone', 'wlosy', 'zegarek'], { usta: '#7a2f38', rzesy: 1.1, powieki: '#6a5a78', nw: 1.18, no: 1.15, zu: 1.03, buty: 'czolenka', wzor: 'gladki' }),
  kucharz: R('kluska', 'g', 'fartuch', 'kucharska', 0.45, PIWNE, ['rzecz', 'brzuch', 'drapie'], { rzecz: 'chochla', no: 0.85, tw: 1.05, buty: 'robocze', brwi: 1.3, czapkaKol: '#ded9cc' }),
  kuzyn: R('patyk', 'c', 'koszula', 'rozczochrane', 0, NIEBIESKIE, ['telefon', 'kieszenie', 'drapie'], { rzecz: 'telefon', no: 0.9, buty: 'trampki', wzor: 'pasy', wzorKol: '#e3dccc' }),
  fotograf: R('dama', 'k', 'bluzka', 'bobik', 0.25, SZARE, ['foto', 'foto', 'biodra'], { usta: '#8f3038', rzesy: 0.7, buty: 'polbuty', kol2: '#1e1f33' }),

  marta: R('dama', 'k', 'sweter', 'bob', 0.2, PIWNE, ['sluchawki', 'zalozone', 'wlosy'], { wzor: 'gladki', usta: '#8c2c34', rzesy: 0.9, no: 0.9, buty: 'polbuty' }),
  kuba: R('kanciasty', 'm', 'koszula', 'rozczochrane', 0.2, ZIELONE, ['broda', 'kieszenie', 'zalozone'], { wzor: 'krata', wzorKol: '#0f2a2a', buty: 'robocze', no: 0.85, zu: 0.92, brwi: 1.2 }),
  inzynier: R('dziad', 'm', 'koszula', 'szopa', 0.6, SZARE, ['rzecz', 'okulary', 'drapie'], { rzecz: 'miernik', wzor: 'jodelka', wzorKol: '#6b4a1c', buty: 'robocze', no: 0.9, brwi: 1.5 }),
  magda: R('dama', 'k', 'bluzka', 'kucyk', 0.1, CZARNE, ['rzecz', 'zegarek', 'rzecz'], { rzecz: 'miernik', nw: 1.3, no: 0.82, tw: 1.03, rzesy: 0.7, usta: '#70352f', buty: 'robocze', kol2: '#4a4636' }),
  medium: R('dama', 'k', 'dluga', 'chusta', 0.45, ZIELONE, ['modlitwa', 'wlosy', 'taniec'], { wzor: 'kwiaty', wzorKol: '#c49a4a', usta: '#6d2745', powieki: '#5b4478', rzesy: 1.3, no: 1.25, buty: 'polbuty', oc: 1.08, czapkaKol: '#5a2c86' }),
  operator: R('kluska', 'g', 'bluza', 'daszek', 0.3, ORZECH, ['foto', 'brzuch', 'foto'], { buty: 'trampki', no: 0.8, nw: 0.9, tw: 0.98, czapkaKol: '#2d3a4c' }),
  stazysta: R('patyk', 'c', 'sweter', 'krotkie', 0, ORZECH, ['drapie', 'rzecz', 'kieszenie'], { rzecz: 'kubek', wzor: 'pasy', wzorKol: '#3c2a1c', buty: 'trampki', no: 0.72, zu: 1.06, oc: 1.08 }),

  bonifacja: R('babcia', 'k', 'habit', 'welonik', 0.7, NIEBIESKIE, ['modlitwa', 'zalozone', 'plecy'], { rzecz: 'kadzielnica', no: 0.85, zu: 1.1, brwi: 0.9, buty: 'polbuty', wzrost: 1.03 }),
  doktor: R('dziad', 'm', 'kitel', 'wianek', 0.6, PIWNE, ['rzecz', 'zegarek', 'plecy'], { rzecz: 'notes', koszula: '#9fb0b8', kol2: '#33405e', no: 0.9, zu: 1.08 }),
  recepcjonistka: R('matrona', 'gk', 'sukienka', 'bob', 0.45, NIEBIESKIE, ['biodra', 'zegarek', 'zalozone'], { kol2: '#e2d8c6', usta: '#a72d3a', powieki: '#6b8aa0', rzesy: 1, buty: 'czolenka', no: 0.9, zu: 0.96 }),
  pulkownik: R('dziad', 'm', 'garnitur', 'jez', 0.85, SZARE, ['plecy', 'wasy', 'zegarek'], { wzor: 'gladki', koszula: '#b9b397', kol2: '#8f7a3a', zu: 1.2, tw: 1.03, brwi: 1.6, no: 0.85 }),
  wandzia: R('matrona', 'gk', 'sukienka', 'kok', 0.8, NIEBIESKIE, ['taniec', 'wlosy', 'taniec'], { wzor: 'kwiaty', wzorKol: '#d9c9a8', usta: '#b03a50', powieki: '#7a9ab0', rzesy: 1.2, buty: 'czolenka', tw: 1.0, no: 0.75 }),
  jerzy: R('dziad', 'c', 'kamizelka', 'kapelusz', 0.9, NIEBIESKIE, ['taniec', 'plecy', 'rzecz'], { rzecz: 'chusteczka', wzor: 'krata', wzorKol: '#4a3413', koszula: '#cfc7b2', no: 1.05, brwi: 1.3, czapkaKol: '#6d5636' }),
  poetka: R('dama', 'k', 'dluga', 'dlugie', 0.3, ZIELONE, ['rzecz', 'modlitwa', 'wlosy'], { rzecz: 'notes', usta: '#5c2036', powieki: '#4a3a58', rzesy: 1.2, no: 1.15, tw: 0.96, buty: 'polbuty', oc: 1.05 }),
  konserwator: R('kluska', 'g', 'kurtka', 'daszek', 0.4, PIWNE, ['rzecz', 'drapie', 'biodra'], { rzecz: 'tasma', koszula: '#6f7a80', kol2: '#c8b83a', buty: 'robocze', tw: 0.95, zu: 0.95, no: 1.05, nw: 0.88, czapkaKol: '#33405e' }),

  prezes: R('kluska', 'g', 'garnitur', 'wianek', 0.5, SZARE, ['telefon', 'zegarek', 'brzuch'], { rzecz: 'telefon', wzor: 'prazki', wzorKol: '#7f86b0', koszula: '#dcd6ca', zu: 1.1, no: 0.95, brwi: 1.1, wzrost: 1.03 }),
  egzorcysta: R('patyk', 'c', 'sutanna', 'rondo', 0.35, CZARNE, ['modlitwa', 'zegarek', 'plecy'], { rzecz: 'kadzielnica', no: 1.3, br: 1.2, zu: 0.95, brwi: 1.3, czapkaKol: '#17161c', buty: 'polbuty', wzrost: 1.04 }),
  ochroniarz: R('kanciasty', 'g', 'kurtka', 'daszek', 0.3, CZARNE, ['zalozone', 'rzecz', 'biodra'], { rzecz: 'latarka', koszula: '#7f8791', kol2: '#b9b28f', nw: 1.25, no: 0.85, zu: 1.02, tw: 1.06, buty: 'robocze', wzrost: 1.05, czapkaKol: '#1c2333' }),
  handlowiec: R('zwykly', 'm', 'garnitur', 'przedzialek', 0.1, NIEBIESKIE, ['krawat', 'telefon', 'zegarek'], { rzecz: 'telefon', koszula: '#ddd6cb', zu: 1.1, br: 1.15, no: 0.9 }),
  klientka: R('panna', 'k', 'sukienka', 'dlugie', 0.15, ORZECH, ['rzecz', 'zalozone', 'wlosy'], { rzecz: 'notes', wzor: 'groszki', wzorKol: '#f0ddc8', usta: '#a2424a', rzesy: 1, buty: 'czolenka', zu: 1.06, no: 1.2 }),
  it: R('kanciasty', 'm', 'bluza', 'kitka', 0.25, SZARE, ['kieszenie', 'broda', 'drapie'], { kol2: '#1e2a22', buty: 'trampki', no: 0.95, tw: 0.98, brwi: 1.15 }),
  hr: R('dama', 'k', 'sukienka', 'bob', 0.25, CZARNE, ['rzecz', 'modlitwa', 'zegarek'], { rzecz: 'notes', nw: 1.12, no: 0.95, usta: '#8c3530', rzesy: 1, buty: 'czolenka', kol2: '#2c1420', tw: 1.02 }),
  asystent: R('patyk', 'c', 'kamizelka', 'przedzialek', 0, ZIELONE, ['okulary', 'rzecz', 'krawat'], { rzecz: 'kubek', koszula: '#ddd8cc', no: 1.15, br: 0.9, oc: 1.1 }),
  grafik: R('panna', 'k', 'sweter', 'bobik', 0, ORZECH, ['sluchawki', 'telefon', 'kieszenie'], { rzecz: 'telefon', wzor: 'pasy', wzorKol: '#1b1a20', usta: '#7f3b46', rzesy: 0.9, buty: 'trampki', no: 0.9, tw: 1.03 }),
};

/** Rola dla kogoś spoza listy: dobrana z wyglądu i ziarna, zawsze ta sama. */
export function rola(d: PersonDef): Rola {
  const r = OBSADA[d.id]; if (r) return r; const L: Look = d.look, h = hashStr(d.id), kob = !!L.dress || ['bob', 'kok', 'dlugie', 'kucyk', 'welon', 'chustka'].includes(L.hairStyle), gr = L.build === 'gruby', ch = L.build === 'chudy' || L.build === 'maly';
  const fryz: Record<Look['hairStyle'], Fryz> = { krotkie: h % 2 ? 'krotkie' : 'rozczochrane', bob: 'bob', kok: 'kok', lysy: 'wianek', dlugie: 'dlugie', afro: 'afro', kucyk: 'kucyk', czapka: 'daszek', chustka: 'chusta', kapelusz: 'kapelusz', welon: 'welon', irokez: 'irokez' };
  const c: Sylwetka = kob ? (gr ? 'gk' : 'k') : gr ? 'g' : ch ? 'c' : 'm', stroj: Stroj = L.dress ? (kob ? 'sukienka' : 'sutanna') : L.extra === 'kitel' && c === 'm' ? 'kitel' : L.extra === 'krawat' && c !== 'c' && !kob ? 'garnitur' : kob ? 'bluzka' : c === 'c' ? 'sweter' : 'koszula';
  return R(kob ? (gr ? 'matrona' : h % 3 ? 'panna' : 'dama') : gr ? 'kluska' : ch ? 'patyk' : h % 3 ? 'zwykly' : 'kanciasty', c, stroj, fryz[L.hairStyle], 0.3, [PIWNE, ORZECH, ZIELONE, SZARE, NIEBIESKIE][h % 5], ['zegarek', 'drapie', 'zalozone'], { rzesy: kob ? 0.8 : 0, wzrost: L.build === 'maly' ? 0.86 : 1 });
}
