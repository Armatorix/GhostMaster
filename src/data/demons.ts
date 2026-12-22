import type { DemonDef, DemonId, Tag, AnchorType, TraitId } from './types.ts';

export const DEMONS: Record<DemonId, DemonDef> = {
  bebok: {
    id: 'bebok', name: 'Bebok', title: 'kudłaty spod łóżka', color: '#8a4fa8',
    lore: 'Mały, kosmaty, z workiem na plecach. Na Śląsku straszono nim dzieci. Teraz woli dorosłych, bo głośniej krzyczą.',
    anchors: ['sen', 'graty'],
    powers: [
      { id: 'chichot', name: 'Chichot', desc: 'Dziecięcy śmiech znikąd. Buduje niepokój w całym pokoju.', tier: 1, cost: 6, cd: 6, unease: 16, fear: 4, tags: ['halas'], scope: 'room', fx: 'giggle' },
      { id: 'kostka', name: 'Łap za kostkę', desc: 'Włochata łapa chwyta jedną osobę.', tier: 2, cost: 13, cd: 8, unease: 8, fear: 21, tags: ['dotyk'], scope: 'one', fx: 'grab' },
      { id: 'worek', name: 'Do worka', desc: 'Kradnie klucze i telefony. Ludzie szukają ich i nie wychodzą z pokoju.', tier: 1, cost: 12, cd: 18, unease: 14, fear: 3, tags: ['ciasnota'], scope: 'room', effect: 'hold', effectTime: 12, fx: 'sack' },
      { id: 'bu', name: 'BU!', desc: 'Klasyka. Wyskakuje w całej okazałości.', tier: 3, cost: 32, cd: 22, unease: 6, fear: 38, tags: ['halas', 'zwierzeta'], scope: 'room', fx: 'boo' },
    ],
  },
  utopiec: {
    id: 'utopiec', name: 'Utopiec', title: 'mokry z głębiny', color: '#1f8f7a',
    lore: 'Mieszkał w stawie, dopóki go nie zasypano pod parking. Od tej pory chodzi rurami.',
    anchors: ['woda', 'ziemia'],
    powers: [
      { id: 'kapkap', name: 'Kap, kap', desc: 'Kapanie, którego nie da się zakręcić. Słychać też obok.', tier: 1, cost: 7, cd: 6, unease: 14, fear: 3, tags: ['woda'], scope: 'near', fx: 'drip' },
      { id: 'slady', name: 'Mokre ślady', desc: 'Ślady bosych stóp idą przez pokój i nikogo na ich końcu.', tier: 2, cost: 13, cd: 9, unease: 14, fear: 15, tags: ['woda'], scope: 'room', fx: 'steps' },
      { id: 'reka', name: 'Ręka z odpływu', desc: 'Zimna dłoń chwyta jedną osobę.', tier: 2, cost: 18, cd: 11, unease: 6, fear: 31, tags: ['woda', 'dotyk'], scope: 'one', fx: 'hand' },
      { id: 'powodz', name: 'Wielka woda', desc: 'Woda zalewa całe piętro.', tier: 3, cost: 42, cd: 30, unease: 8, fear: 35, tags: ['woda'], scope: 'floor', fx: 'flood' },
    ],
  },
  ognik: {
    id: 'ognik', name: 'Błędny Ognik', title: 'światełko bez właściciela', color: '#f2a93b',
    lore: 'Przez trzysta lat wodził wędrowców po bagnach. W kablach jest cieplej i więcej się dzieje.',
    anchors: ['prad', 'ogien'],
    powers: [
      { id: 'mruganie', name: 'Mruganie', desc: 'Światło gaśnie i wraca. Gaśnie i wraca.', tier: 1, cost: 6, cd: 5, unease: 15, fear: 4, tags: ['ciemnosc'], scope: 'room', fx: 'flicker' },
      { id: 'zamna', name: 'Za mną!', desc: 'Zwabia jedną osobę z sąsiedniego pokoju.', tier: 1, cost: 8, cd: 9, unease: 6, fear: 0, tags: ['ciemnosc'], scope: 'near', effect: 'lure', effectTime: 8, fx: 'wisp' },
      { id: 'zwarcie', name: 'Zwarcie', desc: 'Iskry i ciemność. Po ciemku ludzie boją się mocniej.', tier: 2, cost: 15, cd: 14, unease: 8, fear: 17, tags: ['ciemnosc'], scope: 'room', effect: 'dark', effectTime: 25, fx: 'spark' },
      { id: 'korki', name: 'Korki!', desc: 'Gasi światło w całym domu.', tier: 3, cost: 38, cd: 40, unease: 10, fear: 22, tags: ['ciemnosc'], scope: 'house', effect: 'dark', effectTime: 25, fx: 'blackout' },
    ],
  },
  klobuk: {
    id: 'klobuk', name: 'Kłobuk', title: 'zmokła kura z Mazur', color: '#d1362f',
    lore: 'Demon w postaci kury. Znosił gospodarzom cudze dobra, a w zamian żądał jajecznicy. Dziś tylko rzuca talerzami.',
    anchors: ['graty', 'ogien'],
    powers: [
      { id: 'skrobanie', name: 'Skrobanie', desc: 'Coś drapie w środku mebla.', tier: 1, cost: 5, cd: 5, unease: 13, fear: 5, tags: ['zwierzeta'], scope: 'room', fx: 'scratch' },
      { id: 'talerze', name: 'Lot talerzy', desc: 'Zastawa opuszcza kredens z dużą prędkością.', tier: 2, cost: 15, cd: 9, unease: 10, fear: 20, tags: ['halas'], scope: 'room', fx: 'plates' },
      { id: 'przeprowadzka', name: 'Przeprowadzka', desc: 'Meble jadą na ludzi i wypychają ich z pokoju.', tier: 2, cost: 16, cd: 14, unease: 14, fear: 14, tags: ['ciasnota'], scope: 'room', effect: 'push', fx: 'shift' },
      { id: 'kurzaburza', name: 'Kurza burza', desc: 'Huragan pierza w pokoju i za ścianą.', tier: 3, cost: 36, cd: 24, unease: 6, fear: 34, tags: ['zwierzeta'], scope: 'near', fx: 'feathers' },
    ],
  },
  zmora: {
    id: 'zmora', name: 'Zmora', title: 'ta, co siada na piersi', color: '#9c8be0',
    lore: 'Wchodzi przez dziurkę od klucza jako ćma. Zna sny wszystkich lokatorów i uważa, że są nudne.',
    anchors: ['sen', 'szklo'],
    powers: [
      { id: 'duszno', name: 'Ciężkie powietrze', desc: 'Nie ma czym oddychać. Buduje niepokój.', tier: 1, cost: 7, cd: 6, unease: 17, fear: 4, tags: ['ciasnota'], scope: 'room', fx: 'heavy' },
      { id: 'podglad', name: 'Podgląd snów', desc: 'Ujawnia fobie wszystkich w pokoju i za ścianą.', tier: 1, cost: 6, cd: 10, unease: 8, fear: 0, tags: ['lustra'], scope: 'near', effect: 'reveal', fx: 'dream' },
      { id: 'twarz', name: 'Twarz w szybie', desc: 'Jedna osoba widzi w odbiciu kogoś innego.', tier: 2, cost: 15, cd: 9, unease: 8, fear: 26, tags: ['lustra'], scope: 'one', fx: 'face' },
      { id: 'koszmar', name: 'Koszmar', desc: 'Najgorszy sen jednej osoby, na jawie. Śpiący boją się dwa razy mocniej.', tier: 3, cost: 34, cd: 20, unease: 6, fear: 62, tags: ['ciasnota', 'ciemnosc'], scope: 'one', fx: 'nightmare' },
    ],
  },
  mamuna: {
    id: 'mamuna', name: 'Mamuna', title: 'podmieniaczka', color: '#c4234b',
    lore: 'Czerwona czapka, gałązka paproci i cudze dziecko pod pachą. Świetnie naśladuje głosy bliskich.',
    anchors: ['prog', 'woda'],
    powers: [
      { id: 'glos', name: 'Cudzy głos', desc: 'Woła wybraną osobę z dowolnego miejsca w domu.', tier: 1, cost: 10, cd: 9, unease: 10, fear: 2, tags: ['halas'], scope: 'house', effect: 'call', effectTime: 10, fx: 'voice' },
      { id: 'kolysanka', name: 'Kołysanka', desc: 'Nuci zza drzwi. Niesie się do sąsiednich pokoi.', tier: 1, cost: 9, cd: 8, unease: 17, fear: 4, tags: ['halas'], scope: 'near', fx: 'lullaby' },
      { id: 'podmiana', name: 'Podmiana', desc: 'Zamienia dwie osoby miejscami. Obie są wstrząśnięte.', tier: 2, cost: 18, cd: 14, unease: 16, fear: 24, tags: ['dotyk'], scope: 'one', effect: 'swap', fx: 'swap' },
      { id: 'krzyk', name: 'Krzyk Mamuny', desc: 'Pękają szklanki w pokoju i za ścianą.', tier: 3, cost: 36, cd: 24, unease: 8, fear: 35, tags: ['halas'], scope: 'near', fx: 'shriek' },
    ],
  },
  skarbnik: {
    id: 'skarbnik', name: 'Skarbnik', title: 'duch z szybu', color: '#b98330',
    lore: 'Pilnował kopalni, dopóki jej nie zamknięto. Na emeryturze puka w ściany i sprawdza, kto odpuka.',
    anchors: ['ziemia', 'prog'],
    powers: [
      { id: 'stukanie', name: 'Stukanie w ściany', desc: 'Trzy stuknięcia. Słychać je też obok.', tier: 1, cost: 7, cd: 6, unease: 14, fear: 4, tags: ['halas'], scope: 'near', fx: 'knock' },
      { id: 'zatrzask', name: 'Zatrzask', desc: 'Zamyka drzwi. Nikt nie wejdzie i nikt nie wyjdzie.', tier: 2, cost: 14, cd: 18, unease: 10, fear: 13, tags: ['ciasnota'], scope: 'room', effect: 'lock', effectTime: 13, fx: 'slam' },
      { id: 'chlod', name: 'Chłód szybu', desc: 'Lampa gaśnie, oddech zamarza.', tier: 2, cost: 17, cd: 14, unease: 14, fear: 18, tags: ['ciemnosc'], scope: 'room', effect: 'dark', effectTime: 18, fx: 'cold' },
      { id: 'tapniecie', name: 'Tąpnięcie', desc: 'Całe piętro się trzęsie.', tier: 3, cost: 42, cd: 30, unease: 6, fear: 36, tags: ['ciasnota'], scope: 'floor', fx: 'quake' },
    ],
  },
  planetnik: {
    id: 'planetnik', name: 'Płanetnik', title: 'ciągnie chmury na sznurku', color: '#4a78d6',
    lore: 'Pasł chmury nad polami. Zmiany klimatu zabrały mu pracę, więc przyniósł pogodę do środka.',
    anchors: ['szklo', 'prad'],
    powers: [
      { id: 'przeciag', name: 'Przeciąg', desc: 'Zimny podmuch wygania ludzi do innych pokoi.', tier: 1, cost: 9, cd: 9, unease: 14, fear: 5, tags: ['burza'], scope: 'room', effect: 'push', fx: 'draft' },
      { id: 'mgla', name: 'Mgła', desc: 'Nie widać wyjścia. Ludzie błądzą i nie wychodzą.', tier: 2, cost: 15, cd: 16, unease: 12, fear: 14, tags: ['ciemnosc'], scope: 'room', effect: 'hold', effectTime: 11, fx: 'fog' },
      { id: 'grzmot', name: 'Grzmot', desc: 'Piorun uderza tuż obok. Słychać go na całym piętrze.', tier: 2, cost: 22, cd: 13, unease: 8, fear: 21, tags: ['burza'], scope: 'floor', fx: 'thunder' },
      { id: 'nawalnica', name: 'Nawałnica', desc: 'Burza przechodzi przez cały dom.', tier: 3, cost: 52, cd: 38, unease: 8, fear: 33, tags: ['burza'], scope: 'house', fx: 'storm' },
    ],
  },
  strzyga: {
    id: 'strzyga', name: 'Strzyga', title: 'dwa serca, dwa rzędy zębów', color: '#e3e6f5',
    lore: 'Urodziła się z dwiema duszami. Jedną pochowano, druga dalej ma pretensje.',
    anchors: ['szklo', 'graty'],
    powers: [
      { id: 'szelest', name: 'Szelest skrzydeł', desc: 'Coś dużego siada na parapecie.', tier: 1, cost: 7, cd: 6, unease: 17, fear: 6, tags: ['zwierzeta'], scope: 'room', fx: 'wings' },
      { id: 'cien', name: 'Cień za plecami', desc: 'Staje za jedną osobą. Samotni boją się dwa razy mocniej.', tier: 2, cost: 19, cd: 10, unease: 8, fear: 30, tags: ['ciemnosc'], scope: 'one', fx: 'shadow' },
      { id: 'pisk', name: 'Pisk', desc: 'Sowi wrzask w pokoju i za ścianą.', tier: 2, cost: 21, cd: 12, unease: 8, fear: 24, tags: ['halas', 'zwierzeta'], scope: 'near', fx: 'screech' },
      { id: 'dusza', name: 'Druga dusza', desc: 'Pokazuje prawdziwą twarz całemu pokojowi.', tier: 3, cost: 50, cd: 28, unease: 6, fear: 58, tags: ['ciemnosc', 'dotyk'], scope: 'room', fx: 'soul' },
    ],
  },
};

export const DEMON_ORDER: DemonId[] = ['bebok', 'utopiec', 'ognik', 'klobuk', 'zmora', 'mamuna', 'skarbnik', 'planetnik', 'strzyga'];
export const STARTERS: DemonId[] = ['bebok', 'utopiec'];

/** Cena odblokowania mocy (w piórach) według jej numeru. Dwie pierwsze są za darmo. */
export const POWER_PRICE = [0, 0, 1, 1];

export const TAG_NAME: Record<Tag, string> = {
  woda: 'woda', ciemnosc: 'ciemność', halas: 'hałas', dotyk: 'dotyk',
  lustra: 'lustra', ciasnota: 'ciasnota', burza: 'burza', zwierzeta: 'zwierzęta',
};

export const ANCHOR_NAME: Record<AnchorType, string> = {
  woda: 'woda', ogien: 'ogień', szklo: 'szkło', prad: 'prąd',
  graty: 'graty', sen: 'łóżka', prog: 'drzwi i schody', ziemia: 'ziemia i rośliny',
};

export const TIER_NAME = ['', 'szmer', 'zjawa', 'koszmar'];
export const SCOPE_NAME = { one: '1 osoba', room: 'pokój', near: 'pokój i obok', floor: 'piętro', house: 'cały dom' };

export const TRAITS: Record<TraitId, { name: string; desc: string }> = {
  sceptyk: { name: 'sceptycyzm', desc: 'Niepokój rośnie o połowę wolniej.' },
  twardziel: { name: 'nerwy ze stali', desc: 'Boi się słabiej niż inni.' },
  ciekawski: { name: 'ciekawość', desc: 'Idzie sprawdzić każdy szmer z sąsiedniego pokoju.' },
  dusza: { name: 'dusza towarzystwa', desc: 'Szybko uspokaja ludzi wokół siebie.' },
  panikarz: { name: 'skłonność do paniki', desc: 'Boi się mocniej i zaraża paniką innych.' },
  wstawiony: { name: 'po kieliszku', desc: 'Łatwo wierzy w zjawy, ale mało się ich boi.' },
  zlotaraczka: { name: 'złota rączka', desc: 'Błyskawicznie naprawia światło.' },
  lowca: { name: 'miernik duchów', desc: 'W tym samym pokoju moce kosztują o połowę więcej.' },
  egzorcysta: { name: 'okadzanie', desc: 'Tropi aktywne demony i wypędza je z siedlisk. Przestrasz, żeby przerwać.' },
  spioch: { name: 'mocny sen', desc: 'Chętnie śpi. We śnie boi się mocniej.' },
};
