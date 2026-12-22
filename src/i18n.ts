/** Język gry. Każdy tekst widoczny dla gracza to para `tx('po polsku', 'in English')`, a wybór zapada dopiero przy wypisywaniu. */
export type Lang = 'pl' | 'en';
let now: Lang = 'pl';
export const lang = (): Lang => now;
export const setLang = (l: Lang) => { now = l; };
/** Polski dla przeglądarek ustawionych na polski, dla reszty angielski. */
export const guessLang = (): Lang => (typeof navigator !== 'undefined' && !/^pl\b/i.test(navigator.language ?? 'pl') ? 'en' : 'pl');

/** Tekst w dwóch językach. Wstawiony w szablon, atrybut albo `h()` sam zamienia się w bieżący język. */
export class Txt {
  readonly pl: string; readonly en: string;
  constructor(pl: string, en: string) { this.pl = pl; this.en = en; }
  toString() { return now === 'en' && this.en ? this.en : this.pl; }
}
export const tx = (pl: string, en: string) => new Txt(pl, en);
/** Tekst albo napis, który w obu językach jest taki sam (imię, liczba). */
export type Say = Txt | string;

/** Liczba mnoga: polska ma trzy formy, angielska dwie. */
export function plural(n: number, pl: [string, string, string], en: [string, string]) {
  if (now === 'en') return n === 1 ? en[0] : en[1];
  const d = n % 10, s = n % 100;
  return n === 1 ? pl[0] : d >= 2 && d <= 4 && (s < 12 || s > 14) ? pl[1] : pl[2];
}
