import { tx } from '../../i18n.ts';
import type { LevelDef } from '../types.ts';

export const sanatorium: LevelDef = {
  id: 'sanatorium',
  name: tx('Sanatorium „Jutrzenka”', 'Jutrzenka Sanatorium'),
  place: tx('Zdrój Górny, pawilon III', 'Zdrój Górny Spa, Pavilion III'),
  brief: [
    tx('Kuracjusze przyjechali leczyć nerwy. Trudno o lepszą okazję.', 'The guests are here to have their nerves treated. We’ll never get a better opening.'),
    tx('Uważaj na siostrę Bonifację. Tropi aktywne demony i okadza ich siedliska. Wypędzony demon wraca dopiero po chwili. Przestrasz ją w trakcie okadzania, a przerwie.', 'Watch out for Sister Bonifacja. She tracks down active demons and smokes out their haunts with incense. A banished demon needs a while to come back. Scare her mid-ritual and she’ll break off.'),
  ],
  outro: tx('Kuracjusze przebiegli dwanaście kilometrów. Lekarz mówi, że to najlepsze wyniki od lat.', 'The guests ran twelve kilometres. The doctor says it’s the best set of results in years.'),
  ground: 0, floors: 4, roof: 'dachowka', facade: '#3f7f86',
  rooms: [
    { id: 'recepcja', name: tx('Recepcja', 'Reception'), floor: 0, x: 0, w: 300, wall: 'buraczek', pattern: 'pasiak', props: [{ kind: 'biurko', x: 110 }, { kind: 'donica', x: 245 }] },
    { id: 'pijalnia', name: tx('Pijalnia wód', 'Pump room'), floor: 0, x: 300, w: 380, wall: 'chaber', pattern: 'kafle', props: [{ kind: 'fontanna', x: 90 }, { kind: 'stol', x: 230 }, { kind: 'okno', x: 330 }] },
    { id: 'borowina', name: tx('Borowina', 'Mud baths'), floor: 0, x: 680, w: 320, wall: 'glina', pattern: 'kafle', props: [{ kind: 'wanna', x: 75 }, { kind: 'klepisko', x: 235 }] },
    { id: 'gabinet', name: tx('Gabinet', 'Treatment room'), floor: 1, x: 0, w: 280, wall: 'mieta', pattern: 'kropki', props: [{ kind: 'aparatura', x: 50 }, { kind: 'lezanka', x: 180 }] },
    { id: 'swietlica', name: tx('Świetlica', 'Day room'), floor: 1, x: 280, w: 420, wall: 'szafran', pattern: 'tulipan', props: [{ kind: 'telewizor', x: 60 }, { kind: 'kanapa', x: 180 }, { kind: 'zegar', x: 275 }, { kind: 'regal', x: 360 }] },
    { id: 'inhalacje', name: tx('Inhalacje', 'Inhalation room'), floor: 1, x: 700, w: 300, wall: 'zielen', pattern: 'listek', props: [{ kind: 'umywalka', x: 45 }, { kind: 'lustro', x: 110 }, { kind: 'aparatura', x: 225 }] },
    { id: 'pok11', name: tx('Pokój 11', 'Room 11'), floor: 2, x: 0, w: 320, wall: 'roz', pattern: 'kropki', props: [{ kind: 'lozko', x: 80 }, { kind: 'okno', x: 200 }, { kind: 'donica', x: 280 }] },
    { id: 'pok12', name: tx('Pokój 12', 'Room 12'), floor: 2, x: 320, w: 340, wall: 'sliwka', pattern: 'zygzak', props: [{ kind: 'szafa', x: 55 }, { kind: 'lozko', x: 240 }] },
    { id: 'pok13', name: tx('Pokój 13', 'Room 13'), floor: 2, x: 660, w: 340, wall: 'chaber', pattern: 'gwiazda', props: [{ kind: 'lozko', x: 85 }, { kind: 'lustro', x: 185 }, { kind: 'umywalka', x: 290 }] },
    { id: 'kaplica', name: tx('Kaplica', 'Chapel'), floor: 3, x: 140, w: 340, wall: 'buraczek', pattern: 'gwiazda', props: [{ kind: 'swiece', x: 50 }, { kind: 'okno', x: 140 }, { kind: 'skrzynia', x: 275 }] },
    { id: 'archiwum', name: tx('Archiwum', 'Archive'), floor: 3, x: 480, w: 380, wall: 'mur', pattern: 'deski', props: [{ kind: 'regal', x: 60 }, { kind: 'regal', x: 150 }, { kind: 'drzwi', x: 320 }] },
  ],
  stairs: [
    { from: 'recepcja', to: 'gabinet', x0: 190, x1: 90 },
    { from: 'borowina', to: 'inhalacje', x0: 840, x1: 860 },
    { from: 'swietlica', to: 'pok12', x0: 600, x1: 440 },
    { from: 'pok11', to: 'kaplica', x0: 150, x1: 350 },
    { from: 'pok13', to: 'archiwum', x0: 890, x1: 710 },
  ],
  exits: ['L'],
  people: [
    { id: 'bonifacja', name: tx('Siostra Bonifacja', 'Sister Bonifacja'), bio: tx('Kadzidło, sól i stanowczy głos. Zna was z imienia.', 'Incense, salt and a firm voice. She knows you all by name.'), nerve: 0.35, traits: ['egzorcysta', 'twardziel'], phobias: ['zwierzeta'], start: 'kaplica', haunts: ['kaplica', 'recepcja', 'swietlica'], look: { skin: '#f0cdb0', hair: '#272b56', hairStyle: 'chustka', top: '#eef1fb', bottom: '#eef1fb', dress: true, extra: 'stula' } },
    { id: 'doktor', name: tx('Doktor Kulik', 'Doctor Kulik'), bio: tx('Na wszystko przepisuje spacer. Dziś zaleci sprint.', 'Prescribes a walk for everything. Tonight he’ll recommend a sprint.'), nerve: 0.25, traits: ['sceptyk'], phobias: ['dotyk'], start: 'gabinet', haunts: ['gabinet', 'inhalacje', 'borowina'], look: { skin: '#e3ad86', hair: '#5a3a24', hairStyle: 'lysy', top: '#f5f7ff', bottom: '#4b5a7a', extra: 'kitel' } },
    { id: 'recepcjonistka', name: tx('Pani Grażyna', 'Mrs Grażyna'), bio: tx('Recepcja. Śniadanie było do dziewiątej i koniec dyskusji.', 'Front desk. Breakfast ended at nine and so did this conversation.'), nerve: 0.2, traits: ['twardziel'], phobias: ['woda'], start: 'recepcja', haunts: ['recepcja', 'pijalnia', 'swietlica'], look: { skin: '#f3cfae', hair: '#e0b04a', hairStyle: 'bob', top: '#c4234b', bottom: '#5b2540', dress: true, build: 'gruby' } },
    { id: 'pulkownik', name: tx('Pułkownik w st. spocz.', 'The Colonel (Ret.)'), bio: tx('Nie bał się niczego od 1968. Tak twierdzi.', 'Hasn’t been afraid of anything since 1968. So he says.'), nerve: 0.35, traits: ['twardziel'], phobias: ['burza', 'ciemnosc'], start: 'swietlica', haunts: ['swietlica', 'pok12', 'pijalnia'], look: { skin: '#e8b592', hair: '#dfe3ee', hairStyle: 'krotkie', top: '#4f6b3a', bottom: '#3a4a2c', extra: 'wasy' } },
    { id: 'wandzia', name: tx('Pani Wandzia', 'Mrs Wandzia'), bio: tx('Trzeci turnus z rzędu. Przyjeżdża na tańce.', 'Third stay in a row. She’s here for the dancing.'), nerve: 0.05, traits: ['dusza'], phobias: ['ciasnota'], start: 'swietlica', haunts: ['swietlica', 'pok11', 'inhalacje', 'pijalnia'], look: { skin: '#f6d3b5', hair: '#e2557f', hairStyle: 'kok', top: '#4a78d6', bottom: '#4a78d6', dress: true, build: 'gruby' } },
    { id: 'jerzy', name: tx('Pan Jerzy', 'Mr Jerzy'), bio: tx('Przyjechał na tańce, bo przyjechała pani Wandzia.', 'He’s here for the dancing because Mrs Wandzia is.'), nerve: 0.05, traits: ['spioch'], phobias: ['lustra'], start: 'pok12', haunts: ['pok12', 'swietlica', 'borowina'], look: { skin: '#f0c7a6', hair: '#c7cad6', hairStyle: 'kapelusz', top: '#b98330', bottom: '#5b4631', build: 'chudy' } },
    { id: 'poetka', name: tx('Poetka Lidia', 'Lidia the Poet'), bio: tx('Czeka na natchnienie. Nawiedzenie też przyjmie.', 'Waiting for a spirit to move her. Any spirit will do.'), nerve: 0, traits: ['panikarz', 'ciekawski'], phobias: ['halas'], start: 'pok13', haunts: ['pok13', 'archiwum', 'inhalacje'], look: { skin: '#f3cfae', hair: '#2b1b2e', hairStyle: 'dlugie', top: '#7b3fc2', bottom: '#46246f', dress: true } },
    { id: 'konserwator', name: tx('Konserwator Rysiek', 'Rysiek the Handyman'), bio: tx('Naprawia wszystko taśmą. Ma dużo taśmy.', 'Fixes everything with tape. Has a lot of tape.'), nerve: 0.15, traits: ['zlotaraczka'], phobias: ['dotyk', 'zwierzeta'], start: 'borowina', haunts: ['borowina', 'archiwum', 'gabinet', 'pok13'], look: { skin: '#dba27c', hair: '#3b2a1e', hairStyle: 'czapka', top: '#d9803a', bottom: '#33405e', build: 'gruby' } },
  ],
  seal: { room: 'archiwum', x: 235, demon: 'strzyga', need: 80, hint: tx('W Archiwum leży teczka „Pacjentka z dwoma sercami”, przybita do półki srebrnym gwoździem. Strzyga chce ją odzyskać.', 'A file marked “Patient with two hearts” lies in the Archive, nailed to the shelf with a silver nail. Strzyga wants it back.') },
  slots: 4, night: 600, parHour: 5, startDread: 50, grit: 0.73,
};
