import { tx } from '../../i18n.ts';
import type { LevelDef } from '../types.ts';

export const mlyn: LevelDef = {
  id: 'mlyn',
  name: tx('Stary młyn', 'The Old Mill'),
  place: tx('Nad Czarną Strugą', 'On the Czarna Struga river'),
  brief: [
    tx('Podcast kryminalny „Zjawy i podatki” nagrywa u nas odcinek specjalny. Przywieźli mierniki duchów.', 'The true-crime podcast “Dread and Taxes” is recording a special here. They have brought ghost meters.'),
    tx('Przy miernikach wasze moce kosztują więcej. Wyciągaj ludzi po kolei albo najpierw przestrasz tych ze sprzętem.', 'Your powers cost more near a ghost meter. Lure people away one at a time, or start by scaring off the ones with the kit.'),
  ],
  outro: tx('Odcinek miał trzy miliony odsłon. Słychać na nim głównie bieganie.', 'The episode got three million plays. It’s mostly the sound of running.'),
  ground: 1, floors: 4, roof: 'mlyn', facade: '#7d6aa8',
  rooms: [
    { id: 'kolo', name: tx('Komora koła', 'Wheel chamber'), floor: 0, x: 0, w: 330, wall: 'mur', pattern: 'cegla', props: [{ kind: 'kolo', x: 110 }, { kind: 'klepisko', x: 255 }], unlit: true },
    { id: 'magazyn', name: tx('Magazyn', 'Storeroom'), floor: 0, x: 330, w: 330, wall: 'glina', pattern: 'deski', props: [{ kind: 'worki', x: 80 }, { kind: 'skrzynia', x: 240 }] },
    { id: 'mielenie', name: tx('Hala żaren', 'Grinding floor'), floor: 1, x: 0, w: 380, wall: 'szafran', pattern: 'deski', props: [{ kind: 'aparatura', x: 60 }, { kind: 'worki', x: 170 }, { kind: 'drzwi', x: 320 }] },
    { id: 'studio', name: tx('Studio nagrań', 'Recording studio'), floor: 1, x: 380, w: 360, wall: 'buraczek', pattern: 'pasiak', props: [{ kind: 'komputer', x: 80 }, { kind: 'stol', x: 215 }, { kind: 'okno', x: 312 }] },
    { id: 'baza', name: tx('Baza noclegowa', 'Sleeping quarters'), floor: 2, x: 60, w: 340, wall: 'zielen', pattern: 'zygzak', props: [{ kind: 'lezanka', x: 80 }, { kind: 'lezanka', x: 210 }, { kind: 'lustro', x: 300 }] },
    { id: 'mlynarz', name: tx('Izba młynarza', 'Miller’s room'), floor: 2, x: 400, w: 290, wall: 'chaber', pattern: 'tulipan', props: [{ kind: 'piec', x: 45 }, { kind: 'zegar', x: 110 }, { kind: 'umywalka', x: 245 }] },
    { id: 'kopula', name: tx('Pod skrzydłami', 'Under the sails'), floor: 3, x: 180, w: 390, wall: 'glina', pattern: 'deski', props: [{ kind: 'okno', x: 60 }, { kind: 'bezpieczniki', x: 220 }, { kind: 'szafa', x: 325 }] },
  ],
  stairs: [
    { from: 'magazyn', to: 'studio', x0: 480, x1: 400 },
    { from: 'kolo', to: 'mielenie', x0: 230, x1: 110 },
    { from: 'mielenie', to: 'baza', x0: 240, x1: 130 },
    { from: 'mlynarz', to: 'kopula', x0: 560, x1: 460 },
  ],
  exits: ['R'],
  people: [
    { id: 'marta', name: tx('Marta', 'Marta'), bio: tx('Prowadząca. Umie westchnąć tak, że podnosi się słuchalność.', 'The host. One sigh from her and the ratings go up.'), nerve: 0.2, traits: ['ciekawski'], phobias: ['ciasnota'], start: 'studio', haunts: ['studio', 'mielenie', 'mlynarz'], look: { skin: '#f3cfae', hair: '#1f1a2b', hairStyle: 'bob', top: '#c4234b', bottom: '#2a2f52', extra: 'sluchawki' } },
    { id: 'kuba', name: tx('Kuba', 'Kuba'), bio: tx('Współprowadzący. Przerywa w kluczowych momentach.', 'The co-host. Interrupts every crucial moment, usually with an advert.'), nerve: 0.1, traits: ['panikarz'], phobias: ['zwierzeta'], start: 'studio', haunts: ['studio', 'baza', 'magazyn'], look: { skin: '#f0c39b', hair: '#a85b2a', hairStyle: 'krotkie', top: '#1f8f7a', bottom: '#4a3b2c', extra: 'broda' } },
    { id: 'inzynier', name: tx('Inżynier Wrona', 'Engineer Wrona'), bio: tx('Zbudował miernik duchów z krótkofalówki i tarki do sera. Działa.', 'Built a ghost meter out of a walkie-talkie and a cheese grater. It works.'), nerve: 0.3, traits: ['lowca', 'sceptyk'], phobias: ['burza'], start: 'mielenie', haunts: ['mielenie', 'kopula', 'kolo'], look: { skin: '#e3ad86', hair: '#8f93a8', hairStyle: 'afro', top: '#f2a93b', bottom: '#33405e', extra: 'okulary' } },
    { id: 'magda', name: tx('Magda z miernikiem', 'Magda with the Meter'), bio: tx('Nosi sprzęt za Inżyniera i dwa razy szybciej go rozumie.', 'Carries the Engineer’s kit and understands it twice as fast as he does.'), nerve: 0.2, traits: ['lowca'], phobias: ['ciemnosc', 'dotyk'], start: 'mlynarz', haunts: ['mlynarz', 'baza', 'kopula'], look: { skin: '#8d5a3a', hair: '#1f1626', hairStyle: 'kucyk', top: '#98a5d6', bottom: '#5b4631' } },
    { id: 'medium', name: tx('Medium Rozalia', 'Rozalia the Medium'), bio: tx('Rozmawia ze zmarłymi. Z wami też spróbuje, i to jest jej błąd.', 'Talks to the dead. She will try talking to you too, and that’s her mistake.'), nerve: 0, traits: ['wstawiony'], phobias: ['lustra', 'woda'], start: 'baza', haunts: ['baza', 'mlynarz', 'kolo'], look: { skin: '#f6d3b5', hair: '#7b3fc2', hairStyle: 'chustka', top: '#7b3fc2', bottom: '#7b3fc2', dress: true } },
    { id: 'operator', name: tx('Operator Gienek', 'Gienek the Cameraman'), bio: tx('Filmuje wszystko z ręki. Ręka już się trzęsie.', 'Films everything handheld. The hand is already shaking.'), nerve: 0.1, traits: [], phobias: ['halas'], start: 'magazyn', haunts: ['magazyn', 'kolo', 'mielenie', 'studio'], look: { skin: '#dba27c', hair: '#3b2a1e', hairStyle: 'czapka', top: '#4b6a8f', bottom: '#2a2f52', build: 'gruby', extra: 'aparat' } },
    { id: 'stazysta', name: tx('Stażysta Olek', 'Olek the Intern'), bio: tx('Pierwszy dzień w pracy. Zapamięta.', 'First day on the job. He won’t forget it.'), nerve: 0, traits: ['spioch'], phobias: ['ciemnosc'], start: 'baza', haunts: ['baza', 'studio', 'magazyn'], look: { skin: '#f6d3b5', hair: '#e0b04a', hairStyle: 'krotkie', top: '#d9803a', bottom: '#3f73c9', build: 'chudy' } },
  ],
  seal: { room: 'kopula', x: 145, demon: 'planetnik', need: 85, hint: tx('Pod skrzydłami młyna wisi dzwon burzowy. Dzwonił na chmury, aż uwięził Płanetnika. Rozkołysze go tylko strach.', 'A storm bell hangs under the mill’s sails. It rang at the clouds until it trapped Płanetnik. Only fear can set it swinging.') },
  slots: 4, night: 520, parHour: 5, startDread: 50, grit: 0.78,
};
