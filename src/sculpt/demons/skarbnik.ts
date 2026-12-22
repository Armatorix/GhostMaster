import { add, ball, clamp, egg, fbm, lerp, mirrorX, mul, noise, norm, plane, rand, rgb, ridge, smooth, sub, type Bone, type Clay, type Sculpt, type V3 } from '../clay.ts';
import { beam, bits, cyl, frame, grain, grip, rock } from './trojka/materia.ts';

const COAL = rgb('#191a1e'), SLATE = rgb('#3a3b3d'), SHEEN = rgb('#23262d'), DUST = rgb('#6d675a'), ROOT = '#332d26', ROOT2 = '#6b6150', LEATHER = '#3b2819', WORN = '#7b5a38', BRASS = '#8a6a2c', IRON = '#34322f', WOOD = '#6a4f34', ROPE = '#7d6a48';

/** Węgiel: warstwy błyszczące i matowe, jaśniejsze krawędzie, pył na półkach. */
const coal = (f: number, seed: number) => (p: V3): V3 => { const b = bits([p[0], p[1] * 1.25, p[2]], f, seed), band = smooth(0.35, 0.65, noise(p[0] * 2 + 3, (p[1] + p[0] * 0.18 + p[2] * 0.1) * 26, p[2] * 2)), base = lerp(lerp(COAL, SHEEN, band), SLATE, b.id > 0.72 ? 0.75 : b.id * 0.35); return lerp(base, DUST, 0.5 * smooth(0.3, 0.16, b.e) * smooth(0.12, 0.17, b.e) + 0.14 * clamp(fbm(p, 7) + 0.1)); };
const dusty = (c: Clay, k: number) => (p: V3) => k * smooth(0.45, 0.95, c.grad(p, 0.02)[1]) * (0.6 + 0.4 * noise(p[0] * 20, p[1] * 20, p[2] * 20));
const F = 5.2;

const HAND: V3 = [0.93, 0.9, 0.34], ELBOW: V3 = [1.0, 1.22, 0.02], SHOULDER: V3 = [0.7, 1.66, 0], FIST = add(HAND, mul(norm(sub(HAND, ELBOW)), 0.1));
const held = (m: (p: V3) => V3) => { const f = frame(FIST, [0, 0.66, 0.75], norm(sub(HAND, ELBOW))); return (x: number, y: number, z: number) => m(f(x, y, z)); };
const CHAIN: V3 = add(FIST, [0, -0.115, -0.1]), LINK = 0.037, LINKS = 10, LAMP: V3 = add(CHAIN, [0, -LINK * LINKS - 0.05, 0]);
/** Bryłki, które oderwały się od pasa: środek, rozmiar, obrót. Każda ma własną kość. */
const RUBBLE: [V3, number, V3][] = [[[0.36, 0.7, 0.2], 0.11, [20, 30, 10]], [[-0.36, 0.6, 0.16], 0.12, [70, 10, 40]], [[0.1, 0.5, 0.3], 0.085, [10, 80, 30]], [[-0.18, 0.4, -0.24], 0.1, [40, 20, 80]], [[0.42, 0.42, -0.08], 0.075, [15, 60, 0]], [[-0.46, 0.34, -0.02], 0.065, [80, 35, 15]], [[0.2, 0.26, 0.08], 0.07, [50, 5, 60]], [[-0.12, 0.2, 0.2], 0.055, [25, 45, 25]], [[0.32, 0.16, 0.24], 0.045, [5, 15, 75]], [[-0.36, 0.14, 0.18], 0.04, [65, 75, 5]]];

const bones: Bone[] = [
  { name: 'root', at: [0, 0, 0] }, { name: 'hips', at: [0, 1.0, 0], parent: 'root' }, { name: 'spine', at: [0, 1.22, 0], parent: 'hips' }, { name: 'chest', at: [0, 1.48, 0], parent: 'spine' }, { name: 'neck', at: [0, 1.76, 0.16], parent: 'chest' }, { name: 'head', at: [0, 1.86, 0.28], parent: 'neck' }, { name: 'jaw', at: [0, 1.83, 0.34], parent: 'head' },
  { name: 'beard1', at: [0, 1.7, 0.52], parent: 'jaw' }, { name: 'beard2', at: [0, 1.5, 0.56], parent: 'beard1' }, { name: 'beard3', at: [0, 1.3, 0.55], parent: 'beard2' }, { name: 'beard4', at: [0, 1.12, 0.52], parent: 'beard3' },
  { name: 'tail1', at: [0, 0.82, 0], parent: 'hips' }, { name: 'tail2', at: [0, 0.58, -0.02], parent: 'tail1' }, { name: 'tail3', at: [0, 0.32, -0.05], parent: 'tail2' },
  ...([1, -1] as const).flatMap((s): Bone[] => { const n = s > 0 ? 'L' : 'P', m = (p: V3): V3 => [p[0] * s, p[1], p[2]]; return [
    { name: `clav${n}`, at: m([0.26, 1.66, 0.02]), parent: 'chest' }, { name: `arm${n}`, at: m(SHOULDER), parent: `clav${n}` }, { name: `fore${n}`, at: m(ELBOW), parent: `arm${n}` }, { name: `hand${n}`, at: m(HAND), parent: `fore${n}` },
    { name: `fingA${n}`, at: m(held(p => p)(0.05, 0.05, -0.02)), parent: `hand${n}` }, { name: `fingB${n}`, at: m(held(p => p)(0.05, -0.05, -0.02)), parent: `hand${n}` }, { name: `thumb${n}`, at: m(held(p => p)(-0.05, 0.08, -0.05)), parent: `hand${n}` }, { name: `beard${n}`, at: m([0.14, 1.74, 0.46]), parent: 'jaw' }, { name: `beard${n}2`, at: m([0.2, 1.52, 0.47]), parent: `beard${n}` }]; }),
  { name: 'hammer', at: mirrorX(FIST), parent: 'handP' },
  { name: 'chain1', at: CHAIN, parent: 'handL' }, ...[2, 3, 4].map((i): Bone => ({ name: `chain${i}`, at: add(CHAIN, [0, -LINK * 2.5 * (i - 1), 0]), parent: `chain${i - 1}` })), { name: 'lamp', at: add(LAMP, [0, 0.05, 0]), parent: 'chain4' },
  ...RUBBLE.map(([at], i): Bone => ({ name: `rub${i}`, at, parent: 'root' })), { name: 'grit1', at: [0, 0.5, 0], parent: 'root' }, { name: 'grit2', at: [0, 0.25, 0], parent: 'root' },
  { name: 'rope1', at: [-0.42, 1.0, 0.24], parent: 'hips' }, { name: 'rope2', at: [-0.44, 0.84, 0.25], parent: 'rope1' },
];

export const sculpt: Sculpt = {
  id: 'skarbnik', bones,
  eyes: [1, -1].map(s => ({ bone: 'head', at: [0.09 * s, 1.94, 0.468] as V3, r: 0.045, iris: '#f0ffa8', white: '#040503', pupil: 'none' as const, glow: 2.6, irisSize: 0.3 })),
  parts: [
    // ---------------------------------------------------------------- tułów: hałda na nogach, których nie ma
    { name: 'body', res: 0.049, skin: { col: coal(F, 0), gloss: 0.42 }, clay: c => {
      c.egg([0, 1.18, 0], [0.42, 0.34, 0.34], { bone: 'spine' }).egg([0, 1.0, 0], [0.4, 0.24, 0.32], { bone: 'hips', k: 0.12 }).egg([0, 1.52, 0.02], [0.58, 0.36, 0.42], { bone: 'chest', k: 0.16 }).egg([0, 1.72, -0.16], [0.5, 0.32, 0.34], { bone: 'chest', k: 0.14 });
      c.limb([0, 0.92, 0], [0, 0.6, -0.02], 0.33, 0.24, { bone: ['hips', 'tail1'], k: 0.1, wisp: 0.25 }).limb([0, 0.6, -0.02], [0.02, 0.3, -0.05], 0.22, 0.12, { bone: ['tail1', 'tail2'], k: 0.08, wisp: 0.8 }).limb([0.02, 0.3, -0.05], [-0.03, 0.05, -0.02], 0.11, 0.035, { bone: ['tail2', 'tail3'], k: 0.06, wisp: 1 });
      c.limb([0, 1.62, 0.1], [0, 1.82, 0.26], 0.24, 0.17, { bone: ['chest', 'neck'], k: 0.1 });
      c.both((s, x) => { const n = s > 0 ? 'L' : 'P', mir = (r: V3): V3 => [r[0], r[1] * s, r[2] * s];
        c.ball(x([0.62, 1.68, 0]), 0.26, { bone: `clav${n}`, k: 0.12 });
        c.box(x([0.6, 1.9, -0.05]), [0.25, 0.085, 0.23], 0.03, { bone: `clav${n}`, k: 0.03 }, mir([6, 12, -17])).box(x([0.79, 1.77, 0.05]), [0.15, 0.075, 0.22], 0.025, { bone: `clav${n}`, k: 0.025 }, mir([-4, -8, -46])).box(x([0.38, 1.95, -0.14]), [0.2, 0.08, 0.2], 0.03, { bone: 'chest', k: 0.03 }, mir([14, -20, -6]));
        c.box(x([0.22, 1.56, 0.36]), [0.2, 0.15, 0.09], 0.04, { bone: 'chest', k: 0.05 }, mir([-12, 16, 5])); // płyty piersi
        c.box(x([0.17, 1.26, 0.31]), [0.14, 0.085, 0.06], 0.03, { bone: 'spine', k: 0.04 }, mir([4, 18, -4]));
      });
      for (const [p, h, r] of [[[0.1, 2.02, -0.34], [0.1, 0.2, 0.09], [-24, 20, -10]], [[-0.24, 1.98, -0.36], [0.12, 0.17, 0.1], [-30, -25, 16]], [[0.36, 1.86, -0.36], [0.1, 0.15, 0.1], [-38, 30, -28]], [[-0.05, 1.74, -0.46], [0.14, 0.2, 0.1], [-52, 0, 5]]] as [V3, V3, V3][]) c.box(p, h, 0.02, { bone: 'chest', k: 0.03 }, r);
      c.push(p => rock(p, F, 0.05) + 0.006 * fbm(p, 16, 2), 0.05).push(p => 0.006 * smooth(0.4, 0.6, noise(p[0] * 2 + 3, (p[1] + p[0] * 0.18 + p[2] * 0.1) * 26, p[2] * 2)), 0.02);
      c.paint(p => clamp(noise(p[0] * 9, p[1] * 9, p[2] * 9) * 1.4 - 0.5), { gloss: 0.72 }).paint(dusty(c, 0.75), { col: '#7a7468', gloss: 0.05 });
      c;
    } },
    // ---------------------------------------------------------------- ręce jak filary chodnika
    { name: 'arms', res: 0.041, skin: { col: coal(7, 3), gloss: 0.42 }, clay: c => {
      c.both((s, x) => { const n = s > 0 ? 'L' : 'P', mir = (r: V3): V3 => [r[0], r[1] * s, r[2] * s];
        c.limb(x(SHOULDER), x(ELBOW), 0.175, 0.125, { bone: [`arm${n}`, `fore${n}`] }).limb(x(ELBOW), x(HAND), 0.145, 0.105, { bone: [`fore${n}`, `hand${n}`], k: 0.05 });
        c.box(x([0.9, 1.45, -0.02]), [0.13, 0.17, 0.14], 0.03, { bone: `arm${n}`, k: 0.03 }, mir([4, 10, 30])).box(x([1.02, 1.22, -0.04]), [0.12, 0.12, 0.12], 0.03, { bone: `fore${n}`, k: 0.03 }, mir([30, 20, 12])).box(x([1.0, 1.08, 0.18]), [0.115, 0.1, 0.17], 0.03, { bone: `fore${n}`, k: 0.03 }, mir([45, 6, 8]));
      });
      c.push(p => rock(p, 7, 0.032, 3) + 0.004 * fbm(p, 20, 2), 0.04).paint(p => clamp(noise(p[0] * 9, p[1] * 9, p[2] * 9) * 1.4 - 0.5), { gloss: 0.7 }).paint(dusty(c, 0.6), { col: '#7a7468', gloss: 0.05 });
    } },
    { name: '_hands', res: 0.0245, skin: { col: coal(11, 6), gloss: 0.4 }, clay: c => {
      c.both((s, x) => { const n = s > 0 ? 'L' : 'P', at = held(x); c.limb(x(lerp(ELBOW, HAND, 0.9)), at(-0.01, 0, -0.06), 0.095, 0.1, { bone: `hand${n}` }); grip(c, at, s > 0 ? 0.02 : 0.03, 0.041, 1, [`hand${n}`, `fingA${n}`, `fingB${n}`, `thumb${n}`], {}); });
      c.push(p => rock(p, 11, 0.007, 6) + 0.003 * fbm(p, 30, 2), 0.02).paint(dusty(c, 0.55), { col: '#7f796c', gloss: 0.05 });
    } },
    // ---------------------------------------------------------------- twarz wykuta w ścianie
    { name: 'head', res: 0.0202, skin: { col: coal(9, 9), gloss: 0.36, bone: 'head' }, clay: c => {
      c.egg([0, 1.93, 0.3], [0.21, 0.24, 0.23]).egg([0, 1.88, 0.42], [0.17, 0.16, 0.13], { k: 0.06 }).egg([0, 1.755, 0.42], [0.165, 0.1, 0.15], { bone: 'jaw', k: 0.05 });
      c.limb([-0.17, 2.0, 0.47], [-0.02, 1.968, 0.55], 0.046, 0.046, { k: 0.03 }).limb([0.17, 2.018, 0.47], [0.02, 1.968, 0.55], 0.046, 0.046, { k: 0.03 }); // nawis brwi
      c.both((_s, x) => { c.egg(x([0.135, 1.865, 0.47]), [0.065, 0.045, 0.06], { k: 0.03 }, [0, 0, x([1, 0, 0])[0] * 24]); c.cut(egg(x([0.092, 1.945, 0.55]), [0.062, 0.044, 0.09]), { col: '#08090a', k: 0.025, gloss: 0.1 }); c.box(x([0.12, 1.79, 0.46]), [0.06, 0.04, 0.05], 0.02, { k: 0.03 }, [0, x([1, 0, 0])[0] * 30, 0]); });
      c.limb([0, 1.99, 0.53], [0.006, 1.87, 0.625], 0.032, 0.05, { k: 0.025 }).egg([0.004, 1.85, 0.6], [0.075, 0.042, 0.05], { k: 0.025 }).box([0.012, 1.93, 0.6], [0.03, 0.035, 0.03], 0.012, { k: 0.015 }, [30, 12, 20]);
      c.both((_s, x) => c.cut(ball(x([0.032, 1.832, 0.628]), 0.015), { col: '#050505', k: 0.012 }));
      c.cut(egg([0, 1.778, 0.56], [0.085, 0.013, 0.09]), { col: '#0c0e06', glow: 0.22, k: 0.012 });
      c.both((_s, x) => { c.egg(x([0.235, 1.93, 0.27]), [0.042, 0.115, 0.075], { k: 0.03 }, [0, x([1, 0, 0])[0] * -28, x([1, 0, 0])[0] * -14]).cut(egg(x([0.268, 1.935, 0.3]), [0.024, 0.075, 0.042], [0, x([1, 0, 0])[0] * -28, x([1, 0, 0])[0] * -14]), { col: '#0b0b0c', k: 0.015 }); }); // wielkie uszy: całe życie nasłuchuje
      c.push(p => rock(p, 9, 0.017, 9) * (Math.hypot(Math.abs(p[0]) - 0.092, p[1] - 1.945) < 0.06 && p[2] > 0.4 ? 0.3 : 1) + 0.005 * (ridge([p[0], p[1] * 1.6, p[2]], 17) - 0.5), 0.025).paint(dusty(c, 0.5), { col: '#837c6e', gloss: 0.05 });
      c.paint(p => smooth(0.06, 0.02, Math.hypot(Math.abs(p[0]) - 0.092, p[1] - 1.945)) * smooth(0.45, 0.5, p[2]), { col: '#07080a', glow: 0.03 });
    } },
    // ---------------------------------------------------------------- broda: korzenie, które przebiły strop, i drut strzałowy
    { name: '_beard', res: 0.023, skin: { col: p => lerp(rgb(ROOT), rgb(ROOT2), clamp(ridge([p[0], p[1] * 0.3, p[2]], 30) - 0.2)), gloss: 0.15 }, clay: c => {
      const r = rand(41);
      for (let i = 0; i < 15; i++) { const u = (i / 14) * 2 - 1, back = i % 2, x0 = u * 0.17, z0 = 0.35 + 0.17 * Math.cos(u * 1.35) - back * 0.03, L = (0.66 - 0.34 * Math.abs(u) ** 1.4) * (0.8 + 0.4 * r()), pts: V3[] = [], n = 5, w = 0.055, side = Math.abs(u) > 0.55;
        for (let k = 0; k <= n; k++) { const h = k / n; pts.push([x0 * (1 + 0.35 * Math.sin(h * 2.6)) + (r() - 0.5) * w * (k ? 1 : 0), 1.765 - L * h, z0 + 0.1 * Math.sin(h * 2.3) - 0.03 * h + (r() - 0.5) * w * (k ? 1 : 0)]); }
        const s = u > 0 ? 'L' : 'P', chain = side ? ['jaw', `beard${s}`, `beard${s}`, `beard${s}2`, `beard${s}2`, `beard${s}2`] : ['jaw', 'beard1', 'beard2', 'beard3', 'beard4', 'beard4'], thick = 0.026 + 0.013 * r(); c.tube(pts, [thick, thick * 1.05, thick * 0.92, thick * 0.74, thick * 0.52, thick * 0.25], { k: 0.008 }, chain, 3);
        if (i % 3 === 1) { const a = pts[3], b = add(a, [(r() - 0.5) * 0.14, -0.1, 0.05 * r()]); c.tube([a, lerp(a, b, 0.5), add(b, [0.02, -0.07, 0])], [thick * 0.55, thick * 0.4, 0.006], { k: 0.01, bone: chain[4] }, undefined, 3); } }
      c.both((s, x) => { const n = s > 0 ? 'L' : 'P', chain = ['head', 'head', `beard${n}`, `beard${n}`, `beard${n}2`];
        for (const [dx, dz, th, L] of [[0.012, 0.012, 0.026, 0.62], [0.03, 0.006, 0.025, 0.8], [0.05, -0.006, 0.025, 1.05], [0.066, -0.022, 0.021, 1.35], [0.085, -0.036, 0.018, 1.7]]) c.tube([x([dx * 0.6, 1.826 - dx * 0.06, 0.604 + dz * 0.5]), x([dx * 1.25, 1.79 - dx * 0.12, 0.606 + dz]), x([dx * 1.75, 1.72 - dx * 0.2, 0.585 + dz]), x([dx * 1.9, 1.63 - 0.05 * L, 0.565 + dz]), x([dx * 1.55 + 0.012, 1.55 - 0.08 * L, 0.57 + dz])], [th * 0.75, th, th * 0.95, th * 0.65, 0.007], { k: 0.007 }, chain, 3); // wąsy: zasłaniają usta
        c.tube([x([0.03, 2.035, 0.555]), x([0.1, 2.06, 0.535]), x([0.18, 2.045, 0.46]), x([0.25, 2.0, 0.41])], [0.016, 0.022, 0.017, 0.004], { k: 0.01, bone: 'head' }, undefined, 4); });
      c.push(p => 0.009 * (ridge([p[0], p[1] * 0.35, p[2]], 30) - 0.5) + 0.007 * fbm(p, 17, 2), 0.016).paint(p => 0.6 * smooth(0.5, 0.75, noise(p[0] * 14, p[1] * 14, p[2] * 14)), { col: '#2a231c' }).paint(p => 0.8 * smooth(0.62, 0.8, noise(p[0] * 7 + 9, p[1] * 7, p[2] * 7)), { col: '#77787a' });
    }, tufts: [{ count: 340, where: p => (p[1] < 1.74 ? 1 : 0.15), length: p => 0.08 + 0.08 * noise(p[0] * 20, p[1] * 20, p[2] * 20), width: 0.0034, lay: 0.95, droop: 0.6, flow: p => [p[0] * 0.6, -1, 0.06], vary: 0.3, col: ['#1b1814', '#4c463b'], sides: 3, segs: 2, flap: 0.25, wisp: 0 }] },
    { name: '_wire', res: 0.0114, skin: { col: '#8d5a34', gloss: 0.75 }, clay: c => { for (const [x0, L, ph, tw, side] of [[0.07, 0.5, 0, 4, 0], [-0.15, 0.4, 3.5, 4, 1]] as number[][]) { const pts: V3[] = [], n = 14; for (let k = 0; k <= n; k++) { const h = k / n, a = ph + h * tw * 6.283, R = 0.034 * (0.6 + 0.6 * h); pts.push([x0 * (1 + 0.3 * h) + Math.cos(a) * R, 1.74 - L * h, 0.53 - Math.abs(x0) * 0.35 + 0.05 * Math.sin(h * 2.5) + Math.sin(a) * R]); } const s = x0 > 0 ? 'L' : 'P', b = side ? ['jaw', `beard${s}`, `beard${s}2`] : ['jaw', 'beard1', 'beard2', 'beard3', 'beard4']; c.tube(pts, [0.0085], { k: 0.003 }, pts.map((_, k) => b[Math.round((k / n) * (b.length - 1))]), 3); } c.paint(p => clamp(fbm(p, 18) + 0.2), { col: '#3f5b4a', gloss: 0.2 }); } },
    // ---------------------------------------------------------------- czapka: skóra zszyta z klinów, okucie na lampę
    { name: '_cap', res: 0.03, skin: { col: LEATHER, gloss: 0.4, bone: 'head' }, clay: c => {
      c.egg([0, 2.085, 0.245], [0.25, 0.2, 0.27], {}, [-10, 0, 4]).egg([0.05, 2.2, 0.2], [0.15, 0.08, 0.16], { k: 0.08 }, [-6, 0, -14]).keep(plane([0, 2.055, 0.25], [0, -1, -0.1]), { k: 0.02 });
      c.form(p => { const x = p[0] / 1.0, z = (p[2] - 0.27) / 1.12, r = Math.hypot(x, z), h = 2.075 + 0.1 * (p[2] - 0.25) - 0.05 * smooth(0.24, 0.36, r) * (1 - 0.7 * smooth(0.1, 0.35, z)) - 0.12 * Math.abs(x) ** 1.5 + 0.012 * Math.sin(Math.atan2(x, z) * 5 + 1); return Math.max(r - 0.335 - 0.014 * Math.sin(Math.atan2(x, z) * 7), Math.abs(p[1] - h) - 0.017, 0.18 - r) * 0.85; }, [0, 2.04, 0.27], 0.45, { k: 0.03 });
      c.torus([0, 2.105, 0.255], 0.25, 0.021, { col: '#2a1c11', k: 0.012 }, [-6, 0, 0]).ball([0.05, 2.285, 0.19], 0.026, { k: 0.015, col: WORN });
      c.push(p => { const a = Math.atan2(p[0], p[2] - 0.25), s = Math.abs(((a / 6.283) * 6 + 6.25) % 1 - 0.5), up = smooth(2.11, 2.15, p[1]); return up * (0.012 * Math.sin(s * Math.PI) - 0.014 * smooth(0.05, 0.0, s) + 0.01 * smooth(0.1, 0.06, s) * smooth(0.04, 0.06, s)) + 0.005 * fbm(p, 9) - 0.006 * smooth(0.12, 0.02, bits(p, 17, 4).e) * smooth(0.5, 0.7, noise(p[0] * 6, p[1] * 6, p[2] * 6)); }, 0.02);
      c.paint(p => 0.75 * clamp(fbm(p, 6) * 1.6), { col: WORN, gloss: 0.25 }).paint(p => 0.8 * smooth(0.315, 0.335, Math.hypot(p[0], (p[2] - 0.27) / 1.12)), { col: WORN }).paint(dusty(c, 0.45), { col: '#4a463e', gloss: 0.05 });
    } },
    // ---------------------------------------------------------------- pas, lina, stemple w plecach
    { name: '_belt', res: 0.039, skin: { col: LEATHER, gloss: 0.35, bone: 'hips' }, clay: c => {
      c.form(p => { const a = Math.atan2(p[0], p[2]), r = Math.hypot(p[0] / 1.2, p[2]), y = p[1] - 1.0 - 0.02 * Math.sin(a * 3) + 0.03 * Math.cos(a); return Math.max(Math.abs(r - 0.366) - 0.032, Math.abs(y) - 0.066) * 0.85; }, [0, 1.0, 0], 0.5);
      c.push(p => 0.004 * fbm(p, 14) - 0.006 * smooth(0.012, 0.004, Math.abs(Math.abs(p[1] - 1.0 + 0.03 * Math.cos(Math.atan2(p[0], p[2]))) - 0.045)), 0.012).paint(p => clamp(fbm(p, 7) * 1.5), { col: WORN });
      for (const [a, b, r] of [[[-0.2, 1.7, -0.3], [-0.44, 2.5, -0.5], 0.075], [[0.24, 1.7, -0.32], [0.4, 2.34, -0.58], 0.064], [[0.02, 1.6, -0.4], [0.06, 2.2, -0.72], 0.055]] as [V3, V3, number][]) { const u = norm(sub(b, a)); beam(c, a, b, r, { col: p => lerp(rgb('#2c2118'), rgb(WOOD), grain(p, u)), gloss: 0.1, bone: 'chest', k: 0.004 }); }
    } },
    { name: '_rope', res: 0.024, skin: { col: ROPE, gloss: 0.08 }, clay: c => {
      const wrap: V3[] = [[0.5, 1.85, 0.12], [0.36, 1.66, 0.42], [0.08, 1.42, 0.475], [-0.24, 1.18, 0.4], [-0.44, 1.04, 0.2]]; c.tube(wrap, [0.03], { col: ROPE, gloss: 0.08, k: 0.01 }, ['clavL', 'chest', 'chest', 'spine', 'hips'], 6);
      c.torus([-0.43, 0.88, 0.25], 0.1, 0.029, { col: ROPE, gloss: 0.08, bone: ['rope1', 'rope2'], k: 0.003 }, [84, 0, 62]).torus([-0.45, 0.86, 0.23], 0.118, 0.027, { col: ROPE, gloss: 0.08, bone: ['rope1', 'rope2'], k: 0.003 }, [96, 10, 70]);
      c.push(p => 0.008 * Math.sin((p[0] * 0.8 - p[1] * 1.1 + p[2] * 0.5) * 105), 0.01);
    } },
    { name: '_brass', res: 0.0128, skin: { col: BRASS, gloss: 0.7, bone: 'head' }, clay: c => {
      const plate = (o: V3, tilt: number, w: number, h: number, bone: string) => { const f = frame(o, [0, Math.cos(tilt), -Math.sin(tilt)], [0, Math.sin(tilt), Math.cos(tilt)]); c.box(o, [w, h, 0.012], 0.01, { bone, k: 0 }, [-tilt * 57.3, 0, 0]);
        for (const s of [1, -1]) { c.limb(f(-s * w * 0.5, -h * 0.62, 0.016), f(s * w * 0.42, h * 0.5, 0.018), 0.0085, 0.0085, { bone, k: 0.004, col: '#c9a45a' }); c.limb(f(s * w * 0.2, h * 0.72, 0.02), f(s * w * 0.68, h * 0.32, 0.02), 0.015, 0.013, { bone, k: 0.004, col: '#c9a45a' }); } }; // godło: skrzyżowane młotki
      plate([0.005, 2.18, 0.5], 0.45, 0.072, 0.066, 'head'); plate([0.02, 0.975, 0.415], 0, 0.1, 0.088, 'hips');
      c.paint(p => 0.6 * clamp(fbm(p, 14) * 1.7), { col: '#3d3a22', gloss: 0.4 });
    } },
    // ---------------------------------------------------------------- pyrlik
    { name: '_hammer', res: 0.0215, skin: { bone: 'hammer', gloss: 0.2 }, clay: c => { const at = held(mirrorX), a = at(0, -0.26, 0), b = at(0, 0.56, 0), u = norm(sub(b, a)); c.limb(a, b, 0.029, 0.026, { col: p => lerp(rgb('#4a3522'), rgb('#8a6a45'), grain(p, u, 40)) }).ball(a, 0.034, { col: '#6a4f34', k: 0.02 });
      const q = (p: V3): V3 => { const o = sub(p, at(0, 0.49, 0)), ax = sub(at(1, 0, 0), at(0, 0, 0)), ay = u, az = sub(at(0, 0, 1), at(0, 0, 0)), d = (v: V3) => o[0] * v[0] + o[1] * v[1] + o[2] * v[2]; return [d(ax), d(ay), d(az)]; };
      c.form(p => { const o = q(p), z = Math.abs(o[2]), w = 0.066 + 0.014 * smooth(0.08, 0.17, z), x = Math.abs(o[0]) - w, y = Math.abs(o[1]) - w, zz = z - 0.185, ch = (Math.abs(o[0]) + Math.abs(o[1]) - w * 1.72) * 0.7; return Math.max(Math.hypot(Math.max(x + 0.01, 0), Math.max(y + 0.01, 0), Math.max(zz + 0.01, 0)) + Math.min(Math.max(x, y, zz) + 0.01, 0) - 0.01, ch); }, at(0, 0.49, 0), 0.23, { col: IRON, gloss: 0.6, k: 0.004 });
      c.push(p => 0.004 * fbm(p, 22) - 0.004 * smooth(0.6, 0.75, noise(p[0] * 30, p[1] * 30, p[2] * 30)), 0.01).paint(p => (Math.abs(q(p)[1]) < 0.09 ? 0.8 * smooth(0.15, 0.185, Math.abs(q(p)[2])) : 0), { col: '#8d8a84', gloss: 0.8 }).paint(p => (Math.abs(q(p)[1]) < 0.09 ? 0.7 * smooth(0.52, 0.72, noise(p[0] * 17, p[1] * 17, p[2] * 17)) : 0), { col: '#6b3d20', gloss: 0.1 }); } },
    // ---------------------------------------------------------------- łańcuch i karbidówka
    { name: '_chain', res: 0.0098, skin: { col: '#4b4640', gloss: 0.65 }, clay: c => { for (let i = 0; i < LINKS; i++) { const y = CHAIN[1] - LINK * (i + 0.3), b = `chain${Math.min(4, 1 + Math.floor(i / 2.5))}`, turn = i % 2 ? 90 : 0; c.form(p => { const o = sub(p, [CHAIN[0], y, CHAIN[2]]), u = turn ? o[2] : o[0], w = turn ? o[0] : o[2], v = Math.max(0, Math.abs(o[1]) - 0.011); return Math.hypot(Math.hypot(u, v) - 0.0165, w) - 0.0072; }, [CHAIN[0], y, CHAIN[2]], 0.05, { bone: b, k: 0.001 }); } } },
    { name: '_lamp', res: 0.0145, skin: { col: BRASS, gloss: 0.72, bone: 'lamp' }, clay: c => { const L = LAMP, on = (y: number) => (p: V3): V3 => [p[0] - L[0], p[1] - L[1] - y, p[2] - L[2]];
      c.form(cyl(on(-0.25), 0.082, 0.058, 0.012), add(L, [0, -0.25, 0]), 0.11).form(cyl(on(-0.187), 0.088, 0.011, 0.006), add(L, [0, -0.187, 0]), 0.1, { k: 0.004 }).form(cyl(on(-0.13), 0.07, 0.05, 0.016), add(L, [0, -0.13, 0]), 0.1, { k: 0.008 }).form(cyl(on(-0.072), 0.03, 0.016, 0.005), add(L, [0, -0.072, 0]), 0.05, { k: 0.01 });
      c.torus(add(L, [0, -0.01, 0]), 0.042, 0.0075, { k: 0.004 }, [90, 0, 0]).limb(add(L, [0, -0.06, 0]), add(L, [0.055, -0.045, 0]), 0.0095, 0.012, { k: 0.004, col: '#5d4a22' });
      c.form(p => { const o = sub(p, add(L, [0, -0.115, 0.078])), r = Math.hypot(o[0], o[1]), z = o[2] - r * r * 4.6; return Math.max(Math.abs(z) - 0.011, r - 0.1) * 0.75; }, add(L, [0, -0.115, 0.1]), 0.12, { col: '#b9ad84', gloss: 0.95, k: 0.006 });
      c.limb(add(L, [0, -0.115, 0.07]), add(L, [0, -0.115, 0.115]), 0.012, 0.009, { col: '#5d4a22', k: 0.004 }).egg(add(L, [0, -0.108, 0.142]), [0.016, 0.022, 0.026], { col: '#ffffff', glow: 1, k: 0.004 });
      c.push(p => 0.003 * fbm(p, 20) - 0.005 * smooth(0.66, 0.8, noise(p[0] * 13, p[1] * 13, p[2] * 13)), 0.01).paint(p => 0.75 * clamp(fbm(p, 9) * 1.6), { col: '#3d3a22', gloss: 0.25 }).paint(p => 0.5 * smooth(0.6, 0.75, noise(p[0] * 21, p[1] * 21, p[2] * 21)), { col: '#4f7a68', gloss: 0.1 });
      c.paint(p => smooth(0.1, 0.02, Math.hypot(p[0] - L[0], p[1] - L[1] + 0.112)) * smooth(0.08, 0.095, p[2] - L[2]), { glow: 0.55, col: '#d8d0a0' });
    } },
    // ---------------------------------------------------------------- miał i lewitujące bryłki
    { name: '_rubble', res: 0.035, skin: { col: coal(12, 14), gloss: 0.5 }, clay: c => {
      RUBBLE.forEach(([at, r, rot], i) => c.box(at, [r, r * 0.74, r * 0.84], r * 0.12, { bone: `rub${i}`, k: 0 }, rot));
      const q = rand(8); for (let i = 0; i < 22; i++) { const low = i % 2, a = q() * 6.283, R = (low ? 0.24 : 0.36) + 0.2 * q(), y = low ? 0.08 + 0.26 * q() : 0.4 + 0.34 * q(), s = 0.016 + 0.02 * q(); c.box([Math.cos(a) * R, y, Math.sin(a) * R * 0.8], [s, s * 0.7, s * 0.85], s * 0.15, { bone: low ? 'grit2' : 'grit1', k: 0 }, [q() * 180, q() * 180, 0]); }
      c.push(p => rock(p, 12, 0.016, 14), 0.02).paint(p => clamp(noise(p[0] * 9, p[1] * 9, p[2] * 9) * 1.4 - 0.4), { gloss: 0.8 }).paint(dusty(c, 0.4), { col: '#7a7468', gloss: 0.05 });
    } },
  ],
};

