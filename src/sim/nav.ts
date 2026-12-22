import type { LevelDef, RoomDef, StairDef } from '../data/types.ts';

export const FLOOR_H = 180;
export const SLAB = 14;

export type Step =
  | { kind: 'walk'; x: number }
  | { kind: 'door'; to: string; x: number }
  | { kind: 'stairs'; to: string; x0: number; x1: number }
  | { kind: 'exit'; side: 'L' | 'R'; x: number };

interface Edge { to: string; step: Step; at: number; land: number; cost: number }

/** Graf pokoi: drzwi między sąsiadami na piętrze i schody między piętrami. */
export class Nav {
  readonly edges = new Map<string, Edge[]>();
  readonly rooms = new Map<string, RoomDef>();
  readonly level: LevelDef;
  readonly exits: { room: string; side: 'L' | 'R'; x: number }[] = [];

  constructor(level: LevelDef) {
    this.level = level;
    for (const r of level.rooms) { this.rooms.set(r.id, r); this.edges.set(r.id, []); }
    for (const a of level.rooms) for (const b of level.rooms) {
      if (a.floor === b.floor && a.x + a.w === b.x) {
        this.link(a.id, b.id, { kind: 'door', to: b.id, x: b.x }, b.x, b.x);
        this.link(b.id, a.id, { kind: 'door', to: a.id, x: b.x }, b.x, b.x);
      }
    }
    for (const s of level.stairs) this.addStair(s);
    const ground = level.rooms.filter(r => r.floor === level.ground).sort((a, b) => a.x - b.x);
    for (const side of level.exits) {
      const r = side === 'L' ? ground[0] : ground[ground.length - 1];
      this.exits.push({ room: r.id, side, x: side === 'L' ? r.x : r.x + r.w });
    }
  }

  private link(from: string, to: string, step: Step, at: number, land: number, extra = 0) {
    this.edges.get(from)!.push({ to, step, at, land, cost: extra });
  }

  private addStair(s: StairDef) {
    const d = Math.hypot(s.x1 - s.x0, FLOOR_H) * 1.3;
    this.link(s.from, s.to, { kind: 'stairs', to: s.to, x0: s.x0, x1: s.x1 }, s.x0, s.x1, d);
    this.link(s.to, s.from, { kind: 'stairs', to: s.from, x0: s.x1, x1: s.x0 }, s.x1, s.x0, d);
  }

  neighbours(room: string): string[] {
    return this.edges.get(room)!.map(e => e.to);
  }

  /** Najkrótsza droga z punktu (room, x) do punktu (target, tx). */
  path(room: string, x: number, target: string, tx: number): Step[] | null {
    const dist = new Map<string, number>([[room, 0]]);
    const pos = new Map<string, number>([[room, x]]);
    const prev = new Map<string, { room: string; edge: Edge }>();
    const open = new Set([room]);
    const done = new Set<string>();
    while (open.size) {
      let cur = '', best = Infinity;
      for (const r of open) if (dist.get(r)! < best) { best = dist.get(r)!; cur = r; }
      if (cur === target) break;
      open.delete(cur); done.add(cur);
      for (const e of this.edges.get(cur)!) {
        if (done.has(e.to)) continue;
        const d = best + Math.abs(e.at - pos.get(cur)!) + e.cost + 1;
        if (d < (dist.get(e.to) ?? Infinity)) {
          dist.set(e.to, d); pos.set(e.to, e.land); prev.set(e.to, { room: cur, edge: e }); open.add(e.to);
        }
      }
    }
    if (!dist.has(target)) return null;
    const steps: Step[] = [{ kind: 'walk', x: tx }];
    for (let r = target; r !== room;) {
      const p = prev.get(r)!;
      steps.unshift({ kind: 'walk', x: p.edge.at }, p.edge.step);
      r = p.room;
    }
    return steps;
  }

  pathOut(room: string, x: number): Step[] {
    let best: Step[] | null = null, bestLen = Infinity;
    for (const ex of this.exits) {
      const p = this.path(room, x, ex.room, ex.x);
      if (!p) continue;
      let len = 0, cx = x;
      for (const s of p) {
        if (s.kind === 'walk') { len += Math.abs(s.x - cx); cx = s.x; }
        else if (s.kind === 'stairs') { len += FLOOR_H; cx = s.x1; }
      }
      if (len < bestLen) { bestLen = len; best = [...p, { kind: 'exit', side: ex.side, x: ex.x }]; }
    }
    return best!;
  }
}

/** Wysokość podłogi (y w dół) dla kondygnacji. */
export const floorY = (level: LevelDef, floor: number) => -(floor - level.ground) * FLOOR_H;
