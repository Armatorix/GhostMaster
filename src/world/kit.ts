import { BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, Euler, ExtrudeGeometry, Group, LatheGeometry, Matrix4, Mesh, Quaternion, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat, type Cell, type MatOpts } from './cell.ts';
import { seeded } from './units.ts';

/** Klasa powierzchni: każda to jedna siatka na część, więc mebel kosztuje 1–5 wywołań. */
export type Surf = 'matte' | 'wood' | 'cloth' | 'gloss' | 'metal' | 'glass' | 'glow';
const SURF: Record<Surf, MatOpts> = { matte: { rough: 0.9, grime: 0.6 }, wood: { rough: 0.68, grime: 0.75 }, cloth: { rough: 1, grime: 0.55 }, gloss: { rough: 0.22, grime: 0.5 }, metal: { rough: 0.38, metal: 0.8, grime: 0.7 }, glass: { rough: 0.06, opacity: 0.32, grime: 0.2, side: DoubleSide }, glow: { rough: 0.6, grime: 0 } };
export interface Put { /** Obrót w stopniach. */ rot?: [number, number, number]; surf?: Surf; /** Zaokrąglenie krawędzi w m. */ round?: number; scale?: [number, number, number]; /** Losowe rozjaśnienie/ściemnienie barwy. */ vary?: number }
/** Składa twarde przedmioty z prostych brył z kolorem w wierzchołkach. Jednostki: metry. Część `part()` porusza się osobno. */
export class Kit {
  readonly cell: Cell; readonly rnd: () => number; readonly obj = new Group(); private bags = new Map<string, Map<Surf, BufferGeometry[]>>(); private pivots = new Map<string, Vector3>(); private cur = ''; private glowCol = '#ffb066'; private glowPow = 2.5; readonly parts: Record<string, Group> = {};
  constructor(cell: Cell, seed = 1) { this.cell = cell; this.rnd = seeded(seed); this.bags.set('', new Map()); }
  /** Następne bryły trafią do ruchomej części z osią w `pivot`; `part()` bez nazwy wraca do korpusu. Dostęp po build(): kit.parts[name]. */
  part(name = '', pivot: [number, number, number] = [0, 0, 0]) { this.cur = name; if (name && !this.bags.has(name)) { this.bags.set(name, new Map()); this.pivots.set(name, new Vector3(...pivot)); } return this; }
  glowColor(c: string, power = 2.5) { this.glowCol = c; this.glowPow = power; return this; }
  geo(g: BufferGeometry, x: number, y: number, z: number, col: string, o: Put = {}) {
    const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); const r = o.rot ?? [0, 0, 0], p = this.pivots.get(this.cur), m = new Matrix4().compose(new Vector3(x - (p?.x ?? 0), y - (p?.y ?? 0), z - (p?.z ?? 0)), new Quaternion().setFromEuler(new Euler((r[0] * Math.PI) / 180, (r[1] * Math.PI) / 180, (r[2] * Math.PI) / 180)), new Vector3(...(o.scale ?? [1, 1, 1]))); q.applyMatrix4(m);
    const c = new Color(col).multiplyScalar(1 + (this.rnd() - 0.5) * 2 * (o.vary ?? 0.09)), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } q.setAttribute('color', new BufferAttribute(a, 3)); const s = o.surf ?? 'matte', bag = this.bags.get(this.cur)!; if (!bag.has(s)) bag.set(s, []); bag.get(s)!.push(q); return this;
  }
  /** Pudełko: środek w x, y, z. */
  box(w: number, h: number, d: number, x: number, y: number, z: number, col: string, o: Put = {}) { const r = Math.min(o.round ?? 0.012, w / 2.1, h / 2.1, d / 2.1); return this.geo(r > 0.004 ? new RoundedBoxGeometry(w, h, d, 2, r) : new BoxGeometry(w, h, d), x, y, z, col, o); }
  cyl(r0: number, r1: number, h: number, x: number, y: number, z: number, col: string, o: Put & { sides?: number; open?: boolean } = {}) { return this.geo(new CylinderGeometry(r1, r0, h, o.sides ?? 18, 1, o.open ?? false), x, y, z, col, o); }
  ball(r: number, x: number, y: number, z: number, col: string, o: Put = {}) { return this.geo(new SphereGeometry(r, 18, 12), x, y, z, col, o); }
  ring(R: number, r: number, x: number, y: number, z: number, col: string, o: Put & { arc?: number } = {}) { return this.geo(new TorusGeometry(R, r, 8, 28, o.arc ?? 6.2832), x, y, z, col, o); }
  /** Bryła obrotowa z profilu [promień, wysokość]. */
  lathe(pts: [number, number][], x: number, y: number, z: number, col: string, o: Put & { sides?: number } = {}) { return this.geo(new LatheGeometry(pts.map(p => new Vector2(p[0], p[1])), o.sides ?? 24), x, y, z, col, o); }
  tube(pts: [number, number, number][], r: number, col: string, o: Put & { segs?: number } = {}) { return this.geo(new TubeGeometry(new CatmullRomCurve3(pts.map(p => new Vector3(...p))), o.segs ?? pts.length * 5, r, 7), 0, 0, 0, col, o); }
  /** Wyciągnięty wielokąt w płaszczyźnie XY, gruby na d (przód w z + d). */
  slab(pts: [number, number][], d: number, x: number, y: number, z: number, col: string, o: Put & { holes?: [number, number][][] } = {}) { const s = new Shape(pts.map(p => new Vector2(p[0], p[1]))); for (const q of o.holes ?? []) s.holes.push(new Shape(q.map(p => new Vector2(p[0], p[1])))); const b = o.round ?? 0.008; return this.geo(new ExtrudeGeometry(s, { depth: Math.max(0.001, d - b * 2), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 10 }), x, y, z + b, col, o); }
  build(): Group {
    for (const [name, bag] of this.bags) { const g = name ? new Group() : this.obj; if (name) { g.position.copy(this.pivots.get(name)!); g.name = name; this.parts[name] = g; this.obj.add(g); } for (const [s, list] of bag) { const geo = mergeGeometries(list, false)!, m = new Mesh(geo, mat(this.cell, { ...SURF[s], vertexColors: true, ...(s === 'glow' ? { glow: this.glowCol, glowPower: this.glowPow } : {}) })); m.castShadow = s !== 'glass' && s !== 'glow'; m.receiveShadow = s !== 'glow'; g.add(m); for (const q of list) q.dispose(); } }
    return this.obj;
  }
}
