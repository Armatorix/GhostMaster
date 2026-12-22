import { Group, Mesh, SkinnedMesh, Vector3 } from 'three';
import type { DemonId } from '../data/types.ts';
import { DEMONS } from '../data/demons.ts';
import { PROPS } from '../data/props.ts';
import { floorY } from '../sim/nav.ts';
import type { Anchor, Person, Sim, SimEvent } from '../sim/sim.ts';
import { Cell, OUT } from './cell.ts';
import { DemonRig } from './demons/base.ts';
import { SPECS } from './demons/index.ts';
import { Flux } from './flux.ts';
import { castFx, warmFx, type Room3, type Victim } from './fx/index.ts';
import { rites } from './fx/rites.ts';
import { buildHouse, type HouseView } from './house/index.ts';
import { buildSeal } from './house/seal.ts';
import { buildPerson, loadPeople, type PersonPose, type PersonRig } from './people/index.ts';
import { buildProp, type PropRig } from './props/index.ts';
import { FLOOR, S, Z, damp, hashStr, lampSpots, roomBox3, wx, wy } from './units.ts';
import type { World } from './world.ts';

export interface Hover { seal?: boolean; anchor?: Anchor; person?: string; room?: string; demon?: DemonId }
interface Prop3 { rig: PropRig; at: Vector3; anchor: string; kick: number; k: number; cast: number; w: number; h: number; room: string }
interface Body { rig: PersonRig; cell: Cell; pos: Vector3; yaw: number; lane: number; v: number; jolt: number; since: number; victim: Victim; look: Vector3; lost: boolean }
interface Spook { rig: DemonRig; cell: Cell; home: string | null; at: Vector3; cast: number; tier: number; since: number; power: number; look: Vector3 }
const LAMP = 13, HEAD = new Vector3();

/** Demony tej nocy: drużyna i ten spod talizmanu. */
const cast = (sim: Sim) => [...new Set([...sim.demons.map(d => d.id), ...(sim.level.seal.demon ? [sim.level.seal.demon] : [])])];
/** Jedna noc w 3D: czyta stan symulacji i pokazuje go. Niczego w symulacji nie zmienia. */
export class Stage {
  readonly obj = new Group(); readonly flux: Flux; readonly sim: Sim; readonly world: World; readonly house: HouseView; private cells = new Map<string, Cell>(); readonly rooms = new Map<string, Room3>(); private props: Prop3[] = []; private bodies = new Map<string, Body>(); private spooks = new Map<DemonId, Spook>(); private light = new Map<string, number>(); private flick = new Map<string, number>(); private lockK = new Map<string, number>(); private calm: boolean; private eye = new Vector3(); private freed: DemonRig | null = null; readonly sealAt = new Vector3(); private seal: ReturnType<typeof buildSeal>; /** Zwolnienie czasu przy koszmarze. */ slowmo = 1; private slowT = 0;

  static async load(sim: Sim) { await Promise.all([loadPeople(), ...cast(sim).map(id => DemonRig.load(SPECS[id]))]); }
  static async build(world: World, sim: Sim, calm: boolean) { await Stage.load(sim); const models = new Map<DemonId, Awaited<ReturnType<typeof DemonRig.load>>>(); for (const id of cast(sim)) models.set(id, await DemonRig.load(SPECS[id])); return new Stage(world, sim, calm, models); }
  private constructor(world: World, sim: Sim, calm: boolean, models: Map<DemonId, Awaited<ReturnType<typeof DemonRig.load>>>) {
    this.world = world; this.sim = sim; this.calm = calm; this.flux = new Flux(calm); this.obj.add(this.flux.obj); const lv = sim.level;
    for (const r of lv.rooms) { const b = roomBox3(lv, r), c = new Cell(b); c.lamps(r.unlit ? [] : lampSpots(lv, r), r.unlit ? 0 : LAMP); this.cells.set(r.id, c); this.light.set(r.id, r.unlit ? 0 : 1); this.rooms.set(r.id, { id: r.id, box: b, cell: c, lit: !r.unlit, flicker: s => this.flick.set(r.id, s), props: [] }); }
    this.house = buildHouse(lv, this.cells); this.obj.add(this.house.obj);
    for (const r of lv.rooms) r.props.forEach((p, i) => { const info = PROPS[p.kind], cell = this.cells.get(r.id)!, rig = buildProp(p.kind, cell, hashStr(`${lv.id}${r.id}${i}`)), at = new Vector3(wx(r.x + p.x), wy(floorY(lv, r.floor) - info.lift), Z.back + 0.02); rig.obj.position.copy(at); this.obj.add(rig.obj); const o: Prop3 = { rig, at, anchor: `${r.id}:${i}`, kick: 0, k: 0, cast: 0, w: info.w * S, h: info.h * S, room: r.id }; this.props.push(o); this.rooms.get(r.id)!.props.push({ at: new Vector3(at.x, at.y + o.h / 2, at.z + rig.depth / 2), w: o.w, h: o.h, kind: p.kind, kick: k => { o.kick = Math.max(o.kick, k); } }); });
    for (const p of sim.people) { const cell = new Cell(), rig = buildPerson(p.def, cell), h = hashStr(p.def.id); this.obj.add(rig.obj); const b: Body = { rig, cell, pos: new Vector3(wx(p.x), wy(p.y), Z.walkFar + ((h % 100) / 100) * (Z.walkNear - Z.walkFar)), yaw: 0, lane: Z.walkFar + ((h % 100) / 100) * (Z.walkNear - Z.walkFar), v: 0, jolt: 0, since: 99, look: new Vector3(), lost: false, victim: { id: p.def.id, room: p.room, phobias: p.def.phobias, head: () => rig.head(new Vector3()), feet: () => b.pos.clone(), chest: () => b.pos.clone().setY(b.pos.y + 1.25) } }; cell.follow(this.cells.get(p.room)!, 1); this.bodies.set(p.def.id, b); }
    for (const d of sim.demons) { const cell = new Cell(), rig = new DemonRig(d.id, SPECS[d.id], models.get(d.id)!, cell); rig.showGoal = 0; this.obj.add(rig.obj); this.spooks.set(d.id, { rig, cell, home: null, at: new Vector3(), cast: 0, tier: 0, since: 99, power: 0, look: new Vector3() }); this.flux.light(rig.glow.at, rig.flux, 1, 5.5, 1e9, () => rig.glow.power); }
    const s = lv.seal, sr = this.rooms.get(s.room)!; this.sealAt.set(sr.box.x0 + s.x * S, sr.box.y0 + 2.4, Z.back + 0.12); this.seal = buildSeal(lv, this.cells.get(s.room)!); this.seal.obj.position.set(this.sealAt.x, this.sealAt.y, Z.back + 0.01); this.obj.add(this.seal.obj); if (s.demon) { const rig = new DemonRig(s.demon, SPECS[s.demon], models.get(s.demon)!, new Cell()); rig.showGoal = 0; this.freed = rig; this.obj.add(rig.obj); }
    world.frameMoon(this.house.bounds); world.mount(this.obj); this.step(0, 0);
  }

  // ------------------------------------------------------------ miejsca
  /** Demon staje obok mebla, a nie przed nim: po stronie, gdzie jest luźniej i gdzie nie zasłonią go schody. */
  demonSpot(a: Anchor, out = new Vector3()) {
    const p = this.props.find(q => q.anchor === a.id)!, r = this.rooms.get(a.room)!, lv = this.sim.level, x = wx(a.x), off = (a.w * S) / 2 + 0.3, lo = r.box.x0 + 1, hi = r.box.x1 - 1; let best = -1e9, bx = x;
    for (const d of [1, -1]) {
      const want = x + d * off, c = Math.max(lo, Math.min(hi, want)); let score = -Math.abs(c - want) * 3;
      for (const o of this.props) if (o !== p && o.room === a.room) score -= Math.max(0, o.w / 2 + 0.55 - Math.abs(o.at.x - c));
      for (const q of lv.stairs) if (q.from === a.room) { const m = wx((q.x0 + q.x1) / 2), h = (Math.abs(q.x1 - q.x0) * S) / 2 + 0.5; score -= Math.max(0, h - Math.abs(m - c)) * 1.4; }
      if (score > best) { best = score; bx = c; }
    }
    return out.set(bx, r.box.y0, Z.back + Math.min(p.rig.depth, 1) + 0.45);
  }
  /** Znacznik nad meblem. */
  markAt(a: Anchor, out = new Vector3()) { return out.set(wx(a.x), wy(a.y) + a.h * S + 0.42, Z.back + 0.7); }
  headOf(id: string, out = new Vector3()) { return this.bodies.get(id)!.rig.head(out); }
  screen(v: Vector3) { const p = HEAD.copy(v).project(this.world.cam.cam); return { x: (p.x * 0.5 + 0.5) * this.world.cam.w, y: (0.5 - p.y * 0.5) * this.world.cam.h }; }
  /** Piksele na metr w danym miejscu. */
  ppm(v: Vector3) { return this.world.cam.h / (2 * v.distanceTo(this.world.cam.cam.position) * Math.tan((this.world.cam.cam.fov * Math.PI) / 360)); }

  pick(px: number, py: number, sel: DemonId | null, touch = false): Hover {
    const out: Hover = {}, tol = touch ? 14 : 4, v = new Vector3(), cam = this.world.cam;
    const ray = v.set((px / cam.w) * 2 - 1, 1 - (py / cam.h) * 2, 0.5).unproject(cam.cam).sub(cam.cam.position).normalize(), o = cam.cam.position; for (const z of [-DEPTHMID, -3.9]) { const k = (z - o.z) / ray.z, x = o.x + ray.x * k, y = o.y + ray.y * k; for (const r of this.rooms.values()) if (!out.room && x > r.box.x0 && x < r.box.x1 && y > r.box.y0 - 0.2 && y < r.box.y0 + FLOOR) out.room = r.id; }
    let best = 1e9; for (const p of this.sim.people) if (p.mood !== 'gone') { const b = this.bodies.get(p.def.id)!, f = this.screen(b.pos), h = this.screen(b.victim.head()), m = this.ppm(b.pos), L = Math.hypot(h.x - f.x, h.y - f.y) || 1, t = Math.max(0, Math.min(1, ((px - f.x) * (h.x - f.x) + (py - f.y) * (h.y - f.y)) / (L * L))), d = Math.hypot(px - f.x - (h.x - f.x) * t, py - f.y - (h.y - f.y) * t); if (d < 0.36 * m + tol && d < best) { best = d; out.person = p.def.id; } }
    if (!this.sim.sealBroken) { const s = this.screen(this.sealAt); if (Math.hypot(px - s.x, py - s.y) < 0.5 * this.ppm(this.sealAt) + tol) out.seal = true; }
    // pieczęć mebla ma pierwszeństwo, chyba że palec jest bliżej człowieka: na telefonie stoją tuż obok siebie
    if (sel) { let bd = 1e9; const w = new Vector3(); for (const a of this.sim.anchors) if (this.sim.canInhabit(sel, a)) { const m = this.screen(this.markAt(a, w)), dm = Math.hypot(px - m.x, py - m.y), k = this.ppm(w), q = this.screen(w.set(wx(a.x), wy(a.y) + (a.h * S) / 2, Z.back + 0.5)), inside = Math.abs(px - q.x) < (a.w * S * k) / 2 + tol && Math.abs(py - q.y) < (a.h * S * k) / 2 + tol, d = dm < (out.person && best < dm ? 16 : 24 + tol) ? dm - 1000 : inside && !out.person ? dm : 1e9; if (d < bd) { bd = d; out.anchor = a; } } }
    if (!out.anchor && !out.person) for (const d of this.sim.demons) if (d.anchor) { const s = this.spooks.get(d.id)!, q = this.screen(s.at.clone().setY(s.at.y + 0.9)), k = this.ppm(s.at); if (Math.abs(px - q.x) < 0.7 * k + tol && Math.abs(py - q.y) < 1.1 * k + tol) out.demon = d.id; }
    return out;
  }

  // ------------------------------------------------------------ zdarzenia
  on(e: SimEvent) {
    const f = this.flux, cam = this.world.cam;
    switch (e.type) {
      case 'cast': {
        const s = this.spooks.get(e.demon)!, def = DEMONS[e.demon]; s.cast = def.powers.indexOf(e.power); s.tier = e.power.tier; s.since = 0; const pr = this.props.find(p => p.anchor === this.sim.demon(e.demon).anchor?.id); if (pr) pr.cast = 1;
        const vs = this.sim.people.filter(p => p.mood !== 'gone' && !p.outside && e.rooms.includes(p.room)).map(p => this.bodies.get(p.def.id)!.victim), room = this.rooms.get(e.room)!;
        castFx(e.power.fx, { flux: f, cam, demon: s.rig, from: s.at.clone().setY(s.at.y + 1), room, rooms: [room, ...e.rooms.filter(r => r !== e.room).map(r => this.rooms.get(r)!)], victims: vs, target: e.target ? this.bodies.get(e.target)!.victim : undefined, tier: e.power.tier, color: SPECS[e.demon].flux, color2: SPECS[e.demon].flux2, calm: this.calm });
        if (e.power.tier === 3 && !this.calm) { this.slowT = 0.75; cam.lunge(e.target ? this.bodies.get(e.target)!.victim.chest() : s.at.clone().setY(s.at.y + 1.2), 1.5, 0.3); } break;
      }
      case 'scare': { const b = this.bodies.get(e.person)!; b.since = 0; b.jolt = Math.min(1, e.fear / 32); const near = this.nearest(b.pos); if (near && e.fear > 3) rites.harvest(f, near.rig, b.victim.chest, Math.min(1, e.fear / 45)); break; }
      case 'panic': rites.panic(f, cam, this.bodies.get(e.person)!.victim.head); break;
      case 'left': rites.gone(f, this.bodies.get(e.person)!.pos.clone().setY(1)); break;
      case 'banish': { const s = this.spooks.get(e.demon)!; rites.banish(f, s.rig, s.at.clone().setY(s.at.y + 1)); break; }
      case 'seal': { rites.seal(f, cam, this.sealAt, e.demon ? SPECS[e.demon].flux : '#ffe2a0'); if (this.freed) { const r = this.freed; r.obj.position.set(this.sealAt.x, this.rooms.get(this.sim.level.seal.room)!.box.y0, -2.6); r.showGoal = 1; f.after(2.4, () => { r.showGoal = 0; f.fly(r.obj.position.clone().setY(r.obj.position.y + 1), new Vector3(this.sealAt.x, this.house.bounds.y1 + 6, 4), { color: r.flux, color2: r.flux2, n: 10, dur: 1.4, width: 0.22, swirl: 0.9 }); }); } break; }
      case 'light': this.flick.set(e.room, 0.5); break;
    }
  }
  private nearest(p: Vector3) { let best: Spook | null = null, d = 1e9; for (const s of this.spooks.values()) if (s.home) { const q = s.at.distanceTo(p); if (q < d) { d = q; best = s; } } return best; }

  /** Za ekranem ładowania: rysuje raz wszystko, co na razie ukryte, żeby pierwsza moc i pierwszy demon nie zacięły gry. */
  async warm() {
    const rigs = [...this.spooks.values()].map(s => s.rig); if (this.freed) rigs.push(this.freed); const was = rigs.map(r => r.obj.visible); warmFx(this.flux); for (const r of rigs) r.obj.visible = true;
    await this.world.prepare();
    for (let i = 0; i < 4; i++) { for (const r of rigs) r.obj.visible = true; this.flux.step(0.001, 0); this.world.render(0, this.flux); } rigs.forEach((r, i) => { r.obj.visible = was[i]; });
  }

  // ------------------------------------------------------------ klatka
  /** real: czas rzeczywisty, dt: czas gry (0 w pauzie). */
  step(real: number, dt: number) {
    const sim = this.sim, f = this.flux, t = this.world.time; this.slowT = Math.max(0, this.slowT - real); this.slowmo = damp(this.slowmo, this.slowT > 0 ? 0.35 : 1, 9, real);
    for (const r of this.rooms.values()) {
      const rs = sim.rooms.get(r.id)!; r.lit = rs.light; let v = damp(this.light.get(r.id)!, rs.light ? 1 : 0, 9, real); this.light.set(r.id, v); const fl = this.flick.get(r.id); if (fl !== undefined) { const n = fl - dt; if (n <= 0) this.flick.delete(r.id); else this.flick.set(r.id, n); v *= Math.sin(t * 34) > 0 || Math.sin(t * 13) > 0.6 ? 1 : 0.08; } v *= 0.94 + 0.06 * Math.sin(t * 9 + r.box.x0); r.cell.dim(v * LAMP); this.house.lamp(r.id, v * (1 - (r.dim ?? 0)));
      const l = damp(this.lockK.get(r.id) ?? 0, sim.t < rs.lockUntil ? 1 : 0, 8, real); this.lockK.set(r.id, l); this.house.lock(r.id, l);
    }
    for (const d of sim.demons) this.guard(d.id, () => this.demon(this.spooks.get(d.id)!, d.anchor, real, dt, t));
    for (const p of sim.people) this.guard(p.def.id, () => this.person(this.bodies.get(p.def.id)!, p, real, dt, t));
    for (const p of this.props) { const on = sim.demons.some(d => d.anchor?.id === p.anchor); p.k = damp(p.k, on ? 1 : 0, 4, real); p.cast = Math.max(0, p.cast - dt * 0.8); p.kick = Math.max(0, p.kick - dt * 1.2); this.guard(p.anchor, () => p.rig.haunt?.(t, p.k, Math.max(p.cast, p.kick) * (this.calm ? 0.4 : 1))); }
    if (this.freed && this.freed.show + this.freed.showGoal > 0.01) this.freed.update(real, t, { power: 0.5, cast: 3, tier: 3, since: 1, look: this.world.cam.cam.position, near: 1, chosen: false, calm: this.calm }, f);
    rites.ambient(f, [...this.rooms.values()], dt); const e = sim.focus ? this.bodies.get(sim.focus)!.pos : this.nearest(this.eye)?.at; if (e) this.eye.lerp(e, 0.03); this.house.update(t, real, sim.clock, this.eye); this.seal.update(t, sim.seal / sim.level.seal.need, sim.sealBroken); f.step(dt, real);
  }
  private broken = new Set<string>();
  /** Błąd jednej postaci albo mebla nie może zatrzymać nocy: zgłaszamy go raz i gramy dalej. */
  private guard(id: string, step: () => void) { try { step(); } catch (e) { if (!this.broken.has(id)) { this.broken.add(id); console.error(`${id}:`, e); } } }
  private demon(s: Spook, a: Anchor | null, real: number, dt: number, t: number) {
    if ((a?.id ?? null) !== s.home) {
      const from = s.home ? s.at.clone().setY(s.at.y + 0.9) : new Vector3(this.house.bounds.x0 - 3, this.house.bounds.y1 + 3, 5); s.home = a?.id ?? null; s.rig.showGoal = 0;
      if (a) { this.demonSpot(a, s.at); const to = s.at.clone().setY(s.at.y + 0.9), home = s.home; rites.travel(this.flux, s.rig, from, to, () => { if (s.home !== home) return; s.rig.obj.position.copy(s.at); s.rig.show = 0; s.rig.showGoal = 1; rites.arrive(this.flux, s.rig, to, this.rooms.get(a.room)!); }); s.cell.follow(this.cells.get(a.room)!, 1); }
    }
    if (a) s.cell.follow(this.cells.get(a.room)!, 1); s.since += dt; s.power = s.since < 0.15 ? s.since / 0.15 : Math.max(0, 1 - (s.since - 0.15) / (0.9 + 0.35 * s.tier)); let near = 0, best = 1e9; for (const b of this.bodies.values()) if (!b.lost && Math.abs(b.pos.y - s.at.y) < 1.5) { const d = b.pos.distanceTo(s.at); if (d < best) { best = d; s.look.lerp(b.victim.head(), 0.15); } } if (best < 9) near = Math.max(0, 1 - best / 6); else s.look.lerp(this.world.cam.cam.position, 0.03);
    s.rig.update(real, t, { power: s.power, cast: s.cast, tier: s.tier, since: s.since, look: s.look, near, chosen: false, calm: this.calm }, dt > 0 ? this.flux : null);
  }
  private person(b: Body, p: Person, real: number, dt: number, t: number) {
    if (p.mood === 'gone') { b.lost = true; b.rig.obj.visible = false; return; }
    const lv = this.sim.level, r = lv.rooms.find(q => q.id === p.room)!, box = this.rooms.get(p.room)!.box, stairs = p.stairT > 0, step = p.path[0], next = p.path[1]; let z = b.lane, act: PersonPose['act'] = 'stand', yaw: number | null = null, lift = 0;
    const st = stairs ? null : step?.kind === 'stairs' ? step : next?.kind === 'stairs' ? next : null, dr = step?.kind === 'door' || step?.kind === 'exit' ? step : next?.kind === 'door' || next?.kind === 'exit' ? next : null; if (stairs) { z = Z.stairs; act = 'stairs'; } else if (st && Math.abs(p.x - st.x0) < 60) z = Z.stairs; else if (p.outside || (dr && Math.abs(p.x - dr.x) < 55)) z = Z.door;
    if (!p.moving && !p.outside) { const rest = r.props.find(q => PROPS[q.kind].rest && Math.abs(r.x + q.x - p.x) < 14), rg = rest ? this.props.find(q => q.anchor === `${r.id}:${r.props.indexOf(rest)}`)!.rig : null; if (p.mood === 'sleep' && rg?.rest) { act = 'sleep'; z = Z.back + rg.rest.z; lift = rg.rest.y; yaw = 0; } else if (p.mood === 'calm' && rest && PROPS[rest.kind].rest === 'sit' && rg?.rest) { act = 'sit'; z = Z.back + rg.rest.z; lift = rg.rest.y; yaw = 0; } else if (p.mood === 'ritual') act = 'ritual'; else if (p.mood === 'search') act = this.sim.t < p.stuckUntil ? 'look' : 'search'; else if (p.mood === 'startled') act = 'startled'; else if (p.mood === 'look') act = 'look'; }
    if (p.mood === 'search' && p.moving) act = 'search'; const x = wx(p.x), y = wy(p.y), ox = b.pos.x, oz = b.pos.z; if (Math.abs(x - b.pos.x) > 1.5) { b.pos.x = x; b.pos.z = z; } b.pos.x = x; b.pos.y = y; b.pos.z = damp(b.pos.z, z, p.running ? 7 : 4, dt); const vx = dt > 0 ? (b.pos.x - ox) / dt : 0, vz = dt > 0 ? (b.pos.z - oz) / dt : 0; if (dt > 0) b.v = damp(b.v, Math.hypot(vx, vz), 14, dt);
    const s = this.nearest(b.pos), same = s && Math.abs(s.at.y - b.pos.y) < 1.5 && s.at.distanceTo(b.pos) < 7; b.look.lerp(same ? s.at.clone().setY(s.at.y + 1.1) : HEAD.set(b.pos.x + p.dir * 4, b.pos.y + 1.5, 1), 0.1); if (yaw === null) yaw = p.moving && b.v > 0.15 ? Math.atan2(vx, vz) : p.mood === 'startled' || p.mood === 'ritual' ? Math.atan2(b.look.x - b.pos.x, b.look.z - b.pos.z) : p.dir * 0.75; let dy = yaw - b.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); b.yaw += dy * (1 - Math.exp(-9 * real));
    b.since += dt; b.jolt = b.since > 1.6 ? 0 : b.jolt; b.victim.room = p.room; b.cell.follow(p.outside ? OUT : this.cells.get(p.room)!, dt ? 1 - Math.exp(-7 * dt) : 0); void box; const o = b.rig.obj; o.position.set(b.pos.x, b.pos.y + lift, b.pos.z); o.rotation.y = b.yaw;
    const scare = p.mood === 'panic' ? 3 : p.fear > 55 || p.mood === 'startled' || p.mood === 'flee' ? 2 : p.unease > 45 || p.fear > 22 ? 1 : 0; b.rig.update(dt, t, { speed: p.moving ? b.v : 0, run: p.running || p.mood === 'panic', scare, unease: p.unease / 100, fear: Math.min(1, p.fear / 100), act, since: b.since, jolt: b.jolt, look: b.look, stone: this.sim.t < p.stoneUntil }); if (p.mood === 'ritual' && p.target) rites.ritual(this.flux, b.victim.chest, this.spooks.get(p.target)!.rig, p.ritual / 6.5, dt);
  }
  /** Zwalnia pamięć karty. Geometrie demonów zostają, bo wspólny model służy następnej nocy. */
  dispose() {
    const shared = new Set<unknown>(); for (const r of [...[...this.spooks.values()].map(s => s.rig), ...(this.freed ? [this.freed] : [])]) for (const m of r.built.meshes) shared.add(m.geometry); // te siatki należą do modelu i wrócą następnej nocy
    this.flux.clear(); this.world.mount(null); this.house.dispose(); this.seal.dispose(); for (const b of this.bodies.values()) b.rig.dispose();
    this.obj.traverse(o => { if (!(o instanceof Mesh)) return; if (o instanceof SkinnedMesh) o.skeleton.dispose(); if (!shared.has(o.geometry)) o.geometry.dispose(); for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose(); });
  }
}
const DEPTHMID = 1.2;
