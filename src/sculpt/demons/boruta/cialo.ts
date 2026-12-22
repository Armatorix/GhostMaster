import { add, clamp, cross, dot, fbm, len, lerp, mul, noise, norm, ridge, smooth, sub, type Clay, type Mix, type Part, type V3 } from '../../clay.ts';
import { M } from './glowa.ts';
import { BLADE, DLON, EDGE, ELBOW, GRIP, GRZBIET, LEG, PALCE, PALEC, SHOULDER, TAIL, WRIST, dlon } from './miary.ts';

const SKIN = '#93644c', SKIN2 = '#4a2a20', HORN = '#2b221e', HORN2 = '#a08f74', SUKNO = '#5c2027', SUKNO2 = '#36141a', ATLAS = '#a3854c', ATLAS2 = '#5f4a28', FUTRO = '#5a4d40', GOLD = '#b08838', TARN = '#4d3a1c', LEATHER = '#2a1a14', CHAR = '#100b0a';
/** Obręcz wokół osi: pierścienie, okucia. */
const obrecz = (c: Clay, o: V3, axis: V3, R: number, r: number, m: Mix) => { const u = norm(axis); return c.form(p => { const q = sub(p, o), h = dot(q, u); return Math.hypot(Math.sqrt(Math.max(0, dot(q, q) - h * h)) - R, h * 0.75) - r; }, o, R + r, m); };
/** Wycięcie kontusza na piersi: pół szerokości na wysokości y. */
const klin = (y: number) => 0.055 + 0.2 * smooth(1.3, 1.86, y);
const zlote = (c: Clay) => c.push(p => 0.0025 * fbm(p, 34, 2), 0.006).paint(p => 0.75 * clamp(fbm(p, 17) * 1.8 + 0.1), { col: TARN, gloss: 0.45 });
const w3 = (o: V3, x: number, X: V3, y: number, Y: V3, z: number, Z: V3): V3 => add(o, add(mul(X, x), add(mul(Y, y), mul(Z, z))));

export const CIALO: Part[] = [
  // ------------------------------------------------------------ tułów: kontusz rozchylony na żupanie
  { name: 'tors', res: 0.04, skin: { col: SUKNO, gloss: 0.12, slot: M.sukno }, clay: c => {
    c.egg([0, 1.62, 0.0], [0.33, 0.28, 0.225], { bone: 'chest' }).egg([0, 1.33, 0.055], [0.3, 0.24, 0.255], { bone: 'spine', k: 0.14 }).egg([0, 1.12, 0.0], [0.285, 0.17, 0.225], { bone: 'hips', k: 0.1 });
    c.limb([-0.3, 1.78, -0.03], [0.3, 1.78, -0.03], 0.125, 0.125, { bone: 'chest', k: 0.12 }).limb([0, 1.78, -0.02], [0, 1.93, 0.0], 0.14, 0.122, { bone: ['chest', 'neck'], k: 0.07 });
    c.both((s, x) => { const n = s > 0 ? 'L' : 'P'; c.egg(x([0.385, 1.79, -0.02]), [0.13, 0.115, 0.13], { bone: `bark${n}`, k: 0.08 }); });
    c.push(p => { const v = smooth(klin(p[1]) + 0.05, klin(p[1]) - 0.03, Math.abs(p[0])) * smooth(-0.05, 0.08, p[2]), belly = smooth(1.5, 1.2, p[1]); return (1 - v) * (0.022 * (ridge([p[0] * 1.2, p[1] * 0.5 + Math.abs(p[0]) * 0.35, p[2]], 6, 2) - 0.6)) + v * 0.007 * Math.sin((p[1] + Math.abs(p[0]) * 0.5) * 60 + 3 * noise(p[0] * 9, p[1] * 5, 1)) * belly - v * 0.004; }, 0.04);
    c.paint(p => clamp(1.4 * fbm(p, 4.5) + 0.05), { col: SUKNO2 }).paint(p => smooth(klin(p[1]) + 0.012, klin(p[1]) - 0.012, Math.abs(p[0])) * smooth(0.0, 0.05, p[2]), { col: p => lerp([0.64, 0.52, 0.3], [0.37, 0.29, 0.16], clamp(0.5 + 1.2 * fbm(p, 7))), gloss: 0.5, slot: M.atlas });
    c.paint(p => 0.8 * smooth(0.3, 0.55, fbm(p, 3.4) + 0.2 * smooth(1.35, 1.1, p[1])), { col: CHAR });
  } },
  // ------------------------------------------------------------ rękawy żupana, obcisłe, zmarszczone przy łokciu, z długim mankietem
  { name: 'rekawy', res: 0.034, skin: { col: ATLAS, gloss: 0.45, slot: M.atlas }, clay: c => {
    c.both((s, x) => { const n = s > 0 ? 'L' : 'P', U = norm(sub(WRIST, ELBOW)); c.limb(x([0.36, 1.8, -0.02]), x(ELBOW), 0.108, 0.082, { bone: [`arm${n}`, `fore${n}`] }).limb(x(ELBOW), x(sub(WRIST, mul(U, 0.02))), 0.086, 0.056, { bone: `fore${n}`, k: 0.05 }).limb(x(sub(WRIST, mul(U, 0.085))), x(add(WRIST, mul(U, 0.018))), 0.06, 0.077, { bone: `fore${n}`, k: 0.02 }).cut(p => len(sub(x(p), add(WRIST, mul(U, 0.045)))) - 0.062, { col: CHAR, k: 0.01 }); });
    c.push(p => { const q: V3 = [Math.abs(p[0]), p[1], p[2]], a = sub(ELBOW, SHOULDER), t = clamp(dot(sub(q, SHOULDER), a) / dot(a, a)), e = Math.exp(-((len(sub(q, ELBOW)) / 0.13) ** 2)); const w = Math.exp(-(((q[1] - 1.27) / 0.07) ** 2)), sk = noise(q[0] * 7, q[1] * 7, q[2] * 7); return (0.0095 * e + 0.0065 * w + 0.0022) * Math.sin((q[1] * 0.85 - q[0] * 0.5 + q[2] * 0.35) * 62 + 7 * sk) * (t < 0.1 ? 0.4 : 1) + 0.013 * (ridge([q[0], q[1] * 0.7, q[2]], 7, 2) - 0.6) + 0.003 * fbm(p, 15, 2); }, 0.024);
    c.paint(p => clamp(1.5 * fbm(p, 6) + 0.05), { col: ATLAS2 }).paint(p => 0.75 * smooth(0.25, 0.6, fbm(p, 5) + 0.3 * smooth(1.35, 1.2, p[1])), { col: '#2a1c12' });
  } },
  // ------------------------------------------------------------ dłonie pana: kościste, z pazurami
  { name: '_dlonie', res: 0.0145, skin: { col: SKIN, gloss: 0.45, slot: M.skora }, clay: c => {
    c.both((s, x) => { const n = s > 0 ? 'L' : 'P', S = DLON, q = (a: number, b: number, z: number) => x(dlon(a * S, b * S, z * S)), nail = { col: HORN, gloss: 0.8, slot: M.rog };
      c.limb(q(0, -0.03, 0), q(0, 0.03, 0), 0.036 * S * 0.8, 0.034 * S * 0.8, { bone: `hand${n}` }).egg(q(0.001, 0.055, 0), [0.03 * S, 0.046 * S, 0.034 * S], { bone: `hand${n}`, k: 0.02 });
      PALEC.forEach(([px, L], i) => { const [p1, p2] = i === 0 ? [`wsk1${n}`, `wsk2${n}`] : i === 1 ? [`sro1${n}`, `sro2${n}`] : [`mal1${n}`, `mal2${n}`], sp = (1.5 - i) * 0.1, r = i === 3 ? 0.0092 : 0.0108, y0 = 0.092 - 0.004 * (i - 1) ** 2, f = (t: number, z: number) => q(px + sp * L * t, y0 + L * t, z);
        c.limb(q(px * 0.45, 0.012, 0.012), f(0, 0.007), r * S * 0.8, r * S * 1.12, { bone: `hand${n}`, k: 0.014 }).ball(f(0, 0.009), r * S * 1.2, { bone: p1, k: 0.012 }).limb(f(0, 0.004), f(0.44, 0.003), r * S * 1.02, r * S * 0.9, { bone: p1, k: 0.006 }).ball(f(0.45, 0.005), r * S * 1.08, { bone: p1, k: 0.007 }).limb(f(0.45, 0.003), f(0.77, -0.007), r * S * 0.9, r * S * 0.76, { bone: p2, k: 0.005 }).ball(f(0.78, -0.006), r * S * 0.86, { bone: p2, k: 0.005 }).limb(f(0.78, -0.008), f(1, -0.022), r * S * 0.76, r * S * 0.56, { bone: p2, k: 0.004 });
        c.tube([f(0.95, -0.013), f(1.18, -0.028), f(1.42, -0.062)], [r * S * 0.62, r * S * 0.44, r * S * 0.07], { ...nail, bone: p2, k: 0.003 }, undefined, 3); });
      c.limb(q(0.022, 0.02, -0.004), q(0.055, 0.058, -0.02), 0.0165 * S, 0.0128 * S, { bone: `kciuk${n}`, k: 0.014 }).limb(q(0.055, 0.058, -0.02), q(0.066, 0.1, -0.034), 0.012 * S, 0.0088 * S, { bone: `kciuk${n}`, k: 0.006 }).tube([q(0.066, 0.095, -0.03), q(0.069, 0.118, -0.04), q(0.066, 0.138, -0.06)], [0.0068 * S, 0.0046 * S, 0.0008 * S], { ...nail, bone: `kciuk${n}`, k: 0.003 }, undefined, 3); });
    c.push(p => 0.0028 * (ridge(p, 30, 2) - 0.55) + 0.0012 * fbm(p, 70, 2), 0.008).paint(p => 0.8 * clamp(1.4 * fbm(p, 13)), { col: '#7a4a38' }).paint(p => { const q = sub([Math.abs(p[0]), p[1], p[2]], WRIST); return 0.85 * smooth(0.13, 0.27, dot(q, PALCE)); }, { col: SKIN2 }).paint(p => 0.7 * smooth(0.6, 0.35, ridge(p, 30, 2)), { col: SKIN2 });
  } },
  // ------------------------------------------------------------ złoto: pierścienie, spinka delii, pętlice, guzy, kolczyk, klejnot czapki
  { name: '_zloto', res: 0.0125, skin: { col: GOLD, gloss: 0.9, slot: M.zloto }, clay: c => {
    c.both((s, x) => { const n = s > 0 ? 'L' : 'P', S = DLON, at = (i: number, t: number) => { const [px, L] = PALEC[i]; return dlon((px + (1.5 - i) * 0.1 * L * t) * S, (0.092 - 0.004 * (i - 1) ** 2 + L * t) * S, 0.004 * S); }, axis = x(PALCE), gem = (p: V3, r: number, col: string, bone: string) => c.egg(x(add(p, mul(GRZBIET, 0.019))), [r, r * 0.9, r], { bone, k: 0.002, col, gloss: 1, glow: 0.3 });
      for (const [i, t, b, col] of (s > 0 ? [[0, 0.24, 'wsk1', '#5a1a10'], [2, 0.26, 'mal1', '#c8a24a']] : [[1, 0.25, 'sro1', '#c8a24a'], [3, 0.3, 'mal1', '#5a1a10'], [0, 0.6, 'wsk2', '#c8a24a']]) as [number, number, string, string][]) { obrecz(c, x(at(i, t)), axis, 0.0148, 0.0044, { bone: `${b}${n}`, k: 0 }); gem(at(i, t), 0.0105, col, `${b}${n}`); }
    });
    for (let i = 0; i < 9; i++) { const y = 1.86 - i * 0.068, z = 0.118 + 0.17 * smooth(1.9, 1.5, y) + 0.018 * smooth(1.55, 1.35, y); c.ball([0, y, z], 0.0135, { bone: y > 1.5 ? 'chest' : 'spine', k: 0.002 }); }
    // łańcuch z herbową spinką spina delię
    c.tube([[-0.2, 1.735, 0.215], [-0.1, 1.69, 0.268], [0, 1.672, 0.285], [0.1, 1.69, 0.268], [0.2, 1.735, 0.215]], [0.011], { bone: 'chest', k: 0.004 }, undefined, 6).push(p => (p[1] < 1.76 && p[1] > 1.64 && Math.abs(p[0]) < 0.2 && p[2] > 0.19 ? 0.0035 * Math.sin(p[0] * 230) : 0), 0.005);
    c.both((s, x) => { c.egg(x([0.2, 1.735, 0.225]), [0.036, 0.04, 0.02], { bone: 'chest', k: 0.004 }).torus(x([0.2, 1.735, 0.24]), 0.026, 0.0055, { bone: 'chest', k: 0.004 }, [80, s * 25, 0]).ball(x([0.202, 1.735, 0.247]), 0.0125, { bone: 'chest', k: 0.002, col: '#ffe9a0', glow: 0.75, gloss: 1 }); });
    c.torus([0.178, 2.085, 0.035], 0.023, 0.0045, { bone: 'head', k: 0 }, [90, 65, 0]);
    // szkofia: klejnot przy piórze
    { const o: V3 = [0.06, 2.4, 0.262]; c.egg(o, [0.034, 0.046, 0.016], { bone: 'czapka', k: 0.003 }, [-8, 14, 0]).ball(add(o, [0.004, 0, 0.015]), 0.018, { bone: 'czapka', k: 0.002, col: '#ffe9a0', glow: 0.95, gloss: 1 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; c.ball(add(o, [Math.cos(a) * 0.036, Math.sin(a) * 0.047, 0.004]), 0.0085, { bone: 'czapka', k: 0.003 }); } c.limb(add(o, [0.002, 0.03, -0.004]), add(o, [0.012, 0.1, -0.02]), 0.013, 0.009, { bone: 'czapka', k: 0.005 }); }
    zlote(c);
  } },
  // ------------------------------------------------------------ pas kontuszowy z węzłem
  { name: '_pas', res: 0.024, skin: { col: '#8a7440', gloss: 0.4, slot: M.pas, bone: 'hips' }, clay: c => {
    c.egg([0.165, 1.175, 0.305], [0.062, 0.055, 0.042], {}, [0, 24, 20]).tube([[0.155, 1.23, 0.3], [0.125, 1.18, 0.352], [0.17, 1.115, 0.33]], [0.026, 0.036, 0.028], { k: 0.01 }, undefined, 4).tube([[0.205, 1.2, 0.315], [0.225, 1.165, 0.315], [0.2, 1.125, 0.32]], [0.018, 0.024, 0.018], { k: 0.01 }, undefined, 3);
    c.push(p => 0.005 * Math.sin((p[0] * 0.8 + p[1] * 0.5) * 190 + 2 * noise(p[0] * 12, p[1] * 12, p[2] * 12)), 0.012).paint(p => clamp(1.4 * fbm(p, 12)), { col: '#4d3f22' });
  } },
  // ------------------------------------------------------------ delia: wyleniały kołnierz
  { name: 'kolnierz', res: 0.053, skin: { col: FUTRO, gloss: 0.08, slot: M.futro, bone: 'chest' }, clay: c => {
    c.tube([[0.17, 1.6, 0.262], [0.225, 1.76, 0.2], [0.25, 1.88, 0.05], [0.17, 1.96, -0.12], [0, 1.985, -0.175], [-0.17, 1.96, -0.12], [-0.25, 1.88, 0.05], [-0.225, 1.76, 0.2], [-0.17, 1.6, 0.262]], [0.045, 0.074, 0.098, 0.098, 0.1, 0.098, 0.098, 0.074, 0.045], { k: 0.05 }, undefined, 4);
    c.both((s, x) => { const n = s > 0 ? 'L' : 'P'; c.tube([x([0.2, 1.88, -0.03]), x([0.4, 1.875, -0.05]), x([0.525, 1.78, -0.06])], [0.095, 0.105, 0.082], { k: 0.07 }, ['chest', `bark${n}`, `bark${n}`], 4).limb(x([0.2, 1.84, -0.17]), x([0.46, 1.77, -0.17]), 0.075, 0.065, { bone: ['chest', `bark${n}`], k: 0.08 }); });
    c.push(p => 0.03 * (ridge(p, 7, 2) - 0.55) + 0.01 * fbm(p, 17, 2), 0.045).paint(p => clamp(1.4 * fbm(p, 7) + 0.1), { col: '#332a23' }).paint(p => 0.8 * smooth(0.62, 0.7, noise(p[0] * 7.5 + 2, p[1] * 7.5, p[2] * 7.5)), { col: '#7a5f4a' });
  } },
  // ------------------------------------------------------------ kozie nogi i kopyta
  { name: 'nogi', res: 0.036, skin: { col: '#2c211c', gloss: 0.15, slot: M.futro }, clay: c => {
    c.both((s, x) => { const n = s > 0 ? 'L' : 'P', [a, b, d, e] = LEG; c.limb(x(lerp(a, b, 0.55)), x(b), 0.1, 0.088, { bone: [`udo${n}`, `golen${n}`] }).limb(x(b), x(d), 0.085, 0.052, { bone: `golen${n}`, k: 0.05 }).egg(x(add(d, [0, 0.03, -0.02])), [0.048, 0.06, 0.055], { bone: `golen${n}`, k: 0.03 }).limb(x(d), x(e), 0.049, 0.044, { bone: `skok${n}`, k: 0.03 }).egg(x(add(e, [0, 0.0, -0.008])), [0.052, 0.045, 0.055], { bone: `kopyto${n}`, k: 0.025 });
      for (const g of [1, -1]) c.form(p => { const q = x(p), y = q[1], w = 0.036 + 0.018 * smooth(0.11, 0, y), X = (q[0] - e[0] - g * (0.027 + 0.008 * smooth(0.1, 0, y))) / w, Z = (q[2] - e[2] - 0.03 - 0.045 * smooth(0.11, 0, y)) / (w * 2.05); return Math.max((Math.hypot(X, Z) - 1) * w * 0.8, y - 0.105, -y); }, x(add(e, [0, -0.05, 0.05])), 0.17, { bone: `kopyto${n}`, k: 0.006, col: HORN, gloss: 0.75, slot: M.rog }); });
    c.push(p => (p[1] > 0.11 ? 0.016 * (ridge([p[0], p[1] * 0.4, p[2]], 13, 2) - 0.55) : 0.003 * Math.sin(p[1] * 260)), 0.02).paint(p => smooth(0.05, 0.0, p[1]), { col: HORN2 }).paint(p => 0.6 * clamp(1.3 * fbm(p, 9)) * smooth(0.12, 0.2, p[1]), { col: '#54463a' });
  } },
  // ------------------------------------------------------------ ogon zakończony kutasem jak pas
  { name: '_ogon', res: 0.028, skin: { col: '#3d221c', gloss: 0.5, slot: M.skora }, clay: c => {
    c.tube(TAIL, [0.05, 0.043, 0.034, 0.028, 0.0235, 0.02, 0.019], { k: 0.02 }, TAIL.map((_, i) => `ogon${i}`), 6).push(p => 0.0035 * Math.sin(Math.atan2(p[1] - 0.86, p[0] + 0.55) * 90) + 0.003 * fbm(p, 20, 2), 0.008).paint(p => clamp(fbm(p, 9) * 1.6), { col: CHAR });
  } },
  { name: '_kutas', res: 0.02, skin: { col: GOLD, gloss: 0.6, slot: M.pas, bone: 'kutas' }, clay: c => {
    const K: V3 = [-0.88, 1.165, -0.013], U = norm(sub(K, TAIL[6])), at = (t: number): V3 => add(K, mul(U, t)); c.ball(at(0.0), 0.034, {}).torus(at(-0.032), 0.022, 0.009, { k: 0.006 }, [0, 0, -20]).egg(at(0.045), [0.045, 0.036, 0.045], { k: 0.012 }, [0, 0, -20]).limb(at(0.05), at(0.11), 0.034, 0.045, { k: 0.02 });
    c.push(p => { const q = sub(p, K), h = dot(q, U), a = Math.atan2(q[2], dot(q, norm(cross(U, [0, 0, 1])))); return h > 0.025 ? 0.005 * Math.sin(a * 11) : 0.003 * Math.sin(h * 300 + a * 2); }, 0.008).paint(p => 0.7 * clamp(1.3 * fbm(p, 20)), { col: TARN });
  } },
  // ------------------------------------------------------------ karabela w pochwie
  { name: '_pochwa', res: 0.026, skin: { col: LEATHER, gloss: 0.55, slot: M.rzemien, bone: 'pochwa' }, clay: c => {
    const k = (t: number) => w3(GRIP, 0, EDGE, t, BLADE, -0.13 * (t / 0.9) ** 2, EDGE), sh: V3[] = [0.085, 0.3, 0.55, 0.78, 0.93].map(k); const X = norm(cross(BLADE, EDGE));
    c.tube(sh, [0.034, 0.034, 0.032, 0.028, 0.021], { k: 0.01 }, undefined, 5).keep(p => Math.abs(dot(sub(p, GRIP), X)) - 0.021, { k: 0.012 });
    for (const [t, r] of [[0.105, 0.041], [0.32, 0.039], [0.6, 0.036]] as const) obrecz(c, k(t), BLADE, r * 0.82, 0.0085, { col: GOLD, gloss: 0.9, slot: M.zloto, k: 0.003 }); c.tube([k(0.8), k(0.88), k(0.945)], [0.032, 0.029, 0.018], { col: GOLD, gloss: 0.9, slot: M.zloto, k: 0.004 }, undefined, 3).tube([k(0.32), add(k(0.2), [-0.03, 0.05, 0.05]), [0.3, 1.2, 0.22]], [0.0085], { col: LEATHER, k: 0.004 }, ['pochwa', 'pochwa', 'hips'], 4).tube([k(0.12), [0.33, 1.2, 0.18]], [0.0085], { col: LEATHER, k: 0.004 }, ['pochwa', 'hips'], 4);
    c.paint(p => 0.6 * clamp(1.4 * fbm(p, 12)), { col: '#4d3323' });
  } },
  { name: '_szabla', res: 0.0145, skin: { col: GOLD, gloss: 0.9, slot: M.zloto, bone: 'szabla' }, clay: c => {
    const X = norm(cross(BLADE, EDGE)), at = (e: number, t: number, x = 0) => w3(GRIP, e, EDGE, t, BLADE, x, X);
    // sama głownia powstaje w grze (src/world/demons/boruta/bron.ts), tu jest rękojeść z jelcem
    c.tube([at(0.006, 0.055), at(0.003, 0), at(-0.002, -0.05), at(0.012, -0.088), at(0.036, -0.1)], [0.0165, 0.0175, 0.0165, 0.018, 0.0095], { col: LEATHER, slot: M.rzemien, gloss: 0.4, k: 0.006 }, undefined, 4); // rękojeść z głową orła
    c.tube([at(0.0, -0.075), at(0.018, -0.104), at(0.046, -0.098), at(0.054, -0.082)], [0.02, 0.021, 0.0125, 0.003], { k: 0.006 }, undefined, 4).tube([at(-0.062, 0.05), at(0, 0.062), at(0.066, 0.05)], [0.0085, 0.013, 0.0085], { k: 0.006 }, undefined, 4).ball(at(-0.066, 0.05), 0.0125, { k: 0.004 }).ball(at(0.07, 0.05), 0.0125, { k: 0.004 }).limb(at(0, 0.02), at(0, 0.1), 0.011, 0.009, { k: 0.006 });
    c.push(p => { const t = dot(sub(p, GRIP), BLADE); return t < 0.03 && t > -0.07 ? 0.002 * Math.sin(t * 420) : 0; }, 0.004).paint(p => 0.6 * clamp(fbm(p, 22) * 1.6), { col: '#5d5040' });
  } },
];
