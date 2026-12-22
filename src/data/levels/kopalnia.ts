import { tx } from '../../i18n.ts';
import type { LevelDef } from '../types.ts';

export const kopalnia: LevelDef = {
  id: 'kopalnia',
  name: tx('Kopalnia „Święty Spokój”', 'The Holy Peace Coal Mine'),
  place: tx('Szyb Nadzieja, poziom minus 666', 'Hope Shaft, level minus 666'),
  brief: [
    tx('Jutro zamykają szyb. Dyrekcja zarządziła minutę ciszy i zamówiła orkiestrę dętą.', 'They close the shaft tomorrow. Management has ordered a minute’s silence and a brass band.'),
    tx('Skarbnik od stu lat pilnuje tu węgla i spokoju. Ludzie są twardzi, bo miękkich gruba nie trzyma. Zacznij od młodego.', 'Skarbnik has watched over the coal and the quiet here for a hundred years. The folk are tough, for the pit keeps no other kind. Start with the new lad.'),
  ],
  outro: tx('Fajrant. Na dole została sama cisza, i to na nadgodzinach.', 'Shift’s over. Nothing left down there but the quiet, and it’s on overtime.'),
  ground: 2, floors: 4, roof: 'wlasny', facade: '#9a4f3c',
  rooms: [
    { id: 'chodnik', name: tx('Chodnik', 'Gallery'), floor: 0, x: 80, w: 420, wall: 'wegiel', pattern: 'wegiel', props: [{ kind: 'wozek', x: 62 }, { kind: 'klepisko', x: 180, label: tx('Przodek', 'Coal face') }, { kind: 'worki', x: 268 }, { kind: 'wozek', x: 366 }], unlit: true },
    { id: 'komora', name: tx('Komora świętej Barbary', 'St Barbara\'s chamber'), floor: 0, x: 500, w: 340, wall: 'wegiel', pattern: 'wegiel', props: [{ kind: 'oltarzyk', x: 55, label: tx('Święta Barbara', 'St Barbara') }, { kind: 'beczka', x: 125 }, { kind: 'wozek', x: 280 }] },
    { id: 'podszybie', name: tx('Podszybie', 'Pit bottom'), floor: 1, x: 80, w: 400, wall: 'mur', pattern: 'kamien', props: [{ kind: 'szola', x: 65 }, { kind: 'lawka', x: 200 }, { kind: 'bezpieczniki', x: 310 }] },
    { id: 'warsztat', name: tx('Warsztat', 'Workshop'), floor: 1, x: 480, w: 360, wall: 'glina', pattern: 'cegla', props: [{ kind: 'stol', x: 65, label: tx('Stół ślusarski', 'Workbench') }, { kind: 'aparatura', x: 170 }, { kind: 'beczka', x: 240 }, { kind: 'regal', x: 312 }] },
    { id: 'cechownia', name: tx('Cechownia', 'Muster hall'), floor: 2, x: 0, w: 400, wall: 'bahama', pattern: 'cegla', props: [{ kind: 'oltarzyk', x: 55, label: tx('Ołtarz górniczy', 'Miners’ altar') }, { kind: 'zegar', x: 128 }, { kind: 'lawka', x: 220 }, { kind: 'drzwi', x: 350 }] },
    { id: 'lampownia', name: tx('Lampownia', 'Lamp room'), floor: 2, x: 400, w: 280, wall: 'seledyn', pattern: 'kafle', props: [{ kind: 'regal', x: 48, label: tx('Lampy górnicze', 'Miners’ lamps') }, { kind: 'okienko', x: 175 }] },
    { id: 'nadszybie', name: tx('Nadszybie', 'Pithead'), floor: 2, x: 680, w: 280, wall: 'popiel', pattern: 'blacha', props: [{ kind: 'szola', x: 65 }, { kind: 'konsola', x: 184, label: tx('Maszyna wyciągowa', 'Winding gear') }] },
    { id: 'laznia', name: tx('Łaźnia łańcuszkowa', 'Chain baths'), floor: 3, x: 0, w: 380, wall: 'mleko', pattern: 'kafle', props: [{ kind: 'lancuchy', x: 68 }, { kind: 'lancuchy', x: 200 }, { kind: 'umywalka', x: 320 }] },
    { id: 'dyrekcja', name: tx('Dyrekcja', 'Director\'s office'), floor: 3, x: 380, w: 320, wall: 'orzech', pattern: 'boazeria', props: [{ kind: 'biurko', x: 56 }, { kind: 'gablota', x: 156 }, { kind: 'makieta', x: 258, label: tx('Makieta hałdy', 'Model of the slag heap') }] },
    { id: 'orkiestra', name: tx('Sala orkiestry', 'Band room'), floor: 3, x: 700, w: 260, wall: 'zielen', pattern: 'pasiak', props: [{ kind: 'gramofon', x: 34 }, { kind: 'kanapa', x: 125 }, { kind: 'szafa', x: 220 }] },
  ],
  stairs: [
    { from: 'chodnik', to: 'podszybie', x0: 300, x1: 400 },
    { from: 'komora', to: 'warsztat', x0: 600, x1: 700 },
    { from: 'podszybie', to: 'cechownia', x0: 220, x1: 320 },
    { from: 'warsztat', to: 'nadszybie', x0: 722, x1: 802 },
    { from: 'cechownia', to: 'laznia', x0: 300, x1: 200 },
    { from: 'lampownia', to: 'dyrekcja', x0: 460, x1: 560 },
    { from: 'nadszybie', to: 'orkiestra', x0: 868, x1: 946 },
  ],
  exits: ['L'],
  people: [
    { id: 'sztygar', name: tx('Sztygar Alojzy', 'Alojzy the Foreman'), bio: tx('Zna na grubie każdą śrubę. Trzy mu zostały w kieszeni i nic nie godo.', 'Knows every bolt in this pit. Has three left over in his pocket and he’s saying nowt.'), nerve: 0.4, traits: ['zlotaraczka', 'sceptyk'], phobias: ['woda'], start: 'warsztat', haunts: ['warsztat', 'nadszybie', 'podszybie', 'komora'], look: { skin: '#e8b592', hair: '#8a8578', hairStyle: 'czapka', top: '#5a5a4a', bottom: '#3a3c44', extra: 'wasy' } },
    { id: 'gerard', name: tx('Przodowy Gerard', 'Gerard the Lead Miner'), bio: tx('Co szychtę zostawia Skarbnikowi sznitę ze smalcem. Wczoraj wróciła: brak ogórka.', 'Leaves Skarbnik bread and dripping every shift. Yesterday it came back: no gherkin.'), nerve: 0.45, traits: ['twardziel'], phobias: ['zwierzeta'], start: 'chodnik', haunts: ['chodnik', 'komora', 'podszybie', 'laznia'], look: { skin: '#dba27c', hair: '#3b2a1e', hairStyle: 'czapka', top: '#4a4d55', bottom: '#33363f', build: 'gruby' } },
    { id: 'rafi', name: tx('Młody Rafał', 'Young Rafał'), bio: tx('Pierwszy tydzień na dole. Hełm za duży, szyb za głęboki, synek w sam raz.', 'First week underground. Helmet’s too big, shaft’s too deep, lad’s just right.'), nerve: 0, traits: ['panikarz'], phobias: ['ciemnosc', 'halas'], start: 'podszybie', haunts: ['podszybie', 'chodnik', 'laznia', 'cechownia'], look: { skin: '#f2c9a4', hair: '#a8743c', hairStyle: 'czapka', top: '#5b5f68', bottom: '#3a3f4c', build: 'chudy' } },
    { id: 'truda', name: tx('Lampiarka Gertruda', 'Gertruda the Lamp Keeper'), bio: tx('Każdemu daje lampę, herbatę i burę. Bez bury nikt na dół nie zjedzie.', 'Hands out lamps, tea and tellings-off. Nobody goes down without all three.'), nerve: 0.05, traits: ['dusza'], phobias: ['ciemnosc'], start: 'lampownia', haunts: ['lampownia', 'cechownia', 'dyrekcja'], look: { skin: '#eebf97', hair: '#b9a894', hairStyle: 'chustka', top: '#5f6e64', bottom: '#474a56', dress: true, build: 'gruby' } },
    { id: 'dyrektorkop', name: tx('Dyrektor Mieczysław', 'Director Mieczysław'), bio: tx('Od dwudziestu lat kieruje kopalnią. Na dole był raz, palcem po makiecie.', 'Has run the mine for twenty years. Been down once, with a finger, on the scale model.'), nerve: 0.35, traits: ['sceptyk'], phobias: ['ciasnota'], start: 'dyrekcja', haunts: ['dyrekcja', 'lampownia', 'orkiestra', 'nadszybie'], look: { skin: '#f0c39b', hair: '#6b6560', hairStyle: 'czapka', top: '#3f3a4a', bottom: '#35313f', build: 'gruby', extra: 'krawat' } },
    { id: 'zyga', name: tx('Związkowiec Zygmunt', 'Zygmunt the Union Man'), bio: tx('Ma megafon i listę żądań. Was też by zapisał do związku, gdybyście ustali w miejscu.', 'Has a megaphone and a list of demands. He’d sign you up too, if you’d only stand still.'), nerve: 0.4, traits: ['twardziel', 'sceptyk'], phobias: ['dotyk'], start: 'cechownia', haunts: ['cechownia', 'dyrekcja', 'lampownia', 'laznia'], look: { skin: '#e3ad86', hair: '#5a4634', hairStyle: 'krotkie', top: '#a8742c', bottom: '#33405e', extra: 'broda' } },
    { id: 'ewald', name: tx('Trębacz Ewald', 'Ewald the Trumpeter'), bio: tx('Ma zagrać szybowi na pożegnanie. Ćwiczy cały tydzień i po cichu liczy na bis.', 'He’s to play the shaft’s farewell. Practised all week, quietly hoping for an encore.'), nerve: 0.15, traits: ['dusza'], phobias: ['lustra', 'ciemnosc'], start: 'orkiestra', haunts: ['orkiestra', 'nadszybie', 'laznia', 'cechownia'], look: { skin: '#f0cdb0', hair: '#c7cad6', hairStyle: 'czapka', top: '#24262e', bottom: '#24262e', build: 'chudy', extra: 'wasy' } },
    { id: 'marlena', name: tx('Przewodniczka Marlena', 'Marlena the Tour Guide'), bio: tx('Zmyśla turystom legendy o Skarbniku. Skarbnik ma do nich uwagi.', 'Makes up legends about Skarbnik for the tourists. Skarbnik has notes.'), nerve: 0.15, traits: ['ciekawski'], phobias: ['ciasnota', 'zwierzeta', 'ciemnosc'], start: 'nadszybie', haunts: ['nadszybie', 'komora', 'warsztat', 'cechownia', 'chodnik'], look: { skin: '#f6d3b5', hair: '#7a3a2a', hairStyle: 'kucyk', top: '#4f6a6e', bottom: '#3f4454' } },
  ],
  seal: { room: 'komora', x: 195, demon: 'skarbnik', need: 80, hint: tx('W Komorze świętej Barbary kilof przybił do skały karbidkę i pióro z górniczego czaka. Trzymają Skarbnika. Nastrasz tam kogoś porządnie, a stary wróci na szychtę.', 'In St Barbara’s Chamber, a pickaxe pins a carbide lamp and a parade-hat plume to the rock. They’re holding Skarbnik. Give someone a proper fright down there and the old man’s back on shift.') },
  slots: 5, night: 660, parHour: 5, startDread: 80, grit: 0.51,
};
