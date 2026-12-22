import { add, ball, clamp, egg, fbm, lerp, limb, mul, noise, norm, rand, rgb, ridge, smooth, type Bone, type Clay, type Sculpt, type V3 } from '../clay.ts';

const WOOD = '#8a7058', BARK = '#3a2b22', PITH = '#b59b7c', CREV = '#1c1310', CLOTH = '#2c2528', RAG = '#4d2226', RAG2 = '#4a443a', CAP = '#8f1f22', CAP2 = '#4e1216', STRAW = '#a08550', SWAD = '#7d7262', THREAD = '#0f0b0c';
/** Prawa ręka zwisa do kolan, lewa trzyma zawiniątko. */
const ARMP: V3[] = [[-0.27, 1.72, 0.0], [-0.5, 1.3, 0.04], [-0.47, 0.88, 0.2]], ARML: V3[] = [[0.27, 1.72, 0.0], [0.53, 1.38, 0.08], [0.26, 1.2, 0.41]];
const FP: [string, V3[]][] = [
  ['A', [[-0.425, 0.8, 0.27], [-0.4, 0.68, 0.33], [-0.395, 0.55, 0.33], [-0.41, 0.43, 0.28]]], ['A', [[-0.46, 0.79, 0.28], [-0.455, 0.66, 0.35], [-0.45, 0.51, 0.35], [-0.455, 0.37, 0.29]]],
  ['B', [[-0.495, 0.79, 0.27], [-0.51, 0.67, 0.33], [-0.515, 0.53, 0.33], [-0.51, 0.4, 0.28]]], ['B', [[-0.525, 0.8, 0.245], [-0.56, 0.7, 0.29], [-0.575, 0.58, 0.29], [-0.57, 0.47, 0.25]]],
  ['T', [[-0.42, 0.84, 0.22], [-0.355, 0.76, 0.26], [-0.33, 0.67, 0.26], [-0.33, 0.59, 0.23]]],
];
const FL: [string, V3[]][] = [
  ['A', [[0.215, 1.225, 0.455], [0.12, 1.25, 0.47], [0.05, 1.27, 0.43], [0.0, 1.27, 0.37]]], ['A', [[0.215, 1.19, 0.46], [0.115, 1.2, 0.485], [0.04, 1.215, 0.45], [-0.015, 1.215, 0.38]]],
  ['B', [[0.22, 1.155, 0.455], [0.125, 1.15, 0.475], [0.055, 1.155, 0.44], [0.0, 1.15, 0.38]]], ['B', [[0.225, 1.125, 0.44], [0.145, 1.1, 0.455], [0.085, 1.095, 0.425], [0.04, 1.09, 0.38]]],
];
const pair = (l: [string, V3[]][], k: string): V3[] => { const q = l.filter(f => f[0] === k).map(f => f[1]); return [0, 1, 2].map(i => (q.length > 1 ? lerp(q[0][i], q[1][i], 0.5) : q[0][i])); };
/** Spódnica: dziesięć łańcuchów dookoła. */
const SK = 10, ring = (i: number, y: number, r: number): V3 => { const a = (i / SK) * Math.PI * 2; return [Math.sin(a) * r, y, -0.03 + Math.cos(a) * r * 0.86]; };
/** Drobne rączki spod chusty: bark, łokieć, dłoń. */
const TINY: V3[][] = [
  [[-0.12, 1.58, 0.2], [-0.22, 1.5, 0.33], [-0.13, 1.45, 0.45]], [[-0.15, 1.4, 0.2], [-0.29, 1.33, 0.3], [-0.26, 1.42, 0.42]], [[-0.1, 1.24, 0.2], [-0.2, 1.12, 0.33], [-0.1, 1.06, 0.42]],
  [[0.06, 1.62, 0.2], [0.13, 1.6, 0.34], [0.06, 1.66, 0.45]], [[0.03, 1.12, 0.22], [0.1, 1.0, 0.35], [0.02, 0.98, 0.45]], [[0.2, 1.1, 0.18], [0.32, 1.02, 0.28], [0.36, 1.1, 0.38]],
];
const CAPAT: V3 = [0.0, 2.105, 0.27];
/** Uśmiech: środek szczeliny w zależności od x. */
const grin = (x: number) => 1.866 + 3.4 * x * x + 0.006 * Math.sin(x * 30), WIDE = 0.108;
/** Pierwszy punkt powierzchni na drodze z p w kierunku d. */
const hit = (c: Clay, p: V3, d: V3, out = 0): V3 => { let q = p; for (let i = 0; i < 60; i++) { const v = c.dist(q); if (v < 0.0008) break; q = add(q, mul(d, Math.max(0.0006, v * 0.7))); } return add(q, mul(d, -out)); };
/** Słoje i spękania korzenia. */
const grain = (p: V3) => ridge([p[0] * 1.5 + 0.12 * Math.sin(p[1] * 17), p[1] * 0.42, p[2] * 1.3], 19, 3);

export const sculpt: Sculpt = {
  id: 'mamuna',
  bones: [
    { name: 'root', at: [0, 0, 0] }, { name: 'hips', at: [0, 0.98, -0.05], parent: 'root' }, { name: 'spine', at: [0, 1.28, -0.1], parent: 'hips' }, { name: 'chest', at: [0, 1.6, -0.12], parent: 'spine' }, { name: 'neck1', at: [0, 1.83, 0.06], parent: 'chest' }, { name: 'neck2', at: [0, 1.88, 0.18], parent: 'neck1' }, { name: 'head', at: [0, 1.92, 0.29], parent: 'neck2' }, { name: 'jaw', at: [0, 1.88, 0.35], parent: 'head' },
    { name: 'cap', at: CAPAT, parent: 'head' }, { name: 'cap2', at: [-0.03, 2.22, 0.24], parent: 'cap' }, { name: 'fern1', at: [0.12, 2.12, 0.3], parent: 'cap' }, { name: 'fern2', at: [0.2, 2.27, 0.27], parent: 'fern1' }, { name: 'fern3', at: [0.31, 2.38, 0.2], parent: 'fern2' },
    { name: 'armP', at: ARMP[0], parent: 'chest' }, { name: 'foreP', at: ARMP[1], parent: 'armP' }, { name: 'handP', at: ARMP[2], parent: 'foreP' }, { name: 'armL', at: ARML[0], parent: 'chest' }, { name: 'foreL', at: ARML[1], parent: 'armL' }, { name: 'handL', at: ARML[2], parent: 'foreL' },
    ...['A', 'B', 'T'].flatMap((k): Bone[] => pair(FP, k).map((p, i) => ({ name: `f${k}${i + 1}P`, at: p, parent: i ? `f${k}${i}P` : 'handP' }))), ...['A', 'B'].flatMap((k): Bone[] => pair(FL, k).map((p, i) => ({ name: `f${k}${i + 1}L`, at: p, parent: i ? `f${k}${i}L` : 'handL' }))),
    { name: 'baby', at: [0.24, 1.28, 0.27], parent: 'chest' }, { name: 'babyhead', at: [0.4, 1.42, 0.3], parent: 'baby' }, { name: 'babyL', at: [0.35, 1.38, 0.38], parent: 'baby' }, { name: 'babyP', at: [0.28, 1.36, 0.39], parent: 'baby' },
    ...TINY.flatMap((l, i): Bone[] => l.map((p, k) => ({ name: `t${i}${'abc'[k]}`, at: p, parent: k ? `t${i}${'abc'[k - 1]}` : i % 3 === 2 || i === 4 ? 'spine' : 'chest' }))),
    ...Array.from({ length: SK }, (_, i): Bone[] => [{ name: `sk${i}1`, at: ring(i, 0.92, 0.27), parent: 'hips' }, { name: `sk${i}2`, at: ring(i, 0.6, 0.36), parent: `sk${i}1` }, { name: `sk${i}3`, at: ring(i, 0.28, 0.43), parent: `sk${i}2` }]).flat(),
    ...([1, -1] as const).flatMap((s): Bone[] => { const n = s > 0 ? 'L' : 'P'; return [{ name: `sh${n}1`, at: [0.045 * s, 1.68, 0.26], parent: 'chest' }, { name: `sh${n}2`, at: [0.06 * s, 1.5, 0.28], parent: `sh${n}1` }, { name: `hr${n}1`, at: [0.125 * s, 2.06, 0.3], parent: 'head' }, { name: `hr${n}2`, at: [0.15 * s, 1.88, 0.32], parent: `hr${n}1` }, { name: `hr${n}3`, at: [0.15 * s, 1.7, 0.33], parent: `hr${n}2` }]; }),
  ],
  eyes: [
    { bone: 'head', at: [0.057, 1.995, 0.413], r: 0.034, iris: '#ff6a80', white: '#a89a7c', pupil: 'round', glow: 0.45, irisSize: 0.42 }, { bone: 'head', at: [-0.056, 1.984, 0.417], r: 0.026, iris: '#ff6a80', white: '#a89a7c', pupil: 'round', glow: 0.45, irisSize: 0.5 },
    { bone: 'babyhead', at: [0.392, 1.468, 0.387], r: 0.017, iris: '#ffd0a0', white: '#1a0a0c', pupil: 'none', glow: 1, irisSize: 0.95, dir: [-0.1, 0, 1] }, { bone: 'babyhead', at: [0.438, 1.488, 0.372], r: 0.0135, iris: '#ffd0a0', white: '#1a0a0c', pupil: 'none', glow: 1, irisSize: 0.95, dir: [0.2, 0, 1] },
  ],
  parts: [
    { name: 'spodnica', res: 0.046, skin: { col: CLOTH, gloss: 0.1 }, clay: c => {
      c.limb([0, 1.62, -0.12], [0, 1.02, -0.05], 0.2, 0.2, { bone: ['chest', 'hips'] }).egg([0, 1.22, 0.02], [0.215, 0.24, 0.2], { bone: 'spine', k: 0.14 });
      c.tube([[0, 1.02, -0.05], [0, 0.82, -0.03], [0, 0.62, -0.02], [0, 0.5, -0.03]], [0.225, 0.275, 0.29, 0.2], { bone: 'hips', k: 0.1 }, undefined, 4);
      c.push(p => { const a = Math.atan2(p[0], p[2] + 0.03), d = smooth(1.05, 0.7, p[1]); return 0.03 * d * Math.sin(a * 12 + 5 * noise(p[0] * 3, p[1] * 1.3, p[2] * 3)) + 0.022 * d * (ridge([p[0], p[1] * 0.22, p[2]], 9, 2) - 0.6) + 0.012 * (1 - d) * (ridge(p, 8, 2) - 0.6); }, 0.06);
      c.paint(p => clamp(1.7 * fbm([p[0], p[1] * 0.4, p[2]], 4.5) + 0.05), { col: RAG }).paint(p => clamp(1.8 * fbm([p[0] + 5, p[1] * 0.5, p[2]], 5) - 0.1), { col: RAG2 }).paint(p => smooth(0.7, 0.2, p[1]), { col: '#1a1416' });
      for (let i = 0; i < SK; i++) for (const [k, y, h] of [[1, 0.75, 0.3], [2, 0.46, 0.26], [3, 0.14, 0.26]] as const) c.paint(p => { const a = Math.atan2(p[0], p[2] + 0.03), q = (i / SK) * Math.PI * 2; let e = Math.abs(a - q); e = Math.min(e, Math.PI * 2 - e); return 0.92 * smooth(0.62, 0.05, e) * smooth(h, 0.02, Math.abs(p[1] - y)); }, { bone: `sk${i}${k}` });
      c.paint(p => smooth(0.62, 0.36, p[1]), { wisp: 1, col: '#0d090b' }).paint(p => 0.92 * smooth(1.02, 1.09, p[1]) * smooth(1.66, 1.5, p[1]), { col: '#17100f' });
      c.torus([0, 1.0, -0.05], 0.232, 0.021, { bone: 'hips', k: 0.012, col: '#6d5a3c', gloss: 0.1 }, [4, 0, -5]).torus([0, 0.968, -0.05], 0.24, 0.017, { bone: 'hips', k: 0.01, col: '#5b4a32', gloss: 0.1 }, [-3, 0, 6]);
    } },
    { name: 'chusta', res: 0.03, skin: { col: '#211b20', bone: 'chest', gloss: 0.14 }, clay: c => {
      // garb pod chustą, węzeł na piersi
      c.egg([0.03, 1.96, -0.17], [0.27, 0.285, 0.25]).egg([0, 1.72, -0.07], [0.33, 0.27, 0.27], { k: 0.16 }).limb([-0.27, 1.71, 0.0], [0.27, 1.71, 0.0], 0.11, 0.11, { k: 0.1 }).egg([-0.17, 2.05, -0.12], [0.11, 0.12, 0.12], { k: 0.1 });
      c.both((s, x) => { const n = s > 0 ? 'L' : 'P', A = s > 0 ? ARML : ARMP; c.limb(add(A[0], [0, 0, 0]), lerp(A[0], A[1], 0.62), 0.115, 0.125, { bone: [`arm${n}`, `arm${n}`], k: 0.08 }).tube([x([0.21, 1.83, 0.14]), x([0.12, 1.74, 0.235]), x([0.03, 1.685, 0.265])], [0.045, 0.045, 0.04], { k: 0.05 }, undefined, 3); });
      c.ball([0, 1.68, 0.285], 0.048, { k: 0.02 });
      c.cut(p => p[1] - 1.44 - 0.05 * Math.sin(Math.atan2(p[0], p[2]) * 7) - 0.04 * fbm(p, 6, 2) + 0.12 * smooth(0.1, 0.35, p[2]) * -1 - 0.0, { col: '#0f0b0d', k: 0.02 });
      c.push(p => { const h = Math.hypot(p[0], p[1] - 1.68, p[2] - 0.29), fan = Math.atan2(p[1] - 1.68, Math.abs(p[0]) + 0.05); return 0.024 * (ridge([p[0] * 0.8 + p[2] * 0.3, p[1] * 0.6 - Math.abs(p[0]) * 0.4, p[2] * 0.8], 6.5, 3) - 0.6) + 0.011 * smooth(0.5, 0.12, h) * Math.sin(fan * 13 + 4 * noise(p[0] * 6, p[1] * 6, p[2] * 6)); }, 0.04);
      // wyblakłe róże
      const r = rand(77), roses = Array.from({ length: 34 }, () => { const a = r() * 6.283, y = 1.42 + r() * 0.8; return { a, y, s: 0.06 + r() * 0.035 }; }); c.paint(p => { const a = Math.atan2(p[0], p[2] + 0.12), R = Math.hypot(p[0], p[2] + 0.12); let m = 0; for (const q of roses) { let e = Math.abs(a - q.a + (a < 0 ? 6.283 : 0)); e = Math.min(e, 6.283 - e) * R; const d = Math.hypot(e, p[1] - q.y); m = Math.max(m, smooth(q.s, q.s * 0.75, d) * (0.65 + 0.35 * Math.sin(d * 260))); } return m; }, { col: '#a02c3c' }).paint(p => { const a = Math.atan2(p[0], p[2] + 0.12), R = Math.hypot(p[0], p[2] + 0.12); let m = 0; for (const q of roses) { let e = Math.abs(a - q.a - 0.3 + (a < 0 ? 6.283 : 0)); e = Math.min(e, 6.283 - e) * R; m = Math.max(m, smooth(0.055, 0.035, Math.hypot(e * 0.6, (p[1] - q.y - 0.045) * 1.5))); } return m; }, { col: '#3d2a1c' });
      c.paint(p => clamp(1.5 * fbm(p, 5) + 0.05) * 0.5, { col: '#15100f' });
    }, tufts: [{ count: 220, where: (p, n) => (n[1] > 0.35 && p[1] > 1.85 && fbm(p, 6, 2) > 0.02 ? 1 : 0), length: 0.045, width: 0.0085, lay: 0.35, droop: 0.2, flow: p => [p[0], 0.2, -0.3], vary: 0.6, shape: 'leaf', col: ['#1f1810', '#6e5630'], gloss: 0.15, segs: 2 }] },
    { name: 'glowa', res: 0.0111, skin: { col: WOOD, bone: 'head', gloss: 0.3 }, clay: headClay, tufts: [
      { count: 46, where: p => (p[1] < 1.81 && p[2] > 0.4 ? 1 : 0), length: 0.075, width: 0.0026, lay: 0.6, droop: 0.5, flow: () => [0, -1, 0.3], vary: 0.8, col: [BARK, PITH], segs: 3 },
      { count: 60, where: p => (p[1] > 2.034 && p[2] > 0.38 && p[1] < 2.065 ? 1 : 0), length: 0.045, width: 0.0028, lay: 0.6, droop: 0.2, flow: p => [p[0] * 6, 0.15, 0.6], vary: 0.7, col: ['#4a4038', '#a89c88'], segs: 2 },
    ] },
    { name: 'szyja', res: 0.023, skin: { col: WOOD, bone: 'neck1', gloss: 0.3 }, clay: c => {
      c.tube([[0, 1.63, -0.02], [0, 1.78, 0.05], [0, 1.86, 0.17], [0, 1.9, 0.27]], [0.12, 0.082, 0.064, 0.075], { k: 0.05 }, ['chest', 'neck1', 'neck2', 'head'], 4).both((_s, x) => c.tube([x([0.075, 1.73, 0.07]), x([0.058, 1.8, 0.15]), x([0.06, 1.85, 0.26])], [0.018, 0.015, 0.014], { k: 0.025 }, ['chest', 'neck1', 'head'], 3));
      c.push(p => 0.012 * (grain(p) - 0.56), 0.02).paint(p => smooth(0.64, 0.42, grain(p)), { col: BARK });
    } },
    { name: '_zeby', res: 0.007, skin: { col: '#e2d6ae', gloss: 0.6, bone: 'head' }, clay: c => {
      const h = new (c.constructor as new () => Clay)(); headClay(h, true); // mleczne ząbki wzdłuż uśmiechu
      for (let i = -7; i <= 7; i++) { const x = i * 0.0128, y = grin(x), q = hit(h, [x * 1.6, y, 0.62], norm([-x * 2.2, 0, -1]), -0.011), big = 0.0075 + 0.0012 * ((i * i * 7) % 3); if (i !== 3) c.egg([q[0], y + 0.0085, q[2]], [0.0066, big + 0.0055, 0.006], { k: 0.0015 }); if (i > -7 && i < 7 && i !== -2) c.egg([q[0] + 0.005, y - 0.0095, q[2] - 0.002], [0.0062, big + 0.003, 0.0055], { k: 0.0015, bone: 'jaw' }); }
      c.paint(p => 0.6 * clamp(fbm(p, 60, 2) + 0.25), { col: '#8d7a52' });
    } },
    { name: '_szwy', res: 0.0064, skin: { col: THREAD, gloss: 0.4, bone: 'head' }, clay: c => {
      const h = new (c.constructor as new () => Clay)(); headClay(h, true);
      c.both((s) => { for (let i = 0; i < 6; i++) { const x = 0.072 + i * 0.0125, y = grin(Math.min(x, 0.128)), tilt = 0.006 * (i % 2 ? 1 : -1), a = hit(h, [s * (x + tilt) * 1.9, y + 0.017, 0.58], norm([-s * (0.35 + i * 0.12), 0, -1]), 0.0015), b = hit(h, [s * (x - tilt) * 1.9, y - 0.017, 0.58], norm([-s * (0.35 + i * 0.12), 0, -1]), 0.0015), m = add(lerp(a, b, 0.5), [s * 0.004, 0, 0.004]); c.tube([a, m, b], [0.0036, 0.0036, 0.0036], { k: 0.001 }, undefined, 2).ball(a, 0.0052, { k: 0.002 }).ball(b, 0.0052, { k: 0.002 }); } });
    } },
    { name: 'czapka', res: 0.0202, skin: { col: CAP, bone: 'cap', gloss: 0.06 }, clay: c => {
      // wysoka, zgnieciona filcowa czapka, przechylona na bok
      const A = CAPAT; c.limb(add(A, [0.0, -0.045, 0.02]), add(A, [-0.012, 0.055, 0.0]), 0.137, 0.128, {}).limb(add(A, [-0.012, 0.055, 0.0]), add(A, [-0.05, 0.13, -0.035]), 0.128, 0.115, { bone: ['cap', 'cap2'], k: 0.05 }).egg(add(A, [-0.085, 0.165, -0.06]), [0.12, 0.062, 0.115], { bone: 'cap2', k: 0.06 }, [-14, 0, 22]);
      c.torus(add(A, [0, -0.04, 0.02]), 0.13, 0.026, { k: 0.02, col: CAP2 }, [-9, 0, 0]).cut(egg(add(A, [-0.06, 0.26, -0.03]), [0.085, 0.055, 0.075], [0, 0, 20]), { col: CAP2, k: 0.05 });
      c.cut(p => p[1] - (A[1] - 0.075) + 0.1 * (p[2] - A[2]) * -1, { col: '#1a0c0d', k: 0.01 });
      c.push(p => 0.014 * (ridge([p[0], p[1] * 1.6, p[2]], 10, 2) - 0.62) + 0.003 * fbm(p, 45, 2), 0.03).paint(p => clamp(1.5 * fbm(p, 8) + 0.1), { col: CAP2 }).paint(p => 0.7 * smooth(0.18, 0.4, fbm(p, 13, 2)), { col: '#3b1a16' });
    } },
    { name: 'rece', res: 0.0158, skin: { col: WOOD, gloss: 0.3 }, clay: c => {
      for (const [n, A, F, C] of [['P', ARMP, FP, [-0.473, 0.835, 0.235]], ['L', ARML, FL, [0.24, 1.18, 0.43]]] as [string, V3[], [string, V3[]][], V3][]) {
        c.limb(lerp(A[0], A[1], 0.45), A[1], 0.05, 0.04, { bone: [`arm${n}`, `fore${n}`], k: 0.03 }).limb(A[1], A[2], 0.04, 0.027, { bone: [`fore${n}`, `hand${n}`], k: 0.03 }).ball(A[1], 0.053, { bone: `fore${n}`, k: 0.03 }).ball(add(lerp(A[1], A[2], 0.55), [0.012, 0, 0.012]), 0.036, { bone: `fore${n}`, k: 0.04 });
        c.egg(C, [0.056, 0.05, 0.034], { bone: `hand${n}`, k: 0.035 }, n === 'P' ? [-28, 0, 0] : [0, 0, 0]);
        for (const [k, p] of F) { const b = (i: number) => `f${k}${i}${n}`; c.limb(C, p[0], 0.021, 0.0155, { bone: `hand${n}`, k: 0.02 }); for (let i = 0; i < 3; i++) c.limb(p[i], p[i + 1], 0.0145 - i * 0.0022, 0.0125 - i * 0.003, { bone: b(i + 1), k: 0.008 }).ball(p[i], 0.0192 - i * 0.002, { bone: b(i + 1), k: 0.013 }); const e = norm(add(p[3], mul(p[2], -1))); c.limb(p[3], add(p[3], mul(e, 0.07)), 0.0075, 0.0012, { bone: b(3), k: 0.005, col: CREV, gloss: 0.6 }); }
      }
      c.push(p => 0.0075 * (grain([p[0] * 1.3, p[1], p[2] * 1.3]) - 0.55) + 0.002 * fbm(p, 40, 2), 0.014).paint(p => smooth(0.62, 0.42, grain([p[0] * 1.3, p[1], p[2] * 1.3])), { col: CREV }).paint(p => 0.7 * smooth(0.74, 0.9, grain([p[0] * 1.3, p[1], p[2] * 1.3])), { col: PITH }).paint(p => 0.6 * clamp(fbm(p, 7) * 1.4), { col: BARK });
    }, tufts: [{ count: 90, where: () => 1, length: 0.055, width: 0.0028, lay: 0.55, droop: 0.4, flow: p => [p[0] * 0.5, -1, 0.2], vary: 0.9, col: [BARK, PITH], segs: 2 }] },
    { name: 'zawiniatko', res: 0.0185, skin: { col: SWAD, bone: 'baby', gloss: 0.08 }, clay: c => {
      c.egg([0.215, 1.265, 0.26], [0.17, 0.1, 0.1], {}, [0, -8, 32]).egg([0.09, 1.165, 0.23], [0.075, 0.06, 0.06], { k: 0.07 }, [0, 0, 32]).egg([0.325, 1.375, 0.28], [0.1, 0.095, 0.095], { k: 0.05 });
      c.ball([0.412, 1.46, 0.3], 0.083, { bone: 'babyhead', k: 0.02, col: STRAW }).torus([0.402, 1.452, 0.31], 0.082, 0.024, { bone: 'babyhead', k: 0.02 }, [62, 0, -20]).egg([0.44, 1.51, 0.24], [0.085, 0.08, 0.07], { bone: 'babyhead', k: 0.03 });
      c.cut(ball([0.392, 1.468, 0.398], 0.018), { col: THREAD, k: 0.008 }).cut(ball([0.44, 1.488, 0.382], 0.0145), { col: THREAD, k: 0.008 }).cut(limb([0.402, 1.428, 0.39], [0.445, 1.442, 0.372], 0.007, 0.006), { col: THREAD, glow: 0.5, k: 0.006 });
      // powijak: ukośne zwoje i węzeł
      const T = norm([0.84, 0.54, 0]); c.push(p => { const s = (p[0] - 0.2) * T[0] + (p[1] - 1.26) * T[1], w = s + 0.35 * (p[2] - 0.26) + 0.18 * ((p[1] - 1.26) * T[0] - (p[0] - 0.2) * T[1]), head = smooth(0.2, 0.25, s); return (1 - head) * (0.0085 * (Math.abs(((w * 15) % 1 + 1) % 1 - 0.5) * 2 - 0.5)) + 0.004 * fbm(p, 26, 2) + head * 0.006 * Math.sin((p[0] + p[1] * 1.7) * 210); }, 0.018);
      c.paint(p => { const s = (p[0] - 0.2) * T[0] + (p[1] - 1.26) * T[1], w = s + 0.35 * (p[2] - 0.26) + 0.18 * ((p[1] - 1.26) * T[0] - (p[0] - 0.2) * T[1]), head = smooth(0.2, 0.25, s); return (1 - head) * smooth(0.35, 0.1, Math.abs(((w * 15) % 1 + 1) % 1 - 0.5) * 2); }, { col: '#2f2822' }).paint(p => clamp(1.4 * fbm(p, 9)), { col: '#574a3a' });
    }, tufts: [
      { count: 240, where: p => (p[0] + p[1] > 1.74 ? 0.9 : 0.16), length: p => 0.07 + 0.05 * noise(p[0] * 40, p[1] * 40, p[2] * 40), width: 0.0033, lay: 0.45, droop: 0.1, flow: p => [p[0] - 0.4, p[1] - 1.4, -0.12], vary: 0.8, col: ['#4c3a1e', '#c0a468'], gloss: 0.3, segs: 2 },
    ] },
  ],
};

/** Twarz z korzenia. plain: bez obróbki, do szukania powierzchni dla zębów i szwów. */
function headClay(c: Clay, plain = false) {
  const B = { bone: 'head' };
  c.egg([0, 2.0, 0.27], [0.132, 0.145, 0.15], B).egg([0, 1.9, 0.345], [0.112, 0.098, 0.105], { ...B, k: 0.07 }).egg([0, 1.838, 0.375], [0.076, 0.05, 0.075], { ...B, k: 0.05 });
  c.tube([[0, 1.82, 0.42], [0.004, 1.788, 0.462], [0.008, 1.782, 0.505]], [0.04, 0.03, 0.014], { ...B, k: 0.045 }, undefined, 4);
  // kości policzkowe, łuki brwi jak konary
  c.both((_s, x) => c.egg(x([0.082, 1.935, 0.385]), [0.034, 0.024, 0.036], { ...B, k: 0.035 }));
  c.tube([[0.012, 2.018, 0.434], [0.06, 2.04, 0.428], [0.112, 2.012, 0.375]], [0.015, 0.02, 0.012], { ...B, k: 0.022 }).tube([[-0.012, 2.012, 0.434], [-0.058, 2.016, 0.432], [-0.114, 1.984, 0.37]], [0.017, 0.022, 0.012], { ...B, k: 0.022 });
  c.cut(ball([0.057, 1.993, 0.432], 0.032), { col: CREV, k: 0.018 }).cut(ball([-0.056, 1.982, 0.434], 0.0245), { col: CREV, k: 0.018 });
  c.both((_s, x) => c.tube([x([0.028, 1.965, 0.437]), x([0.058, 1.952, 0.434]), x([0.088, 1.965, 0.405])], [0.006, 0.0095, 0.006], { ...B, k: 0.014 }));
  // nos: krzywy korzeń z naroślami
  c.tube([[0, 2.01, 0.42], [0.006, 1.978, 0.482], [0.0, 1.935, 0.535], [-0.01, 1.896, 0.542], [-0.006, 1.882, 0.52]], [0.02, 0.0235, 0.026, 0.022, 0.011], { ...B, k: 0.028 }, undefined, 4).ball([0.016, 1.955, 0.523], 0.0115, { ...B, k: 0.01 }).ball([-0.015, 1.99, 0.47], 0.009, { ...B, k: 0.01 }).both((_s, x) => c.ball(x([0.021, 1.905, 0.512]), 0.0155, { ...B, k: 0.014 }));
  if (plain) return;
  c.cut(p => Math.max(Math.abs(p[1] - grin(p[0])) - 0.0165 * Math.sqrt(Math.max(0.02, 1 - (p[0] / WIDE) ** 2)), Math.abs(p[0]) - WIDE, 0.33 - p[2]) * 0.8, { col: '#1c070b', glow: 0.06, gloss: 0.8, k: 0.006 }).egg([0, 1.866, 0.345], [0.08, 0.05, 0.05], { ...B, col: '#24080d', glow: 0.16, k: 0.002 });
  c.cut(p => 2.095 - p[1] - 0.25 * (0.3 - p[2]), { col: CREV, k: 0.004 });
  c.push(p => { const e = Math.min(Math.hypot(Math.abs(p[0]) - 0.057, p[1] - 1.988), 0.09), m = p[1] - grin(p[0]), lips = smooth(0.055, 0.02, Math.abs(m)) * smooth(0.3, 0.38, p[2]); return 0.0085 * (grain(p) - 0.56) + 0.0032 * smooth(0.085, 0.045, e) * Math.sin(e * 460) + 0.003 * lips * Math.sin(m * 420 + p[0] * 20) + 0.0045 * smooth(0.05, 0.075, Math.abs(p[0])) * smooth(1.84, 1.87, p[1]) * smooth(1.97, 1.93, p[1]) * Math.sin((Math.abs(p[0]) - 0.35 * (p[1] - 1.87)) * 330) + 0.0016 * fbm(p, 52, 2); }, 0.018);
  c.paint(p => smooth(0.64, 0.42, grain(p)), { col: BARK }).paint(p => smooth(0.5, 0.33, grain(p)), { col: CREV }).paint(p => 0.8 * smooth(0.72, 0.9, grain(p)), { col: PITH }).paint(p => 0.75 * smooth(0.062, 0.03, Math.hypot(Math.abs(p[0]) - 0.057, p[1] - 1.988)) * smooth(0.36, 0.4, p[2]), { col: '#3a1c1e' }).paint(p => 0.55 * smooth(0.045, 0.02, Math.hypot(p[0] + 0.006, (p[1] - 1.9), p[2] - 0.545)), { col: '#7d3a34' }).paint(p => 0.5 * clamp(1.6 * fbm(p, 8, 2)), { col: '#5f5a3e' });
  c.paint(p => smooth(0.004, -0.006, p[1] - grin(p[0])) * smooth(0.37, 0.41, p[2]) * smooth(1.76, 1.79, p[1] + 0.05), { bone: 'jaw' });
  void rgb;
}
