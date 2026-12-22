import { BufferAttribute, BufferGeometry, Color, DoubleSide, Euler, FrontSide, Matrix4, Mesh, Quaternion, ShapeUtils, Vector2, Vector3, Vector4, type IUniform } from 'three';
import { mat, type Cell } from '../cell.ts';
import { seeded } from '../units.ts';
import type { Layer, Papers } from './tex.ts';
import type { Napis } from '../napis.ts';

export type P3 = readonly [number, number, number];
export type P2 = readonly [number, number];
/** Cięcie: ściana wycofuje się, gdy kamera zagląda z boku. 1 działowa, 2 lewa, 3 prawa zewnętrzna, 4/5 stromy dach z lewej/prawej. */
export type Cut = 0 | 1 | 2 | 3 | 4 | 5;
export interface Skin {
  t: Layer; /** Barwa (mnoży fakturę). */ c: string; /** Ile metrów ma jeden kafel faktury. */ s?: number;
  /** Zużycie ściany 0..1: odchodzące płaty, tynk, zacieki, cegły. */ wear?: number; /** Świecenie. */ glow?: number; cut?: Cut; /** Połysk 0..1. */ gloss?: number; /** Podatność na wiatr (m). */ wind?: number; /** Losowe rozjaśnienie barwy. */ vary?: number; /** Faktura obrócona o 90° (deski pionowo). */ turn?: boolean;
}
export interface BoxOpts { /** Obrót w stopniach. */ rot?: P3; /** Wzdłuż której osi biegną słoje (domyślnie najdłuższa). */ grain?: 0 | 1 | 2; /** Ścięcie krawędzi w metrach. */ bevel?: number; /** Krzywizna: losowe przesunięcie narożników. */ jit?: number; /** Bez ścian: litery z „lrdugf…” (l -x, r +x, d -y, u +y, b -z, f +z). */ skip?: string; /** Fragment atlasu [u0, v0, u1, v1] na przedniej ścianie. */ face?: readonly [number, number, number, number] }

const cols = new Map<string, Color>(); const col = (c: string) => { let q = cols.get(c); if (!q) cols.set(c, (q = new Color(c))); return q; };
const D2R = Math.PI / 180, tv = new Vector3();

/** Składa duże, nieruchome siatki z prostych kształtów. Każdy pokój, każda elewacja i całe sąsiedztwo to jedna siatka. */
export class Mason {
  readonly paps: Papers; readonly rnd: () => number; private P = new Float32Array(9000); private N = new Float32Array(9000); private C = new Float32Array(9000); private T = new Float32Array(12000); private U = new Float32Array(12000); private I = new Uint32Array(6000); n = 0; private m = 0; private M: Matrix4 | null = null; private k = [1, 1, 1, 0, 0, 0, 0, 0, 0];
  constructor(paps: Papers, seed = 1) { this.paps = paps; this.rnd = seeded(seed); }
  R(a = -1, b = 1) { return a + this.rnd() * (b - a); }
  get tris() { return this.m / 3; }
  private pen(s: Skin) { const c = col(s.c), v = 1 + (this.rnd() - 0.5) * 2 * (s.vary ?? 0), k = this.k; k[0] = c.r * v; k[1] = c.g * v; k[2] = c.b * v; k[3] = this.paps.id(s.t); k[4] = s.wear ?? 0; k[5] = s.glow ?? 0; k[6] = s.cut ?? 0; k[7] = s.gloss ?? 0; k[8] = s.wind ?? 0; }
  private v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, w: number) {
    if ((this.n + 1) * 4 > this.T.length) for (const q of ['P', 'N', 'C', 'T', 'U'] as const) { const a = new Float32Array(this[q].length * 2); a.set(this[q]); this[q] = a; }
    const i = this.n * 3, j = this.n * 4, k = this.k; if (this.M) { tv.set(x, y, z).applyMatrix4(this.M); x = tv.x; y = tv.y; z = tv.z; tv.set(nx, ny, nz).transformDirection(this.M); nx = tv.x; ny = tv.y; nz = tv.z; }
    this.P[i] = x; this.P[i + 1] = y; this.P[i + 2] = z; this.N[i] = nx; this.N[i + 1] = ny; this.N[i + 2] = nz; this.C[i] = k[0]; this.C[i + 1] = k[1]; this.C[i + 2] = k[2]; this.T[j] = u; this.T[j + 1] = w; this.T[j + 2] = k[3]; this.T[j + 3] = k[4]; this.U[j] = k[5]; this.U[j + 1] = k[6]; this.U[j + 2] = k[7]; this.U[j + 3] = k[8]; return this.n++;
  }
  private f(a: number, b: number, c: number) { if (this.m + 3 > this.I.length) { const q = new Uint32Array(this.I.length * 2); q.set(this.I); this.I = q; } this.I[this.m++] = a; this.I[this.m++] = b; this.I[this.m++] = c; }
  /** Wszystko w `f` stanie w tym miejscu. */
  at(x: number, y: number, z: number, ry: number, s: number, f: () => void) { const old = this.M, m = new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(0, ry, 0)), new Vector3(s, s, s)); this.M = old ? old.clone().multiply(m) : m; f(); this.M = old; return this; }

  /** Czworokąt a b c d przeciwnie do ruchu wskazówek (a = lewy dolny). uv w kaflach albo z wymiarów. */
  quad(a: P3, b: P3, c: P3, d: P3, s: Skin, uv?: readonly [number, number, number, number]) {
    this.pen(s); const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = d[0] - a[0], by = d[1] - a[1], bz = d[2] - a[2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const k = 1 / (s.s ?? 1.6), u0 = uv ? uv[0] : 0, v0 = uv ? uv[1] : 0, u1 = uv ? uv[2] : Math.hypot(ax, ay, az) * k, v1 = uv ? uv[3] : Math.hypot(bx, by, bz) * k, i = this.n; if (s.turn) { this.v(...a, nx, ny, nz, v0, u0); this.v(...b, nx, ny, nz, v0, u1); this.v(...c, nx, ny, nz, v1, u1); this.v(...d, nx, ny, nz, v1, u0); } else { this.v(...a, nx, ny, nz, u0, v0); this.v(...b, nx, ny, nz, u1, v0); this.v(...c, nx, ny, nz, u1, v1); this.v(...d, nx, ny, nz, u0, v1); } this.f(i, i + 1, i + 2); this.f(i, i + 2, i + 3); return this;
  }
  /** Pionowa ściana od (ax, az) do (bx, bz), patrząca w lewo od kierunku marszu, z wyciętymi otworami [u0, y0, u1, y1] (u w metrach od a). Faktura trzyma się świata. */
  wall(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, s: Skin, holes: readonly (readonly [number, number, number, number])[] = [], shift = 0) {
    const L = Math.hypot(bx - ax, bz - az), k = 1 / (s.s ?? 1.6), us = [0, L], ys = [y0, y1]; for (const h of holes) { us.push(h[0], h[2]); ys.push(h[1], h[3]); } const U = [...new Set(us)].filter(q => q >= 0 && q <= L).sort((p, q) => p - q), Y = [...new Set(ys)].filter(q => q >= y0 && q <= y1).sort((p, q) => p - q), o = shift + (Math.abs(bx - ax) > Math.abs(bz - az) ? Math.min(ax, bx) : Math.min(az, bz));
    for (let i = 0; i + 1 < U.length; i++) for (let j = 0; j + 1 < Y.length; j++) { const mu = (U[i] + U[i + 1]) / 2, my = (Y[j] + Y[j + 1]) / 2; if (holes.some(h => mu > h[0] && mu < h[2] && my > h[1] && my < h[3])) continue; const p = (u: number, y: number): P3 => [ax + ((bx - ax) * u) / L, y, az + ((bz - az) * u) / L]; this.quad(p(U[i], Y[j]), p(U[i + 1], Y[j]), p(U[i + 1], Y[j + 1]), p(U[i], Y[j + 1]), s, [(o + U[i]) * k, Y[j] * k, (o + U[i + 1]) * k, Y[j + 1] * k]); } return this;
  }
  /** Pozioma płyta z otworami [x0, z0, x1, z1]; up: patrzy w górę. */
  plate(x0: number, x1: number, z0: number, z1: number, y: number, up: boolean, s: Skin, holes: readonly (readonly [number, number, number, number])[] = []) {
    const X = [x0, x1], Zs = [z0, z1], k = 1 / (s.s ?? 1.6); for (const h of holes) { X.push(h[0], h[2]); Zs.push(h[1], h[3]); } const A = [...new Set(X)].filter(q => q >= x0 && q <= x1).sort((p, q) => p - q), B = [...new Set(Zs)].filter(q => q >= z0 && q <= z1).sort((p, q) => p - q);
    for (let i = 0; i + 1 < A.length; i++) for (let j = 0; j + 1 < B.length; j++) { const mx = (A[i] + A[i + 1]) / 2, mz = (B[j] + B[j + 1]) / 2; if (holes.some(h => mx > h[0] && mx < h[2] && mz > h[1] && mz < h[3])) continue; if (up) this.quad([A[i], y, B[j + 1]], [A[i + 1], y, B[j + 1]], [A[i + 1], y, B[j]], [A[i], y, B[j]], s, [A[i] * k, -B[j + 1] * k, A[i + 1] * k, -B[j] * k]); else this.quad([A[i], y, B[j]], [A[i + 1], y, B[j]], [A[i + 1], y, B[j + 1]], [A[i], y, B[j + 1]], s, [A[i] * k, B[j] * k, A[i + 1] * k, B[j + 1] * k]); } return this;
  }
  /** Prostopadłościan o środku (x, y, z). */
  box(x: number, y: number, z: number, w: number, h: number, d: number, s: Skin, o: BoxOpts = {}) {
    this.pen(s); const H = [w / 2, h / 2, d / 2], g = o.grain ?? (w >= h && w >= d ? 0 : h >= d ? 1 : 2), k = 1 / (s.s ?? 1.6), uo = this.rnd() * 7, vo = this.rnd() * 7, b = Math.min(o.bevel ?? 0, H[0] * 0.9, H[1] * 0.9, H[2] * 0.9), q = o.rot ? new Quaternion().setFromEuler(new Euler(o.rot[0] * D2R, o.rot[1] * D2R, o.rot[2] * D2R)) : null, j = o.jit ?? 0;
    const J: number[] = []; if (j) for (let i = 0; i < 24; i++) J.push((this.rnd() - 0.5) * 2 * j);
    const put = (p: number[], n: number[], u: number, v: number) => { const c = (p[0] > 0 ? 1 : 0) + (p[1] > 0 ? 2 : 0) + (p[2] > 0 ? 4 : 0); tv.set(p[0] + (j ? J[c * 3] : 0), p[1] + (j ? J[c * 3 + 1] : 0), p[2] + (j ? J[c * 3 + 2] : 0)); if (q) tv.applyQuaternion(q); const a = tv.x + x, e = tv.y + y, f = tv.z + z; tv.set(n[0], n[1], n[2]); if (q) tv.applyQuaternion(q); return this.v(a, e, f, tv.x, tv.y, tv.z, u, v); };
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      if (o.skip && o.skip.includes('ldbruf'[ax + (sg > 0 ? 3 : 0)])) continue; const a = (ax + 1) % 3, c = (ax + 2) % 3, n = [0, 0, 0]; n[ax] = sg; const ids: number[] = [], alongA = g === a || (g !== c && a !== 1);
      for (const [p, r] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const e = [0, 0, 0]; e[ax] = sg * H[ax]; e[a] = p * (H[a] - b); e[c] = r * (H[c] - b); let u = (alongA ? e[a] : e[c]) * k + uo, v = (alongA ? e[c] : e[a]) * k + vo; if (o.face && ax === 2 && sg > 0) { u = p > 0 ? o.face[2] : o.face[0]; v = r > 0 ? o.face[3] : o.face[1]; } ids.push(put(e, n, u, v)); }
      if (sg > 0) { this.f(ids[0], ids[1], ids[2]); this.f(ids[0], ids[2], ids[3]); } else { this.f(ids[0], ids[2], ids[1]); this.f(ids[0], ids[3], ids[2]); }
    }
    if (b > 0) for (let ax = 0; ax < 3; ax++) { const a = (ax + 1) % 3, c = (ax + 2) % 3; for (const p of [-1, 1]) for (const r of [-1, 1]) { const n = [0, 0, 0]; n[a] = p * 0.7071; n[c] = r * 0.7071; const ids: number[] = []; for (const [t, w2] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const e = [0, 0, 0]; e[ax] = t * (H[ax] - b); e[a] = p * (H[a] - (w2 ? b : 0)); e[c] = r * (H[c] - (w2 ? 0 : b)); ids.push(put(e, n, e[ax] * k + uo, w2 * b * k + vo)); } if (p * r > 0) { this.f(ids[0], ids[1], ids[2]); this.f(ids[0], ids[2], ids[3]); } else { this.f(ids[0], ids[2], ids[1]); this.f(ids[0], ids[3], ids[2]); } } }
    return this;
  }
  /** Tabliczka z napisem albo rysunkiem przodem do +Z; (x, y, z) to jej środek. glow: podświetlenie, tyl: barwa blachy z boku. */
  napis(n: Napis, x: number, y: number, z: number, o: BoxOpts & { glow?: number; gruba?: number; tyl?: string; c?: string } = {}) { const q = this.paps.napis(n), d = o.gruba ?? 0.02; this.box(x, y, z, n.w, n.h, d, { t: 'tynk', c: o.tyl ?? '#4c4a46', s: 0.6 }, { ...o, skip: 'f' + (o.skip ?? '') }); return this.box(x, y, z, n.w, n.h, d, { t: q.t, c: o.c ?? '#8f8e8a', glow: o.glow, gloss: 0.3 }, { rot: o.rot, skip: 'blrud', face: q.face }); }
  /** Belka od punktu do punktu. */
  beam(a: P3, b: P3, w: number, h: number, s: Skin, o: BoxOpts & { roll?: number } = {}) { const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), old = this.M, q = new Quaternion(); d.normalize(); const up = Math.abs(d.y) > 0.98 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0), z = new Vector3().crossVectors(d, up).normalize(), y = new Vector3().crossVectors(z, d); q.setFromRotationMatrix(new Matrix4().makeBasis(d, y, z)); if (o.roll) q.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), o.roll)); const m = new Matrix4().compose(new Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new Vector3(1, 1, 1)); this.M = old ? old.clone().multiply(m) : m; this.box(0, 0, 0, L, h, w, s, { ...o, grain: 0 }); this.M = old; return this; }
  /** Siatka powierzchni p(u, v), u i v od 0 do 1. Normalne liczone z sąsiadów. uv w kaflach. */
  sheet(nu: number, nv: number, p: (u: number, v: number) => P3, s: Skin, uv?: (u: number, v: number, q: P3) => P2, tone?: (u: number, v: number, q: P3) => number, flip = false) {
    this.pen(s); const w = nu + 1, g: P3[] = [], k0 = this.k.slice(0, 3), o = this.n, k = 1 / (s.s ?? 1.6); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) g.push(p(i / nu, j / nv)); const G = (i: number, j: number) => g[Math.max(0, Math.min(nv, j)) * w + Math.max(0, Math.min(nu, i))];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = G(i, j); let a = G(i - 1, j), b = G(i + 1, j); if (Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) + Math.abs(b[2] - a[2]) < 1e-7) { const e = j ? j - 1 : 1; a = G(i - 1, e); b = G(i + 1, e); } const c = G(i, j - 1), d = G(i, j + 1), ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = d[0] - c[0], by = d[1] - c[1], bz = d[2] - c[2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = (Math.hypot(nx, ny, nz) || 1) * (flip ? -1 : 1); nx /= l; ny /= l; nz /= l; const e = uv ? uv(i / nu, j / nv, q) : [q[0] * k, q[1] * k], t = tone ? tone(i / nu, j / nv, q) : 1; this.k[0] = k0[0] * t; this.k[1] = k0[1] * t; this.k[2] = k0[2] * t; this.v(q[0], q[1], q[2], nx, ny, nz, e[0], e[1]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * w + i; if (flip) { this.f(a, a + w + 1, a + 1); this.f(a, a + w, a + w + 1); } else { this.f(a, a + 1, a + w + 1); this.f(a, a + w + 1, a + w); } } return this;
  }
  /** Rura po łamanej; promień stały albo funkcja 0..1. */
  tube(pts: readonly P3[], r: number | ((u: number) => number), s: Skin, sides = 6, cap = true) {
    this.pen(s); const n = pts.length, k = 1 / (s.s ?? 1.6), rf = typeof r === 'number' ? () => r : r, d = new Vector3(), nn = new Vector3(), bb = new Vector3(), prev = new Vector3(); let len = 0; const o = this.n;
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); if (!i) { nn.set(0, 1, 0); if (Math.abs(d.y) > 0.9) nn.set(1, 0, 0); } else nn.copy(prev); nn.addScaledVector(d, -nn.dot(d)).normalize(); prev.copy(nn); bb.crossVectors(d, nn); if (i) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); const R = rf(i / (n - 1)), wr = Math.max(0.12, 6.28 * R * k); for (let q = 0; q <= sides; q++) { const an = (q / sides) * Math.PI * 2, c = Math.cos(an), e = Math.sin(an), nx = nn.x * c + bb.x * e, ny = nn.y * c + bb.y * e, nz = nn.z * c + bb.z * e; this.v(pts[i][0] + nx * R, pts[i][1] + ny * R, pts[i][2] + nz * R, nx, ny, nz, s.turn ? (q / sides) * wr : len * k, s.turn ? len * k : (q / sides) * wr); } }
    const w = sides + 1; for (let i = 0; i + 1 < n; i++) for (let q = 0; q < sides; q++) { const a = o + i * w + q; this.f(a, a + 1, a + w + 1); this.f(a, a + w + 1, a + w); }
    if (cap) for (const e of [0, n - 1]) { const a = pts[e ? n - 2 : 1], b = pts[e]; d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); const c = this.v(b[0], b[1], b[2], d.x, d.y, d.z, 0.5, 0.5); const base = this.n; for (let q = 0; q <= sides; q++) { const i = (o + e * w + q) * 3; if (this.M) { this.n++; this.dup(base + q, o + e * w + q, c); } else { this.v(this.P[i], this.P[i + 1], this.P[i + 2], d.x, d.y, d.z, 0.5 + 0.2 * Math.cos(q), 0.5 + 0.2 * Math.sin(q)); } } for (let q = 0; q < sides; q++) e ? this.f(c, base + q, base + q + 1) : this.f(c, base + q + 1, base + q); }
    return this;
  }
  /** Kopiuje wierzchołek `from` na miejsce `to` z normalną wierzchołka `nr` (zaślepki rur w obróconym układzie). */
  private dup(to: number, from: number, nr: number) { this.n = to; this.v(0, 0, 0, 0, 1, 0, 0.5 + 0.2 * Math.cos(to), 0.5 + 0.2 * Math.sin(to)); for (let i = 0; i < 3; i++) { this.P[to * 3 + i] = this.P[from * 3 + i]; this.N[to * 3 + i] = this.N[nr * 3 + i]; } }
  /** Bryła obrotowa z profilu [promień, wysokość] od dołu do góry. */
  lathe(prof: readonly P2[], x: number, y: number, z: number, s: Skin, sides = 12, tilt?: P3) {
    this.pen(s); const k = 1 / (s.s ?? 1.6), o = this.n, w = sides + 1, q = tilt ? new Quaternion().setFromEuler(new Euler(tilt[0] * D2R, tilt[1] * D2R, tilt[2] * D2R)) : null, n = new Vector3(); let len = 0;
    for (let i = 0; i < prof.length; i++) { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)]; let nr = b[1] - a[1], ny = a[0] - b[0]; const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l; if (i) len += Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]); for (let j = 0; j <= sides; j++) { const an = (j / sides) * Math.PI * 2, c = Math.cos(an), e = Math.sin(an); tv.set(prof[i][0] * c, prof[i][1], -prof[i][0] * e); n.set(nr * c, ny, -nr * e); if (q) { tv.applyQuaternion(q); n.applyQuaternion(q); } this.v(tv.x + x, tv.y + y, tv.z + z, n.x, n.y, n.z, (j / sides) * Math.max(0.3, Math.round(6.28 * prof[0][0] * k)), len * k); } }
    for (let i = 0; i + 1 < prof.length; i++) for (let j = 0; j < sides; j++) { const a = o + i * w + j; this.f(a, a + 1, a + w + 1); this.f(a, a + w + 1, a + w); } return this;
  }
  /** Nieregularna bryła (kamień, kępa, worek). */
  blob(x: number, y: number, z: number, rx: number, ry: number, rz: number, s: Skin, seg = 7, rough = 0.18) { const ph = this.rnd() * 9, r = (a: number, b: number) => 1 + rough * (Math.sin(a * 2 + ph) * Math.cos(b * 3 - ph) + 0.6 * Math.sin(a * 3 - b * 4 + ph * 2)); const f = (u: number, v: number): P3 => { const a = u * Math.PI * 2, b = (v - 0.5) * Math.PI, q = r(a, b); return [x + Math.cos(a) * Math.cos(b) * rx * q, y + Math.sin(b) * ry * q, z - Math.sin(a) * Math.cos(b) * rz * q]; }; const k = 1 / (s.s ?? 1.6), uo = this.rnd() * 5; return this.sheet(seg + 1, Math.max(3, seg - 2), f, s, (u, v) => [uo + u * 6.28 * rx * k, v * 3.14 * ry * k]); }
  /** Płaski wielokąt w płaszczyźnie z, zwrócony do przodu (albo do tyłu). Faktura według świata. */
  poly(pts: readonly P2[], z: number, s: Skin, back = false, holes: readonly (readonly P2[])[] = []) { this.pen(s); const k = 1 / (s.s ?? 1.6), all = [pts, ...holes].flat(), tri = ShapeUtils.triangulateShape(pts.map(p => new Vector2(p[0], p[1])), holes.map(h => h.map(p => new Vector2(p[0], p[1])))), o = this.n; for (const p of all) this.v(p[0], p[1], z, 0, 0, back ? -1 : 1, p[0] * k, p[1] * k); for (const t of tri) { const [a, b, c] = t, p = all[a], q = all[b], r = all[c], ccw = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0; if (ccw !== back) this.f(o + a, o + b, o + c); else this.f(o + a, o + c, o + b); } return this; }
  /** Wielokąt wyciągnięty od z1 (przód) do z0 (tył). */
  prism(pts: readonly P2[], z0: number, z1: number, s: Skin, side: Skin = s, back = false) { this.poly(pts, z1, s); if (back) this.poly(pts, z0, s, true); const n = pts.length, ccw = ShapeUtils.area(pts.map(p => new Vector2(p[0], p[1]))) > 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; if (ccw) this.quad([a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], side); else this.quad([a[0], a[1], z0], [a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0], side); } return this; }
  /** Gotowa geometria. */
  geo() {
    const g = new BufferGeometry(), n = this.n; g.setAttribute('position', new BufferAttribute(this.P.slice(0, n * 3), 3)); g.setAttribute('normal', new BufferAttribute(this.N.slice(0, n * 3), 3)); g.setAttribute('color', new BufferAttribute(this.C.slice(0, n * 3), 3)); g.setAttribute('aTex', new BufferAttribute(this.T.slice(0, n * 4), 4)); g.setAttribute('aMod', new BufferAttribute(this.U.slice(0, n * 4), 4)); g.setIndex(new BufferAttribute(n > 65535 ? this.I.slice(0, this.m) : Uint16Array.from(this.I.subarray(0, this.m)), 1)); return g;
  }
  mesh(cell: Cell, look: MasonLook = {}) { const m = new Mesh(this.geo(), masonMat(cell, this.paps, look)); m.castShadow = m.receiveShadow = true; return m; }
}

export interface MasonLook { seed?: number; /** Co wychodzi spod tapety: tynk i to, co pod nim. */ under?: Layer; core?: Layer; plaster?: string; coreTint?: string; /** Mnożnik świecenia (ruchomy). */ glow?: IUniform<number>; double?: boolean; grime?: number; bump?: number }
/** Materiał domu: faktury z tablicy, zniszczenia ścian, cofanie ścian przed kamerą, nierówności, blask. */
export function masonMat(cell: Cell, paps: Papers, o: MasonLook = {}) {
  const pl = new Color(o.plaster ?? '#8b8371'), ct = new Color(o.coreTint ?? '#a89c94'), under = paps.id(o.under ?? 'tynk'), core = paps.id(o.core ?? 'cegla');
  return mat(cell, { vertexColors: true, rough: 0.86, grime: o.grime ?? 0.5, side: o.double ? DoubleSide : FrontSide, extra: {
    key: 'mur', uniforms: { dTex: paps.u, dRoom: { value: new Vector4(o.seed ?? 0, under, core, o.bump ?? 1) }, dPl: { value: pl }, dCore: { value: ct }, dGlow: o.glow ?? { value: 1 } },
    vertPars: 'attribute vec4 aTex, aMod; varying vec4 vTex, vMod;',
    vert: /* glsl */`vTex = aTex; vMod = aMod; if (aMod.w > 0.) { float l_ph = position.x*1.7 + position.z*1.1; transformed += aMod.w * vec3(sin(lTime*1.3 + l_ph) + .5*sin(lTime*3.1 + l_ph*2.), .25*sin(lTime*2.3 + l_ph), .6*cos(lTime*1.1 + l_ph)); }`,
    fragPars: /* glsl */`varying vec4 vTex, vMod; uniform sampler2DArray dTex; uniform vec4 dRoom; uniform vec3 dPl, dCore; uniform float dGlow; float dH = 0., dPeel = 0.;`,
    fragColor: /* glsl */`
      { vec2 du = dFdx(vTex.xy), dv = dFdy(vTex.xy); vec4 T = textureGrad(dTex, vec3(vTex.xy, floor(vTex.z + .5)), du, dv); float gr = 1.; { float g = lGrime * smoothstep(.42, .78, l_n + .22*l_n2 + .25*(1.-l_ao)); gr = 1. - .62*g; }
        vec3 dA = diffuseColor.rgb * T.rgb * T.rgb * 3.2; dH = T.a * .012; vec2 q = abs(vLn.y) > .5 ? vLw.xz : abs(vLn.x) > .5 ? vLw.zy : vLw.xy; vec2 gx = dFdx(q), gy = dFdy(q);
        float kind = floor(vMod.y + .5), yr = mod(vLw.y + .02, 3.6), rim = 0.;
        if (kind > .5) { vec2 dc = cameraPosition.xz - vec2(vLw.x, -2.2); float sd = dc.x / max(dc.y, 1.); float k = kind < 1.5 ? abs(sd) : (kind < 2.5 || (kind > 3.5 && kind < 4.5)) ? -sd : sd; float cz = mix(1.2, -3.25, smoothstep(.2, .62, k)); float rag = l_fbm(vec3(q*vec2(1.6, 2.3), 4.)) * .9 - .45 + .12*(l_noise(vec3(q*9., 2.)) - .5); float e = cz - (vLw.z + rag); float st = kind > 3.5 ? 9. : yr - (.26 + .3*rag);
          if (e < 0. && st > 0. && yr < 3.34) discard; rim = kind > 3.5 ? 0. : smoothstep(.17, .05, min(max(e, -st), 1.)) * step(.02, smoothstep(.2, .62, k)); }
        if (vTex.w > .01 || rim > 0.) {
          vec3 s = vec3(q, dRoom.x); float w = vTex.w; float hgt = clamp((vLw.y - lLo.y) / max(.5, lHi.y - lLo.y), 0., 1.); float big = l_fbm(s*vec3(.62,.55,1.) + 3.), mid = l_noise(s*vec3(3.1,2.6,1.)), fine = l_noise(s*vec3(13.,11.,1.));
          float dmg = big + .15*mid + .05*fine + .2*(1.-l_ao) + .07*smoothstep(.72, 1., hgt); float t = 1.04 - .4*w; float peel = smoothstep(t, t + .012, dmg), bare = smoothstep(t + .085 + .05*mid, t + .1 + .05*mid, dmg); bare = max(bare, rim); peel = max(peel, rim); dPeel = peel;
          vec4 P = textureGrad(dTex, vec3(q/1.9, dRoom.y), gx/1.9, gy/1.9), B = textureGrad(dTex, vec3(q/1.5, dRoom.z), gx/1.5, gy/1.5);
          float curl = smoothstep(t - .035, t - .004, dmg) * (1.-peel), under = smoothstep(t + .05, t, dmg) * peel; dA *= 1. + .55*curl;
          // zacieki: pasma od sufitu, z ciemniejszą obwódką
          float run = l_noise(vec3(q.x*2.3, q.y*.16, dRoom.x + 5.)) * .62 + l_noise(vec3(q.x*7.7, q.y*.3, dRoom.x + 9.)) * .38; float wet = run + .34*hgt - .02*w; float dr = smoothstep(.66, .78, wet) * w, edge = smoothstep(.62, .68, wet) * smoothstep(.75, .69, wet) * w;
          dA *= mix(vec3(1.), vec3(.5,.44,.34), dr*.75); dA *= 1. - .4*edge; float mould = smoothstep(.52, .8, l_fbm(s*vec3(1.4,1.4,1.) + 20.) + .34*(1.-hgt)*(1.-hgt) - .05) * w; dA = mix(dA, dA*vec3(.36,.42,.34), mould*.7);
          vec3 pc = dPl * gr * P.rgb*P.rgb*3.2 * mix(vec3(1.), vec3(.62,.55,.44), dr*.7) * (1. - .6*under), bc = dCore * gr * B.rgb*B.rgb*3.2;
          dA = mix(dA, pc, peel); dA = mix(dA, bc, bare); dH = mix(dH + .004 + .012*curl, P.a*.012, peel); dH = mix(dH, B.a*.02 - .02, bare); }
        diffuseColor.rgb = dA; }`,
    fragEmit: /* glsl */`{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec2 dh = vec2(dFdx(dH), dFdy(dH)) * dRoom.w; float far = smoothstep(46., 14., vViewPosition.z)*.75 + .25; normal = normalize(abs(det)*normal - far*sign(det)*(dh.x*r1 + dh.y*r2)); }
      roughnessFactor = mix(roughnessFactor, .2, vMod.z * (1.-dPeel) * (1. - .5*l_n)); totalEmissiveRadiance += diffuseColor.rgb * vMod.x * dGlow;`,
  } });
}
