import { CircleGeometry, PlaneGeometry } from 'three';
import { TAU, type Dot, type Warsztat } from './wet-kit.ts';

type P3 = [number, number, number];
/** Krzyżowy kurek jako ruchoma część; oś obrotu to Y części. */
export function kurek(w: Warsztat, n: string, x: number, y: number, z: number, col = '#8d7a4e', guzik = '#c9c2b2', skala = 1, rodzic = '') {
  w.part(n, [x, y, z], rodzic).cyl(0.012 * skala, 0.016 * skala, 0.05 * skala, x, y + 0.02 * skala, z, col, { tw: 'mosiadz', sides: 8 }); for (let i = 0; i < 2; i++) w.box(0.12 * skala, 0.018 * skala, 0.02 * skala, x, y + 0.045 * skala, z, col, { tw: 'mosiadz', rot: [0, i * 90, 0], round: 0.006 }); w.cyl(0.018 * skala, 0.014 * skala, 0.014 * skala, x, y + 0.06 * skala, z, guzik, { tw: 'emalia', sides: 8 }).part(rodzic, undefined, '');
}
/** Tkanina w fałdach: wisi od y w dół, przód w +Z. */
export function falda(w: Warsztat, sz: number, wys: number, x: number, y: number, z: number, col: string, o: Dot & { fald?: number; glab?: number; dol?: number } = {}) {
  const f = o.fald ?? 5, gl = o.glab ?? 0.03, faza = w.los(0, 6), g = new PlaneGeometry(sz, wys, f * 4, 4), dol = o.dol ?? 0.03;
  return w.geo(g, x, y - wys / 2, z, col, { tw: 'tkanina', obie: true, gnij: v => { const u = v.x / sz + 0.5, s = 0.5 - v.y / wys; v.z += Math.sin(u * f * TAU + faza + s * 0.8) * gl * (0.35 + 0.65 * s) + Math.sin(u * 9 + faza) * gl * 0.4 * s; v.x += Math.sin(u * f * TAU * 0.5 + faza) * gl * 0.4 * s; v.y -= Math.sin(u * 7 + faza) * dol * s; }, ...o });
}
/** Lwia łapa na kuli: pod wannę, piec i kredens. */
export function lapa(w: Warsztat, x: number, z: number, h: number, kx: number, kz: number, col = '#2b2826') {
  w.tube([[x - kx * 0.1, h + 0.05, z - kz * 0.1], [x, h, z], [x + kx * 0.035, h * 0.5, z + kz * 0.035], [x + kx * 0.01, 0.07, z + kz * 0.01]], 0.032, col, { tw: 'zelazo', segs: 6 }).ball(0.052, x + kx * 0.015, 0.05, z + kz * 0.015, col, { tw: 'zelazo', scale: [1.05, 0.95, 1.15], gladko: 8 });
  for (let i = -1; i <= 1; i++) w.ball(0.02, x + kx * 0.05 + i * 0.028 * Math.abs(kz), 0.03, z + kz * 0.05 + i * 0.028 * Math.abs(kx), col, { tw: 'zelazo', gladko: 6 });
}
/** Butelka z szyjką. */
export const butelka = (w: Warsztat, x: number, y: number, z: number, h: number, col: string, o: Dot & { sides?: number } = {}) => w.lathe([[0, 0], [h * 0.15, 0.003], [h * 0.155, h * 0.55], [h * 0.05, h * 0.78], [h * 0.05, h * 0.97], [h * 0.06, h], [0, h]], x, y, z, col, { tw: 'gladkie', rough: 0.12, sides: 10, ...o });
export const kubek = (w: Warsztat, x: number, y: number, z: number, r: number, h: number, col: string, o: Dot = {}) => { w.lathe([[0, 0], [r * 0.82, 0], [r, h], [r * 0.9, h], [r * 0.74, h * 0.12], [0, h * 0.12]], x, y, z, col, { tw: 'emalia', sides: 10, faza: 0.002, ...o }); return w.ring(r * 0.6, 0.006, x + r * 1.05, y + h * 0.5, z, col, { tw: 'emalia', arc: 3.6, rot: [0, 0, -100], segs: 7, sides: 4 }); };
export const talerz = (w: Warsztat, x: number, y: number, z: number, r: number, col: string, o: Dot = {}) => w.lathe([[0, 0], [r * 0.55, 0], [r, r * 0.17], [r * 0.99, r * 0.21], [r * 0.58, r * 0.07], [0, r * 0.06]], x, y, z, col, { tw: 'emalia', sides: 14, faza: 0.002, ...o });
/** Nieregularna kałuża albo plama na podłodze. */
export const kaluza = (w: Warsztat, x: number, z: number, rx: number, rz: number, col = '#3a271b', rough = 0.12) => { const a = w.los(0, 6); return w.geo(new CircleGeometry(1, 26), x, 0.007, z, col, { rough, rot: [-90, 0, 0], scale: [rx, rz, 1], gnij: v => { const r = Math.hypot(v.x, v.y); if (r < 0.01) return; const t = Math.atan2(v.y, v.x), k = 0.78 + 0.16 * Math.sin(t * 3 + a) + 0.09 * Math.sin(t * 5 + a * 2); v.x *= k; v.y *= k; } }); };
/** Kartka przyklejona do pionowej ściany. */
export const kartka = (w: Warsztat, x: number, y: number, z: number, sz: number, h: number, col = '#b9ae93', kat = 0) => w.kafel(sz, h, 0.003, x, y, z, col, { tw: 'papier', round: 0.001, rot: [0, 0, kat] });
export type { P3 };
