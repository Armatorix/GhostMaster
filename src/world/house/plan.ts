import type { ChapterId, LevelDef, Pattern, RoomDef, StairDef, Wall } from '../../data/types.ts';
import { CHAPTERS } from '../../data/levels.ts';
import type { Cell } from '../cell.ts';
import { DEPTH, FLOOR, SLAB3, STAIR_W, Z, hashStr, lampSpots, roomBox3, wx, type Box } from '../units.ts';
import type { Cut, Skin } from './mason.ts';
import type { Layer } from './tex.ts';
import { PLACES } from './places/index.ts';
import { miks, shade } from './shade.ts';

export { shade };

/**
 * Podłogi do `Place.floors` (id pokoju → nazwa):
 * `deski` szerokie deski z szparami, `parkiet` mozaika w kostkę jak w bloku, `jodelka` dębowa jodełka z kamienicy albo dworu, `panele` laminat spuchnięty od wody;
 * `posadzka` szachownica, `kafelki` małe płytki, `lastryko` klatka schodowa i urząd, `gumolit` PCW w kółka, `lino` linoleum w kwiaty;
 * `plyty` kamienne płyty, `hala` wylewka z żółtą linią i olejem, `beton` surowy, `klepisko` ubita ziemia.
 */
export type FloorKind = 'deski' | 'parkiet' | 'jodelka' | 'panele' | 'posadzka' | 'kafelki' | 'lastryko' | 'gumolit' | 'lino' | 'plyty' | 'hala' | 'beton' | 'klepisko';
export type LampKind = 'emalia' | 'abazur' | 'zyrandol' | 'latarnia' | 'kula' | 'swietlowka' | 'zarowka' | 'metal' | 'disco';
/** Wystrój pokoju: przygaszona wersja tego, co mówią dane. */
export interface RoomLook { wall: Skin; /** Od tej wysokości (m) druga skóra: farba nad kafelkami. */ over?: { y: number; skin: Skin; /** Listwa na styku (domyślnie płytka). */ listwa?: Skin }; dado?: { h: number; skin: Skin; boards: boolean; /** Malowana linia zamiast listwy: olejna lamperia z urzędu. */ linia?: string }; /** Malowany pas nad drzwiami. */ pas?: { y: number; h: number; skin: Skin }; /** Łuki obudowy górniczej. */ obudowa?: boolean; floor: FloorKind; floorC: string; ceil: 'belki' | 'tynk' | 'beton' | 'deski' | 'skala'; ceilC: string; crown: number; trim: string; lamp: LampKind; lampC: string; plaster: string; under: Layer; core: Layer; coreTint: string }
export interface RoomPlan { r: RoomDef; b: Box; cell: Cell; look: RoomLook; lamps: ReturnType<typeof lampSpots>; seed: number }
/** Styk ścian: działowa między pokojami (kind 1) albo zewnętrzna lewa (2) / prawa (3). */
export interface Part { x: number; y0: number; floor: number; left: RoomPlan | null; right: RoomPlan | null; kind: Cut; door: boolean; exit: boolean }
export interface Tier { floor: number; y0: number; x0: number; x1: number; rooms: RoomPlan[] }
/** Otwór w stropie nad schodami: x0..x1, z0..z1, y podłogi wyżej. */
export interface Shaft { s: StairDef; from: RoomPlan; to: RoomPlan; ax: number; ay: number; bx: number; by: number; x0: number; x1: number; z0: number; z1: number; ladder: boolean }
/** Z czego zbudowany jest dom. */
export interface Style { T: number; outer: Skin; core: Layer; coreTint: string; slab: 'belki' | 'beton'; wood: string; base: Skin; wear: number }
export interface Plan { lv: LevelDef; /** Rozdział: od niego zależy, co wisi na ścianach. */ ch: ChapterId; rooms: RoomPlan[]; tiers: Tier[]; parts: Part[]; shafts: Shaft[]; st: Style; /** Zasięg najszerszej kondygnacji i wierzch ostatniego stropu. */ x0: number; x1: number; yb: number; top: number; seed: number }

const WALLC: Record<Wall, string> = { buraczek: '#742f38', szafran: '#93783f', chaber: '#3d5d80', zielen: '#456650', sliwka: '#5e4468', mleko: '#a3a295', glina: '#806650', mur: '#72757c', mieta: '#74957f', roz: '#9d757a', seledyn: '#7d9684', orzech: '#6a4a32', bahama: '#a08a55', popiel: '#84868a', wegiel: '#3a383d' };
export const PAT: Record<Pattern, [Layer, number]> = { tulipan: ['tulipan', 1.5], gwiazda: ['gwiazda', 1.7], zygzak: ['zygzak', 1.25], kropki: ['kropki', 1.3], pasiak: ['pasiak', 1.15], listek: ['listek', 1.8], cegla: ['cegla', 1.5], deski: ['deski', 1.6], kafle: ['kafelki', 1.2], brak: ['tynk', 1.9], boazeria: ['boazeria', 1.44], wycinanka: ['tynk', 1.9], lowicz: ['lowicz', 1.5], blacha: ['falista', 2.2], kamien: ['glazy', 1.9], wegiel: ['skala', 1.9], panele: ['panele', 1.3] };
/** Wzory, które są surowym materiałem, a nie tapetą. */
const RAW = new Set<Pattern>(['cegla', 'deski', 'brak', 'boazeria', 'blacha', 'kamien', 'wegiel', 'panele']);

const STYLES: Record<string, Style> = {
  bocian: { T: 0.36, outer: { t: 'deski', c: '#7d6a55', s: 1.9 }, core: 'sloma', coreTint: '#a98f62', slab: 'belki', wood: '#6d5037', base: { t: 'kamien', c: '#8f8a80', s: 1.6 }, wear: 0.72 },
  kamienica: { T: 0.5, outer: { t: 'tynk', c: '#7c4a4e', s: 2.2, wear: 0.8 }, core: 'cegla', coreTint: '#b0a096', slab: 'belki', wood: '#5c4130', base: { t: 'cegla', c: '#8c7f78', s: 1.5 }, wear: 0.8 },
  wesele: { T: 0.42, outer: { t: 'tynk', c: '#b3828c', s: 2.2, wear: 0.5 }, core: 'pustak', coreTint: '#a87c64', slab: 'beton', wood: '#7a5a40', base: { t: 'pustak', c: '#a8a49c', s: 1.4 }, wear: 0.5 },
  mlyn: { T: 0.4, outer: { t: 'deski', c: '#5e5560', s: 1.8 }, core: 'sloma', coreTint: '#92815c', slab: 'belki', wood: '#634a36', base: { t: 'kamien', c: '#7d7c80', s: 1.7 }, wear: 0.78 },
  sanatorium: { T: 0.52, outer: { t: 'tynk', c: '#5a8286', s: 2.2, wear: 0.75 }, core: 'cegla', coreTint: '#a89a90', slab: 'belki', wood: '#5f4a3a', base: { t: 'kamien', c: '#8b8d8c', s: 1.8 }, wear: 0.86 },
  deweloper: { T: 0.4, outer: { t: 'beton', c: '#7a83a6', s: 3 }, core: 'beton', coreTint: '#8d8f90', slab: 'beton', wood: '#6b6660', base: { t: 'beton', c: '#8a8d92', s: 2.6 }, wear: 0.42 },
};
/** Wyjątki od reguł: podłoga i lampa konkretnych pokoi. */
const pokoje = <K extends string>(o: Record<string, Partial<Record<K, string>>>): Record<string, K> => Object.fromEntries(Object.entries(o).flatMap(([lv, q]) => Object.entries(q).flatMap(([k, ids]) => (ids as string).split(' ').map(id => [`${lv}.${id}`, k as K]))));
const FLOORS = pokoje<FloorKind>({
  bocian: { klepisko: 'piwnica', posadzka: 'kuchnia', kafelki: 'lazienka' },
  remiza: { hala: 'garaz', lastryko: 'szatnia', beton: 'magazyn', parkiet: 'sala', gumolit: 'kuchnia dyzurka' },
  wesele: { klepisko: 'winiarnia', parkiet: 'sala apartament', posadzka: 'hol', lino: 'garderoba' },
  mlyn: { klepisko: 'kolo' },
  plebania: { klepisko: 'winiarnia', beton: 'kotlownia', jodelka: 'kancelaria jadalnia sypialnia', posadzka: 'kuchnia', panele: 'wikary', plyty: 'kaplica' },
  dwor: { plyty: 'loch kuchnia', posadzka: 'sien', jodelka: 'salon biblioteka galeria' },
  kamienica: { posadzka: 'brama', lino: 'dozorca studencka', deski: 'zaklad pustostan', jodelka: 'salon sypialnia', parkiet: 'pokojs' },
  blok: { beton: 'piwnica suszarnia', lastryko: 'pralnia klatka', parkiet: 'krysia kawalerka salon', gumolit: 'adm kuchnia', panele: 'damian' },
  urzad: { lastryko: 'hol szatnia', gumolit: 'okienka socjalny', parkiet: 'sekretariat konferencyjna', jodelka: 'gabinet usc', beton: 'archiwum', panele: 'cyfryzacja' },
  sanatorium: { posadzka: 'pijalnia kaplica', lastryko: 'recepcja', kafelki: 'borowina', parkiet: 'swietlica', lino: 'gabinet inhalacje pok11 pok12 pok13' },
  dworzec: { lastryko: 'tunel kasy', beton: 'schowki', posadzka: 'poczekalnia', gumolit: 'bar noclegownia' },
  kopalnia: { klepisko: 'chodnik komora', beton: 'podszybie', hala: 'warsztat nadszybie', posadzka: 'cechownia', lastryko: 'lampownia laznia', jodelka: 'dyrekcja', parkiet: 'orkiestra' },
  smazalnia: { gumolit: 'smaz recepcja', panele: 'pok1 pok2' },
  osiedle: { hala: 'garaz', beton: 'komorka', gumolit: 'ochrona', panele: 'mikro inwest salon wiertarka antresola' },
  januszex: { hala: 'hala rampa', lastryko: 'szatnia', panele: 'biuro', parkiet: 'gabinet', gumolit: 'kuchnia kwatera', beton: 'umowy' },
  telewizja: { lastryko: 'hol', gumolit: 'studio montaz rezyserka pogoda', parkiet: 'garderoba', panele: 'green newsroom', hala: 'nadajnik' },
  zamek: { plyty: 'lochy brama rycerska wieza kaplica', posadzka: 'kuchnia', panele: 'komnata dokumenty' },
  deweloper: { posadzka: 'lobby', beton: 'garaz serwery', parkiet: 'gabinet', panele: 'wzorcowy konferencja' },
});
const LAMPS: Record<string, LampKind> = { 'bocian.piwnica': 'latarnia', 'bocian.lazienka': 'zarowka', 'kamienica.brama': 'zarowka', 'kamienica.zaklad': 'metal', 'kamienica.salon': 'zyrandol', 'kamienica.lazienka1': 'kula', 'kamienica.studencka': 'zarowka', 'kamienica.pustostan': 'zarowka', 'kamienica.strych': 'zarowka', 'wesele.chlodnia': 'swietlowka', 'wesele.kuchnia': 'swietlowka', 'wesele.sala': 'disco', 'wesele.hol': 'zyrandol', 'wesele.toaleta': 'kula', 'mlyn.studio': 'metal', 'mlyn.mlynarz': 'abazur', 'mlyn.baza': 'zarowka', 'sanatorium.gabinet': 'swietlowka', 'sanatorium.borowina': 'swietlowka', 'sanatorium.kaplica': 'zyrandol', 'sanatorium.archiwum': 'zarowka', 'sanatorium.swietlica': 'abazur', 'deweloper.garaz': 'swietlowka', 'deweloper.serwery': 'swietlowka', 'deweloper.gabinet': 'zyrandol', 'deweloper.wzorcowy': 'abazur' };
const LAMPC: Record<LampKind, string> = { emalia: '#ffc684', abazur: '#ffb676', zyrandol: '#ffca92', latarnia: '#ffad66', kula: '#ffdcb0', swietlowka: '#c4dfcc', zarowka: '#ffc27c', metal: '#ffce94', disco: '#ffb09a' };
const DEFL: Record<string, LampKind> = { bocian: 'emalia', kamienica: 'abazur', wesele: 'abazur', mlyn: 'latarnia', sanatorium: 'kula', deweloper: 'metal' };

function lookOf(lv: LevelDef, r: RoomDef, st: Style, ch: ChapterId): RoomLook {
  const k = `${lv.id}.${r.id}`, base = WALLC[r.wall], [t, s] = PAT[r.pattern], raw = RAW.has(r.pattern), own = PLACES[lv.id], tiles = r.pattern === 'kafle', under0 = r.floor < lv.ground, lamp = LAMPS[k] ?? own?.lamps?.[r.id] ?? DEFL[lv.id] ?? own?.lamp, posh = /salon|sala|hol|recepcja|swietlica|gabinet|kaplica|apartament|sypialnia/.test(r.id) && lv.id !== 'deweloper' && !own?.modern && k !== 'sanatorium.gabinet';
  const wall: Skin = { t, s, c: r.pattern === 'cegla' ? shade(base, 1.05, 0.5) : base, wear: tiles ? st.wear * 0.62 : raw ? st.wear * 0.7 : st.wear };
  const look: RoomLook = { wall, floor: own?.floors?.[r.id] ?? FLOORS[k] ?? (tiles ? 'kafelki' : 'deski'), floorC: '#7a5a40', ceil: st.slab === 'beton' ? (under0 ? 'beton' : 'tynk') : posh ? 'tynk' : r.wall === 'glina' ? 'deski' : 'belki', ceilC: '#8d8672', crown: posh ? 2 : raw || tiles ? 0 : 1, trim: shade(st.wood, 0.85), lamp, lampC: LAMPC[lamp], plaster: shade(base, 0.92, 0.35), under: 'tynk', core: under0 ? 'kamien' : st.core, coreTint: under0 ? '#96928c' : st.coreTint };
  if (tiles) look.over = { y: 1.95, skin: { t: 'tynk', s: 1.9, c: shade(base, 0.95, 0.8), wear: st.wear } };
  else if (r.pattern === 'pasiak' || r.pattern === 'tulipan' || r.pattern === 'gwiazda') look.dado = { h: 1.02, boards: true, skin: { t: 'deski', s: 1.6, c: shade(st.wood, 0.92) } };
  else if (r.pattern === 'zygzak' || r.pattern === 'listek' || r.pattern === 'kropki') look.dado = { h: 1.12, boards: false, skin: { t: 'tynk', s: 2, c: shade(base, 0.62, 1.1), wear: st.wear * 0.95, gloss: 0.5 } };
  wystroj(r, look, base, st, ch, under0);
  if (lv.id === 'deweloper') { look.dado = undefined; look.crown = 0; look.trim = '#5c6068'; look.ceilC = '#8e9196'; if (r.id === 'gabinet') look.dado = { h: 1.2, boards: true, skin: { t: 'drewno', s: 1.4, c: '#5a3626', gloss: 0.5 } }; }
  look.floorC = { deski: shade(st.wood, 1.18), parkiet: '#8a6240', jodelka: '#8a6444', panele: '#a08a70', posadzka: shade(base, 1.15, 0.45), kafelki: shade(base, 0.8, 0.5), lastryko: miks(shade(base, 1.2, 0.4), '#a3a295', 0.6), gumolit: miks(shade(base, 0.9, 0.6), '#94805a', 0.6), plyty: '#8f887c', hala: '#85868a', klepisko: '#86694c', lino: shade(base, 0.9, 0.7), beton: '#7c7e82' }[look.floor];
  if (k === 'kamienica.pustostan') { look.dado = undefined; look.wall.wear = 1; } if (k === 'sanatorium.pok13') look.wall.wear = 1; if (r.unlit && r.pattern !== 'wegiel') look.wall.wear = 0.95; if (r.pattern === 'wegiel') look.floorC = '#4c4844';
  if (k === 'bocian.piwnica') { look.wall.c = shade(base, 0.52, 0.12); look.floorC = shade('#86694c', 0.42, 0.3); look.lampC = '#eda468'; look.ceilC = shade(look.ceilC, 0.75); } own?.look?.(r, look); return look;
}
/** Polskie wzory: z czego zbudowana jest ściana, gdy nie jest zwykłą tapetą. */
function wystroj(r: RoomDef, look: RoomLook, base: string, st: Style, ch: ChapterId, under0: boolean) {
  const lak: Skin = { t: 'drewno', c: '#5a3c26', s: 1.1, gloss: 0.6 }, stal: Skin = { t: 'blacha', c: '#4c4a4a', s: 1 }, farba = (c: string, wear = st.wear): Skin => ({ t: 'tynk', s: 1.9, c, wear });
  switch (r.pattern) {
    case 'boazeria': look.wall = { ...look.wall, c: miks(base, '#8a5c34', r.wall === 'orzech' ? 0.35 : 0.3), gloss: 0.62, wear: st.wear * 0.3 }; look.over = { y: 2.34, skin: farba(miks(shade(base, 1.25, 0.4), '#9c8c64', 0.6)), listwa: lak }; look.trim = lak.c; break; // nad deskami tynk żółty od papierosów
    case 'wycinanka': look.wall = farba(miks(base, '#b9ab8a', 0.62)); look.dado = { h: 1.3, boards: false, linia: '#5e2420', skin: { ...farba(miks(shade(base, 0.6), '#3f5a52', 0.7), st.wear * 0.9), gloss: 0.75 } }; look.pas = { y: 2.6, h: 0.6, skin: { t: 'wycinanka', c: '#a9a598', wear: st.wear * 0.7 } }; break;
    case 'lowicz': look.wall = { ...look.wall, c: miks('#aaa69a', base, 0.12), wear: st.wear * 0.45 }; look.dado = { h: 1.02, boards: true, skin: { t: 'deski', s: 1.6, c: shade(st.wood, 0.8) } }; look.over = { y: 2.52, skin: farba(miks(base, '#a3977a', 0.6)), listwa: { t: 'drewno', c: shade(st.wood, 0.8), s: 1.1 } }; break;
    case 'blacha': look.wall.wear = st.wear * 0.5; look.wall.gloss = 0.8; look.wall.c = miks(base, '#9aa3ac', 0.55); look.under = 'falista'; look.plaster = '#6a4c3c'; look.trim = stal.c; break;
    case 'kamien': look.wall = { ...look.wall, c: miks(shade(base, 1.12), '#8a8377', 0.5), wear: st.wear * 0.5 }; look.plaster = '#7d7668'; look.core = 'kamien'; break;
    case 'wegiel': look.wall = { t: 'skala', s: 1.9, c: '#7b7c84', gloss: 0.75, wear: 0 }; look.under = look.core = 'skala'; look.plaster = look.coreTint = '#7b7c84'; look.ceil = 'skala'; look.obudowa = true; look.dado = undefined; break;
    case 'panele': look.wall = { ...look.wall, c: miks(base, '#a99a80', 0.35), turn: true, gloss: 0.42, wear: st.wear * 0.35 }; look.trim = miks(base, '#8f8372', 0.5); break;
    default: { // olejna lamperia z linią: urząd, klatka, szkoła
      const olejna = !under0 && (r.wall === 'seledyn' || (ch === 'plyta' && r.pattern === 'brak')) && r.pattern !== 'kafle' && r.pattern !== 'cegla' && r.pattern !== 'deski'; if (!olejna) break;
      look.dado = { h: 1.5, boards: false, linia: shade(base, 0.3, 1.2), skin: { ...farba(shade(base, 0.82, 1.15), st.wear * 0.85), gloss: 0.85 } }; look.wall = { ...look.wall, c: miks(shade(base, 1.3, 0.5), '#aba287', 0.55) }; look.trim = shade(base, 0.32, 0.9);
    }
  }
}

export function planOf(lv: LevelDef, cells: Map<string, Cell>): Plan {
  const ch = CHAPTERS.find(c => c.levels.some(l => l.id === lv.id))?.id ?? 'wies', st = PLACES[lv.id]?.style ?? STYLES[lv.id] ?? STYLES.bocian, rooms = lv.rooms.map((r): RoomPlan => ({ r, b: roomBox3(lv, r), cell: cells.get(r.id)!, look: lookOf(lv, r, st, ch), lamps: r.unlit ? [] : lampSpots(lv, r), seed: (hashStr(lv.id + r.id) % 900) / 10 })), tiers: Tier[] = [], parts: Part[] = [];
  for (let f = 0; f < lv.floors; f++) { const rs = rooms.filter(q => q.r.floor === f).sort((a, b) => a.b.x0 - b.b.x0); if (!rs.length) continue; const y0 = rs[0].b.y0, last = rs[rs.length - 1]; tiers.push({ floor: f, y0, x0: rs[0].b.x0, x1: last.b.x1, rooms: rs }); const g = f === lv.ground; parts.push({ x: rs[0].b.x0, y0, floor: f, left: null, right: rs[0], kind: 2, door: g && lv.exits.includes('L'), exit: g && lv.exits.includes('L') }); for (let i = 0; i + 1 < rs.length; i++) parts.push({ x: rs[i].b.x1, y0, floor: f, left: rs[i], right: rs[i + 1], kind: 1, door: true, exit: false }); parts.push({ x: last.b.x1, y0, floor: f, left: last, right: null, kind: 3, door: g && lv.exits.includes('R'), exit: g && lv.exits.includes('R') }); }
  const shafts = lv.stairs.map((s): Shaft => { const from = rooms.find(q => q.r.id === s.from)!, to = rooms.find(q => q.r.id === s.to)!, ax = wx(s.x0), bx = wx(s.x1), dx = bx - ax, m = ax + dx * 0.3, e = bx + Math.sign(dx) * 0.34; let x0 = Math.min(m, e), x1 = Math.max(m, e); if (x1 - x0 < 1.05) { const c = (x0 + x1) / 2; x0 = c - 0.53; x1 = c + 0.53; } return { s, from, to, ax, ay: from.b.y0, bx, by: to.b.y0, x0: Math.max(x0, to.b.x0 + 0.12, from.b.x0 + 0.12), x1: Math.min(x1, to.b.x1 - 0.12, from.b.x1 - 0.12), z0: Z.stairs - STAIR_W / 2 - 0.06, z1: Z.stairs + STAIR_W / 2 + 0.08, ladder: Math.abs(dx) < 1.35 }; });
  return { lv, ch, rooms, tiers, parts, shafts, st, x0: Math.min(...tiers.map(q => q.x0)), x1: Math.max(...tiers.map(q => q.x1)), yb: tiers[0].y0, top: tiers[tiers.length - 1].y0 + FLOOR - SLAB3, seed: hashStr(lv.id) % 1000 };
}
export const BACK = -DEPTH;
