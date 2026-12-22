import { tx } from '../../i18n.ts';
import type { LevelDef } from '../types.ts';

export const remiza: LevelDef = {
  id: 'remiza',
  name: tx('Remiza w Kozich Dołach', 'Kozie Doły Fire Station'),
  place: tx('Ochotnicza Straż Pożarna, sala na piętrze', 'Volunteer fire brigade, function room upstairs'),
  brief: [
    tx('Od marca nic się nie paliło, więc remiza żyje z osiemnastek. Na górze śpiewa Denis, na dole stoi nowy wóz, a w magazynie dojrzewa „tradycja”.', 'Nothing has caught fire since March, so the station lives off birthday parties. Denis sings upstairs, the new engine sits below, and something called “heritage” is maturing in the storeroom.'),
    tx('Zosia z koła gospodyń uspokaja ludzi rosołem. Wystrasz ją pierwszą albo trzymaj resztę z daleka od niej.', 'Zosia from the farmwives’ circle calms people down with chicken soup. Scare her first, or keep everyone else away from her.'),
  ],
  outro: tx('Ktoś wezwał straż. Straż biegła akurat przez pole, w przeciwną stronę.', 'Somebody called the fire brigade. The fire brigade was running across a field at the time, in the other direction.'),
  ground: 0, floors: 3, roof: 'wlasny', facade: '#b5473a',
  rooms: [
    { id: 'garaz', name: tx('Garaż bojowy', 'Engine bay'), floor: 0, x: 0, w: 420, wall: 'popiel', pattern: 'cegla', props: [{ kind: 'woz', x: 150 }, { kind: 'syrena', x: 345 }] },
    { id: 'szatnia', name: tx('Szatnia', 'Kit room'), floor: 0, x: 420, w: 220, wall: 'buraczek', pattern: 'kafle', props: [{ kind: 'szafa', x: 55 }, { kind: 'umywalka', x: 160 }] },
    { id: 'magazyn', name: tx('Magazyn „z tradycjami”', '“Heritage” storeroom'), floor: 0, x: 640, w: 300, wall: 'glina', pattern: 'cegla', props: [{ kind: 'beczka', x: 40 }, { kind: 'worki', x: 120 }, { kind: 'bimbrownia', x: 230 }] },
    { id: 'sala', name: tx('Sala bankietowa', 'Function room'), floor: 1, x: 0, w: 480, wall: 'sliwka', pattern: 'boazeria', props: [{ kind: 'konsola', x: 70 }, { kind: 'stol', x: 190 }, { kind: 'okno', x: 295 }, { kind: 'bar', x: 405 }] },
    { id: 'kuchnia', name: tx('Kuchnia koła gospodyń', 'Farmwives\' kitchen'), floor: 1, x: 480, w: 280, wall: 'szafran', pattern: 'wycinanka', props: [{ kind: 'kuchenka', x: 40 }, { kind: 'zlew', x: 115 }, { kind: 'kredens', x: 218 }] },
    { id: 'toaleta', name: tx('Toaleta', 'Toilet'), floor: 1, x: 760, w: 180, wall: 'mieta', pattern: 'kafle', props: [{ kind: 'umywalka', x: 45 }, { kind: 'lustro', x: 120 }] },
    { id: 'tradycja', name: tx('Izba tradycji', 'Hall of fame'), floor: 2, x: 120, w: 320, wall: 'zielen', pattern: 'lowicz', props: [{ kind: 'oltarzyk', x: 55 }, { kind: 'dzwon', x: 152 }, { kind: 'gablota', x: 258 }] },
    { id: 'dyzurka', name: tx('Dyżurka', 'Duty room'), floor: 2, x: 440, w: 320, wall: 'chaber', pattern: 'zygzak', props: [{ kind: 'lozko', x: 75 }, { kind: 'wieniec', x: 272 }] },
  ],
  stairs: [
    { from: 'garaz', to: 'sala', x0: 300, x1: 400 },
    { from: 'magazyn', to: 'kuchnia', x0: 748, x1: 668 },
    { from: 'sala', to: 'tradycja', x0: 250, x1: 340 },
    { from: 'kuchnia', to: 'dyzurka', x0: 560, x1: 660 },
  ],
  exits: ['R'],
  people: [
    { id: 'naczelnik', name: tx('Naczelnik Bogdan', 'Chief Bogdan'), bio: tx('Nowy wóz myje codziennie. Do pożaru nim nie pojedzie, bo się okopci.', 'Washes the new engine every day. Refuses to take it to fires, because of the smoke.'), nerve: 0.2, traits: [], phobias: ['ciemnosc'], start: 'garaz', haunts: ['garaz', 'sala', 'tradycja', 'dyzurka'], look: { skin: '#e8b08c', hair: '#6b5a4a', hairStyle: 'krotkie', top: '#2b3350', bottom: '#23283c', build: 'gruby', extra: 'wasy' } },
    { id: 'kgw', name: tx('Zosia z koła gospodyń', 'Zosia from the farmwives’ circle'), bio: tx('Rosół na sto osób robi z pamięci. Na cztery nie umie.', 'Makes soup for a hundred from memory. Has no idea how to make it for four.'), nerve: 0.15, traits: ['dusza'], phobias: ['zwierzeta'], start: 'kuchnia', haunts: ['kuchnia', 'sala', 'dyzurka'], look: { skin: '#f0c7a6', hair: '#8a5a3a', hairStyle: 'chustka', top: '#8f3b3b', bottom: '#4a3a52', dress: true, build: 'gruby' } },
    { id: 'kierowcaosp', name: tx('Druh Mirek', 'Fireman Mirek'), bio: tx('Kierowca wozu. Trzeźwieje na dźwięk syreny, a syrena milczy od marca.', 'Drives the engine. Sobers up when the siren goes, and it hasn’t gone since March.'), nerve: 0.1, traits: ['wstawiony'], phobias: ['woda'], start: 'magazyn', haunts: ['magazyn', 'garaz', 'szatnia', 'dyzurka'], look: { skin: '#e0a07e', hair: '#4a3626', hairStyle: 'krotkie', top: '#4d5a3e', bottom: '#2c3140', extra: 'broda' } },
    { id: 'denis', name: tx('Wokalista Denis', 'Denis the Singer'), bio: tx('Na plakacie jest „Denis i Przyjaciel”. Przyjaciel to pendrive.', 'The poster says “Denis and Friend”. The friend is a USB stick.'), nerve: 0.1, traits: [], phobias: ['dotyk'], start: 'sala', haunts: ['sala', 'toaleta', 'tradycja'], look: { skin: '#dba27c', hair: '#1f1a22', hairStyle: 'krotkie', top: '#7d7f96', bottom: '#1f2130', build: 'chudy' } },
    { id: 'andzelika', name: tx('Andżelika', 'Andżelika'), bio: tx('Jubilatka, od wczoraj pełnoletnia. Prosiła o limuzynę, dostała wóz strażacki.', 'The birthday girl, eighteen since yesterday. Asked for a limousine, got a fire engine.'), nerve: 0.05, traits: ['panikarz'], phobias: ['ciemnosc', 'dotyk'], start: 'sala', haunts: ['sala', 'toaleta', 'dyzurka'], look: { skin: '#f6d3b5', hair: '#c9a05a', hairStyle: 'dlugie', top: '#a8506e', bottom: '#a8506e', dress: true } },
    { id: 'soltys', name: tx('Sołtys Walenty', 'Village Head Walenty'), bio: tx('Wszystko naprawi sznurkiem. Budżet wsi też się na nim trzyma.', 'Fixes everything with string. The village budget is held together the same way.'), nerve: 0.2, traits: ['zlotaraczka'], phobias: ['halas'], start: 'tradycja', haunts: ['tradycja', 'sala', 'garaz', 'magazyn'], look: { skin: '#d9a27c', hair: '#c7cad6', hairStyle: 'kapelusz', top: '#5d5344', bottom: '#3b352e', build: 'maly', extra: 'wasy' } },
    { id: 'kacper', name: tx('Druh Kacper', 'Cadet Kacper'), bio: tx('Ma dziewiętnaście lat i marzy o pierwszym pożarze. Koledzy schowali przed nim zapałki.', 'Nineteen, and dreaming of his first fire. The others have hidden the matches.'), nerve: 0.05, traits: ['ciekawski'], phobias: ['ciasnota'], start: 'dyzurka', haunts: ['dyzurka', 'garaz', 'szatnia', 'tradycja'], look: { skin: '#f2c9a4', hair: '#a8703c', hairStyle: 'czapka', top: '#8a7a3a', bottom: '#2b3350', build: 'chudy' } },
  ],
  seal: { room: 'dyzurka', x: 180, demon: 'marzanna', need: 140, hint: tx('W dyżurce leży Marzanna. W marcu druhowie ją podpalili, a potem odruchowo ugasili i związali wężem. Strach poluzuje węzeł.', 'Marzanna is lying in the duty room. In March the brigade set her on fire, then put her out by reflex and tied her up with a hose. Fear will loosen the knot.') },
  slots: 3, night: 520, parHour: 5, startDread: 50, grit: 1.0,
};
