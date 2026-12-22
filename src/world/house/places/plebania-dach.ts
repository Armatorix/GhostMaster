import { OUT } from '../../cell.ts';
import { FLOOR } from '../../units.ts';
import { Mason, type P2, type P3, type Skin } from '../mason.ts';
import type { Plan } from '../plan.ts';
import type { RoofCtx, Shape } from '../roof.ts';
import { LIT } from '../site.ts';
import { BLACHA, BLOK, REKA, ZELAZO, kontur, pisz, stary, zwis } from './wiejskie.ts';

const TYNK: Skin = { t: 'tynk', c: '#c9b98f', s: 2, wear: 0.16 }, STYRO: Skin = { t: 'tynk', c: '#d2d2ca', s: 0.7, vary: 0.05 }, DACH: Skin = { t: 'dachowka', c: '#8e4030', s: 1.5 };

/** Dach dwuspadowy pod nową czerwoną dachówką. Na niego właśnie się zbiera. */
export function plebaniaPolac(p: Plan): Shape {
  const n = p.tiers.length, t = p.tiers[n - 1], lo = p.tiers[n - 2], T = p.st.T, L = t.x0 - T, R = t.x1 + T, a = lo.x0 - T, b = lo.x1 + T, yl = t.y0, y = yl + FLOOR, cx = (t.x0 + t.x1) / 2;
  return { line: [[a - 1, yl - 0.35], [L - 0.62, y + 0.35], [L + 0.4, y + 0.8], [cx, y + 3.1], [R - 0.4, y + 0.8], [R + 0.62, y + 0.35], [b + 1, yl - 0.35]], th: 0.22, skin: DACH, edge: 'deski', edgeC: '#8a6a4c', round: 0, over: 0.4, rag: 0.05 };
}

/** Wszystko, co wyrosło na dachu i ścianach: kominy, głośniki zamiast dzwonów, gwiazda po szopce, baner i styropian. */
export function plebaniaDach(c: RoofCtx): number {
  const { p, m, yb, cx, peak, obj, jobs, paps, smoke } = c, n = p.tiers.length, lo = p.tiers[n - 2], T = p.st.T, L = lo.x0 - T, R = lo.x1 + T, yl = yb - FLOOR, slope = (x: number) => { const l = plebaniaPolac(p).line; for (let i = 0; i + 1 < l.length; i++) if (x >= l[i][0] && x <= l[i + 1][0]) return l[i][1] + ((l[i + 1][1] - l[i][1]) * (x - l[i][0])) / (l[i + 1][0] - l[i][0]); return yb; };
  // kominy: jeden dymi, na drugim cztery blaszane tuby, czyli dzwony z pendrive'a
  const komin = (x: number, z: number, h: number, w: number) => { const y0 = slope(x) - 0.5; m.box(x, y0 + (h - y0) / 2, z, w, h - y0, w * 0.8, { t: 'cegla', c: '#8f5a48', s: 1.1 }, { grain: 0 }); m.box(x, h - 0.1, z, w + 0.16, 0.12, w * 0.8 + 0.16, { t: 'beton', c: '#8d8a84', s: 1 }, { bevel: 0.02 }); for (const e of [-0.2, 0.2]) m.lathe([[0.1, 0], [0.1, 0.24], [0.14, 0.26], [0.14, 0.34]], x + e * w, h - 0.04, z, BLACHA, 9); };
  komin(cx + 3.1, -3, yb + 3.55, 0.95); smoke.push([cx + 3.1, yb + 4, -3]); komin(cx - 2.9, -2.8, yb + 3.05, 0.8);
  { const x = cx - 2.9, y = yb + 3.6, z = -2.8; m.tube([[x, yb + 3, z], [x, y + 0.42, z]], 0.035, ZELAZO, 6); for (const [a, h] of [[0.5, 0.05], [2.3, 0.02], [-0.7, 0.42], [3.5, 0.38]]) { const d: P3 = [Math.cos(a), 0, Math.sin(a) * 0.8 + 0.35]; m.tube([[x + d[0] * 0.05, y + h - 0.12, z + d[2] * 0.05], [x + d[0] * 0.2, y + h - 0.12, z + d[2] * 0.2], [x + d[0] * 0.38, y + h - 0.11, z + d[2] * 0.38], [x + d[0] * 0.52, y + h - 0.1, z + d[2] * 0.52]], u => 0.045 + 0.2 * u ** 2.4, { t: 'tynk', c: '#8d908e', s: 0.6, gloss: 0.8 }, 12); } }
  // antena satelitarna na drugim kominie
  m.sheet(12, 3, (u, v) => { const a = u * 6.283, r = 0.44 * (1 - v); return [cx + 3.72 + Math.cos(a) * r, yb + 2.7 + Math.sin(a) * r, -2.5 - 0.35 * (1 - (r / 0.44) ** 2) * 0.4]; }, { t: 'tynk', c: '#9b9b94', s: 0.8, gloss: 0.6 }); m.tube([[cx + 3.72, yb + 2.7, -2.64], [cx + 3.72, yb + 2.62, -2.14]], 0.012, ZELAZO, 4); m.tube([[cx + 3.4, yb + 2.4, -2.9], [cx + 3.72, yb + 2.7, -2.7]], 0.02, ZELAZO, 4);
  // gąsiory na kalenicy
  for (let i = 0; i < 9; i++) m.tube([[cx, peak + 0.02, 0.35 - i * 0.58], [cx, peak + 0.035, -0.2 - i * 0.58]], 0.12, DACH, 7);
  // kogut na kalenicy: patrzy, skąd wieje, i zawsze wychodzi na to, że z kurii
  { const g = new Mason(paps, 51), K: Skin = { t: 'blacha', c: '#55483c', s: 0.5 }; g.poly([[-0.42, 0.3], [-0.5, 0.62], [-0.3, 0.5], [-0.34, 0.72], [-0.12, 0.4], [0.1, 0.38], [0.2, 0.62], [0.14, 0.72], [0.22, 0.78], [0.27, 0.72], [0.34, 0.76], [0.35, 0.66], [0.48, 0.6], [0.36, 0.56], [0.3, 0.3], [0.08, 0.14], [-0.2, 0.16]], 0, K); g.beam([-0.55, 0.06, 0], [0.55, 0.06, 0], 0.03, 0.02, K); g.poly([[0.55, 0.06], [0.42, 0.15], [0.42, -0.03]], 0.012, K); g.tube([[0, 0.2, 0], [0, -0.1, 0]], 0.02, K, 5); const o = g.mesh(OUT, { double: true }); o.position.set(cx, peak + 0.62, -0.6); obj.add(o); jobs.push(t => { o.rotation.y = 0.5 * Math.sin(t * 0.31) + 0.22 * Math.sin(t * 0.9); }); m.tube([[cx, peak - 0.1, -0.6], [cx, peak + 0.56, -0.6]], 0.022, ZELAZO, 5); m.tube([[cx, peak + 0.4, -0.6], [cx + 1.2, slope(cx + 1.2) + 0.05, -0.62], [cx + 4.7, slope(cx + 4.7) + 0.05, -0.62]], 0.008, ZELAZO, 3, false); }
  gwiazda(m, cx - 5.3, slope(cx - 5.3)); baner(m, 17.35, slope); lukarna(m, slope);
  // styropian na świeżo ocieplonych ścianach: w przekroju widać, ile wyszło z ofiary
  for (const [x, k, cut] of [[L, -1, 2], [R, 1, 3]] as const) { const X = x + k * 0.09, y1 = yl - 0.5; m.box(X, y1 / 2 + 0.1, -2.35, 0.17, y1 - 0.1, 4.5, { ...TYNK, cut }, { grain: 1, bevel: 0.01, skip: 'f' }); const N = 13; for (let i = 0; i < N; i++) m.box(X, 0.2 + ((i + 0.5) * (y1 - 0.15)) / N, -0.05, 0.16, (y1 - 0.15) / N - 0.012, 0.1 + 0.03 * (i % 2), { ...STYRO, cut }, { jit: 0.006, bevel: 0.008 }); }
  // rynny i rury spustowe
  for (const [x, k] of [[L - 1.05, 1], [R + 1.05, -1]]) { m.tube([[x, yl - 0.42, 0.3], [x, yl - 0.46, -4.9]], 0.085, { t: 'blacha', c: '#7a4a34', s: 0.8 }, 8); m.tube([[x, yl - 0.5, -0.35], [x + k * 0.3, yl - 0.78, -0.35], [x + k * 0.8, yl - 0.95, -0.35], [x + k * 0.8, k > 0 ? 3.9 : 0.35, -0.35]], 0.055, { t: 'blacha', c: '#7a4a34', s: 0.8 }, 7); }
  balkon(m, L, yl - FLOOR); rusztowanie(m, R + 0.18, yl);
  return yb + 3.85;
}

/** Gwiazda betlejemska: miała wisieć do Trzech Króli, którego roku, nie ustalono. */
function gwiazda(m: Mason, x: number, y0: number) {
  const y = y0 + 1.55, z = -0.7; m.tube([[x, y0 - 0.2, z], [x, y, z]], 0.03, ZELAZO, 5); m.beam([x, y0 + 0.9, z], [x + 0.5, y0 + 0.35, z], 0.03, 0.03, ZELAZO); const pt = (i: number, k = 1): P3 => { const a = Math.PI / 2 + (i * Math.PI) / 8, r = (i % 2 ? 0.27 : i % 4 ? 0.52 : 0.74) * k; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; };
  for (let i = 0; i < 16; i++) { m.beam(pt(i), pt(i + 1), 0.03, 0.03, ZELAZO); const a = pt(i), b = pt(i + 1); for (const u of [0, 0.5]) { const on = (i * 5 + u * 6) % 7 > 1.5; m.blob(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, z + 0.04, 0.036, 0.036, 0.036, { t: 'tynk', c: on ? '#ffcf86' : '#4a4640', glow: on ? 4.4 : 0 }, 6, 0); } } m.poly(Array.from({ length: 16 }, (_, i): P2 => { const q = pt(i, 0.9); return [q[0], q[1]]; }), z - 0.02, { t: 'tynk', c: '#a08144', s: 0.5, glow: 0.3 });
  for (let k = 0; k < 3; k++) { const s = zwis([x - 0.3, y + 0.14 - k * 0.18, z], [x - 2.1 - k * 0.25, y - 0.5 - k * 0.3, z], -0.12, 9); m.tube(s, 0.012, ZELAZO, 3, false); s.forEach((q, i) => { if (!i) return; const on = (i * 3 + k * 5) % 7 > 2; m.blob(q[0], q[1], q[2] + 0.03, 0.03, 0.03, 0.03, { t: 'tynk', c: on ? '#ffcf86' : '#4a4640', glow: on ? 3.6 : 0 }, 5, 0); }); }
}

/** Baner zbiórki. Słupek rtęci dawno wyszedł poza skalę. */
function baner(m: Mason, x: number, slope: (x: number) => number) {
  const w = 3, h = 1.62, y = 11.35, z = -0.55; for (const e of [-1.35, 0, 1.35]) { m.tube([[x + e, slope(x + e) - 0.1, z - 0.05], [x + e, y + h / 2 + 0.05, z - 0.05]], 0.035, ZELAZO, 5); m.beam([x + e, y + 0.2, z - 0.08], [x + e, slope(x + e) + 0.05, z - 1.3], 0.03, 0.03, ZELAZO); }
  m.napis({ w, h, bg: '#cbbf9c', rama: '#7a2b22', rysuj: (c, W, H) => {
    c.save(); c.translate(W * 0.15, H * 0.53); const k = H / 100; c.scale(k, k); kontur(c, [[-30, -4], [0, -30], [30, -4]], '#7a2b22'); c.fillStyle = '#a89468'; c.fillRect(-23, -4, 46, 36); c.fillStyle = '#4a3a2a'; c.fillRect(-7, 10, 14, 22); c.fillStyle = '#e8dfc4'; c.fillRect(-19, 4, 9, 9); c.fillRect(10, 4, 9, 9); c.restore();
    pisz(c, 'ZBIERAMY NA DACH', W * 0.55, H * 0.24, H * 0.21, '#5e1f18', W * 0.56, BLOK, 800); pisz(c, '340%', W * 0.55, H * 0.53, H * 0.36, '#7a2b22', W * 0.5, BLOK, 900); pisz(c, 'zbieramy dalej', W * 0.55, H * 0.81, H * 0.17, '#33466a', W * 0.5, REKA, 700);
    c.fillStyle = '#efe8d2'; c.fillRect(W * 0.885, H * 0.2, W * 0.03, H * 0.62); c.fillStyle = '#8f2a20'; c.fillRect(W * 0.89, H * 0.04, W * 0.02, H * 0.8); c.beginPath(); c.arc(W * 0.9, H * 0.84, H * 0.075, 0, 7); c.fill(); c.beginPath(); c.moveTo(W * 0.875, H * 0.13); c.quadraticCurveTo(W * 0.9, -H * 0.02, W * 0.935, H * 0.1); c.quadraticCurveTo(W * 0.93, H * 0.24, W * 0.918, H * 0.13); c.fill(); for (let i = 0; i < 6; i++) { c.fillStyle = '#5a4a34'; c.fillRect(W * 0.92, H * (0.25 + i * 0.1), W * 0.014, 2); } stary(c, W, H, 0.8, 6);
  } }, x, y, z, { glow: 0.36, gruba: 0.03, tyl: '#57483a', rot: [0, 0, -0.8] }); for (const e of [-1.05, 1.05]) { m.tube([[x + e, y + h / 2 + 0.02, z], [x + e, y + h / 2 + 0.24, z + 0.14], [x + e, y + h / 2 + 0.16, z + 0.36]], 0.016, ZELAZO, 4); m.lathe([[0.1, -0.06], [0.07, 0.02], [0.001, 0.05]], x + e, y + h / 2 + 0.13, z + 0.4, ZELAZO, 9, [-30, 0, 0]); m.blob(x + e, y + h / 2 + 0.07, z + 0.38, 0.045, 0.035, 0.045, { t: 'tynk', c: '#ffdca4', glow: 5 }, 6, 0); }
}
/** Lukarna wikarego: świeci się, bo wikary ogląda kurs. */
function lukarna(m: Mason, slope: (x: number) => number) {
  const x0 = 0.55, x1 = 2.75, y0 = slope(x0) - 0.15, y1 = y0 + 1.5, S: Skin = { ...TYNK, cut: 4 }; for (const z of [-1.15, -2.95]) m.poly([[x0, y0], [x1, slope(x1) - 0.1], [x1, y1 + 0.42], [x0, y1]], z, S); m.quad([x0, y0, -2.95], [x0, y0, -1.15], [x0, y1, -1.15], [x0, y1, -2.95], S); m.quad([x0 - 0.02, y0 + 0.4, -2.6], [x0 - 0.02, y0 + 0.4, -1.5], [x0 - 0.02, y1 - 0.14, -1.5], [x0 - 0.02, y1 - 0.14, -2.6], { t: 'okna', c: '#e8b878', glow: 1.3, cut: 4 }, LIT);
  m.prism([[x0 - 0.35, y1 - 0.02], [x1 + 0.55, y1 + 0.5], [x1 + 0.55, y1 + 0.64], [x0 - 0.35, y1 + 0.14]], -3.2, -0.9, { ...DACH, cut: 4 }); m.box(x0 - 0.06, y0 + 0.36, -2.05, 0.14, 0.06, 1.3, { t: 'drewno', c: '#8a7a64', s: 0.8, cut: 4 });
}
/** Balkon proboszcza: sutanna suszy się z rozłożonymi rękami i w nocy wita gości. */
function balkon(m: Mason, L: number, y: number) {
  const x0 = L - 1.62, x1 = L - 0.17; m.box((x0 + x1) / 2, y - 0.08, -2, x1 - x0, 0.17, 2.9, { t: 'beton', c: '#8f8c84', s: 1.6 }, { bevel: 0.02 }); for (const z of [-0.75, -3.2]) m.beam([x1, y - 0.75, z], [x0 + 0.35, y - 0.16, z], 0.07, 0.07, ZELAZO);
  const por = (a: P3, b: P3, k: number) => { for (const h of [0.12, 0.98]) m.beam([a[0], y + h, a[2]], [b[0], y + h, b[2]], 0.04, 0.035, ZELAZO); for (let i = 0; i <= k; i++) { const u = i / k, X = a[0] + (b[0] - a[0]) * u, Z = a[2] + (b[2] - a[2]) * u; m.tube([[X, y + 0.1, Z], [X + (i % 2 ? 0.03 : -0.03) * (a[2] === b[2] ? 1 : 0), y + 0.55, Z], [X, y + 0.98, Z]], 0.011, ZELAZO, 4, false); } }; por([x0 + 0.05, 0, -0.62], [x1, 0, -0.62], 10); por([x0 + 0.05, 0, -0.62], [x0 + 0.05, 0, -3.4], 16);
  const yk = y + 2.42, xs = (x0 + x1) / 2 - 0.04, z = -1.05, CZ: Skin = { t: 'tynk', c: '#26242b', s: 0.8, wind: 0.045 }; m.tube([[x0 - 0.15, yk + 0.1, z], [x1 + 0.05, yk + 0.18, z]], 0.012, ZELAZO, 4); m.tube([[x0 + 0.05, y, z], [x0 - 0.15, yk + 0.1, z]], 0.02, ZELAZO, 4);
  // korpus, rękawy na kiju od szczotki, koloratka i rządek guzików
  for (const back of [false, true]) { m.sheet(12, 12, (u, v) => { const q = 1 - v, w = 0.2 + 0.05 * Math.sin(q * 3) + 0.24 * q * q; return [xs + (u - 0.5) * 2 * w, yk - 0.02 - q * 1.75 - 0.03 * Math.sin(u * 14) * q, z + 0.11 * Math.cos((u - 0.5) * 3) * (0.5 + q) + 0.05 * Math.sin(u * 17 + q * 2) * q]; }, CZ, undefined, u => 0.8 + 0.5 * Math.abs(Math.sin(u * 8)), back); for (const e of [-1, 1]) m.sheet(6, 4, (u, v) => [xs + e * (0.12 + 0.6 * u), yk - 0.02 + 0.1 * u - (1 - v) * (0.24 + 0.26 * u) - 0.02 * Math.sin(u * 9), z + 0.05 + 0.04 * Math.sin(u * 8 + v * 3)], CZ, undefined, undefined, e < 0 !== back); }
  for (const e of [-1, 1]) for (let i = 0; i < 3; i++) m.tube([[xs + e * 0.7, yk + 0.02 - i * 0.06, z + 0.05], [xs + e * 0.78, yk + 0.05 - i * 0.07, z + 0.06]], 0.006, { t: 'tynk', c: '#26242b', wind: 0.045 }, 3, false); m.box(xs, yk + 0.02, z + 0.12, 0.17, 0.06, 0.03, { t: 'tynk', c: '#dcd8cc', s: 0.4, glow: 0.12, wind: 0.045 }, { bevel: 0.01 }); for (let i = 0; i < 14; i++) m.blob(xs, yk - 0.1 - i * 0.105, z + 0.16 + 0.004 * i, 0.013, 0.013, 0.008, { t: 'tynk', c: '#7f7a78', s: 0.2, gloss: 1, wind: 0.045 }, 5, 0);
  // fioletowe skarpety, na wszelki wypadek kupione przed awansem
  for (const e of [0, 0.2]) { const x = x0 + 0.24 + e, zz = -2.7; for (const back of [false, true]) m.sheet(3, 5, (u, v) => [x + (u - 0.5) * 0.11 - (v < 0.25 ? 0.07 * (1 - v * 4) * (1 - u) : 0), y + 1.55 + v * 0.42, zz + 0.02 * Math.sin(v * 5)], { t: 'tynk', c: '#6b3f62', s: 0.3, wind: 0.05 }, undefined, undefined, back); } m.tube([[x0 + 0.05, y + 2, -2.7], [x1, y + 2.04, -2.7]], 0.007, ZELAZO, 3, false);
}
/** Rusztowanie po ekipie od ocieplenia i dzięcioł, który właśnie robi odbiór. */
function rusztowanie(m: Mason, R: number, yl: number) {
  const A: Skin = { t: 'blacha', c: '#8a7a4a', s: 0.8 }, x0 = R + 0.12, x1 = R + 0.92, H = yl - 0.75, W: Skin = { t: 'deski', c: '#8a7458', s: 1 }; for (const z of [-0.5, -2.9]) { for (const x of [x0, x1]) { m.tube([[x, 0.02, z], [x, H, z]], 0.028, A, 5); m.box(x, 0.02, z, 0.16, 0.03, 0.16, ZELAZO); } for (let i = 1; i <= 3; i++) m.tube([[x0, i * 1.95, z], [x1, i * 1.95, z]], 0.022, A, 4); } for (let i = 0; i < 3; i++) m.tube([[x1, 0.15 + i * 1.95, i % 2 ? -0.5 : -2.9], [x1, 1.95 + i * 1.95, i % 2 ? -2.9 : -0.5]], 0.018, A, 4);
  for (const h of [1.98, 3.93]) for (const e of [0.18, 0.42, 0.66]) m.box(x0 + e, h + 0.03, -1.7, 0.21, 0.045, 2.8, W, { grain: 2, jit: 0.012 }); m.lathe([[0.12, 0], [0.15, 0.27], [0.135, 0.27], [0.11, 0.03]], x0 + 0.5, 4, -0.85, { t: 'tynk', c: '#8f8f88', s: 0.6 }, 10); m.tube([[x0 + 0.36, 4.26, -0.85], [x0 + 0.44, 4.44, -0.8], [x0 + 0.64, 4.26, -0.85]], 0.006, ZELAZO, 3, false);
  for (let i = 0; i < 3; i++) m.box(x0 + 0.45, 2.16 + i * 0.27, -2.2, 0.6, 0.25, 0.9, STYRO, { jit: 0.01, rot: [0, m.R(-6, 6), 0] });
  // dziury w styropianie, ptak i to, co z niego (styropianu) zostało
  for (const [y, z] of [[5.95, -0.62], [5.6, -1.1], [5.25, -0.55], [4.9, -1.5], [5.75, -1.7]]) m.lathe([[0.085, 0], [0.06, 0.012], [0.001, 0.004]], R - 0.005, y, z, { t: 'ziemia', c: '#1b1712', s: 0.3 }, 9, [0, 0, -90]); { const y = 5.72, z = -0.2, x = R + 0.11; m.tube([[x + 0.02, y - 0.16, z], [x + 0.045, y, z], [x + 0.02, y + 0.13, z]], u => 0.052 + 0.02 * Math.sin(u * 3.1), { t: 'tynk', c: '#26262a', s: 0.3 }, 8); m.blob(x + 0.0, y + 0.18, z, 0.055, 0.052, 0.05, { t: 'tynk', c: '#2a2a2e', s: 0.3 }, 7, 0); m.blob(x + 0.025, y + 0.215, z, 0.045, 0.035, 0.045, { t: 'tynk', c: '#9a2e22', s: 0.3 }, 6, 0); m.tube([[x - 0.03, y + 0.18, z], [x - 0.13, y + 0.165, z]], u => 0.014 * (1.1 - u), { t: 'beton', c: '#8f8a7a', s: 0.2 }, 5); m.box(x + 0.085, y + 0.02, z + 0.03, 0.02, 0.1, 0.05, { t: 'tynk', c: '#c9c6ba', s: 0.3 }); m.tube([[x + 0.0, y - 0.15, z], [x - 0.09, y - 0.32, z]], u => 0.03 * (1.2 - u), { t: 'tynk', c: '#1c1c20' }, 5); m.box(x - 0.01, y + 0.19, z + 0.05, 0.016, 0.016, 0.012, { t: 'tynk', c: '#ffcf7a', glow: 3 }); }
  for (let i = 0; i < 70; i++) { const h = i < 26 ? 4.0 : i < 44 ? 2.06 : 0.05; m.box(R + m.R(0.05, h < 1 ? 1.3 : 0.85), h, m.R(-1.7, -0.15), 0.035, 0.03, 0.035, STYRO, { rot: [m.R(0, 90), m.R(0, 90), 0] }); }
}
