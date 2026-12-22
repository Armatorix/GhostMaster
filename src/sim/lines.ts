import type { Tag } from '../data/types.ts';

/** Co ludzie mówią, kiedy jeszcze szukają wytłumaczenia. */
export const EXCUSE: Record<Tag, string[]> = {
  woda: ['To tylko rury.', 'Uszczelka. Na pewno uszczelka.', 'Ktoś nie dokręcił kranu.'],
  ciemnosc: ['Oszczędzają na prądzie.', 'Żarówka. Zwykła żarówka.', 'Pewnie chmura. W środku. No tak.'],
  halas: ['Sąsiedzi. Zawsze sąsiedzi.', 'Stary dom pracuje.', 'To wiatr. Wiatr tak umie.'],
  dotyk: ['To musiał być kot.', 'Skurcz. Za mało magnezu.', 'To chyba tylko próg.'],
  lustra: ['Słabo dziś wyglądam.', 'Złe światło.', 'Brudne lustro, i tyle.'],
  ciasnota: ['Trzeba by tu wywietrzyć.', 'Duszno. To ta pogoda.', 'Gdzie są moje klucze?'],
  burza: ['Ktoś zostawił okno.', 'Zapowiadali przelotne.', 'Przeciąg, a nie żadne duchy.'],
  zwierzeta: ['Mysz. Duża mysz.', 'Gołębie. Wszędzie te gołębie.', 'Kuna na strychu.'],
};

/** Co mówią, kiedy wytłumaczenia się kończą. */
export const UNEASY: Record<Tag, string[]> = {
  woda: ['Skąd tu tyle wody?', 'Te ślady… są bose.', 'Kran jest zakręcony!'],
  ciemnosc: ['Kto zgasił światło?!', 'Tam w kącie coś stoi.', 'Nie zostawiajcie mnie tu po ciemku.'],
  halas: ['Słyszeliście to?', 'To było w środku ściany.', 'Tu nikt nie mieszka za ścianą.'],
  dotyk: ['Coś mnie złapało!', 'To miało palce.', 'Kto to był?!'],
  lustra: ['To nie było moje odbicie.', 'Ono mrugnęło. Ja nie.', 'Zasłońcie to lustro.'],
  ciasnota: ['Nie mogę oddychać.', 'Te ściany są bliżej.', 'Otwórzcie drzwi!'],
  burza: ['Pada. W pokoju.', 'Ten piorun był w środku!', 'To nie jest normalna pogoda.'],
  zwierzeta: ['To nie była mysz.', 'Ma pióra. I zęby.', 'Coś siedzi na oknie.'],
};

export const PANIC = [
  'Ja stąd idę!', 'Mamo!', 'Bierzcie wszystko, tylko nie mnie!', 'Uciekajcie!', 'Nigdy więcej!',
  'Zostawiam kaucję!', 'Gdzie tu jest wyjście?!', 'Ja tu tylko na chwilę!', 'Aaaaa!',
];
export const INVESTIGATE = ['Sprawdzę, co to.', 'Halo? Jest tam kto?', 'Pójdę zobaczyć.', 'Zaraz wracam.'];
export const SEARCH = ['Gdzie mój telefon?', 'Przed chwilą tu leżało.', 'Kto ruszał moje klucze?'];
export const COMFORT = ['Spokojnie, nic się nie dzieje.', 'Napijmy się herbaty.', 'Jesteśmy tu razem.'];
export const LIGHT = ['No, od razu lepiej.', 'Naprawione.', 'Zapalę światło.'];
export const RITUAL = ['Wynocha!', 'Znam twoje imię!', 'Sól, kadzidło, jazda stąd!'];
export const LOCKED = ['Zamknięte!', 'Klamka nie działa!', 'Wypuśćcie nas!'];
export const CALLED = ['Ktoś mnie wołał?', 'Idę, idę!', 'Mama?'];
