/** Miejsca na ciele Leszego wspólne dla rzeźby, faktury w shaderze i ruchu. Metry rzeźby, stopy w y = 0. */
type V3 = [number, number, number];
const unit = (v: V3): V3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };

/** Płaskie przekroje po pile: środek, normalna, promień. Pierwszy na lewym barku, drugi na prawym porożu, trzeci na sęku nad prawym łokciem. */
export const CIECIA: { c: V3; n: V3; r: number }[] = [
  { c: [0.6, 2.56, 0.2], n: unit([0.36, 0.52, 0.78]), r: 0.215 },
  { c: [-0.55, 2.86, 0.44], n: unit([-0.5, 0.42, 0.76]), r: 0.078 },
  { c: [-0.93, 1.62, 0.13], n: unit([-0.62, 0.22, 0.75]), r: 0.062 },
];
/** Znak wyrębu: farba pod uciętym barkiem, rzut wzdłuż z. */
export const ZNAK = { x: 0.47, y: 2.07 };

export const BARK: V3 = [0.55, 2.16, 0.02], LOKIEC: V3 = [0.9, 1.3, -0.1], NADG: V3 = [0.82, 0.3, 0.52];
/** Palce lewej dłoni w spoczynku: nasada, staw, koniec na podłodze. Prawa to odbicie. */
const p = (x: number, y: number, z: number): V3 => [NADG[0] + x, NADG[1] + y, NADG[2] + z];
export const PALCE: [V3, V3, V3][] = [
  [p(-0.045, -0.03, -0.01), p(-0.175, -0.035, 0.0), p(-0.24, -0.285, 0.05)],
  [p(-0.035, -0.035, 0.05), p(-0.115, -0.02, 0.2), p(-0.17, -0.285, 0.33)],
  [p(0.005, -0.035, 0.065), p(0.0, 0.0, 0.25), p(0.01, -0.285, 0.42)],
  [p(0.04, -0.035, 0.045), p(0.125, -0.02, 0.19), p(0.185, -0.285, 0.3)],
  [p(0.045, -0.03, 0.0), p(0.175, -0.04, 0.05), p(0.235, -0.285, 0.1)],
];
export const BIODRO: V3 = [0.2, 1.0, -0.1], KOLANO: V3 = [0.36, 0.55, 0.05], KOSTKA: V3 = [0.36, 0.15, -0.08];
/** Korzenie stopy: kierunek w poziomie (radiany od +z ku +x) i długość. */
export const STOPA: [number, number][] = [[0.15, 0.46], [1.05, 0.42], [2.2, 0.36], [-0.85, 0.34], [-2.3, 0.34]];
/** Światło w klatce piersiowej i dziuple oczu (lewa większa i wyżej: twarz jest krzywa jak drzewo). */
export const SERCE: V3 = [0.01, 1.5, 0.1];
export const DZIUPLE: { c: V3; r: number }[] = [{ c: [0.112, 2.292, 0.735], r: 0.062 }, { c: [-0.108, 2.27, 0.745], r: 0.052 }];
/** Nozdrza: dwie podłużne szpary jak w czaszce jelenia. */
export const NOZDRZA: V3[] = [[0.034, 2.0, 0.92], [-0.024, 1.995, 0.92]];
/** Paszcza: pęknięcie w poprzek pnia. */
export const PASZCZA: V3 = [0.006, 1.905, 0.84];
/** Poroże: osie konarów. Pierwszy w liście to główny konar. */
export const ROGL: { p: V3[]; r: number[] }[] = [
  { p: [[0.11, 2.47, 0.56], [0.2, 2.62, 0.48], [0.38, 2.72, 0.4], [0.58, 2.83, 0.35], [0.75, 2.97, 0.35], [0.84, 3.14, 0.4]], r: [0.064, 0.058, 0.05, 0.043, 0.03, 0.012] },
  { p: [[0.19, 2.6, 0.49], [0.27, 2.66, 0.66], [0.25, 2.82, 0.78]], r: [0.038, 0.029, 0.01] },
  { p: [[0.4, 2.72, 0.4], [0.36, 2.9, 0.4], [0.31, 3.1, 0.45]], r: [0.036, 0.026, 0.009] },
  { p: [[0.6, 2.84, 0.35], [0.78, 2.83, 0.32], [0.97, 2.93, 0.34]], r: [0.032, 0.024, 0.009] },
  { p: [[0.72, 2.94, 0.35], [0.66, 3.06, 0.31], [0.63, 3.18, 0.33]], r: [0.022, 0.017, 0.008] },
];
export const ROGP: { p: V3[]; r: number[] }[] = [
  { p: [[-0.11, 2.47, 0.56], [-0.21, 2.62, 0.48], [-0.38, 2.74, 0.42], [-0.55, 2.86, 0.44]], r: [0.064, 0.06, 0.06, 0.074] },
  { p: [[-0.27, 2.66, 0.45], [-0.3, 2.84, 0.5], [-0.22, 3.03, 0.58]], r: [0.036, 0.027, 0.009] },
  { p: [[-0.42, 2.76, 0.41], [-0.64, 2.74, 0.4], [-0.82, 2.84, 0.42], [-0.93, 3.02, 0.47]], r: [0.032, 0.025, 0.018, 0.008] },
];
export const GNIAZDO: V3 = [0.49, 2.9, 0.41];
/** Koniec, na którym wisi taśma ostrzegawcza. */
export const TASMA: V3 = [-0.66, 2.75, 0.41];
