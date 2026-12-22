import { tx } from '../../i18n.ts';
import type { LevelDef } from '../types.ts';

export const telewizja: LevelDef = {
  id: 'telewizja',
  name: tx('Telewizja Ogólnopowiatowa', 'All-County Television'),
  place: tx('Kanał 96, zaraz za szumem', 'Channel 96, just past the static'),
  brief: [
    tx('Kanał 96, wróżka na żywo, cztery złote za minutę. Dzwonią żywi i martwi, tylko martwi mają lepszy zasięg.', 'Channel 96, a live fortune teller, four zlotys a minute. The living call and the dead call, but the dead get better reception.'),
    tx('Po budynku chodzi łowca duchów z miernikiem. Przy nim moce kosztują o połowę więcej, więc omijaj go albo złam pierwszego. Reszta i tak pomyśli, że to scenariusz.', 'A ghost hunter with a meter is roaming the building. Powers cost half as much again near him, so avoid him or break him first. Everyone else will think it’s in the script.'),
  ],
  outro: tx('To było najchętniej oglądane wydanie w historii stacji. Skargi przyszły tylko od żywych.', 'It was the most-watched episode in the station’s history. Only the living complained.'),
  ground: 0, floors: 4, roof: 'wlasny', facade: '#6f6a92',
  rooms: [
    { id: 'hol', name: tx('Hol gwiazd', 'Hall of stars'), floor: 0, x: 0, w: 280, wall: 'chaber', pattern: 'gwiazda', props: [{ kind: 'donica', x: 32 }, { kind: 'kanapa', x: 125 }, { kind: 'winda', x: 235 }] },
    { id: 'studio', name: tx('Studio A: wróżka na żywo', 'Studio A: live fortune teller'), floor: 0, x: 280, w: 480, wall: 'sliwka', pattern: 'gwiazda', props: [{ kind: 'kamera', x: 42 }, { kind: 'swiece', x: 110 }, { kind: 'kula', x: 190 }, { kind: 'kamera', x: 345 }, { kind: 'okno', x: 430, label: tx('Okno z dykty', 'Plywood window') }] },
    { id: 'montaz', name: tx('Montażownia', 'Edit suite'), floor: 0, x: 760, w: 240, wall: 'popiel', pattern: 'brak', props: [{ kind: 'monitory', x: 66 }, { kind: 'komputer', x: 182 }] },
    { id: 'rezyserka', name: tx('Reżyserka', 'Control room'), floor: 1, x: 0, w: 340, wall: 'wegiel', pattern: 'brak', props: [{ kind: 'konsola', x: 58, label: tx('Stół realizatora', 'Vision mixer') }, { kind: 'monitory', x: 180 }, { kind: 'gramofon', x: 290 }] },
    { id: 'garderoba', name: tx('Garderoba', 'Dressing room'), floor: 1, x: 340, w: 300, wall: 'roz', pattern: 'tulipan', props: [{ kind: 'toaletka', x: 54 }, { kind: 'manekin', x: 132 }, { kind: 'toaletka', x: 215 }] },
    { id: 'green', name: tx('Pokój dla gości', 'Green room'), floor: 1, x: 640, w: 360, wall: 'zielen', pattern: 'boazeria', props: [{ kind: 'kanapa', x: 64 }, { kind: 'lodowka', x: 160 }, { kind: 'stol', x: 258 }, { kind: 'lustro', x: 335 }] },
    { id: 'newsroom', name: tx('Redakcja', 'Newsroom'), floor: 2, x: 100, w: 400, wall: 'bahama', pattern: 'panele', props: [{ kind: 'komputer', x: 50 }, { kind: 'komputer', x: 150 }, { kind: 'ksero', x: 235 }, { kind: 'regal', x: 330 }] },
    { id: 'pogoda', name: tx('Studio pogody', 'Weather studio'), floor: 2, x: 500, w: 380, wall: 'mieta', pattern: 'brak', props: [{ kind: 'kamera', x: 42 }, { kind: 'telewizor', x: 140, label: tx('Mapa pogody', 'Weather map') }, { kind: 'akwarium', x: 240 }, { kind: 'okno', x: 330 }] },
    { id: 'nadajnik', name: tx('Nadajnik', 'Transmitter room'), floor: 3, x: 240, w: 400, wall: 'mur', pattern: 'blacha', props: [{ kind: 'aparatura', x: 50 }, { kind: 'bezpieczniki', x: 125 }, { kind: 'skrzynia', x: 205 }, { kind: 'aparatura', x: 350 }] },
  ],
  stairs: [
    { from: 'hol', to: 'rezyserka', x0: 200, x1: 110 },
    { from: 'studio', to: 'garderoba', x0: 560, x1: 460 },
    { from: 'montaz', to: 'green', x0: 880, x1: 780 },
    { from: 'rezyserka', to: 'newsroom', x0: 160, x1: 260 },
    { from: 'green', to: 'pogoda', x0: 700, x1: 800 },
    { from: 'newsroom', to: 'nadajnik', x0: 420, x1: 320 },
    { from: 'pogoda', to: 'nadajnik', x0: 520, x1: 600 },
  ],
  exits: ['L'],
  people: [
    { id: 'eteryda', name: tx('Wróżka Eteryda', 'Eteryda the Fortune Teller'), bio: tx('Zmyśla od osiemnastu lat. Dziś pierwszy raz coś jej podpowiada.', 'Has been making it up for eighteen years. Tonight something is giving her hints.'), nerve: 0.1, traits: ['sceptyk'], phobias: ['burza'], start: 'studio', haunts: ['studio', 'garderoba', 'green'], look: { skin: '#e6b48e', hair: '#2b1b2e', hairStyle: 'chustka', top: '#4f3a6a', bottom: '#4f3a6a', dress: true } },
    { id: 'blazej', name: tx('Prezenter Błażej', 'Błażej the Presenter'), bio: tx('Bez promptera nie wie, jak się nazywa. Nosi plakietkę.', 'Can’t remember his own name without the autocue. Wears a badge.'), nerve: 0.05, traits: ['panikarz'], phobias: ['halas'], start: 'studio', haunts: ['studio', 'garderoba', 'green', 'hol'], look: { skin: '#e8a878', hair: '#5a3a20', hairStyle: 'krotkie', top: '#39456a', bottom: '#2a2f45', extra: 'krawat' } },
    { id: 'monika', name: tx('Pogodynka Monika', 'Monika with the Weather'), bio: tx('Przez dziesięć lat zapowiadała burze. Nie przyszła żadna. Do dziś.', 'Has forecast storms for ten years. Not one turned up. Until tonight.'), nerve: 0.15, traits: [], phobias: ['burza'], start: 'pogoda', haunts: ['pogoda', 'garderoba', 'green'], look: { skin: '#f3cfae', hair: '#c9a25a', hairStyle: 'bob', top: '#7a4660', bottom: '#7a4660', dress: true } },
    { id: 'realizator', name: tx('Realizator Jacek', 'Jacek the Director'), bio: tx('Stacja trzyma się na nim i na taśmie klejącej. Umowę ma taśma.', 'The station is held together by him and duct tape. Only the tape has a contract.'), nerve: 0.2, traits: ['zlotaraczka'], phobias: ['halas', 'zwierzeta'], start: 'rezyserka', haunts: ['rezyserka', 'montaz', 'nadajnik', 'studio'], look: { skin: '#eebf97', hair: '#6a5a4a', hairStyle: 'krotkie', top: '#3f4a44', bottom: '#2f3338', extra: 'sluchawki' } },
    { id: 'iza', name: tx('Wizażystka Iza', 'Iza from Make-up'), bio: tx('Przypudruje każdego. Wczoraj przypudrowała kogoś, kogo nie było w lustrze.', 'Can powder anyone. Yesterday she powdered a guest who wasn’t in the mirror.'), nerve: 0.05, traits: ['dusza'], phobias: ['ciemnosc'], start: 'garderoba', haunts: ['garderoba', 'green', 'studio', 'hol'], look: { skin: '#8d5a3a', hair: '#1f1626', hairStyle: 'kok', top: '#8a6a72', bottom: '#3a3444' } },
    { id: 'ekspert', name: tx('Profesor Zaradny', 'Professor Zaradny'), bio: tx('Ekspert od wszystkiego. W zeszłym tygodniu od lawin i od zup.', 'An expert on everything. Last week it was avalanches and soup.'), nerve: 0.35, traits: ['twardziel', 'sceptyk'], phobias: ['woda'], start: 'green', haunts: ['green', 'studio', 'newsroom'], look: { skin: '#f0c7a6', hair: '#b4b2ac', hairStyle: 'krotkie', top: '#5b5347', bottom: '#3d382f', extra: 'broda' } },
    { id: 'kamerzysta', name: tx('Operator Grzegorz', 'Grzegorz on Camera'), bio: tx('Śpi na stojąco, z okiem w wizjerze. Wychodzą mu wtedy najlepsze ujęcia.', 'Sleeps standing up, eye to the viewfinder. Those are his best shots.'), nerve: 0.2, traits: ['spioch', 'wstawiony'], phobias: ['dotyk', 'burza'], start: 'pogoda', haunts: ['pogoda', 'studio', 'green', 'hol'], look: { skin: '#dba27c', hair: '#4a3626', hairStyle: 'krotkie', top: '#565a48', bottom: '#33363a', build: 'gruby' } },
    { id: 'goniec', name: tx('Goniec Kuba', 'Kuba the Runner'), bio: tx('Roznosi kawę, taśmy i plotki. Kawa dociera ostatnia.', 'Delivers coffee, tapes and gossip. The coffee arrives last.'), nerve: 0.1, traits: ['ciekawski'], phobias: ['zwierzeta'], start: 'newsroom', haunts: ['newsroom', 'hol', 'rezyserka', 'montaz', 'nadajnik'], look: { skin: '#f6d3b5', hair: '#a06a35', hairStyle: 'czapka', top: '#6a4a34', bottom: '#35405a', build: 'chudy' } },
    { id: 'lowcatv', name: tx('Łowca duchów Marek', 'Marek the Ghost Hunter'), bio: tx('Goni duchy zawodowo. Nie ustalił, co zrobi, jak dogoni.', 'Chases ghosts for a living. Never planned for catching one.'), nerve: 0.3, traits: ['lowca', 'sceptyk'], phobias: ['ciasnota'], start: 'hol', haunts: ['hol', 'newsroom', 'montaz', 'nadajnik'], look: { skin: '#e3ad86', hair: '#3b2a1e', hairStyle: 'czapka', top: '#3e4450', bottom: '#2c2f36', extra: 'aparat' } },
  ],
  seal: { room: 'nadajnik', x: 280, need: 90, hint: tx('Przy Nadajniku stoi statuetka „Złoty Pilot” z taśmą, której nikt nie odważył się puścić. Strasz obok, a taśma puści się sama.', 'In the Transmitter room stands a Golden Remote award with a tape nobody ever dared to air. Scare people nearby and it will air itself.'), broke: tx('Taśma poszła na żywo. Cały powiat śpi dziś przy zapalonym świetle, a groza jest twoja.', 'The tape went out live. The whole county is sleeping with the lights on, and the dread is yours.'), held: tx('Taśma nie poszła na antenę', 'The tape never aired') },
  slots: 5, night: 640, parHour: 5, startDread: 90, grit: 0.7,
};
