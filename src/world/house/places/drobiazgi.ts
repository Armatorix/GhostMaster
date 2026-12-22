import type { BufferAttribute, Mesh } from 'three';
import { OUT } from '../../cell.ts';
import type { Napis } from '../../napis.ts';
import { Mason, type P3, type Skin } from '../mason.ts';
import type { Papers } from '../tex.ts';

/** Drobiazgi miejskie: flaga, gołąb, klimatyzator, antena, talerz satelitarny. */
const DARK: Skin = { t: 'tynk', c: '#34373a', s: 0.8, gloss: 0.4 }, GREY: Skin = { t: 'blacha', c: '#8a8d8a', s: 1.2, gloss: 0.3 };

/** Zwis przewodu między dwoma punktami. */
export const zwis = (a: P3, b: P3, d: number, n = 9): P3[] => Array.from({ length: n + 1 }, (_, i): P3 => { const u = i / n; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - d * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]; });
/** Gładka krzywa przez podane punkty (n odcinków na przęsło). */
export const krzywa = (p: readonly P3[], n = 6): P3[] => { const o: P3[] = [], g = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))]; for (let i = 0; i + 1 < p.length; i++) for (let k = 0; k < n; k++) { const u = k / n, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), f = (j: 0 | 1 | 2) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u); o.push([f(0), f(1), f(2)]); } o.push(p[p.length - 1]); return o; };
/** Flaga na wietrze: przy drzewcu stoi, na końcu faluje (ruch jest w shaderze). Lewy górny róg w (0, 0, 0). */
export function flaga(paps: Papers, n: Napis, wind = 0.13): Mesh {
  const g = new Mason(paps, 3), q = paps.napis(n), f = q.face, uv = (u: number, v: number): [number, number] => [f[0] + (f[2] - f[0]) * u, f[1] + (f[3] - f[1]) * v]; for (const back of [false, true]) g.sheet(16, 6, (u, v) => [u * n.w * 0.96, (v - 1) * n.h - 0.12 * u * u, 0.1 * Math.sin(u * 7 + v) * u], { t: q.t, c: '#a9a9a2', wind: 1 }, uv, u => 0.85 + 0.3 * Math.sin(u * 9), back);
  const m = g.mesh(OUT, { grime: 0.5 }), p = m.geometry.getAttribute('position') as BufferAttribute, w = m.geometry.getAttribute('aMod') as BufferAttribute; for (let i = 0; i < p.count; i++) w.setW(i, wind * Math.max(0, p.getX(i) / n.w) ** 1.3); return m;
}
/** Śpiący gołąb: głowa wciśnięta w pióra. */
export function golab(m: Mason, x: number, y: number, z: number, ry: number, k = 1, c = '#5f656c') {
  m.at(x, y, z, ry, k, () => { m.blob(0, 0.1, 0, 0.13, 0.085, 0.08, { t: 'tynk', c, s: 0.4 }, 7, 0.05); m.box(-0.15, 0.1, 0, 0.14, 0.025, 0.07, { t: 'kora', c: '#33363b', s: 0.4 }, { rot: [0, 0, 14] }); m.blob(0.085, 0.175, 0, 0.05, 0.05, 0.045, { t: 'tynk', c: '#4a5a58', s: 0.3 }, 6, 0.03); m.box(0.14, 0.165, 0, 0.035, 0.014, 0.014, { t: 'tynk', c: '#8d8468' }); for (const e of [-0.03, 0.03]) m.box(0.01, 0.015, e, 0.01, 0.05, 0.01, { t: 'tynk', c: '#7a4a40' }); });
}
/** Klimatyzator: skrzynka, wentylator za kratą, rura i zaciek pod spodem. Wisi przodem do +Z. */
export function klima(m: Mason, x: number, y: number, z: number, w = 0.85, ry = 0) {
  m.at(x, y, z, ry, 1, () => { const h = w * 0.72; m.box(0, 0, 0, w, h, 0.34, GREY, { bevel: 0.025 }); m.lathe([[0.001, 0], [h * 0.4, 0], [h * 0.4, 0.012]], -w * 0.12, 0, 0.172, { t: 'tynk', c: '#0c0d0e' }, 14, [90, 0, 0]); for (let k = 0; k < 3; k++) m.lathe([[h * (0.13 + k * 0.12), -0.006], [h * (0.145 + k * 0.12), 0.006]], -w * 0.12, 0, 0.19, DARK, 14, [90, 0, 0]); for (let k = 0; k < 4; k++) { const a = k * 0.785, r = h * 0.41; m.beam([-w * 0.12 - Math.cos(a) * r, -Math.sin(a) * r, 0.19], [-w * 0.12 + Math.cos(a) * r, Math.sin(a) * r, 0.19], 0.008, 0.01, DARK); } for (let k = 0; k < 4; k++) m.box(w * 0.36, h * (0.24 - k * 0.15), 0.175, w * 0.16, 0.02, 0.012, DARK); for (const e of [-1, 1]) m.box(e * w * 0.36, -h / 2 - 0.05, -0.02, 0.05, 0.1, 0.3, DARK); });
}
/** Antena jagodowa na dachu, trochę krzywa. */
export function antena(m: Mason, x: number, y: number, z: number, h: number, lean = 0.04, n = 5) { m.tube([[x, y, z], [x + lean * h, y + h, z]], 0.022, DARK, 5); const tx = x + lean * h; m.beam([tx - 0.5, y + h - 0.12, z], [tx + 0.55, y + h - 0.06, z], 0.022, 0.022, DARK); for (let i = 0; i < n; i++) { const q = tx - 0.42 + (i * 0.9) / (n - 1), l = 0.36 - i * 0.03; m.tube([[q, y + h - 0.1, z - l], [q, y + h - 0.1, z + l]], 0.008, DARK, 3, false); m.tube([[q, y + h - 0.1 - l * 0.5, z], [q, y + h - 0.1 + l * 0.5, z]], 0.008, DARK, 3, false); } }
/** Talerz satelitarny: czasza patrzy w stronę dir (w poziomie, radiany od +Z) i w górę pod kątem up. Zwraca punkt ogniska. */
export function talerz(m: Mason, x: number, y: number, z: number, r: number, dir: number, up: number, c = '#9a9c98'): P3 {
  const cu = Math.cos(up), su = Math.sin(up), n: P3 = [Math.sin(dir) * cu, su, Math.cos(dir) * cu], a: P3 = [Math.cos(dir), 0, -Math.sin(dir)], b: P3 = [-Math.sin(dir) * su, cu, -Math.cos(dir) * su], d = r * 0.34, at = (p: number, q: number, h: number): P3 => [x + a[0] * p + b[0] * q + n[0] * h, y + a[1] * p + b[1] * q + n[1] * h, z + a[2] * p + b[2] * q + n[2] * h], S: Skin = { t: 'tynk', c, s: 1.2, gloss: 0.35 }, bowl = (k: number) => (u: number, v: number) => at(Math.cos(u * 6.2832) * r * v, Math.sin(u * 6.2832) * r * v, d * v * v - k);
  m.sheet(28, 5, bowl(0), S, (u, v) => [u * 6, v * 2], (u, v) => 0.7 + 0.35 * v + 0.12 * Math.sin(u * 12.566), true); m.sheet(28, 5, bowl(0.05), { ...S, c: '#6d706e' }, (u, v) => [u * 6, v * 2]); m.tube(Array.from({ length: 29 }, (_, i) => at(Math.cos((i / 28) * 6.2832) * r, Math.sin((i / 28) * 6.2832) * r, d - 0.02)), 0.035, { ...S, c: '#7c7f7c' }, 5, false);
  for (let i = 0; i < 8; i++) { const q = i * 0.785 + 0.2, e = (k: number) => at(Math.cos(q) * r * k, Math.sin(q) * r * k, d * k * k - 0.1); for (const k of [0.1, 0.4, 0.7]) m.beam(e(k), e(k + 0.3), 0.04, 0.05, DARK); } const f = at(0, 0, r * 0.85); for (let i = 0; i < 3; i++) { const q = i * 2.094 + 0.52; m.tube([at(Math.cos(q) * r * 0.92, Math.sin(q) * r * 0.92, d * 0.86), f], 0.018, DARK, 4, false); } m.tube([f, at(0, 0, r * 0.66)], u => 0.05 + 0.05 * u, GREY, 8); return f;
}

const BONE: Skin = { t: 'tynk', c: '#c2b79a', s: 0.5 }, PIT: Skin = { t: 'ziemia', c: '#0c0907' };
/** Czaszka z żuchwą, środek w (x, y, z). open: opadnięta szczęka. */
export function czaszka(m: Mason, x: number, y: number, z: number, open = 0) { m.blob(x, y, z, 0.088, 0.1, 0.1, BONE, 9, 0.03); m.box(x + 0.01, y - 0.1 - open, z + 0.05, 0.085, 0.04, 0.07, BONE, { bevel: 0.012, rot: [14, 0, 0] }); for (const e of [-0.038, 0.042]) m.blob(x + e, y - 0.01, z + 0.087, 0.022, 0.025, 0.015, PIT, 6, 0); m.box(x + 0.002, y - 0.05, z + 0.097, 0.014, 0.024, 0.01, PIT); for (let i = 0; i < 4; i++) m.box(x - 0.022 + i * 0.016, y - 0.083, z + 0.092, 0.012, 0.018, 0.01, { ...BONE, c: '#d5ccb2' }); }
/** Siedzący kościotrup przodem do +Z, biodra na wysokości 0.45. telefon: prawa ręka przy uchu. */
export function kosciotrup(m: Mason, telefon = false) {
  m.tube([[0, 0.45, -0.06], [0, 0.68, -0.09], [0, 0.95, -0.02]], 0.026, BONE, 6); m.blob(0, 0.46, -0.04, 0.12, 0.05, 0.08, BONE, 7, 0.1); m.beam([-0.16, 0.9, -0.03], [0.16, 0.9, -0.03], 0.02, 0.02, BONE); for (let i = 0; i < 5; i++) for (const e of [-1, 1]) { const h = 0.62 + i * 0.062; m.tube([[0, h, -0.08], [e * 0.13, h - 0.01, 0], [e * 0.03, h - 0.05, 0.07]], 0.011, BONE, 4, false); } czaszka(m, 0.02, 1.07, 0.02, telefon ? 0.02 : 0);
  for (const e of [-1, 1]) { m.tube([[e * 0.08, 0.45, 0], [e * 0.1, 0.45, 0.27]], 0.022, BONE, 5); m.blob(e * 0.1, 0.45, 0.28, 0.034, 0.034, 0.034, BONE, 6, 0.05); m.tube([[e * 0.1, 0.43, 0.28], [e * 0.1, 0.05, 0.26]], 0.018, BONE, 5); m.box(e * 0.1, 0.02, 0.31, 0.05, 0.03, 0.14, BONE); m.tube(telefon && e > 0 ? [[0.15, 0.9, -0.03], [0.27, 0.74, 0.08], [0.14, 1.0, 0.09]] : [[e * 0.15, 0.9, -0.03], [e * 0.2, 0.66, 0.04], [e * 0.07, 0.55, 0.24]], 0.014, BONE, 5); }
}
/** Jama w przekroju ziemi: ciemne wnętrze i kamienisty brzeg. Stoi przed innymi znaleziskami. */
export function jama(m: Mason, x: number, y: number, a: number, b: number, c = '#2a2119', glow = 0) { m.poly(Array.from({ length: 24 }, (_, i): [number, number] => { const q = (i / 24) * 6.2832, k = 1 + 0.06 * Math.sin(i * 2.3) + 0.05 * Math.sin(i * 4.1); return [x + Math.cos(q) * a * k, y + Math.sin(q) * b * k]; }), 0.4, { t: 'ziemia', c, s: 1.2, glow }); const n = Math.round((a + b) * 19); for (let i = 0; i < n; i++) { const q = (i / n) * 6.2832; m.blob(x + Math.cos(q) * a * 1.03, y + Math.sin(q) * b * 1.05, 0.38, m.R(0.06, 0.14), m.R(0.05, 0.11), 0.1, { t: 'ziemia', c: '#6b5844', s: 0.9, vary: 0.2 }, 5, 0.2); } }

/** Taras z papą: łaty, attyka z blachą z tyłu i na wybranych bokach. */
export function taras(m: Mason, x0: number, x1: number, y: number, le: boolean, re: boolean, C: Skin, zb = -4.7) {
  const P: Skin = { t: 'lino', c: '#2f3133', s: 3.4 }, T: Skin = { t: 'tynk', c: '#6f7370', s: 1, gloss: 0.4 }, zm = zb / 2; m.plate(x0, x1, zb, 0.05, y + 0.012, true, P); for (let x = x0 + 0.9; x < x1; x += 1.05) m.box(x, y + 0.016, zm, 0.09, 0.012, -zb - 0.1, { ...P, c: '#3b3d3e' }, { rot: [0, m.R(-1, 1), 0] }); for (let i = 0; i < 3; i++) m.box(m.R(x0 + 0.6, x1 - 0.6), y + 0.02, m.R(-4, -0.5), m.R(0.5, 0.9), 0.014, m.R(0.4, 0.8), { ...P, c: '#26282a' }, { rot: [0, m.R(-30, 30), 0] });
  m.box((x0 + x1) / 2, y + 0.24, zb + 0.12, x1 - x0, 0.5, 0.24, C, { bevel: 0.02 }); m.box((x0 + x1) / 2, y + 0.51, zb + 0.12, x1 - x0 + 0.06, 0.04, 0.32, T); for (const [on, x] of [[le, x0 + 0.13], [re, x1 - 0.13]] as const) if (on) { m.box(x, y + 0.24, zm, 0.26, 0.5, -zb, C, { bevel: 0.02, grain: 2 }); m.box(x, y + 0.51, zm, 0.34, 0.04, -zb + 0.06, T, { grain: 2 }); }
}
