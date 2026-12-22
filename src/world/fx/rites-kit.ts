import { Color, Mesh, PlaneGeometry, Vector3, Vector4, type ColorRepresentation, type IUniform } from 'three';
import type { DemonRig } from '../demons/base.ts';
import type { At, Flux } from '../flux.ts';
import { FXU, fxMat, toFx } from '../fxlayer.ts';
import { DEPTH } from '../units.ts';
import type { Room3 } from './index.ts';

/** Wspólne klocki rytuałów: pamięć domu, żyły na ścianach, płaskie widma z własnym shaderem, ruch. */
export const R = (a = -1, b = 1) => a + Math.random() * (b - a);
export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (a: number, b: number, x: number) => { const k = clamp((x - a) / Math.max(1e-4, b - a)); return k * k * (3 - 2 * k); };
export const val = (a: At) => (typeof a === 'function' ? a() : a);
export const now = () => FXU.fClock.value as number;
/** Tuż przed tylną ścianą. */
export const WALL = -DEPTH + 0.1;
export const COLD = '#62b2ff', PALE = '#cdeaff', GOLD = '#ffb94f', BLESSED = '#fff0c4';

/** Siedlisko demona: potrzebne nitkom sączącym się z mebla i kadzidłu. */
export interface Home { room: Room3; prop: Room3['props'][number] | null; at: Vector3; next: number }
export interface Noose { last: number; k: number; hand: At; done: boolean }
export interface State { rooms: Room3[]; homes: Map<DemonRig, Home>; nooses: Map<DemonRig, Noose>; fed: Map<DemonRig, number>; acc: Record<string, number>; warm: boolean }
const ALL = new WeakMap<Flux, State>();
/** Rytuały nie dostają listy pokoi, więc `ambient` zapisuje ją tutaj raz na klatkę. */
export const state = (f: Flux) => { let s = ALL.get(f); if (!s) ALL.set(f, (s = { rooms: [], homes: new Map(), nooses: new Map(), fed: new Map(), acc: {}, warm: false })); return s; };
export const roomAt = (s: State, p: Vector3) => s.rooms.find(r => p.x > r.box.x0 && p.x < r.box.x1 && p.y > r.box.y0 && p.y < r.box.y1) ?? null;
export const topOf = (s: State) => s.rooms.reduce((a, r) => Math.max(a, r.box.y1), 3);
/** Potrząsa meblami w promieniu r, słabiej im dalej. */
export function shove(room: Room3 | null, at: Vector3, r: number, k: number) { if (room) for (const p of room.props) { const d = Math.hypot(p.at.x - at.x, p.at.y - at.y); if (d < r) p.kick(k * (1 - d / r) + k * 0.15); } }

const TURN = new WeakMap<Room3, [object | null, object | null]>();
export interface VeinOpts { /** Promień w metrach w czasie k 0..1. */ r: (k: number) => number; /** Siła w czasie k. */ k: (k: number) => number; dur: number; slot?: 0 | 1 }
/** Żyły fluxu na ścianach pokoju. Nowsze przejmują miejsce starszych. */
export function veins(f: Flux, room: Room3 | null, at: At, color: ColorRepresentation, o: VeinOpts) {
  if (!room) return; const slot = o.slot ?? 1, me = {}, t = TURN.get(room) ?? [null, null], c = new Color(color); TURN.set(room, t); t[slot] = me;
  f.loop(o.dur, (_dt, k) => { if (t[slot] === me) room.cell.veins(slot, val(at), Math.max(0.01, o.r(k)), c, Math.max(0, o.k(k))); }, () => { if (t[slot] === me) { t[slot] = null; room.cell.veins(slot, val(at), 0.01, c, 0); } });
}

// ------------------------------------------------------------------ widma na płaskich tabliczkach
const PLANE = new PlaneGeometry(1, 1), SHEET = 'uniform float uK, uT, uP, uS; uniform vec2 uSize; uniform vec3 uA, uB; uniform vec4 uX;';
/** face: 'cam' zwrócone do kamery, 'pole' pionowe i zwrócone do kamery, 'wall' na tylnej ścianie, 'floor' na podłodze. */
export type Face = 'cam' | 'pole' | 'wall' | 'floor';
const VERT = `varying vec2 vQ; ${SHEET} uniform float uFace;
  void main(){ vQ = position.xy*2.; vec3 o = vec3(modelMatrix[3]); vec2 q = position.xy*uSize; if (uFace > 2.5) { gl_Position = projectionMatrix * viewMatrix * vec4(o + vec3(q.x, 0., -q.y), 1.); return; } if (uFace > 1.5) { gl_Position = projectionMatrix * viewMatrix * vec4(o + vec3(q, 0.), 1.); return; }
    if (uFace > .5) { vec3 e = cameraPosition - o; vec3 r = normalize(vec3(e.z, 0., -e.x)); gl_Position = projectionMatrix * viewMatrix * vec4(o + r*q.x + vec3(0., q.y, 0.), 1.); return; } vec4 mv = viewMatrix * vec4(o, 1.); mv.xy += q; gl_Position = projectionMatrix * mv; }`;
interface Plate { mesh: Mesh; u: { uK: IUniform<number>; uT: IUniform<number>; uP: IUniform<number>; uS: IUniform<number>; uSize: IUniform<{ x: number; y: number }>; uA: IUniform<Color>; uB: IUniform<Color>; uX: IUniform<Vector4>; uFace: IUniform<number> } }
const FREE = new Map<string, Plate[]>(), SRC = new Map<string, string>();
/**
 * Zapisuje shader widma pod nazwą. Fragment ma vQ (-1..1), uK (0..1 życia), uT (sekundy), uP (moc), uS (ziarno), uA, uB (kolory), uX (dowolne) i zwraca kolor przemnożony przez krycie.
 */
export const plate = (id: string, frag: string) => { SRC.set(id, frag); return id; };
function take(id: string): Plate {
  const old = FREE.get(id)?.pop(); if (old) return old;
  const u: Plate['u'] = { uK: { value: 0 }, uT: { value: 0 }, uP: { value: 1 }, uS: { value: 0 }, uSize: { value: { x: 1, y: 1 } }, uA: { value: new Color() }, uB: { value: new Color() }, uX: { value: new Vector4() }, uFace: { value: 0 } };
  const mesh = toFx(new Mesh(PLANE, fxMat({ uniforms: u as unknown as Record<string, IUniform>, vert: VERT, frag: `varying vec2 vQ; ${SHEET}\n${SRC.get(id)}`, side: 2 }))); mesh.frustumCulled = false; return { mesh, u };
}
export interface PlateOpts { at: At; w: number; h: number; dur: number; face?: Face; color?: ColorRepresentation; color2?: ColorRepresentation; power?: (k: number) => number; order?: number; each?: (p: Plate, k: number, t: number) => void }
export function show(f: Flux, id: string, o: PlateOpts) {
  const p = take(id), u = p.u; u.uS.value = Math.random() * 50; u.uSize.value = { x: o.w, y: o.h }; u.uA.value.set(o.color ?? COLD); u.uB.value.set(o.color2 ?? PALE); u.uFace.value = { cam: 0, pole: 1, wall: 2, floor: 3 }[o.face ?? 'cam']; u.uK.value = 0; u.uT.value = 0; u.uP.value = 0; p.mesh.renderOrder = o.order ?? 3; p.mesh.position.copy(val(o.at)); f.obj.add(p.mesh);
  f.loop(o.dur, (_dt, k, t) => { u.uK.value = k; u.uT.value = t; u.uP.value = o.power ? o.power(k) : 1; p.mesh.position.copy(val(o.at)); o.each?.(p, k, t); }, () => { f.obj.remove(p.mesh); let q = FREE.get(id); if (!q) FREE.set(id, (q = [])); q.push(p); });
}
/** Kompiluje wszystkie shadery zawczasu, żeby pierwsza panika nie szarpnęła obrazem. */
export function warm(f: Flux) { for (const id of SRC.keys()) show(f, id, { at: V(0, -50, 0), w: 0.01, h: 0.01, dur: 0.05, power: () => 0 }); }
