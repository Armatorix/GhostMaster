import { tx } from '../../i18n.ts';
import type { LevelDef } from '../types.ts';

export const deweloper: LevelDef = {
  id: 'deweloper',
  name: tx('Apartamenty „Nowy Las”', 'New Forest Apartments'),
  place: tx('Tam, gdzie był las', 'Where the forest used to be'),
  brief: [
    tx('Na wsi, w bloku i nad morzem: wszędzie ten sam podpis. To prezes Boguś zasypał staw Utopca, wyciął las Leszego i postawił apartamenty na kurhanie.', 'In the village, in the tower block, by the sea: always the same signature. It was Chairman Boguś who filled in Utopiec’s pond, felled Leszy’s forest and built his apartments on a burial mound.'),
    tx('Dziś świętuje sprzedaż ostatniego mieszkania. Ma egzorcystę na fakturę i miernik duchów w leasingu. Ty masz całe Licho. Nie wracajcie, dopóki nie zgaśnie ostatnie okno.', 'Tonight he is celebrating the sale of the last flat. He has an exorcist on invoice and a ghost meter on lease. You have everything that ever lived under a bed. Don’t come back until the last window goes dark.'),
  ],
  outro: tx('Prezes oddał działkę za złotówkę i nie czekał na resztę. Staw się napełnia, przez asfalt przebijają się sosny, a Leszy zna już każdą po imieniu. Tej nocy Licho pierwszy raz zasnęło.', 'The chairman sold the land for one zloty and didn’t wait for change. The pond is filling up, pines are breaking through the asphalt, and Leszy has already named every one. That night, for the first time, Licho slept.'),
  ground: 0, floors: 4, roof: 'plaski', facade: '#4b5796',
  rooms: [
    { id: 'lobby', name: tx('Lobby', 'Lobby'), floor: 0, x: 0, w: 360, wall: 'chaber', pattern: 'gwiazda', props: [{ kind: 'fontanna', x: 90 }, { kind: 'biurko', x: 220 }, { kind: 'donica', x: 320 }] },
    { id: 'wzorcowy', name: tx('Mieszkanie wzorcowe', 'Show flat'), floor: 0, x: 360, w: 380, wall: 'roz', pattern: 'kropki', props: [{ kind: 'lozko', x: 85 }, { kind: 'lustro', x: 190 }, { kind: 'kuchenka', x: 260 }, { kind: 'zlew', x: 330 }] },
    { id: 'garaz', name: tx('Rozdzielnia', 'Switch room'), floor: 0, x: 740, w: 300, wall: 'mur', pattern: 'cegla', props: [{ kind: 'bezpieczniki', x: 45 }, { kind: 'worki', x: 135 }, { kind: 'drzwi', x: 245 }] },
    { id: 'sprzedaz', name: tx('Biuro sprzedaży', 'Sales office'), floor: 1, x: 0, w: 380, wall: 'mieta', pattern: 'zygzak', props: [{ kind: 'makieta', x: 95 }, { kind: 'ksero', x: 235 }, { kind: 'okno', x: 330 }] },
    { id: 'open', name: tx('Open space', 'Open-plan office'), floor: 1, x: 380, w: 400, wall: 'szafran', pattern: 'pasiak', props: [{ kind: 'komputer', x: 60 }, { kind: 'komputer', x: 165 }, { kind: 'regal', x: 340 }] },
    { id: 'socjalny', name: tx('Kuchnia firmowa', 'Office kitchen'), floor: 1, x: 780, w: 260, wall: 'zielen', pattern: 'kafle', props: [{ kind: 'lodowka', x: 40 }, { kind: 'zlew', x: 115 }, { kind: 'donica', x: 215 }] },
    { id: 'konferencja', name: tx('Sala konferencyjna', 'Conference room'), floor: 2, x: 0, w: 420, wall: 'sliwka', pattern: 'gwiazda', props: [{ kind: 'telewizor', x: 60 }, { kind: 'stol', x: 190 }, { kind: 'gablota', x: 345 }] },
    { id: 'relaks', name: tx('Strefa relaksu', 'Chill-out zone'), floor: 2, x: 420, w: 340, wall: 'zielen', pattern: 'listek', props: [{ kind: 'kanapa', x: 85 }, { kind: 'akwarium', x: 200 }, { kind: 'donica', x: 300 }] },
    { id: 'serwery', name: tx('Serwerownia', 'Server room'), floor: 2, x: 760, w: 280, wall: 'mur', pattern: 'kafle', props: [{ kind: 'aparatura', x: 50 }, { kind: 'aparatura', x: 130 }, { kind: 'winda', x: 230 }] },
    { id: 'gabinet', name: tx('Gabinet prezesa', 'Chairman’s office'), floor: 3, x: 180, w: 420, wall: 'buraczek', pattern: 'tulipan', props: [{ kind: 'kominek', x: 75 }, { kind: 'biurko', x: 200 }, { kind: 'zegar', x: 285 }, { kind: 'okno', x: 370 }] },
    { id: 'lazienka', name: tx('Łazienka prezesa', 'Chairman’s bathroom'), floor: 3, x: 600, w: 280, wall: 'chaber', pattern: 'kafle', props: [{ kind: 'wanna', x: 80 }, { kind: 'lustro', x: 170 }, { kind: 'umywalka', x: 240 }] },
  ],
  stairs: [
    { from: 'lobby', to: 'sprzedaz', x0: 180, x1: 290 },
    { from: 'garaz', to: 'socjalny', x0: 820, x1: 940 },
    { from: 'open', to: 'relaks', x0: 640, x1: 560 },
    { from: 'konferencja', to: 'gabinet', x0: 280, x1: 320 },
    { from: 'serwery', to: 'lazienka', x0: 900, x1: 810 },
  ],
  exits: ['L'],
  people: [
    { id: 'prezes', name: tx('Prezes Boguś', 'Chairman Boguś'), bio: tx('Wierzy tylko w metry kwadratowe.', 'Believes in nothing but square metres.'), nerve: 0.4, traits: ['twardziel', 'sceptyk'], phobias: ['woda', 'zwierzeta'], start: 'gabinet', haunts: ['gabinet', 'lazienka', 'konferencja'], look: { skin: '#eab08c', hair: '#8a5a2e', hairStyle: 'lysy', top: '#2b2f55', bottom: '#2b2f55', build: 'gruby', extra: 'krawat' } },
    { id: 'egzorcysta', name: tx('Egzorcysta na fakturę', 'Exorcist on Invoice'), bio: tx('Netto osiemset, brutto wypędzone.', 'Eight hundred plus VAT. The VAT is harder to cast out.'), nerve: 0, traits: ['egzorcysta'], phobias: ['ciasnota', 'halas'], start: 'lobby', haunts: ['lobby', 'open', 'konferencja'], look: { skin: '#f0cdb0', hair: '#1f1a2b', hairStyle: 'kapelusz', top: '#23264a', bottom: '#23264a', dress: true, build: 'chudy', extra: 'stula' } },
    { id: 'ochroniarz', name: tx('Ochroniarz Tytus', 'Tytus the Guard'), bio: tx('Pilnuje szlabanu. Szlaban pilnuje jego.', 'Watches the barrier. The barrier watches him.'), nerve: 0.05, traits: ['twardziel', 'spioch'], phobias: ['woda'], start: 'lobby', haunts: ['lobby', 'garaz', 'wzorcowy'], look: { skin: '#8d5a3a', hair: '#1f1626', hairStyle: 'czapka', top: '#33405e', bottom: '#222a44', build: 'gruby' } },
    { id: 'handlowiec', name: tx('Handlowiec Kamil', 'Kamil from Sales'), bio: tx('„To nie jest pęknięcie, to światło skośne”.', '“That’s not a crack, that’s a feature wall.”'), nerve: 0.05, traits: ['dusza'], phobias: ['woda'], start: 'sprzedaz', haunts: ['sprzedaz', 'wzorcowy', 'open'], look: { skin: '#f0c39b', hair: '#e0b04a', hairStyle: 'krotkie', top: '#3f73c9', bottom: '#2a2f52', extra: 'krawat' } },
    { id: 'klientka', name: tx('Klientka Beata', 'Beata the Buyer'), bio: tx('Wzięła kredyt na trzydzieści lat. Straszniej już nie będzie, myśli.', 'Took out a thirty-year mortgage. Thinks the scary part is over.'), nerve: 0.1, traits: ['ciekawski'], phobias: ['lustra'], start: 'wzorcowy', haunts: ['wzorcowy', 'sprzedaz', 'lobby'], look: { skin: '#f6d3b5', hair: '#7a4a2a', hairStyle: 'dlugie', top: '#e2557f', bottom: '#7a2c4a', dress: true } },
    { id: 'it', name: tx('Administrator Seba', 'Seba the Sysadmin'), bio: tx('Założył w serwerowni czujnik ruchu. Serwery się ruszają.', 'Put a motion sensor in the server room. The servers have been moving.'), nerve: 0.35, traits: ['lowca', 'zlotaraczka'], phobias: ['ciemnosc'], start: 'serwery', haunts: ['serwery', 'open', 'socjalny'], look: { skin: '#f3cfae', hair: '#3b2a1e', hairStyle: 'kucyk', top: '#2f8f63', bottom: '#33405e', extra: 'broda' } },
    { id: 'hr', name: tx('Pani Dorota z HR', 'Dorota from HR'), bio: tx('Ma prezentację o radzeniu sobie ze stresem. Slajd pierwszy: oddychaj.', 'Has a presentation on coping with stress. Slide one: breathe.'), nerve: 0.2, traits: ['dusza'], phobias: ['lustra', 'woda'], start: 'relaks', haunts: ['relaks', 'socjalny', 'konferencja'], look: { skin: '#c98d64', hair: '#1f1a2b', hairStyle: 'bob', top: '#f2a93b', bottom: '#5b2540', dress: true } },
    { id: 'asystent', name: tx('Asystent Ksawery', 'Ksawery the Assistant'), bio: tx('Nosi prezesowi kawę. Zapamiętuje, ile słodzi.', 'Brings the chairman his coffee. Keeps a record of the sugars.'), nerve: 0, traits: ['panikarz'], phobias: ['zwierzeta'], start: 'gabinet', haunts: ['gabinet', 'socjalny', 'konferencja', 'relaks'], look: { skin: '#f6d3b5', hair: '#a85b2a', hairStyle: 'krotkie', top: '#98a5d6', bottom: '#3b4272', build: 'chudy', extra: 'okulary' } },
    { id: 'grafik', name: tx('Graficzka Zosia', 'Zosia the Designer'), bio: tx('Dorysowała na wizualizacji drzewa, których już nie ma.', 'Draws trees for the brochure. The originals are no longer available.'), nerve: 0.4, traits: [], phobias: ['ciemnosc'], start: 'open', haunts: ['open', 'relaks', 'sprzedaz'], look: { skin: '#f0cdb0', hair: '#3a6fd0', hairStyle: 'bob', top: '#c4234b', bottom: '#2a2f52', extra: 'sluchawki' } },
  ],
  seal: { room: 'konferencja', x: 240, need: 120, hint: tx('W Sali konferencyjnej wisi akt własności kurhanu. Bez niego prezes nie ma tu nic. Akt pęka od strachu.', 'The deed to the burial mound hangs in the Conference room. Without it the chairman owns nothing here. Fear tears it up.'), broke: tx('Akt własności podarty. Kurhan jest wolny.', 'The deed is torn up. The burial mound is free.'), held: tx('Akt własności wciąż wisi', 'The deed still hangs on the wall') },
  slots: 5, night: 660, parHour: 5, startDread: 60, grit: 0.66,
};
