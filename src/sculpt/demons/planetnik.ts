import { add, clamp, egg, fbm, len, lerp, limb, mul, noise, norm, rgb, smooth, sub, type Bone, type Sculpt, type V3 } from '../clay.ts';
import { folds, frame, grip, palm, profile } from './trojka/materia.ts';

const WOOL = rgb('#6b6a64'), WET = rgb('#2f343b'), TRIM = '#232a36', FADED = '#5e3835', STRAW = '#7d6a43', STRAW2 = '#b29a66', SKIN = '#8f9a9c', NAIL = '#4c5559', CLOUD = rgb('#3b4452'), CLOUD2 = rgb('#8e9aa8'), VOID = '#010102';
/** Wiatr wieje mu od lewej ręki (+X) w prawą (-X): połać płaszcza, broda i pas idą w bok. */
const gust = (y: number) => -0.34 * smooth(1.3, 0.1, y) ** 1.25, back = (y: number) => -0.07 * smooth(1.2, 0.2, y);
const coatR = profile([[0.2, 0.56], [0.5, 0.45], [0.9, 0.32], [1.2, 0.225], [1.44, 0.158], [1.75, 0.162], [2.0, 0.165], [2.14, 0.14], [2.24, 0.1], [2.34, 0.085]]);
const SH: V3 = [0.235, 2.12, 0], EL: V3 = [0.42, 1.6, 0.0], WR: V3 = [0.47, 1.07, 0.15], REACH = norm(sub(WR, EL));
const HAT: V3 = [0, 2.6, 0.08];

const dirs = [['F', 0], ['L', Math.PI / 2], ['B', Math.PI], ['P', -Math.PI / 2]] as const;
const bones: Bone[] = [
  { name: 'root', at: [0, 0, 0] }, { name: 'hips', at: [0, 1.36, 0], parent: 'root' }, { name: 'spine', at: [0, 1.6, 0], parent: 'hips' }, { name: 'chest', at: [0, 1.88, 0], parent: 'spine' }, { name: 'neck', at: [0, 2.2, 0.02], parent: 'chest' }, { name: 'head', at: [0, 2.36, 0.05], parent: 'neck' }, { name: 'hat', at: HAT, parent: 'head' },
  { name: 'beard1', at: [0, 2.34, 0.2], parent: 'head' }, { name: 'beard2', at: [-0.05, 2.13, 0.27], parent: 'beard1' }, { name: 'beard3', at: [-0.15, 1.92, 0.28], parent: 'beard2' }, { name: 'beard4', at: [-0.3, 1.74, 0.25], parent: 'beard3' },
  ...dirs.flatMap(([n, a]): Bone[] => [1.2, 0.84, 0.5].map((y, i) => ({ name: `coat${n}${i + 1}`, at: [gust(y) + Math.sin(a) * coatR(y) * 0.8, y, back(y) + Math.cos(a) * coatR(y) * 0.8] as V3, parent: i ? `coat${n}${i}` : 'hips' }))),
  { name: 'sash1', at: [-0.13, 1.42, 0.1], parent: 'hips' }, { name: 'sash2', at: [-0.27, 1.27, 0.15], parent: 'sash1' }, { name: 'sash3', at: [-0.43, 1.1, 0.15], parent: 'sash2' }, { name: 'sash4', at: [-0.6, 0.97, 0.12], parent: 'sash3' },
  ...([1, -1] as const).flatMap((s): Bone[] => { const n = s > 0 ? 'L' : 'P', m = (p: V3): V3 => [p[0] * s, p[1], p[2]], h = (x: number, y: number, z: number) => m(hand(x, y, z)); return [
    { name: `clav${n}`, at: m([0.06, 2.1, 0.01]), parent: 'chest' }, { name: `arm${n}`, at: m(SH), parent: `clav${n}` }, { name: `fore${n}`, at: m(EL), parent: `arm${n}` }, { name: `hand${n}`, at: m(WR), parent: `fore${n}` }, { name: `cuff${n}`, at: m(add(WR, [0, 0.03, -0.06])), parent: `fore${n}` }, { name: `cuff${n}2`, at: m(add(WR, [0, -0.1, -0.12])), parent: `cuff${n}` },
    { name: `fingA${n}`, at: h(0.025, 0.115, 0), parent: `hand${n}` }, { name: `fingA${n}2`, at: h(0.03, 0.175, 0), parent: `fingA${n}` }, { name: `fingB${n}`, at: h(-0.03, 0.11, 0), parent: `hand${n}` }, { name: `fingB${n}2`, at: h(-0.035, 0.16, 0), parent: `fingB${n}` }, { name: `thumb${n}`, at: h(0.03, 0.03, 0), parent: `hand${n}` }]; }),
];
/** Lewa dłoń: palce w dół wzdłuż ręki, grzbiet na zewnątrz, kciuk do przodu. */
function hand(x: number, y: number, z: number): V3 { return add(WR, add(mul(REACH, y), add([0.06 * z, 0, x * 0.98], [z, 0, 0]))); }
const fist = (() => { const f = frame(add(WR, mul(REACH, 0.075)), [0.1, 0.35, 0.94], REACH); return (x: number, y: number, z: number): V3 => { const p = f(x, y, z); return [-p[0], p[1], p[2]]; }; })();

const wool = (p: V3): V3 => lerp(lerp(WOOL, rgb('#7d7a70'), clamp(fbm(p, 5) + 0.2)), WET, clamp(smooth(1.5, 0.4, p[1]) * 0.95 + 0.45 * smooth(0.55, 0.75, noise(p[0] * 13, p[1] * 1.7, p[2] * 13))));
const puff = (p: V3, f: number, a: number) => a * (Math.abs(noise(p[0] * f, p[1] * f, p[2] * f) * 2 - 1) - 0.35) + a * 0.45 * (Math.abs(noise(p[0] * f * 2.2 + 5, p[1] * f * 2.2, p[2] * f * 2.2) * 2 - 1) - 0.35);
const vapor = (p: V3): V3 => lerp(CLOUD, CLOUD2, smooth(0.32, 0.7, noise(p[0] * 7, p[1] * 7 - 2, p[2] * 7)));

export const sculpt: Sculpt = {
  id: 'planetnik', bones,
  eyes: [1, -1].map(s => ({ bone: 'head', at: [0.052 * s, 2.468, 0.188] as V3, r: 0.021, iris: '#cfe8ff', white: '#010204', pupil: 'none' as const, glow: 3.4, irisSize: 0.55 })),
  parts: [
    // ---------------------------------------------------------------- sukmana
    { name: 'coat', res: 0.0305, skin: { col: wool, gloss: 0.3, bone: 'hips' }, clay: c => {
      const at = (p: V3) => { const x = p[0] - gust(p[1]), z = p[2] - back(p[1]), up = smooth(1.5, 2.0, p[1]); return { x: x / (1 + 0.22 * up), z: z / (1 - 0.2 * up), a: Math.atan2(x, z) }; };
      c.form(p => { const q = at(p), low = smooth(1.42, 0.35, p[1]), f = folds([q.x, p[1] * 0.55, q.z], 9, 1.5), slit = smooth(0.1 + 0.3 * low, 0.02, Math.abs(q.a - 0.12)) * smooth(1.38, 1.1, p[1]); return Math.max(Math.hypot(q.x, q.z) - coatR(p[1]) - (f - 0.45) * (0.012 + 0.085 * low) + slit * (0.03 + 0.13 * low), p[1] - 2.33, 0.36 + 0.2 * noise(q.a * 2.2 + 9, 1, 3) + 0.07 * noise(q.a * 9, 4, 3) - p[1]) * 0.62; }, [-0.12, 1.3, 0], 1.25);
      // krótka peleryna z postrzępionym brzegiem i stojący kołnierz
      c.form(p => { const a = Math.atan2(p[0], p[2]), r = Math.hypot(p[0] / 1.14, p[2] / 0.86), f = folds([p[0], p[1] * 0.6, p[2]], 13, 1.1, 2), R = 0.135 + 0.35 * smooth(2.3, 1.78, p[1]) ** 0.8 + (f - 0.4) * 0.05 * smooth(2.2, 1.85, p[1]), hem = 1.86 + 0.09 * noise(a * 2.6, 2, 7) + 0.05 * noise(a * 11, 5, 1) - 0.05 * Math.cos(a); return Math.max(Math.abs(r - R) - 0.041, hem - p[1], p[1] - 2.27) * 0.6; }, [0, 2.02, 0], 0.5, { k: 0.012, bone: 'chest', col: p => lerp(wool(p), rgb('#4c4d4c'), 0.55) });
      c.form(p => { const a = Math.atan2(p[0], p[2]), r = Math.hypot(p[0], p[2] - 0.01), R = 0.115 + 0.22 * (p[1] - 2.2); return Math.max(Math.abs(r - R) - 0.019, p[1] - 2.385 - 0.02 * Math.sin(a * 4), 2.2 - p[1], 0.05 - Math.abs(a) * 0.12) * 0.7; }, [0, 2.3, 0], 0.22, { k: 0.015, bone: 'neck', col: '#3a3d40' });
      c.push(p => 0.007 * fbm(p, 9, 3), 0.02);
      // wagi: tułów, potem cztery łańcuchy poły
      c.paint(p => smooth(1.4, 1.62, p[1]), { bone: 'spine' }).paint(p => smooth(1.65, 1.95, p[1]), { bone: 'chest' }).paint(p => smooth(2.16, 2.3, p[1]) * smooth(0.24, 0.18, Math.hypot(p[0], p[2])), { bone: 'neck' });
      for (let l = 1; l <= 3; l++) { const y1 = [0, 1.3, 0.94, 0.6][l], y0 = [0, 1.08, 0.72, 0.4][l], w = (p: V3) => smooth(y1, y0, p[1]); c.paint(w, { bone: `coatB${l}` }); c.paint(p => w(p) * smooth(-0.75, 0.75, Math.cos(at(p).a)), { bone: `coatF${l}` }); for (const [n, s] of [['L', 1], ['P', -1]] as const) c.paint(p => w(p) * smooth(0.3, 0.95, s * Math.sin(at(p).a)), { bone: `coat${n}${l}` }); }
      c.paint(p => smooth(0.8, 0.34, p[1]), { wisp: 0.95 }).paint(p => smooth(1.3, 0.6, p[1]), { flap: 0.85 }).paint(p => smooth(2.0, 1.88, p[1]) * smooth(1.8, 1.9, p[1]) * smooth(0.2, 0.26, Math.hypot(p[0], p[2])), { flap: 0.6, wisp: 0.3 });
      c.paint(p => { const q = at(p), e = Math.abs(Math.abs(q.a - 0.12) - (0.13 + 0.3 * smooth(1.42, 0.35, p[1]))); return smooth(0.09, 0.04, e) * smooth(1.42, 1.3, p[1]) * 0.8 + smooth(0.03, 0.012, Math.abs(q.a - 0.12)) * smooth(1.4, 1.5, p[1]) * smooth(1.9, 1.8, p[1]); }, { col: TRIM });
    } },
    { name: 'sleeves', res: 0.026, skin: { col: wool, gloss: 0.3 }, clay: c => {
      c.both((s, x) => { const n = s > 0 ? 'L' : 'P', cuff = add(WR, mul(REACH, -0.03)); c.limb(x([0.13, 2.13, 0]), x(EL), 0.085, 0.066, { bone: [`arm${n}`, `fore${n}`] }).limb(x(EL), x(cuff), 0.066, 0.118, { bone: `fore${n}`, k: 0.05 }).limb(x(add(cuff, [0, 0.02, -0.05])), x(add(cuff, [0.0, -0.22, -0.16])), 0.088, 0.03, { bone: [`cuff${n}`, `cuff${n}2`], k: 0.08, wisp: 0.6, flap: 0.6 });
        c.cut(limb(x(add(WR, mul(REACH, -0.16))), x(add(WR, mul(REACH, 0.2))), 0.03, 0.125), { col: '#0b0d11', k: 0.015 }); });
      c.push(p => { const q: V3 = [Math.abs(p[0]), p[1], p[2]], e = len(sub(q, EL)), n = noise(p[0] * 9, p[1] * 3.5, p[2] * 9); return 0.016 * Math.sin(p[1] * 58 + 7 * n + 2 * p[2] * 20) * smooth(0.26, 0.05, e) + 0.022 * (folds([q[0] - 0.44, p[1], p[2] - 0.05], 7, 2) - 0.4) * smooth(0.12, 0.4, e) * smooth(1.6, 1.3, p[1]) + 0.012 * (n - 0.5) + 0.006 * fbm(p, 10, 2); }, 0.03).paint(p => smooth(1.12, 0.92, p[1]), { wisp: 0.7, flap: 0.6 }).paint(p => smooth(0.035, 0.015, Math.abs(len(sub([Math.abs(p[0]), p[1], p[2]], EL)) - 0.46)) * 0.85, { col: TRIM });
    } },
    // ---------------------------------------------------------------- dłonie: prawa trzyma sznury, lewa pilnuje kapelusza
    { name: '_hands', res: 0.0108, skin: { col: p => lerp(rgb(SKIN), rgb('#5b6970'), clamp(fbm(p, 16) + 0.35)), gloss: 0.5 }, clay: c => {
      c.limb(add(WR, mul(REACH, -0.2)), WR, 0.026, 0.021, { bone: ['foreL', 'handL'] }); palm(c, hand, 1.36, 0.86, ['handL', 'fingAL', 'fingAL2', 'fingBL', 'fingBL2', 'thumbL'], {}, 0.022, { col: NAIL, gloss: 0.7 });
      const wr: V3 = [-WR[0], WR[1], WR[2]]; c.limb([-WR[0] + REACH[0] * 0.2, WR[1] - REACH[1] * 0.2, WR[2] - REACH[2] * 0.2], wr, 0.026, 0.021, { bone: ['foreP', 'handP'] }).limb(wr, fist(0, 0, -0.03), 0.022, 0.028, { bone: 'handP', k: 0.02 }); grip(c, fist, 0.017, 0.0165, 1, ['handP', 'fingAP', 'fingBP', 'thumbP'], {});
      c.push(p => 0.002 * fbm(p, 40, 2), 0.01);
    } },
    // ---------------------------------------------------------------- pod kapeluszem nie ma twarzy
    { name: '_void', res: 0.024, skin: { col: VOID, gloss: 0, bone: 'head' }, clay: c => { c.egg([0, 2.5, 0.05], [0.13, 0.18, 0.14]).limb([0, 2.2, 0.0], [0, 2.4, 0.04], 0.07, 0.08, { bone: ['neck', 'head'], k: 0.05 }).egg([0, 2.38, 0.09], [0.1, 0.08, 0.1], { k: 0.05 }); c.push(p => 0.012 * fbm(p, 12, 2), 0.02); } },
    { name: '_beard', res: 0.027, skin: { col: vapor, gloss: 0.12 }, clay: c => {
      const pts: V3[] = [[0, 2.37, 0.15], [-0.02, 2.24, 0.225], [-0.08, 2.04, 0.26], [-0.18, 1.86, 0.255], [-0.33, 1.71, 0.21]]; c.tube(pts, [0.08, 0.085, 0.065, 0.042, 0.015], { k: 0.05 }, ['head', 'beard1', 'beard2', 'beard3', 'beard4'], 3).limb([-0.07, 2.41, 0.14], [0.07, 2.41, 0.14], 0.045, 0.045, { bone: 'head', k: 0.04 });
      c.push(p => puff(p, 15, 0.02), 0.03).paint(p => 0.25 + 0.75 * smooth(2.2, 1.85, p[1]), { wisp: 0.9, flap: 0.5 });
    }, tufts: [{ count: 330, where: p => smooth(1.72, 1.85, p[1]), length: p => 0.16 + 0.16 * noise(p[0] * 14, p[1] * 14, p[2] * 14), width: 0.0052, lay: 0.9, droop: 0.05, flow: p => norm([-0.34 + p[0] * 1.4, -1, 0.28]), vary: 0.35, col: ['#3f4a58', '#a9b8c6'], sides: 3, segs: 3, flap: 0.9, wisp: 0.55, gloss: 0.5 }] },
    // ---------------------------------------------------------------- pas: krajka z frędzlami, idzie z wiatrem
    { name: '_sash', res: 0.0195, skin: { gloss: 0.15, bone: 'hips' }, clay: c => {
      const stripe = (p: V3, k: number) => { const s = Math.sin((p[1] * 0.75 + k) * 230); return lerp(rgb(FADED), s > 0.35 ? rgb('#8a8266') : rgb('#2b3142'), s > 0.35 || s < -0.4 ? 0.85 : 0); };
      c.form(p => { const r = Math.hypot(p[0] / 1.02, p[2]), y = p[1] - 1.425 - 0.018 * Math.sin(Math.atan2(p[0], p[2]) * 2); return Math.max(Math.abs(r - 0.172) - 0.018, Math.abs(y) - 0.05) * 0.8; }, [0, 1.42, 0], 0.24, { col: p => stripe(p, 0) }).ball([-0.12, 1.42, 0.135], 0.046, { col: p => stripe(p, 0.3), k: 0.02 });
      for (const [dy, dz, L] of [[0, 0, 1], [-0.05, 0.05, 0.82]]) { const pts: V3[] = [[-0.13, 1.42 + dy, 0.14], [-0.27 * L, 1.27 + dy, 0.17 + dz], [-0.43 * L, 1.1 + dy, 0.16 + dz], [-0.6 * L, 0.98 + dy, 0.12 + dz], [-0.76 * L, 0.9 + dy, 0.09 + dz]]; for (const o of [-0.026, 0, 0.026]) c.tube(pts.map(q => add(q, [o * 0.75, o, 0])), [0.0165], { col: p => stripe([p[0], p[0] * 1.1, 0], o * 8), k: 0.01, flap: 0.3 }, ['hips', 'sash1', 'sash2', 'sash3', 'sash4'], 3); }
    } },
    // ---------------------------------------------------------------- kapelusz
    { name: 'hat', res: 0.0315, skin: { col: p => lerp(rgb(STRAW), rgb(STRAW2), clamp(noise(p[0] * 9, p[1] * 9, p[2] * 9) * 1.3 - 0.3)), gloss: 0.22, bone: 'hat' }, clay: c => {
      c.form(p => { const x = p[0], z = p[2] - HAT[2], r = Math.hypot(x, z), a = Math.atan2(x, z), edge = 0.565 + 0.05 * Math.sin(a * 2 + 1) + 0.075 * (noise(a * 2.3 + 4, 1, 1) - 0.5) + 0.05 * (noise(a * 8 + 4, 2, 1) - 0.5) - 0.17 * smooth(0.16, 0.02, Math.abs(a - 2.1)) - 0.12 * smooth(0.1, 0.02, Math.abs(a + 0.9)), brim = HAT[1] - 0.02 - 0.115 * smooth(0.16, 0.62, r) ** 1.3 + 0.035 * Math.sin(a * 3 + 0.6) * smooth(0.2, 0.5, r) + 0.05 * Math.sin(a - 0.7) * smooth(0.2, 0.55, r); const crown = 0.19 * Math.sqrt(Math.max(0, 1 - (r / 0.185) ** 3.2)) + 0.014 * Math.sin(a * 2) * smooth(0.02, 0.1, r); return Math.max(Math.abs(p[1] - brim - crown) - 0.021, r - edge) * (r < 0.21 ? 0.42 : 0.8); }, [0, 2.63, 0.08], 0.75);
      c.cut(egg([0.36, 2.52, -0.12], [0.05, 0.14, 0.07], [0, 30, 0])); c.push(p => 0.007 * (noise(Math.atan2(p[0], p[2] - HAT[2]) * 16, len(sub(p, HAT)) * 3, 1) - 0.5), 0.01).paint(p => smooth(0.45, 0.6, Math.hypot(p[0], p[2] - HAT[2])), { flap: 0.35 }).paint(p => 0.7 * smooth(0.55, 0.75, noise(p[0] * 5, p[1] * 5, p[2] * 5)), { col: '#4b4433' });
    }, tufts: [
      { count: 330, where: p => smooth(0.44, 0.54, Math.hypot(p[0], p[2] - HAT[2])) * (p[2] > 0.3 && Math.abs(p[0]) < 0.3 ? 0.4 : 1), length: p => 0.1 + 0.16 * noise(p[0] * 12, 3, p[2] * 12), width: 0.0062, lay: 0.93, droop: 0.32, flow: p => norm([p[0], -0.22, p[2] - HAT[2]]), vary: 0.42, col: ['#5d4e31', '#bfa871'], sides: 3, segs: 2, flap: 0.6 },
      { count: 190, where: (p, n) => (n[1] > 0.2 ? smooth(0.6, 0.2, Math.hypot(p[0], p[2] - HAT[2])) : 0), length: 0.17, width: 0.005, lay: 0.93, droop: 0.12, flow: p => norm([p[0] + 0.001, -0.35, p[2] - HAT[2]]), vary: 0.4, col: ['#6b5937', '#c4ad75'], sides: 3, segs: 2, flap: 0.25 },
    ] },
    { name: '_band', res: 0.019, skin: { col: '#1c212b', gloss: 0.3, bone: 'hat' }, clay: c => { c.torus([0, 2.625, 0.08], 0.183, 0.024, {}, [2, 0, -2]); }, tufts: [
      { count: 13, where: p => (len(sub(p, [0.16, 2.63, 0.17])) < 0.075 ? 1 : 0), length: p => 0.24 + 0.3 * noise(p[0] * 60, p[1] * 60, p[2] * 60), width: 0.0125, lay: 0.97, droop: 0.16, flow: p => [0.55 + (p[0] - 0.16) * 5, 0.8, (p[2] - 0.17) * 5 - 0.1], vary: 0.35, col: ['#5f5b3c', '#a89358'], shape: 'leaf', segs: 4, flap: 0.7, gloss: 0.2 },
      { count: 9, where: p => (len(sub(p, [0.16, 2.63, 0.17])) < 0.06 ? 1 : 0), length: 0.3, width: 0.004, lay: 0.98, droop: 0.12, flow: p => [0.4 + (p[0] - 0.16) * 8, 0.85, (p[2] - 0.17) * 8], vary: 0.4, col: ['#4b4c5c', '#7b7f99'], sides: 3, segs: 3, flap: 0.8 },
    ] },
  ],
};
