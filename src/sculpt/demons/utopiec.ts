import { Clay, add, ball, clamp, egg, fbm, len, lerp, limb, mul, noise, norm, rand, rgb, ridge, smooth, sub, type Bone, type Sculpt, type V3 } from '../clay.ts';
import { blona, krzywa, promien } from './buo/dluto.ts';

/**
 * Utopiec: topielec z zasypanego stawu. Chudy, z brzuchem jak bęben, w resztkach płóciennej koszuli, od kolan w dół jest już tylko wodą.
 * Rodzaje materiału (slot): 0 skóra, 1 włosy, 2 płótno, 3 woda, 4 kamień i muszle.
 */
const SKORA = '#8ba79d', CIEN = '#43615b', NALOT = '#566b3f', ZYLA = '#2f5a55', PALUCHY = '#34473f', WLOS = '#161f19', WLOS2 = '#3f4f33', PLOTNO = '#a7b0aa', PLESN = '#46503a', SUKNO = '#2a302e', WODA = '#123a35', SZNUR = '#7d7253', KAMIEN = '#5f625c', RZESA = '#74853c';
const st = ['L', 'P'] as const, zn = (s: 'L' | 'P') => (s === 'L' ? 1 : -1);
const OKO: V3 = [0.118, 1.868, 0.15], OCZKO: V3 = [-0.124, 1.878, 0.142];
/** Sumiaste wąsy: jak u suma, po jednym długim pasmie z każdej strony. */
const WAS: V3[] = [[0.03, 1.796, 0.215], [0.085, 1.77, 0.235], [0.115, 1.66, 0.245], [0.1, 1.52, 0.235], [0.118, 1.4, 0.25]];

// ------------------------------------------------------------ bryły
const tulow = (c: Clay, o = 0) => { // o: o ile napompować (na koszulę)
  c.egg([0, 1.0, -0.01], [0.15 + o, 0.13 + o, 0.115 + o], { bone: 'hips' }).egg([0, 1.13, 0.065], [0.19 + o, 0.195 + o, 0.185 + o], { bone: 'spine', k: 0.09 }).egg([0, 1.44, -0.04], [0.165 + o, 0.21 + o, 0.115 + o], { bone: 'chest', k: 0.1 });
  c.both((_s, x) => c.ball(x([0.165, 1.575, -0.045]), 0.062 + o, { bone: 'chest', k: 0.09 }));
};
const TULOW = new Clay(); tulow(TULOW);
const glowa = (c: Clay) => {
  c.egg([0, 1.905, 0.025], [0.15, 0.155, 0.16], { bone: 'head' }).egg([0, 1.812, 0.09], [0.148, 0.095, 0.125], { bone: 'head', k: 0.07 }).egg([0, 1.732, 0.082], [0.128, 0.058, 0.118], { bone: 'jaw', k: 0.045 });
};
const GLOWA = new Clay(); glowa(GLOWA);

// ------------------------------------------------------------ dłoń z błoną: palce rozstawione w wachlarz, wiszą w dół
const PALCE: V3[][] = [
  [[0.315, 0.735, 0.085], [0.262, 0.655, 0.115], [0.228, 0.575, 0.125], [0.212, 0.52, 0.115]],
  [[0.338, 0.725, 0.09], [0.32, 0.625, 0.125], [0.31, 0.53, 0.135], [0.306, 0.465, 0.12]],
  [[0.362, 0.727, 0.085], [0.38, 0.63, 0.115], [0.394, 0.54, 0.125], [0.402, 0.478, 0.11]],
  [[0.382, 0.742, 0.075], [0.432, 0.665, 0.095], [0.464, 0.595, 0.1], [0.48, 0.545, 0.088]],
  [[0.3, 0.785, 0.08], [0.236, 0.745, 0.12], [0.196, 0.7, 0.14], [0.176, 0.66, 0.14]],
];
const reka = (s: 'L' | 'P'): Bone[] => { const k = zn(s), at = (p: V3): V3 => [p[0] * k, p[1], p[2]]; return [
  { name: `arm${s}`, at: at([0.185, 1.575, -0.045]), parent: 'chest' }, { name: `fore${s}`, at: at([0.285, 1.215, -0.07]), parent: `arm${s}` }, { name: `hand${s}`, at: at([0.34, 0.815, 0.055]), parent: `fore${s}` },
  ...PALCE.flatMap((f, i) => [{ name: `f${i}a${s}`, at: at(f[0]), parent: `hand${s}` }, { name: `f${i}b${s}`, at: at(f[1]), parent: `f${i}a${s}` }]),
]; };

/** Pasma włosów: nasada na czubku, dalej po głowie i w dół. hA i hB zasłaniają lewą połowę twarzy. */
const PASMA: Record<string, { p: V3[]; w: number; n: number }> = {
  hA: { p: [[0.03, 2.045, 0.06], [0.082, 1.95, 0.215], [0.098, 1.79, 0.262], [0.112, 1.58, 0.225], [0.105, 1.33, 0.265]], w: 0.05, n: 4 },
  hB: { p: [[0.05, 2.04, 0.02], [0.152, 1.93, 0.13], [0.178, 1.75, 0.17], [0.178, 1.52, 0.12], [0.185, 1.25, 0.14]], w: 0.045, n: 4 },
  hC: { p: [[-0.06, 2.035, -0.01], [-0.158, 1.95, 0.05], [-0.186, 1.76, 0.05], [-0.175, 1.52, 0.05], [-0.19, 1.24, 0.07]], w: 0.05, n: 4 },
  hD: { p: [[0.0, 2.05, -0.03], [0.02, 1.94, -0.155], [0.02, 1.7, -0.19], [0.02, 1.4, -0.2], [0.0, 1.08, -0.18]], w: 0.13, n: 5 },
  hE: { p: [[-0.05, 2.03, -0.03], [-0.15, 1.96, 0.01], [-0.19, 1.8, -0.03], [-0.185, 1.6, -0.05], [-0.2, 1.38, -0.04]], w: 0.045, n: 3 },
};
const skora = (p: V3): V3 => { const n = fbm(p, 6, 3), v = ridge([p[0] + 0.03 * n, p[1], p[2]], 9, 2); let c = lerp(rgb(SKORA), rgb(CIEN), clamp(0.28 + n * 1.3)); c = lerp(c, rgb(NALOT), clamp(smooth(0.05, 0.5, fbm([p[0] + 3, p[1], p[2]], 5, 3)) * 0.75)); return lerp(c, rgb(ZYLA), smooth(0.9, 0.985, v) * 0.6); };
const wlos = (p: V3, s = 0): V3 => lerp(rgb(WLOS), rgb(WLOS2), smooth(0.4, 0.85, noise(p[0] * 40 + s, p[1] * 4, p[2] * 40)));

export const sculpt: Sculpt = {
  id: 'utopiec',
  bones: [
    { name: 'root', at: [0, 0, 0] }, { name: 'woda1', at: [0, 0.06, 0], parent: 'root' }, { name: 'woda2', at: [0, 0.3, 0], parent: 'woda1' }, { name: 'woda3', at: [0, 0.52, 0], parent: 'woda2' },
    { name: 'hips', at: [0, 0.98, 0], parent: 'root' }, { name: 'spine', at: [0, 1.12, -0.03], parent: 'hips' }, { name: 'brzuch', at: [0, 1.12, 0.06], parent: 'spine' }, { name: 'chest', at: [0, 1.34, -0.05], parent: 'spine' }, { name: 'neck', at: [0, 1.62, -0.04], parent: 'chest' }, { name: 'head', at: [0, 1.76, 0.02], parent: 'neck' }, { name: 'jaw', at: [0, 1.785, 0.05], parent: 'head' },
    { name: 'okoL', at: OKO, parent: 'head' }, { name: 'okoP', at: OCZKO, parent: 'head' }, { name: 'lidL', at: OKO, parent: 'okoL' }, { name: 'lidP', at: OCZKO, parent: 'okoP' },
    ...st.flatMap(reka), ...st.map(s => ({ name: `leg${s}`, at: [0.085 * zn(s), 0.95, 0] as V3, parent: 'hips' })), ...st.map(s => ({ name: `shin${s}`, at: [0.095 * zn(s), 0.56, 0.05] as V3, parent: `leg${s}` })),
    ...Object.entries(PASMA).flatMap(([n, q]) => q.p.slice(0, 4).map((at, i) => ({ name: `${n}${i + 1}`, at, parent: i ? `${n}${i}` : 'head' }))),
    ...st.flatMap(s => WAS.slice(0, 4).map((p, i) => ({ name: `was${s}${i}`, at: [p[0] * zn(s), p[1], p[2]] as V3, parent: i ? `was${s}${i - 1}` : 'head' }))),
    { name: 'pola1', at: [0.1, 1.2, 0.12], parent: 'chest' }, { name: 'pola2', at: [-0.12, 1.2, 0.12], parent: 'chest' }, { name: 'polaT', at: [0, 1.2, -0.13], parent: 'chest' },
    { name: 'sznur1', at: [0.16, 0.24, 0.12], parent: 'woda2' }, { name: 'sznur2', at: [0.29, 0.17, 0.2], parent: 'sznur1' }, { name: 'kamien', at: [0.4, 0.13, 0.25], parent: 'sznur2' },
  ],
  eyes: [{ bone: 'okoL', at: OKO, r: 0.05, iris: '#7db3a0', white: '#87998b', pupil: 'round', glow: 0.3, irisSize: 0.74, dir: [0.5, 0, 0.86] }, { bone: 'okoP', at: OCZKO, r: 0.054, iris: '#7db3a0', white: '#87998b', pupil: 'round', glow: 0.4, irisSize: 0.74, dir: [-0.5, 0, 0.86] }],
  parts: [
    { name: 'cialo', res: 0.0212, skin: { col: skora, gloss: 0.72, slot: 0 }, clay: c => {
      tulow(c); c.egg([0, 1.13, 0.09], [0.17, 0.165, 0.165], { bone: 'brzuch', k: 0.09 });
      // szyja wysunięta do przodu, ścięgna, obojczyki
      c.limb([0, 1.58, -0.05], [0, 1.77, 0.03], 0.058, 0.05, { bone: ['chest', 'head'], k: 0.07 }); c.both((_s, x) => c.limb(x([0.02, 1.585, 0.045]), x([0.05, 1.77, 0.06]), 0.014, 0.012, { bone: ['chest', 'head'], k: 0.025 }).limb(x([0.018, 1.585, 0.05]), x([0.165, 1.61, 0.0]), 0.017, 0.015, { bone: 'chest', k: 0.03 }));
      c.both((s, x) => { const n = s > 0 ? 'L' : 'P';
        c.limb(x([0.175, 1.58, -0.045]), x([0.285, 1.215, -0.07]), 0.047, 0.031, { bone: [`arm${n}`, `fore${n}`], k: 0.05 }).ball(x([0.289, 1.212, -0.082]), 0.038, { bone: `fore${n}`, k: 0.03 }).tube([x([0.285, 1.215, -0.07]), x([0.315, 1.06, -0.035]), x([0.34, 0.815, 0.055])], [0.031, 0.037, 0.022], { k: 0.03 }, [`fore${n}`, `fore${n}`, `hand${n}`], 3); });
      // żebra, pępek, napięta skóra
      c.push(p => { const zeb = p[1] > 1.24 && p[1] < 1.56 ? 0.009 * Math.sin((p[1] + 0.35 * Math.abs(p[0])) * 88) * smooth(1.24, 1.31, p[1]) * smooth(1.57, 1.5, p[1]) * smooth(0.02, 0.07, Math.abs(p[0])) * smooth(0.24, 0.17, Math.abs(p[0])) : 0; return zeb - 0.014 * Math.exp(-((len([p[0], p[1] - 1.09, 0]) / 0.018) ** 2)) * smooth(0.1, 0.2, p[2]) + 0.004 * fbm(p, 14, 2); }, 0.015);
      c.paint(p => smooth(0.05, 0.0, Math.abs(len([p[0], p[1] - 1.09, p[2] - 0.25]) - 0.02)) * 0.5, { col: ZYLA }).paint(p => smooth(0.93, 0.99, ridge([p[0] * 1.1, p[1], p[2]], 7.5, 2)) * smooth(1.3, 1.15, p[1]) * smooth(0.05, 0.14, p[2]), { glow: 0.28 });
    }, tufts: [{ count: 60, where: (p, n) => (n[1] > 0.1 && p[1] > 1.5 && Math.abs(p[0]) > 0.06 ? 1 : p[1] < 1.12 && p[2] > 0.1 ? 0.25 : 0), length: 0.03, width: 0.013, lay: 0.96, flow: () => [0.4, -0.8, 0.3], vary: 0.7, segs: 2, shape: 'leaf', col: [RZESA, '#9aa85a'], gloss: 0.8, slot: 4 }] },
    { name: '_glowa', res: 0.0132, skin: { col: skora, gloss: 0.78, slot: 0 }, clay: c => {
      glowa(c);
      // zapadnięte policzki, łuki nad oczami, płaski nos jak u ryby
      c.both((_s, x) => c.push(p => -0.02 * Math.exp(-((len(sub(p, x([0.105, 1.79, 0.13]))) / 0.04) ** 2)), 0.02));
      c.torus(OKO, 0.05, 0.017, { bone: 'head', k: 0.03 }, [80, 0, -34]).torus(OCZKO, 0.054, 0.018, { bone: 'head', k: 0.03 }, [80, 0, 34]); c.both((_s, x) => c.tube([x([0.03, 1.915, 0.19]), x([0.1, 1.945, 0.165]), x([0.155, 1.9, 0.09])], [0.012, 0.02, 0.012], { bone: 'head', k: 0.03 }));
      c.limb([0, 1.92, 0.18], [0, 1.835, 0.225], 0.018, 0.02, { bone: 'head', k: 0.04 }); c.both((_s, x) => c.cut(limb(x([0.009, 1.838, 0.25]), x([0.017, 1.822, 0.235]), 0.007, 0.004), { col: '#1b2a26', k: 0.006 }));
      // szerokie, opuszczone usta
      const um = (p: V3) => egg([0, 1.772, 0.2], [0.122, 0.013, 0.13])([p[0], p[1] + 2.6 * p[0] * p[0], p[2]]); c.push(p => 0.011 * Math.exp(-(((um(p) - 0.004) / 0.011) ** 2)) * smooth(0.12, 0.16, p[2]), 0.014).paint(p => smooth(0.02, 0.006, um(p)) * smooth(0.12, 0.16, p[2]), { col: '#4d5f63' }).cut(um, { col: '#0a1614', gloss: 0.9, k: 0.008 }).paint(p => (um(p) < 0.003 ? smooth(0.13, 0.05, p[2]) : 0), { glow: 0.25 });
      // skrzela na szyi i żuchwie
      c.both((_s, x) => { for (let i = 0; i < 3; i++) c.cut(limb(x([0.082 - i * 0.004, 1.745 - i * 0.024, 0.075 - i * 0.012]), x([0.1 - i * 0.012, 1.715 - i * 0.024, 0.02 - i * 0.012]), 0.008, 0.006), { col: '#5d3f41', glow: 0.35, k: 0.008 }); });
      c.cut(ball(OKO, 0.0505), { col: '#1a2824', k: 0.008 }).cut(ball(OCZKO, 0.0545), { col: '#1a2824', k: 0.008 }).push(p => 0.0035 * fbm(p, 22, 2) - 0.003 * smooth(0.7, 0.95, ridge([p[0], p[1] * 1.6, p[2]], 17, 2)), 0.01).paint(p => clamp(smooth(0.045, 0, Math.min(len(sub(p, OKO)) - 0.05, len(sub(p, OCZKO)) - 0.054))) * 0.75, { col: '#42525a' });
    }, tufts: [{ count: 26, where: (p, n) => (p[1] < 1.72 && n[1] < 0.2 && p[2] > 0.05 ? 1 : 0), length: 0.11, width: 0.007, lay: 0.6, droop: 0.9, flow: () => [0, -1, 0.1], vary: 0.6, segs: 3, col: [WLOS, WLOS2], gloss: 0.8, slot: 1, flap: 0.5 }] },
    { name: '_powieki', res: 0.0105, skin: { col: p => lerp(skora(p), rgb('#42525a'), 0.5), gloss: 0.8, slot: 0 }, clay: c => {
      const pol = (o: V3, r: number, e: number, bone: string) => { const a = (e * Math.PI) / 180, n: V3 = [0, Math.cos(a), -Math.sin(a)], f = (p: V3) => Math.max(len(sub(p, o)) - r, -(sub(p, o)[1] * n[1] + sub(p, o)[2] * n[2])); c.form(f, o, r, { bone, k: 0.001 }); }; pol(OKO, 0.056, 42, 'lidL'); pol(OCZKO, 0.06, 36, 'lidP');
    } },
    { name: 'dlonie', res: 0.0128, skin: { col: p => lerp(skora(p), rgb(PALUCHY), smooth(0.8, 0.52, p[1]) * 0.8), gloss: 0.8, slot: 0 }, clay: c => c.both((s, x) => {
      const n = s > 0 ? 'L' : 'P', h = { bone: `hand${n}` };
      c.limb(x([0.33, 0.87, 0.035]), x([0.34, 0.8, 0.058]), 0.0235, 0.025, h).egg(x([0.346, 0.765, 0.075]), [0.049, 0.056, 0.026], { ...h, k: 0.03 });
      for (let i = 0; i < 3; i++) for (const e of [0, 1]) { const g = PALCE[i + e], o = PALCE[i + 1 - e], sr = lerp(lerp(g[1], g[2], 0.75), lerp(o[1], o[2], 0.75), 0.5), dol = add(sr, [0, 0.03, 0]); c.form(blona(x(g[0]), x(lerp(g[1], g[2], 0.8)), x(dol), 0.0065), x(g[1]), 0.12, { bone: `f${i + e}a${n}`, k: 0.012, col: '#6f9a83', glow: 0.1 }).form(blona(x(g[0]), x(dol), x(lerp(g[0], o[0], 0.5)), 0.0065), x(g[1]), 0.12, { bone: `f${i + e}a${n}`, k: 0.012, col: '#6f9a83', glow: 0.1 }); }
      c.form(blona(x(PALCE[4][0]), x(PALCE[4][2]), x(PALCE[0][1]), 0.0065), x(PALCE[4][1]), 0.12, { bone: `f4a${n}`, k: 0.012, col: '#6f9a83', glow: 0.1 });
      PALCE.forEach((f, i) => c.limb(x(f[0]), x(f[1]), 0.0145, 0.0125, { bone: `f${i}a${n}`, k: 0.016 }).ball(x(f[1]), 0.0165, { bone: `f${i}a${n}`, k: 0.01 }).limb(x(f[1]), x(f[2]), 0.012, 0.0105, { bone: [`f${i}a${n}`, `f${i}b${n}`], k: 0.01 }).ball(x(f[2]), 0.0135, { bone: `f${i}b${n}`, k: 0.01 }).limb(x(f[2]), x(f[3]), 0.0105, 0.0055, { bone: `f${i}b${n}`, k: 0.008 }));
    }) },
    { name: 'koszula', res: 0.0212, skin: { gloss: 0.42, slot: 2, bone: 'chest', col: p => lerp(lerp(rgb(PLOTNO), rgb('#68756f'), clamp(0.4 + fbm(p, 5, 3) * 1.5)), rgb(PLESN), smooth(1.45, 1.05, p[1] + 0.12 * fbm(p, 7, 2))) }, clay: c => {
      const luz = (p: V3) => 0.016 + 0.04 * smooth(1.5, 1.05, p[1]), B = new Clay(); tulow(B, 0); const szata = (p: V3) => B.dist(p) - luz(p) - 0.013 * Math.sin(Math.atan2(p[0], p[2] - 0.02) * 9 + 5 * noise(p[0] * 5, p[1] * 4, p[2] * 5)) * smooth(1.55, 1.2, p[1]);
      c.form(szata, [0, 1.3, 0], 0.36); c.paint(p => smooth(1.32, 1.12, p[1]) * smooth(0.02, 0.09, p[0]) * smooth(-0.05, 0.03, p[2]), { bone: 'pola1' }).paint(p => smooth(1.32, 1.12, p[1]) * smooth(-0.02, -0.09, p[0]) * smooth(-0.05, 0.03, p[2]), { bone: 'pola2' }).paint(p => smooth(1.32, 1.12, p[1]) * smooth(0.03, -0.05, p[2]), { bone: 'polaT' });
      // rękawy: prawy do łokcia, lewy urwany przy ramieniu
      c.limb([-0.17, 1.58, -0.045], [-0.262, 1.28, -0.066], 0.066, 0.068, { bone: ['armP', 'armP'], k: 0.05 }).limb([0.17, 1.58, -0.045], [0.225, 1.42, -0.055], 0.066, 0.066, { bone: ['armL', 'armL'], k: 0.05 });
      // puste w środku, rozdarte z przodu, strzępiasty dół i mankiety
      c.cut(p => Math.max(B.dist(p) - luz(p) + 0.028, p[1] - 1.2), { k: 0.004, col: '#4a4a3c' }).cut(limb([-0.225, 1.4, -0.055], [-0.29, 1.19, -0.07], 0.036, 0.042), { k: 0.004, col: '#4a4a3c' }).cut(limb([0.215, 1.45, -0.052], [0.265, 1.3, -0.06], 0.036, 0.042), { k: 0.004, col: '#4a4a3c' });
      c.cut(p => p[1] - (1.02 + 0.13 * noise(Math.atan2(p[0], p[2]) * 2.6 + 3, 1, 1) + 0.075 * noise(Math.atan2(p[0], p[2]) * 9, 5, 2) + 0.1 * smooth(0.14, 0.0, Math.abs(p[0])) * smooth(0, 0.1, p[2])), { k: 0.006 });
      c.cut(p => { const w = 0.018 + 0.1 * smooth(1.5, 1.12, p[1]) + 0.018 * (noise(p[1] * 26, 2, 0) - 0.5); return Math.max(Math.abs(p[0] - 0.015) - w, 0.02 - p[2], p[1] - 1.6); }, { k: 0.006 }).cut(limb([0, 1.62, -0.05], [0, 1.9, 0.04], 0.082, 0.1), { k: 0.004, col: '#4a4a3c' });
      for (const o of [egg([-0.13, 1.36, 0.1], [0.022, 0.036, 0.1]), egg([0.14, 1.3, 0.06], [0.03, 0.02, 0.12]), egg([-0.06, 1.42, -0.16], [0.035, 0.05, 0.1])]) c.cut(o, { k: 0.006 });
      // kołnierzyk ze stójką
      c.both((_s, x) => c.tube([x([0.03, 1.565, 0.075]), x([0.075, 1.605, 0.045]), x([0.088, 1.64, -0.03]), x([0.05, 1.655, -0.105])], [0.011, 0.018, 0.02, 0.018], { bone: 'chest', k: 0.02 }, undefined, 3));
    } },
    { name: '_strzepy', res: 0.018, skin: { gloss: 0.4, slot: 2, col: p => lerp(rgb('#87938c'), rgb(PLESN), clamp(0.5 + fbm(p, 9, 2) * 2)), flap: 0.5 }, clay: c => { // paski płótna z lewego rękawa i dołu koszuli
      const pas = (a: V3, b: V3, w: number, bone: string) => { const m = lerp(a, b, 0.5); c.form(blona(add(a, [-w, 0, 0]), add(a, [w, 0, 0.012]), b, 0.008), m, len(sub(b, a)), { bone, k: 0.01 }); };
      pas([0.25, 1.43, -0.02], [0.31, 1.16, 0.0], 0.03, 'armL'); pas([0.262, 1.42, -0.1], [0.32, 1.22, -0.12], 0.022, 'armL'); pas([0.17, 1.12, 0.13], [0.2, 0.86, 0.17], 0.035, 'pola1'); pas([-0.17, 1.12, 0.12], [-0.21, 0.82, 0.13], 0.036, 'pola2'); pas([-0.08, 1.1, -0.16], [-0.1, 0.8, -0.2], 0.05, 'polaT'); pas([0.09, 1.1, -0.16], [0.1, 0.86, -0.2], 0.04, 'polaT');
    } },
    { name: 'spodnie', res: 0.027, skin: { gloss: 0.5, slot: 2, col: p => lerp(rgb(SUKNO), rgb('#3f4a40'), clamp(0.4 + fbm(p, 6, 3) * 1.6)) }, clay: c => {
      c.egg([0, 0.975, -0.005], [0.168, 0.115, 0.135], { bone: 'hips' }); c.both((s, x) => { const n = s > 0 ? 'L' : 'P'; c.limb(x([0.082, 0.95, 0]), x([0.098, 0.55, 0.045]), 0.087, 0.062, { bone: [`leg${n}`, `shin${n}`], k: 0.04 }).limb(x([0.098, 0.55, 0.045]), x([0.088, 0.36, 0.0]), 0.06, 0.05, { bone: `shin${n}`, k: 0.03, wisp: 0.8 }); });
      c.push(p => 0.012 * (ridge([p[0], p[1] * 0.45, p[2]], 11, 2) - 0.5), 0.015).torus([0, 1.0, 0.0], 0.158, 0.015, { bone: 'hips', col: SZNUR, k: 0.006 }, [4, 0, -5]).paint(p => smooth(0.66, 0.42, p[1] + 0.08 * fbm(p, 9, 2)), { wisp: 0.75, col: WODA, gloss: 0.95 });
    } },
    { name: '_wlosy', res: 0.0182, skin: { gloss: 0.85, slot: 1, flap: 0.12 }, clay: c => {
      const r = rand(5); let q = 0;
      for (const [n, h] of Object.entries(PASMA)) { const b = ['head', `${n}1`, `${n}2`, `${n}3`, `${n}4`], pop = norm([Math.abs(h.p[2][0]) > 0.15 ? 0.25 : 1, 0, Math.abs(h.p[2][0]) > 0.15 ? (h.p[2][0] > 0 ? -1 : 1) : 0]);
        for (let i = 0; i < h.n; i++) { const u = h.n > 1 ? (i / (h.n - 1)) * 2 - 1 : 0, sk = 0.75 + r() * 0.35, s = q++ * 7; const pts = h.p.map((p, j) => add(lerp(h.p[0], p, j < 3 ? 1 : 1 - (1 - sk) * (j - 2) * 0.5), add(mul(pop, u * h.w * (j === 0 ? 0.5 : j === 4 ? 0.55 : 1)), [(r() - 0.5) * 0.016 * j, 0, (r() - 0.5) * 0.014 * j]))); c.tube(pts, [0.016, 0.02, 0.0205, 0.017, 0.004], { col: p => wlos(p, s), k: 0.012 }, b, 3); } }
      c.egg([0.045, 1.955, -0.015], [0.128, 0.105, 0.14], { bone: 'head', k: 0.03, col: p => wlos(p) });
      c.both((s, x) => { for (const [i, o] of [[0, 0], [1, 0.012]]) c.tube(WAS.map((p, j) => x(add(p, [o * (j > 1 ? 1.4 : 0), i * -0.01 * (j < 2 ? 1 : 4), i * 0.004]))), [0.012, 0.0165, 0.0145, 0.0115, 0.003], { col: p => wlos(p, 9 + i), k: 0.01 }, ['head', `was${s > 0 ? 'L' : 'P'}0`, `was${s > 0 ? 'L' : 'P'}1`, `was${s > 0 ? 'L' : 'P'}2`, `was${s > 0 ? 'L' : 'P'}3`], 3); });
      c.push(p => 0.006 * Math.sin(Math.atan2(p[0], p[2]) * 22 + p[1] * 9) * smooth(1.9, 1.96, p[1]), 0.01).cut(egg([-0.035, 1.93, 0.19], [0.1, 0.09, 0.11]), { k: 0.012 });
    }, tufts: [
      { count: 64, where: p => (p[1] < 1.9 && !(p[2] > 0.19 && Math.abs(p[0]) < 0.1) ? 1 : 0.05), length: 0.17, width: 0.012, lay: 0.93, droop: 0.4, flow: p => [p[0] * 0.8, -1, p[2] * 0.6], vary: 0.6, segs: 4, shape: 'leaf', col: ['#1f2b1d', '#54663a'], gloss: 0.85, slot: 1, flap: 0.9 },
      { count: 46, where: () => 1, length: 0.028, width: 0.012, lay: 0.95, flow: () => [0.5, -0.8, 0.2], vary: 0.7, segs: 2, shape: 'leaf', col: [RZESA, '#a2ae62'], gloss: 0.8, slot: 4 }] },
    { name: '_woda', res: 0.0315, skin: { col: p => lerp(rgb('#0b2422'), rgb('#1f5a4e'), smooth(0.35, 0.8, noise(p[0] * 9, p[1] * 5, p[2] * 9))), gloss: 1, slot: 3, wisp: 0.42 }, clay: c => {
      // wir: słup skręcony wokół nóg, u dołu rozlany w kałużę
      const pr = (y: number) => 0.1 + 0.05 * smooth(0.62, 0.3, y) + 0.27 * smooth(0.24, 0.0, y) ** 1.6; c.form(p => { const y = clamp(p[1], 0.01, 0.6), g = Math.atan2(p[0], p[2]), R = pr(y) * (1 + 0.13 * Math.sin(g * 3 + y * 15) + 0.05 * Math.sin(g * 7 - y * 22)); return Math.max(Math.hypot(p[0], p[2]) - R, Math.abs(p[1] - 0.305) - 0.3) * 0.55; }, [0, 0.3, 0], 0.5, { bone: 'woda2' });
      c.paint(p => smooth(0.2, 0.08, p[1]), { bone: 'woda1' }).paint(p => smooth(0.38, 0.5, p[1]), { bone: 'woda3' });
      // języki wody wspinające się po nogach
      const r = rand(12); for (let i = 0; i < 7; i++) { const g = i * 0.9 + r(), R = 0.12 + r() * 0.03, h = 0.6 + r() * 0.2; c.tube([[Math.sin(g) * 0.17, 0.3, Math.cos(g) * 0.17], [Math.sin(g + 0.5) * 0.15, 0.48, Math.cos(g + 0.5) * 0.15], [Math.sin(g + 1) * R, h - 0.06, Math.cos(g + 1) * R + 0.02], [Math.sin(g + 1.35) * R * 0.95, h, Math.cos(g + 1.35) * R + 0.02]], [0.035, 0.028, 0.016, 0.004], { bone: 'woda3', k: 0.05, wisp: 0.5 }, undefined, 3); }
      for (let i = 0; i < 9; i++) { const g = i * 0.7 + r() * 0.4, R = 0.34 + r() * 0.1; c.tube([[Math.sin(g) * 0.22, 0.06, Math.cos(g) * 0.22], [Math.sin(g + 0.25) * R, 0.05, Math.cos(g + 0.25) * R], [Math.sin(g + 0.45) * (R + 0.13), 0.022, Math.cos(g + 0.45) * (R + 0.13)]], [0.05, 0.034, 0.008], { bone: 'woda1', k: 0.05, wisp: 0.75 }, undefined, 3); }
      c.paint(p => smooth(0.45, 0.9, Math.sin(Math.atan2(p[0], p[2]) * 3 + p[1] * 15)) * smooth(0.0, 0.2, p[1]), { glow: 0.1 });
    }, tufts: [{ count: 70, where: (p, n) => (p[1] < 0.16 && n[1] > 0.4 ? 1 : 0.05), length: 0.034, width: 0.015, lay: 0.97, flow: p => [p[0], 0.05, p[2]], vary: 0.7, segs: 2, shape: 'leaf', col: [RZESA, '#a2ae62'], gloss: 0.8, slot: 4, wisp: 0 }] },
    { name: '_kamien', res: 0.0165, skin: { gloss: 0.35, slot: 4 }, clay: c => {
      const K: V3 = [0.46, 0.082, 0.28]; c.egg(K, [0.095, 0.075, 0.08], { bone: 'kamien', col: p => lerp(rgb(KAMIEN), rgb('#33402f'), clamp(0.4 + fbm(p, 14, 2) * 2)) }, [10, 20, 14]).push(p => 0.016 * (noise(p[0] * 17, p[1] * 17, p[2] * 17) - 0.5), 0.02);
      const s = { col: SZNUR, k: 0.006, slot: 2, gloss: 0.3 }; c.torus(K, 0.092, 0.013, { ...s, bone: 'kamien' }, [80, 30, 0]).torus(K, 0.088, 0.013, { ...s, bone: 'kamien' }, [0, 0, 78]);
      c.tube([[0.12, 0.25, 0.09], [0.16, 0.24, 0.12], [0.29, 0.17, 0.2], [0.4, 0.15, 0.255]], [0.0135, 0.0135, 0.0135, 0.0135], s, ['woda2', 'sznur1', 'sznur2', 'kamien'], 4); const o = krzywa([[0.17, 0.25, 0], [0, 0.23, 0.18], [-0.17, 0.25, 0], [0, 0.27, -0.17], [0.17, 0.26, 0]], 14); for (let i = 0; i < 14; i++) c.limb(o[i], o[i + 1], 0.014, 0.014, { ...s, bone: 'woda2' });
    } },
    { name: '_muszle', res: 0.0105, skin: { gloss: 0.65, slot: 4 }, clay: c => {
      const r = rand(31); const muszla = (na: Clay, z: V3, do_: V3, R: number, bone: string, o: number) => { const p = promien(na, z, do_, o), n = na.grad(p, 0.01), a = r() * 6; c.form(q => { const d = sub(q, p), h = d[0] * n[0] + d[1] * n[1] + d[2] * n[2], w = sub(d, mul(n, h)), l = len(w), g = Math.atan2(w[1] * Math.cos(a) + w[0] * Math.sin(a), w[0] * Math.cos(a) - w[1] * Math.sin(a) + w[2]); return (Math.hypot(l / R, (h - 0.1 * R) / (R * 0.5)) - 1 - 0.07 * Math.abs(Math.sin(g * 5))) * R * 0.45; }, p, R * 1.2, { bone, k: 0.002, col: q => lerp(rgb('#8f8a78'), rgb('#3d3a34'), 0.5 + 0.5 * Math.sin(len(sub(q, p)) * 420)) }); };
      muszla(TULOW, [0.2, 1.8, 0.2], [0.15, 1.55, -0.04], 0.03, 'chest', 0.028); muszla(TULOW, [0.35, 1.7, 0.1], [0.17, 1.56, -0.04], 0.022, 'chest', 0.028); muszla(TULOW, [-0.1, 1.05, 0.6], [-0.05, 1.05, 0.05], 0.021, 'brzuch', 0.012); muszla(GLOWA, [-0.3, 2.1, 0.25], [0, 1.95, 0], 0.03, 'head', 0.012); muszla(GLOWA, [-0.22, 2.2, 0.3], [0, 1.97, 0.02], 0.02, 'head', 0.012);
      for (const [x, y, z, R] of [[0.43, 0.155, 0.31, 0.024], [0.5, 0.13, 0.34, 0.019]]) c.egg([x, y, z], [R, R * 0.6, R], { bone: 'kamien', k: 0.002, col: '#8f8a78' }, [30, 0, -10]);
    } },
  ],
};
