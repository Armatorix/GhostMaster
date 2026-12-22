import { add, ball, clamp, egg, fbm, limb, mul, noise, norm, rand, ridge, smooth, type Clay, type Part, type V3 } from '../../clay.ts';
import { CAP, EYE, EYE_R, SMILE, WAS, smile } from './miary.ts';

/** Rodzaje materiału (slot), czyta je faktura w ruchu demona. */
export const M = { skora: 1, rog: 2, sukno: 3, atlas: 4, futro: 5, wlos: 6, zloto: 7, zab: 8, pas: 9, rzemien: 10, stal: 11 } as const;
const SKIN = '#93644c', SKIN2 = '#5d3528', RUM = '#a04a3a', SOOT = '#1d1310', HORN = '#2b221e', HORN2 = '#a08f74', HAIR = '#191416', GREY = '#8c857c', SUKNO = '#5c2027';
/** Pierwszy punkt powierzchni na drodze z p w kierunku d. */
const hit = (c: Clay, p: V3, d: V3, out = 0): V3 => { let q = p; for (let i = 0; i < 60; i++) { const v = c.dist(q); if (v < 0.0008) break; q = add(q, mul(d, Math.max(0.0006, v * 0.7))); } return add(q, mul(d, -out)); };

/** Twarz pana na włościach. plain: bez zmarszczek i ust, do osadzania zębów. */
function twarz(c: Clay, plain = false) {
  const B = { bone: 'head' };
  c.egg([0, 2.215, 0.055], [0.15, 0.165, 0.172], B).egg([0, 2.11, 0.115], [0.127, 0.15, 0.122], { ...B, k: 0.07 }).egg([0, 1.985, 0.135], [0.108, 0.07, 0.108], { ...B, k: 0.055 }).egg([0, 1.922, 0.2], [0.05, 0.036, 0.044], { ...B, k: 0.04 });
  c.limb([0, 1.8, -0.03], [0, 2.03, 0.01], 0.115, 0.1, { bone: ['neck', 'head'], k: 0.05 });
  c.both((s, x) => {
    c.egg(x([0.094, 2.108, 0.175]), [0.046, 0.032, 0.05], { ...B, k: 0.035 }, [0, 0, s * 18]); // kości policzkowe, uniesione uśmiechem
    c.egg(x([0.078, 2.07, 0.2]), [0.034, 0.028, 0.036], { ...B, k: 0.025 });
    c.tube([x([0.014, 2.205, 0.248]), x([0.07, 2.232, 0.236]), x([0.138, 2.212, 0.165])], [0.018, 0.024, 0.014], { ...B, k: 0.022 });
    c.cut(ball(x([EYE[0], EYE[1], EYE[2] + 0.022]), EYE_R * 0.96), { col: SOOT, k: 0.014 });
    c.tube([x([0.022, 2.182, 0.244]), x([0.05, 2.209, 0.256]), x([0.086, 2.214, 0.246]), x([0.116, 2.184, 0.208])], [0.008, 0.0125, 0.0125, 0.007], { ...B, k: 0.01 }, undefined, 4).tube([x([0.026, 2.138, 0.242]), x([0.062, 2.12, 0.249]), x([0.104, 2.142, 0.22])], [0.007, 0.0115, 0.007], { ...B, k: 0.011 }).tube([x([0.032, 2.118, 0.244]), x([0.068, 2.096, 0.247]), x([0.106, 2.116, 0.216])], [0.005, 0.009, 0.005], { ...B, k: 0.012 });
    c.limb(x([0.14, 2.13, 0.05]), x([0.182, 2.16, 0.015]), 0.04, 0.03, { ...B, k: 0.025 }).limb(x([0.17, 2.165, 0.015]), x([0.232, 2.262, -0.045]), 0.036, 0.004, { ...B, k: 0.03 }).cut(limb(x([0.165, 2.13, 0.052]), x([0.212, 2.225, 0.004]), 0.022, 0.006), { col: SKIN2, k: 0.014 }); // spiczaste uszy
  });
  c.tube([[0, 2.222, 0.228], [0.001, 2.186, 0.264], [0.003, 2.152, 0.302], [0.003, 2.12, 0.32], [0.002, 2.09, 0.327], [0, 2.074, 0.312]], [0.013, 0.0145, 0.0195, 0.0205, 0.0215, 0.0125], { ...B, k: 0.028 }, undefined, 5).ball([0.004, 2.146, 0.305], 0.0175, { ...B, k: 0.012 });
  c.both((_s, x) => c.egg(x([0.03, 2.094, 0.292]), [0.0195, 0.0175, 0.026], { ...B, k: 0.012 }, [-18, 0, 0]).cut(ball(x([0.0185, 2.075, 0.311]), 0.0105), { col: SOOT, k: 0.006 }));
  if (plain) return;
  // usta: rozcięcie od ucha do ucha, w środku żar
  c.cut(p => Math.max(Math.abs(p[1] - smile(p[0]) + 0.004) - 0.033 * Math.sqrt(Math.max(0.015, 1 - (p[0] / SMILE) ** 2)), Math.abs(p[0]) - SMILE, 0.11 - p[2]) * 0.8, { col: '#1a0705', glow: 0.1, gloss: 0.8, k: 0.007 });
  c.push(p => { const s = Math.abs(p[0]), m = p[1] - smile(p[0]), front = smooth(0.1, 0.18, p[2]), lips = smooth(0.052, 0.03, Math.abs(m)) * smooth(0.02, 0.034, Math.abs(m)) * front * smooth(SMILE + 0.03, SMILE, s);
    const crow = smooth(0.09, 0.115, s) * smooth(0.165, 0.14, s) * smooth(2.12, 2.14, p[1]) * smooth(2.24, 2.2, p[1]) * Math.sin(Math.atan2(p[1] - 2.17, s - 0.07) * 13), fold = smooth(0.012, 0, Math.abs(s - 0.045 - 0.62 * Math.max(0, 2.1 - p[1]))) * smooth(2.12, 2.09, p[1]) * smooth(1.98, 2.0, p[1]) * front, brow = smooth(2.225, 2.245, p[1]) * front * Math.sin(p[1] * 330 + 5 * noise(p[0] * 9, 1, 1));
    return 0.0045 * lips + 0.0026 * crow - 0.007 * fold + 0.0022 * brow + 0.0036 * (ridge([p[0], p[1] * 0.8, p[2]], 15) - 0.55) + 0.002 * fbm(p, 42, 2); }, 0.014);
  c.paint(p => clamp(1.5 * fbm(p, 7) + 0.05), { col: '#7a4d3c' }).paint(p => 0.8 * smooth(0.6, 0.35, ridge([p[0], p[1] * 0.8, p[2]], 15)), { col: SKIN2 });
  c.paint(p => 0.75 * smooth(0.075, 0.03, Math.hypot(Math.abs(p[0]) - 0.062, (p[1] - 2.165) * 1.1)) * smooth(0.12, 0.17, p[2]), { col: '#3a1f1a' }).paint(p => 0.7 * smooth(0.055, 0.02, Math.hypot(p[0], p[1] - 2.105, p[2] - 0.33)), { col: RUM, gloss: 0.55 }).paint(p => 0.45 * smooth(0.04, 0.01, Math.hypot(Math.abs(p[0]) - 0.09, p[1] - 2.09)) * smooth(0.12, 0.17, p[2]), { col: RUM });
  c.paint(p => 0.75 * smooth(2.262, 2.29, p[1]) * (0.6 + 0.5 * noise(p[0] * 60, p[1] * 60, p[2] * 60)), { col: '#5b4a44' }).paint(p => 0.85 * smooth(1.93, 1.88, p[1]), { col: SOOT }); // sina, podgolona czaszka
  c.paint(p => smooth(0.006, -0.008, p[1] - smile(p[0])) * smooth(0.05, 0.1, p[2]) * smooth(1.9, 1.92, p[1]), { bone: 'jaw' });
}

/** Włos wzdłuż pasma: ciemny, z siwymi smugami i nadpalonym końcem. */
const pasmo = (c: Clay, amt = 0.5) => { c.push(p => 0.007 * (ridge([p[0], p[1] * 0.4, p[2]], 34) - 0.5) + 0.004 * fbm(p, 22, 2), 0.012).paint(p => amt * smooth(0.55, 0.75, noise(p[0] * 21, p[1] * 7, p[2] * 21)), { col: GREY }); };

const OTOK = (p: V3) => { const x = p[0] / 1.0, z = (p[2] - CAP[2]) / 1.13; return { r: Math.hypot(x, z), a: Math.atan2(x, z) }; };
/** Cztery rogi rogatywki: promień w kierunku a na wysokości h (0 otok, 1 dno czapki). Róg idzie na przód. */
const kwadrat = (a: number, h: number) => { const q = Math.abs(Math.cos(a * 2)), sq = 0.118 + 0.02 * h, edge = sq / Math.max(Math.abs(Math.cos(a - Math.PI / 4)), Math.abs(Math.sin(a - Math.PI / 4))); return (1 - h) * 0.165 + h * Math.min(edge, 0.232 - 0.02 * (1 - q)); };
/** Tor rogu od czaszki na zewnątrz i w górę. */
export const ROG: V3[] = [[0.085, 2.3, 0.08], [0.17, 2.39, 0.095], [0.285, 2.475, 0.085], [0.375, 2.6, 0.06], [0.39, 2.75, 0.055], [0.33, 2.885, 0.085], [0.268, 2.952, 0.125]];

export const GLOWA: Part[] = [
  { name: 'glowa', res: 0.0136, skin: { col: SKIN, bone: 'head', gloss: 0.42, slot: M.skora }, clay: c => { twarz(c); c.keep(p => Math.max(1.905 - p[1], p[1] - 2.315, -0.055 - p[2] + 0.1 * smooth(0.17, 0.13, Math.abs(p[0]))), { k: 0.002 }); } },
  // tył głowy i czub: widać je dopiero, gdy uchyla czapki
  { name: 'czaszka', res: 0.034, skin: { col: '#6b4a40', bone: 'head', gloss: 0.4, slot: M.skora }, clay: c => { c.egg([0, 2.212, 0.045], [0.146, 0.163, 0.168]).limb([0, 1.8, -0.03], [0, 2.05, 0.01], 0.108, 0.1, { bone: ['neck', 'head'], k: 0.05, col: SOOT }).push(p => 0.006 * fbm(p, 9), 0.01); } },
  { name: '_zeby', res: 0.0085, skin: { col: '#d8c79a', gloss: 0.7, bone: 'head', slot: M.zab }, clay: c => {
    const h = new (c.constructor as new () => Clay)(); twarz(h, true); const r = rand(5);
    // za dużo zębów: dwa rzędy u góry i dwa na dole, co któryś złoty
    for (const row of [0, 1]) for (let i = -8; i <= 8; i++) { const x = (i + row * 0.5) * 0.0122, y = smile(x), q = hit(h, [x * 1.5, y + 0.012, 0.5], norm([-x * 1.7, 0, -1]), -0.012 - row * 0.012), fang = Math.abs(i) === 3 && !row ? 1 : 0, L = 0.0135 + 0.003 * r() + fang * 0.008, gold = !row && (i === 2 || i === -5); c.limb([q[0], y + 0.021, q[2]], [q[0] * 0.99, y + 0.021 - L * 1.35, q[2] + 0.002], 0.0062, fang ? 0.0018 : 0.0044, { k: 0.0012, ...(gold ? { col: '#d9a63a', gloss: 0.95, slot: M.zloto } : {}) }); }
    for (const row of [0, 1]) for (let i = -7; i <= 7; i++) { const x = (i + row * 0.5) * 0.0122 + 0.004, y = smile(x), q = hit(h, [x * 1.5, y - 0.018, 0.5], norm([-x * 1.7, 0, -1]), -0.014 - row * 0.012), L = 0.012 + 0.005 * r(), gold = !row && i === -1; c.limb([q[0], y - 0.029, q[2]], [q[0], y - 0.029 + L * 1.25, q[2] + 0.001], 0.006, 0.0036, { k: 0.0012, bone: 'jaw', ...(gold ? { col: '#d9a63a', gloss: 0.95, slot: M.zloto } : {}) }); }
    c.paint(p => 0.55 * clamp(fbm(p, 60, 2) + 0.25), { col: '#8a6f3e' });
  } },
  { name: '_wasy', res: 0.0165, skin: { col: HAIR, gloss: 0.5, slot: M.wlos }, clay: c => {
    // sumiaste wąsy: gruby warkocz pasm, który na końcu zwija się jak ogon
    c.both((s, x) => { const n = s > 0 ? 'L' : 'P', chain = ['head', 'head', `was1${n}`, `was1${n}`, `was2${n}`, `was2${n}`, `was3${n}`, `was3${n}`, `was3${n}`, `was3${n}`], R = [0.017, 0.029, 0.033, 0.028, 0.021, 0.017, 0.0135, 0.011, 0.0085, 0.003];
      c.tube(WAS.map(x), R, { k: 0.02 }, chain, 4); for (const g of [0, 2.1, 4.2]) c.tube(WAS.slice(0, 8).map((p, i) => { const a = g + i * 0.95, w = R[i] * 0.62; return x([p[0] + Math.sin(a) * w * 0.4, p[1] + Math.cos(a) * w, p[2] + Math.abs(Math.sin(a)) * w]); }), R.slice(0, 8).map(r => r * 0.55), { k: 0.006 }, chain.slice(0, 8), 4);
      c.tube([x([0.022, 2.232, 0.262]), x([0.07, 2.262, 0.262]), x([0.13, 2.272, 0.212]), x([0.185, 2.315, 0.185]), x([0.205, 2.36, 0.19])], [0.012, 0.0195, 0.0165, 0.011, 0.003], { k: 0.012, bone: `brew${n}` }, undefined, 4); }); // krzaczaste brwi zadarte jak wąsy
    pasmo(c, 0.55);
  } },
  { name: '_broda', res: 0.0225, skin: { col: HAIR, gloss: 0.4, slot: M.wlos }, clay: c => {
    const r = rand(23); // rozdwojona broda, każda połowa zakręca na zewnątrz
    for (let i = 0; i < 13; i++) { const u = (i / 12) * 2 - 1, sd = u >= 0 ? 1 : -1, w = 1 - Math.abs(u), L = 0.17 + 0.16 * Math.sin(Math.min(1, w * 1.5) * 1.57) * (0.8 + 0.4 * r()), j = (k: number) => (r() - 0.5) * k; const a: V3 = [u * 0.092, 1.948 + 0.04 * Math.abs(u) ** 2, 0.215 - 0.1 * u * u];
      c.tube([a, add(a, [u * 0.012, -L * 0.3, 0.035 + j(0.012)]), add(a, [u * -0.02 + sd * 0.012, -L * 0.68, 0.045 + j(0.014)]), add(a, [u * -0.045 + sd * 0.028, -L, 0.05 + j(0.01)]), add(a, [u * -0.045 + sd * 0.06, -L - 0.012, 0.062])], [0.021, 0.026, 0.021, 0.0125, 0.003], { k: 0.012 }, ['jaw', 'broda1', 'broda2', 'broda3', 'broda3'], 4); }
    c.tube([[0, 1.936, 0.252], [0, 1.918, 0.266], [0, 1.885, 0.275]], [0.014, 0.02, 0.01], { k: 0.014, bone: 'jaw' }, undefined, 3); pasmo(c, 0.6);
    c.paint(p => 0.8 * smooth(1.71, 1.63, p[1]), { col: '#6d665f' });
  } },
  { name: 'rogi', res: 0.0235, skin: { col: HORN, gloss: 0.62, bone: 'head', slot: M.rog }, clay: c => {
    c.both((_s, x) => c.tube(ROG.map(x), [0.05, 0.052, 0.046, 0.037, 0.027, 0.0165, 0.003], { k: 0.01 }, undefined, 6));
    c.push(p => { const t = Math.atan2(p[1] - 2.62, Math.abs(p[0]) - 0.2); return (0.0055 * Math.sin(t * 34 + 1.5 * noise(p[0] * 12, p[1] * 12, p[2] * 12)) - 0.002) * smooth(2.88, 2.7, p[1]) + 0.003 * fbm(p, 26, 2); }, 0.012).paint(p => smooth(2.68, 2.9, p[1]) + 0.25 * clamp(fbm(p, 9) * 2), { col: HORN2, gloss: 0.8 }).paint(p => 0.8 * smooth(2.93, 2.955, p[1]), { col: '#e0cfa6' });
  } },
  { name: 'czapka', res: 0.0305, skin: { col: SUKNO, bone: 'czapka', gloss: 0.12, slot: M.sukno }, clay: c => {
    // wysoka rogatywka: miękkie dno z czterema rogami, zapadnięte w środku
    c.form(p => { const o = OTOK([p[0] - 0.16 * (p[1] - CAP[1]) * 0.3, p[1], p[2] + 0.12 * (p[1] - CAP[1])]), h = clamp((p[1] - CAP[1]) / 0.29), top = 2.638 + 0.03 * smooth(0.1, 0.24, o.r) - 0.05 * smooth(0.14, 0, o.r) + 0.06 * p[0]; return Math.max((o.r - kwadrat(o.a, h ** 1.4)) * 0.75, (p[1] - top) * 0.8, 2.29 - p[1]); }, [0, 2.45, 0.03], 0.4);
    c.both((s, x) => c.torus(x([0.168, 2.405, 0.095]), 0.054, 0.014, { k: 0.02 }, [0, 0, s * -48]).cut(limb(x([0.1, 2.33, 0.09]), x([0.26, 2.465, 0.088]), 0.052, 0.05), { col: '#120b0c', k: 0.008 })); // dziury wydarte przez rogi
    c.cut(egg([0, 2.27, CAP[2]], [0.15, 0.09, 0.165]), { col: '#0d0809', k: 0.01, slot: M.futro });
    c.push(p => { const o = OTOK(p); return 0.012 * (ridge([p[0], p[1] * 0.45, p[2]], 8, 2) - 0.6) - 0.007 * smooth(0.02, 0.004, Math.abs(Math.sin(o.a * 2))) * smooth(2.42, 2.46, p[1]) + 0.004 * fbm(p, 20, 2); }, 0.02);
    c.paint(p => clamp(1.4 * fbm(p, 6) + 0.05), { col: '#36141a' }).paint(p => 0.7 * smooth(0.55, 0.8, noise(p[0] * 11, p[1] * 11, p[2] * 11)) * smooth(2.55, 2.64, p[1]), { col: '#8a5548' }).paint(p => 0.9 * smooth(0.085, 0.055, Math.hypot(Math.abs(p[0]) - 0.18, p[1] - 2.415, p[2] - 0.095)), { col: '#160c0c' });
  } },
  { name: '_otok', res: 0.036, skin: { col: '#53473b', bone: 'czapka', gloss: 0.1, slot: M.futro }, clay: c => {
    c.form(p => { const o = OTOK(p), y = p[1] - CAP[1] - 0.012 * Math.cos(o.a); return (Math.hypot((o.r - 0.185) / 1, Math.max(0, Math.abs(y) - 0.03)) - 0.034 + 0.02 * smooth(0.16, 0.03, Math.abs(o.a)) ) * 0.85; }, CAP, 0.27);
    c.push(p => 0.014 * (ridge(p, 13, 2) - 0.55), 0.02).paint(p => clamp(1.5 * fbm(p, 9)), { col: '#2f2620' });
  } },
];
