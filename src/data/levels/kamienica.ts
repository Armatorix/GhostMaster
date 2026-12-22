import { tx } from '../../i18n.ts';
import type { LevelDef } from '../types.ts';

export const kamienica: LevelDef = {
  id: 'kamienica',
  name: tx('Kamienica, klatka B', 'Tenement, Staircase B'),
  place: tx('Ulica Krzywa 13', '13 Crooked Street'),
  brief: [
    tx('Wspólnota mieszkaniowa przegłosowała „usunięcie dziwnych odgłosów z części wspólnych”. Jednogłośnie.', 'The residents’ association has voted to “remove unexplained noises from the common areas”. Unanimously.'),
    tx('Te odgłosy to byliśmy my. Składam wniosek o ponowne głosowanie, tym razem przy pustej sali.', 'We are the unexplained noises. I move that we hold the vote again, this time in an empty room.'),
  ],
  outro: tx('Wspólnota zebrała się na chodniku i przyjęła uchwałę o ucieczce.', 'The association reconvened on the pavement and carried the motion to run.'),
  ground: 0, floors: 4, roof: 'mansarda', facade: '#a5405a',
  rooms: [
    { id: 'brama', name: tx('Brama', 'Gateway'), floor: 0, x: 0, w: 240, wall: 'mur', pattern: 'brak', props: [{ kind: 'bezpieczniki', x: 60 }, { kind: 'drzwi', x: 170 }] },
    { id: 'dozorca', name: tx('Dozorca', 'Caretaker’s flat'), floor: 0, x: 240, w: 300, wall: 'zielen', pattern: 'zygzak', props: [{ kind: 'kuchenka', x: 45 }, { kind: 'kanapa', x: 215 }] },
    { id: 'zaklad', name: tx('Krawiec', 'Tailor’s shop'), floor: 0, x: 540, w: 320, wall: 'szafran', pattern: 'pasiak', props: [{ kind: 'manekin', x: 50 }, { kind: 'lustro', x: 135 }, { kind: 'szafa', x: 255 }] },
    { id: 'salon', name: tx('Salon profesorowej', 'Widow’s parlour'), floor: 1, x: 0, w: 400, wall: 'buraczek', pattern: 'tulipan', props: [{ kind: 'zegar', x: 40 }, { kind: 'kominek', x: 145 }, { kind: 'donica', x: 330 }] },
    { id: 'lazienka1', name: tx('Łazienka', 'Bathroom'), floor: 1, x: 400, w: 190, wall: 'chaber', pattern: 'kafle', props: [{ kind: 'wanna', x: 75 }, { kind: 'umywalka', x: 158 }] },
    { id: 'sypialnia', name: tx('Sypialnia', 'Bedroom'), floor: 1, x: 590, w: 270, wall: 'roz', pattern: 'kropki', props: [{ kind: 'lozko', x: 80 }, { kind: 'okno', x: 200 }] },
    { id: 'studencka', name: tx('Kuchnia studentów', 'Student kitchen'), floor: 2, x: 0, w: 300, wall: 'mieta', pattern: 'kafle', props: [{ kind: 'lodowka', x: 40 }, { kind: 'zlew', x: 115 }, { kind: 'stol', x: 225 }] },
    { id: 'pokojs', name: tx('Pokój studentów', 'Student room'), floor: 2, x: 300, w: 300, wall: 'chaber', pattern: 'gwiazda', props: [{ kind: 'komputer', x: 60 }, { kind: 'lezanka', x: 190 }] },
    { id: 'pustostan', name: tx('Pustostan', 'Vacant flat'), floor: 2, x: 600, w: 260, wall: 'sliwka', pattern: 'listek', props: [{ kind: 'skrzynia', x: 55 }, { kind: 'okno', x: 200 }] },
    { id: 'strych', name: tx('Suszarnia', 'Drying loft'), floor: 3, x: 130, w: 330, wall: 'glina', pattern: 'deski', props: [{ kind: 'szafa', x: 60 }, { kind: 'beczka', x: 240 }] },
    { id: 'strych2', name: tx('Komórka', 'Box room'), floor: 3, x: 460, w: 270, wall: 'glina', pattern: 'deski', props: [{ kind: 'lustro', x: 60 }, { kind: 'worki', x: 205 }], unlit: true },
  ],
  stairs: [
    { from: 'brama', to: 'salon', x0: 90, x1: 210 },
    { from: 'dozorca', to: 'salon', x0: 350, x1: 270 },
    { from: 'salon', to: 'studencka', x0: 290, x1: 180 },
    { from: 'sypialnia', to: 'pustostan', x0: 740, x1: 690 },
    { from: 'pokojs', to: 'strych', x0: 400, x1: 300 },
  ],
  exits: ['L'],
  people: [
    { id: 'profesorowa', name: tx('Profesorowa', 'The Professor’s Widow'), bio: tx('Przeżyła trzy przewodniczące wspólnoty. Dosłownie nie wiadomo jak.', 'Has outlived three chairwomen of the association. Nobody knows how, and nobody asks twice.'), nerve: 0.25, traits: ['sceptyk'], phobias: ['lustra'], start: 'salon', haunts: ['salon', 'sypialnia', 'lazienka1'], look: { skin: '#f0cdb0', hair: '#dfe3ee', hairStyle: 'kok', top: '#5b3f8c', bottom: '#5b3f8c', dress: true, extra: 'okulary' } },
    { id: 'dozorca', name: tx('Pan Mietek', 'Mr Mietek'), bio: tx('Dozorca. Ma klucze do wszystkiego, także do cudzych piwnic.', 'The caretaker. Has keys to everything, including cellars that aren’t his.'), nerve: 0.2, traits: ['zlotaraczka', 'ciekawski'], phobias: ['ciasnota'], start: 'dozorca', haunts: ['dozorca', 'brama', 'strych', 'zaklad'], look: { skin: '#dba27c', hair: '#6b5a4a', hairStyle: 'czapka', top: '#4b6a8f', bottom: '#33405e', build: 'gruby', extra: 'wasy' } },
    { id: 'krawiec', name: tx('Krawiec Leon', 'Leon the Tailor'), bio: tx('Rozmawia z manekinem. Manekin jeszcze nie odpowiada.', 'Talks to his mannequin. The mannequin hasn’t answered yet.'), nerve: 0.05, traits: ['wstawiony'], phobias: ['dotyk'], start: 'zaklad', haunts: ['zaklad', 'dozorca', 'brama'], look: { skin: '#f3cfae', hair: '#2b2230', hairStyle: 'lysy', top: '#e9e4f2', bottom: '#7a2c4a', build: 'chudy', extra: 'broda' } },
    { id: 'bartek', name: tx('Bartek', 'Bartek'), bio: tx('Student. Zmywa raz na semestr.', 'Student. Does the washing-up once a term.'), nerve: 0.1, traits: ['spioch'], phobias: ['zwierzeta'], start: 'pokojs', haunts: ['pokojs', 'studencka', 'strych'], look: { skin: '#f2c9a4', hair: '#3a8f5d', hairStyle: 'irokez', top: '#d1362f', bottom: '#2a2f52' } },
    { id: 'hania', name: tx('Hania', 'Hania'), bio: tx('Uczy się do sesji. Panika to jej stan domyślny.', 'Revising for finals. Panic is her default setting.'), nerve: 0, traits: ['panikarz'], phobias: ['halas', 'ciemnosc'], start: 'studencka', haunts: ['studencka', 'pokojs', 'lazienka1', 'pustostan'], look: { skin: '#eebf97', hair: '#231a35', hairStyle: 'dlugie', top: '#f2a93b', bottom: '#3f73c9', extra: 'sluchawki' } },
    { id: 'agent', name: tx('Agent Sylwek', 'Sylwek the Estate Agent'), bio: tx('Pokazuje pustostan klientom. Klientów nie ma, ale on ćwiczy.', 'Shows the vacant flat to buyers. There are no buyers, but he likes to rehearse.'), nerve: 0.15, traits: ['dusza'], phobias: ['woda'], start: 'pustostan', haunts: ['pustostan', 'sypialnia', 'salon', 'strych2'], look: { skin: '#f0c39b', hair: '#1f1a2b', hairStyle: 'krotkie', top: '#2a3a7a', bottom: '#2a3a7a', extra: 'krawat' } },
  ],
  seal: { room: 'strych', x: 220, demon: 'zmora', need: 80, hint: tx('Na strychu, w Suszarni, wisi poświęcona zasuszona ryba. Trzyma pod sobą Zmorę. Ktoś musi się tam porządnie przestraszyć.', 'A blessed dried fish hangs up in the Drying Loft. It’s holding Zmora down. Somebody needs a proper fright up there.') },
  slots: 3, night: 480, parHour: 5, startDread: 45, grit: 0.72,
};
