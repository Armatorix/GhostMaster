import { tx } from '../../i18n.ts';
import type { LevelDef } from '../types.ts';

export const smazalnia: LevelDef = {
  id: 'smazalnia',
  name: tx('Smażalnia „U Posejdona”', 'Poseidon’s Fish Fry & Rooms'),
  place: tx('Trzysta metrów od morza, w poziomie', 'Three hundred metres from the sea, as the crow walks'),
  brief: [
    tx('Szczyt sezonu nad Bałtykiem. Morze jest za darmo, więc pani Danuta dolicza je do rachunku. Ryba przyleciała samolotem, a o czwartej rano parawany rozstawiają się same.', 'High season on the Baltic. The sea is free, so Mrs Danuta adds it to the bill. The fish came by plane, and at four in the morning the windbreaks put themselves up.'),
    tx('Na razie najstraszniejszy jest tu cennik. Poszerz ofertę, ale szybko, bo noce w sezonie są krótkie.', 'So far, the scariest thing here is the price list. Broaden the menu, and be quick: summer nights are short.'),
  ],
  outro: tx('Goście uciekli plażą. Pani Danuta biegła za nimi z terminalem, a za panią Danutą biegło morze.', 'The guests fled along the beach. Mrs Danuta ran after them with the card machine, and the sea ran after Mrs Danuta.'),
  ground: 0, floors: 3, roof: 'wlasny', facade: '#4f9aa8',
  rooms: [
    { id: 'smaz', name: tx('Smażalnia', 'Fish fry'), floor: 0, x: 0, w: 440, wall: 'chaber', pattern: 'panele', props: [{ kind: 'frytownica', x: 55 }, { kind: 'lada', x: 175 }, { kind: 'stol', x: 305 }, { kind: 'lodowka', x: 405 }] },
    { id: 'taras', name: tx('Taras z widokiem na parking', 'Terrace with a car park view'), floor: 0, x: 440, w: 320, wall: 'bahama', pattern: 'deski', props: [{ kind: 'parawan', x: 72 }, { kind: 'grill', x: 184 }, { kind: 'flaming', x: 272 }] },
    { id: 'wc', name: tx('Toaleta (5 zł)', 'Toilet (5 zł)'), floor: 0, x: 760, w: 180, wall: 'seledyn', pattern: 'kafle', props: [{ kind: 'umywalka', x: 30 }, { kind: 'lustro', x: 85 }, { kind: 'drzwi', x: 145 }] },
    { id: 'pok1', name: tx('Pokój z widokiem', 'Room with a view'), floor: 1, x: 0, w: 320, wall: 'roz', pattern: 'panele', props: [{ kind: 'lozko', x: 66 }, { kind: 'telewizor', x: 175 }, { kind: 'okno', x: 270 }] },
    { id: 'pok2', name: tx('Pokój rodzinny (2 osoby)', 'Family room (sleeps 2)'), floor: 1, x: 320, w: 320, wall: 'szafran', pattern: 'boazeria', props: [{ kind: 'wersalka', x: 66 }, { kind: 'lozko', x: 192 }, { kind: 'lustro', x: 286 }] },
    { id: 'recepcja', name: tx('Recepcja i pamiątki', 'Reception and souvenirs'), floor: 1, x: 640, w: 300, wall: 'mieta', pattern: 'pasiak', props: [{ kind: 'biurko', x: 56 }, { kind: 'gablota', x: 152, label: tx('Pamiątki znad morza', 'Seaside souvenirs') }, { kind: 'akwarium', x: 245 }] },
    { id: 'papa', name: tx('Kwatera pod papą', 'Room under the tar roof'), floor: 2, x: 160, w: 320, wall: 'mleko', pattern: 'deski', props: [{ kind: 'lezanka', x: 60 }, { kind: 'lezanka', x: 180 }, { kind: 'donica', x: 280, label: tx('Sztuczna palma', 'Plastic palm') }] },
    { id: 'sklad', name: tx('Skład parawanów', 'Windbreak depot'), floor: 2, x: 480, w: 280, wall: 'popiel', pattern: 'deski', props: [{ kind: 'parawan', x: 70 }, { kind: 'flaming', x: 232 }] },
  ],
  stairs: [
    { from: 'smaz', to: 'pok1', x0: 380, x1: 280 },
    { from: 'taras', to: 'pok2', x0: 500, x1: 600 },
    { from: 'wc', to: 'recepcja', x0: 800, x1: 900 },
    { from: 'pok1', to: 'papa', x0: 192, x1: 272 },
    { from: 'recepcja', to: 'sklad', x0: 732, x1: 652 },
  ],
  exits: ['R'],
  people: [
    { id: 'danuta', name: tx('Pani Danuta', 'Mrs Danuta'), bio: tx('Liczy za widok, za brak widoku i za pytanie o widok.', 'Charges for the view, for no view, and for asking about the view.'), nerve: 0.3, traits: ['twardziel', 'sceptyk'], phobias: ['burza'], start: 'recepcja', haunts: ['recepcja', 'smaz', 'pok1', 'taras'], look: { skin: '#e6b48e', hair: '#c9a559', hairStyle: 'bob', top: '#8f2f3c', bottom: '#2b2630' } },
    { id: 'krystian', name: tx('Smażący Krystian', 'Krystian the Fryer'), bio: tx('Z olejem jest na ty. Pracują razem od 2009 roku.', 'On first-name terms with the oil. They have worked together since 2009.'), nerve: 0, traits: ['zlotaraczka'], phobias: ['ciemnosc'], start: 'smaz', haunts: ['smaz', 'sklad', 'wc'], look: { skin: '#eebf97', hair: '#4a3626', hairStyle: 'czapka', top: '#dcd8ca', bottom: '#46506a', build: 'chudy' } },
    { id: 'andrzej', name: tx('Pan Andrzej z parawanem', 'Mr Andrzej, Windbreak Owner'), bio: tx('Rozstawił parawan o czwartej rano. Teraz pilnuje go przed morzem.', 'Put up his windbreak at four in the morning. Now he is guarding it from the sea.'), nerve: 0.25, traits: ['panikarz'], phobias: ['ciasnota', 'halas'], start: 'taras', haunts: ['taras', 'sklad', 'pok2', 'smaz'], look: { skin: '#e59f7c', hair: '#8a7a66', hairStyle: 'czapka', top: '#b9a878', bottom: '#5c6a4c', build: 'gruby' } },
    { id: 'beata', name: tx('Pani Beata', 'Mrs Beata'), bio: tx('Przyjechała po jod i spokój. Jod był w cenie.', 'Came for the sea air and some quiet. The air was included.'), nerve: 0.1, traits: ['ciekawski'], phobias: ['dotyk'], start: 'pok2', haunts: ['pok2', 'taras', 'recepcja', 'wc'], look: { skin: '#f0c7a6', hair: '#7a4a2a', hairStyle: 'kapelusz', top: '#b5654a', bottom: '#b5654a', dress: true } },
    { id: 'ratownik', name: tx('Ratownik Dawid', 'Dawid the Lifeguard'), bio: tx('Zna osiem sposobów ratowania tonących. Wszystkie z brzegu.', 'Knows eight ways to save a drowning man. All of them from dry land.'), nerve: 0.15, traits: [], phobias: ['woda'], start: 'papa', haunts: ['papa', 'taras', 'wc', 'sklad'], look: { skin: '#c98d64', hair: '#d2ad62', hairStyle: 'krotkie', top: '#a5332b', bottom: '#7c241f' } },
    { id: 'wychowawczyni', name: tx('Wychowawczyni Agnieszka', 'Agnieszka, Camp Leader'), bio: tx('Kolonia się skończyła, a ona dalej liczy. Zawsze wychodzi jeden za dużo.', 'Camp is over, but she still counts heads. There is always one too many.'), nerve: 0.1, traits: ['dusza'], phobias: ['burza'], start: 'pok1', haunts: ['pok1', 'pok2', 'recepcja', 'papa'], look: { skin: '#f3cfae', hair: '#6b3a24', hairStyle: 'kucyk', top: '#3e6f63', bottom: '#2f3a4a' } },
    { id: 'mors', name: tx('Mors Roman', 'Roman the Ice Swimmer'), bio: tx('W przeręblu siedzi trzy minuty. Opowiada o tym trzy godziny.', 'Sits in an ice hole for three minutes. Talks about it for three hours.'), nerve: 0.35, traits: ['twardziel', 'wstawiony'], phobias: ['zwierzeta'], start: 'wc', haunts: ['wc', 'taras', 'smaz', 'pok1'], look: { skin: '#e39a80', hair: '#c7cad6', hairStyle: 'czapka', top: '#6f6480', bottom: '#6f6480', build: 'gruby', extra: 'broda' } },
    { id: 'kukurydza', name: tx('Tadeusz od kukurydzy', 'Tadeusz the Corn Man'), bio: tx('Od świtu krzyczy na plaży „kukurydza!”. Wczoraj coś z wydm odkrzyknęło.', 'Shouts “Corn!” along the beach from dawn. Yesterday the dunes shouted back.'), nerve: 0.2, traits: ['spioch'], phobias: ['dotyk', 'burza'], start: 'papa', haunts: ['papa', 'taras', 'smaz', 'recepcja'], look: { skin: '#a8683f', hair: '#8f8878', hairStyle: 'kapelusz', top: '#c2a14c', bottom: '#6b5a3e', extra: 'wasy' } },
  ],
  seal: { room: 'sklad', x: 152, need: 80, hint: tx('W Składzie parawanów wisi w ramie Pierwszy Paragon Grozy. Wsiąkł w niego strach wszystkich, którzy go czytali. Strasz obok, a odda co do grosza.', 'The First Receipt of Dread hangs framed in the Windbreak depot. It has soaked up the fear of everyone who ever read it. Scare people nearby and it will pay out in full.'), broke: tx('Paragon rozwinął się aż do morza. Cała groza jest twoja, z VAT-em.', 'The receipt unrolled all the way to the sea. The dread is all yours, VAT included.'), held: tx('Paragon wciąż wisi w ramie', 'The receipt is still in its frame') },
  slots: 5, night: 420, parHour: 5, startDread: 100, grit: 0.71,
};
