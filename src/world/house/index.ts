import { Color, Group, type BufferGeometry, type Material, type Mesh, type Vector3 } from 'three';
import type { LevelDef } from '../../data/types.ts';
import { OUT, type Cell } from '../cell.ts';
import { buildAround } from './around.ts';
import { beamsMesh, websMesh, type Beam, type Fx, type Web } from './haze.ts';
import { buildLamps } from './lamps.ts';
import { Mason } from './mason.ts';
import { BACK, planOf } from './plan.ts';
import { buildRoof } from './roof.ts';
import { Sky } from './sky.ts';
import { balustrade, buildDoors, shaft, stairs } from './stairs.ts';
import { Papers } from './tex.ts';
import { roomInside, structure } from './walls.ts';

export interface HouseView {
  /** Prostokąt domu w świecie (do kadru kamery). */ bounds: { x0: number; x1: number; y0: number; y1: number };
  obj: Group; /** clock: godziny od 22:00 (0..8), look: punkt, na który patrzy oko-księżyc. */ update(t: number, dt: number, clock: number, look: Vector3): void;
  /** Jasność lampy w pokoju 0..1 (klosz, żarówka). */ lamp(room: string, k: number): void;
  /** Zatrzaśnięte drzwi pokoju 0..1. */ lock(room: string, k: number): void;
  dispose(): void;
}
const NIGHT = new Color('#2d3f60'), DAWN = new Color('#6a5a68'), RISE = 0.6;
/** Budynek z przekrojem, otoczenie i niebo. */
export function buildHouse(lv: LevelDef, cells: Map<string, Cell>): HouseView {
  const obj = new Group(), p = planOf(lv, cells), paps = new Papers(), fx: Fx[] = [], beams: Beam[] = [], webs: Web[] = [], put = (f: Fx) => { fx.push(f); obj.add(f.mesh); };
  for (const q of p.rooms) { const m = new Mason(paps, q.seed * 31 + 7); roomInside(p, q, m); for (const s of p.shafts) { if (s.from === q) { stairs(p, s, m); shaft(p, s, m); } if (s.to === q) balustrade(p, s, m); } obj.add(m.mesh(q.cell, { seed: q.seed, under: q.look.under, core: q.look.core, plaster: q.look.plaster, coreTint: q.look.coreTint })); const { b } = q, R = (a: number, e: number) => m.R(a, e); for (const s of [0, 1]) { const x = s ? b.x1 - 0.1 : b.x0 + 0.1, d = s ? -1 : 1, k = R(0.5, 1.05); webs.push({ o: [x, b.y1 - 0.02, BACK + 0.02], a: [x + d * k, b.y1 - 0.05, BACK + 0.05], b: [x + d * 0.03, b.y1 - k * R(0.7, 1.1), BACK + R(0.1, 0.5)] }); if (m.rnd() < 0.5) webs.push({ o: [x, b.y1 - 0.02, -R(0.8, 2.6)], a: [x + d * R(0.4, 0.8), b.y1 - 0.06, -R(0.8, 2.6)], b: [x + d * 0.02, b.y1 - R(0.4, 0.8), -R(0.4, 2.6)] }); } }
  const out = new Mason(paps, p.seed); structure(p, out); obj.add(out.mesh(OUT, { core: p.st.core, plaster: '#8d8678', coreTint: p.st.coreTint, seed: p.seed }));
  const roof = buildRoof(p, paps, beams); obj.add(roof.obj); const doors = buildDoors(p, paps); obj.add(...doors.obj); put(doors.chains);
  const lamps = buildLamps(p.rooms, paps, beams); obj.add(...lamps.obj);
  // słaba łuna z dolnego pokoju wychodzi przez otwór w stropie
  const rise = p.shafts.filter(s => s.from.lamps.length).map(s => { const b: Beam = { x: (s.x0 + s.x1) / 2, y: s.by - 0.42, z: (s.z0 + s.z1) / 2, h: -1.5, r: 0.62, r0: 0.4, c: s.from.look.lampC, k: RISE, sx: 0, sz: 0 }; beams.push(b); return { b, room: s.from.r.id }; });
  const near = buildAround(p, paps, roof.smoke, beams); obj.add(...near.obj); near.fx.forEach(put); const cones = beamsMesh(beams); put(cones); put(websMesh(webs)); paps.bake();
  const bounds = { x0: p.x0 - 0.6, x1: p.x1 + 0.6, y0: p.yb - 0.9, y1: Math.max(roof.top, p.top) + 0.5 }, sky = new Sky({ box: bounds }); obj.add(sky.mesh);
  return {
    obj, bounds, lock: doors.lock, lamp: (room, k) => { lamps.set(room, k); for (const q of rise) if (q.room === room) q.b.k = k * RISE; },
    update: (t, dt, clock, look) => { lamps.step(t); doors.step(t); roof.step(t, dt); cones.sync(); near.step(t, dt); sky.step(dt, clock, look); const dawn = Math.max(0, Math.min(1, (clock - 6.4) / 1.5)); near.dawn(dawn); OUT.u.lAmb.value.copy(NIGHT).lerp(DAWN, dawn); },
    dispose: () => { obj.traverse(o => { const m = o as Mesh; if (m.isMesh) { (m.geometry as BufferGeometry).dispose(); for (const q of [m.material].flat() as Material[]) q.dispose(); } }); fx.forEach(f => f.dispose()); sky.dispose(); paps.dispose(); OUT.u.lAmb.value.set('#1a2436'); OUT.u.lLampA.value.set(0, 0, 0, 0); OUT.u.lLampB.value.set(0, 0, 0, 0); },
  };
}
