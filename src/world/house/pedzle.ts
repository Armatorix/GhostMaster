import { seeded } from '../units.ts';

/** Pędzle wspólne dla wszystkich faktur domu (tex.ts, wzory.ts). */
export type C2 = CanvasRenderingContext2D;
export interface Sheet { c: C2; h: C2; r: () => number; /** Barwa w skali 0..255. */ g: (v: number, a?: number, warm?: number) => string }
/** Drobne ziarno barwy i wysokości dodawane na końcu. */
export interface Recipe { paint: (s: Sheet) => void; grain?: number; bump?: number; /** Własna barwa piksela przed malowaniem. */ px?: (x: number, y: number) => [number, number, number, number] }
export const N = 512, TAU = Math.PI * 2;
const M = N - 1;

// ------------------------------------------------------------------ wspólny szum (kafelkuje się)
let F: Float32Array | null = null;
export function field() {
  if (F) return F; const f = (F = new Float32Array(N * N)), r = seeded(77); let amp = 0.5;
  for (let n = 8; n <= 256; n *= 2, amp *= 0.55) { const g = Float32Array.from({ length: n * n }, r), k = n / N; for (let y = 0; y < N; y++) { const gy = y * k, y0 = gy | 0, fy = gy - y0, sy = fy * fy * (3 - 2 * fy), a = y0 * n, b = ((y0 + 1) % n) * n; for (let x = 0; x < N; x++) { const gx = x * k, x0 = gx | 0, fx = gx - x0, sx = fx * fx * (3 - 2 * fx), x1 = (x0 + 1) % n, p = g[a + x0], q = g[a + x1], u = g[b + x0], v = g[b + x1]; f[y * N + x] += amp * (p + (q - p) * sx + (u + (v - u) * sx - p - (q - p) * sx) * sy); } } }
  let lo = 9, hi = -9; for (const v of f) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < f.length; i++) f[i] = (f[i] - lo) / (hi - lo); return f;
}
export const at = (x: number, y: number) => F![((y | 0) & M) * N + ((x | 0) & M)];

// ------------------------------------------------------------------ pędzle
/** Rysuje kształt także po drugiej stronie krawędzi, żeby kafel się nie urywał. */
export const wrap = (c: C2, x: number, y: number, r: number, f: () => void) => { for (const dx of [0, x < r ? N : x > N - r ? -N : 9e9]) for (const dy of [0, y < r ? N : y > N - r ? -N : 9e9]) if (dx < 1e9 && dy < 1e9) { c.save(); c.translate(x + dx, y + dy); f(); c.restore(); } };
export const blots = (s: Sheet, n: number, lo: number, hi: number, r0: number, r1: number, a: number, warm = 0) => { for (let i = 0; i < n; i++) { const x = s.r() * N, y = s.r() * N, r = r0 + s.r() * (r1 - r0), v = lo + s.r() * (hi - lo); wrap(s.c, x, y, r, () => { const g = s.c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, s.g(v, a, warm)); g.addColorStop(1, s.g(v, 0, warm)); s.c.fillStyle = g; s.c.fillRect(-r, -r, r * 2, r * 2); }); } };
/** Pęknięcia: ciemna kreska w barwie i rowek w wysokości. */
export const cracks = (s: Sheet, n: number, len: number, dark = 60, w = 1.4) => { for (let i = 0; i < n; i++) { let x = s.r() * N, y = s.r() * N, a = s.r() * TAU; const pts: [number, number][] = [[x, y]]; for (let k = 0; k < len; k++) { a += (s.r() - 0.5) * 1.3; x += Math.cos(a) * 9; y += Math.sin(a) * 9; pts.push([x, y]); } for (const [c, st, lw] of [[s.c, s.g(dark, 0.75), w], [s.h, 'rgba(0,0,0,.8)', w * 1.5]] as const) for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { c.strokeStyle = st; c.lineWidth = lw; c.beginPath(); pts.forEach((p, k) => (k ? c.lineTo(p[0] + ox, p[1] + oy) : c.moveTo(p[0] + ox, p[1] + oy))); c.stroke(); } } };
export const slab = (c: C2, x: number, y: number, w: number, h: number, r: number, st: string) => { c.fillStyle = st; for (const ox of [0, x + w > N ? -N : 9e9]) for (const oy of [0, y + h > N ? -N : 9e9]) if (ox < 1e9 && oy < 1e9) { c.beginPath(); c.roundRect(x + ox, y + oy, w, h, r); c.fill(); } };
export const brick = (s: Sheet, cols: number, rows: number, gap: number, shade: () => string, base: string, chip = 0.12) => { const w = N / cols, h = N / rows; s.c.fillStyle = base; s.c.fillRect(0, 0, N, N); s.h.fillStyle = '#222'; s.h.fillRect(0, 0, N, N); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = i * w + (j % 2 ? w / 2 : 0), y = j * h, d = s.r(), low = d < chip; slab(s.c, x + gap / 2, y + gap / 2, w - gap, h - gap, 3, shade()); slab(s.h, x + gap / 2, y + gap / 2, w - gap, h - gap, 4, low ? '#555' : `rgb(${150 + d * 70},0,0)`); } };
/** Słoje: niska częstotliwość wzdłuż x, wysoka w poprzek. */
export const wood = (x: number, y: number, k = 0): number => { const w = at(x * 0.25 + 90 + k * 37, y * 0.5 + k * 91) - 0.5, a = at(x * 0.05 + k * 57, y + w * 46 + k * 13), b = at(x * 0.12 + 300, y * 3.1 + w * 90); return a * 0.7 + b * 0.3; };
export const dot = (c: C2, x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
/** Motyw tapety powtórzony z przesunięciem co drugi rząd. */
export const motif = (s: Sheet, nx: number, ny: number, f: (c: C2, i: number, j: number) => void) => { const w = N / nx, h = N / ny; for (const c of [s.c, s.h]) for (let j = -1; j <= ny; j++) for (let i = -1; i <= nx; i++) { c.save(); c.translate((i + (((j % 2) + 2) % 2 ? 1 : 0.5)) * w, (j + 0.5) * h); f(c, i, j); c.restore(); } };
export const paper = (s: Sheet) => { s.h.fillStyle = '#808080'; s.h.fillRect(0, 0, N, N); blots(s, 26, 120, 165, 40, 120, 0.22); for (let i = 0; i < N; i += 2) { s.c.fillStyle = `rgba(0,0,0,${0.02 + s.r() * 0.05})`; s.c.fillRect(i, 0, 1, N); } };
export const leafP = (c: C2, x: number, y: number, len: number, wd: number, a: number) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.45, -wd, len, 0); c.quadraticCurveTo(len * 0.45, wd, 0, 0); c.fill(); c.restore(); };
/** W warstwie wysokości ten sam motyw jest lekko wypukły. */
export const ink = (s: Sheet, c: C2, v: number, warm = 0, a = 1, up = 200) => (c === s.h ? `rgba(${up},0,0,${a})` : s.g(v, a, warm));

/** Los przypisany do komórki: ta sama trójka daje zawsze tę samą liczbę 0..1. */
export const los = (i: number, j: number, k = 0) => { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(k | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Podział na nieregularne komórki (kamienie, łupek), kafelkuje się. Wynik w `kom`: a = odległość do środka, b = do sąsiada, i/j = numer komórki. */
export const kom = { a: 0, b: 0, i: 0, j: 0 };
export const komorki = (nx: number, ny: number, luz: number, seed: number) => (x: number, y: number) => {
  const gx = (x / N) * nx, gy = (y / N) * ny, ix = Math.floor(gx), iy = Math.floor(gy); kom.a = kom.b = 9;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const i = (ix + dx + nx) % nx, j = (iy + dy + ny) % ny, px = ix + dx + 0.5 + (los(i, j, seed) - 0.5) * luz - gx, py = iy + dy + 0.5 + (los(i, j, seed + 1) - 0.5) * luz - gy, d = Math.sqrt(px * px + py * py); if (d < kom.a) { kom.b = kom.a; kom.a = d; kom.i = i; kom.j = j; } else if (d < kom.b) kom.b = d; }
};
