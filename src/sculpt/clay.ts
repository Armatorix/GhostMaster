/**
 * Rzeźbiarnia: postać to lista brył (SDF) gładko zlewanych ze sobą. Działa tylko przy budowaniu (tools/bake.ts).
 * Jednostki: metry świata gry (człowiek ma ok. 2.0), oś Y w górę, postać patrzy w +Z, prawa ręka postaci jest po -X.
 */
export type V3 = [number, number, number];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const lerp = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mirrorX = (p: V3): V3 => [-p[0], p[1], p[2]];

export function rgb(hex: string): V3 { const n = parseInt(hex.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }
export function rand(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function hash(x: number, y: number, z: number) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
/** Szum 0..1. */
export function noise(x: number, y: number, z: number) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t: number) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), m = (a: number, b: number, k: number) => a + (b - a) * k;
  return m(m(m(hash(X, Y, Z), hash(X + 1, Y, Z), u), m(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), u), v), m(m(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), u), m(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), u), v), w);
}
/** Szum wielooktawowy, -1..1. */
export function fbm(p: V3, freq: number, oct = 4) { let a = 0.5, s = 0, f = freq; for (let i = 0; i < oct; i++) { s += a * (noise(p[0] * f + i * 17, p[1] * f, p[2] * f - i * 9) * 2 - 1); f *= 2.03; a *= 0.5; } return s; }
/** Ostre grzbiety 0..1: zmarszczki, żyły, kora. */
export function ridge(p: V3, freq: number, oct = 3) { let a = 0.5, s = 0, f = freq; for (let i = 0; i < oct; i++) { s += a * (1 - Math.abs(noise(p[0] * f + i * 31, p[1] * f + i * 7, p[2] * f) * 2 - 1)); f *= 2.1; a *= 0.5; } return s / (1 - 0.5 ** oct); }

/** Obrót Eulera XYZ w stopniach. */
export function rotator(deg: V3) {
  const [a, b, c] = deg.map(d => (d * Math.PI) / 180), ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  const m = [cb * cc, -cb * sc, sb, ca * sc + sa * sb * cc, ca * cc - sa * sb * sc, -sa * cb, sa * sc - ca * sb * cc, sa * cc + ca * sb * sc, ca * cb];
  return { fwd: (p: V3): V3 => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]], inv: (p: V3): V3 => [m[0] * p[0] + m[3] * p[1] + m[6] * p[2], m[1] * p[0] + m[4] * p[1] + m[7] * p[2], m[2] * p[0] + m[5] * p[1] + m[8] * p[2]] };
}

/** Co niesie powierzchnia poza kształtem. */
export interface Skin {
  /** Kolor bazowy (hex) albo funkcja miejsca. */
  col?: string | ((p: V3) => V3);
  /** Kość albo dwie kości: wtedy waga przechodzi z pierwszej na drugą wzdłuż kończyny. */
  bone?: string | [string, string];
  /** Połysk 0..1: 0 mat, 0.5 skóra, 1 mokre. Domyślnie 0.25. */
  gloss?: number;
  /** Własne świecenie 0..1 w kolorze fluxu demona (żyły, wnętrze paszczy, żar). */
  glow?: number;
  /** Jak łatwo to miejsce rozwiewa się w dym 0..1 (dół ciała, końcówki, strzępy). */
  wisp?: number;
  /** Trzepotanie na wietrze 0..1 (tkanina, włosy). */
  flap?: number;
  /** Gniazdo barwy dla ludzi: 0 stały kolor, 1 skóra, 2 włosy, 3 góra, 4 dół, 5 dodatek. */
  slot?: number;
}
export interface Mix extends Skin { /** Miękkość zlania z tym, co już jest (promień w metrach). Domyślnie 0.03. */ k?: number }

type Dist = (p: V3) => number;
interface Op { kind: 'add' | 'cut' | 'warp' | 'paint' | 'and'; d: Dist; k: number; skin: Skin; along?: (p: V3) => number; c: V3; r: number; amt?: (p: V3) => number }

export interface Sample { d: number; col: V3; gloss: number; glow: number; wisp: number; flap: number; slot: number; w: Map<string, number> }

export class Clay {
  readonly ops: Op[] = [];
  private base: Skin;
  lo: V3 = [1e9, 1e9, 1e9]; hi: V3 = [-1e9, -1e9, -1e9];
  constructor(base: Skin = {}) { this.base = base; }

  private grow(c: V3, r: number) { for (let i = 0; i < 3; i++) { this.lo[i] = Math.min(this.lo[i], c[i] - r); this.hi[i] = Math.max(this.hi[i], c[i] + r); } }
  private put(kind: Op['kind'], d: Dist, c: V3, r: number, m: Mix, along?: Op['along']) { const { k = 0.03, ...skin } = m; if (kind === 'add') this.grow(c, r + k * 0.5); this.ops.push({ kind, d, k, skin: { ...this.base, ...skin }, along, c, r }); return this; }

  // ------------------------------------------------------------ bryły
  ball(c: V3, r: number, m: Mix = {}) { return this.put('add', p => len(sub(p, c)) - r, c, r, m); }
  egg(c: V3, r: V3, m: Mix = {}, rot: V3 = [0, 0, 0]) { return this.put('add', egg(c, r, rot), c, Math.max(...r), m); }
  box(c: V3, half: V3, round: number, m: Mix = {}, rot: V3 = [0, 0, 0]) { return this.put('add', box(c, half, round, rot), c, len(half), m); }
  /** Kończyna: stożek o zaokrąglonych końcach. */
  limb(a: V3, b: V3, ra: number, rb: number, m: Mix = {}) { return this.put('add', limb(a, b, ra, rb), lerp(a, b, 0.5), len(sub(b, a)) / 2 + Math.max(ra, rb), m, p => clamp(dot(sub(p, a), sub(b, a)) / (dot(sub(b, a), sub(b, a)) || 1))); }
  torus(c: V3, R: number, r: number, m: Mix = {}, rot: V3 = [0, 0, 0]) { const q = rotator(rot); return this.put('add', p => { const o = q.inv(sub(p, c)); return Math.hypot(Math.hypot(o[0], o[2]) - R, o[1]) - r; }, c, R + r, m); }
  /** Gładki wąż przez punkty (krzywa Catmulla-Roma). bones: jedna kość na punkt (opcjonalnie). */
  tube(pts: V3[], radii: number[], m: Mix = {}, bones?: string[], steps = 5) {
    const at = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))], out: { p: V3; r: number; b: number }[] = [];
    for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < steps; s++) { const t = s / steps, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), f = (j: 0 | 1 | 2) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); out.push({ p: [f(0), f(1), f(2)], r: radii[Math.min(i, radii.length - 1)] * (1 - t) + radii[Math.min(i + 1, radii.length - 1)] * t, b: i + t }); }
    out.push({ p: pts[pts.length - 1], r: radii[radii.length - 1], b: pts.length - 1 });
    for (let i = 0; i < out.length - 1; i++) {
      const mm = bones ? { ...m, bone: [bones[Math.min(bones.length - 1, Math.round(out[i].b))], bones[Math.min(bones.length - 1, Math.round(out[i + 1].b))]] as [string, string] } : m;
      this.limb(out[i].p, out[i + 1].p, out[i].r, out[i + 1].r, { ...mm, k: i ? Math.max(0.002, Math.min(out[i].r, m.k ?? 0.03) * 0.5) : m.k });
    }
    return this;
  }
  /** Dowolna bryła: podaj odległość, środek i promień obejmujący. */
  form(d: Dist, c: V3, r: number, m: Mix = {}) { return this.put('add', d, c, r, m); }

  // ------------------------------------------------------------ obróbka
  /** Wycina kształt. Kolor podany w m trafia na ścianki wycięcia (np. wnętrze paszczy). */
  cut(d: Dist, m: Mix = {}) { return this.put('cut', d, [0, 0, 0], 99, m); }
  /** Zostawia tylko część wspólną z kształtem. */
  keep(d: Dist, m: Mix = {}) { return this.put('and', d, [0, 0, 0], 99, m); }
  /** Przesuwa powierzchnię o f(p) metrów (dodatnie = na zewnątrz): zmarszczki, futro, nierówności. */
  push(f: (p: V3) => number, max = 0.03) { this.ops.push({ kind: 'warp', d: f, k: max, skin: {}, c: [0, 0, 0], r: 99 }); return this; }
  /** Maluje bez zmiany kształtu. mask(p) zwraca 0..1. */
  paint(mask: (p: V3) => number, skin: Skin) { this.ops.push({ kind: 'paint', d: () => 0, k: 0, skin, c: [0, 0, 0], r: 99, amt: mask }); return this; }
  /** Wykonuje rzeźbienie dwa razy: s=1 (lewa, +X) i s=-1 (prawa, -X). Kości nazywaj np. `reka${s>0?'L':'P'}`. */
  both(f: (s: 1 | -1, x: (p: V3) => V3) => void) { f(1, p => p); f(-1, mirrorX); return this; }

  dist(p: V3): number {
    let d = 1e9;
    for (const o of this.ops) {
      if (o.kind === 'add') { const q = o.d(p); d = smin(d, q, o.k); }
      else if (o.kind === 'cut') d = -smin(-d, o.d(p), o.k);
      else if (o.kind === 'and') d = -smin(-d, -o.d(p), o.k);
      else if (o.kind === 'warp' && Math.abs(d) < o.k * 3 + 0.05) d -= o.d(p);
    }
    return d;
  }
  sample(p: V3): Sample {
    let d = 1e9; const s: Sample = { d, col: [0.5, 0.5, 0.5], gloss: 0.25, glow: 0, wisp: 0, flap: 0, slot: 0, w: new Map() };
    const blend = (k: Skin, h: number, withBone: boolean, o?: Op) => {
      if (h <= 0) return;
      const c = k.col === undefined ? null : typeof k.col === 'string' ? rgb(k.col) : k.col(p);
      if (c) s.col = lerp(s.col, c, h);
      for (const n of ['gloss', 'glow', 'wisp', 'flap'] as const) if (k[n] !== undefined) s[n] += (k[n]! - s[n]) * h;
      if (k.slot !== undefined && h > 0.5) s.slot = k.slot;
      if (withBone && k.bone) { for (const [b, w] of s.w) s.w.set(b, w * (1 - h)); const put = (b: string, w: number) => s.w.set(b, (s.w.get(b) ?? 0) + w); if (typeof k.bone === 'string') put(k.bone, h); else { const t = smooth(0.12, 0.88, o?.along ? o.along(p) : 0.5); put(k.bone[0], h * (1 - t)); put(k.bone[1], h * t); } }
    };
    for (const o of this.ops) {
      if (o.kind === 'add') { const q = o.d(p), first = d > 1e8, h = first ? 1 : clamp(0.5 + (0.5 * (d - q)) / Math.max(1e-5, o.k)), hb = first ? 1 : clamp(0.5 + (0.5 * (d - q)) / Math.max(0.03, o.k * 1.5)); const save = s.w; blend({ ...o.skin, bone: undefined }, h, false); s.w = save; blend({ bone: o.skin.bone }, hb, true, o); d = smin(d, q, o.k); }
      else if (o.kind === 'cut') { const q = o.d(p), h = clamp(0.5 + (0.5 * (d + q)) / Math.max(1e-5, o.k)) ; blend({ ...o.skin, bone: undefined }, clamp(h < 0.5 ? 1 : 2 - 2 * h), false); d = -smin(-d, q, o.k); }
      else if (o.kind === 'and') d = -smin(-d, -o.d(p), o.k);
      else if (o.kind === 'warp') { if (Math.abs(d) < o.k * 3 + 0.05) d -= o.d(p); }
      else blend(o.skin, clamp(o.amt!(p)), !!o.skin.bone);
    }
    s.d = d; return s;
  }
  grad(p: V3, e = 0.002): V3 { return norm([this.dist([p[0] + e, p[1], p[2]]) - this.dist([p[0] - e, p[1], p[2]]), this.dist([p[0], p[1] + e, p[2]]) - this.dist([p[0], p[1] - e, p[2]]), this.dist([p[0], p[1], p[2] + e]) - this.dist([p[0], p[1], p[2] - e])]); }
}

export const smin = (a: number, b: number, k: number) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

// ------------------------------------------------------------ same odległości (do cut, keep, masek)
export const ball = (c: V3, r: number): Dist => p => len(sub(p, c)) - r;
export function egg(c: V3, r: V3, rot: V3 = [0, 0, 0]): Dist { const q = rotator(rot); return p => { const o = q.inv(sub(p, c)), a = Math.hypot(o[0] / r[0], o[1] / r[1], o[2] / r[2]), b = Math.hypot(o[0] / r[0] ** 2, o[1] / r[1] ** 2, o[2] / r[2] ** 2); return b < 1e-9 ? -Math.min(...r) : (a * (a - 1)) / b; }; }
export function box(c: V3, half: V3, round = 0, rot: V3 = [0, 0, 0]): Dist { const q = rotator(rot); return p => { const o = q.inv(sub(p, c)), x = Math.abs(o[0]) - half[0] + round, y = Math.abs(o[1]) - half[1] + round, z = Math.abs(o[2]) - half[2] + round; return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - round; }; }
export function limb(a: V3, b: V3, ra: number, rb: number): Dist { const ab = sub(b, a), L = dot(ab, ab) || 1e-9; return p => { const t = clamp(dot(sub(p, a), ab) / L); return Math.hypot(p[0] - a[0] - ab[0] * t, p[1] - a[1] - ab[1] * t, p[2] - a[2] - ab[2] * t) - (ra + (rb - ra) * t); }; }
/** Półprzestrzeń: ujemna po stronie przeciwnej do n. */
export function plane(at: V3, n: V3): Dist { const u = norm(n); return p => dot(sub(p, at), u); }

// ------------------------------------------------------------ opis modelu
export interface Bone { name: string; at: V3; parent?: string }
/** Kępy: futro, pióra, włosy, mech, trawa. Rosną na wyrzeźbionej powierzchni. */
export interface Tufts {
  count: number;
  /** Gęstość 0..1 w danym miejscu (0 = nie rośnie). */
  where: (p: V3, n: V3) => number;
  /** Długość i grubość u nasady, w metrach. */
  length: number | ((p: V3) => number); width: number;
  /** Kierunek układania włosa, np. [0,-1,0.2]; mieszany z normalną. */
  flow: (p: V3, n: V3) => V3;
  /** 0 = sterczy wzdłuż normalnej, 1 = leży wzdłuż flow. */
  lay?: number;
  /** Jak mocno zwija się ku dołowi (grawitacja) 0..1. */
  droop?: number;
  /** Kolor u nasady i na końcu; brak = kolor powierzchni przyciemniony u nasady. */
  col?: [string, string]; vary?: number;
  /** 'hair' cienki stożek, 'feather' płaskie piórko, 'leaf' szeroki liść. */
  shape?: 'hair' | 'feather' | 'leaf';
  wisp?: number; glow?: number; flap?: number; gloss?: number; slot?: number; seed?: number; sides?: number; segs?: number;
}
export interface Part {
  name: string;
  /** Bok oczka siatki w metrach: tułów 0.022–0.03, twarz i dłonie 0.009–0.014, zęby 0.006–0.008. */
  res: number;
  clay: (c: Clay) => void;
  skin?: Skin;
  tufts?: Tufts[];
}
/** Gałka oczna: osobna kula z własnym shaderem. */
export interface Eye { bone: string; at: V3; r: number; iris: string; white?: string; pupil?: 'round' | 'slit' | 'goat' | 'none'; /** 0..1 jak mocno świeci */ glow?: number; /** Kierunek spoczynkowy, domyślnie +Z. */ dir?: V3; irisSize?: number }
export interface Sculpt { id: string; bones: Bone[]; parts: Part[]; eyes?: Eye[] }
