import { add, ball, clamp, cross, dot, egg, fbm, lerp, mul, noise, norm, rand, rgb, ridge, smooth, sub, type Bone, type Clay, type Mix, type Sculpt, type V3 } from '../clay.ts';
import { BARK, GLOWA, LOKIEC, NADGARSTEK, NITKA, GUZIK, OKO, SK, WARKOCZ_L, WARKOCZ_P, WEGIEL, WOREK, krag, ogien, palec, usta } from './zima/miara.ts';

/**
 * Marzanna: słomiana kukła na krzyżaku. Tu powstaje to, co twarde: kij, słoma, głowa z płótna, twarz pod nią, wianek i lód.
 * Strój, wstążki, kłosy, sople i korale są cienkie, więc robi je ruch (world/demons/zima).
 * Rodzaje materiału (slot): 0 słoma, 1 płótno twarzy, 2 drewno, 3 prawdziwa twarz, 4 guzik, 5 węgiel, 6 lniane włosy, 7 suche kwiaty.
 */
const STRAW = rgb('#9c8148'), STRAW2 = rgb('#c9b27a'), CHAR = rgb('#14110f'), ASH = rgb('#3a3733'), LEN = rgb('#a8946a');
/** Kolor z osmaleniem po prawej stronie i popiołem na grzbietach. */
const osmal = (a: V3, k = 1) => (p: V3): V3 => lerp(a, lerp(CHAR, ASH, smooth(0.55, 0.85, noise(p[0] * 40, p[1] * 40, p[2] * 40))), k * ogien(p));
const sloma = (p: V3): V3 => osmal(lerp(mul(STRAW, 0.75), STRAW2, noise(p[0] * 60, p[1] * 9, p[2] * 60)))(p);
const bark = (s: number): V3 => [BARK[0] * s, BARK[1], BARK[2]], lok = (s: number): V3 => [LOKIEC[0] * s, LOKIEC[1], LOKIEC[2]], nad = (s: number): V3 => [NADGARSTEK[0] * s, NADGARSTEK[1], NADGARSTEK[2]];
const STRONY = [['L', 1], ['P', -1]] as const, sr = (a: V3, b: V3) => lerp(a, b, 0.5);

const bones: Bone[] = [
  { name: 'root', at: [0, 0, 0] }, { name: 'kij', at: [0, 0, -0.03], parent: 'root' }, { name: 'hips', at: [0, 1.06, -0.02], parent: 'kij' }, { name: 'spine', at: [0, 1.28, -0.02], parent: 'hips' }, { name: 'chest', at: [0, 1.52, -0.02], parent: 'spine' }, { name: 'neck', at: [0, 1.8, -0.01], parent: 'chest' }, { name: 'head', at: [0, 1.9, 0], parent: 'neck' },
  { name: 'jaw', at: [0, 1.99, 0.03], parent: 'head' }, { name: 'guzik', at: NITKA, parent: 'head' }, { name: 'wegiel', at: WEGIEL, parent: 'head' }, { name: 'wian', at: [0, 2.17, 0], parent: 'head' },
  ...STRONY.flatMap(([n, s]): Bone[] => [
    { name: `arm${n}`, at: bark(s), parent: 'chest' }, { name: `fore${n}`, at: lok(s), parent: `arm${n}` }, { name: `hand${n}`, at: nad(s), parent: `fore${n}` },
    ...(['A', 'B', 'T'] as const).flatMap((k): Bone[] => { const q = [0, 1, 2, 3, 4].map(i => palec(i, s)).filter(f => f.k === k), at = (j: number) => (q.length > 1 ? sr(q[0].p[j], q[1].p[j]) : q[0].p[j]); return [{ name: `f${k}1${n}`, at: at(0), parent: `hand${n}` }, { name: `f${k}2${n}`, at: at(1), parent: `f${k}1${n}` }]; }),
    ...(n === 'L' ? WARKOCZ_L : WARKOCZ_P).slice(0, -1).map((at, i): Bone => ({ name: `war${n}${i + 1}`, at, parent: i ? `war${n}${i}` : 'head' })),
    // wstążki od wianka: tył i bok, trzy kości
    ...[0, 1, 2].map((i): Bone => ({ name: `wst${n}${i + 1}`, at: [s * (0.13 + 0.05 * i), 2.12 - 0.34 * i, -0.11 - 0.03 * i], parent: i ? `wst${n}${i}` : 'head' })),
    // to, co zwisa z ramienia: wodorosty po lewej, strzępy po prawej
    ...[0, 1].map((i): Bone => ({ name: `zwis${n}${i + 1}`, at: [s * 0.45, 1.66 - 0.3 * i, -0.02], parent: i ? `zwis${n}1` : `arm${n}` })),
  ]),
  ...Array.from({ length: SK }, (_, i): Bone[] => [{ name: `sk${i}1`, at: krag(i, 1.06, 0.15), parent: 'hips' }, { name: `sk${i}2`, at: krag(i, 0.78, 0.36), parent: `sk${i}1` }]).flat(),
];

/** Kwiat zasuszony: warstwy płatków w czaszy i środek. o: miejsce, dir: dokąd patrzy. */
function kwiat(c: Clay, o: V3, dir: V3, R: number, n: number, col: V3, mid: V3, cup = 0.35, m: Mix = {}) {
  const w = norm(dir), u = norm(cross([0.1, 1, 0.2], w)), v = cross(w, u);
  for (const [l, k, lift] of [[0, 1, 0], [1, 0.68, 0.012]] as const) c.form(p => { const q = sub(p, o), x = dot(q, u), y = dot(q, v), z = dot(q, w), r = Math.hypot(x, y), a = Math.atan2(y, x) + l * (Math.PI / n), e = Math.abs(Math.cos((a * n) / 2)) ** 0.45, rim = R * k * (0.55 + 0.45 * e), t = r / (R * k); return Math.max(Math.abs(z - lift - cup * R * t * t - 0.12 * R * (1 - e)) - 0.0052 * (1.35 - 0.5 * t), r - rim) * 0.62; }, o, R * 1.1, { k: 0.003, col: p => osmal(lerp(mul(col, 0.42), col, smooth(0.1, 0.8, Math.hypot(...sub(p, o)) / R)), 0.95)(p), ...m });
  c.egg(add(o, mul(w, 0.012)), [R * 0.24, R * 0.24, R * 0.24], { k: 0.004, col: osmal(mid), ...m });
}
/** Głowa z płótna: worek wypchany słomą, u dołu ściągnięty sznurkiem. */
function worek(c: Clay) {
  c.egg(GLOWA, WOREK).egg([0, 1.97, 0.03], [0.118, 0.095, 0.115], { k: 0.06 }).limb([0, 1.93, 0.01], [0, 1.82, 0], 0.062, 0.088, { k: 0.05 });
  c.cut(p => Math.hypot(Math.hypot(p[0], p[2] - 0.004) - 0.082, p[1] - 1.876) - 0.021, { k: 0.02 });
  c.push(p => { const a = Math.atan2(p[0], p[2]), low = smooth(1.99, 1.88, p[1]); return 0.0055 * low * Math.sin(a * 17 + 3 * noise(p[0] * 9, p[1] * 5, p[2] * 9)) + 0.007 * fbm(p, 9, 2) - 0.004 * smooth(0.012, 0.002, Math.abs(p[1] - usta(p[0]))) * smooth(0.09, 0.07, Math.abs(p[0])) * smooth(0.05, 0.1, p[2]); }, 0.02);
}
/** To, co naprawdę patrzy: spokojna, piękna twarz, dawno utopiona. */
function twarz(c: Clay) {
  c.egg([0, 2.068, 0.016], [0.104, 0.142, 0.108]).egg([0, 2.0, 0.045], [0.07, 0.078, 0.07], { k: 0.05 }).ball([0, 1.938, 0.094], 0.0185, { k: 0.034 });
  c.both((s, x) => {
    // kości policzkowe, łuk brwiowy, zagłębienie pod policzkiem i przy skroni
    c.egg(x([0.059, 2.032, 0.081]), [0.031, 0.018, 0.022], { k: 0.036 }, [0, 0, 26 * s]).tube([x([0.012, 2.092, 0.121]), x([0.034, 2.106, 0.115]), x([0.064, 2.107, 0.096]), x([0.086, 2.094, 0.07])], [0.0075, 0.007, 0.0065, 0.005], { k: 0.03 });
    c.cut(egg(x([0.066, 1.99, 0.108]), [0.02, 0.026, 0.014], [0, 0, -22 * s]), { k: 0.032 }).cut(egg(x([0.03, 2.078, 0.134]), [0.013, 0.02, 0.014], [0, 0, 10 * s]), { k: 0.02 });
    // powieki to skóra naciągnięta na gałkę, a szpara między nimi jest wąskim migdałem
    const O = x(OKO), m = (p: V3): V3 => [Math.abs(p[0]) - OKO[0], p[1] - (OKO[1] - 0.0035) - 0.09 * (Math.abs(p[0]) - OKO[0]), p[2]];
    c.ball(O, 0.0308, { k: 0.012 }).cut(p => Math.max(Math.hypot(m(p)[0], m(p)[1] + 0.0262) - 0.0326, Math.hypot(m(p)[0], m(p)[1] - 0.0262) - 0.0326, 0.105 - p[2]), { k: 0.0015, col: '#141d24' }).cut(ball(O, 0.0236), { k: 0.001, col: '#0d161b' });
  });
  // nos: wąski, prosty, z wyraźnym czubkiem i skrzydełkami
  c.limb([0, 2.1, 0.121], [0, 2.04, 0.1425], 0.0082, 0.0098, { k: 0.02 }).ball([0, 2.031, 0.1455], 0.0108, { k: 0.013 }).both((_s, x) => { c.egg(x([0.0125, 2.0265, 0.1355]), [0.0074, 0.0072, 0.0105], { k: 0.01 }).cut(egg(x([0.0064, 2.0195, 0.1425]), [0.0036, 0.004, 0.0065]), { k: 0.003, col: '#10181f' }); });
  // usta: pełne, zamknięte, kąciki lekko w dół
  c.both((s, x) => c.tube([x([0.0005, 1.991, 0.1265]), x([0.0085, 1.9935, 0.126]), x([0.019, 1.9885, 0.12]), x([0.03, 1.9815, 0.107])], [0.0068, 0.0072, 0.0058, 0.0022], { k: 0.0095 }).tube([x([0, 1.9765, 0.1262]), x([0.012, 1.9775, 0.1235]), x([0.029, 1.981, 0.108])], [0.0092, 0.0082, 0.0022], { k: 0.0095 }).cut(egg(x([0.034, 1.979, 0.114]), [0.007, 0.005, 0.007], [0, 0, 10 * s]), { k: 0.011 }));
  c.push(p => -0.0042 * smooth(0.003, 0.0006, Math.abs(p[1] - (1.9845 - 3.4 * p[0] * p[0]))) * smooth(0.03, 0.022, Math.abs(p[0])) * smooth(0.1, 0.11, p[2]), 0.005).cut(egg([0, 1.9605, 0.131], [0.017, 0.0055, 0.008]), { k: 0.014 }).cut(egg([0, 2.007, 0.139], [0.0036, 0.011, 0.005]), { k: 0.008 });
  c.keep(p => 0.036 - p[2], { k: 0.004 });
}
/** Słoma w snopku: źdźbła biegną wzdłuż kończyny. */
const zdzblo = (p: V3) => { const h = Math.abs(p[0]) > 0.19 && p[1] > 1.4; return ridge(h ? [p[0] * 0.12, p[1], p[2]] : [p[0], p[1] * 0.12, p[2]], 34, 2); };

export const sculpt: Sculpt = {
  id: 'marzanna', bones,
  eyes: [1, -1].map(s => ({ bone: 'head', at: [OKO[0] * s, OKO[1], OKO[2]] as V3, r: 0.0232, iris: '#35e4ff', white: '#8fa3a8', pupil: 'round' as const, glow: 0.5, irisSize: 0.44 })),
  parts: [
    { name: '_kij', res: 0.024, skin: { col: p => osmal(lerp(rgb('#4a3a2a'), rgb('#7d674a'), noise(p[0] * 9, p[1] * 9, p[2] * 40)))(p), gloss: 0.2, slot: 2 }, clay: c => {
      c.tube([[0.012, 0.0, -0.025], [-0.01, 0.35, -0.03], [0.012, 0.75, -0.03], [0, 1.2, -0.03]], [0.012, 0.031, 0.029, 0.028], { bone: 'kij' }, undefined, 4).limb([-0.01, 0.52, -0.03], [-0.075, 0.6, -0.02], 0.014, 0.008, { bone: 'kij', k: 0.02 });
      for (const [n, s] of STRONY) c.limb([0, 1.7, -0.045], lok(s), 0.025, 0.023, { bone: ['chest', `arm${n}`] }).limb(lok(s), nad(s), 0.022, 0.019, { bone: [`arm${n}`, `fore${n}`] }).limb(nad(s), [s * (s > 0 ? 0.97 : 0.92), 1.705, -0.03], 0.018, 0.013, { bone: `hand${n}` });
      c.push(p => 0.006 * (ridge(Math.abs(p[0]) > 0.1 ? [p[0] * 0.15, p[1], p[2]] : [p[0], p[1] * 0.15, p[2]], 30, 2) - 0.55), 0.01).paint(p => smooth(0.3, 0.05, p[1]), { col: '#1c1814', gloss: 0.6 });
    } },
    { name: 'sloma', res: 0.0225, skin: { col: sloma, gloss: 0.22, slot: 0 }, clay: c => {
      c.limb([0, 1.62, -0.02], [0, 1.2, -0.01], 0.118, 0.092, { bone: ['chest', 'spine'] }).egg([0, 1.55, 0], [0.142, 0.15, 0.108], { bone: 'chest', k: 0.06 }).egg([0, 1.08, -0.01], [0.15, 0.12, 0.13], { bone: 'hips', k: 0.06 }).limb([0, 1.05, -0.01], [0, 0.66, -0.01], 0.13, 0.17, { bone: 'hips', k: 0.06 }).limb([0, 1.68, -0.01], [0, 1.9, 0], 0.062, 0.046, { bone: ['chest', 'neck'], k: 0.05 });
      for (const [n, s] of STRONY) c.limb([s * 0.08, 1.68, -0.02], lok(s), 0.07, 0.05, { bone: ['chest', `arm${n}`], k: 0.05 }).limb(lok(s), nad(s), 0.05, 0.034, { bone: [`arm${n}`, `fore${n}`], k: 0.02 }).egg(add(nad(s), [s * 0.03, 0, 0.004]), [0.045, 0.042, 0.03], { bone: `hand${n}`, k: 0.02 });
      // przewiązania sznurkiem
      c.push(p => { let d = 9; const x = Math.abs(p[0]); if (p[1] > 1.4) for (const q of [0.34, 0.47, 0.51, 0.765]) d = Math.min(d, Math.abs(x - q)); for (const q of [1.2, 1.23, 0.86]) if (x < 0.25) d = Math.min(d, Math.abs(p[1] - q)); return 0.011 * (zdzblo(p) - 0.6) - 0.012 * smooth(0.02, 0.006, d); }, 0.022);
      // po prawej ogień wyżarł bok: widać puste żebra ze słomy
      c.cut(egg([-0.125, 1.4, 0.075], [0.07, 0.11, 0.07], [0, 0, 12]), { col: '#0b0908', k: 0.02, glow: 0.5 }).push(p => -0.014 * ogien(p) * smooth(0.45, 0.7, noise(p[0] * 13, p[1] * 13, p[2] * 13)), 0.016);
      c.paint(p => smooth(0.8, 0.62, p[1]), { wisp: 0.35 });
    }, tufts: [
      { count: 148, where: p => (p[1] < 0.86 ? 1 : 0), length: 0.36, width: 0.0052, lay: 0.93, droop: 0.05, flow: p => [p[0] * 1.6, -1, p[2] * 1.6], vary: 0.45, segs: 2, slot: 0, flap: 0.25, wisp: 0.25 },
      { count: 90, where: p => { const x = Math.abs(p[0]); return p[1] > 1.4 && (Math.abs(x - 0.49) < 0.05 || x > 0.74) ? 1 : 0; }, length: 0.13, width: 0.0046, lay: 0.7, droop: 0.12, flow: p => [Math.sign(p[0]), -0.25, 0.1], vary: 0.7, segs: 2, slot: 0 },
      { count: 60, where: p => (Math.abs(p[0]) < 0.09 && p[1] > 1.76 ? 1 : 0), length: 0.12, width: 0.0044, lay: 0.6, droop: 0.2, flow: p => [p[0] * 9, -0.3, p[2] * 9 + 0.2], vary: 0.6, segs: 2, slot: 0 },
    ] },
    { name: '_dlonie', res: 0.0106, skin: { col: sloma, gloss: 0.25, slot: 0 }, clay: c => {
      const r = rand(12); for (const [n, s] of STRONY) for (let i = 0; i < 5; i++) { const { k, p } = palec(i, s), b1 = `f${k}1${n}`, b2 = `f${k}2${n}`, C: V3 = [s * (NADGARSTEK[0] + 0.02), NADGARSTEK[1], NADGARSTEK[2] + 0.004];
        for (let q = 0; q < 3; q++) { const o = (t: number): V3 => [(r() - 0.5) * 0.008, Math.cos(q * 2.1 + i) * 0.0078 * t + (r() - 0.5) * 0.005, Math.sin(q * 2.1 + i) * 0.0078 * t], R = 0.0072, a = add(p[0], o(1)), b = add(p[1], o(1.1)), d = add(p[2], o(1.1)), e = add(p[3], mul(o(1.8), 1)); c.limb(C, a, R * 1.3, R, { bone: `hand${n}`, k: 0.006 }).limb(a, b, R, R, { bone: b1, k: 0.004 }).limb(b, d, R, R * 0.85, { bone: b2, k: 0.003 }).limb(d, e, R * 0.85, R * 0.35, { bone: b2, k: 0.003 }); }
        c.ball(p[1], 0.0135, { bone: b2, k: 0.004, col: s > 0 ? '#5d4a2c' : '#0d0b0a' }); }
      c.push(p => 0.003 * (ridge([p[0] * 0.2, p[1], p[2]], 70, 1) - 0.5), 0.005);
    } },
    { name: '_plotno', res: 0.0158, skin: { col: p => lerp(rgb('#a89a7c'), rgb('#8b7b5e'), smooth(0.4, 0.75, noise(p[0] * 14, p[1] * 14, p[2] * 14))), gloss: 0.12, bone: 'head', slot: 1 }, clay: c => { worek(c); c.paint(p => smooth(0.0035, -0.0035, p[1] - usta(p[0])) * smooth(0.03, 0.06, p[2]) * smooth(0.1, 0.085, Math.abs(p[0])) * smooth(1.89, 1.915, p[1]), { bone: 'jaw' }).paint(p => smooth(1.9, 1.86, p[1]), { bone: 'neck' }); } },
    { name: '_twarz', res: 0.005, skin: { col: p => lerp(rgb('#b3c6cd'), rgb('#8199a5'), clamp(fbm(p, 16) + 0.3)), gloss: 0.6, bone: 'head', slot: 3 }, clay: c => {
      twarz(c); const x = (p: V3) => Math.abs(p[0]);
      c.paint(p => 0.85 * smooth(0.044, 0.016, Math.hypot(x(p) - OKO[0], (p[1] - OKO[1]) * 1.3)) * smooth(0.06, 0.09, p[2]), { col: '#34495a' }).paint(p => 0.92 * smooth(1.2, 0.85, Math.hypot(p[0] / 0.029, (p[1] - 1.9845 + 2.4 * p[0] * p[0]) / 0.0145)) * smooth(0.1, 0.11, p[2]), { col: '#22304a', gloss: 0.42 }).paint(p => 0.9 * smooth(0.0026, 0.0008, Math.abs(p[1] - (1.9845 - 3.4 * p[0] * p[0]))) * smooth(0.031, 0.024, x(p)) * smooth(0.1, 0.112, p[2]), { col: '#0a1018' });
      // brwi, krawędzie powiek i zamarznięte łzy
      c.paint(p => 0.75 * smooth(0.005, 0.0015, Math.abs(p[1] - 2.116 + 5.2 * (x(p) - 0.05) ** 2 - 0.06 * (x(p) - 0.05))) * smooth(0.088, 0.07, x(p)) * smooth(0.014, 0.026, x(p)) * smooth(0.06, 0.08, p[2]), { col: '#2c3a40' }).paint(p => { const u = x(p) - OKO[0], v = p[1] - (OKO[1] - 0.0035) - 0.09 * u, d = Math.max(Math.hypot(u, v + 0.0262), Math.hypot(u, v - 0.0262)) - 0.0326; return 0.92 * smooth(0.0034, 0.0008, d) * smooth(0.1, 0.112, p[2]); }, { col: '#0c1319' }).paint(p => 0.7 * smooth(0.0036, 0.001, Math.abs(x(p) - 0.052 - 0.005 * Math.sin(p[1] * 60))) * smooth(2.055, 2.045, p[1]) * smooth(1.965, 2.0, p[1]) * smooth(0.06, 0.08, p[2]), { col: '#e4f2f6', gloss: 1 });
    } },
    { name: '_oczka', res: 0.0076, skin: { gloss: 0.55 }, clay: c => {
      const z = norm([0.3, 0.02, 1]), u = norm(cross([0, 1, 0], z)), v = cross(z, u), at = (p: V3): V3 => { const q = sub(p, GUZIK); return [dot(q, u), dot(q, v), dot(q, z)]; };
      c.form(p => { const [x, y, d] = at(p), r = Math.hypot(x, y); return Math.max(Math.hypot(Math.max(0, r - 0.036), d) - 0.0062, Math.max(r - 0.029, 0.0022 - d + 0.006 * smooth(0.029, 0.02, r)) * -1 - 0.05); }, GUZIK, 0.045, { bone: 'guzik', slot: 4, col: '#3b2620', k: 0.002 }).form(p => { const [x, y, d] = at(p), r = Math.hypot(x, y); return Math.hypot(r - 0.034, d - 0.0035) - 0.0058; }, GUZIK, 0.045, { bone: 'guzik', slot: 4, col: '#4d332a', k: 0.004 });
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) c.cut(p => { const [x, y] = at(p); return Math.hypot(x - a * 0.0095, y - b * 0.0095) - 0.0052; }, { col: '#080505', k: 0.002 });
      c.egg(WEGIEL, [0.031, 0.029, 0.021], { bone: 'wegiel', slot: 5, col: '#1a1817', gloss: 0.5, k: 0 }, [0, -20, 14]).push(p => (p[0] < 0 ? 0.0075 * (ridge(p, 42, 2) - 0.6) : 0), 0.01);
    } },
    { name: '_wlosy', res: 0.0176, skin: { col: osmal(LEN), gloss: 0.3, bone: 'head', slot: 6 }, clay: c => {
      c.egg([0, 2.095, -0.02], [0.172, 0.176, 0.16]).cut(p => Math.max(egg([0, 2.03, 0.14], [0.135, 0.17, 0.16])(p), -0.02 - p[2]), { k: 0.02 }).cut(p => p[1] - 1.955 - 0.25 * p[2], { k: 0.03 });
      c.both((_s, x) => c.tube([x([0.012, 2.235, 0.085]), x([0.085, 2.2, 0.115]), x([0.138, 2.09, 0.1]), x([0.15, 1.97, 0.085])], [0.024, 0.032, 0.033, 0.026], { k: 0.02 }));
      for (const [n, W, end] of [['L', WARKOCZ_L, 1], ['P', WARKOCZ_P, 0]] as const) { const b = ['head', ...W.slice(0, -1).map((_, i) => `war${n}${i + 1}`)], m = W.length - 1; for (let j = 0; j < 3; j++) { const N = m * 5, pts = Array.from({ length: N + 1 }, (_, i): V3 => { const t = (i / N) * m, k = Math.min(m - 1, Math.floor(t)), g = t * 5.4 + (j * Math.PI * 2) / 3; return add(lerp(W[k], W[k + 1], t - k), [0.02 * Math.sin(g), 0, 0.012 * Math.sin(2 * g)]); }); c.tube(pts, pts.map((_, i) => 0.0205 * (1 - 0.3 * (i / N))), { k: 0.004 }, pts.map((_, i) => b[Math.min(b.length - 1, 1 + Math.floor((i / (N + 1)) * m))]), 1); }
        const e = W[m]; if (end) c.torus(e, 0.022, 0.009, { bone: b[b.length - 1], k: 0.003, col: '#6b2a28' }).limb(e, add(e, [0, -0.13, 0.01]), 0.018, 0.028, { bone: b[b.length - 1], k: 0.01 }); }
      c.push(p => 0.006 * (ridge([p[0], p[1] * 0.35, p[2]], 34, 2) - 0.55), 0.01);
    }, tufts: [
      { count: 90, where: p => (p[0] > 0.1 && p[1] < 1.17 ? 1 : 0), length: 0.1, width: 0.0036, lay: 0.95, droop: 0, flow: () => [0, -1, 0], vary: 0.5, segs: 2, slot: 6 },
      { count: 90, where: p => (p[1] > 1.94 ? 1 : p[0] < 0 && p[1] < 1.72 ? 1 : 0.1), length: 0.09, width: 0.0028, lay: 0.75, droop: 0.4, flow: p => [p[0] * 3, -0.8, 0.2], vary: 0.8, segs: 2, slot: 6, flap: 0.4 },
    ] },
    { name: '_wianek', res: 0.0142, skin: { gloss: 0.12, bone: 'wian', slot: 7 }, clay: c => {
      const T = rad(-14), W = (a: number, r: number, h: number): V3 => { const x = Math.sin(a) * r, z = Math.cos(a) * r; return [x, 2.175 + h * Math.cos(T) - z * Math.sin(T), z * Math.cos(T) + h * Math.sin(T) - 0.005]; }, kol = osmal(rgb('#5a4a2c'));
      for (let j = 0; j < 3; j++) { const n = 30, pts = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2, g = a * 7 + (j * Math.PI * 2) / 3; return W(a, 0.168 + 0.017 * Math.cos(g), 0.017 * Math.sin(g)); }); c.tube(pts, [0.0165], { k: 0.005, col: kol }, undefined, 1); }
      const out = (a: number, up: number): V3 => norm([Math.sin(a), up, Math.cos(a) * 0.9]);
      for (const [a, R, n, col, mid, h] of [[0.12, 0.058, 7, '#7d2c28', '#1d1512', 0.018], [0.72, 0.048, 9, '#b49a62', '#5a3c1e', 0.012], [1.25, 0.056, 6, '#b8b09c', '#8a6a30', 0.02], [1.85, 0.046, 8, '#6d3a3c', '#2a1c16', 0.01], [-0.52, 0.05, 8, '#a98d54', '#4a3018', 0.014], [-1.08, 0.056, 7, '#8a3a34', '#1c1412', 0.02], [-1.7, 0.046, 9, '#a39a84', '#6a4c20', 0.01], [2.6, 0.045, 7, '#8d7a48', '#4a3018', 0.01], [-2.5, 0.045, 7, '#7a3a34', '#241812', 0.01]] as const) kwiat(c, W(a, 0.198, h), out(a, 0.35), R, n, rgb(col), rgb(mid));
      // makówki między kwiatami
      for (const [a, h, r] of [[0.42, 0.05, 0.02], [-0.2, 0.055, 0.022], [0.98, 0.055, 0.019], [-0.8, 0.052, 0.02], [1.55, 0.05, 0.02], [-1.4, 0.05, 0.018]] as const) { const p = W(a, 0.2, h), q = W(a, 0.225, h + 0.052), d = norm(sub(q, p)), s = osmal(rgb('#8c7a52')); c.limb(W(a, 0.18, 0), p, 0.006, 0.006, { k: 0.004, col: s }).egg(add(p, mul(d, r * 0.7)), [r, r * 1.1, r], { k: 0.004, col: s }).torus(add(p, mul(d, r * 1.8)), r * 0.55, 0.0052, { k: 0.003, col: s }, [20 * Math.cos(a), 0, -30 * Math.sin(a)]); }
      c.push(p => 0.003 * fbm(p, 60, 2), 0.004);
    }, tufts: [{ count: 130, where: (_p, n) => (n[1] > -0.5 ? 1 : 0.1), length: 0.07, width: 0.0115, shape: 'leaf', lay: 0.45, droop: 0.25, flow: p => [p[0] * 4, 0.3, p[2] * 4], vary: 0.5, segs: 3, slot: 7, col: ['#2c2614', '#77683c'] }] },
    { name: '_lod', res: 0.0225, skin: { col: '#9fc0cc', gloss: 0.95 }, clay: c => {
      // skorupa lodu po lewej: ramię, bark, biodro i zacieki spływające po boku
      c.limb([0.2, 1.7, -0.02], [LOKIEC[0], LOKIEC[1] - 0.012, LOKIEC[2]], 0.088, 0.074, { bone: ['chest', 'armL'] }).limb([LOKIEC[0], LOKIEC[1] - 0.012, LOKIEC[2]], [0.76, 1.68, -0.015], 0.074, 0.055, { bone: ['armL', 'foreL'], k: 0.04 }).egg([0.17, 1.72, -0.01], [0.1, 0.085, 0.1], { bone: 'chest', k: 0.06 });
      const r = rand(5); for (let i = 0; i < 9; i++) { const x = 0.2 + i * 0.065 + (r() - 0.5) * 0.03, L = 0.05 + 0.07 * r(); c.limb([x, 1.64, 0.0], [x + 0.004, 1.61 - L, 0.004], 0.034, 0.013, { bone: x < 0.49 ? 'armL' : 'foreL', k: 0.035 }); }
      c.tube([[0.15, 1.62, 0.06], [0.172, 1.5, 0.075], [0.15, 1.38, 0.06], [0.14, 1.28, 0.06]], [0.05, 0.036, 0.034, 0.016], { k: 0.04 }, ['chest', 'chest', 'spine', 'spine']);
      c.push(p => 0.02 * fbm([p[0], p[1] * 0.6, p[2]], 9, 2) + 0.006 * Math.sin(p[0] * 60 + 3 * noise(p[0] * 9, p[1] * 9, 0)), 0.03);
    } },
  ],
};
function rad(d: number) { return (d * Math.PI) / 180; }
