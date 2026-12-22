import { add, ball, clamp, egg, fbm, lerp, limb, noise, plane, ridge, rgb, smooth, type Bone, type Clay, type Sculpt, type V3 } from '../clay.ts';

const SKIN = '#b09c90', SKIN2 = '#54455a', WET = '#120f12', RUST = '#4a2a20', HORN = '#6f6048', DARK = '#1f1815', SCALE = '#8a7650', COMB = '#9a4a44', PALE = '#c2978c';
const NECK: V3[] = [[0, 0.84, 0.2], [0, 0.97, 0.33], [0, 1.14, 0.37], [0, 1.3, 0.3], [0, 1.44, 0.28]];
/** Druty parasola: kąt w płaszczyźnie skrzydła, długość, załamanie w stopniach (połamane). */
const RIBS: [number, number, number][] = [[84, 0.5, -16], [46, 0.72, 8], [8, 0.8, -10], [-30, 0.76, -58], [-66, 0.62, 12], [-104, 0.48, -8]];
const ARM: V3[] = [[0.17, 0.87, 0.07], [0.4, 1.0, -0.03], [0.58, 0.92, 0.02]];
const dir = (deg: number, i: number): V3 => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180), -0.05 - i * 0.02];
const rib = (i: number): [V3, V3, V3] => { const [a, L, k] = RIBS[i], m = add(ARM[2], dir(a, i).map(x => x * L * 0.58) as V3), e = add(m, dir(a + k, i).map(x => x * L * 0.42) as V3); return [ARM[2], m, e]; };
const mir = (s: number, p: V3): V3 => [p[0] * s, p[1], p[2]];
const LEG: V3[] = [[0.12, 0.64, -0.03], [0.165, 0.49, 0.13], [0.16, 0.265, -0.1], [0.17, 0.045, 0.0]];
const wingBones = (['L', 'P'] as const).flatMap((n): Bone[] => { const s = n === 'L' ? 1 : -1; return [
  { name: `wing1${n}`, at: mir(s, ARM[0]), parent: 'chest' }, { name: `wing2${n}`, at: mir(s, ARM[1]), parent: `wing1${n}` }, { name: `hub${n}`, at: mir(s, ARM[2]), parent: `wing2${n}` },
  ...RIBS.flatMap((_, i): Bone[] => { const r = rib(i); return [{ name: `rib${n}${i}`, at: mir(s, r[0]), parent: `hub${n}` }, { name: `rib${n}${i}b`, at: mir(s, r[1]), parent: `rib${n}${i}` }, { name: `rib${n}${i}c`, at: mir(s, r[2]), parent: `rib${n}${i}b` }]; }),
  { name: `leg${n}`, at: mir(s, LEG[0]), parent: 'root' }, { name: `knee${n}`, at: mir(s, LEG[1]), parent: `leg${n}` }, { name: `hock${n}`, at: mir(s, LEG[2]), parent: `knee${n}` }, { name: `foot${n}`, at: mir(s, LEG[3]), parent: `hock${n}` }, { name: `toe${n}`, at: mir(s, [0.17, 0.03, 0.06]), parent: `foot${n}` },
  { name: `wattle${n}`, at: mir(s, [0.03, 1.4, 0.45]), parent: 'jaw' },
]; });
const patchy = (p: V3) => fbm(add(p, [3, 1, 7]), 5.5, 2);
/** Zmokła kura-nie-kura: naga, żylasta szyja, za duża głowa, żar w dziobie i skrzydła jak połamane parasole. */
export const sculpt: Sculpt = {
  id: 'klobuk',
  bones: [
    { name: 'root', at: [0, 0, 0] }, { name: 'hips', at: [0, 0.68, -0.12], parent: 'root' }, { name: 'chest', at: [0, 0.76, 0.06], parent: 'hips' },
    { name: 'neck1', at: NECK[0], parent: 'chest' }, { name: 'neck2', at: NECK[1], parent: 'neck1' }, { name: 'neck3', at: NECK[2], parent: 'neck2' }, { name: 'neck4', at: NECK[3], parent: 'neck3' }, { name: 'head', at: NECK[4], parent: 'neck4' }, { name: 'jaw', at: [0, 1.47, 0.36], parent: 'head' },
    { name: 'comb1', at: [0, 1.61, 0.34], parent: 'head' }, { name: 'comb2', at: [-0.045, 1.7, 0.32], parent: 'comb1' },
    { name: 'tail1', at: [0, 0.8, -0.34], parent: 'hips' }, { name: 'tail2', at: [0, 0.98, -0.48], parent: 'tail1' }, { name: 'tail3', at: [0, 1.1, -0.66], parent: 'tail2' }, { name: 'tail4', at: [0, 1.08, -0.86], parent: 'tail3' },
    ...wingBones,
  ],
  eyes: [
    { bone: 'head', at: [0.083, 1.555, 0.415], r: 0.05, iris: '#ff5a1c', white: '#2a0d08', pupil: 'round', glow: 1, irisSize: 0.86, dir: [0.42, 0, 0.9] },
    { bone: 'head', at: [-0.085, 1.55, 0.41], r: 0.036, iris: '#8f938c', white: '#a3a298', pupil: 'none', glow: 0, irisSize: 0.5, dir: [-0.5, 0.1, 0.86] },
  ],
  parts: [
    { name: 'body', res: 0.019, skin: { col: SKIN, gloss: 0.36 }, clay: c => {
      c.egg([0, 0.7, -0.14], [0.165, 0.175, 0.24], { bone: 'hips' }, [-14, 0, 0]).egg([0, 0.74, 0.08], [0.18, 0.2, 0.22], { bone: 'chest', k: 0.12 }, [-24, 0, 0]).limb([0, 0.74, -0.28], [0, 0.82, -0.38], 0.09, 0.05, { bone: 'hips', k: 0.1 });
      // mostek jak kil i kręgi grzbietu
      c.limb([0, 0.72, 0.31], [0, 0.52, 0.06], 0.022, 0.03, { bone: 'chest', k: 0.09 });
      for (let i = 0; i < 9; i++) { const t = i / 8, p = lerp([0, 0.945, 0.12], [0, 0.85, -0.34], t); c.ball([0, p[1] - 0.012 + 0.03 * Math.sin(t * 3.1), p[2]], 0.026, { bone: t < 0.45 ? 'chest' : 'hips', k: 0.035 }); }
      c.both((s, x) => { const n = s > 0 ? 'L' : 'P'; c.ball(x([0.13, 0.7, -0.05]), 0.085, { bone: 'hips', k: 0.08 }).limb(x([0.09, 0.89, 0.14]), x([0.17, 0.87, 0.07]), 0.05, 0.05, { bone: ['chest', `wing1${n}`], k: 0.07 }); });
      // szyja: przewężona, ze ścięgnami i tchawicą
      c.tube([[0, 0.8, 0.12], ...NECK], [0.12, 0.085, 0.056, 0.05, 0.046, 0.06], { k: 0.08 }, ['chest', 'neck1', 'neck2', 'neck3', 'neck4', 'head'], 5);
      c.both((_s, x) => c.tube([x([0.075, 0.84, 0.16]), x([0.047, 0.98, 0.35]), x([0.034, 1.14, 0.4]), x([0.036, 1.3, 0.335]), x([0.05, 1.42, 0.31])], [0.022, 0.015, 0.012, 0.012, 0.016], { k: 0.022 }, ['chest', 'neck2', 'neck3', 'neck4', 'head'], 4));
      c.tube([[0, 0.82, 0.29], [0, 0.95, 0.4], [0, 1.12, 0.425], [0, 1.28, 0.355], [0, 1.4, 0.34]], [0.02, 0.018, 0.018, 0.017, 0.02], { k: 0.02 }, ['neck1', 'neck2', 'neck3', 'neck4', 'head'], 4);
      // żebra, fałdy skóry, gęsia skórka
      c.push(p => { const side = smooth(0.07, 0.13, Math.abs(p[0])) * smooth(-0.2, -0.1, p[2]) * smooth(0.27, 0.18, p[2]) * smooth(0.54, 0.62, p[1]) * smooth(0.92, 0.84, p[1]); return 0.0095 * side * Math.sin((p[2] - 0.45 * (p[1] - 0.7)) * 105); }, 0.02);
      c.push(p => (p[1] > 0.88 && p[2] > 0.12 ? 0.0065 * noise(p[0] * 14 + 5, p[1] * 13, p[2] * 14) * Math.sin(p[1] * 128 + 9 * noise(p[0] * 9, p[1] * 7, p[2] * 9)) : 0) + 0.003 * fbm(p, 46, 2), 0.012);
      c.paint(p => clamp(fbm(p, 7) * 1.3 + 0.2), { col: SKIN2 }).paint(p => 0.75 * smooth(0.5, 0.75, ridge(p, 9, 2)) * smooth(0.85, 1, p[1]), { col: '#6d3547' });
      c.paint(p => smooth(-0.05, 0.16, patchy(p)) * smooth(1.0, 0.86, p[1]) + 0.9 * smooth(0.05, -0.12, p[2]) * smooth(1, 0.9, p[1]), { col: WET, gloss: 0.72 }).paint(p => smooth(-0.3, -0.42, p[2]), { col: '#170f0f', glow: 0.35, wisp: 0.35 });
    }, tufts: [
      { count: 500, where: (p, n) => (p[1] > 0.93 ? 0 : clamp(0.25 + 2.4 * (patchy(p) + 0.12)) * (p[2] > 0.2 ? 0.5 : 1)) * (n[1] < -0.75 ? 0.35 : 1), length: p => 0.12 + 0.07 * smooth(0, -0.3, p[2]), width: 0.0135, lay: 0.86, droop: 0.32, flow: p => [p[0] * 1.6, -0.75, -0.8], vary: 0.5, shape: 'feather', segs: 2, col: [WET, RUST], gloss: 0.78, flap: 0.12 },
      { count: 290, where: p => (p[1] > 0.9 && p[1] < 1.42 ? clamp(0.3 + 1.6 * patchy([p[0], p[1] * 1.6, p[2]])) : p[1] > 0.86 && p[2] < 0.3 ? 1 : 0), length: p => 0.095 + 0.06 * smooth(1.1, 0.88, p[1]), width: 0.0105, lay: 0.8, droop: 0.3, flow: p => [p[0] * 2, -1, -0.35], vary: 0.6, shape: 'feather', segs: 2, col: ['#171215', '#573226'], gloss: 0.75, flap: 0.2 },
      { count: 150, where: p => (p[1] > 0.95 || p[2] > 0.12 ? 0.9 : 0.1), length: 0.04, width: 0.0022, lay: 0.5, droop: 0.3, flow: () => [0, -1, 0], vary: 0.8, col: ['#4a3a38', '#a08a7c'], sides: 3, segs: 2 },
    ] },
    { name: 'legs', res: 0.0147, skin: { col: SCALE, gloss: 0.45 }, clay: c => {
      c.both((s, x) => {
        const n = s > 0 ? 'L' : 'P', [H, K, A, F] = LEG.map(x);
        c.limb(add(H, [0, 0.02, 0]), K, 0.088, 0.044, { bone: [`leg${n}`, `knee${n}`], col: SKIN2, k: 0.03 }).limb(K, A, 0.038, 0.021, { bone: [`knee${n}`, `hock${n}`], k: 0.03 }).ball(A, 0.029, { bone: `hock${n}`, k: 0.02 }).limb(A, F, 0.019, 0.021, { bone: [`hock${n}`, `foot${n}`], k: 0.012 });
        const toe = (a: number, L: number, back = false) => { const r = (a * Math.PI) / 180, d: V3 = [Math.sin(r) * (s > 0 ? 1 : -1), 0, Math.cos(r)], at = (k: number, y: number): V3 => [F[0] + d[0] * L * k, y, F[2] + d[2] * L * k], bn = back ? `foot${n}` : `toe${n}`; c.tube([at(0, 0.04), at(0.34, 0.05), at(0.68, 0.026), at(0.88, 0.032)], [0.02, 0.0165, 0.014, 0.012], { bone: bn, k: 0.014 }).ball(at(0.36, 0.047), 0.0185, { bone: bn, k: 0.012 }).ball(at(0.7, 0.028), 0.0165, { bone: bn, k: 0.01 }).tube([at(0.88, 0.034), at(1.08, 0.043), at(1.26, 0.006)], [0.0115, 0.009, 0.002], { bone: bn, k: 0.005, col: DARK, gloss: 0.75 }); };
        toe(-2, 0.2); toe(36, 0.175); toe(-40, 0.165); toe(176, 0.11, true);
      });
      c.push(p => (p[1] < 0.46 ? 0.0026 * Math.sin(p[1] * 190 + (p[1] < 0.07 ? p[2] * 170 : 0)) : 0), 0.008).paint(p => clamp(0.75 * fbm(p, 14) + 0.2 * Math.max(0, Math.sin(p[1] * 190)) * smooth(0.48, 0.4, p[1])), { col: '#4b3d2c' }).paint(p => smooth(0.4, 0.5, p[1]), { col: WET, gloss: 0.7 });
    }, tufts: [{ count: 200, where: p => smooth(0.39, 0.46, p[1]), length: 0.13, width: 0.0125, lay: 0.85, droop: 0.4, flow: p => [p[0] > 0 ? 0.25 : -0.25, -1, -0.25], vary: 0.55, shape: 'feather', segs: 2, col: [WET, '#3a231d'], gloss: 0.78, flap: 0.15 }] },
    { name: 'head', res: 0.0095, skin: { col: SKIN, bone: 'head', gloss: 0.36 }, clay: headClay, tufts: [
      { count: 150, where: (p, n) => (p[2] < 0.3 && p[1] > 1.42 ? 0.9 : p[1] > 1.6 ? 0.4 : 0) * (n[2] > 0.5 ? 0 : 1), length: 0.075, width: 0.0075, lay: 0.62, droop: 0.28, flow: p => [p[0] * 4, -0.25, -1], vary: 0.7, shape: 'feather', segs: 2, col: ['#171215', '#573226'], gloss: 0.7, flap: 0.3 },
      { count: 110, where: (_p, n) => (n[2] > 0.8 ? 0.2 : 0.8), length: 0.028, width: 0.0018, lay: 0.4, droop: 0.2, flow: () => [0, -0.5, -1], vary: 0.8, col: ['#4a3a38', '#b09a8a'], segs: 2 },
    ] },
    { name: 'comb', res: 0.0102, skin: { col: COMB, gloss: 0.45, bone: 'comb1' }, clay: c => {
      // grzebień: jeden zwiotczały płat z pięcioma postrzępionymi zębami, kładzie się na ślepą stronę
      const L: [number, number, number][] = [[0.44, 0.05, 0.02], [0.4, 0.105, 0.025], [0.345, 0.15, 0.03], [0.285, 0.135, 0.03], [0.23, 0.08, 0.026]], high = (z: number) => L.reduce((h, [q, a, w]) => Math.max(h, a * (1 - ((z - q) / w) ** 2 * 0.62)), z > 0.2 && z < 0.46 ? 0.045 : -1);
      for (const [part, lo, hi] of [['comb1', -0.03, 0.085], ['comb2', 0.075, 0.2]] as const) c.form(p => { const y = p[1] - 1.605, x = p[0] + (3.4 + 1.6 * noise(p[2] * 14, 2, 5)) * Math.max(0, y) ** 2 + 0.01 * Math.sin(p[2] * 46) * smooth(0, 0.08, y); return Math.max((Math.abs(x) - 0.0105 + 0.03 * Math.max(0, y - 0.04) * 0.6) * 0.72, (y - high(p[2])) * 0.5, lo - y, y - hi); }, [0, 1.68, 0.335], 0.17, { bone: part, k: 0.006 });
      c.egg([0, 1.61, 0.335], [0.016, 0.03, 0.12], { k: 0.02, bone: 'head' });
      c.push(p => 0.0025 * fbm(p, 40, 2), 0.006).paint(p => smooth(1.66, 1.76, p[1]) * 0.8, { col: PALE }).paint(p => smooth(0.1, 0.4, fbm(p, 17, 2)), { col: '#4e2c33' });
      // korale pod dziobem
      c.both((s, x) => { const b = `wattle${s > 0 ? 'L' : 'P'}`; c.egg(x([0.03, 1.385, 0.45]), [0.0105, 0.045, 0.02], { bone: b, k: 0.012 }, [6, 0, s * 5]).egg(x([0.036, 1.33, 0.447]), [0.012, 0.042, 0.031], { bone: b, k: 0.02 }, [10, 0, s * 4]); });
    } },
    { name: 'wings', res: 0.0145, skin: { col: SKIN2, gloss: 0.6 }, clay: c => c.both((s, x) => {
      const n = s > 0 ? 'L' : 'P'; c.limb(x(ARM[0]), x(ARM[1]), 0.052, 0.033, { bone: [`wing1${n}`, `wing2${n}`] }).limb(x(ARM[1]), x(ARM[2]), 0.034, 0.028, { bone: [`wing2${n}`, `hub${n}`], k: 0.02 }).ball(x(ARM[1]), 0.042, { bone: `wing2${n}`, k: 0.03 });
      c.push(p => 0.004 * fbm(p, 30, 2), 0.008).paint(p => clamp(fbm(p, 9) + 0.4), { col: WET });
    }), tufts: [{ count: 220, where: () => 1, length: 0.18, width: 0.0145, lay: 0.88, droop: 0.22, flow: p => [p[0] > 0 ? 0.5 : -0.5, -1, -0.1], vary: 0.5, shape: 'feather', segs: 2, col: [WET, RUST], gloss: 0.75, flap: 0.2 }] },
  ],
};

function headClay(c: Clay) {
  c.egg([0, 1.53, 0.33], [0.108, 0.108, 0.135]).egg([0, 1.475, 0.35], [0.082, 0.062, 0.1], { k: 0.05 }).egg([0, 1.6, 0.32], [0.05, 0.04, 0.1], { k: 0.05 });
  // łuki brwiowe: nad żywym okiem uniesiony, nad ślepym opadły
  c.tube([[0.03, 1.61, 0.44], [0.083, 1.622, 0.425], [0.122, 1.592, 0.365]], [0.015, 0.02, 0.013], { k: 0.028 }).tube([[-0.03, 1.594, 0.445], [-0.085, 1.583, 0.432], [-0.122, 1.545, 0.37]], [0.016, 0.022, 0.014], { k: 0.026 });
  c.both((_s, x) => c.egg(x([0.082, 1.49, 0.385]), [0.036, 0.03, 0.055], { k: 0.035 }));
  c.cut(ball([0.09, 1.556, 0.43], 0.047), { col: '#2a1412', gloss: 0.8, k: 0.016 }).cut(ball([-0.092, 1.548, 0.427], 0.034), { col: '#3a2a30', gloss: 0.6, k: 0.014 });
  c.tube([[0.05, 1.522, 0.47], [0.093, 1.508, 0.452], [0.128, 1.53, 0.395]], [0.007, 0.0105, 0.006], { k: 0.012 }).tube([[-0.05, 1.53, 0.462], [-0.093, 1.52, 0.445], [-0.125, 1.532, 0.395]], [0.009, 0.014, 0.008], { k: 0.012 });
  // górna połowa dzioba, haczykowata i popękana
  c.tube([[0, 1.535, 0.4], [0, 1.54, 0.49], [0, 1.524, 0.6], [0, 1.478, 0.69], [0, 1.424, 0.712]], [0.07, 0.056, 0.038, 0.021, 0.004], { col: HORN, gloss: 0.42, k: 0.02 });
  c.cut(p => Math.max(plane([0, 1.488 - 0.07 * smooth(0.6, 0.7, p[2]), 0], [0, 1, 0])(p), plane([0, 0, 0.405], [0, 0, -1])(p), Math.abs(p[0]) - 0.075), { col: '#4a1410', gloss: 0.85, k: 0.006 });
  // dolna połowa i żar w gardle
  c.tube([[0, 1.447, 0.37], [0, 1.442, 0.47], [0, 1.432, 0.57], [0, 1.424, 0.645]], [0.052, 0.04, 0.027, 0.008], { bone: 'jaw', col: HORN, gloss: 0.42, k: 0.008 });
  c.cut(egg([0, 1.475, 0.5], [0.034, 0.024, 0.13]), { col: '#5a1710', gloss: 0.9, glow: 0.55, k: 0.006 }).ball([0, 1.468, 0.4], 0.03, { bone: 'head', col: '#ff7a3a', glow: 1, k: 0.006 }).limb([0, 1.455, 0.43], [0, 1.462, 0.58], 0.013, 0.005, { bone: 'jaw', col: '#6d2a26', glow: 0.35, gloss: 0.9, k: 0.006 });
  c.both((_s, x) => c.cut(limb(x([0.03, 1.556, 0.5]), x([0.036, 1.55, 0.535]), 0.007, 0.004), { col: DARK, k: 0.006 }));
  c.push(p => (p[2] > 0.47 ? 0.0022 * ridge([p[0] * 2, p[1] * 2, p[2] * 0.6], 26, 2) : 0.0038 * Math.sin((p[1] * 0.8 + p[2] * 0.5) * 170 + 5 * fbm(p, 12, 2)) * smooth(0.46, 0.4, p[2]) + 0.003 * fbm(p, 60, 2)), 0.008);
  c.paint(p => smooth(0.47, 0.42, p[2]) * clamp(fbm(p, 10) * 1.2 + 0.25), { col: SKIN2 }).paint(p => smooth(0.62, 0.7, p[2]), { col: '#3a2c22' }).paint(p => (p[2] > 0.44 ? 0.8 * smooth(0.6, 0.85, ridge([p[0] * 2, p[1] * 2, p[2] * 0.5], 21, 2)) : 0), { col: '#33281d' }).paint(p => 0.8 * smooth(0.075, 0.045, Math.hypot(p[0] - 0.09, p[1] - 1.556, p[2] - 0.43)), { col: '#6d2f2c' });
  void rgb;
}
