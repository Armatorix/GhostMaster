import { tx } from '../../i18n.ts';
import type { LevelDef } from '../types.ts';

export const wesele: LevelDef = {
  id: 'wesele',
  name: tx('Sala weselna „Arkadia”', 'Arkadia Wedding Hall'),
  place: tx('Droga krajowa, za stacją benzynową', 'Main road, behind the petrol station'),
  brief: [
    tx('Dwieście lat temu na tym miejscu były rozstaje i Mamuna podmieniała tu dzieci. Teraz jest bufet i kotlet na ciepło o północy.', 'Two hundred years ago this was a crossroads where Mamuna swapped people’s babies. Now there is a buffet, and a hot pork cutlet at midnight.'),
    tx('Dziesięcioro gości. Tłum dodaje odwagi, ale panika w tłumie idzie jak kolejka przy barze. Rozdziel ich albo rozpędź wszystkich naraz.', 'Ten guests. A crowd makes people brave, but panic gets round it like news of a free bar. Split them up, or stampede the lot.'),
  ],
  outro: tx('Poprawin nie będzie. Orkiestra wciąż domaga się zapłaty.', 'The day-after party is off. The band still wants paying.'),
  ground: 1, floors: 3, roof: 'willa', facade: '#d98a9b',
  rooms: [
    { id: 'chlodnia', name: tx('Chłodnia', 'Cold store'), floor: 0, x: 120, w: 300, wall: 'chaber', pattern: 'kafle', props: [{ kind: 'lodowka', x: 45 }, { kind: 'lodowka', x: 105 }, { kind: 'worki', x: 220 }] },
    { id: 'winiarnia', name: tx('Winiarnia', 'Wine cellar'), floor: 0, x: 420, w: 340, wall: 'mur', pattern: 'cegla', props: [{ kind: 'beczka', x: 50 }, { kind: 'beczka', x: 105 }, { kind: 'swiece', x: 280 }], unlit: true },
    { id: 'kuchnia', name: tx('Kuchnia', 'Kitchen'), floor: 1, x: 0, w: 270, wall: 'mieta', pattern: 'kafle', props: [{ kind: 'kuchenka', x: 45 }, { kind: 'zlew', x: 120 }, { kind: 'regal', x: 215 }] },
    { id: 'sala', name: tx('Sala balowa', 'Ballroom'), floor: 1, x: 270, w: 560, wall: 'szafran', pattern: 'gwiazda', props: [{ kind: 'konsola', x: 70 }, { kind: 'tort', x: 175 }, { kind: 'stol', x: 300 }, { kind: 'okno', x: 400 }, { kind: 'bar', x: 485 }] },
    { id: 'hol', name: tx('Hol', 'Lobby'), floor: 1, x: 830, w: 270, wall: 'buraczek', pattern: 'pasiak', props: [{ kind: 'fontanna', x: 80 }, { kind: 'drzwi', x: 185 }] },
    { id: 'garderoba', name: tx('Pokój młodej', 'Bridal room'), floor: 2, x: 60, w: 290, wall: 'roz', pattern: 'tulipan', props: [{ kind: 'lustro', x: 45 }, { kind: 'manekin', x: 110 }, { kind: 'kanapa', x: 215 }] },
    { id: 'apartament', name: tx('Apartament', 'Honeymoon suite'), floor: 2, x: 350, w: 350, wall: 'sliwka', pattern: 'gwiazda', props: [{ kind: 'lozko', x: 85 }, { kind: 'telewizor', x: 210 }, { kind: 'donica', x: 310 }] },
    { id: 'toaleta', name: tx('Toaleta', 'Toilets'), floor: 2, x: 700, w: 300, wall: 'chaber', pattern: 'kafle', props: [{ kind: 'umywalka', x: 50 }, { kind: 'lustro', x: 115 }, { kind: 'wanna', x: 225 }] },
  ],
  stairs: [
    { from: 'chlodnia', to: 'kuchnia', x0: 300, x1: 200 },
    { from: 'winiarnia', to: 'sala', x0: 560, x1: 660 },
    { from: 'sala', to: 'apartament', x0: 490, x1: 590 },
    { from: 'hol', to: 'toaleta', x0: 1040, x1: 930 },
  ],
  exits: ['R'],
  people: [
    { id: 'mloda', name: tx('Panna młoda', 'The Bride'), bio: tx('Zaplanowała ten wieczór co do minuty. Was nie było w planie.', 'Planned this evening down to the minute. You weren’t on the schedule.'), nerve: 0.1, traits: ['panikarz'], phobias: ['zwierzeta'], start: 'garderoba', haunts: ['garderoba', 'sala', 'toaleta'], look: { skin: '#f6d3b5', hair: '#7a4a2a', hairStyle: 'welon', top: '#f5f7ff', bottom: '#f5f7ff', dress: true } },
    { id: 'mlody', name: tx('Pan młody', 'The Groom'), bio: tx('Zgadza się na wszystko od osiemnastu miesięcy.', 'Has been agreeing to everything for eighteen months.'), nerve: 0.15, traits: [], phobias: ['dotyk', 'halas'], start: 'sala', haunts: ['sala', 'apartament', 'hol'], look: { skin: '#eebf97', hair: '#2b1b1e', hairStyle: 'krotkie', top: '#272b56', bottom: '#272b56', extra: 'krawat' } },
    { id: 'tesciowa', name: tx('Teściowa', 'The Mother-in-Law'), bio: tx('Boją się jej nawet kelnerzy. Zobaczymy, czego boi się ona.', 'Even the waiters are afraid of her. Let’s find out what she’s afraid of.'), nerve: 0.3, traits: ['twardziel', 'sceptyk'], phobias: ['ciasnota'], start: 'sala', haunts: ['sala', 'kuchnia', 'garderoba'], look: { skin: '#f0c7a6', hair: '#b3402f', hairStyle: 'bob', top: '#1f8f7a', bottom: '#1f8f7a', dress: true, build: 'gruby' } },
    { id: 'wujek', name: tx('Wujek Staszek', 'Uncle Staszek'), bio: tx('Zna jeden żart. Opowiada go od 1987 roku.', 'Knows one joke. Has been telling it since 1987.'), nerve: 0.15, traits: ['wstawiony', 'dusza'], phobias: ['woda'], start: 'sala', haunts: ['sala', 'winiarnia', 'hol'], look: { skin: '#e8a585', hair: '#c7cad6', hairStyle: 'lysy', top: '#e9e4f2', bottom: '#4a3b2c', build: 'gruby', extra: 'wasy' } },
    { id: 'ciocia', name: tx('Ciocia Jadzia', 'Auntie Jadzia'), bio: tx('Pakuje ciasto w serwetki. Dla sąsiadki, mówi.', 'Wraps cake in napkins. It’s for the neighbour, she says.'), nerve: 0.1, traits: ['ciekawski'], phobias: ['ciemnosc'], start: 'kuchnia', haunts: ['kuchnia', 'sala', 'chlodnia'], look: { skin: '#f3cfae', hair: '#9b6bb5', hairStyle: 'kok', top: '#c4234b', bottom: '#5b2540', dress: true, build: 'gruby' } },
    { id: 'dj', name: tx('DJ Zbychu', 'DJ Zbychu'), bio: tx('Grał na trzystu weselach. Na dwóch do końca.', 'Has played three hundred weddings. Two of them to the end.'), nerve: 0.15, traits: ['twardziel'], phobias: ['burza'], start: 'sala', haunts: ['sala', 'hol'], look: { skin: '#c98d64', hair: '#1f1a2b', hairStyle: 'irokez', top: '#7b3fc2', bottom: '#231d3b', extra: 'sluchawki' } },
    { id: 'druhna', name: tx('Druhna Iga', 'Iga the Bridesmaid'), bio: tx('Ma w torebce plaster, igłę, nić i plan awaryjny.', 'Her handbag contains plasters, a needle, thread and a plan B.'), nerve: 0.1, traits: ['dusza'], phobias: ['lustra'], start: 'toaleta', haunts: ['toaleta', 'garderoba', 'sala'], look: { skin: '#8d5a3a', hair: '#2b1b2e', hairStyle: 'dlugie', top: '#4a78d6', bottom: '#4a78d6', dress: true } },
    { id: 'kucharz', name: tx('Kucharz Romek', 'Romek the Cook'), bio: tx('Czwarty raz odgrzewa ten sam rosół.', 'Reheating the same chicken soup for the fourth time.'), nerve: 0.2, traits: ['zlotaraczka'], phobias: ['woda'], start: 'kuchnia', haunts: ['kuchnia', 'chlodnia', 'winiarnia'], look: { skin: '#f0c39b', hair: '#ffffff', hairStyle: 'czapka', top: '#f5f7ff', bottom: '#4b5a7a', build: 'gruby' } },
    { id: 'kuzyn', name: tx('Kuzyn Alan', 'Cousin Alan'), bio: tx('Ma dziewiętnaście lat i zna się na kryptowalutach.', 'Nineteen years old and an authority on cryptocurrency.'), nerve: 0.05, traits: ['sceptyk'], phobias: ['dotyk'], start: 'apartament', haunts: ['apartament', 'hol', 'sala'], look: { skin: '#f6d3b5', hair: '#e0b04a', hairStyle: 'krotkie', top: '#98a5d6', bottom: '#3b4272', build: 'chudy' } },
    { id: 'fotograf', name: tx('Fotografka Ewa', 'Ewa the Photographer'), bio: tx('Na trzech zdjęciach ma kogoś, kogo nie było na liście gości.', 'Three of her photos show somebody who wasn’t on the guest list.'), nerve: 0.1, traits: ['ciekawski'], phobias: ['ciemnosc', 'lustra'], start: 'hol', haunts: ['hol', 'sala', 'garderoba', 'toaleta'], look: { skin: '#eebf97', hair: '#c4234b', hairStyle: 'bob', top: '#2b2f55', bottom: '#4a4f80', extra: 'aparat' } },
  ],
  seal: { room: 'garderoba', x: 205, demon: 'mamuna', need: 70, hint: tx('W Pokoju młodej ktoś przypiął czerwoną wstążkę „od uroku”. Wstążka działa. Trzyma w ścianie Mamunę.', 'Somebody pinned a red ribbon up in the Bridal room to ward off the evil eye. It works. It is holding Mamuna inside the wall.') },
  slots: 3, night: 620, parHour: 5, startDread: 50, grit: 0.84,
};
