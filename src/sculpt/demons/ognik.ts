import { Clay, add, clamp, egg, fbm, len, lerp, limb, mul, noise, rand, rgb, smooth, sub, type Bone, type Sculpt, type V3 } from '../clay.ts';
import { blona, krzywa, promien } from './buo/dluto.ts';

/**
 * Błędny Ognik: kościste coś z sadzy i popiołu, trzyma się kupy tylko dzięki żarowi w żebrach. Głowa to pusta, pęknięta lampa z brzozowej kory z ułamanym kabłąkiem: oczy są sękami.
 * Rodzaje materiału (slot): 0 zwęglona kość, 1 brzozowa kora, 4 gałązki, 2 spalona szmata, 3 dym i żar.
 */
const WEGIEL = '#171413', POPIOL = '#8d857c', GALAZ = '#33251f', BRZOZA = '#d9d0c0', BRUD = '#8f8474', LUB = '#8a5a35', SEK = '#14100e', SRODEK = '#7a4218', SZMATA = '#1a1615';
const st = ['L', 'P'] as const, zn = (s: 'L' | 'P') => (s === 'L' ? 1 : -1);
const LAMPA: V3 = [0, 1.42, 0.01];
/** Rulon kory: wąski u dołu, najszerszy na wysokości oczu, u góry rozdarty. */
const promienR = (y: number) => 0.058 + 0.072 * smooth(1.215, 1.34, y) + 0.018 * smooth(1.32, 1.46, y) - 0.012 * smooth(1.5, 1.66, y);
const rulon = (o: number) => (p: V3) => Math.max((Math.hypot(p[0], (p[2] - 0.01) / 0.94) - promienR(p[1]) - o) * 0.86, 1.235 - o - p[1], p[1] - 1.7);
const OKO: V3 = [0.062, 1.452, 0.132], OCZKO: V3 = [-0.06, 1.44, 0.132], USTA: V3 = [0.004, 1.335, 0.13];

const wegiel = (p: V3, n?: V3): V3 => { const q = fbm(p, 13, 3); return lerp(rgb(WEGIEL), rgb(POPIOL), clamp(0.02 + q * 0.95 + (n ? n[1] * 0.35 : 0)) * 0.6); };
const galaz = (p: V3): V3 => lerp(rgb(GALAZ), rgb('#5c4a3f'), clamp(0.4 + fbm(p, 21, 2) * 1.6));
const brzoza = (p: V3): V3 => lerp(lerp(rgb(BRZOZA), rgb(BRUD), clamp(0.25 + fbm([p[0], p[1] * 2.2, p[2]], 9, 3) * 1.5)), rgb('#2b2522'), smooth(1.33, 1.235, p[1]) * 0.8);

const PALCE: V3[][] = [ // dłoń zwisa: nasada, kłykieć, staw, czubek; palce za długie i cienkie jak gałązki
  [[0.375, 0.6, 0.1], [0.345, 0.53, 0.14], [0.325, 0.44, 0.165], [0.32, 0.36, 0.15]],
  [[0.395, 0.592, 0.105], [0.392, 0.505, 0.145], [0.39, 0.405, 0.165], [0.392, 0.315, 0.14]],
  [[0.415, 0.594, 0.1], [0.432, 0.515, 0.135], [0.445, 0.425, 0.15], [0.45, 0.345, 0.125]],
  [[0.43, 0.605, 0.09], [0.47, 0.54, 0.115], [0.498, 0.465, 0.125], [0.51, 0.395, 0.105]],
  [[0.368, 0.635, 0.095], [0.32, 0.605, 0.14], [0.29, 0.555, 0.17], [0.272, 0.505, 0.175]],
];
const reka = (s: 'L' | 'P'): Bone[] => { const k = zn(s), at = (p: V3): V3 => [p[0] * k, p[1], p[2]]; return [
  { name: `arm${s}`, at: at([0.165, 1.085, -0.045]), parent: 'chest' }, { name: `fore${s}`, at: at([0.305, 0.875, -0.1]), parent: `arm${s}` }, { name: `hand${s}`, at: at([0.395, 0.66, 0.07]), parent: `fore${s}` },
  ...PALCE.flatMap((f, i) => [{ name: `f${i}a${s}`, at: at(f[0]), parent: `hand${s}` }, { name: `f${i}b${s}`, at: at(f[1]), parent: `f${i}a${s}` }]),
]; };
const OGON: V3[] = [[0, 0.66, -0.02], [0.012, 0.5, -0.05], [0.05, 0.33, -0.09], [0.045, 0.14, -0.075], [-0.03, -0.04, -0.02], [-0.1, -0.22, 0.04]];
const SZMATY: Record<string, V3[]> = { sA: [[0.17, 1.1, -0.06], [0.235, 0.94, -0.11], [0.26, 0.74, -0.15]], sB: [[-0.17, 1.1, -0.06], [-0.24, 0.92, -0.1], [-0.25, 0.7, -0.14]], sC: [[0.03, 1.12, -0.12], [0.05, 0.9, -0.2], [0.06, 0.64, -0.24]] };

/** Popękana skorupa: zygzak po powierzchni lampy, wycinany na wylot. */
const pekniecie = (c: Clay, na: Clay, a: V3, b: V3, n: number, r: number, s: number) => { const k = krzywa([a, b], n).map((p, i) => { const y = p[1] + (noise(s, i * 1.7, 9) - 0.5) * 0.05; return promien(na, [p[0] * 2.4 + (noise(s, i * 1.7, 0) - 0.5) * 0.09, y, p[2] * 2.4], [0, y, 0.01]); }); for (let i = 0; i < n; i++) { const w = r * (1 - (0.6 * i) / n); for (const e of [-0.08, 0.1]) c.cut(limb(lerp(k[i], [0, k[i][1], 0.01], e), lerp(k[i + 1], [0, k[i + 1][1], 0.01], e), w, w * 0.85), { col: LUB, glow: 0.28, k: 0.004 }); } };

export const sculpt: Sculpt = {
  id: 'ognik',
  bones: [
    { name: 'root', at: [0, 0, 0] }, { name: 'hips', at: [0, 0.68, -0.02], parent: 'root' }, { name: 'spine', at: [0, 0.8, -0.07], parent: 'hips' }, { name: 'chest', at: [0, 0.94, -0.08], parent: 'spine' }, { name: 'rdzen', at: [0, 0.965, 0.015], parent: 'chest' }, { name: 'zebL', at: [0.03, 0.96, -0.09], parent: 'chest' }, { name: 'zebP', at: [-0.03, 0.96, -0.09], parent: 'chest' },
    { name: 'neck', at: [0, 1.12, -0.05], parent: 'chest' }, { name: 'head', at: [0, 1.22, -0.01], parent: 'neck' }, { name: 'jaw', at: [0, 1.335, -0.05], parent: 'head' }, { name: 'luska1', at: [0.08, 1.55, 0.09], parent: 'head' }, { name: 'luska2', at: [-0.1, 1.54, 0.07], parent: 'head' }, { name: 'luska3', at: [0.02, 1.54, -0.12], parent: 'head' }, { name: 'kablak', at: [-0.13, 1.56, 0], parent: 'head' },
    ...st.flatMap(reka), ...OGON.slice(0, 5).map((at, i) => ({ name: `og${i}`, at, parent: i ? `og${i - 1}` : 'hips' })), ...Object.entries(SZMATY).flatMap(([n, q]) => q.slice(0, 2).map((at, i) => ({ name: `${n}${i + 1}`, at, parent: i ? `${n}1` : 'chest' }))),
  ],
  parts: [
    { name: '_kosci', res: 0.0118, skin: { col: p => wegiel(p), gloss: 0.2, slot: 0 }, clay: c => {
      // kręgosłup z osobnych kręgów, miednica, obojczyki, łopatki
      const kr: [V3, string][] = [[[0, 0.68, -0.03], 'hips'], [[0, 0.735, -0.055], 'hips'], [[0, 0.79, -0.075], 'spine'], [[0, 0.845, -0.09], 'spine'], [[0, 0.9, -0.1], 'chest'], [[0, 0.955, -0.105], 'chest'], [[0, 1.01, -0.1], 'chest'], [[0, 1.06, -0.085], 'chest'], [[0, 1.11, -0.06], 'neck'], [[0, 1.155, -0.035], 'neck'], [[0, 1.2, -0.015], 'head']];
      kr.forEach(([p, bone], i) => { c.egg(p, [0.03, 0.02, 0.026], { bone, k: 0.012 }).limb(p, add(p, [0, -0.006, -0.042 + (i > 7 ? 0.015 : 0)]), 0.012, 0.007, { bone, k: 0.01 }); if (i) c.limb(kr[i - 1][0], p, 0.0145, 0.0145, { bone: [kr[i - 1][1], bone], k: 0.008 }); });
      c.both((_s, x) => { c.tube([x([0.012, 0.69, -0.04]), x([0.075, 0.735, -0.03]), x([0.105, 0.7, 0.025]), x([0.07, 0.65, 0.05]), x([0.02, 0.645, 0.03])], [0.016, 0.022, 0.018, 0.015, 0.012], { bone: 'hips', k: 0.012 }, undefined, 3); c.egg(x([0.06, 0.7, -0.02]), [0.04, 0.036, 0.011], { bone: 'hips', k: 0.012 }, [20, x([24, 0, 0])[0], 0]); });
      c.both((_s, x) => { c.tube([x([0.02, 1.075, 0.045]), x([0.08, 1.1, 0.03]), x([0.165, 1.092, -0.04])], [0.012, 0.0115, 0.017], { bone: 'chest', k: 0.012 }, undefined, 3); c.egg(x([0.095, 1.015, -0.115]), [0.052, 0.07, 0.0115], { bone: 'chest', k: 0.012 }, [6, x([-16, 0, 0])[0], x([14, 0, 0])[0]]); });
      // żebra otwierają się jak drzwiczki paleniska
      c.both((s, x) => { const W = [0.098, 0.13, 0.146, 0.142, 0.118]; for (let i = 0; i < 5; i++) { const y = 1.062 - i * 0.063, w = W[i], z = `zeb${s > 0 ? 'L' : 'P'}`, prz = 0.034 + (i % 3 === 1 ? 0.03 : 0) + i * 0.009; c.tube([x([0.015, y + 0.012, -0.1]), x([w * 0.75, y + 0.024, -0.088]), x([w, y - 0.005, 0]), x([w * 0.8, y - 0.038, 0.09]), x([prz, y - 0.06, 0.12])], [0.0095, 0.0115, 0.0108, 0.0098, 0.0055], { k: 0.005 }, ['chest', z, z, z, z], 3); } });
      c.push(p => 0.004 * fbm(p, 34, 2), 0.01).paint(p => smooth(0.128, 0.09, len(sub(p, [0, 0.965, 0.02]))) * 0.8, { glow: 0.07, col: '#3a1a0c' });
      // kość ogonowa rozsypuje się na osobne kręgi zawieszone w żarze
      const o = krzywa(OGON, 9); for (let i = 1; i < 9; i++) { const R = 0.03 * (1 - i * 0.085), bone = `og${Math.min(4, Math.floor((i / 9) * 5))}`; c.egg(o[i], [R, R * 0.62, R * 0.9], { bone, k: 0.003 }, [i * 23, i * 41, (i % 3 - 1) * 22]).limb(o[i], add(o[i], [0, -0.004, -R * 1.7]), R * 0.38, R * 0.2, { bone, k: 0.008 }); }
    } },
    { name: '_rece', res: 0.0112, skin: { col: p => wegiel(p), gloss: 0.2, slot: 0 }, clay: c => c.both((s, x) => {
      const n = s > 0 ? 'L' : 'P'; c.limb(x([0.165, 1.085, -0.045]), x([0.305, 0.875, -0.1]), 0.0235, 0.015, { bone: [`arm${n}`, `fore${n}`] }).ball(x([0.167, 1.088, -0.045]), 0.032, { bone: `arm${n}`, k: 0.018 }).ball(x([0.308, 0.873, -0.106]), 0.0245, { bone: `fore${n}`, k: 0.014 });
      c.tube([x([0.303, 0.87, -0.095]), x([0.362, 0.77, 0.005]), x([0.393, 0.665, 0.066])], [0.0135, 0.0125, 0.0115], { k: 0.012 }, [`fore${n}`, `fore${n}`, `hand${n}`], 3).tube([x([0.316, 0.865, -0.11]), x([0.385, 0.765, -0.01]), x([0.41, 0.668, 0.062])], [0.0115, 0.0105, 0.0105], { k: 0.008 }, [`fore${n}`, `fore${n}`, `hand${n}`], 3);
      c.egg(x([0.402, 0.628, 0.087]), [0.034, 0.036, 0.018], { bone: `hand${n}`, k: 0.014 });
      PALCE.forEach((f, i) => { const k = { k: 0.008 }; c.limb(x(f[0]), x(f[1]), 0.0112, 0.0098, { ...k, bone: `f${i}a${n}` }).ball(x(f[1]), 0.0145, { ...k, bone: `f${i}a${n}` }).limb(x(f[1]), x(f[2]), 0.0095, 0.0088, { ...k, bone: [`f${i}a${n}`, `f${i}b${n}`] }).ball(x(f[2]), 0.0125, { ...k, bone: `f${i}b${n}` }).limb(x(f[2]), x(f[3]), 0.0088, 0.0045, { ...k, bone: `f${i}b${n}` }); });
      c.push(p => 0.004 * fbm(p, 40, 2), 0.008).paint(p => Math.max(...PALCE.map(f => smooth(0.075, 0.0, len(sub(p, x(f[3])))))), { glow: 0.9, col: '#7a3410' });
    }) },
    { name: '_lampa', res: 0.0108, skin: { col: brzoza, gloss: 0.16, slot: 1, bone: 'head' }, clay: c => {
      const J = new Clay(); J.form(rulon(0), LAMPA, 0.3);
      c.form(rulon(0), LAMPA, 0.3).push(p => { const g = Math.atan2(p[0], p[2]); return 0.006 * (noise(g * 1.6 + 9, p[1] * 26, 1) - 0.5) + 0.009 * fbm([p[0], p[1] * 0.6, p[2]], 10, 2); }, 0.02);
      // sęki: brwi jak na brzozie, obwódki oczu i ust
      c.torus([OKO[0], OKO[1], 0.122], 0.047, 0.013, { k: 0.022 }, [84, 0, -24]).torus([OCZKO[0], OCZKO[1], 0.122], 0.042, 0.013, { k: 0.022 }, [84, 0, 24]).torus([USTA[0], USTA[1], 0.128], 0.03, 0.011, { k: 0.018 }, [92, 0, 0]);
      // zadziory odchodzącej kory
      const zad = (g: number, y: number, h: number, w: number, bone: string) => { const R = promienR(y), a: V3 = [Math.sin(g) * R, y, Math.cos(g) * R], b: V3 = [Math.sin(g + w) * (R + 0.012), y + h * 0.15, Math.cos(g + w) * (R + 0.012)], e: V3 = [Math.sin(g + w * 1.5) * (R + 0.055), y + h, Math.cos(g + w * 1.5) * (R + 0.055)]; c.form(blona(a, b, e, 0.0068), b, 0.12, { bone, k: 0.012, col: LUB }); };
      zad(0.75, 1.56, 0.06, 0.32, 'luska1'); zad(-0.9, 1.57, 0.075, -0.3, 'luska2'); zad(2.6, 1.56, 0.07, 0.35, 'luska3'); zad(1.35, 1.38, -0.05, 0.3, 'head'); zad(-1.5, 1.45, 0.05, -0.28, 'head'); zad(-0.55, 1.27, -0.045, -0.35, 'jaw');
      c.paint(p => smooth(1.343, 1.327, p[1] + 0.32 * Math.abs(p[0]) - 0.02), { bone: 'jaw' });
      // środek: pusto, żar osiada na ściankach
      c.cut(p => rulon(-0.0195)(p), { col: SRODEK, glow: 0.2, k: 0.004 });
      c.cut(egg(OKO, [0.036, 0.031, 0.07], [0, 24, -12]), { col: SEK, k: 0.005 }).cut(egg(OCZKO, [0.032, 0.021, 0.07], [0, -24, 16]), { col: SEK, k: 0.005 }).cut(egg(USTA, [0.017, 0.025, 0.06]), { col: SEK, k: 0.005 });
      // zawias żuchwy opada na boki, jedno długie pęknięcie idzie przez oko do czubka
      for (const e of [1, -1]) pekniecie(c, J, [0.095 * e, 1.318, 0.09], [0.12 * e, 1.3, -0.06], 4, 0.0082, 40 + e * 3);
      pekniecie(c, J, [0.07, 1.47, 0.12], [0.045, 1.6, 0.12], 4, 0.0105, 3); pekniecie(c, J, [-0.075, 1.425, 0.115], [-0.12, 1.36, 0.06], 3, 0.008, 8); pekniecie(c, J, [-0.13, 1.5, 0.03], [-0.13, 1.6, -0.03], 3, 0.009, 14); pekniecie(c, J, [0.12, 1.42, 0.06], [0.145, 1.36, -0.05], 3, 0.008, 25);
      c.cut(p => { const g = Math.atan2(p[0], p[2]); return 1.59 - p[1] + 0.045 * Math.cos(g - 0.35) + 0.04 * (noise(g * 2.3 + 4, 2, 0) - 0.5) + 0.035 * (noise(g * 7, 5, 0) - 0.5); }, { k: 0.004, col: LUB });
      c.paint(p => smooth(-0.005, -0.017, J.dist(p)), { glow: 0.2, col: SRODEK });
    }, tufts: [
      { count: 40, where: (p, n) => (p[1] < 1.262 && n[1] < 0.3 ? 1 : 0), length: 0.12, width: 0.0058, lay: 0.6, droop: 0.8, flow: p => [p[0] * 2, -1, p[2]], vary: 0.7, segs: 4, col: ['#2a211b', '#59493a'], gloss: 0.1, slot: 4, flap: 0.5 },
    ] },
    { name: '_kablak', res: 0.012, skin: { col: galaz, gloss: 0.2, slot: 4 }, clay: c => {
      c.tube([[-0.12, 1.5, 0.0], [-0.165, 1.6, 0.005], [-0.135, 1.7, 0.0], [-0.035, 1.755, -0.01], [0.06, 1.73, -0.01], [0.1, 1.675, 0.0]], [0.0145, 0.0135, 0.012, 0.0112, 0.0095, 0.005], { k: 0.01 }, ['head', 'kablak', 'kablak', 'kablak', 'kablak', 'kablak'], 4); c.tube([[-0.155, 1.65, 0.0], [-0.19, 1.7, 0.02], [-0.205, 1.76, 0.015]], [0.009, 0.0072, 0.0035], { k: 0.01, bone: 'kablak' }, undefined, 3).tube([[-0.03, 1.755, -0.01], [-0.01, 1.8, 0.01], [0.02, 1.825, 0.01]], [0.0085, 0.007, 0.0035], { k: 0.01, bone: 'kablak' }, undefined, 3).limb([0.13, 1.52, 0], [0.142, 1.6, 0.0], 0.014, 0.005, { bone: 'head', k: 0.004 });
      c.push(p => 0.004 * fbm(p, 42, 2), 0.01).paint(p => smooth(0.045, 0.0, len(sub(p, [0.1, 1.675, 0]))), { glow: 0.8, col: '#7a3410' });
    } },
    { name: '_szmaty', res: 0.0165, skin: { col: p => lerp(rgb(SZMATA), rgb('#4a433d'), clamp(0.3 + fbm(p, 12, 2) * 1.5)), gloss: 0.08, slot: 2, flap: 0.55, wisp: 0.25 }, clay: c => {
      const r = rand(3); for (const [n, q] of Object.entries(SZMATY)) for (let i = 0; i < 3; i++) { const o: V3 = n === 'sC' ? [(i - 1) * 0.07, 0, 0] : [(i - 1) * 0.02 * zn(n === 'sA' ? 'L' : 'P'), 0, (i - 1) * 0.055], w: V3 = n === 'sC' ? [0.042, 0, 0] : [0.012, 0, 0.038], k = add(q[2], add(mul(o, 1.5), [0, (r() - 0.6) * 0.26, 0])), m = add(q[1], mul(o, 1.2)), a = add(q[0], o); c.form(blona(add(a, w), sub(a, w), add(m, w), 0.0085), m, 0.24, { bone: n + '1', k: 0.01 }).form(blona(sub(a, w), add(m, w), sub(m, w), 0.0085), m, 0.24, { bone: n + '1', k: 0.01 }).form(blona(add(m, w), sub(m, w), k, 0.0085), m, 0.26, { bone: n + '2', k: 0.01 }); }
      c.push(p => 0.006 * fbm(p, 16, 2), 0.01).paint(p => smooth(0.95, 0.68, p[1]) * smooth(0.45, 0.7, noise(p[0] * 30, p[1] * 22, p[2] * 30)), { glow: 0.55, col: '#5a2309' });
    } },
    { name: '_smuga', res: 0.024, skin: { col: '#3a2a20', slot: 3, wisp: 1 }, clay: c => { c.tube(OGON, [0.045, 0.075, 0.085, 0.07, 0.046, 0.01], { k: 0.04 }, ['hips', 'og0', 'og1', 'og2', 'og3', 'og4'], 5).push(p => 0.012 * fbm([p[0], p[1] * 0.6, p[2]], 13, 2), 0.03); } },
  ],
};
