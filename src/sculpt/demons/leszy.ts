import { Clay, add, clamp, dot, egg, fbm, len, lerp, limb, mul, noise, norm, plane, rgb, ridge, smooth, sub, type Bone, type Mix, type Sculpt, type V3 } from '../clay.ts';
import { rzut } from './buo/dluto.ts';
import { BARK, BIODRO, CIECIA, DZIUPLE, GNIAZDO, KOLANO, KOSTKA, LOKIEC, NADG, NOZDRZA, PALCE, PASZCZA, ROGL, ROGP, SERCE, STOPA } from './leszy/miejsca.ts';

/**
 * Leszy: gospodarz wyciętego lasu. Zgarbiony pod sufitem, wsparty na długich rękach z konarów. Lewy bark i prawy róg ścięła piła, między żebrami z korzeni rośnie ostatnia siewka.
 * Tu jest tylko bryła. Żebra, palce, korzenie, liście i porosty dosadza w grze `src/world/demons/las/zielen.ts`, a korę i słoje rysuje shader.
 * Rodzaje materiału (slot): 0 kora, 1 świeże drewno po pile, 2 korzeń, 3 mech, 4 porost, 5 żelazo, 6 huba, 7 próchno w środku, 9 gałąź, 10 martwe, wysrebrzone drewno.
 */
const KORA = rgb('#665a4b'), KORA2 = rgb('#3a3129'), BRUZDA = rgb('#17120e'), SREBRO = rgb('#918a78'), MECH = rgb('#3a4720'), MECH2 = rgb('#6b7a3a'), SOK = rgb('#8d7350'), TWARDZIEL = rgb('#573a24'), KORZEN = rgb('#6a5845'), KORZEN2 = rgb('#33291f'), PROCHNO = rgb('#4a2d1a'), SIWE = rgb('#cfc5ab'), SIWE2 = rgb('#8f8570');
const st = [1, -1] as const, lit = (s: 1 | -1) => (s > 0 ? 'L' : 'P'), od = (s: 1 | -1) => (p: V3): V3 => [p[0] * s, p[1], p[2]];

// ------------------------------------------------------------ faktury
/** Kora: skręcone pionowe listwy z głębokimi bruzdami. 0 w bruździe, 1 na grzbiecie. */
const listwy = (p: V3, f: number, sk = 0.7) => { const a = p[1] * sk, c = Math.cos(a), s = Math.sin(a), w = 0.05 * (noise(p[0] * 5, p[1] * 3, p[2] * 5) - 0.5), r = ridge([(p[0] * c - p[2] * s) + w, p[1] * 0.3, p[0] * s + p[2] * c - w], f, 2); return 1 - smooth(0.62, 0.93, r); };
const kora = (f = 7, sk = 0.7) => (p: V3): V3 => { const h = listwy(p, f, sk), n = fbm(p, 5, 3); let c = lerp(KORA2, KORA, clamp(0.45 + n * 1.2)); c = lerp(c, SREBRO, 0.55 * smooth(0.6, 1, h) * smooth(0.45, 0.7, noise(p[0] * 9, p[1] * 5, p[2] * 9))); return lerp(BRUZDA, c, 0.25 + 0.75 * smooth(0.05, 0.6, h)); };
const korzen = (p: V3): V3 => lerp(KORZEN2, KORZEN, clamp(ridge([p[0], p[1] * 0.35, p[2]], 22, 2) * 1.3 - 0.35 + 0.5 * fbm(p, 7, 2)));
/** Mech zbiera się na górnych powierzchniach. */
const mech = (c: Clay, k: number, g = 0.35) => (p: V3) => k * smooth(g, 0.85, c.grad(p, 0.02)[1] + 0.5 * fbm(p, 6, 2)) * smooth(0.3, 0.55, noise(p[0] * 6 + 4, p[1] * 6, p[2] * 6));
const zielen = (p: V3): V3 => lerp(MECH, MECH2, clamp(0.45 + fbm(p, 17, 2) * 1.4));
/** Przekrój: jasna biel, ciemna twardziel. Słoje dorysuje shader. */
const drewno = (i: number) => (p: V3): V3 => lerp(SOK, TWARDZIEL, smooth(0.66, 0.5, len(sub(p, CIECIA[i].c)) / CIECIA[i].r));
/** Ucięty pień: okorowany stożek od a do przekroju i, gładki tylko tam, gdzie szła piła. */
function pniak(c: Clay, a: V3, ra: number, i: number, bone: string, k: number) {
  const { c: b, n, r } = CIECIA[i], L = len(sub(b, a)), stoz = limb(a, add(b, mul(norm(sub(b, a)), 0.12)), ra, r * 1.02), cut = plane(b, n), kr = r * 0.12;
  c.form(p => Math.max(stoz(p) - kr * (listwy(p, 9, 0) - 0.5) * smooth(0, 0.03, -cut(p)), cut(p)), lerp(a, b, 0.5), L / 2 + Math.max(ra, r) + 0.1, { bone, k });
  c.paint(p => (Math.abs(cut(p)) < 0.014 && len(sub(p, b)) < r * 1.3 ? smooth(1.05, 0.96, len(sub(p, b)) / r) : 0), { col: drewno(i), slot: 1, gloss: 0.35 });
}
/** Konar: krzywa z lekkim zygzakiem i zgrubieniami w kolankach. */
function galaz(c: Clay, pts: V3[], r: number[], m: Mix, bones?: string[], steps = 3) { c.tube(pts, r, m, bones, steps); for (let i = 1; i < pts.length - 1; i++) { const q = r[Math.min(i, r.length - 1)]; if (q > 0.014) c.ball(pts[i], q * 1.22, { ...m, bone: bones ? bones[Math.min(i, bones.length - 1)] : m.bone, k: q * 0.7 }); } }

// ------------------------------------------------------------ szkielet
const bones: Bone[] = [
  { name: 'root', at: [0, 0, 0] }, { name: 'hips', at: [0, 1.0, -0.1], parent: 'root' }, { name: 'spine', at: [0, 1.3, -0.2], parent: 'hips' }, { name: 'chest', at: [0, 1.8, -0.18], parent: 'spine' },
  { name: 'neck1', at: [0, 2.36, 0.06], parent: 'chest' }, { name: 'neck2', at: [0, 2.4, 0.26], parent: 'neck1' }, { name: 'head', at: [0, 2.36, 0.46], parent: 'neck2' }, { name: 'jaw', at: [0, 2.02, 0.62], parent: 'head' },
  { name: 'serce', at: [0, 1.28, 0.02], parent: 'spine' }, { name: 'garb', at: [0, 2.2, -0.2], parent: 'chest' },
  { name: 'antL1', at: ROGL[0].p[0], parent: 'head' }, { name: 'antL2', at: ROGL[0].p[2], parent: 'antL1' }, { name: 'antL3', at: ROGL[0].p[4], parent: 'antL2' }, { name: 'antP1', at: ROGP[0].p[0], parent: 'head' }, { name: 'antP2', at: ROGP[0].p[2], parent: 'antP1' },
  { name: 'broda1', at: [0, 1.93, 0.78], parent: 'jaw' }, { name: 'broda2', at: [0, 1.78, 0.79], parent: 'broda1' }, { name: 'broda3', at: [0, 1.63, 0.78], parent: 'broda2' },
  { name: 'fred1', at: [0, 0.86, -0.04], parent: 'hips' }, { name: 'fred2', at: [0, 0.66, -0.02], parent: 'fred1' },
  ...st.flatMap((s): Bone[] => { const n = lit(s), x = od(s); return [
    { name: `zebro${n}`, at: x([0.4, 1.6, -0.08]), parent: 'chest' }, { name: `arm${n}`, at: x(BARK), parent: 'chest' }, { name: `fore${n}`, at: x(LOKIEC), parent: `arm${n}` }, { name: `hand${n}`, at: x(NADG), parent: `fore${n}` },
    ...PALCE.flatMap((f, i): Bone[] => [{ name: `f${i}a${n}`, at: x(f[0]), parent: `hand${n}` }, { name: `f${i}b${n}`, at: x(f[1]), parent: `f${i}a${n}` }]),
    { name: `mech${n}1`, at: x([0.78, 1.58, -0.06]), parent: `arm${n}` }, { name: `mech${n}2`, at: x([0.78, 1.34, -0.06]), parent: `mech${n}1` },
    { name: `leg${n}`, at: x(BIODRO), parent: 'hips' }, { name: `shin${n}`, at: x(KOLANO), parent: `leg${n}` }, { name: `foot${n}`, at: x(KOSTKA), parent: `shin${n}` },
    ...STOPA.map(([a], i): Bone => ({ name: `k${i}${n}`, at: x(add(KOSTKA, [Math.sin(a) * 0.08, -0.08, Math.cos(a) * 0.08])), parent: `foot${n}` })) ]; }),
  { name: 'tas1', at: [-0.66, 2.75, 0.41], parent: 'antP2' }, { name: 'tas2', at: [-0.68, 2.55, 0.43], parent: 'tas1' }, { name: 'tas3', at: [-0.7, 2.35, 0.44], parent: 'tas2' }, { name: 'tas4', at: [-0.72, 2.15, 0.45], parent: 'tas3' },
];

// ------------------------------------------------------------ bryły, na których rosną inne
const plecy = (c: Clay) => {
  c.egg([0, 1.0, -0.1], [0.27, 0.19, 0.22], { bone: 'hips' }).tube([[0, 1.0, -0.14], [0.02, 1.25, -0.22], [0, 1.6, -0.28], [0, 2.0, -0.22]], [0.19, 0.15, 0.19, 0.27], { k: 0.12 }, ['hips', 'spine', 'spine', 'chest'], 3);
  // garb: wysoki, przechylony w prawo, z grzbietem jak przewrócony pień
  c.egg([0, 2.02, -0.08], [0.47, 0.26, 0.34], { bone: 'chest', k: 0.16 }).egg([0.02, 2.37, -0.22], [0.54, 0.38, 0.38], { bone: 'garb', k: 0.18 }).egg([-0.17, 2.63, -0.27], [0.33, 0.27, 0.27], { bone: 'garb', k: 0.14 });
  c.egg([0, 1.62, -0.24], [0.4, 0.44, 0.15], { bone: 'spine', k: 0.12 });
  c.both((_s, x) => c.tube([x([0.4, 2.0, -0.04]), x([0.45, 1.65, -0.05]), x([0.34, 1.28, -0.04]), x([0.16, 1.02, 0.0])], [0.17, 0.09, 0.08, 0.1], { k: 0.1 }, ['chest', 'chest', 'spine', 'hips'], 3).ball(x([0.52, 2.15, 0.0]), 0.23, { bone: 'chest', k: 0.14 }));
};
const PLECY = new Clay(); plecy(PLECY);
/** Głowa to długi, nadłamany pień zwieszony do przodu. */
const leb = (c: Clay) => { c.tube([[0, 2.45, 0.44], [0, 2.38, 0.6], [0, 2.22, 0.7], [0.006, 2.06, 0.775], [0.008, 1.955, 0.81]], [0.185, 0.185, 0.155, 0.118, 0.1], { bone: 'head', k: 0.06 }, undefined, 4); };
const LEB = new Clay(); leb(LEB);
const reka = (c: Clay, s: 1 | -1) => { const n = lit(s), x = od(s); c.limb(x(BARK), x(LOKIEC), 0.155, 0.092, { bone: [`arm${n}`, `fore${n}`], k: 0.1 }).ball(x(add(LOKIEC, [0.01, 0.0, -0.02])), 0.115, { bone: `fore${n}`, k: 0.05 }).tube([x(LOKIEC), x([0.9, 0.95, 0.12]), x([0.86, 0.6, 0.34]), x(NADG)], [0.092, 0.085, 0.07, 0.05], { k: 0.04 }, [`fore${n}`, `fore${n}`, `fore${n}`, `hand${n}`], 3); };

export const sculpt: Sculpt = {
  id: 'leszy', bones,
  eyes: DZIUPLE.map(({ c, r }) => ({ bone: 'head', at: [c[0] * 0.86, c[1] + 0.004, c[2] - 0.075] as V3, r: r * 0.36, iris: '#8dff7a', white: '#0a1a08', pupil: 'none' as const, glow: 2.2, irisSize: 0.95, dir: [Math.sign(c[0]) * 0.12, 0, 1] as V3 })),
  parts: [
    // ---------------------------------------------------------------- pień: garb, plecy i otwarta klatka
    { name: 'cialo', res: 0.0535, skin: { col: kora(6), gloss: 0.12, slot: 0 }, clay: c => {
      plecy(c);
      c.tube([[0, 2.24, -0.02], [0, 2.38, 0.16], [0, 2.41, 0.32], [0, 2.4, 0.46]], [0.26, 0.2, 0.16, 0.15], { k: 0.12 }, ['chest', 'neck1', 'neck2', 'head'], 3);
      // konary wrośnięte w kark i boki
      c.both((s, x) => { c.tube([x([0.5, 2.24, 0.04]), x([0.34, 2.38, 0.14]), x([0.16, 2.36, 0.3]), x([0.08, 2.32, 0.42])], [0.11, 0.085, 0.065, 0.05], { k: 0.04 }, ['chest', 'chest', 'neck1', 'neck2'], 3).tube([x([0.12, 1.0, 0.04]), x([0.3, 1.16, 0.08]), x([0.42, 1.46, 0.02]), x([0.46, 1.9, 0.08])], [0.07, 0.055, 0.055, 0.075], { k: 0.035 }, ['hips', 'spine', 'chest', 'chest'], 3); if (s > 0) c.tube([x([0.02, 2.82, -0.34]), x([0.34, 2.62, -0.3]), x([0.56, 2.24, -0.2])], [0.08, 0.09, 0.07], { k: 0.04 }, ['garb', 'garb', 'chest'], 3); });
      c.push(p => 0.055 * (listwy(p, 5) - 0.6) + 0.02 * fbm(p, 4, 2), 0.06);
      // jama w piersi: próchno rozjaśnione od środka
      const jama = egg([0, 1.5, 0.12], [0.31, 0.37, 0.3]); c.cut(p => jama(p) + 0.03 * fbm(p, 9, 2), { k: 0.04, col: p => lerp(PROCHNO, rgb('#20130a'), clamp(0.4 + fbm(p, 12, 2) * 1.5)), slot: 7, gloss: 0.25 });
      c.paint(p => (jama(p) < 0.03 ? smooth(0.5, 0.12, len(sub(p, SERCE))) : 0), { glow: 0.36 });
      c.paint(mech(c, 0.95), { col: zielen, slot: 3, gloss: 0.05 });
    } },
    // ---------------------------------------------------------------- ręce z konarów
    { name: 'rece', res: 0.039, skin: { col: kora(8, 1.6), gloss: 0.12, slot: 0 }, clay: c => {
      for (const s of st) { reka(c, s); const n = lit(s), x = od(s); c.ball(x(NADG), 0.062, { bone: `hand${n}`, k: 0.03 }); }
      c.push(p => 0.02 * (listwy(p, 5, 1.6) - 0.6) + 0.012 * fbm(p, 6, 2), 0.035).paint(mech(c, 0.8, 0.15), { col: zielen, slot: 3, gloss: 0.05 });
    } },
    { name: '_nogi', res: 0.05, skin: { col: p => mul(korzen(p), 0.6), gloss: 0.15, slot: 2 }, clay: c => c.both((s, x) => { const n = lit(s); c.limb(x([0.1, 1.06, -0.1]), x(BIODRO), 0.15, 0.13, { bone: ['hips', `leg${n}`], k: 0.08 }).limb(x(BIODRO), x(KOLANO), 0.125, 0.08, { bone: [`leg${n}`, `shin${n}`], k: 0.06 }).limb(x(KOLANO), x(KOSTKA), 0.08, 0.075, { bone: [`shin${n}`, `foot${n}`], k: 0.05 }).egg(x(add(KOSTKA, [0, -0.05, 0])), [0.095, 0.085, 0.1], { bone: `foot${n}` }); }) },
    // ---------------------------------------------------------------- cięcia: bark, sęk nad łokciem
    { name: '_ciecie', res: 0.032, skin: { col: kora(8, 0), gloss: 0.12, slot: 0 }, clay: c => {
      pniak(c, [0.44, 2.24, -0.02], 0.2, 0, 'chest', 0.01); pniak(c, [-0.8, 1.66, 0.04], 0.06, 2, 'armP', 0.01);
      c.cut(p => PLECY.dist(p) + 0.09);
    } },
    // ---------------------------------------------------------------- głowa: pień, stary człowiek i jeleń
    { name: '_glowa', res: 0.0205, skin: { col: kora(12, 0.3), gloss: 0.16, slot: 0, bone: 'head' }, clay: c => {
      leb(c);
      // kaptur z odstającej kory: twarz siedzi w głębi pnia
      c.both((s, x) => { const w = s > 0 ? 1 : 0.94; c.tube([x([0.07, 2.565, 0.62]), x([0.18 * w, 2.5, 0.68]), x([0.25 * w, 2.33, 0.67]), x([0.245 * w, 2.12, 0.7]), x([0.2 * w, 1.97, 0.75])], [0.04, 0.055, 0.052, 0.045, 0.016], { k: 0.035 }, undefined, 4); });
      // brwi: wałki, którymi drzewo zarasta ranę, spływają na zewnątrz jak u kogoś, kto dawno nie spał
      DZIUPLE.forEach(({ c: o, r }, i) => { const s = i ? -1 : 1; c.tube([[s * 0.008, 2.395, 0.8], [s * 0.085, 2.392, 0.805], [s * 0.17, 2.325, 0.745], [s * 0.2, 2.235, 0.7]], [0.03, 0.042, 0.036, 0.02], { k: 0.028 }, undefined, 4).tube([[o[0] - s * r * 0.9, o[1] - r * 0.7, o[2] + 0.045], [o[0], o[1] - r * 1.3, o[2] + 0.04], [o[0] + s * r * 1.05, o[1] - r * 0.75, o[2] - 0.01]], [0.016, 0.026, 0.018], { k: 0.02 }, undefined, 3); });
      // grzbiet nosa: długa listwa jak kość nosowa jelenia, na końcu ułamana
      c.tube([[0, 2.41, 0.79], [0.004, 2.28, 0.835], [0.012, 2.13, 0.89], [0.008, 2.045, 0.915]], [0.036, 0.031, 0.036, 0.043], { k: 0.03 }, undefined, 4).both((_s, x) => c.tube([x([0.03, 2.08, 0.885]), x([0.062, 2.0, 0.875]), x([0.05, 1.94, 0.86])], [0.026, 0.03, 0.03], { k: 0.025 }, undefined, 3));
      // kości policzkowe i zapadnięte policzki
      c.both((s, x) => c.tube([x([0.055, 2.19, 0.84]), x([0.135, 2.165, 0.79]), x([0.195, 2.2, 0.72])], [0.016, 0.028, 0.026], { k: 0.025 }, undefined, 3).tube([x([0.075, 2.07, 0.835]), x([0.105, 1.99, 0.8]), x([0.085, 1.92, 0.79])], [0.014, 0.018, 0.014], { k: 0.02 }, undefined, 3).cut(egg(x([0.135, 2.075, 0.8]), [0.032, 0.075, 0.05], [0, 0, s * 12]), { k: 0.03, col: '#241b14' }));
      c.push(p => { const oko = Math.min(...DZIUPLE.map(o => len(sub(p, o.c)) - o.r)); return (0.02 * (listwy(p, 11, 0.3) - 0.62) + 0.006 * fbm(p, 20, 2)) * (0.3 + 0.7 * smooth(0.0, 0.05, oko)); }, 0.025);
      const twarz = (p: V3) => smooth(0.215, 0.17, Math.abs(p[0]) + 0.03 * fbm(p, 14, 2)) * smooth(0.6, 0.68, p[2]) * smooth(2.47, 2.42, p[1] + 0.05 * fbm(p, 16, 2)); c.paint(twarz, { col: p => lerp(SIWE2, SIWE, clamp(0.5 + fbm([p[0], p[1] * 0.3, p[2]], 16, 3) * 1.5)), slot: 10, gloss: 0.28 });
      DZIUPLE.forEach(({ c: o, r }, i) => { const s = i ? -1 : 1; c.cut(p => egg([o[0] * 0.93, o[1], o[2] - 0.035], [r * 0.92, r * 1.02, 0.15], [0, s * 6, s * -18])(p) + 0.01 * fbm(p, 22, 2), { col: '#070504', gloss: 0.05, slot: 7, k: 0.018 }); });
      NOZDRZA.forEach((o, i) => c.cut(egg(o, [0.014, 0.036, 0.05], [0, 0, i ? -14 : 16]), { col: '#070504', slot: 7, k: 0.008 }));
      c.cut(p => Math.max(p[1] + 2.2 * p[0] * p[0] - PASZCZA[1] - 0.034 - 0.02 * (noise(p[0] * 45, 1, p[2] * 20) - 0.5), 0.6 - p[2], Math.abs(p[0]) - 0.15), { col: '#0c0704', slot: 7, k: 0.008 });
      c.paint(mech(c, 0.8, 0.4), { col: zielen, slot: 3, gloss: 0.05 });
    } },
    { name: '_zuchwa', res: 0.022, skin: { col: p => lerp(SIWE2, mul(SIWE, 0.85), clamp(0.5 + fbm(p, 14, 3) * 1.5)), gloss: 0.25, slot: 10, bone: 'jaw' }, clay: c => {
      c.tube([[0.14, 2.02, 0.6], [0.1, 1.875, 0.74], [0.004, 1.84, 0.815], [-0.095, 1.87, 0.74], [-0.135, 2.02, 0.6]], [0.028, 0.032, 0.034, 0.032, 0.028], { k: 0.04 }, undefined, 4).egg([0.004, 1.85, 0.71], [0.085, 0.026, 0.1], { k: 0.03, col: '#1a120b' }).push(p => 0.016 * (listwy(p, 11, 0.3) - 0.6), 0.02);
    } },
    // ---------------------------------------------------------------- poroże: jeden konar cały, drugi ucięty
    { name: '_poroze', res: 0.029, skin: { col: p => lerp(kora(12, 0)(p), SREBRO, 0.35 * smooth(2.7, 3.0, p[1])), gloss: 0.14, slot: 9 }, clay: c => {
      galaz(c, ROGL[0].p, ROGL[0].r.map((r, i) => (i > 4 ? r * 1.3 : r)), { k: 0.04 }, ['head', 'antL1', 'antL2', 'antL2', 'antL3', 'antL3'], 4); galaz(c, ROGP[0].p, [0.064, 0.06, 0.06, 0.06], { k: 0.04 }, ['head', 'antP1', 'antP2', 'antP2'], 4);
      // nasady: narośle, jakby konary przebiły czoło
      c.both((_s, x) => c.torus(x([0.115, 2.485, 0.555]), 0.066, 0.03, { bone: 'head', k: 0.03 }, [-25, 0, x([1, 0, 0])[0] * -28]));
      c.push(p => 0.01 * (listwy(p, 13, 0) - 0.6), 0.014).paint(mech(c, 0.9, 0.3), { col: zielen, slot: 3, gloss: 0.05 });
    } },
    { name: '_rog', res: 0.019, skin: { col: kora(12, 0), gloss: 0.14, slot: 9 }, clay: c => pniak(c, lerp(ROGP[0].p[2], ROGP[0].p[3], 0.1), 0.062, 1, 'antP2', 0.01) },
    // ---------------------------------------------------------------- gniazdo z jednym jajkiem; gałązki dosadza zielen.ts
    { name: '_gniazdo', res: 0.027, skin: { col: p => lerp(rgb('#33281b'), rgb('#6b5839'), noise(p[0] * 40, p[1] * 40, p[2] * 40)), gloss: 0.1, slot: 2, bone: 'antL2' }, clay: c => {
      c.torus(add(GNIAZDO, [0, 0.03, 0]), 0.1, 0.032, {}).egg(GNIAZDO, [0.115, 0.05, 0.115], { k: 0.03 }).cut(egg(add(GNIAZDO, [0, 0.07, 0]), [0.082, 0.06, 0.082]), { col: '#2b2116', k: 0.01 }).egg(add(GNIAZDO, [0.015, 0.066, 0.02]), [0.034, 0.045, 0.034], { col: '#b9bfae', gloss: 0.4, slot: 5, k: 0.002 }, [20, 0, 25]);
    } },
    // ---------------------------------------------------------------- huby
    { name: '_huby', res: 0.027, skin: { gloss: 0.3, slot: 6 }, clay: c => {
      const huba = (na: Clay, z: V3, R: number, bone: string) => { const o = rzut(na, z, 0), g = na.grad(o, 0.02), f = norm([g[0], g[1] * 0.25, g[2]]), sr = add(o, mul(f, -R * 0.15)); c.form(p => { const q = sub(p, sr), y = q[1], h = Math.hypot(q[0], q[2]), wys = R * 0.62 * Math.sqrt(Math.max(0, 1 - (h / R) ** 2)); return Math.max(h - R * (1 + 0.06 * Math.sin(Math.atan2(q[0], q[2]) * 5)), y - wys * 0.75, -y - wys * 0.28, -dot(q, f) - R * 0.3) * 0.6; }, sr, R * 1.1, { bone, k: 0.008, col: p => { const h = Math.hypot(p[0] - sr[0], p[2] - sr[2]) / R; return p[1] < sr[1] - R * 0.05 ? rgb('#8d8064') : lerp(lerp(rgb('#5a5148'), rgb('#2f241c'), 0.5 + 0.5 * Math.sin(h * 21)), rgb('#b39a72'), smooth(0.82, 0.98, h)); } }); };
      huba(PLECY, [-0.6, 1.98, 0.35], 0.13, 'chest'); huba(PLECY, [-0.62, 1.8, 0.3], 0.095, 'chest'); huba(PLECY, [0.6, 1.5, 0.3], 0.105, 'chest'); huba(PLECY, [0.55, 1.36, 0.3], 0.075, 'spine'); huba(PLECY, [-0.55, 2.72, 0.05], 0.15, 'garb'); huba(PLECY, [-0.45, 2.9, 0.0], 0.1, 'garb'); huba(PLECY, [-0.5, 1.15, 0.2], 0.085, 'hips');
      const RL = new Clay(), RP = new Clay(); reka(RL, 1); reka(RP, -1); huba(RL, [1.2, 1.72, 0.2], 0.095, 'armL'); huba(RL, [1.2, 1.58, 0.15], 0.07, 'armL'); huba(RP, [-1.1, 0.95, 0.4], 0.085, 'foreP'); huba(LEB, [-0.4, 2.36, 0.62], 0.08, 'head');
    } },
  ],
};
