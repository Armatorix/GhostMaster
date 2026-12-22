/** Miary Marzanny wspólne dla rzeźby i ruchu. Metry rzeźby, patrzy w +Z. Prawa strona (-X) jest spalona, lewa (+X) skuta lodem. */
import type { V3 } from '../../clay.ts';

export const BARK: V3 = [0.17, 1.7, -0.02], LOKIEC: V3 = [0.49, 1.7, -0.025], NADGARSTEK: V3 = [0.8, 1.69, -0.015];
export const GLOWA: V3 = [0, 2.06, 0.02], WOREK: V3 = [0.155, 0.185, 0.15];
/** Oczy: pod guzikiem prawdziwe oko, po drugiej stronie węgiel. */
export const OKO: V3 = [0.048, 2.074, 0.105], GUZIK: V3 = [0.066, 2.066, 0.171], NITKA: V3 = [0.088, 2.108, 0.158], WEGIEL: V3 = [-0.058, 2.072, 0.158];
/** Szew ust: wysokość w zależności od x. Uśmiech narysowany ręką dziecka. */
export const usta = (x: number) => 1.968 + 3.1 * x * x + 0.004 * Math.sin(x * 70), USTA_W = 0.078;
/** Przód worka w punkcie (x, y). */
export const przod = (x: number, y: number) => GLOWA[2] + WOREK[2] * Math.sqrt(Math.max(0.02, 1 - (x / WOREK[0]) ** 2 - ((y - GLOWA[1]) / WOREK[1]) ** 2));

const gl = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 0..1: jak bardzo to miejsce jest zwęglone. Ten sam wzór liczy shader (`z_ogien`). */
export const ogien = (p: V3) => gl(-0.02, 0.12, -p[0] + 0.05 * Math.sin(p[1] * 7.1 + p[2] * 5) + 0.03 * Math.sin(p[1] * 17 - p[2] * 11));
export const OGIEN_GLSL = /* glsl */`float z_ogien(vec3 p){ return smoothstep(-.02, .12, -p.x + .05*sin(p.y*7.1 + p.z*5.) + .03*sin(p.y*17. - p.z*11.)); }`;

/** Spódnica: osiem łańcuchów dookoła, dwie kości w każdym. */
export const SK = 8;
export const krag = (i: number, y: number, r: number): V3 => { const a = (i / SK) * Math.PI * 2; return [Math.sin(a) * r, y, Math.cos(a) * r * 0.9]; };

/** Palce ze słomy: [kość, kąt w pionie, długość]. */
const PALCE: [string, number, number][] = [['A', 0.5, 0.21], ['A', 0.17, 0.25], ['B', -0.16, 0.24], ['B', -0.52, 0.2], ['T', -1.25, 0.15]];
/** Punkty palca: nasada, staw, zgięcie, czubek. Strona s: 1 lewa, -1 prawa. */
export const palec = (i: number, s: number): { k: string; p: V3[] } => {
  const [k, a, L] = PALCE[i], N = NADGARSTEK, w = (d: number, g: number, z: number): V3 => [s * (N[0] + 0.045 + Math.cos(g) * d), N[1] + Math.sin(g) * d + (i - 1.5) * -0.008, N[2] + 0.012 + z], q = i === 4 ? 0.3 : 0;
  return { k, p: [w(0.015, a, 0), w(L * 0.42, a, 0.012), w(L * 0.76, a - 0.1 + q, 0.022), w(L, a - 0.24 + q, 0.018)] };
};
/** Warkocz: lewy długi i zamarznięty, prawy spalony w połowie. */
export const WARKOCZ_L: V3[] = [[0.148, 1.93, 0.085], [0.165, 1.76, 0.15], [0.16, 1.57, 0.165], [0.155, 1.38, 0.17], [0.16, 1.2, 0.19]], WARKOCZ_P: V3[] = [[-0.148, 1.93, 0.085], [-0.165, 1.78, 0.15], [-0.162, 1.65, 0.16]];
