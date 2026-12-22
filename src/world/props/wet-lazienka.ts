import { Vector3 } from 'three';
import type { Maker } from './index.ts';
import { falda, kaluza, kartka, kubek, kurek, lapa, talerz, butelka } from './wet-drobne.ts';
import { TAU, Warsztat, drga, dygot, gladko, napad, trzask } from './wet-kit.ts';
import { Woda } from './wet-woda.ts';

const EMALIA = '#c9c4b2', MIEDZ = '#8b5836', ZELIWO = '#2c2a28';
/** Koło w superelipsę: wanny i misy. */
const owal = (rx: number, rz: number, n: number, dod?: (v: Vector3) => void) => (v: Vector3) => { const r = Math.hypot(v.x, v.z); if (r > 1e-5) { const a = Math.atan2(v.z, v.x), c = Math.cos(a), s = Math.sin(a), m = (Math.abs(c) ** n + Math.abs(s) ** n) ** (-1 / n); v.x = c * m * r * rx; v.z = s * m * r * rz; } dod?.(v); };

/** Żeliwna wanna na lwich łapach. Jedną łapę zastąpiły cegły. Demon wystawia z wody dłoń i chwyta za brzeg. */
export const wanna: Maker = (cell, seed) => {
  const w = new Warsztat(cell, seed), Z = 0.55, rx = 0.93, rz = 0.4, brak = seed % 2, plecy = (v: Vector3) => { const q = Math.max(0, -v.x / rx - 0.15); v.y += q * q * 0.2 * gladko((v.y - 0.25) / 0.45); v.x -= q * q * 0.05 * gladko((v.y - 0.3) / 0.4); };
  w.lathe([[0, 0.165], [0.5, 0.17], [0.76, 0.24], [0.9, 0.42], [0.97, 0.68]], 0, 0, Z, ['#38483f', '#4a2f2c', '#3b4350'][seed % 3], { tw: 'lakier', sides: 32, gnij: owal(rx, rz, 2.5, plecy) });
  w.lathe([[0.965, 0.67], [1.03, 0.69], [1.065, 0.715], [1.06, 0.745], [1.02, 0.762], [0.97, 0.75], [0.935, 0.7], [0.88, 0.45], [0.74, 0.27], [0.4, 0.225], [0, 0.22]], 0, 0, Z, EMALIA, { tw: 'emalia', sides: 32, faza: 0.004, gnij: owal(rx, rz, 2.5, plecy) });
  for (const [i, x, z] of [[0, -0.66, 0.2], [1, 0.66, 0.2], [2, -0.66, -0.2], [3, 0.66, -0.2]]) if (i === brak) { for (let j = 0; j < 4; j++) w.box(0.23, 0.066, 0.12, x * 0.92, 0.035 + j * 0.068, Z + z * 0.7, '#6d3a28', { tw: 'kamien', rot: [0, w.los(-14, 14), 0], krzywo: 0.004 }); } else lapa(w, x, Z + z, 0.2, Math.sign(x) * 0.7, Math.sign(z) * 0.7, ZELIWO);
  // rury, bateria i słuchawka
  for (const x of [0.5, 0.68]) { w.tube([[x, 0, 0.09], [x, 0.4, 0.085], [x, 0.86, 0.09], [x + (x < 0.6 ? 0.03 : -0.03), 0.93, 0.13]], 0.016, MIEDZ, { tw: 'mosiadz', segs: 9, sides: 5 }); w.cyl(0.035, 0.035, 0.012, x, 0.01, 0.09, MIEDZ, { tw: 'mosiadz', sides: 10 }); w.box(0.05, 0.03, 0.05, x, 0.55, 0.05, ZELIWO, { tw: 'zelazo' }); }
  w.cyl(0.028, 0.028, 0.24, 0.59, 0.93, 0.13, '#9a8a5c', { tw: 'mosiadz', rot: [0, 0, 90], sides: 10 }).tube([[0.59, 0.93, 0.13], [0.59, 1.0, 0.18], [0.59, 1.0, 0.28], [0.59, 0.91, 0.31]], 0.017, '#9a8a5c', { tw: 'mosiadz' }).ring(0.02, 0.006, 0.59, 0.905, 0.31, '#9a8a5c', { tw: 'mosiadz', rot: [90, 0, 0], segs: 10 });
  kurek(w, 'kurekL', 0.5, 0.95, 0.13, '#9a8a5c', '#a33b2c'); kurek(w, 'kurekP', 0.68, 0.95, 0.13, '#9a8a5c', '#3b5a86');
  w.part('waz', [0.75, 0.93, 0.13]).tube([[0.72, 0.93, 0.13], [0.86, 0.9, 0.15], [0.93, 0.6, 0.12], [0.86, 0.38, 0.08], [0.8, 0.6, 0.07], [0.79, 0.84, 0.09]], 0.011, '#75716a', { tw: 'chrom', rough: 0.4, segs: 18, sides: 5 }).cyl(0.012, 0.014, 0.12, 0.79, 0.88, 0.09, '#9a8a5c', { tw: 'mosiadz', sides: 8 }).cyl(0.018, 0.042, 0.035, 0.79, 0.955, 0.1, '#9a8a5c', { tw: 'mosiadz', rot: [30, 0, 0], sides: 12 }).part();
  // deska z mydłem, ręcznik, korek na łańcuszku, szczotka
  w.box(0.17, 0.02, 0.98, -0.3, 0.8, Z, '#6b4a30', { tw: 'drewno', krzywo: 0.004, rot: [0, 3, 0] }).box(0.1, 0.028, 0.06, -0.3, 0.824, Z + 0.2, '#8e8f6c', { tw: 'wosk', round: 0.012, rot: [0, 25, 0] }); w.cyl(0.02, 0.02, 0.17, -0.3, 0.835, Z - 0.12, '#8a6a45', { tw: 'drewno', rot: [90, 0, 12], sides: 8 }).box(0.055, 0.05, 0.11, -0.28, 0.835, Z - 0.02, '#b3a586', { tw: 'tkanina', rot: [0, 12, 0] });
  w.motyw('#7a2f2a'); falda(w, 0.42, 0.5, -0.62, 0.86, Z + rz * 1.02 + 0.015, '#b5ab95', { fald: 3, glab: 0.034, rot: [-3, 0, 2] }).box(0.42, 0.018, 0.14, -0.62, 0.868, Z + rz * 0.95 - 0.03, '#b5ab95', { tw: 'tkanina' });
  w.tube([[0.52, 0.76, Z - rz * 0.95], [0.46, 0.72, Z - 0.3], [0.42, 0.62, Z - 0.2]], 0.005, '#8f8f8a', { tw: 'chrom', sides: 4, segs: 6 }); kaluza(w, 0.35, 0.95, 0.5, 0.22);
  // kaczka: spłowiała guma, patrzy na ludzi
  w.part('kaczka', [-0.02, 0.63, Z + 0.12]).ball(0.075, -0.02, 0.655, Z + 0.12, '#a08436', { tw: 'plastik', scale: [1.25, 0.8, 0.95] }).ball(0.012, -0.125, 0.69, Z + 0.12, '#a08436', { tw: 'plastik', scale: [1.6, 1, 1] }).part('dziob', [0.045, 0.71, Z + 0.12], 'kaczka').ball(0.048, 0.045, 0.735, Z + 0.12, '#a08436', { tw: 'plastik' }).box(0.05, 0.014, 0.04, 0.098, 0.728, Z + 0.12, '#8a3c1e', { tw: 'plastik' }).ball(0.009, 0.075, 0.75, Z + 0.157, '#0a0a0a', { rough: 0.1, gladko: 6 }).ball(0.009, 0.075, 0.75, Z + 0.083, '#0a0a0a', { rough: 0.1, gladko: 6 }).part();
  w.build(); const wd = new Woda(cell, w.rnd, '#26332a', 1); wd.tafla(0, 0.6, Z, rx * 0.93, rz * 0.93, { n: 2.5, bryla: 0.42, r: 15, s: 28 }); [-0.62, -0.24, 0.12, 0.5].forEach((a, i) => wd.palec([a * 0.36 + 0.02, 0.6, Z + 0.06 - Math.abs(a) * 0.05], a * 0.7, 0.92 - Math.abs(a - 0.02) * 0.22, 0.066, i)); wd.palec([-0.27, 0.58, Z + 0.1], -1.15, 0.66, 0.072, 4);
  wd.struga([0.59, 0.9, 0.31], [0, -0.3, 0.12], 0.22, 0.015).kapka(0.59, 0.9, 0.31, 0.28).rozbryzg(16, 0, 0.7, Z, 0.45, 2.6); w.dodaj(wd.build(new Vector3(0, 0.9, 0.5), 1.8));
  return w.rig(1.02, z => {
    wd.krok(z); const { t, k, c } = z, o = w.kosc; w.u.uZal.value = k * 0.55 + c * 0.45; o.korpus.rotation.z = dygot(t, 1) * 0.008 * c; o.korpus.position.y = Math.abs(dygot(t, 2)) * 0.012 * c;
    o.kurekL.rotation.y = w.krec('l', k * (2.2 + 4 * drga(t, 1)) + c * 22); o.kurekP.rotation.y = w.krec('p', -k * (1.6 + 4 * drga(t, 4)) - c * 26); o.waz.rotation.set(k * 0.12 * drga(t * 1.4, 2), k * 0.5 * drga(t, 3), k * 0.22 * drga(t * 1.2, 5) + c * 0.5 * Math.sin(t * 13));
    const kr = w.krec('kaczka', k * 0.55), r = 0.3 * k; w.ustaw('kaczka', -r + Math.cos(kr) * r, 0.006 * Math.sin(t * 1.9) + k * (0.05 + 0.03 * drga(t * 2, 7)) + c * 0.75 * Math.sin(Math.min(1, z.u) * Math.PI), Math.sin(kr) * r * 0.4); o.kaczka.rotation.set(0.05 * Math.sin(t * 1.3) + k * 0.2 * drga(t * 2, 8), (1 - k) * 0.4 - k * 0.6 - c * z.u * 9, 0.04 * Math.sin(t * 1.7)); o.dziob.rotation.y = -k * 1.2 * gladko(napad(t, 1, 4, 0.6));
  });
};

/** Umywalka na nodze z pękniętą misą i kafelkowym fartuchem. Demon kręci kurkami i wypuszcza z odpływu wodnego węża. */
export const umywalka: Maker = (cell, seed) => {
  const w = new Warsztat(cell, seed), Z = 0.34, lzy = '#6f4a26'; w.motyw(['#27405c', '#4a5733', '#7d3a2c'][seed % 3]);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) if ((i * 3 + j * 5 + seed) % 9 !== 0) w.kafel(0.208, 0.2, 0.022, -0.318 + i * 0.212, 0.93 + j * 0.205, 0.004, '#b9b29b', { rot: [0, 0, w.los(-1.2, 1.2)] }); else w.box(0.2, 0.19, 0.008, -0.318 + i * 0.212, 0.93 + j * 0.205, 0.006, '#4c463c', { tw: 'kamien', round: 0 });
  w.lathe([[0, 0], [0.15, 0], [0.155, 0.04], [0.11, 0.1], [0.078, 0.3], [0.075, 0.5], [0.1, 0.66], [0.13, 0.72]], 0, 0, Z - 0.06, '#c2bca9', { tw: 'emalia', sides: 18, scale: [1.05, 1, 0.85] });
  const m = owal(0.4, 0.28, 3.2, v => { if (v.z < -0.2) v.z = -0.2 + (v.z + 0.2) * 1.2; });
  w.lathe([[0.2, 0.69], [0.62, 0.7], [0.92, 0.77], [1.0, 0.82], [1.04, 0.84], [1.03, 0.868], [0.98, 0.875], [0.84, 0.862], [0.76, 0.8], [0.6, 0.73], [0.2, 0.705], [0, 0.7]], 0, 0, Z, EMALIA, { tw: 'emalia', sides: 30, faza: 0.004, gnij: m });
  w.box(0.78, 0.05, 0.1, 0, 0.885, 0.09, EMALIA, { tw: 'emalia', round: 0.02 }); w.cyl(0.026, 0.026, 0.006, 0, 0.712, Z, '#2a2622', { tw: 'zelazo', sides: 10 });
  w.tube([[0.05, 0.7, Z - 0.06], [0.05, 0.52, Z - 0.09], [0.13, 0.47, Z - 0.13], [0.16, 0.56, Z - 0.2], [0.16, 0.56, 0.02]], 0.022, '#77736b', { tw: 'chrom', rough: 0.45, segs: 14 });
  w.cyl(0.018, 0.022, 0.09, 0, 0.94, 0.1, '#8f8f88', { tw: 'chrom', sides: 10 }).tube([[0, 0.96, 0.1], [0, 1.02, 0.13], [0, 1.02, 0.22], [0, 0.95, 0.25]], 0.014, '#8f8f88', { tw: 'chrom', rough: 0.3 }); kurek(w, 'kurekL', -0.2, 0.915, 0.1, '#8f8f88', '#a33b2c'); kurek(w, 'kurekP', 0.2, 0.915, 0.1, '#8f8f88', '#3b5a86');
  w.slab([[-0.02, 0], [0.02, 0], [0.012, -0.1], [-0.008, -0.13]], 0.002, 0.01, 0.8, Z - 0.21, lzy, { round: 0 });
  w.part('szklanka', [0.33, 0.885, 0.12]); kubek(w, 0.33, 0.876, 0.13, 0.036, 0.085, '#8fa39a').tube([[0.325, 0.89, 0.13], [0.35, 1.02, 0.115]], 0.006, '#7c4a43', { tw: 'plastik', segs: 2, sides: 5 }).box(0.014, 0.034, 0.02, 0.352, 1.028, 0.12, '#c9c4b2', { tw: 'tkanina', rot: [0, 0, -10] }).part();
  w.box(0.09, 0.03, 0.055, -0.3, 0.892, 0.26, '#a58c72', { tw: 'wosk', round: 0.012, rot: [0, 20, -3] });
  w.cyl(0.008, 0.008, 0.2, 0.41, 0.76, 0.24, '#7d7a72', { tw: 'chrom', rot: [90, 0, 0], sides: 6 }); w.part('recznik', [0.42, 0.76, 0.3]); falda(w, 0.2, 0.46, 0.425, 0.765, 0.26, '#9a8f7b', { fald: 2, glab: 0.016, rot: [0, 90, 0] }); w.part(); kaluza(w, 0.05, 0.62, 0.24, 0.12);
  w.build(); const wd = new Woda(cell, w.rnd, '#27322d', 0.7); wd.tafla(0, 0.765, Z + 0.01, 0.27, 0.185, { n: 3, bryla: 1.0, r: 20, s: 26 }).struga([0, 0.94, 0.25], [0, -0.2, 0.05], 0.17, 0.011).kapka(0, 0.94, 0.25, 0.17, 1.7).rozbryzg(16, 0, 0.86, Z, 0.25, 2.8); w.dodaj(wd.build(new Vector3(0, 1.1, 0.3), 1.4));
  return w.rig(0.64, z => { const { t, k, c } = z, o = w.kosc; wd.krok(z); w.u.uZal.value = k * 0.6 + c * 0.4; o.korpus.rotation.z = dygot(t) * 0.006 * c; o.kurekL.rotation.y = w.krec('l', k * (3 + 5 * drga(t)) + c * 26); o.kurekP.rotation.y = w.krec('p', -k * (2.3 + 5 * drga(t, 2)) - c * 22); const n = napad(t, 2, 2.6, 0.5) * k; w.ustaw('szklanka', dygot(t, 3) * 0.004 * n, Math.abs(dygot(t, 4)) * 0.008 * n + c * 0.35 * Math.sin(Math.min(1, z.u * 1.3) * Math.PI)); o.szklanka.rotation.set(0, n * dygot(t, 5) * 0.2, 0.1 * n * dygot(t, 6) - c * 0.8); o.recznik.rotation.set(0.35 * k * drga(t, 6), 0, -0.25 * k * (0.5 + 0.5 * drga(t, 4)) - c * 1.4); });
};

/** Zlew z zasłonką w kratkę i stertą naczyń. Coś siedzi za zasłonką; przy rzucie talerze stają w powietrzu. */
export const zlew: Maker = (cell, seed) => {
  const w = new Warsztat(cell, seed), D = 0.7, drew = '#6a5138'; w.motyw(['#6d2f2b', '#27405c', '#435232'][seed % 3]);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) if ((i * 7 + j * 4 + seed) % 11 !== 3) w.kafel(0.236, 0.226, 0.022, -0.6 + i * 0.24, 1.07 + j * 0.23, 0.004, j ? '#b7b098' : '#aba48c', { rot: [0, 0, w.los(-1, 1)] }); else w.box(0.23, 0.22, 0.008, -0.6 + i * 0.24, 1.07 + j * 0.23, 0.006, '#4a443a', { tw: 'kamien', round: 0 });
  for (const x of [-0.71, 0.71]) w.box(0.045, 0.86, D - 0.06, x, 0.43, D / 2, drew, { tw: 'drewno', krzywo: 0.004 }); w.box(1.4, 0.03, D - 0.1, 0, 0.12, D / 2 - 0.02, drew, { tw: 'drewno' }).box(1.4, 0.07, 0.03, 0, 0.82, D - 0.05, drew, { tw: 'drewno', krzywo: 0.004 }).box(1.4, 0.8, 0.012, 0, 0.45, 0.03, '#241c15', { round: 0 });
  // blat, dwie komory
  const bl = '#bdb8a6'; w.box(1.48, 0.045, 0.1, 0, 0.88, 0.055, bl, { tw: 'emalia' }).box(1.48, 0.045, 0.09, 0, 0.88, D - 0.04, bl, { tw: 'emalia', round: 0.018 }).box(0.09, 0.045, D - 0.16, -0.695, 0.88, D / 2, bl, { tw: 'emalia' }).box(0.56, 0.045, D - 0.16, 0.46, 0.88, D / 2, bl, { tw: 'emalia' }).box(0.06, 0.045, D - 0.16, -0.23, 0.878, D / 2, bl, { tw: 'emalia' }); for (let i = 0; i < 6; i++) w.box(0.42, 0.012, 0.018, 0.47, 0.905, 0.15 + i * 0.075, bl, { tw: 'emalia', round: 0.005 });
  for (const [x, s] of [[-0.455, 0.4], [-0.01, 0.4]]) { const g = owal(s / 2, 0.265, 7); w.lathe([[1, 0.88], [0.97, 0.74], [0.85, 0.69], [0, 0.685]], x, 0, D / 2 + 0.005, '#aaa591', { tw: 'emalia', sides: 18, gnij: g }).lathe([[0, 0.67], [0.88, 0.672], [1.0, 0.74], [1.03, 0.86]], x, 0, D / 2 + 0.005, '#55524a', { tw: 'zelazo', sides: 12, gnij: g }); }
  w.tube([[-0.01, 0.68, 0.34], [-0.01, 0.5, 0.33], [0.1, 0.42, 0.3], [0.16, 0.52, 0.2], [0.16, 0.5, 0.04]], 0.026, '#6e6a62', { tw: 'plastik', segs: 12 });
  // bateria ścienna
  w.box(0.3, 0.045, 0.05, -0.22, 1.03, 0.06, '#8f8f88', { tw: 'chrom', round: 0.02 }).part('wylewka', [-0.22, 1.04, 0.08]).tube([[-0.22, 1.04, 0.08], [-0.22, 1.2, 0.1], [-0.22, 1.25, 0.22], [-0.22, 1.2, 0.33], [-0.22, 1.13, 0.35]], 0.014, '#8f8f88', { tw: 'chrom', rough: 0.25, segs: 11 }).part(); kurek(w, 'kurekL', -0.35, 1.05, 0.07, '#8f8f88', '#a33b2c', 0.9); kurek(w, 'kurekP', -0.09, 1.05, 0.07, '#8f8f88', '#3b5a86', 0.9);
  // naczynia: trzy talerze osobno, garnek, kubki, butelka, ociekacz
  let y = 0.915; for (let i = 0; i < 6; i++) { const g = i >= 3 ? `t${i - 3}` : ''; const x = 0.32 + w.los(-0.018, 0.018), z = 0.34 + w.los(-0.018, 0.018); w.part(g, [x, y, z]); talerz(w, x, y, z, 0.15 - i * 0.006, i % 3 === 1 ? '#8b9a8e' : '#c4beab'); y += 0.024; } w.part('kub', [0.32, y + 0.01, 0.34]); kubek(w, 0.33, y + 0.012, 0.33, 0.045, 0.08, '#7a3a31', { rot: [0, 40, 6] }); w.part();
  w.lathe([[0, 0], [0.115, 0], [0.12, 0.02], [0.12, 0.15], [0.128, 0.155], [0.112, 0.155], [0.11, 0.02], [0, 0.02]], -0.47, 0.7, 0.36, '#3e4a55', { tw: 'lakier', rot: [16, 0, 10], sides: 15, faza: 0.003 }).tube([[-0.47, 0.82, 0.48], [-0.45, 0.9, 0.6], [-0.44, 0.93, 0.68]], 0.012, '#201c1a', { tw: 'plastik', segs: 5 });
  butelka(w, 0.62, 0.905, 0.14, 0.27, '#28402f'); butelka(w, 0.53, 0.905, 0.12, 0.2, '#3d2b18'); kubek(w, 0.6, 0.905, 0.5, 0.045, 0.085, '#c2bca9', { rot: [180, 0, 0] }); w.box(0.1, 0.035, 0.07, -0.2, 0.92, 0.56, '#7a7440', { tw: 'tkanina', rot: [0, 24, 0] });
  // zasłonka na sznurku, wiadro
  w.cyl(0.006, 0.006, 1.38, 0, 0.78, D - 0.02, '#8a8374', { rot: [0, 0, 90], sides: 5, tw: 'zelazo' }); w.part('zasL', [-0.35, 0.78, D - 0.02]); falda(w, 0.62, 0.66, -0.38, 0.785, D - 0.015, '#aaa088', { tw: 'kratka', fald: 5, glab: 0.024 }); w.part('zasP', [0.35, 0.78, D - 0.02]); falda(w, 0.6, 0.65, 0.4, 0.785, D - 0.015, '#aaa088', { tw: 'kratka', fald: 5, glab: 0.024 }); w.part(); w.lathe([[0, 0.14], [0.1, 0.14], [0.14, 0.4], [0.13, 0.4], [0.09, 0.16], [0, 0.16]], 0.0, 0, 0.42, '#5d6a6c', { tw: 'zelazo', sides: 14, faza: 0.003 }); kaluza(w, 0.1, D + 0.1, 0.36, 0.13);
  if (seed % 2) kartka(w, 0.6, 1.2, 0.028, 0.13, 0.17, '#b9ae93', 4);
  // oczy za zasłonką
  for (const s of [-1, 1]) w.ball(0.016, 0.015 + s * 0.038, 0.55, 0.6, '#d8d2a8', { kanal: 1, gladko: 6 }); w.build();
  const wd = new Woda(cell, w.rnd, '#2b3024', 0.8); wd.tafla(-0.01, 0.8, D / 2, 0.185, 0.25, { n: 6, bryla: 0.95, r: 16, s: 22 }).tafla(-0.455, 0.79, D / 2, 0.185, 0.25, { n: 6, s: 20 }).struga([-0.22, 1.12, 0.35], [0, -0.3, 0], 0.22, 0.012).kapka(-0.22, 1.12, 0.35, 0.3, 1.3).rozbryzg(14, -0.01, 0.9, D / 2, 0.22, 2.8); w.dodaj(wd.build(new Vector3(0, 1, 0.4), 1.6));
  return w.rig(D + 0.02, z => {
    const { t, k, c } = z, o = w.kosc; wd.krok(z); w.u.uZal.value = k * 0.4 + c * 0.5; const oczy = k * gladko(drga(t * 0.7, 2) * 1.6 + 0.5); w.lampka(1, oczy * 1.6 + c * 3 * k);
    o.kurekL.rotation.y = w.krec('l', k * (2.6 + 5 * drga(t)) + c * 24); o.kurekP.rotation.y = w.krec('p', -k * (3.1 + 5 * drga(t, 3)) - c * 20); o.wylewka.rotation.y = k * 0.8 * drga(t * 0.8, 5) + c * Math.sin(t * 17) * 0.9;
    o.zasL.rotation.set(-k * (0.1 + 0.1 * drga(t, 1)) - 1.15 * trzask(c, 2.5) - c * 0.35, 0, k * 0.05 * drga(t, 2)); o.zasL.scale.x = 1 - k * 0.22 * (0.5 + 0.5 * drga(t * 0.7, 2)); o.zasP.rotation.set(-k * (0.1 + 0.1 * drga(t, 6)) - 1.05 * trzask(c, 2.5) - c * 0.4, 0, k * 0.05 * drga(t, 7)); o.zasP.scale.x = 1 - k * 0.16 * (0.5 + 0.5 * drga(t * 0.7, 2));
    const n = k * napad(t, 1, 2.2, 0.55); for (let i = 0; i < 4; i++) { const p = i < 3 ? `t${i}` : 'kub', f = gladko(z.u * 4 - i * 0.12) * c, b = o[p]; w.ustaw(p, dygot(t, i) * 0.006 * n * (i + 1) * 0.5 + f * 0.16 * Math.sin(t * 3 + i * 2), (0.004 * (i + 1) * Math.abs(dygot(t, i + 3))) * n + f * (0.22 + i * 0.2), f * (0.12 + 0.12 * Math.cos(t * 3 + i * 2))); b.rotation.set(dygot(t, i + 7) * 0.05 * n + f * 1.1 * Math.sin(t * 4 + i), f * z.u * 6, dygot(t, i + 9) * 0.05 * n + f * 0.9 * Math.cos(t * 3.3 + i * TAU / 3)); }
  });
};
