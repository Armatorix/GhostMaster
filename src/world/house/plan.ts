import { Color } from 'three';
import type { LevelDef, Pattern, RoomDef, StairDef, Wall } from '../../data/types.ts';
import type { Cell } from '../cell.ts';
import { DEPTH, FLOOR, SLAB3, STAIR_W, Z, hashStr, lampSpots, roomBox3, wx, type Box } from '../units.ts';
import type { Cut, Skin } from './mason.ts';
import type { Layer } from './tex.ts';

export type FloorKind = 'deski' | 'parkiet' | 'posadzka' | 'kafelki' | 'klepisko' | 'lino' | 'beton';
export type LampKind = 'emalia' | 'abazur' | 'zyrandol' | 'latarnia' | 'kula' | 'swietlowka' | 'zarowka' | 'metal' | 'disco';
/** Wystrój pokoju: przygaszona wersja tego, co mówią dane. */
export interface RoomLook { wall: Skin; /** Od tej wysokości (m) druga skóra: farba nad kafelkami. */ over?: { y: number; skin: Skin }; dado?: { h: number; skin: Skin; boards: boolean }; floor: FloorKind; floorC: string; ceil: 'belki' | 'tynk' | 'beton' | 'deski'; ceilC: string; crown: number; trim: string; lamp: LampKind; lampC: string; plaster: string; under: Layer; core: Layer; coreTint: string }
export interface RoomPlan { r: RoomDef; b: Box; cell: Cell; look: RoomLook; lamps: ReturnType<typeof lampSpots>; seed: number }
/** Styk ścian: działowa między pokojami (kind 1) albo zewnętrzna lewa (2) / prawa (3). */
export interface Part { x: number; y0: number; floor: number; left: RoomPlan | null; right: RoomPlan | null; kind: Cut; door: boolean; exit: boolean }
export interface Tier { floor: number; y0: number; x0: number; x1: number; rooms: RoomPlan[] }
/** Otwór w stropie nad schodami: x0..x1, z0..z1, y podłogi wyżej. */
export interface Shaft { s: StairDef; from: RoomPlan; to: RoomPlan; ax: number; ay: number; bx: number; by: number; x0: number; x1: number; z0: number; z1: number; ladder: boolean }
/** Z czego zbudowany jest dom. */
export interface Style { T: number; outer: Skin; core: Layer; coreTint: string; slab: 'belki' | 'beton'; wood: string; base: Skin; wear: number }
export interface Plan { lv: LevelDef; rooms: RoomPlan[]; tiers: Tier[]; parts: Part[]; shafts: Shaft[]; st: Style; /** Zasięg najszerszej kondygnacji i wierzch ostatniego stropu. */ x0: number; x1: number; yb: number; top: number; seed: number }

const WALLC: Record<Wall, string> = { buraczek: '#742f38', szafran: '#93783f', chaber: '#3d5d80', zielen: '#456650', sliwka: '#5e4468', mleko: '#a3a295', glina: '#806650', mur: '#72757c', mieta: '#74957f', roz: '#9d757a' };
export const PAT: Record<Pattern, [Layer, number]> = { tulipan: ['tulipan', 1.5], gwiazda: ['gwiazda', 1.7], zygzak: ['zygzak', 1.25], kropki: ['kropki', 1.3], pasiak: ['pasiak', 1.15], listek: ['listek', 1.8], cegla: ['cegla', 1.5], deski: ['deski', 1.6], kafle: ['kafelki', 1.2], brak: ['tynk', 1.9] };
const c0 = new Color(), hsl = { h: 0, s: 0, l: 0 };
/** Ta sama barwa, inaczej nasycona i jaśniejsza/ciemniejsza. */
export const shade = (c: string, l: number, s = 1) => { c0.set(c).getHSL(hsl); return `#${c0.setHSL(hsl.h, Math.min(1, hsl.s * s), Math.min(1, hsl.l * l)).getHexString()}`; };

const STYLES: Record<string, Style> = {
  bocian: { T: 0.36, outer: { t: 'deski', c: '#7d6a55', s: 1.9 }, core: 'sloma', coreTint: '#a98f62', slab: 'belki', wood: '#6d5037', base: { t: 'kamien', c: '#8f8a80', s: 1.6 }, wear: 0.72 },
  kamienica: { T: 0.5, outer: { t: 'tynk', c: '#7c4a4e', s: 2.2, wear: 0.8 }, core: 'cegla', coreTint: '#b0a096', slab: 'belki', wood: '#5c4130', base: { t: 'cegla', c: '#8c7f78', s: 1.5 }, wear: 0.8 },
  wesele: { T: 0.42, outer: { t: 'tynk', c: '#b3828c', s: 2.2, wear: 0.5 }, core: 'pustak', coreTint: '#a87c64', slab: 'beton', wood: '#7a5a40', base: { t: 'pustak', c: '#a8a49c', s: 1.4 }, wear: 0.5 },
  mlyn: { T: 0.4, outer: { t: 'deski', c: '#5e5560', s: 1.8 }, core: 'sloma', coreTint: '#92815c', slab: 'belki', wood: '#634a36', base: { t: 'kamien', c: '#7d7c80', s: 1.7 }, wear: 0.78 },
  sanatorium: { T: 0.52, outer: { t: 'tynk', c: '#5a8286', s: 2.2, wear: 0.75 }, core: 'cegla', coreTint: '#a89a90', slab: 'belki', wood: '#5f4a3a', base: { t: 'kamien', c: '#8b8d8c', s: 1.8 }, wear: 0.86 },
  deweloper: { T: 0.4, outer: { t: 'beton', c: '#7a83a6', s: 3 }, core: 'beton', coreTint: '#8d8f90', slab: 'beton', wood: '#6b6660', base: { t: 'beton', c: '#8a8d92', s: 2.6 }, wear: 0.42 },
};
/** Wyjątki od reguł: podłoga i lampa konkretnych pokoi. */
const FLOORS: Record<string, FloorKind> = { 'bocian.piwnica': 'klepisko', 'bocian.kuchnia': 'posadzka', 'bocian.lazienka': 'kafelki', 'kamienica.brama': 'posadzka', 'kamienica.dozorca': 'lino', 'kamienica.zaklad': 'deski', 'kamienica.salon': 'parkiet', 'kamienica.sypialnia': 'parkiet', 'kamienica.studencka': 'lino', 'kamienica.pokojs': 'parkiet', 'kamienica.pustostan': 'deski', 'wesele.winiarnia': 'klepisko', 'wesele.sala': 'parkiet', 'wesele.hol': 'posadzka', 'wesele.garderoba': 'lino', 'wesele.apartament': 'parkiet', 'mlyn.kolo': 'klepisko', 'sanatorium.recepcja': 'posadzka', 'sanatorium.pijalnia': 'posadzka', 'sanatorium.borowina': 'kafelki', 'sanatorium.swietlica': 'parkiet', 'sanatorium.gabinet': 'lino', 'sanatorium.inhalacje': 'lino', 'sanatorium.pok11': 'lino', 'sanatorium.pok12': 'lino', 'sanatorium.pok13': 'lino', 'sanatorium.kaplica': 'posadzka', 'deweloper.lobby': 'posadzka', 'deweloper.garaz': 'beton', 'deweloper.serwery': 'beton', 'deweloper.gabinet': 'parkiet', 'deweloper.wzorcowy': 'parkiet', 'deweloper.konferencja': 'parkiet' };
const LAMPS: Record<string, LampKind> = { 'bocian.piwnica': 'latarnia', 'bocian.lazienka': 'zarowka', 'kamienica.brama': 'zarowka', 'kamienica.zaklad': 'metal', 'kamienica.salon': 'zyrandol', 'kamienica.lazienka1': 'kula', 'kamienica.studencka': 'zarowka', 'kamienica.pustostan': 'zarowka', 'kamienica.strych': 'zarowka', 'wesele.chlodnia': 'swietlowka', 'wesele.kuchnia': 'swietlowka', 'wesele.sala': 'disco', 'wesele.hol': 'zyrandol', 'wesele.toaleta': 'kula', 'mlyn.studio': 'metal', 'mlyn.mlynarz': 'abazur', 'mlyn.baza': 'zarowka', 'sanatorium.gabinet': 'swietlowka', 'sanatorium.borowina': 'swietlowka', 'sanatorium.kaplica': 'zyrandol', 'sanatorium.archiwum': 'zarowka', 'sanatorium.swietlica': 'abazur', 'deweloper.garaz': 'swietlowka', 'deweloper.serwery': 'swietlowka', 'deweloper.gabinet': 'zyrandol', 'deweloper.wzorcowy': 'abazur' };
const LAMPC: Record<LampKind, string> = { emalia: '#ffc684', abazur: '#ffb676', zyrandol: '#ffca92', latarnia: '#ffad66', kula: '#ffdcb0', swietlowka: '#c4dfcc', zarowka: '#ffc27c', metal: '#ffce94', disco: '#ffb09a' };
const DEFL: Record<string, LampKind> = { bocian: 'emalia', kamienica: 'abazur', wesele: 'abazur', mlyn: 'latarnia', sanatorium: 'kula', deweloper: 'metal' };

function lookOf(lv: LevelDef, r: RoomDef, st: Style): RoomLook {
  const k = `${lv.id}.${r.id}`, base = WALLC[r.wall], [t, s] = PAT[r.pattern], raw = r.pattern === 'cegla' || r.pattern === 'deski' || r.pattern === 'brak', tiles = r.pattern === 'kafle', under0 = r.floor < lv.ground, lamp = LAMPS[k] ?? DEFL[lv.id], posh = /salon|sala|hol|recepcja|swietlica|gabinet|kaplica|apartament|sypialnia/.test(r.id) && lv.id !== 'deweloper' && k !== 'sanatorium.gabinet';
  const wall: Skin = { t, s, c: r.pattern === 'cegla' ? shade(base, 1.05, 0.5) : base, wear: tiles ? st.wear * 0.62 : raw ? st.wear * 0.7 : st.wear };
  const look: RoomLook = { wall, floor: FLOORS[k] ?? (tiles ? 'kafelki' : 'deski'), floorC: '#7a5a40', ceil: st.slab === 'beton' ? (under0 ? 'beton' : 'tynk') : posh ? 'tynk' : r.wall === 'glina' ? 'deski' : 'belki', ceilC: '#8d8672', crown: posh ? 2 : raw || tiles ? 0 : 1, trim: shade(st.wood, 0.85), lamp, lampC: LAMPC[lamp], plaster: shade(base, 0.92, 0.35), under: 'tynk', core: under0 ? 'kamien' : st.core, coreTint: under0 ? '#96928c' : st.coreTint };
  if (tiles) look.over = { y: 1.95, skin: { t: 'tynk', s: 1.9, c: shade(base, 0.95, 0.8), wear: st.wear } };
  else if (r.pattern === 'pasiak' || r.pattern === 'tulipan' || r.pattern === 'gwiazda') look.dado = { h: 1.02, boards: true, skin: { t: 'deski', s: 1.6, c: shade(st.wood, 0.92) } };
  else if (r.pattern === 'zygzak' || r.pattern === 'listek' || r.pattern === 'kropki') look.dado = { h: 1.12, boards: false, skin: { t: 'tynk', s: 2, c: shade(base, 0.62, 1.1), wear: st.wear * 0.95, gloss: 0.5 } };
  if (lv.id === 'deweloper') { look.dado = undefined; look.crown = 0; look.trim = '#5c6068'; look.ceilC = '#8e9196'; if (r.id === 'gabinet') look.dado = { h: 1.2, boards: true, skin: { t: 'drewno', s: 1.4, c: '#5a3626', gloss: 0.5 } }; }
  look.floorC = { deski: shade(st.wood, 1.18), parkiet: '#8a6240', posadzka: shade(base, 1.15, 0.45), kafelki: shade(base, 0.8, 0.5), klepisko: '#86694c', lino: shade(base, 0.9, 0.7), beton: '#7c7e82' }[look.floor];
  if (k === 'kamienica.pustostan') { look.dado = undefined; look.wall.wear = 1; } if (k === 'sanatorium.pok13') look.wall.wear = 1; if (r.unlit) look.wall.wear = 0.95;
  if (k === 'bocian.piwnica') { look.wall.c = shade(base, 0.52, 0.12); look.floorC = shade('#86694c', 0.42, 0.3); look.lampC = '#eda468'; look.ceilC = shade(look.ceilC, 0.75); } return look;
}

export function planOf(lv: LevelDef, cells: Map<string, Cell>): Plan {
  const st = STYLES[lv.id] ?? STYLES.bocian, rooms = lv.rooms.map((r): RoomPlan => ({ r, b: roomBox3(lv, r), cell: cells.get(r.id)!, look: lookOf(lv, r, st), lamps: r.unlit ? [] : lampSpots(lv, r), seed: (hashStr(lv.id + r.id) % 900) / 10 })), tiers: Tier[] = [], parts: Part[] = [];
  for (let f = 0; f < lv.floors; f++) { const rs = rooms.filter(q => q.r.floor === f).sort((a, b) => a.b.x0 - b.b.x0); if (!rs.length) continue; const y0 = rs[0].b.y0, last = rs[rs.length - 1]; tiers.push({ floor: f, y0, x0: rs[0].b.x0, x1: last.b.x1, rooms: rs }); const g = f === lv.ground; parts.push({ x: rs[0].b.x0, y0, floor: f, left: null, right: rs[0], kind: 2, door: g && lv.exits.includes('L'), exit: g && lv.exits.includes('L') }); for (let i = 0; i + 1 < rs.length; i++) parts.push({ x: rs[i].b.x1, y0, floor: f, left: rs[i], right: rs[i + 1], kind: 1, door: true, exit: false }); parts.push({ x: last.b.x1, y0, floor: f, left: last, right: null, kind: 3, door: g && lv.exits.includes('R'), exit: g && lv.exits.includes('R') }); }
  const shafts = lv.stairs.map((s): Shaft => { const from = rooms.find(q => q.r.id === s.from)!, to = rooms.find(q => q.r.id === s.to)!, ax = wx(s.x0), bx = wx(s.x1), dx = bx - ax, m = ax + dx * 0.3, e = bx + Math.sign(dx) * 0.34; let x0 = Math.min(m, e), x1 = Math.max(m, e); if (x1 - x0 < 1.05) { const c = (x0 + x1) / 2; x0 = c - 0.53; x1 = c + 0.53; } return { s, from, to, ax, ay: from.b.y0, bx, by: to.b.y0, x0: Math.max(x0, to.b.x0 + 0.12, from.b.x0 + 0.12), x1: Math.min(x1, to.b.x1 - 0.12, from.b.x1 - 0.12), z0: Z.stairs - STAIR_W / 2 - 0.06, z1: Z.stairs + STAIR_W / 2 + 0.08, ladder: Math.abs(dx) < 1.35 }; });
  return { lv, rooms, tiers, parts, shafts, st, x0: Math.min(...tiers.map(q => q.x0)), x1: Math.max(...tiers.map(q => q.x1)), yb: tiers[0].y0, top: tiers[tiers.length - 1].y0 + FLOOR - SLAB3, seed: hashStr(lv.id) % 1000 };
}
export const BACK = -DEPTH;
