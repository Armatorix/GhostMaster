import { tx } from '../../i18n.ts';
import type { LevelDef } from '../types.ts';

export const dworzec: LevelDef = {
  id: 'dworzec',
  name: tx('Dworzec Kłopotów Główny', 'Kłopotów Central Station'),
  place: tx('Peron 2, tor przy peronie 4', 'Platform 2, track by platform 4'),
  brief: [
    tx('Ostatni pociąg ma 340 minut opóźnienia, a opóźnienie może ulec zmianie. Pasażerowie siedzą i czekają. My też, tylko mamy większą wprawę.', 'The last train is 340 minutes late, and the delay is subject to delays. The passengers sit and wait. So do we, but we’ve had more practice.'),
    tx('Pod peronem mieszka wszystko, co spóźniło się na zawsze. Kolejarze w nas nie wierzą, bo nie ma nas w rozkładzie. Zacznij od podróżnych.', 'Everything that ever ran late for good lives under the platform. The staff don’t believe in us, because we’re not on the timetable. Start with the passengers.'),
  ],
  outro: tx('Wszyscy pobiegli do domu wzdłuż torów. Byli na miejscu przed pociągiem.', 'They all ran home along the tracks. They still beat the train.'),
  ground: 1, floors: 3, roof: 'wlasny', facade: '#b08d62',
  rooms: [
    { id: 'tunel', name: tx('Tunel na peron', 'Underpass'), floor: 0, x: 100, w: 420, wall: 'mleko', pattern: 'kafle', props: [{ kind: 'lawka', x: 68 }, { kind: 'lodowka', x: 165, label: tx('Automat z napojami', 'Drinks machine') }, { kind: 'worki', x: 260 }, { kind: 'lustro', x: 350 }], unlit: true },
    { id: 'schowki', name: tx('Przechowalnia bagażu', 'Left luggage'), floor: 0, x: 520, w: 340, wall: 'orzech', pattern: 'cegla', props: [{ kind: 'skrytki', x: 70, label: tx('Skrytki bagażowe', 'Luggage lockers') }, { kind: 'skrzynia', x: 185 }, { kind: 'regal', x: 285 }] },
    { id: 'kasy', name: tx('Kasy', 'Ticket office'), floor: 1, x: 0, w: 340, wall: 'seledyn', pattern: 'boazeria', props: [{ kind: 'okienko', x: 70, label: tx('Kasa nr 1', 'Ticket window 1') }, { kind: 'okienko', x: 206, label: tx('Kasa nr 2', 'Ticket window 2') }, { kind: 'zegar', x: 305 }] },
    { id: 'poczekalnia', name: tx('Poczekalnia', 'Waiting room'), floor: 1, x: 340, w: 420, wall: 'bahama', pattern: 'zygzak', props: [{ kind: 'tablica', x: 85 }, { kind: 'lawka', x: 80 }, { kind: 'lawka', x: 215 }, { kind: 'donica', x: 310 }, { kind: 'piec', x: 375 }] },
    { id: 'bar', name: tx('Bar „Semafor”', 'The Semaphore Bar'), floor: 1, x: 760, w: 320, wall: 'buraczek', pattern: 'kafle', props: [{ kind: 'kuchenka', x: 38 }, { kind: 'bar', x: 135 }, { kind: 'lodowka', x: 232 }, { kind: 'okno', x: 286 }] },
    { id: 'nastawnia', name: tx('Nastawnia', 'Signal room'), floor: 2, x: 60, w: 320, wall: 'popiel', pattern: 'brak', props: [{ kind: 'konsola', x: 62, label: tx('Pulpit nastawczy', 'Signal desk') }, { kind: 'okno', x: 162 }, { kind: 'bezpieczniki', x: 230 }, { kind: 'lustro', x: 290 }] },
    { id: 'noclegownia', name: tx('Noclegownia drużyn', 'Crew bunks'), floor: 2, x: 380, w: 320, wall: 'chaber', pattern: 'zygzak', props: [{ kind: 'lozko', x: 68 }, { kind: 'umywalka', x: 160 }, { kind: 'lozko', x: 250 }] },
    { id: 'wieza', name: tx('Wieża zegarowa', 'Clock tower'), floor: 2, x: 700, w: 260, wall: 'mur', pattern: 'cegla', props: [{ kind: 'zegar', x: 32 }, { kind: 'dzwon', x: 105 }] },
  ],
  stairs: [
    { from: 'tunel', to: 'kasy', x0: 250, x1: 150 },
    { from: 'schowki', to: 'poczekalnia', x0: 600, x1: 690 },
    { from: 'schowki', to: 'bar', x0: 800, x1: 900 },
    { from: 'kasy', to: 'nastawnia', x0: 280, x1: 190 },
    { from: 'poczekalnia', to: 'noclegownia', x0: 480, x1: 580 },
    { from: 'bar', to: 'wieza', x0: 980, x1: 880 },
  ],
  exits: ['R'],
  people: [
    { id: 'kasjerka', name: tx('Kasjerka Urszula', 'Urszula the Ticket Clerk'), bio: tx('Sprzeda bilet dokądkolwiek. Że nic tam nie jeździ, powie przy wydawaniu reszty.', 'Will sell you a ticket to anywhere. Mentions there’s no train while counting your change.'), nerve: 0.4, traits: ['twardziel', 'sceptyk'], phobias: ['dotyk', 'halas'], start: 'kasy', haunts: ['kasy', 'poczekalnia', 'nastawnia'], look: { skin: '#f3cfae', hair: '#8a3f34', hairStyle: 'bob', top: '#4f6272', bottom: '#3a3f52', extra: 'okulary' } },
    { id: 'konduktor', name: tx('Konduktor Marian', 'Marian the Conductor'), bio: tx('Sprawdza bilety nawet w poczekalni. Trochę z nawyku, trochę z tęsknoty.', 'Checks tickets even in the waiting room. Partly habit, partly longing.'), nerve: 0.2, traits: ['sceptyk'], phobias: ['burza', 'zwierzeta'], start: 'poczekalnia', haunts: ['poczekalnia', 'noclegownia', 'kasy', 'tunel'], look: { skin: '#e8b592', hair: '#6b5a4a', hairStyle: 'czapka', top: '#2f3f5a', bottom: '#28344c', extra: 'wasy' } },
    { id: 'filip', name: tx('Filip', 'Filip'), bio: tx('Miał przesiadkę o 23:10. Wciąż na nią biegnie, chociaż pociąg też nie zdążył.', 'Had a connection at 11:10 p.m. Still running for it, though the train missed it too.'), nerve: 0.1, traits: ['panikarz'], phobias: ['halas', 'dotyk'], start: 'poczekalnia', haunts: ['poczekalnia', 'tunel', 'kasy', 'schowki'], look: { skin: '#f0c39b', hair: '#2f2622', hairStyle: 'krotkie', top: '#4c4a58', bottom: '#4c4a58', build: 'chudy', extra: 'krawat' } },
    { id: 'stefania', name: tx('Babcia Stefania', 'Granny Stefania'), bio: tx('Wzięła jedzenia na trzy dni. Peron drugi już nakarmiła, teraz idzie na czwarty.', 'Packed food for three days. Platform 2 has been fed, Platform 4 is next.'), nerve: 0.05, traits: ['dusza'], phobias: ['ciasnota', 'burza'], start: 'schowki', haunts: ['schowki', 'poczekalnia', 'bar'], look: { skin: '#eebf97', hair: '#d5d8e2', hairStyle: 'chustka', top: '#6a5a3e', bottom: '#4a4038', dress: true, build: 'gruby' } },
    { id: 'dyzurny', name: tx('Dyżurny ruchu Leszek', 'Leszek the Dispatcher'), bio: tx('Śpi przy pulpicie, bo nic nie jeździ. Nic nie jeździ, bo śpi przy pulpicie.', 'Asleep at the desk because nothing’s running. Nothing’s running because he’s asleep.'), nerve: 0.2, traits: ['spioch', 'sceptyk'], phobias: ['lustra'], start: 'nastawnia', haunts: ['nastawnia', 'noclegownia', 'poczekalnia'], look: { skin: '#dba27c', hair: '#8a8578', hairStyle: 'czapka', top: '#2c3a54', bottom: '#28344c', build: 'gruby' } },
    { id: 'soki', name: tx('Strażnik Radosław', 'Radosław the Railway Guard'), bio: tx('Pilnuje torów przed złodziejami. Dwa ukradli, kiedy pilnował trzeciego.', 'Guards the tracks from scrap thieves. They took two while he was watching the third.'), nerve: 0.35, traits: ['twardziel', 'sceptyk'], phobias: ['ciemnosc', 'zwierzeta'], start: 'tunel', haunts: ['tunel', 'schowki', 'bar', 'wieza'], look: { skin: '#e3ad86', hair: '#2b2230', hairStyle: 'krotkie', top: '#3a4636', bottom: '#2c3230', build: 'gruby' } },
    { id: 'zdzisia', name: tx('Barmanka Zdzisława', 'Zdzisława the Barmaid'), bio: tx('Pije z gośćmi, dopóki nie przyjedzie pociąg. Nie przyjechał od marca.', 'Drinks with the customers until their train comes in. It hasn’t come in since March.'), nerve: 0.1, traits: ['wstawiony'], phobias: ['woda', 'halas'], start: 'bar', haunts: ['bar', 'schowki', 'wieza'], look: { skin: '#f6d3b5', hair: '#b0803c', hairStyle: 'kok', top: '#7a3a44', bottom: '#443a4c', dress: true } },
    { id: 'emma', name: tx('Emma z Kanady', 'Emma from Canada'), bio: tx('Zwiedza z przewodnikiem. Opóźnienie wzięła za atrakcję i dała pięć gwiazdek.', 'Travelling by guidebook. Took the delay for a local attraction and gave it five stars.'), nerve: 0.05, traits: ['ciekawski'], phobias: ['zwierzeta', 'ciemnosc', 'dotyk'], start: 'poczekalnia', haunts: ['poczekalnia', 'bar', 'wieza', 'tunel', 'noclegownia'], look: { skin: '#f6d3b5', hair: '#9a5a34', hairStyle: 'kucyk', top: '#5a7a5e', bottom: '#4a4f5c' } },
    { id: 'czesio', name: tx('Pan Czesław z peronu drugiego', 'Mr Czesław of Platform 2'), bio: tx('Zna tu każdego. Duchom mówi dobry wieczór, a one trzymają mu miejsce na ławce.', 'Knows everyone here. Says good evening to the ghosts, and they save him a seat.'), nerve: 0.35, traits: [], phobias: ['zwierzeta', 'burza'], start: 'tunel', haunts: ['tunel', 'poczekalnia', 'schowki', 'wieza'], look: { skin: '#dba27c', hair: '#a9a59c', hairStyle: 'czapka', top: '#4d4a42', bottom: '#3b3834', extra: 'broda' } },
  ],
  seal: { room: 'wieza', x: 195, need: 85, hint: tx('W Wieży zegarowej wisi rozkład jazdy z 1987 i zegarek ostatniego punktualnego zawiadowcy. Demona nie więżą, trzymają za to grozę ze wszystkich opóźnień. Nastrasz tam kogoś porządnie, a będzie nasza.', 'A 1987 timetable and the watch of the last punctual stationmaster hang in the Clock Tower. They hold no demon, only the dread of every delay since. Give someone a proper fright up there and it’s ours.'), broke: tx('Zegarek stanął, rozkład się rozsypał. Cała groza z opóźnień dojechała do nas.', 'The watch has stopped and the timetable is dust. All that delayed dread has finally arrived.'), held: tx('Zegarek nadal chodzi. Ktoś tu jeszcze wierzy w rozkład.', 'The watch is still ticking. Someone here still believes in the timetable.') },
  slots: 5, night: 640, parHour: 5, startDread: 70, grit: 0.55,
};
