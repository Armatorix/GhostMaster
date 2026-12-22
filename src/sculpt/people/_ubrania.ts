import { clamp, egg, fbm, limb, noise, plane, ridge, smooth, type Clay, type Mix, type Part, type V3 } from '../clay.ts';
import { N, n } from './_glowy.ts';
import { SYL, kosciCiala, lokiec, nadgarstek, type Sylwetka } from './_sylwetki.ts';
import type { Lud } from './_wypal.ts';

export type F = Sylwetka;
/** Pasek: 1 między a i b, miękkie brzegi e. */
export const pas = (v: number, a: number, b: number, e = 0.004) => smooth(a - e, a + e, v) * smooth(b + e, b - e, v);
export const gauss = (d: number, r: number) => Math.exp(-(d / r) * (d / r));
export const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** Położenie punktu na ręce: s 0..1 ramię, 1..2 przedramię; r odległość od osi. */
export function reka(f: F) { const A = f.bark, B = lokiec(f), C = nadgarstek(f), seg = (p: V3, a: V3, b: V3) => { const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2), k = clamp(t); return { t, r: Math.hypot(p[0] - a[0] - d[0] * k, p[1] - a[1] - d[1] * k, p[2] - a[2] - d[2] * k) }; }; return (p: V3) => { const q: V3 = [Math.abs(p[0]), p[1], p[2]], u = seg(q, A, B), v = seg(q, B, C); return u.r < v.r ? { s: clamp(u.t, -0.4, 1), r: u.r } : { s: 1 + clamp(v.t, 0, 1.3), r: v.r }; }; }

/** Tułów z sylwetki, pogrubiony o g. */
export function tulow(c: Clay, f: F, g = 0, m: Mix = {}) {
  const K = f.klatka, T = f.talia, B = f.biodra;
  c.egg([0, f.kr2 + 0.075, -0.008], [K[0] + g, K[1], K[2] + g], { ...m, bone: 'kreg2' }).egg([0, f.kr1 + 0.03, -0.002], [T[0] + g, T[1], T[2] + g], { ...m, bone: 'kreg1', k: 0.09 }).egg([0, f.mied - 0.01, -0.006], [B[0] + g, B[1], B[2] + g], { ...m, bone: 'miednica', k: 0.09 });
  c.both((s, x) => { const n = s > 0 ? 'L' : 'P'; c.limb(x([0.045, f.bark[1] + 0.022, f.bark[2]]), x([f.bark[0] - 0.008, f.bark[1] - 0.006, f.bark[2]]), 0.05 + g * 0.6, f.rekaR * 1.12 + g * 0.6, { ...m, bone: ['kreg2', `bark${n}`], k: 0.06 }); if (f.biust) c.egg(x([f.klatka[0] * 0.47, f.kr2 + 0.055, f.klatka[2] * 0.72 + g]), [f.biust, f.biust * 0.98, f.biust * 0.86], { ...m, bone: 'kreg2', k: 0.045 }); c.egg(x([B[0] * 0.48, f.mied - 0.03, -B[2] * 0.55]), [B[0] * 0.5, 0.095, B[2] * 0.62], { ...m, bone: 'miednica', k: 0.06 }); });
  if (f.brzuch) c.egg(f.brzuch.c, [f.brzuch.r[0] + g, f.brzuch.r[1], f.brzuch.r[2] + g], { ...m, bone: 'kreg1', k: 0.08 });
}
/** Szyja z karkiem i dekoltem. */
export function szyja(c: Clay, f: F, dekolt = 0.02) {
  c.limb([0, f.szy - 0.06, -0.012], [0, f.glo + 0.035, f.gloZ - 0.008], f.szyjaR * 1.14, f.szyjaR * 0.97, { slot: 1, col: N, gloss: 0.4, bone: ['szyja', 'szyja'], k: 0.03 });
  if (!f.kob && f.id !== 'g') c.egg([0, f.szy + 0.05, f.gloZ + f.szyjaR * 0.72], [0.012, 0.016, 0.012], { slot: 1, col: N, bone: 'szyja', k: 0.014 });
  if (dekolt > 0) c.egg([0, f.szy - 0.05, 0.012], [f.klatka[0] * 0.62, 0.05, f.klatka[2] * 0.62], { slot: 1, col: N, gloss: 0.4, bone: 'kreg2', k: 0.05 });
}
/** Rękawy: r0 bark, r1 łokieć, r2 koniec; do: 1 łokieć, 2 nadgarstek. Reszta ręki to skóra. */
export function rekawy(c: Clay, f: F, r0: number, r1: number, r2: number, doK: number, m: Mix = {}, skora = true) {
  const A = f.bark, B = lokiec(f), C = nadgarstek(f);
  c.both((s, x) => {
    const q = s > 0 ? 'L' : 'P', R = f.rekaR;
    if (skora && doK < 1.98) { c.limb(x(B), x(C), R * 0.86, R * 0.62, { slot: 1, col: N, gloss: 0.4, bone: [`przed${q}`, `przed${q}`], k: 0.02 }); if (doK < 1.1) c.limb(x(A), x(B), R * 0.98, R * 0.84, { slot: 1, col: N, gloss: 0.4, bone: [`ramie${q}`, `przed${q}`], k: 0.02 }); }
    const e1 = doK >= 1 ? B : mix(A, B, doK); c.limb(x(A), x(e1), r0, doK >= 1 ? r1 : r0 + (r1 - r0) * doK, { ...m, bone: doK >= 1 ? [`ramie${q}`, `przed${q}`] : `ramie${q}`, k: 0.05 });
    if (doK > 1) c.limb(x(B), x(mix(B, C, doK - 1)), r1, r2, { ...m, bone: `przed${q}`, k: 0.03 });
  });
}
/** Fałdy tkaniny: ukośne przy łokciach i w pasie, pionowe na dole. */
export const faldy = (c: Clay, f: F, sila = 1) => { const rk = reka(f); c.push(p => { const a = rk(p), lok = gauss(a.s - 1, 0.28) * (a.r < 0.12 ? 1 : 0), pasek = gauss(p[1] - f.mied - 0.03, 0.09); return sila * (0.0075 * (lok * (ridge([p[0] * 0.6 + p[1], p[1] * 1.4, p[2]], 21, 2) - 0.6) + pasek * (ridge([p[0] * 0.7, p[1] * 1.5, p[2] * 0.7], 13, 2) - 0.62)) + 0.0042 * (ridge([p[0], p[1] * 0.55, p[2]], 9, 2) - 0.6)); }, 0.012); };
export const guziki = (c: Clay, ys: number[], z: (y: number) => number, x0 = 0, col = '#6b6152', slot = 0, r = 0.0072) => { for (const y of ys) c.egg([x0, y, z(y)], [r, r, 0.004], { col, slot, gloss: 0.7, k: 0.002, bone: y > 1.12 ? 'kreg2' : 'kreg1' }); };
/** Przód tułowia w danej wysokości i odległości od środka (rzutowanie na rzeźbę). */
export const przod = (c: Clay, y: number, x = 0) => { let z = 0.35; for (let i = 0; i < 40; i++) { const d = c.dist([x, y, z]); if (d < 0.0008) break; z -= Math.max(0.0008, d * 0.8); if (z < 0) break; } return z; };
export const plamy = (c: Clay, sila = 0.35) => { c.paint(p => sila * smooth(0.1, 0.5, fbm(p, 7, 3)), { col: n(0.8, 0.77, 0.72) }); };

/** Dół bluzki czy marynarki idzie częściowo za udami, żeby noga nie wychodziła przez tkaninę. */
export const naUda = (c: Clay, f: F, y0 = f.mied + 0.02) => { const rk = reka(f); for (const s of [1, -1]) c.paint(p => (rk(p).r < 0.075 && rk(p).s > 0.75 ? 0 : 0.62 * smooth(y0, y0 - 0.1, p[1]) * smooth(0.0, 0.07, p[0] * s)), { bone: s > 0 ? 'udoL' : 'udoP' }); };

// ------------------------------------------------------------ góry
export interface Czesc { nazwa: string; cel: number; res?: number; /** Wysokość dolnego brzegu: tam odchudzanie siatki jest ostrożniejsze. */ rab?: number; rob: (c: Clay) => void }
export const T: Mix = { slot: 3, col: N, gloss: 0.12 }, KB: Mix = { slot: 8, col: N, gloss: 0.18 }, K2: Mix = { slot: 9, col: N, gloss: 0.15 };
/** Obcina dół tułowia, nie ruszając rękawów. */
export function rabek(c: Clay, f: F, y: number, fala = 0.006) { const rk = reka(f); c.cut(p => (rk(p).r < 0.075 && rk(p).s > 0.75 ? 0.05 : p[1] - y - fala * Math.sin(Math.atan2(p[0], p[2]) * 5 + 1)), { ...T, col: n(0.28), k: 0.006 }); }

const koszula = (f: F, o: { dl?: number; kieszen?: boolean } = {}): Czesc => ({ nazwa: 'koszula', cel: 2250, rob: c => {
  const R = f.rekaR, g = f.id === 'g' ? 0.012 : 0.014, dl = o.dl ?? f.mied - 0.075, rk = reka(f);
  szyja(c, f, 0); tulow(c, f, g, T); rekawy(c, f, R * 1.3, R * 1.2, R * 1.16, 1.42, T); rabek(c, f, dl, 0.012); faldy(c, f);
  c.push(p => { const a = rk(p); return a.r < 0.11 ? 0.007 * pas(a.s, 1.3, 1.42, 0.02) : 0; }, 0.01); // podwinięty mankiet
  const V = (p: V3) => smooth(0.006, -0.006, Math.abs(p[0]) - 0.5 * (p[1] - (f.szy - 0.095))) * smooth(0, 0.02, p[2]) * smooth(f.szy + 0.03, f.szy, p[1]);
  c.push(p => -0.012 * V(p), 0.014).paint(p => V(p) * smooth(f.szy - 0.03, f.szy - 0.045, p[1] - 0.02), { slot: 8, col: N });
  c.push(p => (p[2] > 0 ? 0.0035 * pas(Math.abs(p[0]), -1, 0.017, 0.003) * smooth(f.szy - 0.06, f.szy - 0.09, p[1]) : 0), 0.006);
  if (o.kieszen !== false) { const x0 = f.klatka[0] * 0.5, y0 = f.kr2 + 0.075, P = (p: V3) => (p[2] > 0 ? pas(p[0], x0 - 0.038, x0 + 0.038, 0.003) * pas(p[1], y0 - 0.042, y0 + 0.042, 0.003) : 0); c.push(p => 0.0045 * P(p), 0.006).paint(p => P(p) * pas(p[1], y0 + 0.026, y0 + 0.044, 0.002) * 0.6, { col: n(0.8) }); }
  guziki(c, [0.11, 0.19, 0.27, 0.35, 0.43].map(d => f.szy - d).filter(y => y > dl + 0.03), y => przod(c, y) - 0.001); plamy(c);
  naUda(c, f);
} });

const bluza = (f: F): Czesc => ({ nazwa: 'bluza', cel: 2250, rob: c => {
  const R = f.rekaR, rk = reka(f), dl = f.mied - 0.05; szyja(c, f, 0); tulow(c, f, 0.026, T); rekawy(c, f, R * 1.5, R * 1.44, R * 1.32, 1.93, T); rabek(c, f, dl, 0); faldy(c, f, 1.35);
  // kaptur na plecach, ściągacze, kieszeń kangura, sznurki
  c.torus([0, f.szy + 0.004, -0.018], f.szyjaR + 0.03, 0.026, { ...T, bone: 'kreg2', k: 0.02 }, [22, 0, 0]).egg([0, f.szy - 0.028, -f.klatka[2] - 0.022], [0.098, 0.085, 0.05], { ...T, bone: 'kreg2', k: 0.04 }, [-14, 0, 0]).cut(egg([0, f.szy + 0.05, -f.klatka[2] + 0.012], [0.06, 0.05, 0.05]), { ...K2, col: n(0.6), k: 0.02 });
  const rib = (p: V3) => 0.0025 * Math.sin(Math.atan2(p[0], p[2]) * 46), M = (p: V3) => { const a = rk(p); return Math.max(a.r < 0.11 ? pas(a.s, 1.8, 2.05, 0.02) : 0, a.r > 0.075 || a.s < 0.7 ? smooth(dl + 0.055, dl + 0.045, p[1]) : 0); };
  c.push(p => M(p) * (-0.007 + rib(p)), 0.012).paint(M, { slot: 9, col: N });
  const y0 = f.mied + 0.095, P = (p: V3) => (p[2] > 0 ? smooth(0.004, -0.004, Math.abs(p[0]) - 0.105 + 0.55 * Math.max(0, p[1] - y0)) * pas(p[1], y0 - 0.075, y0 + 0.055, 0.004) : 0); c.push(p => 0.009 * P(p), 0.012);
  plamy(c, 0.45);
  naUda(c, f);
} });

const garnitur = (f: F): Czesc => ({ nazwa: 'garnitur', cel: 2600, res: 0.0125, rob: c => {
  const R = f.rekaR, dl = f.biodro[1] - 0.075, yb = f.kr1 + (f.id === 'g' ? 0.05 : 0.075); szyja(c, f, 0); tulow(c, f, 0.02, T);
  c.both((s, x) => c.egg(x([f.bark[0] - 0.012, f.bark[1] + 0.02, -0.006]), [0.062, 0.034, 0.062], { ...T, bone: s > 0 ? 'barkL' : 'barkP', k: 0.03 }));
  c.egg([0, dl + 0.06, -0.004], [f.biodra[0] + 0.03, 0.12, f.biodra[2] + 0.03], { ...T, bone: 'miednica', k: 0.05 }); rekawy(c, f, R * 1.38, R * 1.2, R * 1.06, 1.88, T);
  c.both((s, x) => { const C = nadgarstek(f), B = lokiec(f); c.limb(x(mix(B, C, 0.84)), x(mix(B, C, 0.95)), R * 0.92, R * 0.9, { ...KB, bone: s > 0 ? 'przedL' : 'przedP', k: 0.004 }); });
  rabek(c, f, dl, 0.004); faldy(c, f, 0.8);
  // rozcięcie z koszulą, krawatem i klapami
  const kV = 0.27, V = (p: V3) => smooth(0.004, -0.004, Math.abs(p[0]) - kV * (p[1] - yb)) * smooth(-0.01, 0.015, p[2]), kl = (p: V3) => { const x = Math.abs(p[0]), y = p[1] - yb, w = 0.036 * smooth(0, 0.09, y) + 0.018 * pas(p[1], f.szy - 0.15, f.szy - 0.095, 0.006); return pas(x, kV * y, kV * y + w, 0.003) * smooth(-0.01, 0.015, p[2]) * smooth(0, 0.02, y) * smooth(f.szy + 0.02, f.szy, p[1]); };
  c.push(p => -0.013 * V(p) + 0.0065 * kl(p), 0.016).paint(V, { slot: 8, col: N, gloss: 0.2 }).paint(p => kl(p), { col: n(0.86), gloss: 0.3 });
  const kr = (p: V3) => (p[2] > 0 ? smooth(0.003, -0.003, Math.abs(p[0]) - 0.016 - 0.02 * smooth(f.szy - 0.05, yb, p[1])) * V(p) : 0); c.push(p => 0.011 * kr(p), 0.012).paint(kr, { slot: 5, col: N, gloss: 0.45 }); c.egg([0, f.szy - 0.036, przod(c, f.szy - 0.036) + 0.002], [0.019, 0.017, 0.013], { slot: 5, col: n(0.9), bone: 'kreg2', k: 0.006 });
  c.push(p => (p[2] > 0 && p[1] < yb ? -0.004 * gauss(p[0] - 0.012, 0.004) : 0), 0.006); for (const s of [1, -1]) c.push(p => (p[2] > -0.02 ? 0.005 * pas(p[0] * s, f.biodra[0] * 0.42, f.biodra[0] * 0.42 + 0.085, 0.004) * pas(p[1], f.mied - 0.022, f.mied + 0.006, 0.003) : 0), 0.007);
  c.push(p => (p[2] > 0 ? 0.004 * pas(p[0], f.klatka[0] * 0.42, f.klatka[0] * 0.42 + 0.052, 0.003) * pas(p[1], f.kr2 + 0.062, f.kr2 + 0.078, 0.003) : 0), 0.006);
  guziki(c, [yb - 0.014, yb - 0.085], y => przod(c, y) - 0.001, 0, '#241d1c'); plamy(c, 0.25);
  naUda(c, f);
} });

export const kitel = (f: F, o: { krawat?: boolean; cel?: number } = {}): Czesc => ({ nazwa: 'kitel', cel: o.cel ?? 2900, rob: c => {
  const R = f.rekaR, yb = f.kr2 - 0.02, dl = 0.52, rk = reka(f), rk0 = (p: V3) => rk(p).r < 0.075 && rk(p).s > 0.75; szyja(c, f, 0); tulow(c, f, 0.026, T); spodnica(c, f, { dol: dl, r0: f.biodra[0] + 0.04, r1: f.biodra[0] + 0.1, sp: 0.9, fala: 0.006, ile: 7, gr: 0.042 }, T); rekawy(c, f, R * 1.45, R * 1.34, R * 1.26, 1.86, T); faldy(c, f, 0.9);
  const kV = 0.42, V = (p: V3) => smooth(0.004, -0.004, Math.abs(p[0]) - kV * (p[1] - yb)) * smooth(-0.01, 0.015, p[2]), kl = (p: V3) => { const y = p[1] - yb, w = 0.04 * smooth(0, 0.08, y); return pas(Math.abs(p[0]), kV * y, kV * y + w, 0.003) * smooth(-0.01, 0.015, p[2]) * smooth(0, 0.02, y) * smooth(f.szy + 0.02, f.szy, p[1]); };
  c.push(p => -0.013 * V(p) + 0.006 * kl(p), 0.016).paint(V, { slot: 8, col: N }).paint(kl, { col: n(1.08) });
  const kr = (p: V3) => (p[2] > 0 ? smooth(0.003, -0.003, Math.abs(p[0]) - 0.018) * V(p) : 0); if (o.krawat !== false) c.push(p => 0.01 * kr(p), 0.012).paint(kr, { slot: 5, col: N, gloss: 0.4 });
  c.push(p => (p[2] > 0 && p[1] < yb ? -0.005 * gauss(p[0] - 0.01, 0.0045) : 0), 0.007); for (const [x0, y0, w, h] of [[0.1, f.mied - 0.1, 0.058, 0.07], [-0.1, f.mied - 0.1, 0.058, 0.07], [0.075, f.kr2 + 0.05, 0.036, 0.042]]) c.push(p => (p[2] > 0 ? 0.006 * pas(p[0], x0 - w, x0 + w, 0.003) * pas(p[1], y0 - h, y0 + h, 0.003) : 0), 0.008);
  guziki(c, [yb - 0.02, yb - 0.12, yb - 0.22, yb - 0.33], y => przod(c, y) - 0.001, 0, '#8f8a80'); c.limb([0.062, f.kr2 + 0.115, przod(c, f.kr2 + 0.1, 0.062) + 0.004], [0.062, f.kr2 + 0.06, przod(c, f.kr2 + 0.06, 0.062) + 0.006], 0.0048, 0.0048, { col: '#31506e', slot: 0, bone: 'kreg2', k: 0.002 }); plamy(c, 0.4);
  for (const q of [1, -1]) c.paint(p => (rk0(p) ? 0 : 0.76 * smooth(f.mied, f.mied - 0.14, p[1]) * smooth(0.0, 0.07, p[0] * q) * smooth(-0.08, 0.0, p[2])), { bone: q > 0 ? 'udoL' : 'udoP' });
} });

export const kurtka = (f: F, cel = 2350): Czesc => ({ nazwa: 'kurtka', cel, rob: c => {
  const R = f.rekaR, rk = reka(f), dl = f.mied - 0.055; szyja(c, f, 0); tulow(c, f, 0.028, T); rekawy(c, f, R * 1.42, R * 1.36, R * 1.2, 1.92, T); rabek(c, f, dl, 0); faldy(c, f, 1.3);
  const V = (p: V3) => smooth(0.004, -0.004, Math.abs(p[0]) - 0.4 * (p[1] - f.szy + 0.13)) * smooth(-0.01, 0.015, p[2]); c.push(p => -0.012 * V(p), 0.014).paint(V, { slot: 8, col: N });
  const M = (p: V3) => { const a = rk(p); return Math.max(a.r < 0.12 ? pas(a.s, 1.8, 2.05, 0.015) : 0, a.r > 0.09 || a.s < 0.7 ? smooth(dl + 0.05, dl + 0.042, p[1]) : 0); }; c.push(p => -0.005 * M(p), 0.008).paint(M, { col: n(0.78) });
  c.both((s, x) => { const x0 = f.klatka[0] * 0.52, y0 = f.kr2 + 0.06; if (f.biust) c.push(p => (p[2] > 0 ? 0.007 * pas(p[0] * s - f.biodra[0] * 0.56 + 0.4 * (p[1] - f.mied - 0.05), -0.011, 0.011, 0.004) * pas(p[1], f.mied + 0.01, f.mied + 0.1, 0.005) : 0), 0.01); else c.push(p => (p[2] > 0 ? 0.0075 * pas(p[0] * s, x0 - 0.05, x0 + 0.05, 0.004) * pas(p[1], y0 - 0.05, y0 + 0.05, 0.004) + 0.005 * pas(p[0] * s, x0 - 0.053, x0 + 0.053, 0.003) * pas(p[1], y0 + 0.022, y0 + 0.053, 0.003) : 0), 0.014); c.box(x([f.bark[0] - 0.052, f.bark[1] + 0.066, -0.004]), [0.052, 0.006, 0.022], 0.005, { ...K2, bone: s > 0 ? 'barkL' : 'barkP', k: 0.004 }, [0, 0, -13 * s]); });
  c.push(p => (p[2] > 0 && p[1] < f.szy - 0.1 ? 0.005 * pas(p[0], -0.016, 0.016, 0.003) : 0), 0.007).paint(p => (p[2] > 0 && p[1] < f.szy - 0.1 ? pas(p[0], -0.005, 0.005, 0.003) : 0), { col: '#8a8474', slot: 0, gloss: 0.7 });
  plamy(c, 0.6);
  naUda(c, f);
} });

export const fartuch = (f: F): Czesc => ({ nazwa: 'fartuch', cel: 2740, rob: c => {
  const R = f.rekaR, rk = reka(f); szyja(c, f, 0); tulow(c, f, 0.02, T); rekawy(c, f, R * 1.36, R * 1.3, R * 1.3, 1.5, T); rabek(c, f, f.mied - 0.09, 0.006); faldy(c, f);
  c.push(p => { const a = rk(p); return a.r < 0.12 ? 0.008 * pas(a.s, 1.38, 1.5, 0.02) : 0; }, 0.01);
  // zapaska od piersi do kolan
  c.form(p => { const y = p[1], z0 = 0.045 + 0.2 * Math.sqrt(Math.max(0, 1 - (p[0] / 0.24) ** 2)) - 0.012 * Math.sin(p[0] * 40 + y * 3) * smooth(0.8, 0.5, y), d = Math.abs(p[2] - z0 - 0.006) - 0.0135, w = 0.19 + 0.02 * smooth(0.9, 0.5, y); return Math.max(d * 0.7, Math.abs(p[0]) - w, y - 0.93, 0.5 - y); }, [0, 0.72, 0.18], 0.32, { ...K2, k: 0.012, bone: 'miednica' });
  c.paint(p => (p[1] < 0.86 && p[2] > 0.05 ? smooth(0.86, 0.66, p[1]) : 0), { bone: 'fPrzod' }); c.paint(p => (p[1] < 0.93 && p[2] > 0.1 ? 0.8 * smooth(0.55, 0.75, noise(p[0] * 13, p[1] * 13, 3)) : 0), { col: n(0.72, 0.55, 0.36) });
  const wi = (p: V3) => pas(p[1], 0.905, 0.94, 0.004) * (rk(p).r > 0.08 ? 1 : 0); c.push(p => 0.009 * wi(p), 0.012).paint(wi, { slot: 9, col: n(0.92) });
  for (const x0 of [-0.062, 0.062]) guziki(c, [f.szy - 0.12, f.szy - 0.2, f.szy - 0.28, f.szy - 0.36], y => przod(c, y, x0) - 0.001, x0, '#3a3532', 0, 0.0095); c.push(p => (p[2] > 0 && p[1] > 0.95 ? -0.004 * gauss(p[0] - 0.095 + 0.1 * smooth(1.3, 1.42, p[1]), 0.004) : 0), 0.006);
  plamy(c, 0.55);
  naUda(c, f);
} });

export const kamizelka = (f: F, o: { krawat?: boolean; cel?: number } = {}): Czesc => ({ nazwa: 'kamizelka', cel: o.cel ?? 2350, rob: c => {
  const R = f.rekaR, rk = reka(f), yb = f.kr2 + 0.005; szyja(c, f, 0); tulow(c, f, 0.012, KB); rekawy(c, f, R * 1.42, R * 1.36, R * 1.2, 1.9, KB); faldy(c, f, 1.2);
  const V = (p: V3) => (p[2] > -0.005 ? smooth(0.004, -0.004, Math.abs(p[0]) - 0.34 * (p[1] - yb)) : 0), W = (p: V3) => { const a = rk(p), otw = Math.hypot((Math.abs(p[0]) - f.bark[0] - 0.012) / 0.062, (p[1] - f.bark[1] + 0.02) / 0.105); return smooth(1, 1.08, otw) * (Math.abs(p[0]) < f.bark[0] - 0.005 || p[1] < f.bark[1] - 0.1 ? 1 : 0) * (1 - V(p)) * smooth(f.szy + 0.012, f.szy, p[1]) * (a.s > 0.35 && a.r < Math.max(0.1, R * 2.1) && Math.abs(p[0]) > f.klatka[0] + 0.03 ? 0 : 1); };
  c.push(p => 0.011 * W(p), 0.014).paint(W, { slot: 3, col: N, gloss: 0.18 }); c.cut(p => (rk(p).r < 0.06 && rk(p).s > 0.75 ? 0.05 : p[1] - (f.mied - 0.045) + 0.045 * gauss(Math.abs(p[0]) - 0.035, 0.03) * (p[2] > 0 ? 1 : 0)), { ...T, col: n(0.28), k: 0.005 });
  c.push(p => { const a = rk(p); return a.r < 0.09 ? 0.006 * pas(a.s, 1.78, 1.92, 0.015) : 0; }, 0.008).paint(p => (rk(p).r < 0.09 ? pas(rk(p).s, 1.76, 1.94, 0.012) : 0), { col: n(1.1) });
  c.push(p => (p[2] > 0 && p[1] < yb ? -0.004 * gauss(p[0] - 0.012, 0.004) : 0), 0.006); for (const s of [1, -1]) c.push(p => (p[2] > 0 ? 0.004 * pas(p[0] * s, 0.045, 0.095, 0.003) * pas(p[1], f.kr1 + 0.005, f.kr1 + 0.019, 0.003) : 0), 0.006);
  const kr = (p: V3) => (p[2] > 0 ? smooth(0.003, -0.003, Math.abs(p[0]) - 0.015 - 0.014 * smooth(f.szy - 0.05, yb, p[1])) * V(p) : 0); if (o.krawat !== false) { c.push(p => 0.009 * kr(p), 0.01).paint(kr, { slot: 5, col: N, gloss: 0.4 }); c.egg([0, f.szy - 0.034, przod(c, f.szy - 0.034) + 0.002], [0.017, 0.015, 0.012], { slot: 5, col: n(0.9), bone: 'kreg2', k: 0.005 }); }
  guziki(c, [yb - 0.02, yb - 0.075, yb - 0.13, yb - 0.185], y => przod(c, y) - 0.001, 0, '#2c2422'); plamy(c, 0.3);
  naUda(c, f);
} });

const sweter = (f: F): Czesc => ({ nazwa: 'sweter', cel: 2300, rob: c => {
  const R = f.rekaR, rk = reka(f), dl = f.mied - 0.075; szyja(c, f, 0); tulow(c, f, 0.024, T); rekawy(c, f, R * 1.5, R * 1.5, R * 1.42, 1.95, T); rabek(c, f, dl, 0.004); faldy(c, f, 1.2);
  const rib = (p: V3) => 0.003 * Math.sin(Math.atan2(p[0], p[2]) * 40), M = (p: V3) => { const a = rk(p); return Math.max(a.r < 0.1 ? pas(a.s, 1.76, 2.1, 0.02) : 0, a.r > 0.075 || a.s < 0.7 ? smooth(dl + 0.06, dl + 0.05, p[1]) : 0); }; c.push(p => M(p) * (-0.006 + rib(p)), 0.012).paint(M, { col: n(0.86) });
  c.torus([0, f.szy + 0.006, -0.008], f.szyjaR + 0.014, 0.0185, { ...T, col: n(0.92), bone: 'kreg2', k: 0.014 }, [12, 0, 0]); c.push(p => (p[1] > f.szy - 0.02 && Math.hypot(p[0], p[2]) < f.szyjaR + 0.045 ? rib(p) * 0.8 : 0), 0.005); plamy(c, 0.35);
  naUda(c, f);
} });

const bluzka = (f: F): Czesc => ({ nazwa: 'bluzka', cel: 2250, rob: c => {
  const R = f.rekaR, rk = reka(f), dl = f.mied - 0.085, yb = f.kr2 + 0.045; szyja(c, f); tulow(c, f, 0.011, T); rekawy(c, f, R * 1.42, R * 1.24, R * 1.24, 1.55, T); rabek(c, f, dl, 0.008); faldy(c, f);
  c.push(p => { const a = rk(p); return a.r < 0.1 ? 0.006 * pas(a.s, 1.44, 1.55, 0.02) : 0; }, 0.008);
  const V = (p: V3) => smooth(0.004, -0.004, Math.abs(p[0]) - 0.36 * (p[1] - yb)) * smooth(-0.01, 0.015, p[2]); c.push(p => -0.012 * V(p), 0.014).paint(V, { slot: 1, col: N, gloss: 0.4 });
  const pk = (p: V3) => (rk(p).r > 0.07 || rk(p).s < 0.6 ? pas(p[1], f.kr1 - 0.028, f.kr1 + 0.006, 0.004) : 0); c.push(p => 0.005 * pk(p) + (p[1] < f.kr1 - 0.03 ? 0.01 * smooth(f.kr1 - 0.03, dl, p[1]) : 0), 0.014).paint(pk, { slot: 9, col: N, gloss: 0.35 });
  guziki(c, [yb - 0.018, yb - 0.075, yb - 0.13], y => przod(c, y) - 0.001); plamy(c, 0.3);
  naUda(c, f);
} });

// ------------------------------------------------------------ spódnice i suknie
export interface Klosz { dol: number; r0: number; r1: number; sp: number; fala: number; ile: number; gora?: number; wyp?: number; /** Grubość ścianki. */ gr?: number }
/** Kloszowa spódnica od pasa do `dol`: r0 na biodrach, r1 na dole, sp spłaszczenie przód–tył. Wagi na kościach fałd. */
export function spodnica(c: Clay, f: F, o: Klosz, m: Mix) {
  const y0 = o.gora ?? f.mied + 0.03, h = y0 - o.dol, R = (y: number) => { const t = clamp((y0 - y) / h); return o.r0 + (o.r1 - o.r0) * t ** (o.wyp ?? 1.15) - 0.035 * smooth(0.12, 0, t); };
  const d = (p: V3, off = 0) => { const th = Math.atan2(p[0], p[2] / o.sp), t = clamp((y0 - p[1]) / h), rr = R(p[1]) + off + o.fala * (0.4 + t) * t * Math.cos(th * o.ile + 0.7 * Math.sin(p[1] * 5)) + 0.5 * o.fala * t * Math.cos(th * (o.ile * 2 + 1) + 2); return (Math.hypot(p[0], p[2] / o.sp) - rr) * 0.72; };
  c.form(p => Math.max(d(p), p[1] - y0, o.dol - p[1]), [0, (y0 + o.dol) / 2, 0], Math.hypot(h / 2, o.r1 + 0.03), { ...m, k: 0.05, bone: 'miednica' });
  c.cut(p => Math.max(d(p, -(o.gr ?? 0.031)), p[1] - (o.dol + Math.min(0.3, h * 0.5))), { ...m, col: n(0.32), gloss: 0.05, k: 0.006 });
  const gora = f.biodro[1] + 0.03, kolZ = f.kol, w = (p: V3) => { const th = Math.atan2(p[0], p[2] / o.sp), cz = Math.cos(th), t = smooth(gora, gora - 0.2, p[1]) * (p[1] < y0 && Math.hypot(p[0], p[2] / o.sp) < R(p[1]) + 0.09 ? 1 : 0); return { p: Math.max(0, cz) ** 2 * t, t: Math.max(0, -cz) ** 2 * t, b: Math.sin(th) ** 2 * t }; }, niz = (p: V3) => smooth(kolZ + 0.1, kolZ - 0.12, p[1]);
  // nakładki zabierają udział wcześniejszym, więc każda maska liczy, ile zostanie po następnych
  const udzialy: [string, (p: V3) => number][] = [['fPrzod', p => w(p).p * (1 - niz(p))], ['fPrzod2', p => w(p).p * niz(p)], ['fTyl', p => w(p).t * (1 - niz(p))], ['fTyl2', p => w(p).t * niz(p)], ['fL', p => (p[0] > 0 ? w(p).b : 0)], ['fP', p => (p[0] > 0 ? 0 : w(p).b)]];
  udzialy.forEach(([bone, u], i) => c.paint(p => { let reszta = 1; for (let k = i + 1; k < udzialy.length; k++) reszta -= udzialy[k][1](p); return reszta > 1e-4 ? clamp(u(p) / reszta) : 0; }, { bone }));
}
/** Nogi pod spódnicą: rajstopy w gnieździe 4. */
export function nogi(c: Clay, f: F, od = f.biodro[1]) { c.both((s, x) => { const q = s > 0 ? 'L' : 'P', X = f.biodro[0], r = f.nogaR * 0.82; c.limb(x([X, od - 0.05, 0]), x([X, f.kol, 0.006]), r, r * 0.66, { slot: 4, col: N, gloss: 0.35, bone: [`udo${q}`, `lydka${q}`], k: 0.01 }).limb(x([X, f.kol, 0.006]), x([X, f.kos, -0.012]), r * 0.66, r * 0.42, { slot: 4, col: N, gloss: 0.35, bone: [`lydka${q}`, `lydka${q}`], k: 0.02 }).egg(x([X, f.kol - 0.12, -0.014]), [r * 0.6, 0.11, r * 0.7], { slot: 4, col: N, gloss: 0.35, bone: `lydka${q}`, k: 0.03 }); }); }

const sukienka = (f: F): Czesc => ({ nazwa: 'sukienka', cel: 3400, rob: c => {
  const R = f.rekaR, rk = reka(f), tl = f.kr1 + (f.id === 'gk' ? 0.02 : -0.01); szyja(c, f); tulow(c, f, 0.009, T); spodnica(c, f, { dol: f.kol - 0.055, gora: tl + 0.01, r0: f.biodra[0] + 0.012, r1: f.biodra[0] + (f.id === 'gk' ? 0.1 : 0.125), sp: 0.88, fala: 0.02, ile: 9 }, T);
  rekawy(c, f, R * 1.5, R * 1.42, R * 1.4, f.id === 'gk' ? 1.3 : 0.66, T); faldy(c, f, 0.7);
  const D = (p: V3) => smooth(0.004, -0.004, Math.hypot(p[0] / 1.15, (p[1] - f.szy - 0.008) * 0.8, (p[2] - 0.03) * 0.5) - 0.082) * smooth(-0.05, 0.02, p[2]); c.push(p => -0.01 * D(p), 0.012).paint(D, { slot: 1, col: N, gloss: 0.4 });
  const kol = (p: V3) => { const r = Math.hypot(p[0] / 1.15, (p[1] - f.szy - 0.008) * 0.8, (p[2] - 0.03) * 0.5) - 0.082; return pas(r, 0, 0.024, 0.003) * (p[1] > f.szy - 0.16 ? 1 : 0); }; c.push(p => 0.006 * kol(p), 0.008).paint(kol, { slot: 9, col: N });
  const pk = (p: V3) => (rk(p).r > 0.075 || rk(p).s < 0.5 ? pas(p[1], tl - 0.018, tl + 0.02, 0.004) : 0); c.push(p => 0.007 * pk(p), 0.01).paint(pk, { slot: 9, col: N, gloss: 0.4 });
  const li = (p: V3) => (p[1] < f.kol - 0.012 && Math.hypot(p[0], p[2]) > 0.1 ? smooth(f.kol - 0.02, f.kol - 0.026, p[1]) : 0); c.paint(li, { slot: 9, col: N }); c.egg([0, tl, przod(c, tl) + 0.001], [0.016, 0.014, 0.006], { col: '#8d7a4c', slot: 0, gloss: 0.8, bone: 'kreg1', k: 0.003 });
  nogi(c, f); plamy(c, 0.25);
} });

const dluga = (f: F): Czesc => ({ nazwa: 'dluga', cel: 3150, rob: c => {
  const R = f.rekaR, tl = f.kr1 + 0.005; szyja(c, f, 0); tulow(c, f, 0.012, T); spodnica(c, f, { dol: 0.075, gora: tl + 0.01, r0: f.biodra[0] + 0.012, r1: f.biodra[0] + 0.15, sp: 0.9, fala: 0.022, ile: 8, wyp: 1.25 }, T); rekawy(c, f, R * 1.4, R * 1.5, R * 2, 1.86, T); faldy(c, f, 0.9);
  // szal na ramionach, stójka, broszka
  const sz = (p: V3) => { const a = Math.abs(p[0]), y = f.szy - 0.035 - 0.42 * a - (p[2] > 0 ? 0.12 * gauss(a, 0.09) : 0.16 * gauss(a, 0.12)); return smooth(y - 0.105, y - 0.095, p[1]) * smooth(f.szy + 0.005, f.szy - 0.02, p[1] - 0.004) * (a < f.bark[0] + 0.05 ? 1 : 0); };
  c.push(p => sz(p) * (0.013 + 0.005 * (ridge([p[0] * 2, p[1] * 0.8 + Math.abs(p[0]), p[2]], 15, 2) - 0.5)), 0.018).paint(sz, { slot: 9, col: N }); c.torus([0, f.szy + 0.01, -0.006], f.szyjaR + 0.008, 0.014, { ...T, col: n(1.06), bone: 'szyja', k: 0.01 }, [10, 0, 0]);
  const y = f.szy - 0.1; c.egg([0, y, przod(c, y) + 0.002], [0.017, 0.021, 0.008], { col: '#9a8250', slot: 0, gloss: 0.85, bone: 'kreg2', k: 0.003 }); c.push(p => (p[1] < 0.16 ? 0.006 * smooth(0.12, 0.1, p[1]) : 0), 0.008); nogi(c, f, 0.4); plamy(c, 0.3);
} });

const slubna = (f: F): Czesc => ({ nazwa: 'slubna', cel: 3500, rob: c => {
  const R = f.rekaR, tl = f.kr1 + 0.01, rk = reka(f); szyja(c, f); tulow(c, f, 0.008, T); c.push(p => (p[1] < tl + 0.09 ? -0.006 * gauss(p[1] - tl, 0.05) : 0), 0.008);
  spodnica(c, f, { dol: 0.03, gora: tl + 0.01, r0: f.biodra[0] + 0.03, r1: 0.44, sp: 0.95, fala: 0.034, ile: 9, wyp: 0.8 }, T); rekawy(c, f, R * 1.2, R * 1.06, R * 0.94, 1.8, { slot: 3, col: n(0.86, 0.8, 0.78), gloss: 0.3 }); faldy(c, f, 0.5);
  // warstwy koronek na dole, serce dekoltu, szarfa z kokardą
  c.push(p => (p[1] < tl - 0.05 && Math.hypot(p[0], p[2]) > 0.14 ? 0.011 * ([0.24, 0.45, 0.66].reduce((a, y) => a + smooth(y + 0.004, y - 0.002, p[1] + 0.012 * Math.abs(Math.sin(Math.atan2(p[0], p[2]) * 15))) * smooth(y - 0.12, y, p[1]), 0)) : 0), 0.02);
  c.paint(p => (p[1] < tl - 0.05 ? 0.55 * smooth(0.5, 0.62, noise(p[0] * 34, p[1] * 34, p[2] * 34)) * [0.24, 0.45, 0.66].reduce((a, y) => a + pas(p[1], y - 0.05, y, 0.012), 0) : 0), { col: n(0.72, 0.68, 0.66) }); c.paint(p => (p[1] < 0.14 ? 0.7 * smooth(0.14, 0.03, p[1]) * clamp(0.4 + fbm(p, 8, 2)) : 0), { col: n(0.6, 0.52, 0.42) });
  const D = (p: V3) => { const y = f.kr2 + 0.105 + 0.03 * Math.cos(Math.min(1.2, Math.abs(Math.abs(p[0]) - 0.052) * 26)) - 0.03; return smooth(y, y + 0.006, p[1]) * smooth(-0.03, 0.0, p[2]) * (rk(p).s > 0.1 ? 0 : 1); }; c.push(p => -0.009 * D(p), 0.012).paint(D, { slot: 1, col: N, gloss: 0.45 });
  const pk = (p: V3) => (rk(p).r > 0.07 || rk(p).s < 0.5 ? pas(p[1], tl - 0.012, tl + 0.026, 0.004) : 0); c.push(p => 0.007 * pk(p), 0.01).paint(pk, { slot: 9, col: N, gloss: 0.5 }); c.both((_s, x) => c.egg(x([0.045, tl, -f.talia[2] - 0.03]), [0.045, 0.028, 0.016], { ...K2, bone: 'kreg1', k: 0.01 }, [0, 0, x([1, 0, 0])[0] * 18]).limb(x([0.012, tl, -f.talia[2] - 0.03]), x([0.05, tl - 0.26, -f.biodra[2] - 0.11]), 0.014, 0.024, { ...K2, bone: ['kreg1', 'fTyl'], k: 0.006 }));
  nogi(c, f, 0.4);
} });

export const stula = (c: Clay, f: F, dol: number, x0: number) => { const rk = reka(f), S = (p: V3) => { const a = Math.abs(p[0]), xs = p[2] > 0 ? x0 + 0.018 * smooth(f.szy - 0.1, dol, p[1]) - 0.008 * smooth(f.szy - 0.1, f.szy, p[1]) : 0; return p[2] > 0 ? pas(a, xs - 0.028, xs + 0.028, 0.003) * smooth(dol, dol + 0.006, p[1]) * smooth(f.szy + 0.03, f.szy + 0.01, p[1]) : smooth(f.szy - 0.07, f.szy - 0.06, p[1]) * (a < 0.11 && rk(p).r > 0.05 ? 1 : 0) * smooth(f.szy + 0.03, f.szy + 0.01, p[1]); }; c.push(p => 0.009 * S(p), 0.012).paint(S, { slot: 5, col: N, gloss: 0.4 }); c.paint(p => { if (p[2] < 0) return 0; const a = Math.abs(p[0]) - x0 - 0.018, y = p[1] - dol - 0.07; return S(p) * Math.max(pas(p[1], dol + 0.012, dol + 0.022, 0.002), Math.max(pas(a, -0.0055, 0.0055, 0.002) * pas(y, -0.032, 0.026, 0.002), pas(a, -0.018, 0.018, 0.002) * pas(y, 0.002, 0.012, 0.002))); }, { col: '#b99a55', slot: 0, gloss: 0.75 }); };

const habit = (f: F): Czesc => ({ nazwa: 'habit', cel: 3100, rob: c => {
  const R = f.rekaR, tl = f.kr1 - 0.01; szyja(c, f, 0); tulow(c, f, 0.024, T); spodnica(c, f, { dol: 0.06, gora: tl + 0.05, r0: f.biodra[0] + 0.022, r1: f.biodra[0] + 0.115, sp: 0.88, fala: 0.02, ile: 7 }, T); rekawy(c, f, R * 1.55, R * 1.75, R * 2.35, 1.84, T); faldy(c, f, 1);
  c.both((s, x) => { const C = nadgarstek(f), B = lokiec(f); c.cut(limb(x(mix(B, C, 0.6)), x(mix(B, C, 1.1)), 0.02, R * 2.05), { col: '#171216', slot: 0, k: 0.006 }); c.limb(x(mix(B, C, 0.3)), x(C), R * 0.8, R * 0.66, { slot: 1, col: N, bone: s > 0 ? 'przedL' : 'przedP', k: 0.003 }); });
  const pk = (p: V3) => pas(p[1], tl - 0.014, tl + 0.014, 0.004) * (Math.abs(p[0]) < 0.17 ? 1 : 0); c.push(p => pk(p) * (0.01 + 0.003 * Math.sin(Math.atan2(p[0], p[2]) * 50 + p[1] * 260)), 0.014).paint(pk, { col: '#8f7f5e', slot: 0 });
  c.limb([-0.075, tl - 0.01, przod(c, tl, 0.075) + 0.008], [-0.085, tl - 0.34, przod(c, tl - 0.34, 0.085) + 0.012], 0.0075, 0.0085, { col: '#8f7f5e', slot: 0, bone: ['miednica', 'fPrzod'], k: 0.004 }); stula(c, f, 0.6, 0.062); nogi(c, f, 0.4); plamy(c, 0.35);
} });

export const sutanna = (f: F, cel = 3400): Czesc => ({ nazwa: 'sutanna', cel, rob: c => {
  const R = f.rekaR, tl = f.kr1; szyja(c, f, 0); tulow(c, f, 0.016, T); spodnica(c, f, { dol: 0.07, gora: tl + 0.02, r0: f.biodra[0] + 0.018, r1: f.biodra[0] + (f.id === 'g' ? 0.15 : 0.115), sp: f.id === 'g' ? 0.94 : 0.88, fala: 0.016, ile: 7 }, T); rekawy(c, f, R * 1.5, R * 1.42, R * 1.36, 1.93, T); faldy(c, f, 1);
  const pk = (p: V3) => pas(p[1], tl - 0.035, tl + 0.035, 0.004) * (Math.abs(p[0]) < (f.id === 'g' ? 0.3 : 0.15) ? 1 : 0); c.push(p => pk(p) * (0.007 + 0.002 * Math.sin(p[1] * 330)), 0.012).paint(pk, { slot: 9, col: N, gloss: 0.4 });
  c.torus([0, f.szy + 0.014, -0.002], f.szyjaR + 0.007, 0.0145, { ...T, bone: 'szyja', k: 0.008 }, [10, 0, 0]); c.paint(p => (p[2] > 0.02 && p[1] > f.szy - 0.012 ? pas(p[0], -0.02, 0.02, 0.003) : 0), { slot: 8, col: N });
  guziki(c, Array.from({ length: 13 }, (_, i) => f.szy - 0.05 - i * 0.06), y => przod(c, y) - 0.001, 0, '#3a3440', 0, 0.0065); stula(c, f, 0.62, 0.05); nogi(c, f, 0.4); plamy(c, 0.3);
} });

export const spodnie = (f: F, luz = 1): Czesc => ({ nazwa: 'spodnie', cel: 1200, res: 0.0135, rob: c => {
  const m: Mix = { slot: 4, col: N, gloss: 0.14 }, X = f.biodro[0], r = f.nogaR, B = f.biodra; c.egg([0, f.mied - 0.012, -0.006], [B[0] - 0.004, 0.105, B[2] - 0.003], { ...m, bone: 'miednica' });
  c.both((s, x) => { const q = s > 0 ? 'L' : 'P'; c.egg(x([B[0] * 0.48, f.mied - 0.045, -B[2] * 0.5]), [B[0] * 0.5, 0.095, B[2] * 0.6], { ...m, bone: 'miednica', k: 0.05 }).limb(x([X, f.biodro[1] - 0.03, 0]), x([X, f.kol, 0.006]), r * 1.06, r * 0.82 * luz, { ...m, bone: [`udo${q}`, `lydka${q}`], k: 0.05 }).limb(x([X, f.kol, 0.006]), x([X, 0.075, -0.008]), r * 0.82 * luz, r * 0.74 * luz, { ...m, bone: `lydka${q}`, k: 0.03 }); });
  c.cut(plane([0, 0.05, 0], [0, 1, 0]), { ...m, col: n(0.3), k: 0.004 });
  c.push(p => { const y = p[1], kol = gauss(y - f.kol, 0.07), dol = smooth(0.24, 0.07, y); return 0.009 * (0.55 * kol * (ridge([p[0], y * 1.9, p[2]], 9, 2) - 0.6) + dol * (ridge([p[0] * 0.4, y * 2.6, p[2] * 0.4], 11, 2) - 0.55)) + 0.004 * (ridge([p[0], y * 0.5, p[2]], 10, 2) - 0.6); }, 0.013);
  c.push(p => (p[1] < 0.42 + 0.4 && p[2] > 0 ? 0.0035 * gauss(Math.abs(p[0]) - X, 0.006) : 0) + (p[1] < 0.075 ? 0.004 : 0), 0.006); c.paint(p => 0.5 * gauss(p[1] - f.kol, 0.05) * (p[2] > 0 ? 1 : 0.2), { col: n(1.12, 1.1, 1.06) });
  const pk = (p: V3) => pas(p[1], f.mied + 0.03, f.mied + 0.064, 0.003); c.push(p => 0.006 * pk(p), 0.008).paint(pk, { col: '#2b1d14', slot: 0, gloss: 0.5 }); c.box([0, f.mied + 0.047, przod(c, f.mied + 0.047) + 0.003], [0.021, 0.017, 0.005], 0.004, { col: '#8b7a50', slot: 0, gloss: 0.85, bone: 'miednica', k: 0.002 }); plamy(c, 0.5);
} });

const zestaw = (f: F, list: Czesc[]): Lud => ({ s: { id: `lud-u-${f.id}`, bones: kosciCiala(f), parts: list.map((q): Part => ({ name: q.nazwa, res: q.res ?? 0.0135, clay: q.rob })) }, cel: Object.fromEntries(list.map(q => [q.nazwa, q.cel])), gesto: (_x, y, z) => (y > f.kr2 + 0.05 && z > 0 ? 1.6 : f.kob && y < f.kol + 0.16 ? 2.2 : 1) });
export const UBRANIA: Lud[] = [
  zestaw(SYL.m, [koszula(SYL.m), bluza(SYL.m), garnitur(SYL.m), kitel(SYL.m), spodnie(SYL.m)]),
  zestaw(SYL.k, [bluzka(SYL.k), sweter(SYL.k), sukienka(SYL.k), dluga(SYL.k), slubna(SYL.k), habit(SYL.k), spodnie(SYL.k, 0.9)]),
  zestaw(SYL.g, [koszula(SYL.g, { kieszen: false }), bluza(SYL.g), garnitur(SYL.g), kurtka(SYL.g), fartuch(SYL.g), spodnie(SYL.g)]),
  zestaw(SYL.gk, [sukienka(SYL.gk)]),
  zestaw(SYL.c, [koszula(SYL.c), kamizelka(SYL.c), sweter(SYL.c), sutanna(SYL.c), spodnie(SYL.c)]),
];
