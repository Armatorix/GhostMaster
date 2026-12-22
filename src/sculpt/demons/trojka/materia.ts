/** Wspólne faktury trójki (skarbnik, płanetnik, strzyga): skała, tkanina, słój drewna, dłonie. Tylko przy budowaniu. */
import { add, cross, mul, noise, norm, smooth, sub, type Clay, type Mix, type V3 } from '../../clay.ts';

const h3 = (x: number, y: number, z: number, s: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177) ^ Math.imul(s, 2654435761 | 0); h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16; h = Math.imul(h, 2246822519 | 0); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
export interface Bit { /** Odległość do granicy bryłki (0 na pęknięciu). */ e: number; /** Losowa liczba bryłki 0..1. */ id: number; /** Nachylenie ścianki w tym miejscu, ok. -0.5..0.5. */ tilt: number }
/** Podział przestrzeni na nieregularne bryłki: pęknięcia i ścianki łupanej skały. */
export function bits(p: V3, f: number, seed = 0): Bit {
  const x = p[0] * f, y = p[1] * f, z = p[2] * f, X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let a = 9, b = 9, ax = 0, ay = 0, az = 0, vx = 0, vy = 0, vz = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const cx = X + i, cy = Y + j, cz = Z + k, dx = cx + h3(cx, cy, cz, seed + 1) - x, dy = cy + h3(cx, cy, cz, seed + 2) - y, dz = cz + h3(cx, cy, cz, seed + 3) - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < a) { b = a; a = d; ax = cx; ay = cy; az = cz; vx = -dx; vy = -dy; vz = -dz; } else if (d < b) b = d; }
  const n = norm([h3(ax, ay, az, seed + 5) - 0.5, h3(ax, ay, az, seed + 6) - 0.5, h3(ax, ay, az, seed + 7) - 0.5]); return { e: b - a, id: h3(ax, ay, az, seed + 4), tilt: vx * n[0] + vy * n[1] + vz * n[2] };
}
/** Łupana skała: przesunięcie powierzchni w metrach. */
export const rock = (p: V3, f: number, a: number, seed = 0) => { const w = 0.05 / f * 5, q: V3 = [p[0] + w * (noise(p[0] * 9, p[1] * 9, p[2] * 9) - 0.5), p[1] * 1.25 + w * (noise(p[0] * 9 + 7, p[1] * 9, p[2] * 9) - 0.5), p[2] + w * (noise(p[0] * 9, p[1] * 9 + 5, p[2] * 9) - 0.5)], b = bits(q, f, seed); return a * (b.tilt * 1.9 + (b.id - 0.5) * 0.8) * smooth(0, 0.3, b.e); };
/** Słoje i spękania drewna wzdłuż osi. */
export const grain = (p: V3, axis: V3, f = 26) => { const u = norm(axis), t = p[0] * u[0] + p[1] * u[1] + p[2] * u[2], q = sub(p, mul(u, t * 0.94)); return noise(q[0] * f, q[1] * f, q[2] * f) * 0.65 + noise(q[0] * f * 2.3 + 9, q[1] * f * 2.3, q[2] * f * 2.3) * 0.35; };
/** Fałdy tkaniny dookoła osi pionowej: n fałd, miękkie doliny i ostre grzbiety, błądzące w dół. 0..1. */
export const folds = (p: V3, n: number, wander = 0.6, seed = 0) => { const a = Math.atan2(p[0], p[2]) + (noise(p[0] * 1.6 + seed, p[1] * 1.9, p[2] * 1.6) - 0.5) * wander; return 1.08 - Math.sqrt(Math.sin(a * n * 0.5 + seed) ** 2 + 0.03) * 1.06; };
/** Splot grubej tkaniny. */
export const weave = (p: V3, f = 210) => Math.sin((p[0] + p[2]) * f) * Math.sin(p[1] * f);

/** Układ współrzędnych w miejscu o: y wzdłuż `up`, z w stronę `front`. */
export function frame(o: V3, up: V3, front: V3) { const y = norm(up), x = norm(cross(y, front)), z = cross(x, y); return (a: number, b: number, c: number): V3 => add(o, add(mul(x, a), add(mul(y, b), mul(z, c)))); }
/**
 * Dłoń zaciśnięta na drążku o promieniu r. at(x, y, z): y wzdłuż drążka, dłoń leży od strony -z, palce zawijają się przez +x na przód.
 * side odwraca zawijanie dla drugiej ręki. bones: [dłoń, palce wskazujący+środkowy, serdeczny+mały, kciuk].
 */
export function grip(c: Clay, at: (x: number, y: number, z: number) => V3, r: number, t: number, side: 1 | -1, bones: [string, string, string, string], m: Mix, tip?: (a: V3, b: V3, bone: string) => void) {
  const R = r + t * 0.9;
  for (let i = 0; i < 4; i++) { const y = (1.5 - i) * t * 2.05, b = bones[i < 2 ? 1 : 2], pts = [-1.75, -0.75, 0.35, 1.45, 2.3].map((g, k) => { const q = R * (k === 0 ? 1.45 : 1); return at(side * Math.cos(g) * q, y + (k ? 0 : t * 0.1 * (1.5 - i)), Math.sin(g) * q); }); c.tube(pts, [t * 1.12, t * 1.08, t, t * 0.9, t * 0.72], { ...m, bone: b, k: t * 0.35 }, undefined, 3); tip?.(pts[3], pts[4], b); }
  const th = [[-0.5, 1.9, -1.35], [-1.15, 1.7, -0.3], [-0.95, 1.2, 0.75], [-0.1, 0.9, 1.25]].map(([a, b, d]) => at(side * a * R, b * t, d * R)); c.tube(th, [t * 1.3, t * 1.15, t * 0.95, t * 0.7], { ...m, bone: bones[3], k: t * 0.5 }, undefined, 3); tip?.(th[2], th[3], bones[3]);
  c.egg(at(side * -0.25 * R, 0, -1.7 * R), [t * 2.3, t * 4.2, t * 1.7], { ...m, bone: bones[0], k: t * 0.8 });
}
/** Walec o osi w lokalnym y. */
export const cyl = (at: (p: V3) => V3, r: number, h: number, round = 0.004) => (p: V3) => { const o = at(p), x = Math.hypot(o[0], o[2]) - r + round, y = Math.abs(o[1]) - h + round; return Math.hypot(Math.max(x, 0), Math.max(y, 0)) + Math.min(Math.max(x, y), 0) - round; };
/** Złamana belka: okorowany pal z postrzępionym końcem w b. */
export function beam(c: Clay, a: V3, b: V3, r: number, m: Mix) {
  const u = norm(sub(b, a)), L = Math.hypot(...sub(b, a)), x = norm(cross(u, [0.3, 0.2, 1])), z = cross(x, u);
  return c.form(p => { const o = sub(p, a), t = o[0] * u[0] + o[1] * u[1] + o[2] * u[2], X = o[0] * x[0] + o[1] * x[1] + o[2] * x[2], Z = o[0] * z[0] + o[1] * z[1] + o[2] * z[2], g = Math.atan2(X, Z), R = r * (1 + 0.1 * Math.sin(g * 3 + 1) + 0.08 * (noise(g * 3 + 5, t * 3, 1) - 0.5)) - 0.006 * smooth(0.35, 0.2, noise(g * 6, t * 2.2, 3)); return Math.max((Math.hypot(X, Z) - R) * 0.85, -t, (t - L + 0.17 * noise(X * 34 + 3, 1, Z * 34)) * 0.45); }, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], L / 2 + r, m);
}
/**
 * Otwarta dłoń: at(x, y, z), y wzdłuż palców, z na zewnątrz (grzbiet), x w stronę kciuka. s: skala (1 = dłoń 18 cm).
 * bones: [dłoń, A1, A2 (wskazujący+środkowy), B1, B2 (serdeczny+mały), kciuk]. claw: długość paznokcia w metrach.
 */
export function palm(c: Clay, at: (x: number, y: number, z: number) => V3, s: number, thin: number, bones: [string, string, string, string, string, string], m: Mix, claw = 0, nail: Mix = {}) {
  const [w, a1, a2, b1, b2, th] = bones; c.egg(at(0.004 * s, 0.045 * s, 0), [0.036 * s, 0.052 * s, 0.017 * s * (0.6 + 0.4 * thin)], { ...m, bone: w, k: 0.012 * s });
  const len = [0.092, 0.104, 0.096, 0.074];
  for (let i = 0; i < 4; i++) { const x = (1.5 - i) * 0.0205 * s, L = len[i] * s, sp = (1.5 - i) * 0.07, r = 0.0088 * s * thin, y0 = (0.086 - 0.004 * (i - 1) ** 2) * s, q = (t: number, z: number) => at(x + sp * L * t, y0 + L * t, z * s), [p, d] = i < 2 ? [a1, a2] : [b1, b2];
    c.limb(at(x * 0.7, 0.03 * s, 0.006 * s), q(0, 0.004), r * 1.05, r * 1.25, { ...m, bone: w, k: 0.01 * s }).limb(q(0, 0.003), q(0.44, 0.003), r * 1.22, r * 1.0, { ...m, bone: p, k: 0.005 * s }).limb(q(0.44, 0.003), q(0.76, -0.006), r * 1.14, r * 0.88, { ...m, bone: d, k: 0.004 * s }).limb(q(0.76, -0.006), q(1, -0.02), r * 0.98, r * 0.62, { ...m, bone: d, k: 0.004 * s });
    if (claw) c.limb(q(0.94, -0.013), at(x + sp * (L + claw), y0 + L + claw * 0.9, -0.034 * s - claw * 0.35), r * 0.62, r * 0.12, { ...m, ...nail, bone: d, k: 0.002 * s }); }
  c.limb(at(0.022 * s, 0.022 * s, -0.002 * s), at(0.05 * s, 0.06 * s, -0.014 * s), 0.0145 * s * thin, 0.0108 * s * thin, { ...m, bone: th, k: 0.01 * s }).limb(at(0.05 * s, 0.06 * s, -0.014 * s), at(0.06 * s, 0.1 * s, -0.026 * s), 0.0108 * s * thin, 0.007 * s * thin, { ...m, bone: th, k: 0.004 * s });
  if (claw) c.limb(at(0.06 * s, 0.098 * s, -0.026 * s), at(0.063 * s, 0.1 * s + claw * 0.8, -0.034 * s - claw * 0.3), 0.0055 * s * thin, 0.001 * s, { ...m, ...nail, bone: th, k: 0.002 * s });
}
/** Łamana z punktów [y, promień]. */
export const profile = (pts: [number, number][]) => (y: number) => { if (y <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) { const t = (y - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]), u = t * t * (3 - 2 * t); return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * (0.5 * t + 0.5 * u); } return pts[pts.length - 1][1]; };
