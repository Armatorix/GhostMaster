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
  | 'swap';   // zamienia dwie osoby miejscami

export type DemonId =
  | 'bebok' | 'utopiec' | 'ognik' | 'klobuk' | 'zmora'
  | 'mamuna' | 'skarbnik' | 'planetnik' | 'strzyga';

export interface PowerDef {
  id: string;
  name: string;
  desc: string;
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
  fx: FxId;
}

export type FxId =
  | 'giggle' | 'grab' | 'sack' | 'boo' | 'drip' | 'steps' | 'hand' | 'flood'
  | 'flicker' | 'wisp' | 'spark' | 'blackout' | 'scratch' | 'plates' | 'shift' | 'feathers'
  | 'heavy' | 'dream' | 'face' | 'nightmare' | 'voice' | 'lullaby' | 'swap' | 'shriek'
  | 'knock' | 'slam' | 'cold' | 'quake' | 'draft' | 'thunder' | 'fog' | 'storm'
  | 'wings' | 'screech' | 'shadow' | 'soul';

export interface DemonDef {
  id: DemonId;
  name: string;
  title: string;
  lore: string;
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
  | 'obraz' | 'krzeslo' | 'tort' | 'makieta';

export interface PropDef { kind: PropKind; x: number; label?: string }

export type Wall = 'buraczek' | 'szafran' | 'chaber' | 'zielen' | 'sliwka' | 'mleko' | 'glina' | 'mur' | 'mieta' | 'roz';
export type Pattern = 'tulipan' | 'gwiazda' | 'zygzak' | 'kropki' | 'pasiak' | 'cegla' | 'deski' | 'listek' | 'kafle' | 'brak';

export interface RoomDef {
  id: string;
  name: string;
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
  name: string;
  bio: string;
  nerve: number;
  traits: TraitId[];
  phobias: Tag[];
  start: string;
  haunts: string[];
  look: Look;
}

export type RoofKind = 'strzecha' | 'dachowka' | 'mansarda' | 'mlyn' | 'willa' | 'plaski';

export interface LevelDef {
  id: string;
  name: string;
  place: string;
  brief: string[];
  outro: string;
  /** Indeks kondygnacji na poziomie gruntu. */
  ground: number;
  floors: number;
  rooms: RoomDef[];
  stairs: StairDef[];
  exits: ('L' | 'R')[];
  people: PersonDef[];
  seal: { room: string; x: number; demon: DemonId; need: number; hint: string };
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
