import type { BoxOpts, Mason, P3, Skin } from '../mason.ts';
import type { Napis } from '../../napis.ts';
import { BACK } from '../plan.ts';
import type { DressCtx } from './index.ts';

/** Rzeczy wspólne dla wiejskich lokacji: zwierzęta, flagi, girlandy, znicze i drobne pędzle do plakatów. */
export const BLACHA: Skin = { t: 'blacha', c: '#77787a', s: 1.1, gloss: 0.4 }, ZELAZO: Skin = { t: 'blacha', c: '#3f3c3c', s: 0.8 }, PAPA: Skin = { t: 'beton', c: '#3f4044', s: 2.6 }, PLASTIK: Skin = { t: 'tynk', c: '#a7a497', s: 1.2, gloss: 0.5 };

/** Koza bokiem do widza, pyskiem w +X. pasie: łeb przy ziemi. Oczy świecą, bo koza zawsze patrzy. */
export function koza(m: Mason, x: number, y: number, z: number, ry: number, k = 1, c = '#8d877b', pasie = false) {
  const S: Skin = { t: 'sloma', c, s: 0.7, vary: 0.05 }, D: Skin = { t: 'sloma', c: '#6b6052', s: 0.4 }, H: Skin = { t: 'beton', c: '#7a6d58', s: 0.3 };
  m.at(x, y, z, ry, k, () => {
    m.blob(0, 0.6, 0, 0.45, 0.25, 0.2, S, 10, 0.05); m.blob(0.28, 0.62, 0, 0.21, 0.24, 0.17, S, 8, 0.05); m.blob(-0.3, 0.63, 0, 0.2, 0.22, 0.17, S, 8, 0.05); m.tube([[-0.45, 0.74, 0], [-0.55, 0.9, 0], [-0.52, 0.95, 0]], u => 0.045 - 0.03 * u, S, 5);
    for (let i = 0; i < 14; i++) { const q = -0.4 + i * 0.06, e = i % 2 ? 1 : -1; m.tube([[q, 0.5, e * 0.17], [q + 0.02, 0.33 + 0.05 * ((i * 3) % 4) * 0.4, e * 0.15]], u => 0.032 * (1.1 - u), S, 4, false); }
    for (const [a, b, d] of [[0.3, 0.1, 0.02], [0.24, -0.1, -0.05], [-0.31, 0.1, -0.03], [-0.36, -0.1, 0.04]]) { m.tube([[a, 0.52, b], [a + d * 0.5 - 0.02, 0.28, b], [a + d, 0.04, b]], u => 0.066 - 0.036 * Math.min(1, u * 1.5), S, 6); m.lathe([[0.042, 0], [0.034, 0.06]], a + d + 0.01, 0, b, D, 6); }
    const n: P3[] = pasie ? [[0.36, 0.68, 0], [0.55, 0.55, 0], [0.62, 0.3, 0]] : [[0.34, 0.72, 0], [0.48, 0.92, 0], [0.54, 1.06, 0]], [hx, hy] = pasie ? [0.62, 0.27] : [0.54, 1.09], dx = pasie ? 0.13 : 0.25, dy = pasie ? -0.21 : -0.08;
    m.tube(n, u => 0.115 - 0.04 * u, S, 7); m.tube([[hx - 0.05, hy + 0.01, 0], [hx + dx * 0.4, hy + dy * 0.4, 0], [hx + dx, hy + dy, 0]], u => 0.082 - 0.038 * u, S, 7);
    for (const e of [-1, 1]) {
      m.tube(pasie ? [[hx - 0.03, hy + 0.07, e * 0.035], [hx - 0.17, hy + 0.2, e * 0.06], [hx - 0.33, hy + 0.18, e * 0.1]] : [[hx, hy + 0.05, e * 0.035], [hx - 0.06, hy + 0.23, e * 0.06], [hx - 0.24, hy + 0.32, e * 0.1]], u => 0.036 - 0.026 * u, H, 6, false);
      m.tube([[hx - 0.01, hy + 0.02, e * 0.06], [hx - 0.05, hy - 0.02, e * 0.12], [hx - 0.06, hy - 0.1, e * 0.17]], u => 0.034 - 0.02 * u, S, 5); m.box(hx + dx * 0.32, hy + dy * 0.32 + 0.028, e * 0.069, 0.034, 0.017, 0.014, { t: 'tynk', c: '#f0c765', glow: 3.4 });
    }
    m.tube([[hx + dx * 0.8, hy + dy - 0.02, 0], [hx + dx * 0.68, hy + dy - 0.24, 0]], u => 0.036 * (1.08 - u), S, 4, false);
  });
}

/** Flaga na drążku: płótno z pasów od góry, jeden bok przy drzewcu w (x, y), długość d w stronę sg, zwisa i faluje. */
export function flaga(m: Mason, x: number, y: number, z: number, sg: number, d: number, h: number, pasy: readonly string[], wisi = 0.35) {
  pasy.forEach((c, i) => { const v0 = i / pasy.length, dv = 1 / pasy.length; for (const back of [false, true]) m.sheet(12, 4, (u, v) => { const q = v0 + (1 - v) * dv; return [x + sg * d * u * (1 - 0.12 * wisi), y - q * h - wisi * u * u * h * 0.7 + 0.03 * Math.sin(u * 9 + q * 4), z + 0.09 * Math.sin(u * 8 - q * 2.2) * u]; }, { t: 'tynk', c, s: 0.9, wind: 0.035 }, undefined, u => 0.72 + 0.36 * Math.abs(Math.sin(u * 8)), sg < 0 !== back); });
}
/** Zwis między dwoma punktami. */
export const zwis = (a: P3, b: P3, s: number, n = 12): P3[] => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - s * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u] as const; });
/** Balon na sznurku; flak wisi w dół. */
export function balon(m: Mason, x: number, y: number, z: number, r: number, c: string, flak = false) {
  const S: Skin = { t: 'tynk', c, s: 0.9, gloss: 0.9, wind: 0.03 }; if (flak) { m.lathe([[0.012, 0.16], [r * 0.36, 0.1], [r * 0.5, -r * 0.5], [r * 0.34, -r * 1.1], [0.012, -r * 1.35]], x, y, z, S, 9, [0, 0, m.R(-12, 12)]); return; }
  m.lathe([[0.001, r * 1.12], [r * 0.6, r * 0.9], [r * 0.97, r * 0.2], [r * 0.86, -r * 0.45], [r * 0.4, -r], [0.02, -r * 1.22], [0.045, -r * 1.34]], x, y, z, S, 11, [m.R(-10, 10), 0, m.R(-12, 12)]);
}
/** Znicz: szklany klosz z płomykiem i blaszanym daszkiem. */
export function znicz(m: Mason, x: number, y: number, z: number, c: string, k = 1, h = 0.24) { m.lathe([[0.05, 0], [0.062, 0.02], [0.058, h * 0.62], [0.045, h * 0.7]], x, y, z, { t: 'tynk', c, s: 0.4, glow: 2.4 * k, gloss: 0.9 }, 7); m.lathe([[0.066, h * 0.7], [0.05, h * 0.86], [0.012, h], [0.001, h * 1.02]], x, y, z, { t: 'blacha', c: '#7d6b42', s: 0.4 }, 7); }

// ------------------------------------------------------------------ pędzle do plakatów
export type C2D = CanvasRenderingContext2D;
/** Plamy, zagięcia i przybrudzone rogi: papier, który wisi tu od dawna. */
export function stary(c: C2D, W: number, H: number, k = 1, seed = 1) {
  let s = seed * 7919; const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 7 * k; i++) { const x = r() * W, y = r() * H, q = (0.1 + r() * 0.35) * Math.min(W, H), g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, `rgba(84,62,30,${0.1 + 0.12 * r()})`); g.addColorStop(1, 'rgba(84,62,30,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  c.strokeStyle = 'rgba(60,46,26,.22)'; c.lineWidth = Math.max(1, W / 260); for (const f of [0.5]) { c.beginPath(); c.moveTo(0, H * f); c.lineTo(W, H * f + r() * 3); c.moveTo(W * f, 0); c.lineTo(W * f + r() * 3, H); c.stroke(); } const e = c.createLinearGradient(0, 0, 0, H); e.addColorStop(0, 'rgba(40,28,14,.28)'); e.addColorStop(0.12, 'rgba(40,28,14,0)'); e.addColorStop(0.88, 'rgba(40,28,14,0)'); e.addColorStop(1, 'rgba(40,28,14,.3)'); c.fillStyle = e; c.fillRect(0, 0, W, H);
}
/** Promienie zza środka. */
export const promienie = (c: C2D, x: number, y: number, R: number, n: number, a: string) => { c.fillStyle = a; for (let i = 0; i < n; i++) { const q = (i / n) * Math.PI * 2, d = Math.PI / n / 1.1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(q - d / 2) * R, y + Math.sin(q - d / 2) * R); c.lineTo(x + Math.cos(q + d / 2) * R, y + Math.sin(q + d / 2) * R); c.fill(); } };
export const kolo = (c: C2D, x: number, y: number, r: number, st: string) => { c.fillStyle = st; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
export const kontur = (c: C2D, pts: readonly (readonly [number, number])[], st: string, zamknij = true) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); if (zamknij) { c.closePath(); c.fillStyle = st; c.fill(); } else { c.strokeStyle = st; c.stroke(); } };
/** Wiersz tekstu dopasowany do szerokości. */
export function pisz(c: C2D, t: string, x: number, y: number, px: number, st: string, max: number, font = 'Georgia, serif', waga = 700, na: CanvasTextAlign = 'center') { c.fillStyle = st; c.textAlign = na; c.textBaseline = 'middle'; c.font = `${waga} ${px}px ${font}`; const w = c.measureText(t).width; if (w > max) c.font = `${waga} ${(px * max) / w}px ${font}`; c.fillText(t, x, y); }
export const BLOK = '"Arial Narrow", "Helvetica Neue", Arial, sans-serif', REKA = '"Bradley Hand", "Segoe Print", "Comic Sans MS", cursive', SZABLON = 'Impact, "Arial Black", sans-serif', GOTYK = '"Grenze Gotisch", Georgia, serif';

/** Wiesza tabliczkę na tylnej ścianie pokoju (x w metrach świata, y nad podłogą) i rezerwuje jej miejsce. */
export function wisi(c: DressCtx, n: Napis, x: number, y: number, o: BoxOpts & { glow?: number; gruba?: number; tyl?: string; z?: number } = {}) { c.m.napis(n, x, c.y0 + y, BACK + (o.z ?? 0.03), o); c.take(x - n.w / 2 - 0.05, x + n.w / 2 + 0.05); }
/** Drewniana rama wokół tabliczki. */
export function rama(m: Mason, x: number, y: number, w: number, h: number, s: Skin, g = 0.05, rz = 0) { m.box(x, y, BACK + 0.012, w + g * 2, h + g * 2, 0.024, s, { rot: [0, 0, rz] }); for (const [dx, dy, a, b] of [[0, (h + g) / 2, w + g * 2, g], [0, -(h + g) / 2, w + g * 2, g], [(w + g) / 2, 0, g, h], [-(w + g) / 2, 0, g, h]]) { const c = Math.cos((rz * Math.PI) / 180), q = Math.sin((rz * Math.PI) / 180); m.box(x + dx * c - dy * q, y + dx * q + dy * c, BACK + 0.035, a, b, 0.045, s, { rot: [0, 0, rz], bevel: 0.01 }); } }
