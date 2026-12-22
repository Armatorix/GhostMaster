import { tx } from '../../i18n.ts';
import type { LevelDef } from '../types.ts';

export const januszex: LevelDef = {
  id: 'januszex',
  name: tx('Januszpol sp. z o.o.', 'Januszpol Ltd.'),
  place: tx('Hala za obwodnicą, dawny kurnik', 'Shed behind the bypass, former chicken farm'),
  brief: [
    tx('Nocna zmiana w dawnym kurniku. Prezes Janusz rozesłał komunikat: duchów nie ma, a te, które są, pracują na umowę zlecenie.', 'Night shift in a former chicken farm. Chairman Janusz has sent round a memo: there are no ghosts, and any that do exist are on zero-hours contracts.'),
    tx('Nie wierzą tu nawet w prawa pracownika, więc w ciebie też od razu nie uwierzą. Uważaj na magazyniera Oleha. Jako jedyny zna się na robocie, także na wypraszaniu duchów. Twoja zmiana kończy się o szóstej.', 'They don’t even believe in workers’ rights here, so don’t expect them to believe in you. Watch out for Oleh in the warehouse. He is the only one who knows his job, and that includes evicting ghosts. Your shift ends at six.'),
  ],
  outro: tx('Załoga pierwszy raz w historii wyszła przed czasem. Prezes ogłosił upadłość, a kury dostały kurnik z powrotem.', 'For the first time in company history, the staff left early. The chairman declared bankruptcy and the chickens got their shed back.'),
  ground: 0, floors: 3, roof: 'wlasny', facade: '#7c8a6a',
  rooms: [
    { id: 'hala', name: tx('Hala główna', 'Main shed'), floor: 0, x: 0, w: 480, wall: 'popiel', pattern: 'blacha', props: [{ kind: 'widlak', x: 78 }, { kind: 'paleta', x: 205 }, { kind: 'paleta', x: 309 }, { kind: 'bezpieczniki', x: 425 }] },
    { id: 'rampa', name: tx('Rampa', 'Loading bay'), floor: 0, x: 480, w: 280, wall: 'mur', pattern: 'cegla', props: [{ kind: 'paleta', x: 58 }, { kind: 'drzwi', x: 150, label: tx('Brama nr 2', 'Gate no. 2') }, { kind: 'worki', x: 232 }] },
    { id: 'szatnia', name: tx('Szatnia', 'Locker room'), floor: 0, x: 760, w: 200, wall: 'seledyn', pattern: 'kafle', props: [{ kind: 'szafa', x: 48 }, { kind: 'umywalka', x: 140 }] },
    { id: 'biuro', name: tx('Open space (kanciapa)', 'Open-plan office (a cubbyhole)'), floor: 1, x: 0, w: 340, wall: 'bahama', pattern: 'panele', props: [{ kind: 'komputer', x: 50 }, { kind: 'komputer', x: 150 }, { kind: 'ksero', x: 240 }, { kind: 'okno', x: 304 }] },
    { id: 'gabinet', name: tx('Gabinet prezesa', 'Chairman’s office'), floor: 1, x: 340, w: 360, wall: 'orzech', pattern: 'boazeria', props: [{ kind: 'biurko', x: 56 }, { kind: 'akwarium', x: 160 }, { kind: 'kanapa', x: 280 }] },
    { id: 'kuchnia', name: tx('Kuchnia, owocowy czwartek', 'Kitchen, Fruit Thursday'), floor: 1, x: 700, w: 260, wall: 'szafran', pattern: 'kafle', props: [{ kind: 'lodowka', x: 32 }, { kind: 'zlew', x: 105 }, { kind: 'kuchenka', x: 175 }, { kind: 'donica', x: 232 }] },
    { id: 'umowy', name: tx('Archiwum umów śmieciowych', 'Archive of junk contracts'), floor: 2, x: 120, w: 360, wall: 'mleko', pattern: 'brak', props: [{ kind: 'kartoteka', x: 52 }, { kind: 'regal', x: 150 }, { kind: 'skrzynia', x: 240 }, { kind: 'beczka', x: 318 }] },
    { id: 'kwatera', name: tx('Kwatera pracownicza', 'Workers’ quarters'), floor: 2, x: 480, w: 320, wall: 'glina', pattern: 'deski', props: [{ kind: 'lezanka', x: 60 }, { kind: 'lezanka', x: 178 }, { kind: 'umywalka', x: 275 }] },
  ],
  stairs: [
    { from: 'hala', to: 'biuro', x0: 400, x1: 300 },
    { from: 'rampa', to: 'gabinet', x0: 560, x1: 650 },
    { from: 'szatnia', to: 'kuchnia', x0: 852, x1: 772 },
    { from: 'biuro', to: 'umowy', x0: 132, x1: 212 },
    { from: 'gabinet', to: 'kwatera', x0: 610, x1: 510 },
  ],
  exits: ['R'],
  people: [
    { id: 'janusz', name: tx('Prezes Janusz', 'Chairman Janusz'), bio: tx('W duchy nie wierzy. Gdyby istniały, już by u niego pracowały.', 'Doesn’t believe in ghosts. If they existed, they’d be working for him.'), nerve: 0.3, traits: ['sceptyk'], phobias: ['zwierzeta'], start: 'gabinet', haunts: ['gabinet', 'biuro', 'hala'], look: { skin: '#e3a07c', hair: '#5a4632', hairStyle: 'lysy', top: '#3a2c24', bottom: '#2f3440', build: 'gruby', extra: 'wasy' } },
    { id: 'sylwester', name: tx('Kierownik Sylwester', 'Sylwester the Manager'), bio: tx('Kierownikiem został na weselu prezesa. Od tamtej pory trzeźwieje.', 'Was made manager at the chairman’s wedding. Has been sobering up ever since.'), nerve: 0.1, traits: ['wstawiony'], phobias: ['zwierzeta'], start: 'hala', haunts: ['hala', 'rampa', 'kuchnia', 'gabinet'], look: { skin: '#e8a585', hair: '#7a6a52', hairStyle: 'krotkie', top: '#59604f', bottom: '#59604f', build: 'chudy', extra: 'krawat' } },
    { id: 'maja', name: tx('Stażystka Maja', 'Maja the Intern'), bio: tx('Pracuje za doświadczenie. Dziś dostanie premię.', 'Works for the experience. Tonight there’s a bonus.'), nerve: 0, traits: ['panikarz'], phobias: ['ciemnosc'], start: 'biuro', haunts: ['biuro', 'kuchnia', 'umowy', 'szatnia'], look: { skin: '#f6d3b5', hair: '#a85b2a', hairStyle: 'kucyk', top: '#8a5a64', bottom: '#3b4258' } },
    { id: 'oleh', name: tx('Magazynier Oleh', 'Oleh from the Warehouse'), bio: tx('Jako jedyny wie, gdzie co leży. Babcia nauczyła go, jak wyprosić ducha.', 'The only one who knows where anything is. His gran taught him to show ghosts the door.'), nerve: 0.3, traits: ['twardziel', 'zlotaraczka', 'egzorcysta'], phobias: ['lustra'], start: 'rampa', haunts: ['rampa', 'hala', 'kwatera'], look: { skin: '#eebf97', hair: '#b08a55', hairStyle: 'krotkie', top: '#b0702e', bottom: '#39424e' } },
    { id: 'ksiegowa', name: tx('Księgowa Barbara', 'Barbara from Accounts'), bio: tx('Prowadzi dwie księgi. W trzeciej jesteście wy.', 'Keeps two sets of books. You are in the third.'), nerve: 0.05, traits: ['ciekawski'], phobias: ['burza'], start: 'umowy', haunts: ['umowy', 'biuro', 'gabinet', 'kuchnia'], look: { skin: '#f0c7a6', hair: '#6e4a3a', hairStyle: 'kok', top: '#7b8274', bottom: '#3a3440', extra: 'okulary' } },
    { id: 'konrad', name: tx('Handlowiec Konrad', 'Konrad from Sales'), bio: tx('Sprzedał towar, którego nie ma. Nazwał to synergią.', 'Sold stock that doesn’t exist. Called it synergy.'), nerve: 0.2, traits: ['sceptyk'], phobias: ['lustra'], start: 'biuro', haunts: ['biuro', 'gabinet', 'rampa', 'kuchnia'], look: { skin: '#f0c39b', hair: '#3a2a1e', hairStyle: 'krotkie', top: '#46597a', bottom: '#2a2f42', extra: 'krawat' } },
    { id: 'inspektorka', name: tx('Inspektorka Renata', 'Inspector Renata'), bio: tx('Miała wpaść na godzinę. Wypisuje trzeci długopis.', 'Only popped in for an hour. Is on her third pen.'), nerve: 0.35, traits: ['twardziel', 'sceptyk'], phobias: ['woda'], start: 'kuchnia', haunts: ['kuchnia', 'hala', 'szatnia', 'umowy', 'kwatera'], look: { skin: '#c98d64', hair: '#2a2028', hairStyle: 'bob', top: '#4a5168', bottom: '#2c3042' } },
    { id: 'wieslawk', name: tx('Kierowca Wiesław', 'Wiesław the Driver'), bio: tx('Dziewiętnasta godzina za kółkiem. Tachograf pokazuje, że śpi, i ma rację.', 'Nineteen hours at the wheel. The logbook says he’s asleep, and it’s right.'), nerve: 0, traits: ['spioch', 'twardziel'], phobias: ['halas'], start: 'kwatera', haunts: ['kwatera', 'rampa', 'szatnia'], look: { skin: '#dba27c', hair: '#8a8578', hairStyle: 'czapka', top: '#4f5f6a', bottom: '#33384a', build: 'gruby' } },
  ],
  seal: { room: 'gabinet', x: 280, need: 110, hint: tx('W Gabinecie prezesa wisi dyplom „Pracodawca Roku”, podpisany przez prezesa z obu stron. Wsiąkły w niego wszystkie niezapłacone nadgodziny. Strasz obok, aż wypłaci.', 'In the Chairman’s office hangs an “Employer of the Year” diploma, signed on both sides by the chairman. Every unpaid hour has soaked into it. Keep scaring nearby until it pays out.'), broke: tx('Dyplom pękł na pół. Groza wypłacona, razem z zaległą.', 'The diploma has split in two. Dread paid in full, with arrears.'), held: tx('Dyplom wciąż wisi prosto', 'The diploma is still hanging straight') },
  slots: 5, night: 440, parHour: 5, startDread: 100, grit: 0.57,
};
