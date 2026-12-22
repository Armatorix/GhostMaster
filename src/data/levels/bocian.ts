import { tx } from '../../i18n.ts';
import type { LevelDef } from '../types.ts';

export const bocian: LevelDef = {
  id: 'bocian',
  name: tx('Agroturystyka „Pod Bocianem”', 'The Stork Farmhouse B&B'),
  place: tx('Mokra Wólka, chata nr 7', 'Mokra Wólka, cottage no. 7'),
  brief: [
    tx('Ta chata była pusta przez czterdzieści lat. Bebok miał tu swoje łóżko, a Utopiec balię. Potem ktoś dodał ogłoszenie w internecie.', 'This cottage stood empty for forty years. Bebok had his own bed and Utopiec had his own tub. Then somebody put it on the internet.'),
    tx('Teraz mieszkają w niej turyści i chwalą „autentyczny klimat”. Pokaż im, jak wygląda autentyczny.', 'Now it’s full of tourists praising the “authentic atmosphere”. Show them what authentic looks like.'),
  ],
  outro: tx('Turyści wystawili jedną gwiazdkę. Napisali: „Gospodarz łapał za kostki”.', 'The tourists left one star. The review says: “Host kept grabbing our ankles.”'),
  ground: 1, floors: 3, roof: 'strzecha', facade: '#c9773c',
  rooms: [
    { id: 'piwnica', name: tx('Ziemianka', 'Root cellar'), floor: 0, x: 250, w: 420, wall: 'glina', pattern: 'cegla', props: [{ kind: 'beczka', x: 60 }, { kind: 'klepisko', x: 330 }, { kind: 'skrzynia', x: 190 }] },
    { id: 'kuchnia', name: tx('Kuchnia', 'Kitchen'), floor: 1, x: 0, w: 320, wall: 'mieta', pattern: 'kafle', props: [{ kind: 'zlew', x: 60 }, { kind: 'piec', x: 145 }, { kind: 'okno', x: 235 }] },
    { id: 'izba', name: tx('Izba', 'Parlour'), floor: 1, x: 320, w: 380, wall: 'szafran', pattern: 'tulipan', props: [{ kind: 'kanapa', x: 90 }, { kind: 'telewizor', x: 210 }, { kind: 'szafa', x: 320 }] },
    { id: 'lazienka', name: tx('Łazienka', 'Bathroom'), floor: 1, x: 700, w: 220, wall: 'chaber', pattern: 'kafle', props: [{ kind: 'wanna', x: 80 }, { kind: 'lustro', x: 175 }] },
    { id: 'pokoj1', name: tx('Pokój z widokiem', 'Room with a view'), floor: 2, x: 90, w: 370, wall: 'roz', pattern: 'kropki', props: [{ kind: 'lozko', x: 90 }, { kind: 'okno', x: 200 }, { kind: 'umywalka', x: 325 }] },
    { id: 'pokoj2', name: tx('Pokój bez widoku', 'Room without a view'), floor: 2, x: 460, w: 370, wall: 'zielen', pattern: 'listek', props: [{ kind: 'skrzynia', x: 60 }, { kind: 'lozko', x: 270 }] },
  ],
  stairs: [
    { from: 'piwnica', to: 'izba', x0: 540, x1: 640 },
    { from: 'izba', to: 'pokoj2', x0: 480, x1: 580 },
  ],
  exits: ['L'],
  people: [
    { id: 'darek', name: tx('Darek', 'Darek'), bio: tx('Przyjechał odpocząć od maili. Sprawdza maile.', 'Came here to get away from his email. Is checking his email.'), nerve: 0.1, traits: ['ciekawski'], phobias: ['dotyk'], start: 'izba', haunts: ['izba', 'kuchnia', 'pokoj1'], look: { skin: '#f0c39b', hair: '#5a3a24', hairStyle: 'krotkie', top: '#3f73c9', bottom: '#2a2f52', extra: 'okulary' } },
    { id: 'kinga', name: tx('Kinga', 'Kinga'), bio: tx('Robi zdjęcia śniadaniom. Także cudzym.', 'Photographs her breakfast. Other people’s too.'), nerve: 0.05, traits: ['panikarz'], phobias: ['zwierzeta', 'woda'], start: 'kuchnia', haunts: ['kuchnia', 'lazienka', 'izba', 'pokoj1'], look: { skin: '#f6d3b5', hair: '#d9803a', hairStyle: 'kucyk', top: '#e2557f', bottom: '#47306b', extra: 'aparat' } },
    { id: 'zenon', name: tx('Pan Zenon', 'Mr Zenon'), bio: tx('Mówi, że wszystko tu „robione po taniości”. Ma rację.', 'Says the whole place was “done on the cheap”. He’s right.'), nerve: 0.2, traits: ['zlotaraczka'], phobias: ['halas'], start: 'piwnica', haunts: ['piwnica', 'izba', 'kuchnia', 'pokoj2'], look: { skin: '#e3ad86', hair: '#b9bcc9', hairStyle: 'lysy', top: '#2f8f63', bottom: '#5b4631', build: 'gruby', extra: 'wasy' } },
    { id: 'ola', name: tx('Ola', 'Ola'), bio: tx('Studiuje etnografię. Ma o was przypis w pracy magisterskiej.', 'Studies ethnography. You are a footnote in her thesis.'), nerve: 0.1, traits: [], phobias: ['ciemnosc'], start: 'pokoj2', haunts: ['pokoj2', 'pokoj1', 'izba', 'piwnica'], look: { skin: '#8d5a3a', hair: '#2b1b2e', hairStyle: 'afro', top: '#f2a93b', bottom: '#7a2c4a', dress: true } },
  ],
  seal: { room: 'pokoj1', x: 268, demon: 'ognik', need: 90, hint: tx('Gospodarz przybił talizman w „Pokoju z widokiem”. Siedzi pod nim Błędny Ognik. Talizmany kruszą się od strachu.', 'The owner nailed a talisman to the wall of the Room with a view. The Will-o’-the-Wisp is stuck underneath. Fear makes talismans crumble.') },
  reward: 'klobuk', slots: 2, night: 390, parHour: 5, startDread: 45, grit: 0.78,
};
