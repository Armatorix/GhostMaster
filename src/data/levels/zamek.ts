import { tx } from '../../i18n.ts';
import type { LevelDef } from '../types.ts';

export const zamek: LevelDef = {
  id: 'zamek',
  name: tx('Zamek w Puszczy', 'The Castle in the Wild'),
  place: tx('W pozwoleniu: budynek gospodarczy', 'On the permit: farm outbuilding'),
  brief: [
    tx('W papierach stoi budynek gospodarczy. W puszczy stoi zamek, z wieżą, spa w fosie i Białą Damą na pół etatu.', 'The paperwork says farm outbuilding. The forest says castle, with a tower, a moat spa and a part-time White Lady.'),
    tx('Dziś nocują tu narzeczeni, nadzór budowlany i aktywistka z łańcuchem i dymiącą szałwią. Goście zapłacili za duchy, więc najpierw będą bić brawo. Strasz, aż przestaną.', 'Staying tonight: an engaged couple, a building inspector and an activist with a chain and a smoking bundle of sage. The guests have paid for ghosts, so at first they will applaud. Keep going until they stop.'),
  ],
  outro: tx('Puszcza odebrała zamek w jedną noc. Papierów nie trzeba było poprawiać. Zamku nigdy w nich nie było.', 'The forest took the castle back in a single night. The paperwork needed no changes. There was never a castle in it.'),
  ground: 1, floors: 4, roof: 'wlasny', facade: '#9b9384',
  rooms: [
    { id: 'lochy', name: tx('Lochy (atrakcja)', 'Dungeon (an attraction)'), floor: 0, x: 100, w: 360, wall: 'mur', pattern: 'kamien', props: [{ kind: 'krata', x: 55 }, { kind: 'krata', x: 160 }, { kind: 'trumna', x: 285 }], unlit: true },
    { id: 'spa', name: tx('Spa w fosie', 'Moat spa'), floor: 0, x: 460, w: 380, wall: 'seledyn', pattern: 'kafle', props: [{ kind: 'fontanna', x: 60, label: tx('Jacuzzi', 'Jacuzzi') }, { kind: 'lezanka', x: 180 }, { kind: 'aparatura', x: 285 }, { kind: 'donica', x: 348 }] },
    { id: 'brama', name: tx('Brama i recepcja', 'Gatehouse reception'), floor: 1, x: 0, w: 300, wall: 'popiel', pattern: 'kamien', props: [{ kind: 'drzwi', x: 38 }, { kind: 'husaria', x: 122, label: tx('Zbroja z tworzywa', 'Plastic armour') }, { kind: 'biurko', x: 225 }] },
    { id: 'rycerska', name: tx('Sala rycerska', 'Great hall'), floor: 1, x: 300, w: 460, wall: 'buraczek', pattern: 'kamien', props: [{ kind: 'kominek', x: 55 }, { kind: 'tron', x: 158 }, { kind: 'stol', x: 250 }, { kind: 'swiece', x: 335 }, { kind: 'portret', x: 400 }] },
    { id: 'kuchnia', name: tx('Kuchnia zamkowa', 'Castle kitchen'), floor: 1, x: 760, w: 260, wall: 'glina', pattern: 'cegla', props: [{ kind: 'kuchenka', x: 36 }, { kind: 'zlew', x: 108 }, { kind: 'kredens', x: 205 }] },
    { id: 'komnata', name: tx('Komnata prezydencka', 'Presidential chamber'), floor: 2, x: 100, w: 360, wall: 'sliwka', pattern: 'gwiazda', props: [{ kind: 'lozko', x: 66 }, { kind: 'toaletka', x: 185 }, { kind: 'okno', x: 285 }] },
    { id: 'kaplica', name: tx('Kaplica (sala konferencyjna)', 'Chapel (conference room)'), floor: 2, x: 460, w: 400, wall: 'mleko', pattern: 'gwiazda', props: [{ kind: 'oltarzyk', x: 50 }, { kind: 'fisharmonia', x: 150 }, { kind: 'lawka', x: 268 }, { kind: 'okno', x: 362 }] },
    { id: 'wieza', name: tx('Wieża widokowa', 'Lookout tower'), floor: 3, x: 160, w: 320, wall: 'mur', pattern: 'kamien', props: [{ kind: 'dzwon', x: 50 }, { kind: 'okno', x: 145 }, { kind: 'skrzynia', x: 235 }] },
    { id: 'dokumenty', name: tx('Pokój dokumentacji', 'Paperwork room'), floor: 3, x: 480, w: 320, wall: 'orzech', pattern: 'boazeria', props: [{ kind: 'kartoteka', x: 52 }, { kind: 'biurko', x: 252 }] },
  ],
  stairs: [
    { from: 'lochy', to: 'brama', x0: 240, x1: 140 },
    { from: 'spa', to: 'rycerska', x0: 560, x1: 660 },
    { from: 'spa', to: 'kuchnia', x0: 780, x1: 880 },
    { from: 'rycerska', to: 'komnata', x0: 440, x1: 340 },
    { from: 'kuchnia', to: 'kaplica', x0: 870, x1: 770 },
    { from: 'komnata', to: 'wieza', x0: 200, x1: 300 },
    { from: 'kaplica', to: 'dokumenty', x0: 600, x1: 700 },
  ],
  exits: ['R'],
  people: [
    { id: 'kasztelan', name: tx('Kasztelan Przemysław', 'Przemysław the Castellan'), bio: tx('Skończył hotelarstwo. O pelerynie nikt go nie uprzedził.', 'Has a degree in hotel management. Nobody mentioned the cape.'), nerve: 0.15, traits: ['panikarz'], phobias: ['dotyk'], start: 'brama', haunts: ['brama', 'rycerska', 'dokumenty', 'komnata'], look: { skin: '#f0c39b', hair: '#4a3424', hairStyle: 'krotkie', top: '#3c2f45', bottom: '#2a2a38', build: 'chudy' } },
    { id: 'bialadama', name: tx('Żaneta, Biała Dama', 'Żaneta, the White Lady'), bio: tx('Straszy zawodowo, od osiemnastej do drugiej. Konkurencji nie lubi.', 'Haunts professionally, six till two. Does not care for competition.'), nerve: 0.4, traits: ['twardziel'], phobias: ['lustra'], start: 'komnata', haunts: ['komnata', 'kaplica', 'lochy', 'wieza'], look: { skin: '#f3d8c4', hair: '#8a6a4a', hairStyle: 'welon', top: '#cfd0cc', bottom: '#cfd0cc', dress: true } },
    { id: 'rycerz', name: tx('Rycerz Krzysztof', 'Sir Krzysztof'), bio: tx('Zbroja z tworzywa, miecz z tworzywa. Miód pitny prawdziwy.', 'The armour is plastic. The sword is plastic. The mead is real.'), nerve: 0.25, traits: ['wstawiony'], phobias: ['ciasnota'], start: 'rycerska', haunts: ['rycerska', 'kuchnia', 'brama', 'lochy'], look: { skin: '#e8a585', hair: '#7a5232', hairStyle: 'krotkie', top: '#7d8288', bottom: '#4a4d54', build: 'gruby', extra: 'wasy' } },
    { id: 'norbert', name: tx('Inwestor Norbert', 'Norbert the Investor'), bio: tx('Twierdzi, że zamek był tu pierwszy, a puszczę dosadzili.', 'Insists the castle was here first and the forest was added later.'), nerve: 0.1, traits: ['sceptyk'], phobias: ['halas', 'ciasnota'], start: 'dokumenty', haunts: ['dokumenty', 'rycerska', 'spa', 'kaplica'], look: { skin: '#e6b48e', hair: '#3a2c22', hairStyle: 'krotkie', top: '#4a4438', bottom: '#2f3038', extra: 'broda' } },
    { id: 'nadzor', name: tx('Inspektor Eugeniusz', 'Eugeniusz, Building Inspector'), bio: tx('Szuka budynku gospodarczego. Zamek mu zasłania.', 'Looking for the farm outbuilding. The castle is in the way.'), nerve: 0.4, traits: ['twardziel', 'sceptyk'], phobias: ['zwierzeta'], start: 'brama', haunts: ['brama', 'lochy', 'wieza', 'dokumenty'], look: { skin: '#dba27c', hair: '#9a988f', hairStyle: 'czapka', top: '#6b6a44', bottom: '#3a3d42' } },
    { id: 'klaudia', name: tx('Narzeczona Klaudia', 'Klaudia, Bride-to-Be'), bio: tx('Chce zdjęcia z duchem. Z narzeczonym już ma.', 'Wants a photo with a ghost. Already has one with the fiancé.'), nerve: 0.1, traits: ['ciekawski'], phobias: ['woda', 'ciemnosc'], start: 'komnata', haunts: ['komnata', 'rycerska', 'wieza', 'kaplica'], look: { skin: '#f6d3b5', hair: '#6b3524', hairStyle: 'dlugie', top: '#8a4a5a', bottom: '#8a4a5a', dress: true } },
    { id: 'bartosz', name: tx('Narzeczony Bartosz', 'Bartosz, Groom-to-Be'), bio: tx('Boi się wszystkiego oprócz ślubu. Klaudia uważa to za dobry znak.', 'Afraid of everything except the wedding. Klaudia takes it as a good sign.'), nerve: 0.15, traits: [], phobias: ['ciemnosc', 'zwierzeta', 'halas', 'woda', 'dotyk'], start: 'komnata', haunts: ['komnata', 'kuchnia', 'spa'], look: { skin: '#f0cdb0', hair: '#a07848', hairStyle: 'krotkie', top: '#7f93a0', bottom: '#39425a', build: 'chudy' } },
    { id: 'jagoda', name: tx('Aktywistka Jagoda', 'Jagoda the Activist'), bio: tx('Okadza zamek szałwią od złej energii inwestora. Wam dostaje się rykoszetem.', 'Burns sage against the investor’s bad energy. You just happen to be downwind.'), nerve: 0.05, traits: ['dusza', 'egzorcysta'], phobias: ['zwierzeta'], start: 'kaplica', haunts: ['kaplica', 'kuchnia', 'brama', 'wieza'], look: { skin: '#eebf97', hair: '#7a5a3a', hairStyle: 'afro', top: '#4a5f3c', bottom: '#4a4034' } },
    { id: 'masazystka', name: tx('Masażystka Anna', 'Anna from the Spa'), bio: tx('Rozmasuje każde spięcie. Swoje odsypia na leżance.', 'Can massage away any tension. Sleeps off her own on the table.'), nerve: 0, traits: ['spioch', 'dusza'], phobias: ['dotyk', 'zwierzeta'], start: 'spa', haunts: ['spa', 'komnata', 'lochy'], look: { skin: '#c98d64', hair: '#2a1f22', hairStyle: 'kucyk', top: '#c9d2cc', bottom: '#8a9a94', extra: 'kitel' } },
  ],
  seal: { room: 'dokumenty', x: 152, need: 110, hint: tx('W Pokoju dokumentacji pozwolenie na budowę wisi na sztylecie z działu pamiątek. Pod czerwoną pieczęcią siedzi strach każdego, kto je podpisał. Strasz obok, aż pęknie.', 'In the Paperwork room the building permit is pinned up with a gift-shop dagger. Under its red seal sits the fear of everyone who signed it. Scare people nearby until it cracks.'), broke: tx('Pieczęć pękła. Zamek jest nielegalny, a groza twoja.', 'The seal has cracked. The castle is illegal, and the dread is yours.'), held: tx('Pozwolenie wciąż jest ważne', 'The permit is still valid') },
  slots: 5, night: 420, parHour: 5, startDread: 90, grit: 0.58,
};
