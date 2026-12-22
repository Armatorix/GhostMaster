import type { Txt } from '../i18n.ts';

/** Rodzaj siedliska: czego demon może się uczepić. */
export type AnchorType = 'woda' | 'ogien' | 'szklo' | 'prad' | 'graty' | 'sen' | 'prog' | 'ziemia';

/** Natura strachu. Każdy człowiek ma swoje fobie. */
export type Tag = 'woda' | 'ciemnosc' | 'halas' | 'dotyk' | 'lustra' | 'ciasnota' | 'burza' | 'zwierzeta';

export type TraitId =
  | 'sceptyk' | 'twardziel' | 'ciekawski' | 'dusza' | 'panikarz'
  | 'wstawiony' | 'zlotaraczka' | 'lowca' | 'egzorcysta' | 'spioch';

/** Zasięg mocy: jedna osoba, pokój, pokój z sąsiednimi, piętro, cały dom. */
export type Scope = 'one' | 'room' | 'near' | 'floor' | 'house';

export type Effect =
  | 'dark'    // gasi światło w zasięgu
  | 'lure'    // zwabia kogoś z sąsiedztwa
  | 'call'    // zwabia kogoś z dowolnego miejsca
  | 'hold'    // zatrzymuje ludzi w pokoju
  | 'push'    // wypycha ludzi do innych pokoi
  | 'lock'    // zatrzaskuje drzwi
  | 'reveal'  // ujawnia fobie
  | 'swap'    // zamienia dwie osoby miejscami
  | 'chill'   // przez effectTime nikt w zasięgu się nie uspokaja
  | 'stone'   // jedna osoba kamienieje i mocniej odczuwa inne moce
  | 'mark'    // przez effectTime jedna osoba boi się o połowę mocniej
  | 'stray';  // każdy biegnie do przypadkowego pokoju

export type DemonId =
  | 'bebok' | 'utopiec' | 'ognik' | 'klobuk' | 'zmora'
  | 'mamuna' | 'skarbnik' | 'planetnik' | 'strzyga'
  | 'marzanna' | 'bazyliszek' | 'boruta' | 'leszy';

export interface PowerDef {
  id: string;
  name: Txt;
  desc: Txt;
  /** 1 = szmer (buduje niepokój), 2 = zjawa, 3 = koszmar (zbiera strach). */
  tier: 1 | 2 | 3;
  cost: number;
  cd: number;
  unease: number;
  fear: number;
  tags: Tag[];
  scope: Scope;
  effect?: Effect;
  effectTime?: number;
  /** Przy 'hold': ludzie stoją w miejscu, zamiast chodzić po pokoju i szukać. */
  still?: true;
  fx: FxId;
}

export type FxId =
  | 'giggle' | 'grab' | 'sack' | 'boo' | 'drip' | 'steps' | 'hand' | 'flood'
  | 'flicker' | 'wisp' | 'spark' | 'blackout' | 'scratch' | 'plates' | 'shift' | 'feathers'
  | 'heavy' | 'dream' | 'face' | 'nightmare' | 'voice' | 'lullaby' | 'swap' | 'shriek'
  | 'knock' | 'slam' | 'cold' | 'quake' | 'draft' | 'thunder' | 'fog' | 'storm'
  | 'wings' | 'screech' | 'shadow' | 'soul'
  | 'frost' | 'straw' | 'icehole' | 'pyre' | 'hiss' | 'gaze' | 'stone' | 'basilisk'
  | 'coins' | 'pact' | 'veto' | 'raid' | 'rustle' | 'roots' | 'astray' | 'forest';

export interface DemonDef {
  id: DemonId;
  name: Txt;
  title: Txt;
  lore: Txt;
  anchors: AnchorType[];
  color: string;
  powers: [PowerDef, PowerDef, PowerDef, PowerDef];
}

export type PropKind =
  | 'wanna' | 'umywalka' | 'zlew' | 'studnia' | 'beczka' | 'akwarium' | 'fontanna' | 'kolo'
  | 'piec' | 'kominek' | 'kuchenka' | 'swiece'
  | 'okno' | 'lustro' | 'gablota'
  | 'telewizor' | 'bezpieczniki' | 'komputer' | 'gramofon' | 'ksero' | 'lodowka' | 'aparatura' | 'konsola'
  | 'szafa' | 'skrzynia' | 'regal' | 'zegar' | 'manekin' | 'biurko' | 'stol' | 'bar'
  | 'lozko' | 'kanapa' | 'lezanka'
  | 'drzwi' | 'winda'
  | 'donica' | 'klepisko' | 'worki'
  | 'obraz' | 'krzeslo' | 'tort' | 'makieta'
  | 'oltarzyk' | 'konfesjonal' | 'dzwon' | 'bimbrownia' | 'syrena' | 'woz' | 'portret' | 'husaria' | 'wieniec' | 'kredens' | 'trumna' | 'fisharmonia'
  | 'mebloscianka' | 'pralka' | 'okienko' | 'numerki' | 'kartoteka' | 'tablica' | 'lawka' | 'wozek' | 'lancuchy' | 'szola' | 'sloiki' | 'wersalka'
  | 'frytownica' | 'lada' | 'parawan' | 'flaming' | 'paleta' | 'widlak' | 'skrytki' | 'kamera' | 'kula' | 'toaletka' | 'tron' | 'krata' | 'monitory' | 'grill';

export interface PropDef { kind: PropKind; x: number; label?: Txt }

export type Wall = 'buraczek' | 'szafran' | 'chaber' | 'zielen' | 'sliwka' | 'mleko' | 'glina' | 'mur' | 'mieta' | 'roz'
  | 'seledyn' | 'orzech' | 'bahama' | 'popiel' | 'wegiel';
export type Pattern = 'tulipan' | 'gwiazda' | 'zygzak' | 'kropki' | 'pasiak' | 'cegla' | 'deski' | 'listek' | 'kafle' | 'brak'
  | 'boazeria' | 'wycinanka' | 'lowicz' | 'blacha' | 'kamien' | 'wegiel' | 'panele';

export interface RoomDef {
  id: string;
  name: Txt;
  floor: number;
  x: number;
  w: number;
  wall: Wall;
  pattern: Pattern;
  props: PropDef[];
  /** Pokój bez lampy: zawsze ciemno. */
  unlit?: boolean;
}

export interface StairDef { from: string; to: string; x0: number; x1: number }

export interface Look {
  skin: string;
  hair: string;
  hairStyle: 'krotkie' | 'bob' | 'kok' | 'lysy' | 'dlugie' | 'afro' | 'kucyk' | 'czapka' | 'chustka' | 'kapelusz' | 'welon' | 'irokez';
  top: string;
  bottom: string;
  dress?: boolean;
  build?: 'chudy' | 'gruby' | 'maly';
  extra?: 'okulary' | 'broda' | 'wasy' | 'aparat' | 'kitel' | 'krawat' | 'sluchawki' | 'stula';
}

export interface PersonDef {
  id: string;
  name: Txt;
  bio: Txt;
  nerve: number;
  traits: TraitId[];
  phobias: Tag[];
  start: string;
  haunts: string[];
  look: Look;
}

export type RoofKind = 'strzecha' | 'dachowka' | 'mansarda' | 'mlyn' | 'willa' | 'plaski'
  /** Dach opisany w pliku lokacji (src/world/house/places). */ | 'wlasny';

export interface LevelDef {
  id: string;
  name: Txt;
  place: Txt;
  brief: Txt[];
  outro: Txt;
  /** Indeks kondygnacji na poziomie gruntu. */
  ground: number;
  floors: number;
  rooms: RoomDef[];
  stairs: StairDef[];
  exits: ('L' | 'R')[];
  people: PersonDef[];
  /** Talizman. Zwykle więzi demona. Bez demona po pęknięciu oddaje zapas grozy, a `broke` i `held` mówią, co to było. */
  seal: { room: string; x: number; demon?: DemonId; need: number; hint: Txt; /** Dymek po pęknięciu. */ broke?: Txt; /** Ekran wyniku, gdy został cały. */ held?: Txt };
  reward?: DemonId;
  slots: number;
  /** Długość nocy w sekundach (przy prędkości 1x). */
  night: number;
  /** Godzina (liczona od 22), przed którą trzeba skończyć dla trzeciego pióra. */
  parHour: number;
  startDread: number;
  /** Mnożnik strachu: im niższy, tym twardsza ekipa. */
  grit: number;
  roof: RoofKind;
  facade: string;
}

export type ChapterId = 'wies' | 'plyta' | 'ziemia';
/** Rozdział: sześć map ze wspólnym tematem. */
export interface ChapterDef { id: ChapterId; name: Txt; /** Jedno zdanie pod tytułem. */ motto: Txt; levels: LevelDef[] }
