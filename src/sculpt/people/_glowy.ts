import { ball, clamp, egg, fbm, limb, noise, smooth, type Bone, type Clay, type Skin, type V3 } from '../clay.ts';
import type { Lud } from './_wypal.ts';

/** Barwa „bez zmian”: gra mnoży ją przez kolor gniazda. Jaśniejsze miejsca rozjaśniają, ciemniejsze brudzą. */
export const N = '#c8c8c8';
export const n = (r: number, g = r, b = r) => { const v: V3 = [Math.min(1, 0.784 * r), Math.min(1, 0.784 * g), Math.min(1, 0.784 * b)]; return () => v; };
/** Gniazda: 1 skóra, 2 włosy, 3 góra, 4 dół, 5 dodatek, 6 buty, 7 usta, 8 koszula i bielizna, 9 drugi kolor góry. */
export const OKO: V3 = [0.069, 0.168, 0.106], OKO_R = 0.056, CZASZKA = { c: [0, 0.232, -0.02] as V3, r: [0.16, 0.152, 0.175] as V3 };
/** Kości głowy. Początek układu to staw u podstawy czaszki; gra dokleja je do ciała. */
export const KOSCI_GLOWY: Bone[] = [
  { name: 'glowa', at: [0, 0, 0] }, { name: 'szczeka', at: [0, 0.1, -0.005], parent: 'glowa' }, { name: 'warga', at: [0, 0.06, 0.14], parent: 'glowa' },
  ...(['L', 'P'] as const).flatMap(s => { const k = s === 'L' ? 1 : -1; return [
    { name: `oko${s}`, at: [OKO[0] * k, OKO[1], OKO[2]] as V3, parent: 'glowa' }, { name: `powiekaG${s}`, at: [OKO[0] * k, OKO[1], OKO[2]] as V3, parent: `oko${s}` }, { name: `powiekaD${s}`, at: [OKO[0] * k, OKO[1], OKO[2]] as V3, parent: `oko${s}` },
    { name: `brew${s}`, at: [0.068 * k, 0.236, 0.14] as V3, parent: 'glowa' }, { name: `usta${s}`, at: [0.05 * k, 0.045, 0.12] as V3, parent: 'glowa' }]; }),
];

interface Rysy {
  id: string;
  /** Szerokość twarzy, żuchwy, długość brody (m w dół), wysunięcie brody. */ twarz: number; zuchwa: number; broda: number; brodaZ: number;
  policzki: number; /** Zapadnięte policzki. */ dolki?: number; podbrodek?: number; /** Nos: długość, szerokość, grzbiet, zadarcie. */ nos: number; nosW: number; garb?: number; zadarty?: number;
  luk: number; usta: number; pelne: number; uszy: number; wiek: number; worki?: number; zarost?: number; piegi?: number;
}
const gauss = (d: number, r: number) => Math.exp(-(d / r) * (d / r));
const x2 = (p: V3, s: number): V3 => [p[0] * s, p[1], p[2]];

function glowa(g: Rysy): Lud {
  const skora: Skin = { col: N, slot: 1, gloss: 0.42, bone: 'glowa' };
  return { cel: { [g.id]: 3300 }, gesto: (x, y, z) => (z > 0.06 && y < 0.27 ? (y < 0.09 && Math.abs(x) < 0.075 ? 7 : 3.2) : 0.7), s: { id: `lud-g-${g.id}`, bones: KOSCI_GLOWY, parts: [{ name: g.id, res: 0.0078, skin: skora, clay: (c: Clay) => {
    const T = g.twarz, W = g.wiek, by = 0.012 - g.broda, bz = 0.074 + g.brodaZ;
    c.egg(CZASZKA.c, CZASZKA.r).egg([0, 0.125, 0.032], [0.13 * T, 0.148, 0.122], { k: 0.09 });
    c.egg([0, by + 0.018, bz], [0.074 * g.zuchwa, 0.044, 0.066], { k: 0.075 });
    c.both((_s, x) => {
      c.egg(x([0.083 * g.zuchwa, 0.052 - g.broda * 0.5, 0.03]), [0.04, 0.045, 0.06], { k: 0.07 }); // kąt żuchwy
      if (g.policzki > 0) c.egg(x([0.079 * T, 0.098, 0.092]), [0.046 * g.policzki, 0.04 * g.policzki, 0.036 * g.policzki], { k: 0.05 });
      if (g.podbrodek) c.egg(x([0.055, by - 0.002, 0.045]), [0.055 * g.podbrodek + 0.02, 0.034 * g.podbrodek + 0.01, 0.05], { k: 0.05 });
      if (W > 0.4) c.egg(x([0.08 * g.zuchwa, 0.02, 0.072]), [0.026, 0.03 * W + 0.006, 0.034], { k: 0.035 }); // obwisłe policzki
      c.egg(x([0.066, 0.232, 0.122]), [0.056, 0.015 * g.luk, 0.026], { k: 0.035 }, [0, 0, 0]); // łuk brwiowy
    });
    if (g.podbrodek) c.egg([0, by - 0.012, 0.052], [0.07, 0.03 * g.podbrodek + 0.008, 0.058], { k: 0.04 });
    // oczodoły
    c.both((_s, x) => c.cut(egg(x([OKO[0], OKO[1], OKO[2] + 0.03]), [0.06, 0.054, 0.05]), { k: 0.028, col: n(0.94 - 0.12 * W, 0.84 - 0.16 * W, 0.81 - 0.15 * W), slot: 1 }));
    // nos
    const L = g.nos, up = g.zadarty ?? 0, tip: V3 = [0, 0.112 - 0.012 * L + 0.012 * up, 0.166 + 0.034 * L];
    c.tube([[0, 0.196, 0.136], [0, 0.156, 0.152 + 0.012 * L + 0.012 * (g.garb ?? 0)], tip], [0.013, 0.0145 + 0.003 * g.nosW, 0.0225 * g.nosW], { k: 0.026 });
    c.both((_s, x) => c.egg(x([0.0185 * g.nosW, tip[1] - 0.004, tip[2] - 0.018]), [0.0145 * g.nosW, 0.0135, 0.019], { k: 0.014 }));
    c.both((_s, x) => c.cut(egg(x([0.0125 * g.nosW, tip[1] - 0.0185, tip[2] - 0.013]), [0.0068 * g.nosW, 0.009, 0.01]), { col: '#3a1512', slot: 0, k: 0.006 }));
    // uszy
    c.both((s, x) => { const u = g.uszy; c.egg(x([0.156, 0.15, -0.012]), [0.019, 0.042 * u, 0.029 * u], { k: 0.012, col: n(1, 0.86, 0.83) }, [0, -28 * s, 8 * s]).egg(x([0.153, 0.118 - 0.012 * (u - 1), -0.004]), [0.014, 0.016 * u, 0.014], { k: 0.012, col: n(1, 0.84, 0.8) }).cut(egg(x([0.174, 0.154, 0]), [0.012, 0.026 * u, 0.0155 * u], [0, -28 * s, 8 * s]), { k: 0.012, col: n(0.7, 0.5, 0.46), slot: 1 }); });
    // starość: bruzdy, worki, zmarszczki
    if (W > 0.05 || g.worki || g.dolki) c.push(p => {
      if (p[2] < 0.02) return 0; const q: V3 = [Math.abs(p[0]), p[1], p[2]]; let h = 0;
      if (W > 0.05) { h -= 0.0062 * W * gauss(limb([0.034 * g.nosW, 0.108, 0.155], [0.068, 0.03, 0.118], 0, 0)(q), 0.0085); h -= 0.0045 * W * gauss(limb([0.062, 0.03, 0.12], [0.05, 0.004, 0.115], 0, 0)(q), 0.007); if (p[1] > 0.245) h -= 0.0032 * W * (gauss(p[1] - 0.268 - 0.006 * Math.cos(p[0] * 38), 0.0045) + gauss(p[1] - 0.289 - 0.006 * Math.cos(p[0] * 34 + 0.5), 0.0045) + gauss(p[1] - 0.309, 0.004)) * smooth(0.1, 0.05, q[0]); for (const a of [-0.5, 0, 0.5]) h -= 0.0028 * W * gauss(limb([0.13, 0.17 + a * 0.012, 0.075], [0.15, 0.17 + a * 0.045, 0.045], 0, 0)(q), 0.0045); if (W > 0.5) h -= 0.003 * W * gauss(q[0] - 0.012, 0.0045) * smooth(0.02, 0.0, Math.abs(p[1] - 0.225)); }
      const wo = (g.worki ?? 0) + W * 0.7; if (wo > 0) { const d = limb([0.04, 0.112, 0.15], [0.1, 0.116, 0.125], 0, 0)(q); h += 0.0052 * wo * gauss(d, 0.011) - 0.005 * wo * gauss(limb([0.036, 0.096, 0.15], [0.1, 0.1, 0.125], 0, 0)(q), 0.006); }
      if (g.dolki) h -= 0.02 * g.dolki * gauss(egg([0.1, 0.062, 0.075], [0.02, 0.028, 0.03])(q), 0.028);
      return h;
    }, 0.02);
    // usta: jama, potem wargi wokół niej (model wypalony z ustami lekko otwartymi)
    const U = 0.05 * g.usta, P = 0.0098 * g.pelne + 0.0016, dP = Math.max(0, P - 0.0104), mz = 0.012 * (g.brodaZ > 0 ? 0.4 : 0);
    c.cut(egg([0, 0.044, 0.102], [U * 0.95, 0.0175, 0.056]), { col: '#3b0d10', slot: 0, gloss: 0.75, k: 0.006 });
    c.tube([[-U, 0.045, 0.121], [-U * 0.52, 0.0605 + dP, 0.1435], [0, 0.0585 + dP, 0.151], [U * 0.52, 0.0605 + dP, 0.1435], [U, 0.045, 0.121]], [0.0055, P * 0.95, P * 0.86, P * 0.95, 0.0055], { k: 0.011, slot: 7, col: N, gloss: 0.6 });
    c.tube([[-U, 0.045, 0.121], [-U * 0.55, 0.0285 - dP * 1.3, 0.14 + mz], [0, 0.0245 - dP * 1.5, 0.1465 + mz], [U * 0.55, 0.0285 - dP * 1.3, 0.14 + mz], [U, 0.045, 0.121]], [0.0055, P * 1.05, P * 1.22, P * 1.05, 0.0055], { k: 0.012, slot: 7, col: N, gloss: 0.62 });
    c.push(p => (p[2] > 0.1 && p[1] < 0.09 && p[1] > 0.055 ? -0.0028 * gauss(p[0], 0.0065) : 0) + 0.0008 * fbm(p, 60, 2), 0.006);
    // barwy skóry
    c.paint(p => 0.75 * gauss(egg([0.085, 0.098, 0.105], [0.02, 0.012, 0.02])(x2(p, Math.sign(p[0]) || 1)), 0.036), { col: n(1.02, 0.76, 0.71), slot: 1 });
    c.paint(p => 0.8 * gauss(ball(tip, 0.012)(p), 0.02), { col: n(1.02, 0.76, 0.7) });
    c.paint(p => clamp(fbm(p, 26, 2) * 0.55) * (p[2] > 0 ? 1 : 0.6), { col: n(0.9, 0.78, 0.74) });
    if (g.piegi) c.paint(p => (p[2] > 0.06 && p[1] > 0.075 && p[1] < 0.16 ? g.piegi! * smooth(0.64, 0.74, noise(p[0] * 130, p[1] * 130, p[2] * 130)) : 0), { col: n(0.72, 0.52, 0.42) });
    if (g.zarost) c.paint(p => g.zarost! * smooth(0.1, 0.055, p[1] + 0.35 * Math.max(0, 0.05 - p[2])) * smooth(-0.03, 0.03, p[2]) * (0.6 + 0.4 * noise(p[0] * 200, p[1] * 200, p[2] * 200)) * (Math.hypot(p[0] / 0.055, (p[1] - 0.044) / 0.022) < 1 ? 0.15 : 1), { col: n(0.66, 0.62, 0.62) });
    if (W > 0.5) c.paint(p => (p[2] > -0.05 ? 0.6 * smooth(0.68, 0.78, noise(p[0] * 42 + 7, p[1] * 42, p[2] * 42)) : 0), { col: n(0.8, 0.62, 0.5) });
    c.paint(p => (0.2 + 0.3 * W) * gauss(egg([OKO[0], OKO[1] - 0.012, OKO[2] + 0.02], [0.056, 0.052, 0.05])([Math.abs(p[0]), p[1], p[2]]), 0.012), { col: n(0.84, 0.64, 0.64) });
    // kości: żuchwa, wargi, kąciki, brwi, oczodoły
    c.paint(p => { const ax = Math.abs(p[0]), yl = 0.044 + 0.5 * Math.max(0, 0.112 - p[2]), w = 0.0042 + 0.42 * Math.max(0, ax - 0.034) + 0.3 * Math.max(0, 0.115 - p[2]); return smooth(yl + w, yl - w, p[1]) * smooth(-0.055, 0.03, p[2]); }, { bone: 'szczeka' });
    c.paint(p => 0.85 * smooth(0.05, 0.0, Math.abs(p[0])) * smooth(0.044, 0.05, p[1]) * smooth(0.094, 0.066, p[1]) * smooth(0.09, 0.12, p[2]), { bone: 'warga' });
    c.both((s, x) => { const k = x([U, 0.045, 0.12]); c.paint(p => 0.9 * gauss(Math.hypot(p[0] - k[0], (p[1] - k[1]) * 1.1, p[2] - k[2]), 0.027), { bone: s > 0 ? 'ustaL' : 'ustaP' }); const b = x([0.068, 0.236, 0.14]); c.paint(p => 0.75 * gauss(Math.hypot((p[0] - b[0]) * 0.55, p[1] - b[1] - 0.006, (p[2] - b[2]) * 0.7), 0.028), { bone: s > 0 ? 'brewL' : 'brewP' }); });
  } }] } };
}

export const GLOWY: Lud[] = [
  { id: 'zwykly', twarz: 1, zuchwa: 1, broda: 0, brodaZ: 0, policzki: 0.9, nos: 0.95, nosW: 1, luk: 1, usta: 1, pelne: 0.95, uszy: 1.05, wiek: 0.08, zarost: 0.25 },
  { id: 'kanciasty', twarz: 1.03, zuchwa: 1.28, broda: 0.012, brodaZ: 0.012, policzki: 0.8, nos: 1.25, nosW: 1.12, garb: 0.7, luk: 1.5, usta: 1.08, pelne: 0.85, uszy: 1.05, wiek: 0.3, zarost: 0.55 },
  { id: 'kluska', twarz: 1.1, zuchwa: 1.25, broda: 0.004, brodaZ: -0.004, policzki: 1.35, podbrodek: 1, nos: 1.05, nosW: 1.5, luk: 1.15, usta: 1, pelne: 0.9, uszy: 1.15, wiek: 0.42, worki: 0.4, zarost: 0.45 },
  { id: 'dziad', twarz: 0.95, zuchwa: 0.94, broda: 0.014, brodaZ: 0.008, policzki: 0.75, dolki: 0.6, nos: 1.6, nosW: 1.22, garb: 1, luk: 1.45, usta: 1.02, pelne: 0.6, uszy: 1.4, wiek: 1, worki: 0.4, zarost: 0.3 },
  { id: 'patyk', twarz: 0.92, zuchwa: 0.86, broda: 0.018, brodaZ: 0, policzki: 0.65, dolki: 0.25, nos: 1.2, nosW: 0.92, luk: 0.9, usta: 0.95, pelne: 0.9, uszy: 1.25, wiek: 0.05, piegi: 0.35 },
  { id: 'panna', twarz: 0.97, zuchwa: 0.84, broda: 0, brodaZ: 0.002, policzki: 1.05, nos: 0.62, nosW: 0.84, zadarty: 0.7, luk: 0.55, usta: 0.92, pelne: 1.3, uszy: 0.9, wiek: 0 },
  { id: 'dama', twarz: 0.94, zuchwa: 0.88, broda: 0.014, brodaZ: 0.004, policzki: 0.95, dolki: 0.15, nos: 1.05, nosW: 0.86, garb: 0.35, luk: 0.6, usta: 1, pelne: 1.22, uszy: 0.92, wiek: 0.2 },
  { id: 'matrona', twarz: 1.08, zuchwa: 1.14, broda: -0.002, brodaZ: 0, policzki: 1.32, podbrodek: 0.85, nos: 0.85, nosW: 1.12, zadarty: 0.4, luk: 0.65, usta: 0.96, pelne: 1.2, uszy: 1, wiek: 0.45, worki: 0.3 },
  { id: 'babcia', twarz: 0.97, zuchwa: 0.95, broda: 0.004, brodaZ: 0.012, policzki: 0.95, dolki: 0.35, nos: 1.3, nosW: 1.05, garb: 0.6, luk: 0.9, usta: 0.94, pelne: 0.62, uszy: 1.2, wiek: 1, worki: 0.5 },
].map(glowa);
