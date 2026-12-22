import { Vector3 } from 'three';
import type { LevelDef, RoomDef } from '../data/types.ts';
import { FLOOR_H, SLAB, floorY } from '../sim/nav.ts';

/** Symulacja liczy w swoich jednostkach (człowiek = 100, y w dół). Świat 3D: 1 jednostka = 50 jednostek symulacji, y w górę. */
export const S = 0.02;
/** Głębokość pokoju. Tylna ściana jest w z = -DEPTH, otwarty przód w z = 0. */
export const DEPTH = 4.4;
export const FLOOR = FLOOR_H * S;
export const SLAB3 = SLAB * S;
/** Tory: gdzie w głąb pokoju co się dzieje. */
export const Z = { back: -DEPTH, stairs: -2.55, door: -1.35, walkNear: -0.65, walkFar: -1.95 };
export const STAIR_W = 0.95;
export const DOOR = { w: 1.15, h: 2.45 };

export const wx = (x: number) => x * S;
export const wy = (y: number) => -y * S;
export interface Box { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
/** Wnętrze pokoju w świecie 3D: y0 to podłoga, y1 sufit. */
export const roomBox3 = (lv: LevelDef, r: RoomDef): Box => ({ x0: wx(r.x), x1: wx(r.x + r.w), y0: wy(floorY(lv, r.floor)), y1: wy(floorY(lv, r.floor)) + FLOOR - SLAB3, z0: -DEPTH, z1: 0 });
export const middle = (b: Box) => new Vector3((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2);
/** Lampy: jedna na środku, dwie w dużych pokojach. */
export const lampSpots = (lv: LevelDef, r: RoomDef) => { const b = roomBox3(lv, r), y = b.y1 - 0.62, z = -1.9; return (r.w > 400 ? [r.x + r.w * 0.28, r.x + r.w * 0.72] : [r.x + r.w / 2]).map(x => new Vector3(wx(x), y, z)); };
export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
/** Powtarzalny szum losowy z ziarna. */
export function seeded(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const hashStr = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
