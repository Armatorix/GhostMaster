import type { ChapterId, DemonId, LevelDef, PersonDef, PowerDef, RoomDef, Tag, AnchorType, PropKind } from '../data/types.ts';
import { DEMONS } from '../data/demons.ts';
import { CHAPTERS } from '../data/levels.ts';
import { PROPS } from '../data/props.ts';
import { Nav, floorY, FLOOR_H, type Step } from './nav.ts';
import * as L from './lines.ts';
import type { Txt } from '../i18n.ts';

export const MAX_DREAD = 100;
/** Moc rzucona na „sam” kosztuje więcej niż wydana ręcznie. */
export const AUTO_TAX = 1.4;
const WALK = 62;
const RUN = 150;

export interface Anchor {
  id: string; room: string; type: AnchorType; kind: PropKind; label: Txt; x: number; y: number; w: number; h: number;
}

export interface RoomState {
  def: RoomDef; light: boolean; darkUntil: number; lockUntil: number; fixT: number; adj: string[];
}

export type Mood = 'calm' | 'look' | 'startled' | 'flee' | 'search' | 'sleep' | 'ritual' | 'panic' | 'gone';

export interface Person {
  def: PersonDef;
  room: string;
  x: number;
  y: number;
  dir: 1 | -1;
  path: Step[];
  stairT: number;
  moving: boolean;
  running: boolean;
  mood: Mood;
  moodUntil: number;
  /** Ile jeszcze postoi w miejscu, zanim wymyśli coś nowego. */
  idle: number;
  unease: number;
  fear: number;
  lastScare: number;
  known: Set<Tag>;
  memory: Map<string, { n: number; t: number }>;
  holdUntil: number;
  /** Do kiedy nie zrobi kroku (korzenie, lód pod nogami). */
  stuckUntil: number;
  outside: boolean;
  lastTalk: number;
  target: DemonId | null;
  ritual: number;
  restUntil: number;
  lockTalk: number;
  /** Do kiedy: nie uspokaja się, stoi jak kamień, boi się mocniej. */
  chillUntil: number;
  stoneUntil: number;
  markUntil: number;
}

export interface Demon {
  id: DemonId;
  anchor: Anchor | null;
  unlocked: boolean[];
  cd: number[];
  auto: boolean[];
  moveCd: number;
  bannedUntil: number;
  heat: number;
  lastCast: number;
}

export type SimEvent =
  | { type: 'cast'; demon: DemonId; power: PowerDef; room: string; rooms: string[]; target?: string; x: number; y: number }
  | { type: 'scare'; person: string; fear: number; unease: number; phobia: boolean; stale: boolean; x: number; y: number }
  | { type: 'say'; person: string; text: Txt }
  | { type: 'panic'; person: string }
  | { type: 'left'; person: string; side: 'L' | 'R' }
  | { type: 'light'; room: string; on: boolean }
  | { type: 'phobia'; person: string; tag: Tag }
  | { type: 'ritual'; person: string; demon: DemonId }
  | { type: 'broken'; person: string; demon: DemonId }
  | { type: 'banish'; demon: DemonId; person: string }
  | { type: 'back'; demon: DemonId }
  | { type: 'crack'; amount: number }
  | { type: 'seal'; demon?: DemonId }
  | { type: 'hour'; hour: number }
  | { type: 'end'; won: boolean };

export type Refusal = 'anchor' | 'locked' | 'cooldown' | 'dread' | 'empty' | 'banned';

export interface TeamMember { id: DemonId; unlocked: boolean[] }

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Sim {
  readonly level: LevelDef;
  readonly nav: Nav;
  readonly rooms = new Map<string, RoomState>();
  readonly anchors: Anchor[] = [];
  readonly people: Person[] = [];
  readonly demons: Demon[] = [];
  t = 0;
  dread: number;
  seal = 0;
  sealBroken = false;
  status: 'play' | 'won' | 'lost' = 'play';
  scares = 0;
  events: SimEvent[] = [];
  /** Osoba wskazana przez gracza: moce na jedną osobę wybierają ją w pierwszej kolejności. */
  focus: string | null = null;
  private rand: () => number;
  private hour = 0;
  private yield = 1;
  private lastLine: Txt | null = null;

  private chapter: ChapterId;

  constructor(level: LevelDef, team: TeamMember[], seed = 1) {
    this.level = level;
    this.chapter = CHAPTERS.find(c => c.levels.some(l => l.id === level.id))?.id ?? 'wies';
    this.rand = rng(seed);
    this.nav = new Nav(level);
    this.dread = level.startDread;
    for (const def of level.rooms) {
      this.rooms.set(def.id, { def, light: !def.unlit, darkUntil: 0, lockUntil: 0, fixT: 0, adj: this.nav.neighbours(def.id) });
      def.props.forEach((p, i) => {
        const info = PROPS[p.kind];
        if (!info.anchor) return;
        this.anchors.push({
          id: `${def.id}:${i}`, room: def.id, type: info.anchor, kind: p.kind, label: p.label ?? info.label,
          x: def.x + p.x, y: floorY(level, def.floor) - info.lift, w: info.w, h: info.h,
        });
      });
    }
    for (const def of level.people) {
      const r = this.nav.rooms.get(def.start)!;
      this.people.push({
        def, room: def.start, x: r.x + 40 + this.rand() * (r.w - 80), y: floorY(level, r.floor), dir: this.rand() < 0.5 ? 1 : -1,
        path: [], stairT: 0, moving: false, running: false, mood: 'calm', moodUntil: 0, idle: 2 + this.rand() * 8,
        unease: def.traits.includes('egzorcysta') ? 55 : 0, fear: 0, lastScare: -99, known: new Set(), memory: new Map(),
        holdUntil: 0, stuckUntil: 0, outside: false, lastTalk: -99, target: null, ritual: 0, restUntil: 15, lockTalk: -99, chillUntil: 0, stoneUntil: 0, markUntil: 0,
      });
    }
    for (const m of team) {
      this.demons.push({ id: m.id, anchor: null, unlocked: [...m.unlocked], cd: [0, 0, 0, 0], auto: [false, false, false, false], moveCd: 0, bannedUntil: 0, heat: 0, lastCast: -99 });
    }
  }

  // ---------------------------------------------------------------- odczyt

  get remaining() { return this.people.filter(p => p.mood !== 'gone').length; }
  /** Godziny od 22:00 (świt o 6:00, czyli 8). */
  get clock() { return (this.t / this.level.night) * 8; }
  person(id: string) { return this.people.find(p => p.def.id === id)!; }
  demon(id: DemonId) { return this.demons.find(d => d.id === id)!; }
  has(p: Person, trait: PersonDef['traits'][number]) { return p.def.traits.includes(trait); }

  inRoom(room: string): Person[] {
    return this.people.filter(p => p.room === room && p.mood !== 'gone' && !p.outside);
  }

  scopeRooms(power: PowerDef, room: string): string[] {
    const r = this.rooms.get(room)!;
    switch (power.scope) {
      case 'one': case 'room': return [room];
      case 'near': return [room, ...r.adj];
      case 'floor': return this.level.rooms.filter(o => o.floor === r.def.floor).map(o => o.id);
      case 'house': return this.level.rooms.map(o => o.id);
    }
  }

  canInhabit(id: DemonId, a: Anchor) {
    return DEMONS[id].anchors.includes(a.type) && !this.demons.some(d => d.anchor?.id === a.id && d.id !== id);
  }

  cost(d: Demon, i: number): number {
    const base = DEMONS[d.id].powers[i].cost;
    if (!d.anchor) return base;
    const jam = this.inRoom(d.anchor.room).some(p => this.has(p, 'lowca') && p.mood !== 'panic');
    return jam ? Math.round(base * 1.5) : base;
  }

  /** Kandydaci na cel dla mocy, które działają na jedną osobę. */
  private targets(power: PowerDef, room: string): Person[] {
    const free = (p: Person) => p.mood !== 'panic';
    if (power.effect === 'lure') return this.rooms.get(room)!.adj.flatMap(r => this.inRoom(r)).filter(free);
    if (power.effect === 'call') return this.people.filter(p => p.mood !== 'gone' && !p.outside && p.room !== room).filter(free);
    if (power.effect === 'swap') return this.inRoom(room).filter(p => free(p) && p.stairT === 0);
    return this.inRoom(room).filter(free);
  }

  private pick(power: PowerDef, room: string): Person | undefined {
    const c = this.targets(power, room);
    const f = c.find(p => p.def.id === this.focus);
    if (f) return f;
    if (power.effect === 'lure' || power.effect === 'call') {
      const rx = this.nav.rooms.get(room)!;
      const d = (p: Person) => Math.abs(p.x - rx.x - rx.w / 2) + Math.abs(this.nav.rooms.get(p.room)!.floor - rx.floor) * 300;
      return c.sort((a, b) => d(a) - d(b))[0];
    }
    return c.sort((a, b) => this.effect(power, b).fear - this.effect(power, a).fear)[0];
  }

  refusal(id: DemonId, i: number): Refusal | null {
    const d = this.demon(id);
    if (this.t < d.bannedUntil) return 'banned';
    if (!d.unlocked[i]) return 'locked';
    if (!d.anchor) return 'anchor';
    if (d.cd[i] > 0) return 'cooldown';
    if (this.dread < this.cost(d, i)) return 'dread';
    const pw = DEMONS[id].powers[i];
    if (pw.scope === 'one' || pw.effect === 'lure' || pw.effect === 'call') {
      const n = this.targets(pw, d.anchor.room).length;
      if (n === 0) return 'empty';
      if (pw.effect === 'swap' && this.people.filter(p => p.mood !== 'gone' && p.mood !== 'panic' && !p.outside && p.stairT === 0).length < 2) return 'empty';
    }
    // gaszenie światła i zatrzask mają sens także w pustym pokoju, reszta nie
    else if (pw.effect !== 'dark' && pw.effect !== 'lock' && !this.scopeRooms(pw, d.anchor.room).some(r => this.inRoom(r).some(p => p.mood !== 'panic'))) return 'empty';
    return null;
  }

  /** Ile strachu i niepokoju da moc na tej osobie w tej chwili. */
  effect(pw: PowerDef, p: Person): { fear: number; unease: number; phobia: boolean; stale: boolean } {
    const room = this.rooms.get(p.room)!;
    const crowd = this.inRoom(p.room).length;
    const phobia = pw.tags.some(t => p.def.phobias.includes(t));
    const mem = p.memory.get(pw.id);
    const n = mem ? Math.max(0, mem.n - (this.t - mem.t) / 24) : 0;
    const novelty = Math.pow(0.58, n);
    let fear = pw.fear * (0.35 + 0.95 * (p.unease / 100)) * novelty * (1 - p.def.nerve) * this.level.grit;
    let unease = pw.unease * novelty;
    if (phobia) { fear *= 1.75; unease *= 1.4; }
    if (!room.light) fear *= 1.3;
    if (crowd === 1) fear *= pw.id === 'cien' ? 2 : 1.2;
    else if (crowd > 3) fear *= 0.85;
    if (p.mood === 'sleep') fear *= pw.id === 'koszmar' ? 2 : 1.3;
    if (this.t < p.markUntil) fear *= 1.5;
    if (this.t < p.stoneUntil) fear *= 1.3;
    if (this.has(p, 'twardziel')) fear *= 0.75;
    if (this.has(p, 'panikarz')) fear *= 1.25;
    if (this.has(p, 'sceptyk')) unease *= 0.5;
    if (this.has(p, 'wstawiony')) { unease *= 1.5; fear *= 0.75; }
    return { fear, unease, phobia, stale: n > 0.8 };
  }

  // ---------------------------------------------------------------- rozkazy

  place(id: DemonId, anchorId: string): boolean {
    const d = this.demon(id);
    const a = this.anchors.find(o => o.id === anchorId);
    if (!a || d.moveCd > 0 || this.t < d.bannedUntil || !this.canInhabit(id, a)) return false;
    if (d.anchor?.id === a.id) return false;
    d.anchor = a;
    d.moveCd = 5;
    d.heat *= 0.3;
    return true;
  }

  cast(id: DemonId, i: number): Refusal | null {
    const no = this.refusal(id, i);
    if (no) return no;
    const d = this.demon(id);
    const pw = DEMONS[id].powers[i];
    const room = d.anchor!.room;
    this.dread -= this.cost(d, i);
    d.cd[i] = pw.cd;
    d.heat += pw.cost;
    d.lastCast = this.t;
    const rooms = this.scopeRooms(pw, room);
    let victims: Person[];
    let single: Person | undefined;
    if (pw.scope === 'one' || pw.effect === 'lure' || pw.effect === 'call') {
      single = this.pick(pw, room)!;
      victims = [single];
    } else {
      victims = rooms.flatMap(r => this.inRoom(r)).filter(p => p.mood !== 'panic');
    }
    this.events.push({ type: 'cast', demon: id, power: pw, room, rooms, target: single?.def.id, x: d.anchor!.x, y: d.anchor!.y - d.anchor!.h / 2 });

    if (pw.effect === 'dark') for (const r of rooms) {
      const rs = this.rooms.get(r)!;
      rs.darkUntil = this.t + pw.effectTime!;
      rs.fixT = 0;
      if (rs.light) { rs.light = false; this.events.push({ type: 'light', room: r, on: false }); }
    }
    if (pw.effect === 'lock') this.rooms.get(room)!.lockUntil = this.t + pw.effectTime!;

    if (pw.effect === 'swap' && single) {
      const others = this.people.filter(p => p !== single && p.mood !== 'gone' && p.mood !== 'panic' && !p.outside && p.stairT === 0);
      const far = others.filter(p => p.room !== room);
      const pool = far.length ? far : others;
      const other = pool[Math.floor(this.rand() * pool.length)];
      if (other && single.stairT === 0) {
        [single.room, other.room] = [other.room, single.room];
        [single.x, other.x] = [other.x, single.x];
        [single.y, other.y] = [other.y, single.y];
        for (const p of [single, other]) this.stop(p);
        victims = [single, other];
      }
    }
    // tłum daje więcej grozy niż jedna osoba, ale nie wielokrotnie więcej
    this.yield = Math.max(1, victims.length) ** -0.35;
    for (const p of victims) this.scare(p, pw, room);
    this.yield = 1;
    return null;
  }

  // ---------------------------------------------------------------- strach

  private scare(p: Person, pw: PowerDef, source: string) {
    const e = this.effect(pw, p);
    const far = p.room === source ? 1 : 0.7;
    const fear = e.fear * far, unease = e.unease * far;
    if (e.phobia) for (const t of pw.tags) if (p.def.phobias.includes(t) && !p.known.has(t)) {
      p.known.add(t); this.events.push({ type: 'phobia', person: p.def.id, tag: t });
    }
    if (pw.effect === 'reveal') for (const t of p.def.phobias) if (!p.known.has(t)) {
      p.known.add(t); this.events.push({ type: 'phobia', person: p.def.id, tag: t });
    }
    const mem = p.memory.get(pw.id);
    p.memory.set(pw.id, { n: (mem ? Math.max(0, mem.n - (this.t - mem.t) / 24) : 0) + 1, t: this.t });

    this.hurt(p, fear, unease);
    this.scares++;
    this.events.push({ type: 'scare', person: p.def.id, fear, unease, phobia: e.phobia, stale: e.stale, x: p.x, y: p.y });
    if (this.status !== 'play' || (p.mood as Mood) === 'panic') return;

    if (p.mood === 'ritual' && fear > 9) this.breakRitual(p);
    this.say(p, (p.unease + p.fear > 70 ? L.UNEASY : L.EXCUSE)[pw.tags[0]], 5);

    // reakcja
    if (pw.effect === 'lure' || pw.effect === 'call') {
      if (p.target) this.breakRitual(p);
      if (pw.effect === 'call') this.say(p, L.CALLED, 0);
      this.goTo(p, source, undefined, false);
      p.mood = 'look';
      p.holdUntil = 0;
      p.moodUntil = this.t + 60;
      p.idle = pw.effectTime!;
      return;
    }
    if (pw.effect === 'hold') {
      this.stop(p);
      p.mood = 'search'; p.moodUntil = this.t + pw.effectTime!; p.holdUntil = this.t + pw.effectTime!; if (pw.still) p.stuckUntil = p.holdUntil;
      if (pw.id === 'worek') this.say(p, L.SEARCH, 0);
      return;
    }
    if (pw.effect === 'chill') p.chillUntil = this.t + pw.effectTime!;
    if (pw.effect === 'mark') p.markUntil = this.t + pw.effectTime!;
    if (pw.effect === 'stone') {
      this.stop(p);
      p.mood = 'startled'; p.stoneUntil = p.moodUntil = p.holdUntil = this.t + pw.effectTime!;
      return;
    }
    if (this.t < p.holdUntil) return;
    if (pw.effect === 'push') { this.flee(p, 5); return; }
    if (pw.effect === 'stray') { this.stray(p); return; }
    if (pw.tier === 1) {
      if (this.has(p, 'ciekawski') && p.room !== source && p.mood === 'calm') {
        this.say(p, L.INVESTIGATE, 0);
        this.goTo(p, source); p.mood = 'look'; p.moodUntil = this.t + 20; p.idle = 6;
      } else if (p.mood === 'sleep' && this.rand() < 0.35) this.wake(p);
      return;
    }
    if (fear < 7) { if (p.mood === 'sleep') this.wake(p); return; }
    this.stop(p);
    p.mood = 'startled'; p.moodUntil = this.t + 0.9;
  }

  private hurt(p: Person, fear: number, unease: number) {
    p.unease = Math.min(100, p.unease + unease);
    p.fear += fear;
    p.lastScare = this.t;
    this.dread = Math.min(MAX_DREAD, this.dread + (fear * 0.2 + unease * 0.13) * this.yield);
    if (!this.sealBroken && p.room === this.level.seal.room && fear > 4) {
      this.seal = Math.min(this.level.seal.need, this.seal + fear);
      this.events.push({ type: 'crack', amount: this.seal / this.level.seal.need });
      if (this.seal >= this.level.seal.need) {
        this.sealBroken = true;
        this.dread = Math.min(MAX_DREAD, this.dread + (this.level.seal.demon ? 25 : 45));
        this.events.push({ type: 'seal', demon: this.level.seal.demon });
      }
    }
    if (p.fear >= 100) this.panic(p);
  }

  private panic(p: Person) {
    if (p.mood === 'panic' || p.mood === 'gone') return;
    if (p.mood === 'ritual') this.breakRitual(p);
    p.fear = 100;
    p.mood = 'panic';
    p.running = true;
    p.holdUntil = p.stoneUntil = p.stuckUntil = 0;
    this.events.push({ type: 'panic', person: p.def.id });
    this.say(p, L.PANIC, 0);
    if (p.stairT === 0) p.path = this.nav.pathOut(p.room, p.x);
    else p.path = [p.path[0]]; // dokończy schody, potem pobiegnie do wyjścia
    this.dread = Math.min(MAX_DREAD, this.dread + 10);
    this.witness(p, 1);
  }

  /** Widok uciekającego podnosi strach i niepokój innym. */
  private witness(p: Person, k: number) {
    const mult = (this.has(p, 'panikarz') ? 1.8 : 1) * k;
    for (const o of this.inRoom(p.room)) {
      if (o === p || o.mood === 'panic') continue;
      // na widok kolejnych uciekinierów ludzie obojętnieją
      const seen = o.memory.get('panika'), n = seen ? Math.max(0, seen.n - (this.t - seen.t) / 30) : 0, dull = Math.pow(0.7, n);
      o.memory.set('panika', { n: n + 1, t: this.t });
      const f = 5.5 * dull * mult * this.level.grit * (0.4 + o.unease / 100) * (1 - o.def.nerve) * (this.has(o, 'twardziel') ? 0.75 : 1);
      this.hurt(o, f, 9 * dull * mult * (this.has(o, 'sceptyk') ? 0.5 : 1));
      this.events.push({ type: 'scare', person: o.def.id, fear: f, unease: 9 * dull * mult, phobia: false, stale: false, x: o.x, y: o.y });
    }
  }

  private breakRitual(p: Person) {
    if (p.target) this.events.push({ type: 'broken', person: p.def.id, demon: p.target });
    p.ritual = 0; p.target = null; p.restUntil = this.t + 16;
    if (p.mood === 'ritual') p.mood = 'calm';
  }

  private say(p: Person, { wspolne, lokalne }: L.Dymki, gap: number) {
    if (this.t - p.lastTalk < gap) return;
    // jeden dymek naraz w pokoju, żeby tłum nie zasłaniał sceny
    if (gap > 0 && this.inRoom(p.room).some(o => o !== p && this.t - o.lastTalk < 2.2)) return;
    p.lastTalk = this.t;
    const lines = [...wspolne, ...lokalne[this.chapter]], fresh = lines.filter(l => l !== this.lastLine);
    this.lastLine = fresh[Math.floor(this.rand() * fresh.length)] ?? lines[0];
    this.events.push({ type: 'say', person: p.def.id, text: this.lastLine });
  }

  // ---------------------------------------------------------------- ruch

  private stop(p: Person) {
    if (p.stairT > 0) p.path = [p.path[0]];
    else { p.path = []; p.moving = false; }
    p.running = false;
  }

  private wake(p: Person) { p.mood = 'calm'; p.idle = 0.5; }

  private goTo(p: Person, room: string, x?: number, run = false) {
    const r = this.nav.rooms.get(room)!;
    const tx = x ?? r.x + 34 + this.rand() * (r.w - 68);
    if (p.stairT > 0) {
      const s = p.path[0] as Extract<Step, { kind: 'stairs' }>;
      p.path = [s, ...(this.nav.path(s.to, s.x1, room, tx) ?? [])];
    } else p.path = this.nav.path(p.room, p.x, room, tx) ?? [];
    p.running = run;
  }

  private flee(p: Person, rest: number) {
    const adj = this.rooms.get(p.room)!.adj;
    if (!adj.length) return;
    // ucieka tam, gdzie jasno i gdzie są ludzie
    const score = (r: string) => (this.rooms.get(r)!.light ? 2 : 0) + Math.min(3, this.inRoom(r).length) + this.rand() * 2.5;
    const to = [...adj].sort((a, b) => score(b) - score(a))[0];
    this.goTo(p, to, undefined, true);
    p.mood = 'flee'; p.moodUntil = this.t + 8; p.idle = rest;
  }

  /** Leszy myli drogi: każdy wybiega do innego, przypadkowego pokoju. */
  private stray(p: Person) {
    const rooms = this.level.rooms.filter(r => r.id !== p.room);
    this.goTo(p, rooms[Math.floor(this.rand() * rooms.length)].id, undefined, true);
    p.mood = 'flee'; p.moodUntil = this.t + 12; p.idle = 4;
  }

  private wander(p: Person) {
    if (this.has(p, 'spioch') && this.rand() < 0.4 && p.fear < 40) {
      const bed = this.level.rooms.find(r => r.id === p.room)!.props.find(q => PROPS[q.kind].rest);
      if (bed) {
        const r = this.nav.rooms.get(p.room)!;
        this.goTo(p, p.room, r.x + bed.x);
        p.idle = 16 + this.rand() * 14;
        p.mood = 'sleep';
        return;
      }
    }
    const near = this.rand() < 0.35;
    let room = near ? p.room : p.def.haunts[Math.floor(this.rand() * p.def.haunts.length)];
    if (p.fear > 45 && this.rand() < 0.6) {
      // przestraszeni szukają towarzystwa
      const mates = this.people.filter(o => o !== p && o.mood !== 'gone' && o.mood !== 'panic' && !o.outside);
      if (mates.length) room = mates[Math.floor(this.rand() * mates.length)].room;
    }
    const r = this.nav.rooms.get(room)!;
    const prop = r.props[Math.floor(this.rand() * r.props.length)];
    const x = this.rand() < 0.7 && prop ? r.x + Math.max(26, Math.min(r.w - 26, prop.x + (this.rand() < 0.5 ? -1 : 1) * 22)) : undefined;
    this.goTo(p, room, x);
    p.idle = 5 + this.rand() * 9;
  }

  private advance(p: Person, dt: number) {
    let budget = (p.mood === 'panic' ? RUN : p.running ? RUN * 0.85 : WALK * (p.fear > 40 ? 1.15 : 1)) * dt;
    p.moving = false;
    while (budget > 0 && p.path.length) {
      const s = p.path[0];
      if (s.kind === 'walk') {
        const d = s.x - p.x;
        if (Math.abs(d) < 0.5) { p.path.shift(); continue; }
        p.dir = d > 0 ? 1 : -1;
        const m = Math.min(Math.abs(d), budget);
        p.x += p.dir * m; budget -= m; p.moving = true;
      } else if (s.kind === 'door' || s.kind === 'exit') {
        const here = this.rooms.get(p.room)!;
        const there = s.kind === 'door' ? this.rooms.get(s.to)! : null;
        if (this.t < here.lockUntil || (there && this.t < there.lockUntil)) { this.blocked(p); return; }
        if (s.kind === 'exit') { p.outside = true; p.path = []; p.dir = s.side === 'L' ? -1 : 1; p.moving = true; return; }
        this.enter(p, s.to); p.path.shift();
      } else {
        const len = Math.hypot(s.x1 - s.x0, FLOOR_H);
        const from = this.rooms.get(p.room)!, to = this.rooms.get(s.to)!;
        if (p.stairT === 0 && (this.t < from.lockUntil || this.t < to.lockUntil)) { this.blocked(p); return; }
        const m = Math.min(budget, len * (1 - p.stairT) + 0.01);
        p.stairT += m / len; budget -= m; p.moving = true;
        p.dir = s.x1 >= s.x0 ? 1 : -1;
        const y0 = floorY(this.level, from.def.floor), y1 = floorY(this.level, to.def.floor);
        const k = Math.min(1, p.stairT);
        p.x = s.x0 + (s.x1 - s.x0) * k; p.y = y0 + (y1 - y0) * k;
        if (p.stairT >= 0.999) { p.stairT = 0; p.x = s.x1; p.y = y1; this.enter(p, s.to); p.path.shift(); }
      }
    }
  }

  private blocked(p: Person) {
    p.moving = false;
    if (this.t - p.lockTalk > 4) { p.lockTalk = this.t; this.say(p, L.LOCKED, 0); p.unease = Math.min(100, p.unease + 4); }
    if (p.mood !== 'panic') { const r = this.nav.rooms.get(p.room)!; p.path = []; p.idle = 2; p.x += p.x < r.x + r.w / 2 ? 6 : -6; if (this.has(p, 'egzorcysta')) { p.target = null; p.restUntil = this.t + 3; } }
  }

  private enter(p: Person, room: string) {
    p.room = room;
    if (p.mood === 'panic') this.witness(p, 0.7);
  }

  // ---------------------------------------------------------------- krok

  step(dt: number) {
    if (this.status !== 'play') return;
    this.t += dt;
    this.dread = Math.min(MAX_DREAD, this.dread + 1.6 * dt);
    const h = Math.floor(this.clock);
    if (h !== this.hour) { this.hour = h; this.events.push({ type: 'hour', hour: h }); }

    for (const d of this.demons) {
      for (let i = 0; i < 4; i++) d.cd[i] = Math.max(0, d.cd[i] - dt);
      d.moveCd = Math.max(0, d.moveCd - dt);
      d.heat = Math.max(0, d.heat - dt * 1.2);
      if (d.bannedUntil > 0 && this.t >= d.bannedUntil) { d.bannedUntil = 0; this.events.push({ type: 'back', demon: d.id }); }
      this.runAuto(d);
    }
    for (const r of this.rooms.values()) this.stepLight(r, dt);
    for (const p of this.people) if (p.mood !== 'gone') this.stepPerson(p, dt);

    if (this.people.every(p => p.mood === 'gone' || (p.outside && this.t >= this.level.night))) { this.status = 'won'; this.events.push({ type: 'end', won: true }); }
    else if (this.t >= this.level.night) { this.status = 'lost'; this.events.push({ type: 'end', won: false }); }
  }

  /** Rozkaz „sam”: demon używa mocy, gdy ma na kim. */
  private runAuto(d: Demon) {
    if (!d.anchor || this.t - d.lastCast < 2) return;
    for (let i = 3; i >= 0; i--) {
      if (!d.auto[i] || this.refusal(d.id, i)) continue;
      const tax = this.cost(d, i) * (AUTO_TAX - 1);
      if (this.dread < this.cost(d, i) + tax) continue;
      const pw = DEMONS[d.id].powers[i];
      const crowd = (pw.scope === 'house' || pw.scope === 'floor' ? this.scopeRooms(pw, d.anchor.room) : [d.anchor.room])
        .flatMap(r => this.inRoom(r)).filter(p => p.mood !== 'panic');
      if (pw.effect === 'lure' || pw.effect === 'call') { if (this.inRoom(d.anchor.room).length) continue; }
      else {
        if (!crowd.length) continue;
        // nie marnuje mocy na znudzonych ani ciężkich mocy na niewierzących
        if (!crowd.some(p => !this.effect(pw, p).stale)) continue;
        if (pw.tier === 3 && !crowd.some(p => p.unease > 45)) continue;
      }
      this.dread -= tax;
      this.cast(d.id, i);
      return;
    }
  }

  private stepLight(r: RoomState, dt: number) {
    if (r.light || r.def.unlit || this.t < r.darkUntil) return;
    const who = this.inRoom(r.def.id).filter(p => p.mood === 'calm' || p.mood === 'look');
    if (!who.length) { r.fixT = 0; return; }
    r.fixT += dt * (who.some(p => this.has(p, 'zlotaraczka')) ? 4 : 1);
    if (r.fixT > 5) {
      r.light = true; r.fixT = 0;
      this.events.push({ type: 'light', room: r.def.id, on: true });
      this.say(who[0], L.LIGHT, 3);
    }
  }

  private stepPerson(p: Person, dt: number) {
    if (p.outside) {
      p.x += p.dir * RUN * dt; p.moving = true; p.y = 0;
      const ex = this.nav.exits.find(e => (e.side === 'L') === (p.dir < 0))!;
      if (Math.abs(p.x - ex.x) > 330) {
        p.mood = 'gone';
        if (this.focus === p.def.id) this.focus = null;
        this.events.push({ type: 'left', person: p.def.id, side: ex.side });
      }
      return;
    }
    if (p.mood === 'panic') {
      if (!p.path.length) p.path = this.nav.pathOut(p.room, p.x);
      this.advance(p, dt);
      return;
    }

    this.calmDown(p, dt);
    if (this.has(p, 'egzorcysta')) this.stepExorcist(p, dt);
    if (p.mood === 'ritual') return;

    if (p.mood === 'startled') {
      if (this.t < p.moodUntil) return;
      if (p.fear > 38 || this.rand() < 0.45) this.flee(p, 3 + this.rand() * 4);
      else { p.mood = 'calm'; p.idle = 2; }
      return;
    }
    if (p.mood === 'search') {
      if (p.stairT > 0) { this.advance(p, dt); return; }
      if (this.t >= p.moodUntil) { p.mood = 'calm'; p.idle = 1; return; }
      if (this.t < p.stuckUntil) return;
      const r = this.nav.rooms.get(p.room)!;
      if (!p.path.length) p.path = [{ kind: 'walk', x: r.x + 26 + this.rand() * (r.w - 52) }];
      this.advance(p, dt * 0.8);
      return;
    }
    if (p.path.length) { this.advance(p, dt); return; }
    p.moving = false; p.running = false;
    p.idle -= dt;
    if (p.mood !== 'sleep' && p.mood !== 'calm' && p.idle <= 0) p.mood = 'calm';
    if (p.idle <= 0) { p.mood = 'calm'; this.wander(p); }
  }

  private calmDown(p: Person, dt: number) {
    const since = this.t - p.lastScare;
    if (since < 7 || this.t < p.chillUntil) return;
    const mates = this.inRoom(p.room).filter(o => o !== p && o.fear < 60);
    const lit = this.rooms.get(p.room)!.light;
    let rate = 0.55 + (lit ? 0.25 : 0) + (mates.length ? 0.3 : 0);
    if (mates.some(o => this.has(o, 'dusza'))) {
      rate += 0.7;
      if (p.fear > 25 && this.rand() < dt * 0.1) this.say(mates.find(o => this.has(o, 'dusza'))!, L.COMFORT, 8);
    }
    p.fear = Math.max(0, p.fear - rate * dt);
    if (since > 20) p.unease = Math.max(this.has(p, 'egzorcysta') ? 55 : 0, p.unease - 0.18 * dt);
  }

  private stepExorcist(p: Person, dt: number) {
    if (p.mood === 'startled' || p.mood === 'flee' || p.mood === 'search' || p.stairT > 0) return;
    if (p.mood === 'ritual') {
      const d = p.target ? this.demon(p.target) : null;
      if (!d?.anchor || d.anchor.room !== p.room) { p.ritual = 0; p.target = null; p.mood = 'calm'; p.idle = 2; return; }
      p.ritual += dt;
      if (p.ritual >= 6.5) {
        d.anchor = null; d.bannedUntil = this.t + 22; d.heat = 0;
        this.events.push({ type: 'banish', demon: d.id, person: p.def.id });
        p.ritual = 0; p.target = null; p.mood = 'calm'; p.idle = 3; p.restUntil = this.t + 24;
      }
      return;
    }
    if (this.t < p.restUntil) return;
    if (!p.target) {
      const hot = this.demons.filter(d => d.anchor && d.heat > 14).sort((a, b) => b.heat - a.heat)[0];
      if (!hot) return;
      p.target = hot.id;
    }
    const d = this.demon(p.target);
    if (!d.anchor || d.heat <= 2) { p.target = null; return; }
    if (p.room !== d.anchor.room || Math.abs(p.x - d.anchor.x) > 60) {
      const last = p.path[p.path.length - 1];
      const r = this.nav.rooms.get(d.anchor.room)!;
      const want = Math.max(r.x + 24, Math.min(r.x + r.w - 24, d.anchor.x + (p.x < d.anchor.x ? -45 : 45)));
      if (!last || last.kind !== 'walk' || Math.abs(last.x - want) > 100) this.goTo(p, d.anchor.room, want);
      p.mood = 'look'; p.idle = 1;
      return;
    }
    this.stop(p);
    p.dir = d.anchor.x > p.x ? 1 : -1;
    p.mood = 'ritual'; p.ritual = 0;
    this.events.push({ type: 'ritual', person: p.def.id, demon: d.id });
    this.say(p, L.RITUAL, 0);
  }

  /** Pióra: za wygraną, za talizman i za pośpiech. */
  feathers(): [boolean, boolean, boolean] {
    const won = this.status === 'won';
    return [won, won && this.sealBroken, won && this.clock <= this.level.parHour];
  }
}
