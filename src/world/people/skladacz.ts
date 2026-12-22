import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Matrix4, Vector3 } from 'three';
import type { Model } from '../model.ts';

export type Kosci = Model['bones'];
export type V = [number, number, number];
/** Gniazda barw: 1 skóra, 2 włosy, 3 góra, 4 dół, 5 dodatek, 6 buty, 7 usta, 8 koszula i bielizna, 9 drugi kolor. 0 = kolor stały. */
export type Farby = Record<number, Color>;
export interface Bryla { /** Gniazdo barwy albo kolor stały. */ slot?: number; col?: string; gloss?: number; ao?: number; glow?: number; flap?: number; /** Odblask 0..1: oddaje światło lampy prosto do patrzącego. */ odbl?: number; at?: V; rot?: V; scale?: V }
interface Kawalek { pos: Float32Array; nor: Float32Array; col: Float32Array; pat: Float32Array; slot: Uint8Array; aux: Uint8Array; flap: Uint8Array; bi: Uint8Array; bw: Uint8Array; idx: ArrayLike<number>; nv: number }
/** Liniowa jasność barwy „bez zmian” z rzeźbiarni (#c8c8c8). */
const NEUTR = (200 / 255) ** 2.2, V0 = new Vector3(), N0 = new Vector3(), M0 = new Matrix4(), DEG = Math.PI / 180;

/** Odbicie lustrzane odwraca kierunek trójkątów. */
const odwroc = (a: ArrayLike<number>) => { const o = Uint32Array.from(a); for (let i = 0; i < o.length; i += 3) { const t = o[i + 1]; o[i + 1] = o[i + 2]; o[i + 2] = t; } return o; };
/** Zbiera wypalone i proste części jednej osoby w jedną siatkę na jednym szkielecie. */
export class Skladacz {
  readonly bones: Kosci = []; private list: Kawalek[] = [];
  readonly farby: Farby;
  constructor(farby: Farby) { this.farby = farby; }
  kosci(k: Kosci, at: V = [0, 0, 0], parent?: string) { for (const b of k) if (!this.bones.some(q => q.name === b.name)) this.bones.push({ name: b.name, at: [b.at[0] + at[0], b.at[1] + at[1], b.at[2] + at[2]], parent: b.parent ?? parent }); }
  kosc(name: string) { return this.bones.find(b => b.name === name)!; }
  private nr(name: string) { const i = this.bones.findIndex(b => b.name === name); return i < 0 ? 0 : i; }

  /** Część wypalona. at: przesunięcie, obr: dodatkowy obrót o kąt wokół Z (dłonie w pozie A), krzyw: odkształcenie przed przesunięciem, wzor: jak rozłożyć tkaninę. */
  model(geo: BufferGeometry, bones: Kosci, o: { at?: V; m?: Matrix4; krzyw?: (p: Vector3) => void; pat?: (p: Vector3, i: number) => void; farby?: Farby } = {}) {
    const g = geo.attributes, nv = g.position.count, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), pat = new Float32Array(nv * 3), slot = new Uint8Array(nv), bi = new Uint8Array(nv * 4), map = bones.map(b => this.nr(b.name)), farby = o.farby ?? this.farby, src = g.skinIndex.array as Uint8Array;
    for (let i = 0; i < nv; i++) {
      V0.fromBufferAttribute(g.position as BufferAttribute, i); N0.fromBufferAttribute(g.normal as BufferAttribute, i); o.krzyw?.(V0); if (o.m) { V0.applyMatrix4(o.m); N0.transformDirection(o.m); } if (o.at) { V0.x += o.at[0]; V0.y += o.at[1]; V0.z += o.at[2]; }
      V0.toArray(pos, i * 3); N0.normalize().toArray(nor, i * 3); const s = (slot[i] = g.slot.getX(i)), f = farby[s]; for (let k = 0; k < 3; k++) { const c = g.color.array[i * 3 + k]; col[i * 3 + k] = s && f ? (c / NEUTR) * (k === 0 ? f.r : k === 1 ? f.g : f.b) : c; } for (let k = 0; k < 4; k++) bi[i * 4 + k] = map[src[i * 4 + k]] ?? 0; o.pat?.(V0, i); V0.toArray(pat, i * 3);
    }
    this.list.push({ pos, nor, col, pat, slot, aux: g.aux.array as Uint8Array, flap: g.flap.array as Uint8Array, bi, bw: g.skinWeight.array as Uint8Array, idx: o.m && o.m.determinant() < 0 ? odwroc(geo.index!.array) : geo.index!.array, nv }); return this;
  }
  /** Pasek leżący na tkaninie (szelki): wagi kości bierze z najbliższego wierzchołka tkaniny, więc gnie się razem z nią. */
  naTkaninie(geo: BufferGeometry, tkanina: BufferGeometry[], bones: Kosci, o: Bryla = {}) {
    this.bryla(geo, bones[0].name, { ...o, at: [-bones[0].at[0], -bones[0].at[1], -bones[0].at[2]] }); const k = this.list[this.list.length - 1], map = bones.map(b => this.nr(b.name));
    for (let i = 0; i < k.nv; i++) { let naj = 1e9; for (const t of tkanina) { const P = t.attributes.position.array, I = t.attributes.skinIndex.array, W = t.attributes.skinWeight; for (let q = 0; q < P.length / 3; q++) { const d = (P[q * 3] - k.pos[i * 3]) ** 2 + (P[q * 3 + 1] - k.pos[i * 3 + 1]) ** 2 + (P[q * 3 + 2] - k.pos[i * 3 + 2]) ** 2; if (d < naj) { naj = d; for (let e = 0; e < 4; e++) { k.bi[i * 4 + e] = map[I[q * 4 + e]] ?? 0; k.bw[i * 4 + e] = W.array[q * 4 + e]; } } } } }
    return this;
  }
  /** Prosta bryła three przyczepiona do jednej kości. Położenie w układzie tej kości. */
  bryla(geo: BufferGeometry, bone: string, o: Bryla = {}) {
    const b = this.kosc(bone).at, r = o.rot ?? [0, 0, 0]; M0.identity(); if (o.rot) { const x = new Matrix4().makeRotationX(r[0] * DEG), y = new Matrix4().makeRotationY(r[1] * DEG), z = new Matrix4().makeRotationZ(r[2] * DEG); M0.copy(z).multiply(y).multiply(x); } if (o.scale) M0.multiply(new Matrix4().makeScale(...o.scale)); const at = o.at ?? [0, 0, 0]; M0.setPosition(b[0] + at[0], b[1] + at[1], b[2] + at[2]); const nm = M0.clone().invert().transpose();
    const p = geo.attributes.position as BufferAttribute, q = geo.attributes.normal as BufferAttribute, nv = p.count, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), slot = new Uint8Array(nv).fill(o.slot ?? 0), aux = new Uint8Array(nv * 4), bi = new Uint8Array(nv * 4), bw = new Uint8Array(nv * 4), i0 = this.nr(bone), c = new Color(o.col ?? '#ffffff'); if (o.slot && this.farby[o.slot]) c.multiply(this.farby[o.slot]);
    for (let i = 0; i < nv; i++) { V0.fromBufferAttribute(p, i).applyMatrix4(M0).toArray(pos, i * 3); N0.fromBufferAttribute(q, i).transformDirection(nm).toArray(nor, i * 3); c.toArray(col, i * 3); aux[i * 4] = (o.ao ?? 0.9) * 255; aux[i * 4 + 1] = (o.glow ?? 0) * 255; aux[i * 4 + 2] = (o.gloss ?? 0.3) * 255; aux[i * 4 + 3] = (o.odbl ?? 0) * 255; bi[i * 4] = i0; bw[i * 4] = 255; }
    const idx = geo.index ? geo.index.array : Uint32Array.from({ length: nv }, (_, i) => i); this.list.push({ pos, nor, col, pat: pos, slot, aux, flap: new Uint8Array(nv).fill((o.flap ?? 0) * 255), bi, bw, idx, nv }); geo.dispose(); return this;
  }
  /** Gotowa siatka w układzie ciała z własnymi wagami kości (taśmy, guziki, frędzle przyszyte do tkaniny). barwy: kolor stały na wierzchołek. */
  zWagami(geo: BufferGeometry, bi0: ArrayLike<number>, bw0: ArrayLike<number>, bones: Kosci, o: Bryla = {}, barwy?: (string | undefined)[]) {
    const nv = geo.attributes.position.count, pos = Float32Array.from(geo.attributes.position.array), nor = Float32Array.from(geo.attributes.normal.array), col = new Float32Array(nv * 3), slot = new Uint8Array(nv).fill(o.slot ?? 0), aux = new Uint8Array(nv * 4), map = bones.map(b => this.nr(b.name)), bi = Uint8Array.from(bi0, x => map[x] ?? 0), bw = Uint8Array.from(bw0, x => Math.round(x)), c = new Color(), f = o.slot ? this.farby[o.slot] : undefined, flap = new Uint8Array(nv), p = geo.attributes.position; let y0 = 1e9, y1 = -1e9; if (o.flap) for (let i = 0; i < nv; i++) { y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); }
    c.set(o.col ?? '#ffffff'); if (f) c.multiply(f); for (let i = 0; i < nv; i++) { if (barwy) { c.set(barwy[i] ?? '#ffffff'); if (f) c.multiply(f); } c.toArray(col, i * 3); aux[i * 4] = (o.ao ?? 0.9) * 255; aux[i * 4 + 1] = (o.glow ?? 0) * 255; aux[i * 4 + 2] = (o.gloss ?? 0.3) * 255; aux[i * 4 + 3] = (o.odbl ?? 0) * 255; if (o.flap) flap[i] = o.flap * 255 * ((y1 - p.getY(i)) / Math.max(1e-5, y1 - y0)); }
    const idx = geo.index ? geo.index.array : Uint32Array.from({ length: nv }, (_, i) => i); this.list.push({ pos, nor, col, pat: pos, slot, aux, flap, bi, bw, idx, nv }); geo.dispose(); return this;
  }
  /** Jedna siatka: atrybuty jak w rzeźbiarni oraz `pat` (rozłożona tkanina) i `maska` (góra, dół, skóra, włosy). */
  scal(): BufferGeometry {
    const nv = this.list.reduce((a, k) => a + k.nv, 0), ni = this.list.reduce((a, k) => a + k.idx.length, 0), g = new BufferGeometry(), pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), pat = new Float32Array(nv * 3), aux = new Uint8Array(nv * 4), fl = new Uint8Array(nv), bi = new Uint8Array(nv * 4), bw = new Uint8Array(nv * 4), ma = new Uint8Array(nv * 4), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, i = 0;
    for (const k of this.list) { pos.set(k.pos, v * 3); nor.set(k.nor, v * 3); col.set(k.col, v * 3); pat.set(k.pat, v * 3); aux.set(k.aux, v * 4); fl.set(k.flap, v); bi.set(k.bi, v * 4); bw.set(k.bw, v * 4); for (let q = 0; q < k.nv; q++) { const s = k.slot[q], w = (v + q) * 4; if (s === 3) ma[w] = 255; else if (s === 4) ma[w + 1] = 255; else if (s === 1 || s === 7) ma[w + 2] = 255; else if (s === 2) ma[w + 3] = 255; } for (let q = 0; q < k.idx.length; q++) idx[i + q] = k.idx[q] + v; v += k.nv; i += k.idx.length; }
    g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 3)); g.setAttribute('color', new BufferAttribute(col, 3)); g.setAttribute('pat', new BufferAttribute(pat, 3)); g.setAttribute('aux', new BufferAttribute(aux, 4, true)); g.setAttribute('flap', new BufferAttribute(fl, 1, true)); g.setAttribute('maska', new BufferAttribute(ma, 4, true)); g.setAttribute('skinIndex', new BufferAttribute(bi, 4)); g.setAttribute('skinWeight', new BufferAttribute(bw, 4, true)); g.setIndex(new BufferAttribute(idx, 1)); return g;
  }
}

/** Gładka rura przez punkty o eliptycznym przekroju: brwi, wąsy, paski, kable. rx w bok, ry w stronę `up`. */
export function rura(pts: V[], rx: number[], ry: number[] = rx, boki = 7, segs = pts.length * 3, up: V = [0, 0, 1]): BufferGeometry {
  const c = new CatmullRomCurve3(pts.map(p => new Vector3(...p))), pos: number[] = [], nor: number[] = [], idx: number[] = [], U = new Vector3(...up), at = (a: number[], t: number) => { const x = t * (a.length - 1), i = Math.min(a.length - 2, Math.floor(x)); return a.length < 2 ? a[0] : a[i] + (a[i + 1] - a[i]) * (x - i); };
  for (let i = 0; i <= segs; i++) { const t = i / segs, p = c.getPoint(t), d = c.getTangent(t), s = new Vector3().crossVectors(d, U).normalize(), u = new Vector3().crossVectors(s, d).normalize(), a = at(rx, t), b = at(ry, t); for (let k = 0; k < boki; k++) { const f = (k / boki) * Math.PI * 2, x = Math.cos(f), y = Math.sin(f); pos.push(p.x + s.x * x * a + u.x * y * b, p.y + s.y * x * a + u.y * y * b, p.z + s.z * x * a + u.z * y * b); const n = s.clone().multiplyScalar(x / Math.max(a, 1e-4)).addScaledVector(u, y / Math.max(b, 1e-4)).normalize(); nor.push(n.x, n.y, n.z); } }
  for (let i = 0; i < segs; i++) for (let k = 0; k < boki; k++) { const a = i * boki + k, b = i * boki + ((k + 1) % boki), e = a + boki, f = b + boki; idx.push(a, f, b, a, e, f); }
  for (const [o, s] of [[0, 1], [segs * boki, -1]] as const) for (let k = 1; k < boki - 1; k++) s > 0 ? idx.push(o, o + k, o + k + 1) : idx.push(o, o + k + 1, o + k);
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx); return g;
}
