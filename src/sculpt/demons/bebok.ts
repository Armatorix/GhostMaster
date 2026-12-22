import { Clay, add, ball, box, clamp, egg, fbm, len, lerp, limb, mul, noise, norm, plane, rand, rgb, ridge, smooth, sub, type Bone, type Sculpt, type V3 } from '../clay.ts';
import { koltun, krzywa, linia, promien, rzut, sciegi } from './buo/dluto.ts';

/**
 * Bebok: kupa skołtunionej sierści spod łóżka, z której wystają za długie ręce. Twarz to stara skórzana rękawica: kciuk został nosem, puste palce wiszą z czubka głowy.
 * Rodzaje materiału (slot): 0 skóra rękawicy, 1 sierść i filc, 2 worek, 3 drewno, 4 żelazo i róg.
 */
const SIERSC = '#2c2523', KURZ = '#867d72', RUDA = '#4a3a2f', REKAWICA = '#6b5243', ZGIECIE = '#1d120e', WYTARTE = '#a08468', LAPA = '#6a625b', PAZUR = '#1d1815', WOREK = '#6d5c42', SZNUR = '#8d7a58', ZELAZO = '#3c342e', PASZCZA = '#1a070c';
const L = 0.105, OKO: V3 = [0.108, 1.0, 0.432], OCZKO: V3 = [-0.118, 0.958, 0.452];
const st = ['L', 'P'] as const, zn = (s: 'L' | 'P') => (s === 'L' ? 1 : -1);

// ------------------------------------------------------------ bryły, do których coś się przykleja
const tulow = (c: Clay) => {
  c.egg([0, 0.5, -0.05], [0.26, 0.25, 0.23], { bone: 'hips' }).egg([0, 0.72, -0.09], [0.3, 0.29, 0.27], { bone: 'spine', k: 0.16 }).egg([0, 0.98, -0.1], [0.33, 0.23, 0.27], { bone: 'chest', k: 0.16 });
  c.both((_s, x) => c.ball(x([0.27, 1.02, -0.03]), 0.12, { bone: 'chest', k: 0.12 }));
  c.limb([0, 0.98, 0], [0, 0.96, 0.2], 0.15, 0.14, { bone: ['chest', 'head'], k: 0.1 });
  c.push(p => 0.03 * (ridge([p[0], p[1] * 0.3, p[2]], 8, 2) - 0.45), 0.04);
};
/** Sierść na grzbiecie rozchodzi się na boki i dopiero potem spada. */
const wDol = (p: V3, n: V3, x: number, z: number): V3 => { const g = smooth(0.25, 0.85, n[1]); return [p[0] * x * (1 + g * 3), -1 + g * 0.75, (p[2] + 0.1) * z * (1 + g * 3)]; };
const TULOW = new Clay(); tulow(TULOW);
const W0: V3 = [-0.17, 1.03, -0.36];
const worek = (c: Clay) => {
  c.egg(W0, [0.31, 0.34, 0.27], { bone: 'sack' }).egg([-0.2, 0.84, -0.36], [0.33, 0.24, 0.28], { bone: 'sack', k: 0.12 }).egg([-0.05, 1.33, -0.24], [0.1, 0.11, 0.09], { bone: 'sack', k: 0.12 });
  // coś w środku: dłoń, kolano i pyszczek wypychają płótno; każde ma swoją kość
  c.egg([-0.34, 1.15, -0.16], [0.1, 0.1, 0.09], { bone: 'gula1', k: 0.07 }).egg([-0.47, 0.92, -0.32], [0.085, 0.12, 0.1], { bone: 'gula2', k: 0.07 }).egg([-0.16, 1.26, -0.4], [0.11, 0.09, 0.1], { bone: 'gula3', k: 0.08 });
  c.push(p => { const q = sub(p, [-0.05, 1.3, -0.24]), g = Math.atan2(q[0], q[2]); return 0.012 * Math.sin(g * 9 + p[1] * 6) * smooth(0.85, 1.25, p[1]) + 0.022 * (ridge([p[0], p[1] * 0.7, p[2]], 5.5, 2) - 0.5); }, 0.035);
};
const WOR = new Clay(); worek(WOR);
const usmiech = (p: V3): V3 => [p[0], p[1] - 0.5 * p[0] * p[0] - 0.09 * p[0], p[2]], USTA = egg([0, 0.822, 0.47], [0.236, 0.029, 0.2]);
const glowa = (c: Clay) => {
  c.egg([0, 0.96, 0.27], [0.25, 0.19, 0.2], { bone: 'head' }).egg([0, 0.865, 0.37], [0.225, 0.105, 0.145], { bone: 'head', k: 0.1 }).egg([0, 0.77, 0.345], [0.222, 0.085, 0.16], { bone: 'jaw', k: 0.045 });
  c.both((_s, x) => c.egg(x([0.19, 0.86, 0.37]), [0.06, 0.07, 0.09], { bone: 'head', k: 0.07 }));
};
const GLOWA = new Clay(); glowa(GLOWA);

// ------------------------------------------------------------ kości
const reka = (s: 'L' | 'P'): Bone[] => { const k = zn(s), at = (x: number, y: number, z: number): V3 => [x * k, y, z]; return [
  { name: `arm${s}`, at: at(0.3, 1.04, 0), parent: 'chest' }, { name: `fore${s}`, at: at(0.6, 0.86, -0.1), parent: `arm${s}` }, { name: `hand${s}`, at: at(0.66, 0.2, 0.2), parent: `fore${s}` },
  ...PALCE.flatMap((f, i) => [{ name: `f${i}a${s}`, at: at(...f[0]), parent: `hand${s}` }, { name: `f${i}b${s}`, at: at(...f[2]), parent: `f${i}a${s}` }]),
  { name: `leg${s}`, at: at(0.14, 0.42, -0.02), parent: 'hips' }, { name: `shin${s}`, at: at(0.25, 0.27, 0.14), parent: `leg${s}` }, { name: `foot${s}`, at: at(0.2, 0.07, 0.03), parent: `shin${s}` }]; };
/** Palce stoją na podłodze jak odnóża pająka: nasada, kłykieć, staw, czubek. Ostatni to kciuk. */
const PALCE: V3[][] = [
  [[0.6, 0.15, 0.24], [0.545, 0.2, 0.33], [0.51, 0.12, 0.42], [0.49, 0.02, 0.455]],
  [[0.64, 0.15, 0.26], [0.63, 0.22, 0.37], [0.62, 0.13, 0.485], [0.61, 0.02, 0.525]],
  [[0.685, 0.15, 0.26], [0.72, 0.21, 0.365], [0.745, 0.12, 0.47], [0.755, 0.02, 0.505]],
  [[0.72, 0.145, 0.235], [0.79, 0.18, 0.31], [0.84, 0.1, 0.38], [0.86, 0.02, 0.4]],
  [[0.605, 0.14, 0.18], [0.53, 0.14, 0.2], [0.475, 0.08, 0.235], [0.45, 0.02, 0.265]],
];
/** Kołtuny na łańcuchach: przód lewy i prawy (z kluczem i bucikiem), boki, tył. */
const KOLT: Record<string, V3[]> = { kA: [[0.17, 0.9, 0.17], [0.2, 0.68, 0.27], [0.21, 0.5, 0.27]], kB: [[-0.17, 0.9, 0.17], [-0.21, 0.66, 0.26], [-0.22, 0.46, 0.27]], kC: [[0.3, 0.86, -0.05], [0.35, 0.6, -0.02], [0.35, 0.36, 0]], kD: [[-0.3, 0.8, 0], [-0.35, 0.58, 0], [-0.35, 0.36, 0]] };
const PUSTE: V3[][] = [ // puste palce rękawicy zwisają bezwładnie: dwa przy lewym policzku, jeden przy prawym, jeden przez czoło
  [[0.17, 1.09, 0.27], [0.255, 1.09, 0.33], [0.285, 0.99, 0.38], [0.275, 0.86, 0.4]],
  [[0.19, 1.05, 0.2], [0.29, 1.04, 0.24], [0.335, 0.94, 0.28], [0.335, 0.8, 0.3]],
  [[-0.01, 1.13, 0.27], [-0.045, 1.155, 0.38], [-0.12, 1.12, 0.49], [-0.15, 1.035, 0.525]],
  [[-0.17, 1.085, 0.26], [-0.26, 1.08, 0.31], [-0.29, 0.97, 0.35], [-0.275, 0.83, 0.37]],
];

const skora = (p: V3): V3 => { // zniszczona skóra rękawicy: ciemna w zgięciach, wytarta na wypukłościach
  const f = fbm(p, 7, 3), z = ridge(usmiech([p[0] * 0.4, p[1], p[2] * 0.5]), 21, 2); return lerp(lerp(rgb(REKAWICA), rgb('#54392c'), clamp(0.5 + f * 1.4)), rgb(WYTARTE), smooth(0.55, 0.15, z) * 0.0 + smooth(0.62, 0.9, z) * 0.4);
};
const siersc = (p: V3, n = 0): V3 => { const q = noise(p[0] * 19 + n, p[1] * 3, p[2] * 19), b = lerp(rgb(SIERSC), rgb(RUDA), smooth(0.45, 0.8, q)); return lerp(b, rgb(KURZ), clamp(smooth(0.72, 1.12, p[1]) * 0.55 * noise(p[0] * 7, p[1] * 7, p[2] * 7 + n) + smooth(0.66, 0.85, noise(p[0] * 11 + 5, p[1] * 11, p[2] * 11)) * 0.5)); };

/** Łaty na worku: środek, półwymiary, kolor. */
const LATY: { o: V3; u: V3; w: number; h: number; col: string }[] = [
  { o: [-0.4, 1.12, 0.1], u: [0.35, 1, 0], w: 0.085, h: 0.075, col: '#46504f' }, { o: [-0.62, 0.86, -0.2], u: [0.1, 1, 0.25], w: 0.09, h: 0.11, col: '#5e3a30' }, { o: [-0.12, 1.5, -0.2], u: [0.2, 0.35, 1], w: 0.08, h: 0.07, col: '#4d4a37' }, { o: [0.3, 1.16, -0.4], u: [-0.2, 1, 0.1], w: 0.08, h: 0.1, col: '#4a4038' }, { o: [-0.3, 0.9, -0.9], u: [0.1, 1, 0], w: 0.12, h: 0.13, col: '#5e3a30' },
];
const lata = (l: (typeof LATY)[number]) => { const p0 = promien(WOR, l.o, [-0.17, 1.02, -0.36]), n = WOR.grad(p0, 0.03), y = norm(sub(l.u, mul(n, l.u[0] * n[0] + l.u[1] * n[1] + l.u[2] * n[2]))), x: V3 = [y[1] * n[2] - y[2] * n[1], y[2] * n[0] - y[0] * n[2], y[0] * n[1] - y[1] * n[0]]; return { ...l, p0, n, at: (a: number, b: number): V3 => add(p0, add(mul(x, a * l.w), mul(y, b * l.h))), d: (p: V3) => { const q = sub(p, p0), a = q[0] * x[0] + q[1] * x[1] + q[2] * x[2], b = q[0] * y[0] + q[1] * y[1] + q[2] * y[2], c = q[0] * n[0] + q[1] * n[1] + q[2] * n[2]; return Math.max(Math.abs(a) - l.w, Math.abs(b) - l.h, Math.abs(c) - 0.12); } }; };
const LL = LATY.map(lata);

const klocek = (c: Clay, x: number, y: number, z: number, dol: boolean, w: number, h: number, s: number) => { // drewniany ząb: nierówny kołek z deski
  const col = ['#8d7a5c', '#66523c', '#a6957a', '#54432f', '#7e684b'][s % 5], g = Math.atan2(x, z - 0.2) * 57, t = (noise(s * 1.7, 3, 0) - 0.5) * 26; c.box([x, y, z], [w, h, 0.012], 0.006, { bone: dol ? 'jaw' : 'head', col, k: 0.001 }, [dol ? -8 : 8, g, t]);
  c.box([x + 0.4 * w * (s % 2 ? 1 : -1), y + (dol ? h : -h), z], [w * 0.5, h * 0.24, 0.0105], 0.005, { bone: dol ? 'jaw' : 'head', col, k: 0.006 }, [dol ? -8 : 8, g, t + 12]);
};

export const sculpt: Sculpt = {
  id: 'bebok',
  bones: [
    { name: 'root', at: [0, 0, 0] }, { name: 'hips', at: [0, 0.44, -0.04], parent: 'root' }, { name: 'spine', at: [0, 0.64, -0.11], parent: 'hips' }, { name: 'chest', at: [0, 0.88, -0.1], parent: 'spine' }, { name: 'neck', at: [0, 1.0, 0.04], parent: 'chest' }, { name: 'head', at: [0, 0.96, 0.16], parent: 'neck' }, { name: 'jaw', at: [0, 0.86, 0.2], parent: 'head' },
    { name: 'okoL', at: OKO, parent: 'head' }, { name: 'okoP', at: OCZKO, parent: 'head' }, { name: 'lidL', at: OKO, parent: 'okoL' }, { name: 'lidP', at: OCZKO, parent: 'okoP' }, { name: 'browL', at: [0.1, 1.09, 0.38], parent: 'head' }, { name: 'browP', at: [-0.11, 1.03, 0.42], parent: 'head' },
    { name: 'nos1', at: [0, 0.95, 0.46], parent: 'head' }, { name: 'nos2', at: [0.012, 0.88, 0.545], parent: 'nos1' },
    ...PUSTE.flatMap((p, i) => [{ name: `pal${i}a`, at: p[0], parent: 'head' }, { name: `pal${i}b`, at: p[1], parent: `pal${i}a` }, { name: `pal${i}c`, at: p[2], parent: `pal${i}b` }]),
    ...st.flatMap(reka),
    { name: 'sack', at: [-0.12, 0.86, -0.22], parent: 'chest' }, { name: 'gula1', at: [-0.32, 1.12, -0.2], parent: 'sack' }, { name: 'gula2', at: [-0.42, 0.92, -0.34], parent: 'sack' }, { name: 'gula3', at: [-0.16, 1.22, -0.38], parent: 'sack' },
    ...Object.entries(KOLT).flatMap(([n, p]) => p.map((at, i) => ({ name: `${n}${i + 1}`, at, parent: i ? `${n}${i}` : 'chest' }))),
  ],
  eyes: [{ bone: 'okoL', at: OKO, r: 0.092, iris: '#b79bff', white: '#cdbf98', pupil: 'round', glow: 0.55, irisSize: 0.46 }, { bone: 'okoP', at: OCZKO, r: 0.044, iris: '#b79bff', white: '#c4b48c', pupil: 'round', glow: 0.8, irisSize: 0.58 }],
  parts: [
    { name: 'cielsko', res: 0.046, skin: { col: p => siersc(p), gloss: 0.2, slot: 1 }, clay: c => { tulow(c); c.paint(p => smooth(0.4, 0.24, p[1]), { wisp: 0.6 }); }, tufts: [
      // gruby filc: strąki jak strzecha, potem cieńsze kosmyki
      { count: 135, where: (p, n) => (p[2] > 0.12 && p[1] > 0.98 ? 0 : n[1] < -0.35 ? 0.1 : 1), length: p => 0.26 + 0.16 * smooth(0.5, 1, p[1]), width: 0.031, lay: 0.87, droop: 0.42, flow: (p, n) => wDol(p, n, 0.9, 0.8), vary: 0.42, segs: 4, sides: 3, gloss: 0.42, wisp: 0.02, flap: 0.6 },
      { count: 470, where: (p, n) => (p[2] > 0.14 && p[1] > 1.0 ? 0.1 : n[1] < -0.35 ? 0.15 : 1), length: 0.26, width: 0.0125, lay: 0.82, droop: 0.55, flow: (p, n) => wDol(p, n, 1.1, 1), vary: 0.55, segs: 2, gloss: 0.42, wisp: 0.03, flap: 0.6 },
    ] },
    { name: '_koltuny', res: 0.0285, skin: { gloss: 0.3, slot: 1 }, clay: c => {
      const r = rand(77);
      for (let i = 0; i < 9; i++) { // dwa piętra kosmyków dookoła, bez miejsca na twarz
        const g = [-1.25, -0.62, -0.32, 0.05, 0.36, 0.7, 1.3, -1.9, 1.9][i] + (r() - 0.5) * 0.12, gora = i % 2 === 0, front = Math.cos(g), x = Math.sin(g), y0 = gora ? 1.0 + r() * 0.08 : 0.78 + r() * 0.08, a = promien(TULOW, [x * 0.9, y0, -0.08 + front * 0.9], [0, y0, -0.08], -0.02), y1 = (gora ? 0.42 : 0.12) + r() * 0.14 + (front > 0.7 ? 0.08 : 0), b: V3 = [x * (0.36 + r() * 0.07), y1, -0.06 + front * (0.31 + r() * 0.07)];
        const n = front > 0.25 ? (x > 0 ? 'kA' : 'kB') : front > -0.5 ? (x > 0 ? 'kC' : 'kD') : null, q = r() * 40, m = 0.62 + r() * 0.6; koltun(c, a, b, [x * 0.07, 0.03, front * 0.07], 0.03 + r() * 0.016, { col: p => mul(siersc(p, q), m), k: 0.012 }, n ? ['chest', `${n}1`, `${n}1`, `${n}2`, `${n}3`] : ['chest', 'spine', 'spine', 'hips', 'hips'], i + 3);
      }
      c.push(p => 0.007 * fbm([p[0], p[1] * 0.6, p[2]], 26, 2), 0.012).paint(p => smooth(0.22, 0.08, p[1]), { wisp: 0.7 });
    } },
    { name: '_glowa', res: 0.0168, skin: { col: skora, gloss: 0.42, slot: 0 }, clay: c => {
      glowa(c);
      // worki pod oczami, brwi, nos z pustego kciuka
      c.torus(OKO, 0.09, 0.024, { bone: 'head', k: 0.03 }, [82, 0, 0]).torus(OCZKO, 0.05, 0.026, { bone: 'head', k: 0.03 }, [80, 0, 0]);
      c.tube([[0.0, 1.075, 0.465], [0.1, 1.125, 0.42], [0.215, 1.07, 0.35]], [0.02, 0.034, 0.02], { bone: 'browL', k: 0.03 }).tube([[-0.035, 0.995, 0.5], [-0.12, 1.03, 0.475], [-0.215, 1.0, 0.37]], [0.026, 0.034, 0.02], { bone: 'browP', k: 0.03 });
      // paszcza
      const um = (p: V3) => USTA(usmiech(p)); c.push(p => 0.013 * Math.exp(-((um(p) / 0.02) ** 2)), 0.02).cut(um, { col: PASZCZA, gloss: 0.8, k: 0.016 });
      c.tube([[-0.004, 1.0, 0.455], [0.0, 0.965, 0.545], [0.012, 0.895, 0.605], [0.024, 0.8, 0.6]], [0.03, 0.033, 0.04, 0.043], { k: 0.035 }, ['head', 'nos1', 'nos2', 'nos2'], 3);
      for (const [i, q] of PUSTE.entries()) c.tube(q, [0.04, 0.026, 0.037, 0.033], { k: 0.035 }, ['head', `pal${i}a`, `pal${i}b`, `pal${i}c`], 3);
      c.cut(ball(OKO, 0.093), { col: '#160b0c', k: 0.012 }).cut(ball(OCZKO, 0.045), { col: '#160b0c', k: 0.01 });
      c.push(p => { // zgięcia skóry: poziome na czole, łukiem wokół ust, promieniście przy oczach
        const e = Math.min(len(sub(p, OKO)) - 0.1, len(sub(p, OCZKO)) - 0.055), a = Math.atan2(p[1] - 0.98, p[0] - (p[0] > 0 ? 0.108 : -0.118)), oczy = smooth(0.09, 0.0, e) * Math.sin(a * 17 + p[2] * 20) * 0.5, u = usmiech(p), f = 1 - ridge([u[0] * 0.33, u[1], u[2] * 0.4], p[1] > 1.03 ? 17 : 21, 2);
        return -0.009 * smooth(0.35, 0.8, f) + 0.005 * oczy + 0.006 * fbm(p, 11, 2); }, 0.022);
      c.paint(p => { const u = usmiech(p), f = 1 - ridge([u[0] * 0.33, u[1], u[2] * 0.4], p[1] > 1.03 ? 17 : 21, 2); return 0.85 * smooth(0.45, 0.85, f); }, { col: ZGIECIE, gloss: 0.2 });
      c.paint(p => clamp(smooth(0.05, 0.0, Math.min(len(sub(p, OKO)) - 0.1, len(sub(p, OCZKO)) - 0.055)) * 0.7), { col: '#3b2028' }).paint(p => (um(p) < 0.006 ? smooth(0.4, 0.29, p[2]) : 0), { glow: 0.4, col: '#2a0d2e' });
      c.paint(p => smooth(0.12, 0.0, p[2]) * 0.8, { col: SIERSC });
    }, tufts: [
      { count: 70, where: (p, n) => (p[2] < 0.25 && p[1] < 1.17 && p[1] > 0.84 && n[1] > -0.25 ? 1 : 0), length: 0.34, width: 0.028, lay: 0.76, droop: 0.72, flow: p => [p[0] * 3.2, -0.15, -0.1], vary: 0.4, segs: 4, col: ['#120e0d', '#5d5349'], gloss: 0.42, slot: 1, flap: 0.6 },
      { count: 230, where: (p, n) => (p[2] < 0.27 && p[1] < 1.17 ? 1 : p[1] < 0.725 && n[1] < 0 ? 0.6 : 0), length: 0.27, width: 0.0115, lay: 0.74, droop: 0.8, flow: p => [p[0] * 3.2, -0.2, p[1] < 0.75 ? 0.25 : -0.1], vary: 0.6, segs: 2, col: ['#1a1514', '#6d6257'], gloss: 0.42, slot: 1, flap: 0.6 }] },
    { name: '_zeby', res: 0.0096, skin: { gloss: 0.3, slot: 3 }, clay: c => {
      // [x, długość, szerokość]: kołki z desek i szczapy, każdy inny, z dziurami między nimi
      const dol = [[-0.19, 0.04, 0.014], [-0.145, 0.078, 0.02], [-0.098, 0.036, 0.015], [-0.05, 0.088, 0.022], [0.0, 0.045, 0.018], [0.068, 0.095, 0.023], [0.118, 0.04, 0.016], [0.168, 0.07, 0.019]], gora = [[-0.17, 0.06, 0.018], [-0.12, 0.034, 0.014], [-0.074, 0.066, 0.02], [0.036, 0.04, 0.017], [0.096, 0.05, 0.018], [0.143, 0.076, 0.02], [0.193, 0.036, 0.014]];
      const z = (x: number) => 0.342 + 0.152 * Math.sqrt(Math.max(0, 1 - (x / 0.23) ** 2)), y = (x: number) => 0.5 * x * x + 0.09 * x;
      dol.forEach(([x, h, w], i) => klocek(c, x, 0.782 + h * 0.5 + y(x), z(x) + 0.024, true, w, h * 0.62, i)); gora.forEach(([x, h, w], i) => klocek(c, x, 0.868 - h * 0.5 + y(x), z(x) + 0.012, false, w, h * 0.62, i + 3));
    } },
    { name: '_powieki', res: 0.0145, skin: { col: p => lerp(skora(p), rgb('#3b2028'), 0.35), gloss: 0.5, slot: 0 }, clay: c => {
      const pol = (o: V3, r: number, e: number, bone: string) => { const a = (e * Math.PI) / 180, q = new Clay(); q.ball(o, r).keep(plane(o, [0, -Math.cos(a), Math.sin(a)]), { k: 0.004 }); c.form(p => q.dist(p), o, r, { bone, k: 0.001 }); };
      pol(OKO, 0.101, 34, 'lidL'); pol(OCZKO, 0.05, 22, 'lidP');
    } },
    { name: 'lapy', res: 0.0245, skin: { col: p => lerp(rgb(LAPA), rgb('#3d2f2b'), clamp(0.45 + fbm(p, 8, 3) * 1.6)), gloss: 0.38, slot: 0 }, clay: c => c.both((s, x) => {
      const n = s > 0 ? 'L' : 'P';
      c.limb(x([0.27, 1.05, -0.01]), x([0.6, 0.86, -0.1]), 0.062, 0.038, { bone: [`arm${n}`, `fore${n}`] }).ball(x([0.608, 0.862, -0.11]), 0.05, { bone: `fore${n}`, k: 0.03 });
      c.tube([x([0.6, 0.86, -0.1]), x([0.645, 0.64, -0.02]), x([0.655, 0.4, 0.09]), x([0.66, 0.2, 0.2])], [0.036, 0.042, 0.031, 0.027], { k: 0.03 }, [`fore${n}`, `fore${n}`, `fore${n}`, `hand${n}`]);
      c.push(p => 0.005 * (ridge([p[0], p[1] * 0.35, p[2]], 16, 2) - 0.5), 0.012);
      // nogi: krótkie, patykowate, kolana na zewnątrz, długie stopy
      c.limb(x([0.12, 0.44, -0.03]), x([0.25, 0.27, 0.14]), 0.07, 0.042, { bone: [`leg${n}`, `shin${n}`], k: 0.02 }).ball(x([0.255, 0.275, 0.15]), 0.05, { bone: `shin${n}`, k: 0.03 }).limb(x([0.25, 0.27, 0.14]), x([0.2, 0.07, 0.03]), 0.038, 0.03, { bone: [`shin${n}`, `foot${n}`], k: 0.03 }).egg(x([0.215, 0.045, 0.09]), [0.055, 0.04, 0.1], { bone: `foot${n}`, k: 0.03 });
      for (let i = 0; i < 4; i++) { const a = (i - 1.2) * 0.034; c.tube([x([0.215 + a * 0.8, 0.04, 0.16]), x([0.225 + a * 1.2, 0.05, 0.215]), x([0.232 + a * 1.5, 0.014, 0.262])], [0.018, 0.017, 0.012], { bone: `foot${n}`, k: 0.012 }, undefined, 2); }
    }), tufts: [{ count: 130, where: p => (Math.abs(p[0]) > 0.3 && p[1] > 0.38 ? 1 : 0.03), length: 0.19, width: 0.013, lay: 0.6, droop: 0.65, flow: p => [Math.sign(p[0]) * 0.1, -1, -0.3], vary: 0.5, segs: 2, col: ['#1a1514', '#54483e'], gloss: 0.34, slot: 1 }] },
    { name: '_dlonie', res: 0.0165, skin: { col: p => lerp(rgb(LAPA), rgb('#3d3330'), clamp(0.45 + fbm(p, 8, 3) * 1.6)), gloss: 0.38, slot: 0 }, clay: c => c.both((s, x) => {
      const n = s > 0 ? 'L' : 'P';
      c.limb(x([0.658, 0.27, 0.165]), x([0.66, 0.2, 0.2]), 0.027, 0.029, { bone: `hand${n}` }).ball(x([0.688, 0.225, 0.19]), 0.027, { bone: `hand${n}`, k: 0.02 }).egg(x([0.662, 0.16, 0.225]), [0.066, 0.05, 0.05], { bone: `hand${n}`, k: 0.03 });
      PALCE.forEach((f, i) => { const t = i === 4 ? 1.1 : 1; c.limb(x(f[0]), x(f[1]), 0.019 * t, 0.016 * t, { bone: `f${i}a${n}`, k: 0.02 }).ball(x(f[1]), 0.0225 * t, { bone: `f${i}a${n}`, k: 0.012, col: '#7b4f45' }).limb(x(f[1]), x(f[2]), 0.0155 * t, 0.0135 * t, { bone: [`f${i}a${n}`, `f${i}b${n}`], k: 0.01 }).ball(x(f[2]), 0.0185 * t, { bone: `f${i}b${n}`, k: 0.01, col: '#7b4f45' }).limb(x(f[2]), x(lerp(f[2], f[3], 0.6)), 0.0135 * t, 0.011 * t, { bone: `f${i}b${n}`, k: 0.008 }).limb(x(lerp(f[2], f[3], 0.45)), x(add(f[3], [0, -0.005, 0.012])), 0.011 * t, 0.004, { bone: `f${i}b${n}`, col: PAZUR, gloss: 0.7, slot: 4, k: 0.004 }); });
    }) },
    { name: 'worek', res: 0.0365, skin: { col: WOREK, gloss: 0.1, slot: 2 }, clay: c => {
      worek(c); c.torus([-0.055, 1.385, -0.235], 0.075, 0.02, { bone: 'sack', col: SZNUR, k: 0.012 }, [-12, 0, 14]).egg([-0.035, 1.45, -0.22], [0.15, 0.06, 0.13], { bone: 'sack', k: 0.05 }, [-12, 0, 14]);
      c.push(p => 0.022 * smooth(1.38, 1.44, p[1]) * Math.sin(Math.atan2(p[0] + 0.035, p[2] + 0.22) * 9 + p[1] * 14), 0.03).cut(egg([-0.03, 1.53, -0.215], [0.115, 0.075, 0.095]), { col: '#1b130d', glow: 0.12, k: 0.012 });
      for (const l of LL) c.push(p => 0.01 * smooth(0.012, -0.012, l.d(p)), 0.014).paint(p => smooth(0.008, -0.008, l.d(p)), { col: l.col });
      c.paint(p => clamp(fbm(p, 5, 3) * 1.5 + 0.1) * 0.75, { col: '#2f2419' }).paint(p => 0.5 * smooth(0.5, 0.95, Math.max(...LL.map(l => smooth(0.05, 0, Math.abs(l.d(p)))))), { glow: 0.22 });
    } },
    { name: '_szwy', res: 0.0125, skin: { gloss: 0.2, slot: 4 }, clay: c => {
      for (const l of LL.slice(0, 3)) { const r: V3[] = [l.at(-1, -1), l.at(-1, 1), l.at(1, 1), l.at(1, -1), l.at(-1, -1)]; for (let i = 0; i < 4; i++) linia(c, WOR, [r[i], lerp(r[i], r[i + 1], 0.5), r[i + 1]], 4, 0.0075, { col: '#c9a6ff', glow: 0.95, bone: 'sack', gloss: 0 }, 0.004); }
    } },
    { name: '_sciegi', res: 0.0108, skin: { col: '#d8c49a', gloss: 0.15, slot: 2 }, clay: c => {
      for (const l of LL.slice(0, 3)) { const r: V3[] = [l.at(-1, -1), l.at(-1, 1), l.at(1, 1), l.at(1, -1), l.at(-1, -1)]; for (let i = 0; i < 4; i++) sciegi(c, WOR, [r[i], lerp(r[i], r[i + 1], 0.5), r[i + 1]], 3, 0.042, 0.0062, { bone: 'sack' }); }
      sciegi(c, GLOWA, [[0.0, 1.16, 0.4], [-0.006, 1.1, 0.47]], 3, 0.05, 0.006, { bone: 'head' });
      sciegi(c, GLOWA, [[0.215, 0.89, 0.44], [0.25, 0.93, 0.36], [0.25, 0.98, 0.28]], 4, 0.045, 0.006, { bone: 'head' });
      sciegi(c, GLOWA, [[-0.215, 0.89, 0.44], [-0.25, 0.94, 0.34]], 3, 0.045, 0.006, { bone: 'head' });
    } },
    { name: '_graty', res: 0.0138, skin: { gloss: 0.5 }, clay: c => {
      // sznur worka przez pierś
      linia(c, TULOW, [[-0.08, 1.3, -0.1], [-0.17, 1.15, 0.1], [-0.12, 0.92, 0.26], [0.06, 0.74, 0.28], [0.24, 0.58, 0.16], [0.3, 0.52, -0.06]], 14, 0.017, { col: SZNUR, bone: 'chest', gloss: 0.1, slot: 1 }, 0.02);
      // klucz na lewym kołtunie, dziecięcy bucik na prawym, guzik na piersi
      const k = { bone: 'kA3', col: ZELAZO, gloss: 0.6, slot: 4, k: 0.004 }; c.torus([0.215, 0.47, 0.335], 0.03, 0.0085, k, [82, 0, 20]).limb([0.213, 0.44, 0.338], [0.2, 0.315, 0.345], 0.0095, 0.0095, k).box([0.178, 0.335, 0.345], [0.02, 0.007, 0.006], 0.002, k, [0, 0, 6]).box([0.177, 0.358, 0.344], [0.021, 0.008, 0.006], 0.002, k, [0, 0, 6]).limb([0.216, 0.52, 0.3], [0.215, 0.498, 0.335], 0.007, 0.007, { ...k, col: SZNUR });
      const b = { bone: 'kB3', col: '#6b3a2c', gloss: 0.55, slot: 0, k: 0.02 }; c.limb([-0.225, 0.5, 0.3], [-0.235, 0.44, 0.335], 0.006, 0.006, { ...b, col: SZNUR }).limb([-0.235, 0.425, 0.33], [-0.245, 0.345, 0.335], 0.037, 0.036, b).egg([-0.25, 0.325, 0.385], [0.037, 0.034, 0.07], b).box([-0.249, 0.292, 0.365], [0.037, 0.008, 0.08], 0.006, { ...b, col: '#1f1612', k: 0.004 }).cut(limb([-0.232, 0.46, 0.33], [-0.236, 0.41, 0.331], 0.026, 0.024), { col: '#140d0b', k: 0.004 });
      const g = promien(TULOW, [0.02, 0.62, 0.9], [0.0, 0.62, 0], 0.03), m = { bone: 'spine', col: '#8c7f68', gloss: 0.6, slot: 3, k: 0.004 }; c.egg(g, [0.034, 0.034, 0.009], m).torus(g, 0.03, 0.007, m, [90, 0, 0]); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) c.cut(limb(add(g, [u * 0.009, v * 0.009, -0.03]), add(g, [u * 0.009, v * 0.009, 0.03]), 0.0048, 0.0048), { col: '#0d0908', k: 0.001 });
    } },
  ],
};
void box; void norm; void rzut; void krzywa; void L;
