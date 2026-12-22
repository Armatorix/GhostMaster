import { add, clamp, dot, egg, fbm, lerp, limb, noise, ridge, smooth, sub, type Bone, type Sculpt, type V3 } from '../clay.ts';

const LINEN = '#77737f', LINEN2 = '#403c4c', STAIN = '#5a5448', SKIN = '#c3bcc4', VEIN = '#6f6488', SOOT = '#2a2436', HAIR = '#0d0b13', DUST = '#a39a94';
/** Głowa jest rzeźbiona wokół osi, a potem wysunięta do przodu nad kolana. */
const HS: V3 = [0, 0.0, 0.085], w = (p: V3): V3 => add(p, HS), un = (f: (p: V3) => number) => (p: V3) => f(sub(p, HS));
const mir = (s: number, p: V3): V3 => [p[0] * s, p[1], p[2]];
/** Ramiona: łokcie szeroko, dłonie przed kolanami, palce zwisają. */
const ARM: V3[] = [[0.14, 1.24, 0.0], [0.335, 1.035, 0.07], [0.245, 1.0, 0.385]];
/** Palce: baza, dwa stawy, koniec. Pary mają wspólne kości. */
const FING: [string, V3[]][] = [
  ['A', [[0.213, 0.915, 0.445], [0.2, 0.86, 0.555], [0.19, 0.745, 0.6], [0.187, 0.6, 0.575]]], ['A', [[0.242, 0.917, 0.455], [0.24, 0.855, 0.58], [0.237, 0.725, 0.63], [0.232, 0.56, 0.6]]],
  ['B', [[0.27, 0.915, 0.45], [0.28, 0.85, 0.565], [0.285, 0.72, 0.61], [0.283, 0.57, 0.578]]], ['B', [[0.293, 0.908, 0.435], [0.318, 0.845, 0.53], [0.33, 0.735, 0.565], [0.332, 0.615, 0.54]]],
  ['T', [[0.2, 0.912, 0.395], [0.158, 0.862, 0.45], [0.142, 0.775, 0.475], [0.142, 0.7, 0.46]]],
];
for (const f of FING) f[1] = f[1].map(p => add(p, [-0.01, 0.07, 0.015]));
const pair = (k: string): V3[] => { const l = FING.filter(f => f[0] === k).map(f => f[1]); return [0, 1, 2].map(i => l.length > 1 ? lerp(l[0][i], l[1][i], 0.5) : l[0][i]); };
const sides = (['L', 'P'] as const).flatMap((n): Bone[] => { const s = n === 'L' ? 1 : -1, m = (p: V3) => mir(s, p); return [
  { name: `arm${n}`, at: m(ARM[0]), parent: 'chest' }, { name: `fore${n}`, at: m(ARM[1]), parent: `arm${n}` }, { name: `hand${n}`, at: m(ARM[2]), parent: `fore${n}` },
  ...['A', 'B', 'T'].flatMap((k): Bone[] => pair(k).map((p, i) => ({ name: `f${k}${i + 1}${n}`, at: m(p), parent: i ? `f${k}${i}${n}` : `hand${n}` }))),
  { name: `sleeve${n}1`, at: m([0.3, 0.99, 0.21]), parent: `fore${n}` }, { name: `sleeve${n}2`, at: m([0.305, 0.8, 0.21]), parent: `sleeve${n}1` },
  { name: `knee${n}`, at: m([0.078, 0.8, 0.22]), parent: 'hips' },
  { name: `ant${n}1`, at: m(w([0.04, 1.585, 0.205])), parent: 'head' }, { name: `ant${n}2`, at: m(w([0.11, 1.7, 0.27])), parent: `ant${n}1` }, { name: `ant${n}3`, at: m(w([0.21, 1.76, 0.27])), parent: `ant${n}2` }, { name: `ant${n}4`, at: m(w([0.31, 1.74, 0.22])), parent: `ant${n}3` },
  { name: `up${n}1`, at: m([0.05, 1.2, -0.17]), parent: 'chest' }, { name: `up${n}2`, at: m([0.46, 1.52, -0.24]), parent: `up${n}1` }, { name: `up${n}3`, at: m([0.86, 1.74, -0.26]), parent: `up${n}2` },
  { name: `low${n}1`, at: m([0.05, 1.08, -0.17]), parent: 'chest' }, { name: `low${n}2`, at: m([0.36, 0.86, -0.25]), parent: `low${n}1` }, { name: `low${n}3`, at: m([0.56, 0.6, -0.27]), parent: `low${n}2` },
]; });
/** Pasma włosów rozchodzą się wokół głowy i falują jak pod wodą. */
const LOCKS = Array.from({ length: 12 }, (_, i): V3[] => {
  const f = -118 + (236 / 11) * i, a = (f * Math.PI) / 180, top = smooth(62, 20, Math.abs(f)), back = 0.35 + 0.75 * top + 0.35 * (i % 2), turn = (i % 2 ? 1 : -1) * 0.5, L = 0.17 + 0.045 * ((i * 5) % 3);
  const go = (g: number, k: number): V3 => [Math.sin(a + g) * k * (1 - 0.3 * top), Math.cos(a + g) * k * (1 - 0.45 * top), -back * k * 0.8], p0: V3 = [Math.sin(a) * 0.088, 1.525 + Math.cos(a) * 0.085, 0.03 - 0.05 * top], p1 = add(p0, go(0, L)), p2 = add(add(p1, go(turn, L)), [0, 0.03, 0]), p3 = add(add(p2, go(-turn * 1.6, L * 1.05)), [0, 0.09, 0]); return [p0, p1, p2, p3].map(w);
});
/** Strzępy koszuli wokół dołu: kąt, początek. */
const RAGS = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + 0.2; return { a, p: [Math.sin(a) * 0.135, 0.68 + 0.03 * Math.sin(i * 2.4), 0.07 + Math.cos(a) * 0.15] as V3 }; });
const TAIL: V3[] = [[0, 0.62, 0.05], [0.015, 0.44, -0.02], [-0.02, 0.28, -0.09], [0.03, 0.13, -0.18], [0, 0.0, -0.31]];

/** Zmora: przykucnięta w powietrzu, w nocnej koszuli z pyłu, z twarzą ćmy bez ust. */
export const sculpt: Sculpt = {
  id: 'zmora',
  bones: [
    { name: 'root', at: [0, 0, 0] }, { name: 'hips', at: [0, 0.88, -0.09], parent: 'root' }, { name: 'spine', at: [0, 1.0, -0.09], parent: 'hips' }, { name: 'chest', at: [0, 1.12, -0.06], parent: 'spine' }, { name: 'neck', at: [0, 1.29, 0.03], parent: 'chest' }, { name: 'neck2', at: [0, 1.365, 0.09], parent: 'neck' }, { name: 'head', at: w([0, 1.43, 0.06]), parent: 'neck2' }, { name: 'usta', at: w([0, 1.402, 0.15]), parent: 'head' },
    ...sides,
    ...LOCKS.flatMap((l, i): Bone[] => [0, 1, 2, 3].map(k => ({ name: `h${i}${k + 1}`, at: l[k], parent: k ? `h${i}${k}` : 'head' }))),
    ...RAGS.flatMap((r, i): Bone[] => [{ name: `r${i}1`, at: r.p, parent: 'hips' }, { name: `r${i}2`, at: [r.p[0] * 1.12, r.p[1] - 0.27, r.p[2] - 0.09], parent: `r${i}1` }]),
    ...TAIL.map((p, i): Bone => ({ name: `sm${i + 1}`, at: p, parent: i ? `sm${i}` : 'hips' })),
  ],
  eyes: [1, -1].map(s => ({ bone: 'head', at: w([0.05 * s, 1.497, 0.119]), r: 0.045, iris: '#241a45', white: '#020203', pupil: 'none' as const, glow: 0.1, irisSize: 0.7, dir: [0.3 * s, 0.05, 1] as V3 })),
  parts: [
    { name: 'koszula', res: 0.0179, skin: { col: LINEN, gloss: 0.12 }, clay: c => {
      // smukły tułów, zgarbione barki, tasiemka pod biustem
      c.egg([0, 1.165, -0.03], [0.112, 0.105, 0.088], { bone: 'chest' }).limb([-0.105, 1.243, -0.008], [0.105, 1.243, -0.008], 0.05, 0.05, { bone: 'chest', k: 0.09 }).limb([0, 1.1, -0.05], [0, 0.99, -0.085], 0.083, 0.083, { bone: ['chest', 'spine'], k: 0.07 }).egg([0, 0.88, -0.08], [0.135, 0.12, 0.125], { bone: 'hips', k: 0.09 });
      // klęczy w powietrzu: kolana razem do przodu, łydki podwinięte, płótno spływa z kolan w tył
      c.both((s, x) => { const n = s > 0 ? 'L' : 'P'; c.limb(x([0.07, 0.88, -0.05]), x([0.056, 0.82, 0.21]), 0.092, 0.066, { bone: ['hips', `knee${n}`], k: 0.08 }).limb(x([0.056, 0.805, 0.215]), x([0.07, 0.56, 0.06]), 0.066, 0.085, { bone: [`knee${n}`, 'sm1'], k: 0.05 }); });
      c.egg([0, 0.805, 0.2], [0.105, 0.066, 0.075], { bone: 'hips', k: 0.07 }).limb([0, 0.79, 0.215], [0, 0.6, 0.1], 0.075, 0.09, { bone: ['hips', 'sm1'], k: 0.08 });
      c.tube([[0, 0.86, -0.06], ...TAIL], [0.13, 0.135, 0.115, 0.078, 0.042, 0.01], { k: 0.1 }, ['hips', 'sm1', 'sm2', 'sm3', 'sm4', 'sm5'], 4);
      c.torus([0, 1.075, -0.055], 0.088, 0.0105, { bone: 'chest', k: 0.008, col: '#5b5266' }, [8, 0, 0]).torus([0, 1.292, 0.02], 0.046, 0.013, { bone: 'neck', k: 0.02 }, [28, 0, 0]);
      c.push(p => {
        const down = smooth(0.98, 0.74, p[1]), a = Math.atan2(p[0], p[2] - 0.03), wide = noise(p[0] * 4, p[1] * 1.6, p[2] * 4), knee = Math.hypot(p[0], (p[1] - 0.8) * 0.8, p[2] - 0.24), front = smooth(0.08, 0.2, p[2]) * smooth(0.86, 0.78, p[1]);
        const long = (0.0155 * down + 0.007 * smooth(1.06, 1.0, p[1]) * (1 - down)) * Math.sin(a * 9 + 6 * wide + p[1] * 4) * (1 + 0.15 * front) + 0.014 * down * (ridge([p[0], p[1] * 0.2, p[2]], 13, 2) - 0.6), pull = 0.011 * front * Math.sin(Math.atan2(p[0], 0.86 - p[1]) * 14 + 3 * wide) * smooth(0.05, 0.12, knee);
        const up = smooth(0.94, 1.0, p[1]), gather = 0.006 * up * Math.sin(Math.atan2(p[0], p[2] + 0.05) * 15 + 4 * noise(p[0] * 7, p[1] * 5, 3)) * smooth(1.24, 1.16, p[1]), crease = 0.007 * up * (ridge([p[0], p[1] * 0.8 - Math.abs(p[0]) * 0.6, p[2]], 12, 2) - 0.6);
        return long + pull + gather + crease; }, 0.035);
      for (let i = 0; i < 4; i++) c.ball([0.005 * (i % 2 ? 1 : -1), 1.232 - i * 0.043, 0.052 - 0.003 * i * i], 0.0105, { bone: 'chest', col: '#d3ccbd', gloss: 0.6, k: 0.003 });
      c.paint(p => clamp(1.3 * fbm(p, 5.5) + 0.05), { col: LINEN2 }).paint(p => clamp(1.7 * fbm(add(p, [4, 2, 9]), 3.6) - 0.05), { col: STAIN }).paint(p => 0.8 * smooth(0.56, 0.36, ridge([p[0], p[1] * 0.2, p[2]], 11, 2)) * smooth(1.05, 0.8, p[1]), { col: '#302b3a' });
      c.paint(p => 0.62 * smooth(0.98, 0.34, p[1]), { col: '#3a3450' }).paint(p => 0.8 * smooth(1.07, 1.02, p[1]) * smooth(0.7, 0.82, p[1]), { col: '#3b3748', gloss: 0.04 }).paint(p => 0.45 * smooth(0.0, 0.1, p[2]) * smooth(1.0, 0.92, p[1]) * smooth(0.6, 0.75, p[1]), { col: '#4a4454' }).paint(p => 0.85 * smooth(1.07, 1.0, p[1]) * smooth(0.66, 0.38, ridge([p[0], p[1] * 0.16, p[2] * 0.6], 15, 2)), { col: '#1d1928' }).paint(p => smooth(0.46, 0.14, p[1]), { wisp: 1 }).paint(p => smooth(0.45, 0.12, p[1]), { glow: 0.12 });
    }, tufts: [
      // kryza z futra ćmy
      { count: 535, where: p => (p[1] > 1.18 && p[1] < 1.335 && Math.abs(p[0]) < 0.19 ? 1 : 0), length: p => 0.085 + 0.05 * smooth(0.02, -0.1, p[2]), width: 0.0056, lay: 0.42, droop: 0.36, flow: p => [p[0] * 6, 0.3, p[2] > 0 ? 1 : -1], vary: 0.55, col: ['#2f2a36', DUST], gloss: 0.1, flap: 0.25, segs: 2 },
    ] },
    { name: 'rekawy', res: 0.0225, skin: { col: LINEN, gloss: 0.12 }, clay: c => {
      c.both((s, x) => { const n = s > 0 ? 'L' : 'P', [A, B, C] = ARM.map(x), e = lerp(B, C, 0.6); c.ball(add(A, x([0.0, -0.005, 0])), 0.066, { bone: [`arm${n}`, `arm${n}`], k: 0.05 }).limb(A, B, 0.054, 0.044, { bone: [`arm${n}`, `fore${n}`], k: 0.04 }).limb(B, e, 0.045, 0.08, { bone: `fore${n}`, k: 0.04 }).egg(add(lerp(B, e, 0.75), [0, -0.05, 0]), [0.06, 0.09, 0.06], { bone: `fore${n}`, k: 0.06 }).cut(limb(lerp(B, C, 0.36), lerp(B, C, 0.95), 0.03, 0.09), { col: '#15121b', k: 0.012 }); });
      c.push(p => 0.012 * (ridge([p[0] * 0.8, p[1] * 1.1, p[2] * 0.8], 13, 3) - 0.6) + 0.006 * Math.sin(p[0] * 70 + p[1] * 55 + 5 * noise(p[0] * 7, p[1] * 7, p[2] * 7)), 0.025).paint(p => clamp(1.3 * fbm(p, 6) + 0.1), { col: LINEN2 }).paint(p => clamp(1.7 * fbm(add(p, [4, 2, 9]), 4) - 0.05), { col: STAIN }).paint(p => smooth(0.16, 0.32, p[2]) * smooth(0.96, 0.87, p[1]), { wisp: 0.2 });
    } },
    { name: 'glowa', res: 0.0075, skin: { col: SKIN, bone: 'head', gloss: 0.34, glow: 0.055 }, clay: c => {
      c.egg(w([0, 1.518, 0.05]), [0.1, 0.108, 0.108]).egg(w([0, 1.436, 0.1]), [0.064, 0.074, 0.058], { k: 0.07 }).egg(w([0, 1.384, 0.13]), [0.023, 0.02, 0.022], { k: 0.045 });
      c.both((_s, x) => c.egg(w(x([0.058, 1.452, 0.122])), [0.026, 0.017, 0.024], { k: 0.04 }).ball(w(x([0.04, 1.58, 0.156])), 0.011, { k: 0.02, col: '#8f8496' }));
      // nos i zarys warg pod zarośniętą skórą
      c.limb(w([0, 1.515, 0.152]), w([0, 1.45, 0.174]), 0.0065, 0.0075, { k: 0.03 }).ball(w([0, 1.445, 0.177]), 0.0078, { k: 0.014 }).both((_s, x) => c.ball(w(x([0.0105, 1.441, 0.166])), 0.006, { k: 0.012 }));
      c.egg(w([0, 1.408, 0.142]), [0.03, 0.009, 0.018], { k: 0.022 }).egg(w([0, 1.396, 0.141]), [0.025, 0.008, 0.017], { k: 0.016 });
      c.egg(w([0, 1.537, 0.008]), [0.115, 0.115, 0.12], { k: 0.01, col: HAIR, gloss: 0.12, glow: 0 });
      // oczy: szeroko rozstawione migdały, za duże jak na ludzką twarz, obrysowane pyłem
      c.both((s, x) => c.egg(w(x([0.05, 1.499, 0.128])), [0.047, 0.044, 0.03], { k: 0.03 }).cut(egg(w(x([0.05, 1.497, 0.152])), [0.041, 0.034, 0.036], [0, 0, s * 9]), { col: '#120e18', gloss: 0.6, k: 0.009 }));
      c.both((_s, x) => c.tube([x([0.016, 1.512, 0.158]), x([0.036, 1.538, 0.16]), x([0.066, 1.543, 0.146]), x([0.093, 1.52, 0.118])].map(w), [0.006, 0.0085, 0.0085, 0.005], { k: 0.018 }, undefined, 4));
      c.tube([[0, 1.24, -0.01], [0, 1.31, 0.055], [0, 1.41, 0.13]], [0.05, 0.033, 0.04], { k: 0.035 }, ['chest', 'neck', 'head'], 4).both((_s, x) => c.limb(x([0.022, 1.27, 0.05]), x([0.034, 1.4, 0.135]), 0.0085, 0.008, { bone: ['neck', 'neck2'], k: 0.016 }));
      // skóra naciągnięta tam, gdzie powinny być usta
      c.push(un(p => { const m = smooth(0.046, 0.0, Math.abs(p[0])) * smooth(0.022, 0.004, Math.abs(p[1] - 1.402)) * smooth(0.12, 0.15, p[2]); return -0.0018 * m + 0.0017 * m * Math.sin(p[0] * 520 + 2 * noise(p[0] * 60, p[1] * 60, 0)) + 0.0009 * fbm(p, 48, 2); }), 0.008);
      c.paint(un(p => 0.85 * smooth(0.075, 0.042, Math.hypot(Math.abs(p[0]) - 0.052, (p[1] - 1.498) * 1.1, p[2] - 0.14))), { col: '#5d4d74' }).paint(un(p => { const x = Math.abs(p[0]) - 0.052 - 0.006 * Math.sin(p[1] * 90); return 0.8 * smooth(0.017, 0.004, Math.abs(x) + 0.006 * noise(p[0] * 300, p[1] * 40, 1)) * smooth(1.395, 1.455, p[1]) * smooth(1.49, 1.478, p[1]) * smooth(0.08, 0.1, p[2]); }), { col: '#3a3048' }).paint(un(p => { const s = Math.sign(p[0]) || 1, d = egg([0.05 * s, 1.497, 0.152], [0.041, 0.034, 0.036], [0, 0, s * 9])(p); return smooth(0.0125, 0.004, d + 0.004 * smooth(1.49, 1.47, p[1])); }), { col: '#120d1a', gloss: 0.3, glow: 0 }).paint(un(p => 0.65 * smooth(0.68, 0.84, ridge(p, 15, 2)) * smooth(0.05, 0.08, Math.abs(p[0]))), { col: VEIN }).paint(p => 0.5 * smooth(1.44, 1.3, p[1]), { col: '#8d8398' });
      c.paint(un(p => 0.5 * smooth(0.045, 0.012, Math.abs(p[0])) * smooth(0.02, 0.003, Math.abs(p[1] - 1.402)) * smooth(0.12, 0.15, p[2])), { col: '#7d6f8c', glow: 0.05 }).paint(un(p => smooth(0.036, 0.008, Math.hypot(p[0] * 0.8, (p[1] - 1.402) * 1.1)) * smooth(0.11, 0.14, p[2])), { bone: 'usta' });
      c.paint(un(p => Math.max(smooth(0.055, 0.03, p[2]) * smooth(1.42, 1.46, p[1]), smooth(1.55, 1.564, p[1] + 0.12 * Math.max(0, Math.abs(p[0]) - 0.02)))), { col: HAIR, gloss: 0.1, glow: 0 });
    }, tufts: [
      { count: 555, where: q => { const p = sub(q, HS); return p[1] > 1.43 && (p[2] < 0.045 || p[1] + 0.12 * Math.abs(p[0]) > 1.558) ? 1 : 0; }, length: 0.16, width: 0.0044, lay: 0.96, droop: 0.1, flow: (p, n) => { const f: V3 = [p[0] * 8, 0.1, -0.9], k = dot(f, n); return [f[0] - n[0] * k * 0.93, f[1] - n[1] * k * 0.93, f[2] - n[2] * k * 0.93]; }, vary: 0.6, col: [HAIR, '#2c2640'], gloss: 0.12, flap: 0.8, segs: 2 },
    ] },
    { name: 'dlonie', res: 0.0098, skin: { col: SKIN, gloss: 0.45, glow: 0.04 }, clay: c => c.both((s, x) => {
      const n = s > 0 ? 'L' : 'P', [, B, C] = ARM.map(x); c.limb(lerp(B, C, 0.35), C, 0.0245, 0.017, { bone: [`fore${n}`, `hand${n}`] }).egg(x([0.237, 0.992, 0.43]), [0.042, 0.0165, 0.047], { bone: `hand${n}`, k: 0.025 }, [14, 0, 0]);
      for (const [k, q] of FING) { const p = q.map(x), b = (i: number) => `f${k}${i}${n}`; c.limb(lerp(C, p[0], 0.45), p[0], 0.0085, 0.0098, { bone: `hand${n}`, k: 0.014 }); for (let i = 0; i < 3; i++) c.limb(p[i], p[i + 1], 0.0096 - i * 0.0008, 0.0088 - i * 0.001, { bone: b(i + 1), k: 0.006 }).ball(p[i], 0.0122 - i * 0.0012, { bone: b(i + 1), k: 0.009 }); c.limb(p[3], add(p[3], [0, -0.05, -0.018]), 0.0068, 0.0042, { bone: b(3), k: 0.004, col: SOOT, gloss: 0.8 }); }
      c.push(p => 0.0011 * fbm(p, 55, 2), 0.004).paint(p => 0.6 * smooth(0.62, 0.82, ridge(p, 22, 2)), { col: VEIN }).paint(p => smooth(0.91, 0.71, p[1]), { col: SOOT, gloss: 0.6, glow: 0 });
    }) },
  ],
};
