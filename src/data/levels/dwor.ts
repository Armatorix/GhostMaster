import { tx } from '../../i18n.ts';
import type { LevelDef } from '../types.ts';

export const dwor: LevelDef = {
  id: 'dwor',
  name: tx('Dwór w Zaścianku Wielkim', 'Zaścianek Wielki Manor'),
  place: tx('Szlachta od 2009 roku', 'Nobility since 2009'),
  brief: [
    tx('Pan Ryszard kupił dwór, herb i czterystu przodków w jednym pakiecie. Dziś przyjęcie. Kontusze są z wypożyczalni, a karp z promocji.', 'Ryszard bought a manor, a coat of arms and four hundred ancestors as a bundle. Tonight he is throwing a party. The noble robes are rented and the carp was on offer.'),
    tx('Dopóki siedzą razem w salonie, każdy jest odważny jak husarz. Rozpędź ich po pokojach i bierz po jednym.', 'As long as they sit together in the drawing room, they are all as brave as hussars. Scatter them around the house and take them one by one.'),
  ],
  outro: tx('Dwór znów jest na sprzedaż. Duchy w cenie, przodkowie za dopłatą.', 'The manor is back on the market. Ghosts included, ancestors extra.'),
  ground: 1, floors: 3, roof: 'wlasny', facade: '#d8cfb6',
  rooms: [
    { id: 'loch', name: tx('Loch na dłużników', 'Debtors\' dungeon'), floor: 0, x: 140, w: 340, wall: 'mur', pattern: 'kamien', props: [{ kind: 'beczka', x: 40 }, { kind: 'krata', x: 125 }, { kind: 'trumna', x: 262 }], unlit: true },
    { id: 'kuchnia', name: tx('Kuchnia dworska', 'Manor kitchen'), floor: 0, x: 480, w: 320, wall: 'glina', pattern: 'kafle', props: [{ kind: 'piec', x: 45 }, { kind: 'kredens', x: 140 }, { kind: 'zlew', x: 245 }] },
    { id: 'sien', name: tx('Sień', 'Hall'), floor: 1, x: 0, w: 260, wall: 'zielen', pattern: 'lowicz', props: [{ kind: 'drzwi', x: 40 }, { kind: 'husaria', x: 125 }, { kind: 'wieniec', x: 212 }] },
    { id: 'salon', name: tx('Salon', 'Drawing room'), floor: 1, x: 260, w: 400, wall: 'buraczek', pattern: 'tulipan', props: [{ kind: 'kominek', x: 60 }, { kind: 'kanapa', x: 180 }, { kind: 'zegar', x: 268 }, { kind: 'okno', x: 340 }] },
    { id: 'biblioteka', name: tx('Biblioteka na metry', 'Books by the metre'), floor: 1, x: 660, w: 300, wall: 'orzech', pattern: 'boazeria', props: [{ kind: 'regal', x: 50 }, { kind: 'biurko', x: 152 }, { kind: 'gablota', x: 252 }] },
    { id: 'alkowa', name: tx('Alkowa', 'Bedchamber'), floor: 2, x: 100, w: 320, wall: 'roz', pattern: 'gwiazda', props: [{ kind: 'lozko', x: 72 }, { kind: 'toaletka', x: 190 }, { kind: 'okno', x: 280 }] },
    { id: 'galeria', name: tx('Galeria przodków', 'Gallery of ancestors'), floor: 2, x: 420, w: 440, wall: 'sliwka', pattern: 'tulipan', props: [{ kind: 'portret', x: 40 }, { kind: 'portret', x: 108 }, { kind: 'manekin', x: 170, label: tx('Manekin w kontuszu', 'Mannequin in a kontusz') }, { kind: 'portret', x: 330 }, { kind: 'skrzynia', x: 398 }] },
  ],
  stairs: [
    { from: 'loch', to: 'sien', x0: 232, x1: 152 },
    { from: 'kuchnia', to: 'salon', x0: 620, x1: 520 },
    { from: 'salon', to: 'alkowa', x0: 380, x1: 290 },
    { from: 'biblioteka', to: 'galeria', x0: 720, x1: 820 },
  ],
  exits: ['R'],
  people: [
    { id: 'jasniepan', name: tx('Jaśnie pan Ryszard', 'Lord Ryszard'), bio: tx('Kowal-Kowalski. Dorobił się na kostce brukowej, drugi człon dostał w rabacie.', 'Kowal-Kowalski. Made his money in paving slabs, got the second surname at a discount.'), nerve: 0.25, traits: [], phobias: ['halas'], start: 'salon', haunts: ['salon', 'sien', 'galeria', 'biblioteka'], look: { skin: '#e8a585', hair: '#4a3a30', hairStyle: 'krotkie', top: '#7a2f36', bottom: '#3a2c30', build: 'gruby', extra: 'wasy' } },
    { id: 'jasniepani', name: tx('Jaśnie pani Grażyna', 'Lady Grażyna'), bio: tx('Mdleje jak dama. Przedtem sprawdza, czy stoi za nią kanapa.', 'Swoons like a true lady, once she has checked there is a sofa behind her.'), nerve: 0.1, traits: ['panikarz'], phobias: ['zwierzeta'], start: 'salon', haunts: ['salon', 'alkowa', 'galeria'], look: { skin: '#f3cfae', hair: '#b58a4a', hairStyle: 'bob', top: '#4f5f7a', bottom: '#4f5f7a', dress: true } },
    { id: 'genealog', name: tx('Doktor Herbut', 'Dr Herbut'), bio: tx('Genealog. Znajdzie ci przodka pod Grunwaldem, a po stronie zwycięzców za dopłatą.', 'Genealogist. Finds you an ancestor at the Battle of Grunwald. Winning side costs extra.'), nerve: 0.1, traits: ['sceptyk'], phobias: ['dotyk'], start: 'biblioteka', haunts: ['biblioteka', 'galeria', 'salon'], look: { skin: '#f0cdb0', hair: '#8f8a86', hairStyle: 'krotkie', top: '#4c4438', bottom: '#35302c', build: 'chudy', extra: 'okulary' } },
    { id: 'szabla', name: tx('Sebastian', 'Sebastian'), bio: tx('Rekonstruktor. Szablą otwiera szampana, paczki i każdą rozmowę.', 'Re-enactor. Opens champagne, parcels and every conversation with a sabre.'), nerve: 0.25, traits: ['twardziel'], phobias: ['burza'], start: 'sien', haunts: ['sien', 'salon', 'loch', 'galeria'], look: { skin: '#e3ad86', hair: '#5a3a24', hairStyle: 'lysy', top: '#3f5a4a', bottom: '#6a2a30', extra: 'wasy' } },
    { id: 'portrecistka', name: tx('Malarka Lena', 'Lena the Painter'), bio: tx('Maluje przodków na zamówienie. Wszyscy mają twarz jej listonosza.', 'Paints ancestors to order. They all have her postman’s face.'), nerve: 0.05, traits: ['ciekawski'], phobias: ['ciemnosc'], start: 'galeria', haunts: ['galeria', 'biblioteka', 'alkowa'], look: { skin: '#c98d64', hair: '#2b1b1e', hairStyle: 'kok', top: '#8f8878', bottom: '#3c4252' } },
    { id: 'kamerdyner', name: tx('Kamerdyner Wiesław', 'Wiesław the Butler'), bio: tx('Do wczoraj magazynier. Gości przyjmuje za pokwitowaniem.', 'A warehouseman until yesterday. Checks guests for damage, then signs for them.'), nerve: 0.15, traits: ['zlotaraczka'], phobias: ['ciasnota'], start: 'kuchnia', haunts: ['kuchnia', 'salon', 'loch', 'sien'], look: { skin: '#eebf97', hair: '#6a6058', hairStyle: 'krotkie', top: '#2c2a30', bottom: '#1f1f26' } },
    { id: 'sasiad', name: tx('Sąsiad Zenobiusz', 'Zenobiusz from Next Door'), bio: tx('Ziemianin na dziesięciu arach. Połowę zajmuje altana.', 'Landed gentry. The land is a quarter of an acre, and half of that is shed.'), nerve: 0.15, traits: ['wstawiony'], phobias: ['woda'], start: 'salon', haunts: ['salon', 'loch', 'kuchnia', 'galeria'], look: { skin: '#e0a07e', hair: '#c7cad6', hairStyle: 'kapelusz', top: '#5a5f3e', bottom: '#40382c', build: 'gruby', extra: 'wasy' } },
    { id: 'dziedzic', name: tx('Dziedzic Oliwier', 'Oliwier the Heir'), bio: tx('Lat dwadzieścia. Od 2009 roku ma błękitną krew, przedtem miał zwykłą B Rh plus.', 'Twenty years old, blue-blooded since 2009. Before that he was just B positive.'), nerve: 0.05, traits: ['sceptyk'], phobias: ['dotyk', 'lustra'], start: 'alkowa', haunts: ['alkowa', 'galeria', 'biblioteka', 'salon'], look: { skin: '#f6d3b5', hair: '#7a5a3a', hairStyle: 'krotkie', top: '#4a4d5c', bottom: '#2a2f42', build: 'chudy', extra: 'sluchawki' } },
  ],
  seal: { room: 'galeria', x: 250, demon: 'boruta', need: 100, hint: tx('W galerii wisi portret trumienny kogoś, kogo nikt tu nie zna. Pod blachą siedzi Boruta, jedyny szlachcic w tym domu. Strach poluzuje gwoździe.', 'In the gallery hangs a coffin portrait of somebody no one here can name. Behind the tin sits Boruta, the only real nobleman in the house. Fear will work the nails loose.') },
  slots: 4, night: 560, parHour: 5, startDread: 50, grit: 0.58,
};
