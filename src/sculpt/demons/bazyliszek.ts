import { add, ball, clamp, egg, fbm, lerp, limb, noise, norm, plane, ridge, smooth, type Bone, type Clay, type Sculpt, type V3 } from '../clay.ts';
import { CHEST, EYE, EYE_R, HIPS, LEG, NECK, PALCE, POWIEKI, SKULL, WAZ, WING, ZAWIESZKI, ZEBY, gruby, naSznurze, zab } from './bazyliszek/miary.ts';

const SKIN = '#a39ba2', DEEP = '#6a6273', PALE = '#c2b6ab', RAW = '#8f5f68', FLESH = '#a3485a', TIP = '#d79a98', HORN = '#a08f6c', DARK = '#1b181b', SCALE = '#9d9070', TERAZZO = '#8b8780', LID = '#a897a2';
/** Gniazda faktur (materiał w grze): 0 skóra, 1 lastryko, 3 pióro, 4 mięso, 5 róg. */
const M = { skora: 0, lastryko: 1, pioro: 3, mieso: 4, rog: 5 };
const mir = (s: number, p: V3): V3 => [p[0] * s, p[1], p[2]], S = (x: number, y: number, z: number): V3 => [SKULL[0] + x, SKULL[1] + y, SKULL[2] + z];
const step = WAZ.L / (WAZ.n - 1), spine = (i: number): V3 => [0, WAZ.y, WAZ.z - i * step];

const bones: Bone[] = [
  { name: 'root', at: [0, 0, 0] }, { name: 'hips', at: HIPS, parent: 'root' }, { name: 'chest', at: CHEST, parent: 'root' },
  ...NECK.slice(0, 4).map((at, i): Bone => ({ name: `neck${i + 1}`, at, parent: 'root' })), { name: 'head', at: NECK[4], parent: 'root' },
  { name: 'jaw', at: S(0, -0.075, 0.06), parent: 'head' }, { name: 'gular', at: S(0, -0.12, 0.05), parent: 'head' }, { name: 'tongue1', at: S(0, -0.085, 0.16), parent: 'jaw' }, { name: 'tongue2', at: S(0, -0.085, 0.26), parent: 'tongue1' }, { name: 'tongue3', at: S(0, -0.085, 0.36), parent: 'tongue2' },
  ...Array.from({ length: ZEBY }, (_, i): Bone => ({ name: `kor${i}`, at: zab(i).at, parent: 'head' })),
  ...Object.entries(ZAWIESZKI).map(([name, a]): Bone => ({ name, at: naSznurze(a), parent: 'neck2' })),
  ...(['L', 'P'] as const).flatMap((n): Bone[] => { const s = n === 'L' ? 1 : -1; return [
    { name: `lid${n}`, at: mir(s, EYE), parent: 'head' }, { name: `low${n}`, at: mir(s, EYE), parent: 'head' }, { name: `brow${n}`, at: mir(s, S(0.09, 0.12, 0.12)), parent: 'head' }, { name: `wattle${n}`, at: mir(s, S(0.05, -0.14, 0.14)), parent: 'jaw' },
    { name: `leg${n}`, at: mir(s, LEG[0]), parent: 'root' }, { name: `knee${n}`, at: mir(s, LEG[1]), parent: 'root' }, { name: `hock${n}`, at: mir(s, LEG[2]), parent: 'root' }, { name: `foot${n}`, at: mir(s, LEG[3]), parent: 'root' }, { name: `toe${n}`, at: mir(s, add(LEG[3], [0, -0.01, 0.075])), parent: `foot${n}` }, { name: `tip${n}`, at: mir(s, add(LEG[3], [0, -0.02, 0.17])), parent: `toe${n}` },
    { name: `wing1${n}`, at: mir(s, WING[0]), parent: 'chest' }, { name: `wing2${n}`, at: mir(s, WING[1]), parent: `wing1${n}` }, ...PALCE.map((_, i): Bone => ({ name: `pal${n}${i}`, at: mir(s, WING[2]), parent: `wing2${n}` })),
  ]; }),
  ...Array.from({ length: WAZ.n }, (_, i): Bone => ({ name: `w${i}`, at: spine(i), parent: 'root' })),
];

const patchy = (p: V3) => fbm(add(p, [5, 2, 9]), 4.6, 2);
const deg = Math.PI / 180;

/** Kogut do pasa, wąż od pasa, koronę ma własną. Oczy trzyma zamknięte z grzeczności. */
export const sculpt: Sculpt = {
  id: 'bazyliszek', bones,
  eyes: [1, -1].map(s => ({ bone: 'head', at: mir(s, EYE), r: EYE_R, iris: '#ff4fe0', white: '#c2b68c', pupil: 'slit' as const, glow: 0.9, irisSize: 0.7, dir: [s * 0.3, 0, 0.95] as V3 })),
  parts: [
    { name: 'tors', res: 0.028, skin: { col: SKIN, gloss: 0.34, slot: M.skora }, clay: torso, tufts: [
      { count: 330, where: (p, n) => clamp(0.2 + 2.1 * (patchy(p) + 0.1)) * (p[1] > 1.12 ? 0 : 1) * (n[1] < -0.8 ? 0.3 : 1), length: p => 0.15 + 0.1 * smooth(0.95, 0.65, p[1]), width: 0.021, lay: 0.88, droop: 0.22, flow: p => [p[0] * 1.4, -1, -0.55], vary: 0.55, shape: 'feather', segs: 2, col: ['#15191b', '#48504c'], gloss: 0.6, flap: 0.08, slot: M.pioro },
      { count: 250, where: p => (p[1] > 1.06 && p[1] < 1.62 ? clamp(0.25 + 1.9 * patchy([p[0] * 1.4, p[1] * 1.3, p[2] * 1.4])) * smooth(0.36, 0.2, p[2]) : 0), length: p => 0.13 + 0.12 * smooth(1.6, 1.1, p[1]), width: 0.015, lay: 0.84, droop: 0.26, flow: p => [p[0] * 2.2, -1, -0.25], vary: 0.6, shape: 'feather', segs: 2, col: ['#1b1f20', '#8a8576'], gloss: 0.55, flap: 0.16, slot: M.pioro },
      { count: 60, where: p => (p[1] < 0.8 && p[2] > -0.3 && Math.abs(p[0]) > 0.07 ? 1 : 0), length: 0.17, width: 0.026, lay: 0.9, droop: 0.3, flow: p => [p[0] * 1.2, -0.7, -1], vary: 0.4, shape: 'feather', segs: 2, col: ['#121618', '#3c4643'], gloss: 0.6, flap: 0.1, slot: M.pioro },
    ] },
    { name: 'waz', res: 0.046, skin: { col: TERAZZO, gloss: 0.42, slot: M.lastryko }, clay: snake },
    { name: '_nogi', res: 0.022, skin: { col: SCALE, gloss: 0.4, slot: M.rog }, clay: legs, tufts: [{ count: 110, where: p => smooth(0.5, 0.6, p[1]), length: 0.17, width: 0.021, lay: 0.86, droop: 0.4, flow: p => [p[0] > 0 ? 0.3 : -0.3, -1, -0.2], vary: 0.5, shape: 'feather', segs: 2, col: ['#15191b', '#454c49'], gloss: 0.6, flap: 0.12, slot: M.pioro }] },
    { name: 'glowa', res: 0.0145, skin: { col: SKIN, bone: 'head', gloss: 0.36, slot: M.skora }, clay: head, tufts: [{ count: 90, where: (p, n) => (p[2] < SKULL[2] - 0.02 && p[1] < SKULL[1] + 0.05 && n[2] < 0.3 ? 0.8 : 0), length: 0.1, width: 0.011, lay: 0.72, droop: 0.3, flow: p => [p[0] * 3, -0.6, -0.8], vary: 0.7, shape: 'feather', segs: 2, col: ['#1b1f20', '#8a8576'], gloss: 0.5, flap: 0.2, slot: M.pioro }] },
    { name: '_powieki', res: 0.0125, skin: { col: LID, gloss: 0.42, slot: M.skora }, clay: lids },
    { name: 'korona', res: 0.0155, skin: { col: FLESH, bone: 'head', gloss: 0.5, slot: M.mieso }, clay: crown },
    { name: 'skrzydla', res: 0.02, skin: { col: SKIN, gloss: 0.4, slot: M.skora }, clay: wings },
  ],
};

function torso(c: Clay) {
  c.egg([0, 0.76, -0.08], [0.205, 0.2, 0.25], { bone: 'hips' }, [-18, 0, 0]).egg([0, 0.93, 0.06], [0.235, 0.23, 0.225], { bone: 'chest', k: 0.14 }, [-28, 0, 0]).limb([0, 0.75, -0.1], [0, 0.74, -0.42], 0.2, 0.19, { bone: ['hips', 'w1'], k: 0.12 });
  // mostek i mięśnie piersi
  c.limb([0, 1.02, 0.25], [0, 0.72, 0.18], 0.03, 0.045, { bone: 'chest', k: 0.12 }); c.both((_s, x) => c.egg(x([0.1, 0.94, 0.16]), [0.1, 0.15, 0.1], { bone: 'chest', k: 0.07 }, [-24, 0, 0]));
  for (let i = 0; i < 8; i++) { const t = i / 7, p = lerp([0, 1.12, -0.06], [0, 0.9, -0.32], t); c.ball([0, p[1] + 0.03 * Math.sin(t * 3.1), p[2]], 0.034, { bone: t < 0.5 ? 'chest' : 'hips', k: 0.05 }); }
  c.both((s, x) => { const n = s > 0 ? 'L' : 'P'; c.ball(x([0.15, 0.73, 0.0]), 0.12, { bone: 'hips', k: 0.1 }).limb(x([0.1, 1.03, 0.02]), x(WING[0]), 0.075, 0.055, { bone: ['chest', `wing1${n}`], k: 0.08 }); });
  // szyja: gruba, z fałdami i ścięgnami
  c.tube([[0, 0.98, 0.07], ...NECK, S(0, -0.02, -0.03)], [0.17, 0.142, 0.112, 0.1, 0.1, 0.108, 0.11], { k: 0.09 }, ['chest', 'neck1', 'neck2', 'neck3', 'neck4', 'head', 'head'], 4);
  c.both((_s, x) => c.tube([x([0.1, 1.06, 0.2]), x([0.066, 1.24, 0.255]), x([0.058, 1.4, 0.265]), x([0.066, 1.56, 0.235]), x([0.08, 1.68, 0.2])], [0.03, 0.022, 0.019, 0.02, 0.024], { k: 0.035 }, ['neck1', 'neck2', 'neck3', 'neck4', 'head'], 4));
  // wole: ciężki worek u nasady szyi
  c.egg([0, 1.05, 0.245], [0.105, 0.105, 0.075], { bone: 'neck1', k: 0.09 }, [-20, 0, 0]);
  c.push(p => (p[1] > 1.04 ? 0.0095 * noise(p[0] * 9 + 5, p[1] * 8, p[2] * 9) * Math.sin(p[1] * 92 + 16 * p[2] + 8 * noise(p[0] * 7, p[1] * 5, p[2] * 7)) : 0) + 0.004 * fbm(p, 30, 2), 0.016);
  c.push(p => { const side = smooth(0.1, 0.18, Math.abs(p[0])) * smooth(-0.24, -0.12, p[2]) * smooth(0.24, 0.14, p[2]) * smooth(0.68, 0.76, p[1]) * smooth(1.08, 0.98, p[1]); return 0.012 * side * Math.sin((p[2] - 0.5 * (p[1] - 0.8)) * 82); }, 0.02);
  c.paint(p => clamp(fbm(p, 6) * 1.3 + 0.15), { col: DEEP }).paint(p => 0.75 * smooth(0.5, 0.78, ridge(p, 7, 2)), { col: RAW }).paint(p => 0.7 * smooth(0.18, 0.27, p[2]) * smooth(0.8, 1, p[1]), { col: PALE });
  c.paint(p => smooth(-0.02, 0.2, patchy(p)) * smooth(1.12, 0.98, p[1]), { col: '#2b302f', gloss: 0.5 });
}
function snake(c: Clay) {
  const at = (p: V3) => Math.max(0, WAZ.z - p[2]);
  for (let i = 0; i < WAZ.n - 1; i++) { const a = add(spine(i), [0, 0, i ? 0 : -0.06]), b = spine(i + 1); c.limb(a, b, gruby(at(a)), gruby(at(b)), { bone: [`w${i}`, `w${i + 1}`], k: 0.02 }); }
  // spłaszczony spód ze stopniami, kant wzdłuż grzbietu, tłuste miejsca
  c.push(p => { const s = at(p), r = gruby(s), y = (p[1] - WAZ.y) / r, low = smooth(-0.45, -0.8, y), f = (s / 0.092) % 1; return r * (-0.13 * low + 0.055 * smooth(0.12, 0, Math.abs(p[0]) / r) * smooth(0.6, 0.95, y)) + low * 0.012 * (0.5 - f) * smooth(0, 0.12, f) + 0.012 * r * 5 * fbm([p[0] * 0.5, 3, p[2]], 2.1, 2); }, 0.04);
  c.paint(p => { const r = gruby(at(p)); return smooth(-0.3, -0.52, (p[1] - WAZ.y) / r); }, { col: '#cbbf9f', gloss: 0.55 }).paint(p => { const s = at(p), r = gruby(s), f = (s / 0.092) % 1; return smooth(-0.3, -0.52, (p[1] - WAZ.y) / r) * (smooth(0.1, 0, f) + smooth(0.9, 1, f)) * 0.8; }, { col: '#4a3a40' });
  c.paint(p => 0.5 * smooth(-0.1, 0.35, fbm(p, 3.2, 3)) * smooth(-0.3, -0.1, (p[1] - WAZ.y) / gruby(at(p))), { col: '#55534f' }).paint(p => smooth(WAZ.L - 0.55, WAZ.L - 0.1, at(p)), { col: DEEP, wisp: 0.25, gloss: 0.4 });
}
function legs(c: Clay) {
  c.both((s, x) => {
    const n = s > 0 ? 'L' : 'P', [H, K, A, F] = LEG.map(x);
    c.limb(add(H, [0, 0.03, 0]), K, 0.118, 0.066, { bone: [`leg${n}`, `leg${n}`], col: DEEP, slot: M.skora, k: 0.03 }).limb(K, A, 0.058, 0.036, { bone: `knee${n}`, k: 0.035 }).ball(K, 0.062, { bone: `knee${n}`, k: 0.03 }).ball(A, 0.044, { bone: `hock${n}`, k: 0.025 }).limb(A, F, 0.033, 0.037, { bone: `hock${n}`, k: 0.018 }).ball(F, 0.043, { bone: `foot${n}`, k: 0.025 });
    // ostroga
    c.tube([lerp(A, F, 0.45), add(lerp(A, F, 0.5), [0, 0.0, -0.075]), add(lerp(A, F, 0.32), [0, 0.03, -0.135])], [0.024, 0.017, 0.003], { bone: `hock${n}`, k: 0.012, col: DARK, gloss: 0.7 }, undefined, 4);
    const toe = (a: number, L: number, back = false) => { const r = a * deg, d: V3 = [Math.sin(r) * s, 0, Math.cos(r)], at = (k: number, y: number): V3 => [F[0] + d[0] * L * k, F[1] + y, F[2] + d[2] * L * k], b1 = back ? `foot${n}` : `toe${n}`, b2 = back ? `foot${n}` : `tip${n}`;
      c.tube([at(0, 0), at(0.36, 0.012)], [0.032, 0.029], { bone: `foot${n}`, k: 0.022 }, undefined, 2).tube([at(0.36, 0.012), at(0.7, -0.012)], [0.028, 0.024], { bone: b1, k: 0.014 }, undefined, 2).tube([at(0.7, -0.012), at(0.92, -0.006)], [0.024, 0.02], { bone: b2, k: 0.012 }, undefined, 2).ball(at(0.38, 0.006), 0.032, { bone: b1, k: 0.016 }).ball(at(0.72, -0.012), 0.028, { bone: b2, k: 0.014 }).tube([at(0.9, -0.002), at(1.12, 0.024), at(1.36, -0.034)], [0.018, 0.0155, 0.002], { bone: b2, k: 0.006, col: DARK, gloss: 0.75 }, undefined, 4); };
    toe(0, 0.225); toe(38, 0.195); toe(-36, 0.19); toe(178, 0.13, true);
  });
  c.push(p => (p[1] < 0.58 ? 0.0036 * Math.sin(p[1] * 150 + (p[1] < 0.08 ? p[2] * 120 : 0)) : 0), 0.009).paint(p => clamp(0.75 * fbm(p, 11) + 0.22 * Math.max(0, Math.sin(p[1] * 150)) * smooth(0.6, 0.5, p[1])), { col: '#4d4638' }).paint(p => smooth(0.56, 0.66, p[1]), { col: '#2b302f', gloss: 0.5 });
}
function head(c: Clay) {
  c.egg(SKULL, [0.168, 0.142, 0.182]).egg(S(0, 0.05, 0.0), [0.14, 0.098, 0.15], { k: 0.05 }).egg(S(0, -0.06, 0.03), [0.13, 0.085, 0.14], { k: 0.06 });
  c.both((_s, x) => c.egg(x(S(0.112, -0.062, 0.05)), [0.07, 0.062, 0.095], { k: 0.05 }, [0, 0, 12]));
  // oczodoły, w których siedzą powieki
  c.both((_s, x) => c.cut(ball(x(EYE), EYE_R + 0.037), { col: '#2b2229', gloss: 0.7, k: 0.02 }));
  // brwi: ciężki okap nad każdym okiem
  c.both((s, x) => c.tube([x(S(0.03, 0.098, 0.19)), x(S(0.082, 0.138, 0.2)), x(S(0.155, 0.13, 0.14)), x(S(0.2, 0.082, 0.045))], [0.018, 0.024, 0.023, 0.012], { bone: `brow${s > 0 ? 'L' : 'P'}`, k: 0.045 }, undefined, 4).tube([x(S(0.045, -0.035, 0.215)), x(S(0.11, -0.07, 0.195)), x(S(0.182, -0.034, 0.1))], [0.014, 0.022, 0.014], { k: 0.026 }, undefined, 4));
  // górny dziób: gruby, garbaty, z hakiem
  c.tube([S(0, 0.0, 0.13), S(0, 0.012, 0.235), S(0, -0.004, 0.335), S(0, -0.055, 0.415), S(0, -0.135, 0.438)], [0.098, 0.082, 0.064, 0.039, 0.005], { col: HORN, gloss: 0.5, slot: M.rog, k: 0.026 }).tube([S(0, 0.07, 0.17), S(0, 0.084, 0.26), S(0, 0.05, 0.35), S(0, -0.03, 0.44)], [0.026, 0.024, 0.02, 0.012], { col: HORN, gloss: 0.5, slot: M.rog, k: 0.03 });
  c.cut(p => Math.max(plane(S(0, -0.064 - 0.075 * smooth(0.36, 0.44, p[2] - SKULL[2]) + 0.012 * Math.sin((p[2] - SKULL[2]) * 40), 0), [0, 1, 0])(p), plane(S(0, 0, 0.13), [0, 0, -1])(p), Math.abs(p[0]) - 0.11), { col: '#4b1d33', gloss: 0.85, slot: M.mieso, k: 0.008 });
  // żuchwa i paszcza
  c.tube([S(0, -0.108, 0.08), S(0, -0.12, 0.2), S(0, -0.118, 0.3), S(0, -0.1, 0.378)], [0.078, 0.062, 0.042, 0.01], { bone: 'jaw', col: HORN, gloss: 0.48, slot: M.rog, k: 0.012 });
  c.cut(egg(S(0, -0.07, 0.22), [0.05, 0.034, 0.16]), { col: '#4b1d33', gloss: 0.9, glow: 0.35, slot: M.mieso, k: 0.008 }).ball(S(0, -0.075, 0.09), 0.042, { bone: 'head', col: '#7a2f63', glow: 0.8, slot: M.mieso, k: 0.01 });
  c.both((_s, x) => c.cut(limb(x(S(0.05, 0.03, 0.27)), x(S(0.058, 0.02, 0.318)), 0.0125, 0.006), { col: DARK, k: 0.008 }));
  // podgardle: worek, dwa korale i fałdy
  c.egg(S(0, -0.155, 0.045), [0.092, 0.088, 0.088], { bone: 'gular', col: RAW, k: 0.055 }).egg(S(0, -0.235, 0.03), [0.034, 0.085, 0.06], { bone: 'gular', col: FLESH, slot: M.mieso, k: 0.05 });
  c.both((s, x) => { const b = `wattle${s > 0 ? 'L' : 'P'}`; c.egg(x(S(0.052, -0.19, 0.15)), [0.02, 0.065, 0.034], { bone: b, col: FLESH, slot: M.mieso, k: 0.022 }, [8, 0, s * 7]).egg(x(S(0.062, -0.275, 0.15)), [0.026, 0.06, 0.044], { bone: b, col: FLESH, slot: M.mieso, k: 0.03 }, [10, 0, s * 5]); });
  // blade zausznice
  c.both((_s, x) => c.egg(x(S(0.158, -0.065, -0.015)), [0.024, 0.056, 0.042], { col: PALE, k: 0.02 }));
  const face = (p: V3) => smooth(0.2, 0.14, p[2] - SKULL[2]);
  c.push(p => face(p) * (0.0045 * Math.sin((p[1] * 0.9 + p[2] * 0.4) * 135 + 6 * fbm(p, 9, 2)) + 0.004 * fbm(p, 42, 2)) + (1 - face(p)) * 0.003 * ridge([p[0] * 2, p[1] * 2, p[2] * 0.6], 22, 2), 0.011);
  c.paint(p => face(p) * clamp(fbm(p, 8) * 1.25 + 0.2), { col: DEEP }).paint(p => face(p) * 0.7 * smooth(0.55, 0.8, ridge(p, 11, 2)), { col: RAW }).paint(p => 0.85 * smooth(0.36, 0.43, p[2] - SKULL[2]), { col: '#5a4e3d' }).paint(p => (1 - face(p)) * 0.75 * smooth(0.6, 0.85, ridge([p[0] * 2, p[1] * 2, p[2] * 0.5], 17, 2)), { col: '#40382c' });
  c.both((_s, x) => { const e = x(EYE); c.paint(p => 0.85 * smooth(0.135, 0.105, Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2])), { col: '#5a3448' }); });
}
/** Powieki: grube, pomarszczone skorupy na gałkach. Wyrzeźbione rozchylone, zamyka je ruch. */
function lids(c: Clay) {
  c.both((s, x) => {
    const n = s > 0 ? 'L' : 'P', e = x(EYE), out = norm([s * 0.3, 0, 0.95]);
    /** Wysokość kątowa punktu nad poziomem oka, mierzona od przodu. */
    const el = (p: V3) => { const q: V3 = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], f = q[0] * out[0] + q[2] * out[2]; return Math.atan2(q[1], f) / deg; }, rad = (p: V3) => Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]), side = (p: V3) => Math.abs((p[0] - e[0]) * out[2] - (p[2] - e[2]) * out[0]) / EYE_R;
    const cap = (r: number, t: number, lo: (p: V3) => number, hi: (p: V3) => number) => (p: V3) => { const a = el(p), R = rad(p), d = Math.abs(R - r) - t; return Math.max(d, (lo(p) - a) * deg * R * 0.8, (a - hi(p)) * deg * R * 0.8); };
    c.form(p => { const a = el(p), rim = smooth(26, 0, a - POWIEKI.gora); return cap(EYE_R * 1.145, 0.0105 + 0.0085 * rim, q => POWIEKI.gora + 6 * side(q) ** 2, () => 176)(p); }, e, EYE_R * 1.36, { bone: `lid${n}`, k: 0.001 });
    c.form(p => { const a = el(p), rim = smooth(20, 0, POWIEKI.dol - a); return cap(EYE_R * 1.085, 0.0085 + 0.007 * rim, () => -140, q => POWIEKI.dol + 4 * side(q) ** 2)(p); }, e, EYE_R * 1.3, { bone: `low${n}`, col: '#8d7383', k: 0.001 });
    c.paint(p => (rad(p) < EYE_R * 1.5 ? Math.max(smooth(10, 2, Math.abs(el(p) - POWIEKI.gora)), smooth(9, 2, Math.abs(el(p) - POWIEKI.dol))) : 0) * 0.9, { col: '#b56a86', gloss: 0.8 });
    c.push(p => (rad(p) < EYE_R * 1.5 ? 0.0032 * Math.sin(el(p) * 0.42 + 2.4 * noise(p[0] * 26, p[1] * 26, p[2] * 26)) * smooth(4, 20, Math.abs(el(p) - POWIEKI.gora)) : 0), 0.006);
  });
  c.push(p => 0.0016 * fbm(p, 60, 2), 0.004).paint(p => 0.4 * smooth(0.0, 0.5, fbm(p, 19, 2)), { col: '#85758a' });
}
/** Korona: mięsisty pierścień, z którego wyrastają szerokie płaty grzebienia, spiczaste i powyginane. */
function crown(c: Clay) {
  c.torus(S(0, 0.102, -0.03), 0.108, 0.034, { k: 0.02 }).egg(S(0, 0.09, -0.03), [0.115, 0.045, 0.12], { k: 0.03 });
  for (let i = 0; i < ZEBY; i++) {
    const z = zab(i), t: V3 = [z.out[2], 0, -z.out[0]], h = z.h; // płat: x wzdłuż obwodu, y w górę, o na zewnątrz
    c.form(p => { const q: V3 = [p[0] - z.at[0], p[1] - z.at[1], p[2] - z.at[2]], u = clamp(q[1] / h, -0.3, 1.2), x = q[0] * t[0] + q[2] * t[2] - z.bend * Math.max(0, u) ** 2, o = q[0] * z.out[0] + q[2] * z.out[2] - 0.04 * Math.max(0, u) ** 1.8 + 0.006 * Math.sin(x * 60 + i), w = 0.082 * Math.max(0, 1 - Math.max(0, u)) ** 0.8 * (1 + 0.09 * Math.sin(u * 12 + i * 2)), g = 0.021 - 0.009 * clamp(u) + 0.004 * smooth(0.7, 0.95, u); return Math.max((Math.hypot(Math.max(0, Math.abs(x) - w + 0.006), o) - g) * 0.7, (q[1] - h) * 0.8, -0.05 - q[1]); }, add(z.at, [0, h / 2, 0]), h * 0.62 + 0.03, { bone: `kor${i}`, k: 0.022 });
  }
  c.push(p => 0.0036 * fbm(p, 34, 2) + 0.0026 * Math.sin(p[1] * 95 + 7 * noise(p[0] * 12, p[1] * 4, p[2] * 12)), 0.008).paint(p => smooth(0.05, 0.42, fbm(p, 14, 2)) * 0.6, { col: '#6d3446' }).paint(p => 0.8 * smooth(SKULL[1] + 0.2, SKULL[1] + 0.34, p[1]), { col: TIP });
}
function wings(c: Clay) {
  c.both((s, x) => {
    const n = s > 0 ? 'L' : 'P'; c.limb(x(WING[0]), x(WING[1]), 0.05, 0.034, { bone: `wing1${n}` }).ball(x(WING[1]), 0.04, { bone: `wing2${n}`, k: 0.03 }).limb(x(WING[1]), x(WING[2]), 0.032, 0.026, { bone: `wing2${n}`, k: 0.02 }).ball(x(WING[2]), 0.032, { bone: `wing2${n}`, k: 0.02 });
    PALCE.forEach((e, i) => c.tube([x(WING[2]), x(add(lerp(WING[2], e, 0.5), [0, 0.03 - 0.02 * i, 0.012])), x(e)], [0.022, 0.0155, 0.006], { bone: `pal${n}${i}`, k: 0.016 }, undefined, 4));
    c.tube([x(WING[2]), x(add(WING[2], [0.02, 0.055, 0.03])), x(add(WING[2], [0.0, 0.085, 0.07]))], [0.016, 0.012, 0.002], { bone: `wing2${n}`, col: DARK, gloss: 0.7, slot: M.rog, k: 0.008 }, undefined, 3);
  });
  c.push(p => 0.004 * fbm(p, 26, 2), 0.008).paint(p => clamp(fbm(p, 8) + 0.35), { col: DEEP });
}
