import { BufferAttribute, BufferGeometry, Color, SkinnedMesh, Vector3, type Material } from 'three';
import { noise } from '../../../sculpt/clay.ts';
import type { Rig } from '../../model.ts';

/** Budowniczy zieleni: gałęzie, korzenie, liście, paprocie, grzyby i porosty liczone w grze. Ta sama geometria służy ciału Leszego (kości) i puszczy z jego mocy (rośnięcie). */
export type P3 = readonly [number, number, number];
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), v3 = (p: P3) => new Vector3(p[0], p[1], p[2]), C = new Color();
export const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const gl = (a: number, b: number, x: number) => { const t = klam((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Rodzaje powierzchni, te same co w rzeźbie. */
export const SLOT = { kora: 0, przekroj: 1, korzen: 2, mech: 3, porost: 4, zelazo: 5, huba: 6, prochno: 7, lisc: 8, galazka: 9, martwe: 10 } as const;
type Barwa = readonly [number, number, number];
const barwa = (h: string): Barwa => { C.set(h); return [C.r, C.g, C.b]; };
const miks = (a: Barwa, b: Barwa, k: number): Barwa => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const cache = new Map<string, Barwa>(); const kol = (h: string) => { let c = cache.get(h); if (!c) cache.set(h, (c = barwa(h))); return c; };

/** Kość albo kości wzdłuż gałęzi: jedna na punkt krzywej. */
export type Kosci = string | readonly string[];
export interface GalazOpts {
  p: readonly P3[]; r: readonly number[]; bone?: Kosci; /** Boki przekroju i pierścienie na odcinek. */ sides?: number; rings?: number;
  slot?: number; /** Gotowa waga dwóch kości (kępy na powierzchni modelu). */ bw?: readonly [number, number, number]; /** Ciemny spód bruzd, grzbiet, końcówka. */ col?: readonly [string, string, string?]; /** Głębokość bruzd (ułamek promienia) i ile listew dookoła. */ relief?: number; listwy?: number; /** Skręt listew na metr. */ skret?: number; /** Zgrubienia w kolankach. */ sek?: number;
  /** Koniec ucięty piłą: jasny krążek. */ ciety?: boolean; glow?: number; wisp?: number; gloss?: number; flap?: number; seed?: number; ao?: number; /** Kiedy rośnie (0..1): od i do, dla roślin z mocy. */ wzrost?: readonly [number, number];
}
interface Wiersz { p: Vector3; c: Barwa; aux: readonly [number, number, number, number]; slot: number; flap: number; w: readonly [number, number, number]; mid: Vector3; u: number }

export class Krzew {
  private pos: number[] = []; private col: number[] = []; private aux: number[] = []; private slot: number[] = []; private flap: number[] = []; private bi: number[] = []; private bw: number[] = []; private mid: number[] = []; private u: number[] = []; private uv: number[] = []; private idx: number[] = []; private ids: Map<string, number>; private s = 1;
  constructor(rig?: Rig) { this.ids = new Map(rig ? rig.skeleton.bones.map((b, i) => [b.name, i]) : []); }
  get tris() { return this.idx.length / 3; }
  rnd(a = 0, b = 1) { this.s = (this.s + 0x6d2b79f5) >>> 0; let t = this.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return a + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (b - a); }
  ziarno(s: number) { this.s = s * 7919 + 13; return this; }
  private put(w: Wiersz) { this.pos.push(w.p.x, w.p.y, w.p.z); this.col.push(...w.c); this.aux.push(...w.aux); this.slot.push(w.slot); this.flap.push(w.flap); this.bi.push(w.w[0], w.w[1], 0, 0); this.bw.push(1 - w.w[2], w.w[2], 0, 0); this.mid.push(w.mid.x, w.mid.y, w.mid.z); this.u.push(w.u); return this.pos.length / 3 - 1; }
  private tri(...i: number[]) { this.idx.push(...i); }
  /** Waga kości w miejscu x (w odcinkach krzywej). */
  private waga(b: Kosci | undefined, x: number): readonly [number, number, number] { if (!b) return [0, 0, 0]; const id = (n: string) => this.ids.get(n) ?? 0; if (typeof b === 'string') return [id(b), 0, 0]; const i = klam(Math.floor(x), 0, b.length - 1), j = Math.min(b.length - 1, i + 1), k = x - i; return b[i] === b[j] ? [id(b[i]), 0, 0] : [id(b[i]), id(b[j]), gl(0.1, 0.9, k)]; }

  static krzywa(p: readonly P3[], x: number, out: Vector3) { const n = p.length - 1, i = Math.min(n - 1, Math.max(0, Math.floor(x))), t = x - i, at = (k: number) => p[klam(k, 0, n)], a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), f = (j: 0 | 1 | 2) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); return out.set(f(0), f(1), f(2)); }
  /** Gałąź albo korzeń po krzywej, z korą, sękami i końcem w szpic albo uciętym. */
  galaz(o: GalazOpts) {
    const n = o.p.length - 1, R = o.rings ?? 4, S = o.sides ?? 7, N = n * R, sd = o.seed ?? this.rnd(0, 90), rel = o.relief ?? 0.22, L = o.listwy ?? 3, slot = o.slot ?? SLOT.kora, [c0, c1, c2] = [kol(o.col?.[0] ?? '#241c15'), kol(o.col?.[1] ?? '#6a5c4b'), kol(o.col?.[2] ?? o.col?.[1] ?? '#6a5c4b')], w0 = o.wzrost?.[0] ?? 0, w1 = o.wzrost?.[1] ?? 1;
    const q = V(), q2 = V(), T = V(), U = V(), W = V(), D = V(); Krzew.krzywa(o.p, 0, q); Krzew.krzywa(o.p, 0.05, T).sub(q).normalize(); U.set(0.31, 0.2, 1).cross(T).normalize(); let prev = -1, s = 0;
    for (let k = 0; k <= N; k++) {
      const x = k / R, e = Math.min(n - 1, Math.floor(x)), f = x - e, r0 = o.r[Math.min(e, o.r.length - 1)], r1 = o.r[Math.min(e + 1, o.r.length - 1)]; Krzew.krzywa(o.p, x, q); Krzew.krzywa(o.p, Math.min(n, x + 0.06), q2); if (x >= n - 0.001) { Krzew.krzywa(o.p, n - 0.06, T); T.subVectors(q, T); } else T.subVectors(q2, q); T.normalize(); U.addScaledVector(T, -U.dot(T)).normalize(); W.crossVectors(T, U); if (k) s += D.distanceTo(q); D.copy(q);
      const near = Math.abs(x - Math.round(x)), wezel = Math.round(x) > 0 && Math.round(x) < n ? 1 + (o.sek ?? 0.18) * Math.exp(-((near / 0.16) ** 2)) : 1, r = (r0 + (r1 - r0) * f) * wezel, u = w0 + (w1 - w0) * (x / n), we = o.bw ?? this.waga(o.bone, x), base = this.pos.length / 3;
      if (k === N && !o.ciety) { const c = this.put({ p: q.clone().addScaledVector(T, r * 0.6), c: c2, aux: [1, o.glow ?? 0, o.gloss ?? 0.15, o.wisp ?? 0], slot, flap: o.flap ?? 0, w: we, mid: q.clone(), u }); for (let i = 0; i < S; i++) this.tri(prev + i, c, prev + ((i + 1) % S)); break; }
      for (let i = 0; i < S; i++) {
        const a = (i / S) * 6.2832, g = a + (o.skret ?? 2) * s, h = klam(1 - Math.abs(noise(Math.cos(g) * L * 0.5 + sd, s * 5 + sd, Math.sin(g) * L * 0.5) * 2 - 1)), b = 1 - gl(0.55, 0.95, h), rr = r * (1 + rel * (b - 0.6) + 0.5 * rel * (noise(Math.cos(a) * 1.7 + sd, s * 11, Math.sin(a) * 1.7) - 0.5));
        const p = q.clone().addScaledVector(U, Math.cos(a) * rr).addScaledVector(W, Math.sin(a) * rr), jas = 0.78 + 0.44 * noise(p.x * 9 + sd, p.y * 5, p.z * 9), c = miks(miks(c0, c1, 0.25 + 0.75 * b), c2, gl(0.55, 1, x / n)); this.put({ p, c: [c[0] * jas, c[1] * jas, c[2] * jas], aux: [(o.ao ?? 1) * (0.45 + 0.55 * b) * (0.6 + 0.4 * gl(0, 0.12, x / n)), o.glow ?? 0, o.gloss ?? 0.15, o.wisp ?? 0], slot, flap: (o.flap ?? 0) * (x / n), w: we, mid: q.clone(), u });
      }
      if (prev >= 0) for (let i = 0; i < S; i++) { const j = (i + 1) % S; this.tri(prev + i, base + i, prev + j, prev + j, base + i, base + j); } prev = base;
      if (k === N && o.ciety) { const o0 = this.pos.length / 3; for (let i = 0; i < S; i++) this.put({ p: V(...this.pos.slice((prev + i) * 3, (prev + i) * 3 + 3) as [number, number, number]), c: kol('#a98a5e'), aux: [0.95, 0, 0.3, 0], slot: SLOT.przekroj, flap: 0, w: we, mid: q.clone(), u }); const c = this.put({ p: q.clone().addScaledVector(T, r * 0.05), c: kol('#7e5732'), aux: [0.95, 0, 0.3, 0], slot: SLOT.przekroj, flap: 0, w: we, mid: q.clone(), u }); for (let i = 0; i < S; i++) this.tri(o0 + i, c, o0 + ((i + 1) % S)); }
    }
    return this;
  }
  /** Ostra szczapa złamanego pnia: spłaszczony klin z postrzępionym czubkiem. */
  szczapa(at: P3, d: P3, L: number, w: number, bone?: string, seed = 0) {
    const D = v3(d).normalize(), U = V(0.2, 0.1, 1).cross(D).normalize(), W = V().crossVectors(D, U), A = v3(at), we = this.waga(bone, 0), base = this.pos.length / 3, K = 5;
    for (let k = 0; k <= K; k++) { const t = k / K, zw = w * (1 - 0.86 * t ** 1.5) * (0.85 + 0.4 * noise(seed + 3, t * 4, 1)), gr = w * 0.42 * (1 - 0.8 * t), of = (noise(seed, t * 3, 7) - 0.5) * w * 0.9 * t; for (const [a, b, m] of [[-1, 0, 0], [-0.4, 1, 1], [0.5, 0.8, 1], [1, -0.1, 0], [0.2, -0.9, 0.5]] as const) { const jas = 0.75 + 0.5 * noise(a * 3 + seed, t * 6, b * 3); this.put({ p: A.clone().addScaledVector(D, L * t * (1 - 0.12 * Math.abs(a))).addScaledVector(U, a * zw + of).addScaledVector(W, b * gr), c: miks(kol('#2a2119'), kol(m ? '#9a7d55' : '#5d4c3a'), gl(0, 0.35, t) * jas), aux: [0.4 + 0.6 * gl(0, 0.3, t), 0, 0.2, 0], slot: SLOT.korzen, flap: 0, w: we, mid: A, u: 0.5 }); } if (k) for (let i = 0; i < 5; i++) { const p = base + (k - 1) * 5 + i, j = base + (k - 1) * 5 + ((i + 1) % 5); this.tri(p, p + 5, j, j, p + 5, j + 5); } }
    return this;
  }
  /** Liść dębu: klapowany brzeg, zagięty wzdłuż nerwu. */
  lisc(at: P3 | Vector3, d: P3 | Vector3, L: number, o: { bone?: string; bw?: readonly [number, number, number]; col?: string; col2?: string; glow?: number; flap?: number; szer?: number; u?: number; zgiecie?: number; prosty?: boolean } = {}) {
    const A = at instanceof Vector3 ? at.clone() : v3(at), D = (d instanceof Vector3 ? d.clone() : v3(d)).normalize(), S = V(this.rnd(-1, 1), this.rnd(-0.6, 0.6), this.rnd(-1, 1)).cross(D).normalize(), N = V().crossVectors(S, D), we = o.bw ?? this.waga(o.bone, 0), c0 = miks(kol(o.col ?? '#5c4422'), kol(o.col2 ?? '#8a6a35'), this.rnd()), jas = this.rnd(0.7, 1.25), base = this.pos.length / 3, W = L * (o.szer ?? 0.32), prof = o.prosty ? [0.12, 0.8, 1, 0.75, 0.1] : [0.1, 0.62, 0.42, 1, 0.62, 0.96, 0.55, 0.12], K = prof.length, zg = o.zgiecie ?? this.rnd(-0.25, 0.5), m = A.clone();
    for (let k = 0; k < K; k++) { const t = k / (K - 1), y = L * (0.12 + 0.88 * t), c = A.clone().addScaledVector(D, y).addScaledVector(N, -zg * L * t * t); for (const e of [-1, 0, 1]) this.put({ p: c.clone().addScaledVector(S, e * W * prof[k]).addScaledVector(N, Math.abs(e) * W * 0.28), c: [c0[0] * jas * (e ? 1 : 0.6), c0[1] * jas * (e ? 1 : 0.6), c0[2] * jas * (e ? 1 : 0.6)], aux: [0.7 + 0.3 * t, (o.glow ?? 0) * (e ? 1 : 0.6), 0.25, 0], slot: SLOT.lisc, flap: (o.flap ?? 0.4) * t, w: we, mid: m, u: o.u ?? 0.8 }); if (k) for (let e = 0; e < 2; e++) { const a = base + (k - 1) * 3 + e; this.tri(a, a + 1, a + 4, a, a + 4, a + 3); } }
    return this;
  }
  /** Pióropusz paproci: łuk z malejącymi listkami po obu stronach. up: jak wysoko się wznosi, zanim opadnie. */
  piorko(at: P3, kat: number, L: number, up: number, o: { bone?: string; bw?: readonly [number, number, number]; col?: string; col2?: string; pary?: number; u?: readonly [number, number]; flap?: number; glow?: number } = {}) {
    const A = v3(at), out = V(Math.sin(kat), 0, Math.cos(kat)), bok = V(out.z, 0, -out.x), we = o.bw ?? this.waga(o.bone, 0), n = o.pary ?? 9, c0 = kol(o.col ?? '#2f3d1e'), c1 = kol(o.col2 ?? '#6d8443'), pt = (t: number) => A.clone().addScaledVector(out, L * (t * 0.92 - 0.1 * t * t)).add(V(0, L * up * (1.75 * t - 1.55 * t * t), 0)), [u0, u1] = o.u ?? [0, 1], jas = this.rnd(0.75, 1.2); let last = -1;
    for (let k = 0; k <= n; k++) {
      const t = k / n, p = pt(t), d = pt(Math.min(1, t + 0.03)).sub(pt(Math.max(0, t - 0.03))).normalize(), nn = V().crossVectors(bok, d), u = u0 + (u1 - u0) * t, w = L * 0.3 * Math.sin(Math.PI * klam(0.1 + t * 0.88)) ** 0.8 * (1 - 0.35 * t), row = (q: Vector3, cc: Barwa, ao: number, f: number) => this.put({ p: q, c: [cc[0] * jas, cc[1] * jas, cc[2] * jas], aux: [ao, (o.glow ?? 0) * f, 0.2, 0], slot: SLOT.lisc, flap: (o.flap ?? 0.5) * t, w: we, mid: p, u });
      const a = row(p.clone().addScaledVector(bok, L * 0.008), c0, 0.4 + 0.5 * t, 0), b = row(p.clone().addScaledVector(bok, -L * 0.008), c0, 0.4 + 0.5 * t, 0); if (last >= 0) this.tri(last, a, last + 1, last + 1, a, b); last = a;
      if (k && k < n + 1) for (const s of [-1, 1]) { const g = L * 0.032 * (1.2 - 0.6 * t), tip = p.clone().addScaledVector(bok, s * w).addScaledVector(d, w * 0.34).addScaledVector(nn, -w * 0.14), m = p.clone().addScaledVector(bok, s * w * 0.45).addScaledVector(d, w * 0.1), i0 = row(p.clone().addScaledVector(d, -g), c0, 0.55, 0), i1 = row(m.clone().addScaledVector(d, -g * 1.15).addScaledVector(nn, w * 0.05), c1, 0.9, 0.6), i2 = row(m.clone().addScaledVector(d, g * 1.15).addScaledVector(nn, w * 0.05), c1, 0.9, 0.6), i3 = row(p.clone().addScaledVector(d, g), c0, 0.55, 0), i4 = row(tip, c1, 1, 1); this.tri(i0, i1, i2, i0, i2, i3, i1, i4, i2); }
    }
    return this;
  }
  /** Grzybek na nóżce: kapelusz świeci od spodu i brzegu. */
  grzyb(at: P3 | Vector3, d: P3 | Vector3, h: number, r: number, o: { bone?: string; bw?: readonly [number, number, number]; glow?: number; u?: number } = {}) {
    const A = at instanceof Vector3 ? at.clone() : v3(at), D = (d instanceof Vector3 ? d.clone() : v3(d)).normalize(), top = A.clone().addScaledVector(D, h * 0.5).add(V(0, h * 0.6, 0)), we = o.bw ?? this.waga(o.bone, 0), g = o.glow ?? 0.85, S = 7, u = o.u ?? 0.9, wiersz = (p: Vector3, c: Barwa, gg: number): Wiersz => ({ p, c, aux: [1, gg, 0.4, 0], slot: SLOT.huba, flap: 0, w: we, mid: A, u });
    this.galaz({ p: [[A.x, A.y, A.z], [A.x + D.x * h * 0.45, A.y + D.y * h * 0.35 + h * 0.15, A.z + D.z * h * 0.45], [top.x, top.y, top.z]], r: [r * 0.3, r * 0.24, r * 0.22], bone: o.bone, bw: o.bw, sides: 4, rings: 1, slot: SLOT.huba, col: ['#8d9a78', '#c8d4a8'], relief: 0, glow: g * 0.35, wzrost: [u - 0.1, u] });
    const base = this.pos.length / 3; for (const [k, y] of [[1, -0.12], [0.86, 0.34], [0.45, 0.72]] as const) for (let i = 0; i < S; i++) { const a = (i / S) * 6.283; this.put(wiersz(top.clone().add(V(Math.cos(a) * r * k, y * r, Math.sin(a) * r * k)), kol(k > 0.9 ? '#e4f5c4' : '#a9b07a'), g * (k > 0.9 ? 1 : 0.45))); } const c = this.put(wiersz(top.clone().add(V(0, r * 0.86, 0)), kol('#8d7a4c'), g * 0.3)), b = this.put(wiersz(top.clone().add(V(0, r * 0.1, 0)), kol('#e4f5c4'), g));
    for (let i = 0; i < S; i++) { const j = (i + 1) % S; for (let k = 0; k < 2; k++) this.tri(base + k * S + i, base + (k + 1) * S + i, base + k * S + j, base + k * S + j, base + (k + 1) * S + i, base + (k + 1) * S + j); this.tri(base + 2 * S + i, c, base + 2 * S + j, base + i, base + j, b); } return this;
  }
  /** Kępka włosia: porost, mech, korzonki. Trójkątny przekrój, opada pod własnym ciężarem. */
  wlos(at: Vector3, d: Vector3, L: number, w: number, o: { bone?: Kosci; bw?: readonly [number, number, number]; col?: readonly [string, string]; opad?: number; flap?: number; slot?: number; segs?: number; glow?: number } = {}) {
    const p = at.clone(), D = d.clone().normalize(), n = o.segs ?? 3, [c0, c1] = [kol(o.col?.[0] ?? '#3f4a33'), kol(o.col?.[1] ?? '#84906f')], jas = this.rnd(0.7, 1.25), S = V(this.rnd(-1, 1), 0.1, this.rnd(-1, 1)).cross(D).normalize(); let prev = -1;
    for (let k = 0; k <= n; k++) { const t = k / n, U = V().crossVectors(S, D), ww = w * (1 - t) ** 0.7, c = miks(c0, c1, t), z = (q: Vector3) => this.put({ p: q, c: [c[0] * jas, c[1] * jas, c[2] * jas], aux: [0.35 + 0.65 * gl(0, 0.6, t), (o.glow ?? 0) * t, 0.08, 0], slot: o.slot ?? SLOT.porost, flap: (o.flap ?? 0.5) * t, w: o.bw ?? this.waga(o.bone, t * (typeof o.bone === 'object' ? o.bone.length - 1 : 0)), mid: at, u: 0.9 }), b = this.pos.length / 3;
      if (k === n) { const e = z(p); this.tri(prev, prev + 1, e, prev + 1, prev + 2, e, prev + 2, prev, e); break; } for (let i = 0; i < 3; i++) { const a = i * 2.094; z(p.clone().addScaledVector(S, Math.cos(a) * ww).addScaledVector(U, Math.sin(a) * ww)); } if (prev >= 0) for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; this.tri(prev + i, prev + j, b + i, prev + j, b + j, b + i); } prev = b;
      p.addScaledVector(D, L / n); D.y -= (o.opad ?? 0.5) * (0.5 + t); D.x += this.rnd(-0.12, 0.12); D.z += this.rnd(-0.12, 0.12); D.normalize(); S.addScaledVector(D, -S.dot(D)).normalize(); }
    return this;
  }
  /** Płaski czworokąt z obrazkiem (taśma, blaszka). uv: lewy dolny i prawy górny róg w atlasie. */
  plat(q: readonly [Vector3, Vector3, Vector3, Vector3], c: string, o: { uv?: readonly [number, number, number, number]; w?: readonly (readonly [number, number, number])[]; bone?: string; slot?: number; flap?: readonly number[]; gloss?: number } = {}) { const we = this.waga(o.bone, 0), b = this.pos.length / 3; q.forEach((p, i) => this.put({ p, c: kol(c), aux: [0.95, 0, o.gloss ?? 0.45, 0], slot: o.slot ?? SLOT.zelazo, flap: o.flap?.[i] ?? 0, w: o.w?.[i] ?? we, mid: p, u: 0.9 })); const [a0, b0, a1, b1] = o.uv ?? [0, 0, 1, 1]; this.uv.push(a0, b0, a1, b0, a1, b1, a0, b1); this.tri(b, b + 1, b + 2, b, b + 2, b + 3); return this; }
  /** Stalowy klin wbity w pęknięcie: ostre krawędzie, rozklepany łeb. n: skąd uderzał młot, w: w poprzek pęknięcia. */
  klin(at: Vector3, n: Vector3, w: Vector3, bone: string) {
    const u = new Vector3().crossVectors(w, n), we = this.waga(bone, 0), P = (a: number, b: number, t: number) => at.clone().addScaledVector(u, a).addScaledVector(w, b).addScaledVector(n, t), rz = [[0.04, 0.006, -0.05], [0.042, 0.024, 0.085], [0.054, 0.034, 0.092], [0.05, 0.031, 0.112]].map(([a, b, t]) => [P(-a, -b, t), P(a, -b, t), P(a, b, t), P(-a, b, t)]);
    const sc = (q: Vector3[], c: string) => { const b = this.pos.length / 3; for (const p of q) this.put({ p, c: kol(c), aux: [0.9, 0, 0.62, 0], slot: SLOT.zelazo, flap: 0, w: we, mid: p, u: 0.9 }); this.tri(b, b + 1, b + 2, b, b + 2, b + 3); };
    for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; sc([rz[k][i], rz[k][j], rz[k + 1][j], rz[k + 1][i]], k ? '#6b6a66' : '#454543'); } sc(rz[3], '#7f7e78'); return this;
  }
  /** Numer kości i waga: do kęp sadzonych na powierzchni modelu. */
  kosc(n: string) { return this.ids.get(n) ?? 0; }

  private base() { const g = new BufferGeometry(), f = (n: string, a: number[], s: number) => g.setAttribute(n, new BufferAttribute(new Float32Array(a), s)); f('position', this.pos, 3); f('color', this.col, 3); g.setIndex(this.pos.length / 3 > 65535 ? new BufferAttribute(new Uint32Array(this.idx), 1) : new BufferAttribute(new Uint16Array(this.idx), 1)); g.computeVertexNormals(); return { g, f }; }
  /** Siatka na szkielecie demona, z atrybutami materiału ciała. */
  skora(rig: Rig, m: Material, name: string) { const { g, f } = this.base(); f('aux', this.aux, 4); f('flap', this.flap, 1); f('slot', this.slot, 1); g.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(this.bi), 4)); f('skinWeight', this.bw, 4); if (this.uv.length) f('uv', this.uv, 2); const s = new SkinnedMesh(g, m); s.name = name; s.castShadow = s.receiveShadow = true; s.frustumCulled = false; return s; }
  /** Geometria, która umie rosnąć: aMid to oś, z której wierzchołek się rozchodzi, aU chwila narodzin 0..1. */
  roslina() { const { g, f } = this.base(); f('aMid', this.mid, 3); f('aU', this.u.map((u, i) => [u, this.flap[i], this.aux[i * 4 + 1], this.aux[i * 4]]).flat(), 4); return g; }
}
