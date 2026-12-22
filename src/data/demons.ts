import type { DemonDef, DemonId, Tag, AnchorType, TraitId } from './types.ts';
import { tx, type Say, type Txt } from '../i18n.ts';

export const DEMONS: Record<DemonId, DemonDef> = {
  bebok: {
    id: 'bebok', name: tx('Bebok', 'Bebok'), title: tx('kudłaty spod łóżka', 'shaggy thing under the bed'), color: '#8a4fa8',
    lore: tx('Mały, kosmaty, z workiem na plecach. Na Śląsku straszono nim dzieci. Teraz woli dorosłych, bo głośniej krzyczą.', 'Small and hairy, with a sack on his back. In Silesia they used him to frighten children. These days he prefers adults, because they scream louder.'),
    anchors: ['sen', 'graty'],
    powers: [
      { id: 'chichot', name: tx('Chichot', 'Giggle'), desc: tx('Dziecięcy śmiech znikąd. Buduje niepokój w całym pokoju.', 'A child’s laugh from nowhere. Builds unease across the whole room.'), tier: 1, cost: 6, cd: 6, unease: 16, fear: 4, tags: ['halas'], scope: 'room', fx: 'giggle' },
      { id: 'kostka', name: tx('Łap za kostkę', 'Ankle grab'), desc: tx('Włochata łapa chwyta jedną osobę.', 'A hairy paw shoots out and grabs one person.'), tier: 2, cost: 13, cd: 8, unease: 8, fear: 21, tags: ['dotyk'], scope: 'one', fx: 'grab' },
      { id: 'worek', name: tx('Do worka', 'In the sack'), desc: tx('Kradnie klucze i telefony. Ludzie szukają ich i nie wychodzą z pokoju.', 'Steals keys and phones. People hunt for them and won’t leave the room.'), tier: 1, cost: 12, cd: 18, unease: 14, fear: 3, tags: ['ciasnota'], scope: 'room', effect: 'hold', effectTime: 12, fx: 'sack' },
      { id: 'bu', name: tx('BU!', 'BOO!'), desc: tx('Klasyka. Wyskakuje w całej okazałości.', 'A classic. He leaps out in all his glory.'), tier: 3, cost: 32, cd: 22, unease: 6, fear: 38, tags: ['halas', 'zwierzeta'], scope: 'room', fx: 'boo' },
    ],
  },
  utopiec: {
    id: 'utopiec', name: tx('Utopiec', 'Utopiec'), title: tx('mokry z głębiny', 'dripping from the deep'), color: '#1f8f7a',
    lore: tx('Mieszkał w stawie, dopóki go nie zasypano pod parking. Od tej pory chodzi rurami.', 'He lived in a pond until they filled it in for a car park. Now he gets around by pipe.'),
    anchors: ['woda', 'ziemia'],
    powers: [
      { id: 'kapkap', name: tx('Kap, kap', 'Drip, drip'), desc: tx('Kapanie, którego nie da się zakręcić. Słychać też obok.', 'A drip that no tap can stop. They hear it next door too.'), tier: 1, cost: 7, cd: 6, unease: 14, fear: 3, tags: ['woda'], scope: 'near', fx: 'drip' },
      { id: 'slady', name: tx('Mokre ślady', 'Wet footprints'), desc: tx('Ślady bosych stóp idą przez pokój i nikogo na ich końcu.', 'Bare wet footprints cross the room, and nobody is making them.'), tier: 2, cost: 13, cd: 9, unease: 14, fear: 15, tags: ['woda'], scope: 'room', fx: 'steps' },
      { id: 'reka', name: tx('Ręka z odpływu', 'Hand in the drain'), desc: tx('Zimna dłoń chwyta jedną osobę.', 'A cold hand reaches up and grabs one person.'), tier: 2, cost: 18, cd: 11, unease: 6, fear: 31, tags: ['woda', 'dotyk'], scope: 'one', fx: 'hand' },
      { id: 'powodz', name: tx('Wielka woda', 'High water'), desc: tx('Woda zalewa całe piętro.', 'Water floods the entire floor.'), tier: 3, cost: 42, cd: 30, unease: 8, fear: 35, tags: ['woda'], scope: 'floor', fx: 'flood' },
    ],
  },
  ognik: {
    id: 'ognik', name: tx('Błędny Ognik', 'Will-o’-the-Wisp'), title: tx('światełko bez właściciela', 'a light with no owner'), color: '#f2a93b',
    lore: tx('Przez trzysta lat wodził wędrowców po bagnach. W kablach jest cieplej i więcej się dzieje.', 'It spent three hundred years leading travellers into bogs. It’s warmer inside the wiring, and there’s more going on.'),
    anchors: ['prad', 'ogien'],
    powers: [
      { id: 'mruganie', name: tx('Mruganie', 'Flicker'), desc: tx('Światło gaśnie i wraca. Gaśnie i wraca.', 'The light goes out and comes back. Goes out. Comes back.'), tier: 1, cost: 6, cd: 5, unease: 15, fear: 4, tags: ['ciemnosc'], scope: 'room', fx: 'flicker' },
      { id: 'zamna', name: tx('Za mną!', 'Follow me!'), desc: tx('Zwabia jedną osobę z sąsiedniego pokoju.', 'Lures one person over from the next room.'), tier: 1, cost: 8, cd: 9, unease: 6, fear: 0, tags: ['ciemnosc'], scope: 'near', effect: 'lure', effectTime: 8, fx: 'wisp' },
      { id: 'zwarcie', name: tx('Zwarcie', 'Short circuit'), desc: tx('Iskry i ciemność. Po ciemku ludzie boją się mocniej.', 'Sparks, then darkness. People scare more easily in the dark.'), tier: 2, cost: 15, cd: 14, unease: 8, fear: 17, tags: ['ciemnosc'], scope: 'room', effect: 'dark', effectTime: 25, fx: 'spark' },
      { id: 'korki', name: tx('Korki!', 'Blackout!'), desc: tx('Gasi światło w całym domu.', 'Kills the lights in the whole house.'), tier: 3, cost: 38, cd: 40, unease: 10, fear: 22, tags: ['ciemnosc'], scope: 'house', effect: 'dark', effectTime: 25, fx: 'blackout' },
    ],
  },
  klobuk: {
    id: 'klobuk', name: tx('Kłobuk', 'Kłobuk'), title: tx('zmokła kura z Mazur', 'the wet hen of Masuria'), color: '#d1362f',
    lore: tx('Demon w postaci kury. Znosił gospodarzom cudze dobra, a w zamian żądał jajecznicy. Dziś tylko rzuca talerzami.', 'A demon in the shape of a hen. It used to steal from the neighbours for its farmer and took its pay in scrambled eggs. Now it just throws plates.'),
    anchors: ['graty', 'ogien'],
    powers: [
      { id: 'skrobanie', name: tx('Skrobanie', 'Scratching'), desc: tx('Coś drapie w środku mebla.', 'Something claws at the furniture from the inside.'), tier: 1, cost: 5, cd: 5, unease: 13, fear: 5, tags: ['zwierzeta'], scope: 'room', fx: 'scratch' },
      { id: 'talerze', name: tx('Lot talerzy', 'Flying plates'), desc: tx('Zastawa opuszcza kredens z dużą prędkością.', 'The crockery leaves the dresser at high speed.'), tier: 2, cost: 15, cd: 9, unease: 10, fear: 20, tags: ['halas'], scope: 'room', fx: 'plates' },
      { id: 'przeprowadzka', name: tx('Przeprowadzka', 'Moving day'), desc: tx('Meble jadą na ludzi i wypychają ich z pokoju.', 'The furniture charges at people and shoves them out of the room.'), tier: 2, cost: 16, cd: 14, unease: 14, fear: 14, tags: ['ciasnota'], scope: 'room', effect: 'push', fx: 'shift' },
      { id: 'kurzaburza', name: tx('Kurza burza', 'Feather weather'), desc: tx('Huragan pierza w pokoju i za ścianą.', 'A hurricane of feathers in this room and next door.'), tier: 3, cost: 36, cd: 24, unease: 6, fear: 34, tags: ['zwierzeta'], scope: 'near', fx: 'feathers' },
    ],
  },
  zmora: {
    id: 'zmora', name: tx('Zmora', 'Zmora'), title: tx('ta, co siada na piersi', 'she who sits on your chest'), color: '#9c8be0',
    lore: tx('Wchodzi przez dziurkę od klucza jako ćma. Zna sny wszystkich lokatorów i uważa, że są nudne.', 'She slips in through the keyhole as a moth. She knows what every tenant dreams about and finds it dull.'),
    anchors: ['sen', 'szklo'],
    powers: [
      { id: 'duszno', name: tx('Ciężkie powietrze', 'Heavy air'), desc: tx('Nie ma czym oddychać. Buduje niepokój.', 'Suddenly there’s nothing to breathe. Builds unease.'), tier: 1, cost: 7, cd: 6, unease: 17, fear: 4, tags: ['ciasnota'], scope: 'room', fx: 'heavy' },
      { id: 'podglad', name: tx('Podgląd snów', 'Dream peek'), desc: tx('Ujawnia fobie wszystkich w pokoju i za ścianą.', 'Reveals the phobias of everyone in this room and next door.'), tier: 1, cost: 6, cd: 10, unease: 8, fear: 0, tags: ['lustra'], scope: 'near', effect: 'reveal', fx: 'dream' },
      { id: 'twarz', name: tx('Twarz w szybie', 'Face in the glass'), desc: tx('Jedna osoba widzi w odbiciu kogoś innego.', 'One person looks at their reflection and sees somebody else.'), tier: 2, cost: 15, cd: 9, unease: 8, fear: 26, tags: ['lustra'], scope: 'one', fx: 'face' },
      { id: 'koszmar', name: tx('Koszmar', 'Nightmare'), desc: tx('Najgorszy sen jednej osoby, na jawie. Śpiący boją się dwa razy mocniej.', 'One person’s worst dream comes true. If they’re asleep, it hits twice as hard.'), tier: 3, cost: 34, cd: 20, unease: 6, fear: 62, tags: ['ciasnota', 'ciemnosc'], scope: 'one', fx: 'nightmare' },
    ],
  },
  mamuna: {
    id: 'mamuna', name: tx('Mamuna', 'Mamuna'), title: tx('podmieniaczka', 'the cradle swapper'), color: '#c4234b',
    lore: tx('Czerwona czapka, gałązka paproci i cudze dziecko pod pachą. Świetnie naśladuje głosy bliskich.', 'A red cap, a sprig of fern and somebody else’s baby under her arm. She does a perfect impression of your loved ones.'),
    anchors: ['prog', 'woda'],
    powers: [
      { id: 'glos', name: tx('Cudzy głos', 'Borrowed voice'), desc: tx('Woła wybraną osobę z dowolnego miejsca w domu.', 'Calls one person of your choice from anywhere in the house.'), tier: 1, cost: 10, cd: 9, unease: 10, fear: 2, tags: ['halas'], scope: 'house', effect: 'call', effectTime: 10, fx: 'voice' },
      { id: 'kolysanka', name: tx('Kołysanka', 'Lullaby'), desc: tx('Nuci zza drzwi. Niesie się do sąsiednich pokoi.', 'She hums behind the door. It carries into the rooms next door.'), tier: 1, cost: 9, cd: 8, unease: 17, fear: 4, tags: ['halas'], scope: 'near', fx: 'lullaby' },
      { id: 'podmiana', name: tx('Podmiana', 'The swap'), desc: tx('Zamienia dwie osoby miejscami. Obie są wstrząśnięte.', 'Two people trade places. Neither of them takes it well.'), tier: 2, cost: 18, cd: 14, unease: 16, fear: 24, tags: ['dotyk'], scope: 'one', effect: 'swap', fx: 'swap' },
      { id: 'krzyk', name: tx('Krzyk Mamuny', 'Mamuna’s scream'), desc: tx('Pękają szklanki w pokoju i za ścianą.', 'Glasses shatter in this room and next door.'), tier: 3, cost: 36, cd: 24, unease: 8, fear: 35, tags: ['halas'], scope: 'near', fx: 'shriek' },
    ],
  },
  skarbnik: {
    id: 'skarbnik', name: tx('Skarbnik', 'Skarbnik'), title: tx('duch z szybu', 'ghost of the mineshaft'), color: '#b98330',
    lore: tx('Pilnował kopalni, dopóki jej nie zamknięto. Na emeryturze puka w ściany i sprawdza, kto odpuka.', 'He guarded the mine until they closed it. In retirement he knocks on walls to see who knocks back.'),
    anchors: ['ziemia', 'prog'],
    powers: [
      { id: 'stukanie', name: tx('Stukanie w ściany', 'Knock on the wall'), desc: tx('Trzy stuknięcia. Słychać je też obok.', 'Three knocks. They hear them next door too.'), tier: 1, cost: 7, cd: 6, unease: 14, fear: 4, tags: ['halas'], scope: 'near', fx: 'knock' },
      { id: 'zatrzask', name: tx('Zatrzask', 'Lock-in'), desc: tx('Zamyka drzwi. Nikt nie wejdzie i nikt nie wyjdzie.', 'Slams the doors shut. Nobody gets in and nobody gets out.'), tier: 2, cost: 14, cd: 18, unease: 10, fear: 13, tags: ['ciasnota'], scope: 'room', effect: 'lock', effectTime: 13, fx: 'slam' },
      { id: 'chlod', name: tx('Chłód szybu', 'Pit chill'), desc: tx('Lampa gaśnie, oddech zamarza.', 'The lamp dies and breath freezes in the air.'), tier: 2, cost: 17, cd: 14, unease: 14, fear: 18, tags: ['ciemnosc'], scope: 'room', effect: 'dark', effectTime: 18, fx: 'cold' },
      { id: 'tapniecie', name: tx('Tąpnięcie', 'Rock burst'), desc: tx('Całe piętro się trzęsie.', 'The entire floor shakes.'), tier: 3, cost: 42, cd: 30, unease: 6, fear: 36, tags: ['ciasnota'], scope: 'floor', fx: 'quake' },
    ],
  },
  planetnik: {
    id: 'planetnik', name: tx('Płanetnik', 'Płanetnik'), title: tx('ciągnie chmury na sznurku', 'keeps clouds on a string'), color: '#4a78d6',
    lore: tx('Pasł chmury nad polami. Zmiany klimatu zabrały mu pracę, więc przyniósł pogodę do środka.', 'He herded clouds over the fields. Climate change put him out of work, so he brought the weather indoors.'),
    anchors: ['szklo', 'prad'],
    powers: [
      { id: 'przeciag', name: tx('Przeciąg', 'Draught'), desc: tx('Zimny podmuch wygania ludzi do innych pokoi.', 'A cold gust drives people out into other rooms.'), tier: 1, cost: 9, cd: 9, unease: 14, fear: 5, tags: ['burza'], scope: 'room', effect: 'push', fx: 'draft' },
      { id: 'mgla', name: tx('Mgła', 'Fog'), desc: tx('Nie widać wyjścia. Ludzie błądzą i nie wychodzą.', 'The way out disappears. People blunder about and can’t leave the room.'), tier: 2, cost: 15, cd: 16, unease: 12, fear: 14, tags: ['ciemnosc'], scope: 'room', effect: 'hold', effectTime: 11, fx: 'fog' },
      { id: 'grzmot', name: tx('Grzmot', 'Thunderclap'), desc: tx('Piorun uderza tuż obok. Słychać go na całym piętrze.', 'Lightning strikes right beside them. The whole floor hears it.'), tier: 2, cost: 22, cd: 13, unease: 8, fear: 21, tags: ['burza'], scope: 'floor', fx: 'thunder' },
      { id: 'nawalnica', name: tx('Nawałnica', 'Tempest'), desc: tx('Burza przechodzi przez cały dom.', 'A storm tears through the entire house.'), tier: 3, cost: 52, cd: 38, unease: 8, fear: 33, tags: ['burza'], scope: 'house', fx: 'storm' },
    ],
  },
  strzyga: {
    id: 'strzyga', name: tx('Strzyga', 'Strzyga'), title: tx('dwa serca, dwa rzędy zębów', 'two hearts, too many teeth'), color: '#e3e6f5',
    lore: tx('Urodziła się z dwiema duszami. Jedną pochowano, druga dalej ma pretensje.', 'She was born with two souls. They buried one of them. The other still holds a grudge.'),
    anchors: ['szklo', 'graty'],
    powers: [
      { id: 'szelest', name: tx('Szelest skrzydeł', 'Rustle of wings'), desc: tx('Coś dużego siada na parapecie.', 'Something large settles on the windowsill.'), tier: 1, cost: 7, cd: 6, unease: 17, fear: 6, tags: ['zwierzeta'], scope: 'room', fx: 'wings' },
      { id: 'cien', name: tx('Cień za plecami', 'Shadow behind you'), desc: tx('Staje za jedną osobą. Samotni boją się dwa razy mocniej.', 'She stands right behind one person. Anyone on their own is twice as scared.'), tier: 2, cost: 19, cd: 10, unease: 8, fear: 30, tags: ['ciemnosc'], scope: 'one', fx: 'shadow' },
      { id: 'pisk', name: tx('Pisk', 'Screech'), desc: tx('Sowi wrzask w pokoju i za ścianą.', 'An owl’s shriek in this room and next door.'), tier: 2, cost: 21, cd: 12, unease: 8, fear: 24, tags: ['halas', 'zwierzeta'], scope: 'near', fx: 'screech' },
      { id: 'dusza', name: tx('Druga dusza', 'Second soul'), desc: tx('Pokazuje prawdziwą twarz całemu pokojowi.', 'She shows the whole room her true face.'), tier: 3, cost: 50, cd: 28, unease: 6, fear: 58, tags: ['ciemnosc', 'dotyk'], scope: 'room', fx: 'soul' },
    ],
  },
  marzanna: {
    id: 'marzanna', name: tx('Marzanna', 'Marzanna'), title: tx('topiona co roku', 'drowned every spring'), color: '#39c8dc',
    lore: tx('Słomiana pani zimy. Dzieci co roku ją podpalają i wrzucają do rzeki. Ona co roku wychodzi trochę niżej i ma listę szkół.', 'The straw lady of winter. Every year children set her on fire and throw her in a river. Every year she climbs out a little further downstream, and she keeps a list of schools.'),
    anchors: ['ziemia', 'ogien'],
    powers: [
      { id: 'szron', name: tx('Szron', 'Hoarfrost'), desc: tx('Strach zamarza. Przez 20 sekund nikt w pokoju się nie uspokoi.', 'Fear freezes solid. For 20 seconds nobody in the room can calm down.'), tier: 1, cost: 8, cd: 8, unease: 15, fear: 4, tags: ['burza'], scope: 'room', effect: 'chill', effectTime: 20, fx: 'frost' },
      { id: 'sloma', name: tx('Słomiane palce', 'Straw fingers'), desc: tx('Słoma wyłazi ze szpar i łapie jedną osobę.', 'Straw creeps out of the cracks and grabs one person.'), tier: 2, cost: 15, cd: 10, unease: 8, fear: 26, tags: ['dotyk'], scope: 'one', fx: 'straw' },
      { id: 'przerebel', name: tx('Przerębel', 'Hole in the ice'), desc: tx('Podłoga trzeszczy jak lód na stawie. Nikt nie śmie zrobić kroku.', 'The floor groans like pond ice. Nobody dares take a step.'), tier: 2, cost: 17, cd: 15, unease: 12, fear: 20, tags: ['woda'], scope: 'room', effect: 'hold', effectTime: 9, still: true, fx: 'icehole' },
      { id: 'stos', name: tx('Zimny ogień', 'Cold pyre'), desc: tx('Płonie na niebiesko w pokoju i za ścianą. Od tego ognia robi się zimniej.', 'She burns blue in this room and next door. This fire only makes it colder.'), tier: 3, cost: 40, cd: 26, unease: 6, fear: 37, tags: ['burza', 'woda'], scope: 'near', fx: 'pyre' },
    ],
  },
  bazyliszek: {
    id: 'bazyliszek', name: tx('Bazyliszek', 'Bazyliszek'), title: tx('lokator piwnicy', 'the basement tenant'), color: '#c94fd0',
    lore: tx('Pół koguta, pół węża, wzrok śmiertelny. Ze Starego Miasta wyrzucił go czynsz, więc mieszka w piwnicy pod blokiem. Rzeźby na osiedlu to jego.', 'Half rooster, half snake, with a killer stare. Rent drove him out of the Old Town, so he lives under a tower block. The statues in the courtyard are his.'),
    anchors: ['graty', 'ziemia'],
    powers: [
      { id: 'syk', name: tx('Syk', 'Hiss'), desc: tx('Coś długiego przesuwa się za meblami. Słychać je też obok.', 'Something long slides behind the furniture. They can hear it next door too.'), tier: 1, cost: 6, cd: 6, unease: 15, fear: 5, tags: ['zwierzeta'], scope: 'near', fx: 'hiss' },
      { id: 'oczy', name: tx('Oczy w kącie', 'Eyes in the corner'), desc: tx('Dwoje oczu otwiera się tam, gdzie nikt nie stoi.', 'Two eyes open where nobody is standing.'), tier: 2, cost: 16, cd: 10, unease: 12, fear: 18, tags: ['ciemnosc'], scope: 'room', fx: 'gaze' },
      { id: 'kamien', name: tx('Kamień', 'Stone'), desc: tx('Jedna osoba kamienieje na 9 sekund. W tym czasie boi się mocniej.', 'One person turns to stone for 9 seconds. Until it wears off, every scare hits harder.'), tier: 2, cost: 20, cd: 16, unease: 12, fear: 20, tags: ['ciasnota'], scope: 'one', effect: 'stone', effectTime: 9, fx: 'stone' },
      { id: 'wzrok', name: tx('Śmiertelny wzrok', 'Deadly stare'), desc: tx('Podnosi powieki. Cały pokój patrzy mu w oczy.', 'He lifts his eyelids. The whole room looks him in the eye.'), tier: 3, cost: 47, cd: 28, unease: 6, fear: 53, tags: ['lustra', 'zwierzeta'], scope: 'room', fx: 'basilisk' },
    ],
  },
  boruta: {
    id: 'boruta', name: tx('Boruta', 'Boruta'), title: tx('diabeł herbowy', 'devil with a coat of arms'), color: '#d9b21c',
    lore: tx('Szlachcic z piekła rodem. Pilnuje skarbów, pije bez dna i podpisuje umowy, których nikt nie czyta do końca. Kopyta chowa w butach na miarę.', 'A nobleman straight from hell. He guards treasure, never sees the bottom of a glass and draws up contracts nobody reads to the end. His bespoke boots hide hooves.'),
    anchors: ['ogien', 'prog'],
    powers: [
      { id: 'dukaty', name: tx('Brzęk dukatów', 'Clink of gold'), desc: tx('Kto usłyszy złoto, ten przyjdzie. Zwabia jedną osobę z sąsiedztwa.', 'Whoever hears gold comes running. Lures one person from next door.'), tier: 1, cost: 8, cd: 9, unease: 8, fear: 0, tags: ['halas'], scope: 'near', effect: 'lure', effectTime: 9, fx: 'coins' },
      { id: 'cyrograf', name: tx('Cyrograf', 'The contract'), desc: tx('Podpis sam pojawia się na papierze. Przez 15 sekund jedna osoba boi się o połowę mocniej.', 'It signs itself. For 15 seconds everything scares one person 50% more.'), tier: 1, cost: 10, cd: 14, unease: 14, fear: 3, tags: ['dotyk'], scope: 'one', effect: 'mark', effectTime: 15, fx: 'pact' },
      { id: 'weto', name: tx('Nie pozwalam!', 'I forbid it!'), desc: tx('Zrywa każde zebranie jednym krzykiem. Ludzie rozbiegają się po domu.', 'One shout breaks up any gathering. People scatter around the house.'), tier: 2, cost: 18, cd: 13, unease: 10, fear: 20, tags: ['halas'], scope: 'room', effect: 'push', fx: 'veto' },
      { id: 'zajazd', name: tx('Zajazd', 'The raid'), desc: tx('Widmowa konnica przejeżdża przez całe piętro.', 'Ghostly cavalry rides through the whole floor.'), tier: 3, cost: 44, cd: 30, unease: 6, fear: 37, tags: ['zwierzeta', 'halas'], scope: 'floor', fx: 'raid' },
    ],
  },
  leszy: {
    id: 'leszy', name: tx('Leszy', 'Leszy'), title: tx('gospodarz wyciętego lasu', 'lord of a felled forest'), color: '#4fae3f',
    lore: tx('Miał las. Dostał rekompensatę: trzy tuje w donicy przy szlabanie. Pamięta każde drzewo z imienia i każdą piłę z numeru.', 'He had a forest. By way of compensation he got three potted thujas next to a barrier gate. He remembers every tree by name and every saw by serial number.'),
    anchors: ['ziemia', 'szklo'],
    powers: [
      { id: 'szum', name: tx('Szum lasu', 'Forest hush'), desc: tx('Słychać las, którego tu nie ma. Niesie się za ścianę.', 'The sound of a forest that is not there. It carries through the wall.'), tier: 1, cost: 7, cd: 6, unease: 15, fear: 4, tags: ['burza'], scope: 'near', fx: 'rustle' },
      { id: 'korzenie', name: tx('Korzenie', 'Roots'), desc: tx('Wychodzą spod podłogi i trzymają za nogi.', 'They come up through the floor and hold people by the ankles.'), tier: 2, cost: 16, cd: 15, unease: 12, fear: 17, tags: ['dotyk'], scope: 'room', effect: 'hold', effectTime: 10, still: true, fx: 'roots' },
      { id: 'wodzenie', name: tx('Wodzenie', 'Led astray'), desc: tx('Drzwi prowadzą nie tam, gdzie prowadziły. Każdy biegnie do innego pokoju.', 'The doors no longer lead where they did. Everyone runs into a different room.'), tier: 2, cost: 17, cd: 14, unease: 15, fear: 17, tags: ['ciemnosc'], scope: 'near', effect: 'stray', fx: 'astray' },
      { id: 'puszcza', name: tx('Puszcza wraca', 'The wild returns'), desc: tx('Las odrasta w każdym pokoju naraz.', 'The forest grows back in every room at once.'), tier: 3, cost: 54, cd: 38, unease: 9, fear: 33, tags: ['zwierzeta', 'ciemnosc'], scope: 'house', fx: 'forest' },
    ],
  },
};

export const DEMON_ORDER: DemonId[] = ['bebok', 'utopiec', 'ognik', 'klobuk', 'zmora', 'mamuna', 'skarbnik', 'planetnik', 'strzyga', 'marzanna', 'bazyliszek', 'boruta', 'leszy'];
export const STARTERS: DemonId[] = ['bebok', 'utopiec'];

/** Cena odblokowania mocy (w piórach) według jej numeru. Dwie pierwsze są za darmo. */
export const POWER_PRICE = [0, 0, 1, 2];

export const TAG_NAME: Record<Tag, Txt> = {
  woda: tx('woda', 'water'), ciemnosc: tx('ciemność', 'darkness'), halas: tx('hałas', 'noise'), dotyk: tx('dotyk', 'touch'),
  lustra: tx('lustra', 'mirrors'), ciasnota: tx('ciasnota', 'tight spaces'), burza: tx('burza', 'storms'), zwierzeta: tx('zwierzęta', 'animals'),
};

export const ANCHOR_NAME: Record<AnchorType, Txt> = {
  woda: tx('woda', 'water'), ogien: tx('ogień', 'fire'), szklo: tx('szkło', 'glass'), prad: tx('prąd', 'electricity'),
  graty: tx('graty', 'old junk'), sen: tx('łóżka', 'beds'), prog: tx('drzwi i schody', 'doors and stairs'), ziemia: tx('ziemia i rośliny', 'earth and plants'),
};

export const TIER_NAME: Say[] = ['', tx('szmer', 'murmur'), tx('zjawa', 'spectre'), tx('koszmar', 'nightmare')];
export const SCOPE_NAME = { one: tx('1 osoba', '1 person'), room: tx('pokój', 'room'), near: tx('pokój i obok', 'room & next door'), floor: tx('piętro', 'whole floor'), house: tx('cały dom', 'whole house') };

export const TRAITS: Record<TraitId, { name: Txt; desc: Txt }> = {
  sceptyk: { name: tx('sceptycyzm', 'scepticism'), desc: tx('Niepokój rośnie o połowę wolniej.', 'Unease builds only half as fast.') },
  twardziel: { name: tx('nerwy ze stali', 'nerves of steel'), desc: tx('Boi się słabiej niż inni.', 'Harder to scare than the rest.') },
  ciekawski: { name: tx('ciekawość', 'curiosity'), desc: tx('Idzie sprawdzić każdy szmer z sąsiedniego pokoju.', 'Goes to check every murmur from the next room.') },
  dusza: { name: tx('dusza towarzystwa', 'life of the party'), desc: tx('Szybko uspokaja ludzi wokół siebie.', 'Quickly calms down everyone nearby.') },
  panikarz: { name: tx('skłonność do paniki', 'prone to panic'), desc: tx('Boi się mocniej i zaraża paniką innych.', 'Scares easily, and the panic is catching.') },
  wstawiony: { name: tx('po kieliszku', 'a few drinks in'), desc: tx('Łatwo wierzy w zjawy, ale mało się ich boi.', 'Quick to believe in ghosts, slow to fear them.') },
  zlotaraczka: { name: tx('złota rączka', 'knack for repairs'), desc: tx('Błyskawicznie naprawia światło.', 'Gets the lights back on in no time.') },
  lowca: { name: tx('miernik duchów', 'ghost meter'), desc: tx('W tym samym pokoju moce kosztują o połowę więcej.', 'Powers cost 50% more in the same room.') },
  egzorcysta: { name: tx('okadzanie', 'holy smoke'), desc: tx('Tropi aktywne demony i wypędza je z siedlisk. Przestrasz, żeby przerwać.', 'Tracks active demons and smokes them out of their haunts. A good scare breaks the ritual.') },
  spioch: { name: tx('mocny sen', 'heavy sleeper'), desc: tx('Chętnie śpi. We śnie boi się mocniej.', 'Naps at every chance. Scares more easily while asleep.') },
};
