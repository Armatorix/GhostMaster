import { tx } from '../../i18n.ts';
import type { LevelDef } from '../types.ts';

export const osiedle: LevelDef = {
  id: 'osiedle',
  name: tx('Zielony Zakątek Residence', 'Green Nook Residence'),
  place: tx('Osiedle strzeżone, las w nazwie', 'Gated estate, forest included in the name'),
  brief: [
    tx('Osiedle nazwano na cześć lasu, który pod nie wycięto. Zostały po nim tuja na wspólnym tarasie i szyszka w logo.', 'The estate is named after the forest they felled to build it. All that remains of it is a thuja on the shared terrace and a pine cone in the logo.'),
    tx('Pod tują zakopano Leszego. Połowa mieszkańców śpi, a śpiący boją się najmocniej. Przewodnicząca Ilona nie boi się nikogo, ale w bloku każdy boi się zalania.', 'They buried Leszy under the thuja. Half the residents are asleep, and sleepers scare hardest. Ilona, the chair, fears nobody, but everyone in a block of flats fears a leak.'),
  ],
  outro: tx('Mieszkańcy wyprowadzili się w jedną noc. Rano w hali garażowej rosły trzy brzozy, każda na miejscu z abonamentem.', 'The residents moved out overnight. By morning three birches stood in the car park, each in a reserved space.'),
  ground: 1, floors: 4, roof: 'wlasny', facade: '#d9dcd6',
  rooms: [
    { id: 'garaz', name: tx('Hala garażowa', 'Underground car park'), floor: 0, x: 0, w: 460, wall: 'popiel', pattern: 'brak', props: [{ kind: 'skrytki', x: 70 }, { kind: 'bezpieczniki', x: 165 }, { kind: 'worki', x: 250 }, { kind: 'skrzynia', x: 345 }] },
    { id: 'komorka', name: tx('Komórka lokatorska (osobno płatna)', 'Storage unit (sold separately)'), floor: 0, x: 460, w: 340, wall: 'mur', pattern: 'blacha', props: [{ kind: 'regal', x: 48 }, { kind: 'sloiki', x: 142 }, { kind: 'krata', x: 250 }], unlit: true },
    { id: 'ochrona', name: tx('Portiernia', 'Security desk'), floor: 1, x: 0, w: 240, wall: 'chaber', pattern: 'brak', props: [{ kind: 'monitory', x: 66 }, { kind: 'lezanka', x: 182 }] },
    { id: 'mikro', name: tx('Mikrokawalerka 11 m²', 'Micro-studio, 11 m²'), floor: 1, x: 240, w: 190, wall: 'mleko', pattern: 'panele', props: [{ kind: 'lozko', x: 62 }, { kind: 'kuchenka', x: 155 }] },
    { id: 'inwest', name: tx('Apartament inwestycyjny', 'Investment apartment'), floor: 1, x: 430, w: 370, wall: 'popiel', pattern: 'kropki', props: [{ kind: 'kanapa', x: 62 }, { kind: 'zlew', x: 170 }, { kind: 'lustro', x: 240 }, { kind: 'lodowka', x: 310 }] },
    { id: 'salon', name: tx('Salon do zdjęć', 'Lounge for photos'), floor: 2, x: 0, w: 380, wall: 'roz', pattern: 'panele', props: [{ kind: 'kanapa', x: 62 }, { kind: 'okno', x: 165 }, { kind: 'kamera', x: 240 }, { kind: 'donica', x: 330 }] },
    { id: 'lazienka', name: tx('Łazienka z oknem na sąsiada', 'Bathroom with a view of the neighbour'), floor: 2, x: 380, w: 180, wall: 'seledyn', pattern: 'kafle', props: [{ kind: 'wanna', x: 58 }, { kind: 'lustro', x: 145 }] },
    { id: 'wiertarka', name: tx('Mieszkanie Grzegorza', 'Grzegorz’s flat'), floor: 2, x: 560, w: 240, wall: 'bahama', pattern: 'brak', props: [{ kind: 'stol', x: 62, label: tx('Stół z wiertarkami', 'Table of drills') }, { kind: 'szafa', x: 185 }] },
    { id: 'taras', name: tx('Taras wspólny (rezerwacja)', 'Shared terrace (booking only)'), floor: 3, x: 100, w: 320, wall: 'zielen', pattern: 'deski', props: [{ kind: 'grill', x: 48 }, { kind: 'donica', x: 125, label: tx('Tuja', 'Thuja') }, { kind: 'donica', x: 262, label: tx('Tuja', 'Thuja') }] },
    { id: 'antresola', name: tx('Antresola, 1,4 m wysokości', 'Mezzanine, 1.4 m headroom'), floor: 3, x: 420, w: 280, wall: 'mleko', pattern: 'panele', props: [{ kind: 'lozko', x: 66 }, { kind: 'okno', x: 160 }, { kind: 'komputer', x: 237 }] },
  ],
  stairs: [
    { from: 'garaz', to: 'ochrona', x0: 228, x1: 148 },
    { from: 'komorka', to: 'inwest', x0: 600, x1: 700 },
    { from: 'mikro', to: 'salon', x0: 368, x1: 288 },
    { from: 'inwest', to: 'wiertarka', x0: 610, x1: 700 },
    { from: 'salon', to: 'taras', x0: 300, x1: 200 },
    { from: 'wiertarka', to: 'antresola', x0: 652, x1: 572 },
  ],
  exits: ['L'],
  people: [
    { id: 'stasiu', name: tx('Ochroniarz pan Stanisław', 'Mr Stanisław, Security'), bio: tx('Ma dwanaście kamer i jedną parę oczu. Zwykle zamkniętą.', 'Has twelve cameras and one pair of eyes. Usually closed.'), nerve: 0.05, traits: ['spioch'], phobias: ['halas'], start: 'ochrona', haunts: ['ochrona', 'garaz', 'mikro'], look: { skin: '#e3ad86', hair: '#b9bcc9', hairStyle: 'czapka', top: '#343f55', bottom: '#232a3c', build: 'gruby', extra: 'wasy' } },
    { id: 'ilona', name: tx('Przewodnicząca Ilona', 'Ilona, Chair of the Board'), bio: tx('Napisała regulamin ciszy na 214 punktów. Czyta go sąsiadom na głos.', 'Wrote a 214-point noise policy. Reads it to the neighbours, out loud.'), nerve: 0.6, traits: ['twardziel', 'sceptyk'], phobias: ['woda'], start: 'inwest', haunts: ['inwest', 'ochrona', 'taras', 'salon'], look: { skin: '#f0cdb0', hair: '#5b2a22', hairStyle: 'bob', top: '#6a3444', bottom: '#33303c' } },
    { id: 'wiktoria', name: tx('Influencerka Wiktoria', 'Wiktoria the Influencer'), bio: tx('Ma sto tysięcy obserwujących. Jeden nigdy nie mruga.', 'Has a hundred thousand followers. One of them never blinks.'), nerve: 0, traits: ['panikarz'], phobias: ['lustra'], start: 'salon', haunts: ['salon', 'lazienka', 'taras', 'antresola'], look: { skin: '#f6d3b5', hair: '#d9b877', hairStyle: 'dlugie', top: '#b98a94', bottom: '#b98a94', dress: true } },
    { id: 'flipper', name: tx('Flipper Kamil', 'Kamil the Flipper'), bio: tx('Ma siedem mieszkań na kredyt. Śpi w ósmym, u mamy.', 'Owns seven mortgaged flats. Sleeps in an eighth, his mum’s.'), nerve: 0.05, traits: ['sceptyk'], phobias: ['ciasnota'], start: 'inwest', haunts: ['inwest', 'mikro', 'salon', 'garaz'], look: { skin: '#f0c39b', hair: '#4a3424', hairStyle: 'krotkie', top: '#4d5a72', bottom: '#2a2f42', build: 'chudy' } },
    { id: 'grzegorz', name: tx('Grzegorz z wiertarką', 'Grzegorz with the Drill'), bio: tx('Wierci od czterech lat. Nikt nie widział, żeby coś powiesił.', 'Has been drilling for four years. Nobody has ever seen him hang anything.'), nerve: 0.4, traits: ['zlotaraczka', 'twardziel'], phobias: ['ciasnota'], start: 'wiertarka', haunts: ['wiertarka', 'komorka', 'antresola', 'garaz'], look: { skin: '#dba27c', hair: '#6b5a48', hairStyle: 'krotkie', top: '#59653f', bottom: '#3a3a34' } },
    { id: 'michal', name: tx('Michał spod czwórki', 'Michał from No. 4'), bio: tx('Nie wyspał się od trzech lat. Zgłosił już śmieciarkę, ptaki i ciszę.', 'Three years short on sleep. Has reported the bin lorry, the birds and the silence.'), nerve: 0.05, traits: ['spioch'], phobias: ['halas'], start: 'antresola', haunts: ['antresola', 'wiertarka', 'lazienka', 'salon'], look: { skin: '#eebf97', hair: '#3b2a1e', hairStyle: 'krotkie', top: '#5a6478', bottom: '#33384a', extra: 'broda' } },
    { id: 'julka', name: tx('Julia z jedenastu metrów', 'Julia in 11 m²'), bio: tx('Z łóżka sięga do kuchenki i do drzwi. Czasem coś sięga do niej.', 'From her bed she can reach the stove and the door. Sometimes something reaches back.'), nerve: 0, traits: ['dusza', 'spioch'], phobias: ['dotyk'], start: 'mikro', haunts: ['mikro', 'ochrona', 'komorka', 'taras'], look: { skin: '#8d5a3a', hair: '#2b1b2e', hairStyle: 'kucyk', top: '#a8763a', bottom: '#3d4258' } },
    { id: 'ryszard', name: tx('Pan Ryszard od kartek', 'Mr Ryszard, Author of Notes'), bio: tx('Wiesza na klatce kartki do sąsiadów. Coś zaczęło mu odpisywać mchem.', 'Leaves notes for the neighbours. Something has started replying in moss.'), nerve: 0.05, traits: ['ciekawski'], phobias: ['ciemnosc'], start: 'ochrona', haunts: ['ochrona', 'inwest', 'wiertarka', 'komorka'], look: { skin: '#e8b592', hair: '#a9aab2', hairStyle: 'czapka', top: '#6b5f48', bottom: '#3f3a34', extra: 'okulary' } },
    { id: 'sandra', name: tx('Behawiorystka Sandra', 'Sandra the Dog Behaviourist'), bio: tx('Rozumie każdego psa na osiedlu. Dlatego chce się wyprowadzić.', 'Understands every dog on the estate. That is why she wants to move.'), nerve: 0.05, traits: [], phobias: ['burza'], start: 'taras', haunts: ['taras', 'salon', 'garaz', 'lazienka'], look: { skin: '#c98d64', hair: '#7c3f34', hairStyle: 'chustka', top: '#4f6a55', bottom: '#4a4034' } },
  ],
  seal: { room: 'taras', x: 195, demon: 'leszy', need: 70, hint: tx('Na Tarasie wspólnym stoi pień z plakietką „drzewo nr 1, do wycinki”. Blaszka wrosła w drewno i trzyma pod tują Leszego. Puści tylko ze strachu.', 'On the Shared terrace stands a stump tagged “tree no. 1, to be felled”. The tag has grown into the wood and pins Leszy down under the thuja. Only fear will prise it off.') },
  slots: 5, night: 460, parHour: 5, startDread: 90, grit: 0.79,
};
