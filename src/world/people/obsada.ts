import type { Look, PersonDef } from '../../data/types.ts';
import { hashStr } from '../units.ts';

export type GlowaId = 'zwykly' | 'kanciasty' | 'kluska' | 'dziad' | 'patyk' | 'panna' | 'dama' | 'matrona' | 'babcia';
/** Szkielety: m mężczyzna, k kobieta, g gruby, gk gruba, c chudy. */
export type Sylwetka = 'm' | 'k' | 'g' | 'gk' | 'c';
/**
 * Stroje i sylwetki, na które są uszyte (brakujące `budowa.ts` zamienia na najbliższy):
 * koszula m g c, bluza m g, garnitur m g, kitel m k, kurtka m k g, fartuch g (kucharz) k gk (podomka), kamizelka c m (krawat) g (kieszenie), sweter k c, sutanna c g, sukienka k gk, bluzka/dluga/slubna/habit k,
 * mundur m g c, kontusz m g, dres m, odblask m g c, plazowy m g c, szlafrok g, szata k, zbroja m, skora m g.
 */
export type Stroj = 'koszula' | 'bluza' | 'garnitur' | 'kitel' | 'kurtka' | 'fartuch' | 'kamizelka' | 'sweter' | 'bluzka' | 'sukienka' | 'dluga' | 'slubna' | 'habit' | 'sutanna'
  | 'mundur' | 'kontusz' | 'dres' | 'odblask' | 'plazowy' | 'szlafrok' | 'szata' | 'zbroja' | 'skora';
/** Fryzury wypalone w `lud-wlosy`. */
export type Fryz = 'krotkie' | 'przedzialek' | 'rozczochrane' | 'jez' | 'bob' | 'bobik' | 'kok' | 'wianek' | 'dlugie' | 'afro' | 'szopa' | 'kucyk' | 'kitka' | 'kaszkiet' | 'daszek' | 'kucharska' | 'chusta' | 'welonik' | 'kapelusz' | 'rondo' | 'welon' | 'irokez'
  | 'helmosp' | 'helmgorn' | 'kask' | 'czako' | 'beret' | 'kolejowa' | 'turban' | 'przylbica' | 'walki' | 'welniana' | 'podgolona' | 'dredy';
export type Wzor = 'gladki' | 'pasy' | 'krata' | 'kwiaty' | 'prazki' | 'dzianina' | 'groszki' | 'jodelka';
export type Rzecz = 'telefon' | 'miernik' | 'notes' | 'kubek' | 'latarka' | 'klucze' | 'chochla' | 'kieliszek' | 'tasma' | 'chusteczka' | 'kadzielnica'
  | 'siatka' | 'teczka' | 'szabla' | 'megafon' | 'gwizdek' | 'trabka' | 'lizak' | 'wiertarka' | 'sloik' | 'mikrofon' | 'kij'
  | 'tablet' | 'walizka' | 'mop' | 'francuz' | 'kromka' | 'karbidka' | 'parawan' | 'pedzel' | 'kamera' | 'kolba';
/** Co robi, gdy nic się nie dzieje. */
export type Nawyk = 'okulary' | 'telefon' | 'foto' | 'wlosy' | 'wasy' | 'broda' | 'krawat' | 'biodra' | 'zalozone' | 'plecy' | 'zegarek' | 'drapie' | 'taniec' | 'rzecz' | 'kieszenie' | 'modlitwa' | 'brzuch' | 'sluchawki'
  | 'liczy' | 'ziewa' | 'salut' | 'selfie' | 'nasluch' | 'palec' | 'uklon' | 'napina' | 'spiew' | 'gra' | 'czary' | 'pokazuje';
/** Jak się nosi, gdy jest spokojny. */
export type Postawa = 'garb' | 'dumna' | 'luz' | 'skulona' | 'zmeczona' | 'sztywna' | 'zalotna';
/** Drobiazgi na ubraniu i głowie (`ozdoby.ts`): to po nich poznaje się kogoś z daleka. */
export type Ozdoba = 'okulary' | 'okularyglowa' | 'nauszniki' | 'kolczyki' | 'dlugopis' | 'pedzle' | 'metka' | 'koloratka' | 'zloto' | 'korale' | 'lancuch' | 'lancuchzelazny' | 'identyfikator' | 'szarfa' | 'waz' | 'torba' | 'torebka' | 'plecak' | 'stelaz' | 'kostka' | 'tobol' | 'peleryna' | 'recznik' | 'szalik' | 'scierka' | 'chustka' | 'chustanaramiona' | 'golab' | 'skrzynka';

export interface Rola {
  glowa: GlowaId; sylw: Sylwetka; stroj: Stroj; fryz: Fryz;
  /** Wiek 0..1: garbienie, tempo, siwe brwi. */ wiek: number;
  wzor?: Wzor; wzorKol?: string; dol?: 'gladki' | 'prazki' | 'krata'; oczy: string; usta?: string; brwi?: number; powieki?: string; rzesy?: number;
  /** Drugi kolor stroju (kołnierz, podszewka, kamizelka) i koszula pod spodem. */ kol2?: string; koszula?: string; buty?: 'polbuty' | 'trampki' | 'czolenka' | 'robocze'; butyKol?: string;
  rzecz?: Rzecz; nawyki: Nawyk[];
  /** Odchyłki twarzy: szerokość, żuchwa, broda, nos (długość, szerokość), wielkość oczu. */ tw?: number; zu?: number; br?: number; no?: number; nw?: number; oc?: number;
  wzrost?: number; czapkaKol?: string; /** Kolor włosów pod nakryciem (inaczej z wyglądu). */ wlosyKol?: string; /** Kolor krawata, wstążki i pasków. */ dodatek?: string; /** Ile razy za duże jest nakrycie głowy. */ duze?: number;
  /** Zarost inny niż w wyglądzie. */ zarost?: 'broda' | 'brodka' | 'wasy' | 'wasik' | 'sumiaste'; postawa?: Postawa; ozdoby?: Ozdoba[];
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

  // ---- remiza
  naczelnik: R('kluska', 'g', 'mundur', 'krotkie', 0.5, PIWNE, ['wasy', 'salut', 'brzuch', 'biodra'], { zarost: 'sumiaste', kol2: '#8f7a3e', koszula: '#b9b397', brwi: 1.35, no: 1.05, buty: 'robocze', butyKol: '#1d1a1a', postawa: 'dumna', wzrost: 1.03 }),
  kgw: R('matrona', 'gk', 'fartuch', 'chusta', 0.45, ORZECH, ['rzecz', 'biodra', 'brzuch'], { rzecz: 'chochla', wzor: 'kwiaty', wzorKol: '#c9a66a', czapkaKol: '#7c2f2c', wlosyKol: '#5a3a26', usta: '#9c3a3a', rzesy: 0.7, buty: 'polbuty', ozdoby: ['korale'], no: 0.95 }),
  kierowcaosp: R('kanciasty', 'm', 'koszula', 'rozczochrane', 0.35, ZIELONE, ['rzecz', 'drapie', 'taniec'], { rzecz: 'kieliszek', wzor: 'krata', wzorKol: '#1f2618', buty: 'robocze', nw: 1.25, no: 1.05, brwi: 1.3, powieki: '#c08a78', postawa: 'zmeczona', ozdoby: ['waz'] }),
  denis: R('patyk', 'm', 'garnitur', 'przedzialek', 0.1, CZARNE, ['spiew', 'wlosy', 'spiew', 'taniec'], { rzecz: 'mikrofon', wzor: 'groszki', wzorKol: '#d6d8e2', koszula: '#2a2430', dodatek: '#17141c', no: 0.95, br: 1.15, oc: 1.06, rzesy: 0.4, brwi: 1.1, postawa: 'luz', ozdoby: ['zloto'] }),
  andzelika: R('panna', 'k', 'sukienka', 'dlugie', 0, NIEBIESKIE, ['selfie', 'wlosy', 'taniec'], { rzecz: 'telefon', usta: '#a83a4c', powieki: '#7a8fae', rzesy: 1.3, oc: 1.1, buty: 'czolenka', postawa: 'zalotna', ozdoby: ['szarfa'], no: 0.9 }),
  soltys: R('dziad', 'c', 'kamizelka', 'kapelusz', 0.95, SZARE, ['rzecz', 'plecy', 'wasy'], { rzecz: 'kij', wzor: 'krata', wzorKol: '#2f281f', koszula: '#a9a084', kol2: '#5a4c36', brwi: 1.6, no: 1.1, zu: 1.05, buty: 'robocze', czapkaKol: '#54452f', postawa: 'garb' }),
  kacper: R('patyk', 'c', 'mundur', 'helmosp', 0, ZIELONE, ['salut', 'rzecz', 'drapie'], { rzecz: 'latarka', czapkaKol: '#a3382c', duze: 1.17, kol2: '#b9b18f', no: 0.85, oc: 1.12, br: 0.9, buty: 'robocze', postawa: 'sztywna' }),
  // ---- plebania
  proboszcz: R('kluska', 'g', 'sutanna', 'wianek', 0.6, SZARE, ['brzuch', 'rzecz', 'zalozone'], { rzecz: 'klucze', kol2: '#6d2a4a', no: 1.15, nw: 1.1, zu: 1.12, brwi: 1.35, buty: 'polbuty', postawa: 'dumna', wzrost: 1.02 }),
  wikary: R('patyk', 'c', 'sutanna', 'krotkie', 0.05, ORZECH, ['okulary', 'modlitwa', 'drapie'], { rzecz: 'kadzielnica', no: 1.1, br: 1.05, oc: 1.1, buty: 'trampki', postawa: 'skulona', wzrost: 1.05 }),
  gosposia: R('matrona', 'gk', 'fartuch', 'kok', 0.65, SZARE, ['biodra', 'palec', 'zalozone'], { wzor: 'groszki', wzorKol: '#c6c2b0', usta: '#8d4a44', rzesy: 0.3, brwi: 0.9, no: 1.15, zu: 1.1, tw: 1.03, buty: 'polbuty', postawa: 'dumna', ozdoby: ['scierka'] }),
  organista: R('zwykly', 'c', 'sweter', 'szopa', 0.3, PIWNE, ['gra', 'wasy', 'gra'], { wzor: 'jodelka', wzorKol: '#c2a070', zarost: 'wasik', no: 1.3, zu: 0.92, brwi: 1.2, koszula: '#c6c0ae', dol: 'gladki', buty: 'polbuty', postawa: 'luz' }),
  koscielny: R('dziad', 'm', 'kurtka', 'wianek', 0.95, SZARE, ['ziewa', 'plecy', 'rzecz'], { rzecz: 'klucze', koszula: '#8b8468', no: 0.95, zu: 1.1, brwi: 1.7, buty: 'robocze', postawa: 'zmeczona' }),
  halina: R('babcia', 'k', 'sukienka', 'beret', 0.75, ZIELONE, ['nasluch', 'modlitwa', 'zalozone'], { wzor: 'kwiaty', wzorKol: '#b58a96', czapkaKol: '#8a4f66', usta: '#93404c', no: 1.1, oc: 1.08, buty: 'polbuty', postawa: 'garb', ozdoby: ['korale', 'torebka'] }),
  ekonom: R('kanciasty', 'm', 'garnitur', 'przedzialek', 0.3, SZARE, ['rzecz', 'liczy', 'zegarek'], { rzecz: 'tablet', koszula: '#1b1b20', dodatek: '#1b1b20', wzor: 'gladki', no: 1.05, zu: 0.9, tw: 0.96, brwi: 0.96, buty: 'polbuty', postawa: 'sztywna', ozdoby: ['koloratka'] }),
  // ---- dwór
  jasniepan: R('kluska', 'g', 'kontusz', 'przedzialek', 0.45, PIWNE, ['wasy', 'biodra', 'brzuch', 'palec'], { zarost: 'wasik', kol2: '#a08648', koszula: '#6b7f8c', brwi: 1.3, no: 0.95, nw: 1.05, tw: 1.03, buty: 'polbuty', postawa: 'dumna', wzor: 'kwiaty', wzorKol: '#a3854a' }),
  jasniepani: R('dama', 'k', 'dluga', 'bob', 0.35, NIEBIESKIE, ['rzecz', 'wlosy', 'zalozone'], { rzecz: 'kieliszek', wzor: 'kwiaty', wzorKol: '#a79a6c', kol2: '#b8ab88', usta: '#97283a', powieki: '#6d7f92', rzesy: 1.2, buty: 'czolenka', no: 0.9, postawa: 'zalotna', ozdoby: ['zloto', 'kolczyki'] }),
  genealog: R('dziad', 'm', 'garnitur', 'szopa', 0.6, ORZECH, ['okulary', 'rzecz', 'palec'], { rzecz: 'teczka', wzor: 'jodelka', wzorKol: '#8a7a58', koszula: '#c4bca2', dodatek: '#5a2a30', no: 1.15, zu: 0.88, tw: 0.95, brwi: 1.3, postawa: 'garb', wzrost: 1.04 }),
  szabla: R('kanciasty', 'm', 'kontusz', 'podgolona', 0.25, ZIELONE, ['rzecz', 'wasy', 'rzecz', 'zalozone'], { rzecz: 'szabla', zarost: 'sumiaste', kol2: '#8f2f2c', no: 1.1, nw: 1.05, brwi: 1.5, zu: 1.05, buty: 'robocze', butyKol: '#5a2a1e', postawa: 'dumna', wzrost: 1.05 }),
  portrecistka: R('panna', 'k', 'fartuch', 'kok', 0.15, PIWNE, ['rzecz', 'broda', 'rzecz'], { rzecz: 'pedzel', wzor: 'kwiaty', wzorKol: '#7d5a34', usta: '#7a3a34', rzesy: 0.8, nw: 1.1, no: 1.1, buty: 'trampki', postawa: 'luz', ozdoby: ['pedzle'] }),
  kamerdyner: R('patyk', 'm', 'kamizelka', 'przedzialek', 0.4, SZARE, ['uklon', 'plecy', 'zegarek'], { koszula: '#d2ccbc', no: 1.35, br: 1.2, zu: 0.95, brwi: 1.0, buty: 'polbuty', postawa: 'sztywna', wzrost: 1.06, ozdoby: ['recznik'] }),
  sasiad: R('kluska', 'g', 'kamizelka', 'kapelusz', 0.7, NIEBIESKIE, ['rzecz', 'brzuch', 'taniec'], { rzecz: 'kieliszek', wzor: 'krata', wzorKol: '#8a7a42', koszula: '#b5a988', nw: 1.3, no: 1.2, zu: 0.96, brwi: 1.45, buty: 'robocze', czapkaKol: '#4a5236', postawa: 'zmeczona' }),
  dziedzic: R('patyk', 'm', 'bluza', 'rozczochrane', 0, ZIELONE, ['telefon', 'kieszenie', 'sluchawki'], { rzecz: 'telefon', kol2: '#8d8674', no: 0.8, zu: 0.95, oc: 1.05, buty: 'trampki', postawa: 'luz' }),
  // ---- blok
  krysia: R('matrona', 'gk', 'fartuch', 'walki', 0.6, ZIELONE, ['rzecz', 'biodra', 'palec'], { rzecz: 'mop', wzor: 'kwiaty', wzorKol: '#c0a39a', wlosyKol: '#7a4a3a', usta: '#9a3338', powieki: '#6d8a92', rzesy: 0.6, no: 1.2, zu: 1.12, buty: 'trampki', postawa: 'dumna' }),
  czeslaw: R('dziad', 'g', 'garnitur', 'przedzialek', 0.75, SZARE, ['rzecz', 'krawat', 'zegarek'], { rzecz: 'teczka', wzor: 'krata', wzorKol: '#3a2e24', koszula: '#b9ae90', dodatek: '#5c3a22', brwi: 1.6, no: 1.05, zu: 1.18, tw: 1.06, buty: 'polbuty', postawa: 'sztywna' }),
  damian: R('kanciasty', 'm', 'dres', 'jez', 0.1, PIWNE, ['kieszenie', 'napina', 'telefon'], { rzecz: 'telefon', kol2: '#b9b6a8', no: 0.95, nw: 1.2, zu: 1.05, tw: 1.03, brwi: 1.2, buty: 'trampki', butyKol: '#b9b6a8', postawa: 'luz', ozdoby: ['zloto'] }),
  jadwiga: R('babcia', 'k', 'sweter', 'kok', 0.95, NIEBIESKIE, ['nasluch', 'okulary', 'zalozone'], { wzor: 'jodelka', wzorKol: '#c2a5a8', usta: '#8a4a4c', no: 1.05, oc: 1.12, buty: 'polbuty', postawa: 'garb', wzrost: 0.94, ozdoby: ['chustanaramiona'] }),
  edek: R('dziad', 'c', 'sweter', 'kaszkiet', 0.85, NIEBIESKIE, ['rzecz', 'plecy', 'wasy'], { rzecz: 'kij', wzor: 'dzianina', koszula: '#9d957a', zarost: 'wasy', no: 1.15, br: 1.1, brwi: 1.4, buty: 'robocze', czapkaKol: '#4a4436', ozdoby: ['golab'] }),
  sloik: R('panna', 'k', 'kurtka', 'dlugie', 0, ORZECH, ['rzecz', 'zegarek', 'wlosy'], { rzecz: 'sloik', kol2: '#3f3828', koszula: '#a89a80', usta: '#9a5048', rzesy: 0.7, oc: 1.08, no: 1.05, tw: 1.03, buty: 'trampki', postawa: 'skulona', ozdoby: ['plecak'] }),
  kurier: R('zwykly', 'c', 'odblask', 'daszek', 0.1, CZARNE, ['telefon', 'zegarek', 'drapie'], { rzecz: 'telefon', kol2: '#2c2f38', koszula: '#2c2f38', czapkaKol: '#2b2d35', no: 1.15, zu: 0.94, brwi: 1.2, buty: 'trampki', postawa: 'zmeczona', ozdoby: ['kostka'] }),
  hydraulik: R('kluska', 'g', 'koszula', 'krotkie', 0.45, PIWNE, ['rzecz', 'drapie', 'biodra'], { rzecz: 'francuz', wzor: 'gladki', brwi: 1.2, no: 1.0, nw: 0.95, tw: 0.98, buty: 'robocze' }),
  // ---- urząd
  bozenka: R('matrona', 'gk', 'sukienka', 'kok', 0.5, SZARE, ['rzecz', 'okulary', 'zalozone'], { rzecz: 'kubek', wzor: 'prazki', wzorKol: '#c2bd9a', kol2: '#c4bb9c', usta: '#9c3040', powieki: '#7a93a0', rzesy: 0.8, no: 0.95, zu: 1.06, buty: 'czolenka', postawa: 'sztywna', ozdoby: ['korale'] }),
  cezary: R('kluska', 'g', 'garnitur', 'wianek', 0.6, ORZECH, ['ziewa', 'brzuch', 'zegarek'], { wzor: 'jodelka', wzorKol: '#8d8468', koszula: '#c2ba9e', dodatek: '#5c5a2a', no: 0.85, nw: 1.05, tw: 1.05, zu: 1.1, brwi: 1.1, powieki: '#b58a7c', postawa: 'zmeczona', wzrost: 0.96 }),
  burmistrz: R('kanciasty', 'm', 'garnitur', 'przedzialek', 0.4, NIEBIESKIE, ['krawat', 'telefon', 'zegarek'], { rzecz: 'telefon', wzor: 'prazki', wzorKol: '#6f7899', koszula: '#d6d0c2', dodatek: '#6d2630', zu: 1.08, no: 0.95, brwi: 1.15, postawa: 'dumna', wzrost: 1.03, ozdoby: ['lancuch'] }),
  petent: R('zwykly', 'm', 'kurtka', 'rozczochrane', 0.3, PIWNE, ['ziewa', 'rzecz', 'drapie'], { rzecz: 'notes', koszula: '#8f8872', kol2: '#3b3e32', no: 1.2, zu: 0.95, br: 1.05, brwi: 1.2, powieki: '#a8806f', buty: 'robocze', postawa: 'zmeczona' }),
  wiesia: R('babcia', 'k', 'kurtka', 'beret', 0.7, NIEBIESKIE, ['rzecz', 'nasluch', 'palec'], { rzecz: 'siatka', koszula: '#a89a86', kol2: '#4a3038', wlosyKol: '#b3a294', czapkaKol: '#6f7f6a', usta: '#97404a', rzesy: 0.4, no: 0.85, tw: 1.05, zu: 1.08, buty: 'polbuty', wzrost: 0.96 }),
  mariola: R('dama', 'k', 'sukienka', 'dlugie', 0.2, ZIELONE, ['rzecz', 'wlosy', 'nasluch'], { rzecz: 'notes', wzor: 'gladki', kol2: '#d2c4a8', usta: '#a32b38', powieki: '#5f7a72', rzesy: 1.3, no: 0.95, buty: 'czolenka', postawa: 'zalotna', ozdoby: ['kolczyki'] }),
  informatyk: R('patyk', 'm', 'bluza', 'kitka', 0.05, SZARE, ['rzecz', 'drapie', 'kieszenie'], { rzecz: 'miernik', kol2: '#22302f', no: 1.15, br: 1.1, zarost: 'brodka', buty: 'trampki', postawa: 'luz', ozdoby: ['identyfikator'] }),
  heniek: R('dziad', 'c', 'sweter', 'krotkie', 0.85, PIWNE, ['ziewa', 'rzecz', 'plecy'], { rzecz: 'klucze', wzor: 'dzianina', koszula: '#a9a288', no: 0.9, zu: 1.1, brwi: 1.5, powieki: '#b58f80', buty: 'polbuty', postawa: 'zmeczona', wzrost: 0.97 }),
  kontroler: R('patyk', 'm', 'garnitur', 'jez', 0.35, SZARE, ['rzecz', 'okulary', 'liczy'], { rzecz: 'teczka', wzor: 'gladki', koszula: '#c9c9c2', dodatek: '#26282e', no: 1.35, nw: 0.9, br: 1.25, brwi: 0.96, buty: 'polbuty', postawa: 'sztywna', wzrost: 1.08 }),
  // ---- dworzec
  kasjerka: R('dama', 'k', 'bluzka', 'bob', 0.5, SZARE, ['zalozone', 'okulary', 'palec'], { wzor: 'prazki', wzorKol: '#a9b4b8', kol2: '#7a2f34', usta: '#97303a', powieki: '#6b7f92', rzesy: 0.7, no: 1.1, buty: 'polbuty', postawa: 'sztywna', ozdoby: ['chustka'] }),
  konduktor: R('zwykly', 'c', 'mundur', 'kolejowa', 0.5, NIEBIESKIE, ['zegarek', 'rzecz', 'salut'], { rzecz: 'gwizdek', kol2: '#8f7a3e', koszula: '#b9b7a8', czapkaKol: '#2b3650', no: 1.2, zu: 1.02, brwi: 1.2, buty: 'polbuty', postawa: 'sztywna', ozdoby: ['torba'] }),
  filip: R('patyk', 'm', 'garnitur', 'rozczochrane', 0.1, ORZECH, ['zegarek', 'rzecz', 'zegarek'], { rzecz: 'walizka', koszula: '#cfc9bb', dodatek: '#7a5a22', wzor: 'gladki', no: 1.0, oc: 1.1, br: 0.95, postawa: 'skulona', wzrost: 1.02 }),
  stefania: R('babcia', 'gk', 'sukienka', 'chusta', 0.9, PIWNE, ['rzecz', 'modlitwa', 'brzuch'], { rzecz: 'siatka', wzor: 'kwiaty', wzorKol: '#a3835a', czapkaKol: '#5d3a34', wlosyKol: '#b9b9bd', no: 1.15, zu: 1.05, buty: 'robocze', postawa: 'garb', wzrost: 0.93, ozdoby: ['tobol'] }),
  dyzurny: R('kluska', 'g', 'mundur', 'kolejowa', 0.55, SZARE, ['ziewa', 'rzecz', 'brzuch'], { rzecz: 'lizak', kol2: '#8f7a3e', koszula: '#b9b7a8', czapkaKol: '#8d2a26', no: 0.9, tw: 1.03, brwi: 1.1, powieki: '#b58a7c', buty: 'polbuty', postawa: 'zmeczona' }),
  soki: R('kanciasty', 'm', 'mundur', 'jez', 0.25, CZARNE, ['rzecz', 'zalozone', 'salut'], { rzecz: 'latarka', kol2: '#1f2420', koszula: '#6f7a68', no: 0.95, nw: 1.15, zu: 1.08, brwi: 1.3, buty: 'robocze', postawa: 'dumna', wzrost: 1.06, ozdoby: ['identyfikator'] }),
  zdzisia: R('matrona', 'k', 'fartuch', 'kok', 0.4, NIEBIESKIE, ['rzecz', 'taniec', 'biodra'], { rzecz: 'kieliszek', wzor: 'groszki', wzorKol: '#d0b8a0', usta: '#a83040', powieki: '#7a93b0', rzesy: 1.1, nw: 1.15, no: 0.9, buty: 'czolenka', postawa: 'zalotna', ozdoby: ['kolczyki', 'scierka'] }),
  emma: R('panna', 'k', 'kurtka', 'kucyk', 0, ZIELONE, ['rzecz', 'liczy', 'wlosy'], { rzecz: 'tablet', koszula: '#b9ab88', kol2: '#2f3f34', no: 0.8, oc: 1.12, usta: '#a85a50', rzesy: 0.7, buty: 'robocze', postawa: 'dumna', wzrost: 1.03, ozdoby: ['stelaz'] }),
  czesio: R('dziad', 'm', 'kitel', 'welniana', 0.8, NIEBIESKIE, ['rzecz', 'broda', 'plecy'], { rzecz: 'kij', koszula: '#6d5f4a', kol2: '#3a342a', czapkaKol: '#5a3f34', no: 1.05, brwi: 1.7, buty: 'robocze', postawa: 'garb', ozdoby: ['szalik'] }),
  // ---- kopalnia
  sztygar: R('kanciasty', 'm', 'kurtka', 'helmgorn', 0.55, SZARE, ['zegarek', 'rzecz', 'wasy'], { rzecz: 'notes', koszula: '#8d8a78', kol2: '#33342c', czapkaKol: '#c9c4b4', brwi: 1.4, no: 1.1, buty: 'robocze', postawa: 'dumna' }),
  gerard: R('kluska', 'g', 'koszula', 'helmgorn', 0.45, PIWNE, ['rzecz', 'brzuch', 'biodra'], { rzecz: 'kromka', wzor: 'krata', wzorKol: '#23252a', czapkaKol: '#3a3632', no: 1.05, nw: 1.1, tw: 1.04, brwi: 1.5, buty: 'robocze', zu: 1.08 }),
  rafi: R('patyk', 'c', 'koszula', 'helmgorn', 0, ZIELONE, ['drapie', 'rzecz', 'zegarek'], { rzecz: 'latarka', wzor: 'gladki', czapkaKol: '#a87a2c', duze: 1.17, no: 0.8, oc: 1.14, br: 0.92, buty: 'robocze', postawa: 'skulona' }),
  truda: R('matrona', 'gk', 'fartuch', 'chusta', 0.6, NIEBIESKIE, ['rzecz', 'zalozone', 'brzuch'], { rzecz: 'karbidka', wzor: 'krata', wzorKol: '#a7aa94', czapkaKol: '#6d5f45', wlosyKol: '#8f8375', usta: '#8f4a44', rzesy: 0.4, no: 1.1, buty: 'robocze' }),
  dyrektorkop: R('kluska', 'g', 'garnitur', 'kask', 0.5, ORZECH, ['rzecz', 'krawat', 'telefon'], { rzecz: 'teczka', wzor: 'prazki', wzorKol: '#8a8090', koszula: '#d6d0c4', dodatek: '#7a5a22', czapkaKol: '#d2cec2', no: 0.85, nw: 0.95, zu: 1.14, brwi: 1.0, postawa: 'sztywna', wzrost: 0.98, ozdoby: ['metka'] }),
  zyga: R('kanciasty', 'm', 'odblask', 'krotkie', 0.4, PIWNE, ['rzecz', 'palec', 'zalozone'], { rzecz: 'megafon', kol2: '#33405e', koszula: '#33405e', no: 0.95, nw: 1.15, zu: 0.98, brwi: 1.4, buty: 'robocze', postawa: 'dumna', wzrost: 1.03 }),
  ewald: R('dziad', 'c', 'mundur', 'czako', 0.8, NIEBIESKIE, ['rzecz', 'wasy', 'rzecz', 'salut'], { rzecz: 'trabka', kol2: '#7d2b28', koszula: '#b9b4a4', czapkaKol: '#1f2026', no: 1.0, brwi: 1.4, buty: 'polbuty', postawa: 'sztywna' }),
  marlena: R('dama', 'k', 'kurtka', 'kucyk', 0.15, ZIELONE, ['rzecz', 'liczy', 'pokazuje'], { rzecz: 'notes', koszula: '#c2b9a0', kol2: '#2c4044', usta: '#8f3a34', rzesy: 0.8, no: 0.85, buty: 'trampki', ozdoby: ['identyfikator'] }),
  // ---- smażalnia
  danuta: R('matrona', 'k', 'bluzka', 'bob', 0.5, ZIELONE, ['biodra', 'liczy', 'palec'], { wzor: 'kwiaty', wzorKol: '#b58a4a', kol2: '#c2a45a', usta: '#a82a38', powieki: '#5f8a8a', rzesy: 1.2, no: 1.05, zu: 1.05, buty: 'czolenka', postawa: 'dumna', ozdoby: ['zloto', 'kolczyki'] }),
  krystian: R('patyk', 'm', 'kitel', 'kucharska', 0.25, PIWNE, ['rzecz', 'drapie', 'zegarek'], { rzecz: 'chochla', koszula: '#a89f8a', kol2: '#46506a', czapkaKol: '#d4cfc0', wlosyKol: '#4a3626', no: 1.2, br: 1.1, brwi: 1.2, zarost: 'brodka', buty: 'robocze', postawa: 'zmeczona' }),
  andrzej: R('kluska', 'g', 'plazowy', 'daszek', 0.4, NIEBIESKIE, ['rzecz', 'brzuch', 'biodra'], { rzecz: 'parawan', wzor: 'pasy', wzorKol: '#6d4a34', czapkaKol: '#7a2f2a', no: 0.95, tw: 1.02, brwi: 1.1, buty: 'trampki', butyKol: '#8a7a5c' }),
  beata: R('dama', 'k', 'sukienka', 'rondo', 0.35, ORZECH, ['wlosy', 'rzecz', 'pokazuje'], { rzecz: 'kieliszek', wzor: 'kwiaty', wzorKol: '#e0c79a', czapkaKol: '#b89a62', usta: '#a5383c', powieki: '#8a6a4c', rzesy: 1.1, no: 1.0, buty: 'czolenka', postawa: 'zalotna', ozdoby: ['korale'] }),
  ratownik: R('kanciasty', 'm', 'plazowy', 'rozczochrane', 0.05, NIEBIESKIE, ['napina', 'rzecz', 'biodra'], { rzecz: 'gwizdek', no: 0.85, zu: 1.05, brwi: 1.15, buty: 'trampki', postawa: 'dumna', wzrost: 1.06, ozdoby: ['okularyglowa', 'recznik'] }),
  wychowawczyni: R('panna', 'k', 'kurtka', 'kucyk', 0.2, PIWNE, ['liczy', 'rzecz', 'liczy'], { rzecz: 'gwizdek', koszula: '#b8a24a', kol2: '#1f3a34', usta: '#94504a', rzesy: 0.6, no: 1.2, tw: 1.02, oc: 1.05, buty: 'trampki', postawa: 'sztywna', ozdoby: ['identyfikator'] }),
  mors: R('kluska', 'g', 'szlafrok', 'welniana', 0.6, NIEBIESKIE, ['napina', 'broda', 'zalozone'], { kol2: '#b9ae98', czapkaKol: '#7a2f34', no: 1.1, nw: 1.05, tw: 1.02, zu: 1.05, brwi: 1.5, buty: 'trampki', butyKol: '#3f5560', postawa: 'dumna', wzrost: 1.04, ozdoby: ['recznik'] }),
  kukurydza: R('dziad', 'c', 'plazowy', 'kapelusz', 0.55, CZARNE, ['rzecz', 'ziewa', 'plecy'], { rzecz: 'kolba', wzor: 'kwiaty', wzorKol: '#6d4a24', czapkaKol: '#b59a5a', zarost: 'wasy', no: 0.95, brwi: 1.4, buty: 'trampki', butyKol: '#6b4a2e', postawa: 'zmeczona', ozdoby: ['skrzynka'] }),
  // ---- osiedle
  stasiu: R('kluska', 'g', 'mundur', 'daszek', 0.65, SZARE, ['ziewa', 'rzecz', 'brzuch'], { rzecz: 'latarka', kol2: '#97906f', koszula: '#8d97a0', czapkaKol: '#232c40', no: 1.1, brwi: 1.4, powieki: '#b88f80', buty: 'robocze', postawa: 'zmeczona', ozdoby: ['identyfikator'] }),
  ilona: R('dama', 'k', 'bluzka', 'bob', 0.4, CZARNE, ['palec', 'rzecz', 'zalozone'], { rzecz: 'notes', kol2: '#c8bda4', usta: '#8f2436', powieki: '#5a4a5c', rzesy: 0.9, no: 1.2, zu: 0.96, buty: 'czolenka', postawa: 'sztywna', ozdoby: ['zloto'] }),
  wiktoria: R('panna', 'k', 'sukienka', 'dlugie', 0, NIEBIESKIE, ['selfie', 'wlosy', 'selfie'], { rzecz: 'telefon', usta: '#b04a5c', powieki: '#a88a94', rzesy: 1.5, oc: 1.12, no: 0.75, nw: 0.9, buty: 'czolenka', postawa: 'zalotna', ozdoby: ['okularyglowa', 'kolczyki'] }),
  flipper: R('zwykly', 'c', 'kamizelka', 'przedzialek', 0.2, NIEBIESKIE, ['rzecz', 'krawat', 'zegarek'], { rzecz: 'klucze', koszula: '#c4c6c4', kol2: '#3f4c66', dodatek: '#3f4c66', no: 1.05, zu: 1.06, brwi: 1.05, buty: 'polbuty', postawa: 'luz', wzrost: 1.03 }),
  grzegorz: R('kanciasty', 'm', 'koszula', 'jez', 0.35, ZIELONE, ['rzecz', 'drapie', 'rzecz'], { rzecz: 'wiertarka', wzor: 'krata', wzorKol: '#23281a', no: 1.05, nw: 1.1, zu: 1.08, brwi: 1.35, buty: 'robocze', wzrost: 1.04, ozdoby: ['nauszniki'] }),
  michal: R('zwykly', 'm', 'bluza', 'krotkie', 0.25, PIWNE, ['nasluch', 'ziewa', 'zalozone'], { kol2: '#2c3240', no: 1.15, brwi: 1.15, powieki: '#b08a7c', tw: 1.03, buty: 'trampki', postawa: 'zmeczona' }),
  julka: R('panna', 'k', 'sweter', 'afro', 0, PIWNE, ['rzecz', 'kieszenie', 'taniec'], { rzecz: 'kubek', wzor: 'pasy', wzorKol: '#4a3020', usta: '#7a3a34', rzesy: 0.8, nw: 1.25, no: 0.95, tw: 1.02, oc: 1.05, buty: 'trampki', wzrost: 0.97 }),
  ryszard: R('dziad', 'c', 'sweter', 'kaszkiet', 0.8, ORZECH, ['rzecz', 'nasluch', 'palec'], { rzecz: 'notes', wzor: 'jodelka', wzorKol: '#3d3424', koszula: '#a8a28c', kol2: '#6b5f48', czapkaKol: '#5a4c36', no: 1.1, br: 1.05, brwi: 1.5, buty: 'polbuty', postawa: 'garb', ozdoby: ['dlugopis'] }),
  sandra: R('dama', 'k', 'kurtka', 'chusta', 0.25, PIWNE, ['rzecz', 'biodra', 'nasluch'], { rzecz: 'gwizdek', koszula: '#a3916a', kol2: '#2f4034', czapkaKol: '#8a5a34', wlosyKol: '#6d3a30', usta: '#8a3a36', rzesy: 0.7, nw: 1.12, no: 0.9, buty: 'robocze', postawa: 'dumna', ozdoby: ['torba', 'kolczyki'] }),
  // ---- januszex
  janusz: R('kluska', 'g', 'skora', 'wianek', 0.5, SZARE, ['brzuch', 'telefon', 'palec'], { rzecz: 'telefon', koszula: '#b5a88c', kol2: '#1f1712', no: 1.1, nw: 1.1, zu: 1.08, brwi: 1.4, buty: 'polbuty', postawa: 'dumna', ozdoby: ['zloto'] }),
  sylwester: R('zwykly', 'm', 'garnitur', 'rozczochrane', 0.4, NIEBIESKIE, ['rzecz', 'krawat', 'taniec'], { rzecz: 'kieliszek', koszula: '#b3ab92', dodatek: '#7a3a2a', wzor: 'krata', wzorKol: '#3c4034', nw: 1.25, no: 1.05, br: 1.1, zu: 0.92, powieki: '#c08a78', postawa: 'zmeczona', wzrost: 0.95 }),
  maja: R('panna', 'k', 'sweter', 'kucyk', 0, ZIELONE, ['rzecz', 'zegarek', 'wlosy'], { rzecz: 'kubek', wzor: 'dzianina', kol2: '#c2b4a4', usta: '#9c5450', rzesy: 0.8, oc: 1.12, no: 0.95, buty: 'trampki', postawa: 'skulona', wzrost: 0.97 }),
  oleh: R('kanciasty', 'm', 'odblask', 'jez', 0.25, SZARE, ['zalozone', 'rzecz', 'biodra'], { rzecz: 'tasma', kol2: '#39424e', koszula: '#39424e', no: 1.05, zu: 1.06, brwi: 1.25, buty: 'robocze', postawa: 'dumna', wzrost: 1.08 }),
  ksiegowa: R('babcia', 'k', 'bluzka', 'kok', 0.6, ORZECH, ['rzecz', 'liczy', 'okulary'], { rzecz: 'notes', wzor: 'groszki', wzorKol: '#d2d0b8', kol2: '#c9bfa0', usta: '#8f404a', powieki: '#8a8f7a', rzesy: 0.4, no: 0.9, buty: 'polbuty', wzrost: 0.96, ozdoby: ['dlugopis', 'korale'] }),
  konrad: R('patyk', 'm', 'kamizelka', 'przedzialek', 0.1, NIEBIESKIE, ['telefon', 'palec', 'krawat'], { rzecz: 'telefon', koszula: '#c6ccd0', kol2: '#3a4c6b', dodatek: '#5a2a3a', no: 0.95, zu: 1.1, br: 1.1, brwi: 1.05, buty: 'polbuty', butyKol: '#6b4a2e', postawa: 'luz', wzrost: 1.03, ozdoby: ['identyfikator'] }),
  inspektorka: R('dama', 'k', 'kitel', 'bob', 0.35, PIWNE, ['rzecz', 'zalozone', 'palec'], { rzecz: 'tablet', koszula: '#c4bfae', kol2: '#262a38', usta: '#7f2f30', rzesy: 0.8, nw: 1.15, no: 1.0, zu: 1.03, buty: 'czolenka', postawa: 'sztywna', wzrost: 1.03 }),
  wieslawk: R('dziad', 'g', 'kurtka', 'daszek', 0.6, SZARE, ['ziewa', 'rzecz', 'drapie'], { rzecz: 'kubek', koszula: '#8a8270', kol2: '#2f3a42', czapkaKol: '#6b4a2e', no: 0.95, zu: 1.12, tw: 1.05, brwi: 1.4, powieki: '#a87f70', buty: 'robocze', postawa: 'zmeczona' }),
  // ---- telewizja
  eteryda: R('dama', 'k', 'szata', 'turban', 0.5, ZIELONE, ['czary', 'zalozone', 'czary', 'wlosy'], { wzor: 'kwiaty', wzorKol: '#a08a4a', kol2: '#8f7a3e', czapkaKol: '#6a3a5c', usta: '#7f2444', powieki: '#4a3f7a', rzesy: 1.5, no: 1.2, oc: 1.08, wlosyKol: '#2b1b2e', buty: 'polbuty', postawa: 'zalotna', ozdoby: ['kolczyki', 'korale'] }),
  blazej: R('zwykly', 'm', 'garnitur', 'przedzialek', 0.15, NIEBIESKIE, ['rzecz', 'krawat', 'rzecz'], { rzecz: 'mikrofon', koszula: '#d2ccc0', dodatek: '#7d2f3a', wzor: 'gladki', no: 0.85, zu: 1.14, br: 1.1, brwi: 1.15, usta: '#a8685c', postawa: 'dumna', wzrost: 1.03 }),
  monika: R('panna', 'k', 'sukienka', 'bob', 0.1, NIEBIESKIE, ['pokazuje', 'wlosy', 'pokazuje'], { wzor: 'gladki', kol2: '#c2b08c', usta: '#a52e44', powieki: '#7a6a8c', rzesy: 1.3, no: 0.95, buty: 'czolenka', postawa: 'zalotna' }),
  realizator: R('kanciasty', 'm', 'bluza', 'szopa', 0.35, SZARE, ['sluchawki', 'rzecz', 'palec'], { rzecz: 'kubek', kol2: '#1e2422', no: 1.0, zu: 0.9, tw: 0.96, brwi: 1.2, powieki: '#a8806f', buty: 'trampki', postawa: 'garb' }),
  iza: R('dama', 'k', 'fartuch', 'kok', 0.2, PIWNE, ['rzecz', 'wlosy', 'taniec'], { rzecz: 'pedzel', wzor: 'gladki', usta: '#8a3040', powieki: '#6a4a72', rzesy: 1.2, nw: 1.3, no: 0.9, tw: 1.02, buty: 'trampki', postawa: 'luz', ozdoby: ['pedzle', 'kolczyki'] }),
  ekspert: R('dziad', 'm', 'garnitur', 'szopa', 0.7, NIEBIESKIE, ['palec', 'broda', 'okulary'], { wzor: 'jodelka', wzorKol: '#8d8468', koszula: '#b9ad92', dodatek: '#4a2c3a', no: 1.1, brwi: 1.7, tw: 1.04, buty: 'polbuty', postawa: 'dumna', ozdoby: ['okulary'] }),
  kamerzysta: R('kluska', 'g', 'kamizelka', 'krotkie', 0.35, ORZECH, ['ziewa', 'rzecz', 'brzuch'], { rzecz: 'kamera', koszula: '#6d6a58', kol2: '#4a4e3c', no: 0.9, nw: 0.95, brwi: 1.15, zarost: 'brodka', powieki: '#b08a7c', buty: 'trampki' }),
  goniec: R('patyk', 'm', 'kurtka', 'daszek', 0, ZIELONE, ['zegarek', 'rzecz', 'drapie'], { rzecz: 'notes', koszula: '#a39a80', kol2: '#3a2a1e', czapkaKol: '#3f5560', no: 0.8, oc: 1.12, br: 0.92, buty: 'trampki', postawa: 'skulona', ozdoby: ['torba'], wzrost: 0.97 }),
  lowcatv: R('kanciasty', 'm', 'skora', 'welniana', 0.2, PIWNE, ['rzecz', 'foto', 'broda'], { rzecz: 'miernik', koszula: '#6d6f74', kol2: '#1a1c22', czapkaKol: '#2f4a40', zarost: 'broda', no: 1.05, brwi: 1.3, buty: 'robocze', postawa: 'dumna' }),
  // ---- zamek
  kasztelan: R('patyk', 'm', 'garnitur', 'przedzialek', 0.2, ORZECH, ['uklon', 'zegarek', 'rzecz'], { rzecz: 'tablet', koszula: '#cfc9bb', dodatek: '#6d2630', kol2: '#6d2630', wzor: 'prazki', wzorKol: '#6b5a78', no: 1.2, br: 1.1, zarost: 'brodka', brwi: 1.05, postawa: 'sztywna', wzrost: 1.03, ozdoby: ['peleryna'] }),
  bialadama: R('dama', 'k', 'slubna', 'welon', 0.35, SZARE, ['ziewa', 'zalozone', 'zegarek'], { usta: '#8f7a80', powieki: '#8c93a0', rzesy: 1.1, no: 1.05, buty: 'trampki', butyKol: '#a9a69c', postawa: 'zmeczona', wzrost: 1.03 }),
  rycerz: R('kanciasty', 'm', 'zbroja', 'przylbica', 0.35, NIEBIESKIE, ['rzecz', 'taniec', 'biodra'], { rzecz: 'kieliszek', kol2: '#7d2b28', dodatek: '#7d2b28', czapkaKol: '#83898c', nw: 1.25, no: 1.05, brwi: 1.35, powieki: '#c08a78', buty: 'robocze', butyKol: '#5a5f64', postawa: 'zmeczona', wzrost: 1.04 }),
  norbert: R('kanciasty', 'g', 'kamizelka', 'jez', 0.35, PIWNE, ['telefon', 'zalozone', 'broda'], { rzecz: 'telefon', koszula: '#a8a596', kol2: '#3f3a2e', no: 1.0, nw: 1.05, zu: 1.02, brwi: 1.35, buty: 'robocze', butyKol: '#6b4a2e', postawa: 'luz', wzrost: 1.03 }),
  nadzor: R('dziad', 'm', 'kurtka', 'kask', 0.65, SZARE, ['rzecz', 'liczy', 'palec'], { rzecz: 'notes', koszula: '#9d9a80', kol2: '#3a3a28', czapkaKol: '#b08a34', zarost: 'wasy', no: 1.1, brwi: 1.5, buty: 'robocze', postawa: 'sztywna', ozdoby: ['dlugopis'] }),
  klaudia: R('panna', 'k', 'sukienka', 'dlugie', 0.05, ZIELONE, ['selfie', 'wlosy', 'pokazuje'], { rzecz: 'telefon', wzor: 'groszki', wzorKol: '#d9b8a8', usta: '#a5384a', powieki: '#8a6a70', rzesy: 1.1, no: 1.1, oc: 1.05, buty: 'czolenka', postawa: 'zalotna' }),
  bartosz: R('zwykly', 'c', 'koszula', 'krotkie', 0.05, NIEBIESKIE, ['modlitwa', 'zegarek', 'drapie'], { wzor: 'prazki', wzorKol: '#b9c4c6', no: 1.1, oc: 1.12, zu: 0.94, brwi: 1.0, buty: 'polbuty', butyKol: '#6b4a2e', postawa: 'skulona' }),
  jagoda: R('panna', 'k', 'kurtka', 'dredy', 0.1, ZIELONE, ['zalozone', 'palec', 'biodra'], { koszula: '#8a7a4c', kol2: '#33402a', wlosyKol: '#6b4c30', usta: '#8f5048', rzesy: 0.4, no: 0.95, nw: 1.1, tw: 1.03, buty: 'robocze', postawa: 'dumna', ozdoby: ['lancuchzelazny'] }),
  masazystka: R('panna', 'k', 'kitel', 'kucyk', 0.2, CZARNE, ['ziewa', 'zalozone', 'wlosy'], { koszula: '#9fb0aa', kol2: '#5f7a72', usta: '#8a4038', rzesy: 0.7, nw: 1.15, no: 1.05, tw: 0.97, powieki: '#9a6f5a', buty: 'trampki', butyKol: '#a9a69c', postawa: 'luz', ozdoby: ['recznik'] }),
};

/** Rola dla kogoś spoza listy: dobrana z wyglądu i ziarna, zawsze ta sama. */
export function rola(d: PersonDef): Rola {
  const r = OBSADA[d.id]; if (r) return r; const L: Look = d.look, h = hashStr(d.id), kob = !!L.dress || ['bob', 'kok', 'dlugie', 'kucyk', 'welon', 'chustka'].includes(L.hairStyle), gr = L.build === 'gruby', ch = L.build === 'chudy' || L.build === 'maly';
  const fryz: Record<Look['hairStyle'], Fryz> = { krotkie: h % 2 ? 'krotkie' : 'rozczochrane', bob: 'bob', kok: 'kok', lysy: 'wianek', dlugie: 'dlugie', afro: 'afro', kucyk: 'kucyk', czapka: 'daszek', chustka: 'chusta', kapelusz: 'kapelusz', welon: 'welon', irokez: 'irokez' };
  const c: Sylwetka = kob ? (gr ? 'gk' : 'k') : gr ? 'g' : ch ? 'c' : 'm', stroj: Stroj = L.dress ? (kob ? 'sukienka' : 'sutanna') : L.extra === 'kitel' && c === 'm' ? 'kitel' : L.extra === 'krawat' && c !== 'c' && !kob ? 'garnitur' : kob ? 'bluzka' : c === 'c' ? 'sweter' : 'koszula';
  return R(kob ? (gr ? 'matrona' : h % 3 ? 'panna' : 'dama') : gr ? 'kluska' : ch ? 'patyk' : h % 3 ? 'zwykly' : 'kanciasty', c, stroj, fryz[L.hairStyle], 0.3, [PIWNE, ORZECH, ZIELONE, SZARE, NIEBIESKIE][h % 5], ['zegarek', 'drapie', 'zalozone'], { rzesy: kob ? 0.8 : 0, wzrost: L.build === 'maly' ? 0.86 : 1 });
}
