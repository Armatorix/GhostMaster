import { clamp, egg, noise, plane, smooth, type Bone, type V3 } from '../clay.ts';
import { N, n } from './_glowy.ts';
import type { Lud } from './_wypal.ts';

/**
 * Lewa dłoń w swoim układzie: nadgarstek w zerze, palce w dół (-Y), wnętrze do ciała (-X), kciuk do przodu (+Z).
 * Gra obraca ją do pozy A i odbija na prawą stronę.
 */
export const KOSCI_DLONI: Bone[] = [{ name: 'dlonL', at: [0, 0, 0] }, { name: 'palceL', at: [0.002, -0.098, 0.002], parent: 'dlonL' }, { name: 'palce2L', at: [0, -0.146, 0.003], parent: 'palceL' }, { name: 'kciukL', at: [-0.008, -0.04, 0.036], parent: 'dlonL' }];
const dlon = (id: string, g: number, d: number): Lud => ({ cel: { [id]: 570 }, gesto: (_x, y) => (y < -0.09 ? 1.3 : 1), s: { id: `lud-d-${id}`, bones: KOSCI_DLONI, parts: [{ name: id, res: 0.0068, skin: { slot: 1, col: N, gloss: 0.42, bone: 'dlonL' }, clay: c => {
  c.limb([0, 0.03, 0], [0, -0.03, 0], 0.026 * g, 0.027 * g).box([0, -0.062, 0.002], [0.015 * g, 0.042, 0.041 * g], 0.014, { k: 0.026 }).egg([-0.01, -0.045, 0.026 * g], [0.019 * g, 0.034, 0.02 * g], { k: 0.02 });
  for (const [z, l, r] of [[0.031, 0.93, 1], [0.003, 1, 1.02], [-0.026, 0.86, 0.94]] as const) { const Z = z * g, L = 0.088 * l * d, R = 0.0135 * g * r; c.limb([0.002, -0.092, Z], [0.001, -0.098 - L * 0.54, Z * 1.14], R * 1.06, R, { bone: 'palceL', k: 0.011 }).limb([0.001, -0.098 - L * 0.54, Z * 1.14], [-0.004, -0.1 - L, Z * 1.18], R, R * 0.8, { bone: 'palce2L', k: 0.004 }).egg([0.0085, -0.1 - L * 0.98, Z * 1.18], [0.0055, 0.0095, R * 0.62], { bone: 'palce2L', col: n(1.12, 0.98, 0.95), gloss: 0.7, k: 0.002 }); }
  c.limb([-0.006, -0.036, 0.034 * g], [-0.014, -0.078 * d, 0.063 * g], 0.0165 * g, 0.0142 * g, { bone: 'kciukL', k: 0.018 }).limb([-0.014, -0.078 * d, 0.063 * g], [-0.018, -0.106 * d, 0.07 * g], 0.0142 * g, 0.0105 * g, { bone: 'kciukL', k: 0.006 });
  c.paint(p => 0.6 * smooth(0.02, 0, Math.abs(p[1] + 0.098)) + 0.5 * smooth(-0.15, -0.18, p[1]), { col: n(1, 0.8, 0.75) }).paint(p => 0.5 * clamp(noise(p[0] * 60, p[1] * 60, p[2] * 60) - 0.35), { col: n(0.88, 0.76, 0.72) });
} }] } });
/** Lewy but: kostka w zerze (jak kość stopy), podeszwa w y = -0.088, czubek do przodu. */
const KOSCI_BUTA: Bone[] = [{ name: 'stopaL', at: [0, 0, 0] }, { name: 'nosekL', at: [0, -0.06, 0.098], parent: 'stopaL' }];
type Buty = 'polbuty' | 'trampki' | 'czolenka' | 'robocze';
const but = (id: Buty, cel: number): Lud => ({ cel: { [id]: cel }, s: { id: `lud-b-${id}`, bones: KOSCI_BUTA, parts: [{ name: id, res: 0.0085, skin: { slot: 6, col: N, gloss: 0.4, bone: 'stopaL' }, clay: c => {
  const W = id === 'robocze' ? 1.18 : id === 'czolenka' ? 0.84 : 1, obc = id === 'czolenka' ? 0.045 : 0, y0 = -0.088; const sol = (h: number, col: string, wys = 0) => c.form(p => { const z = p[2] - 0.048, w = (z > 0 ? 0.0475 : 0.041) * W - (z > 0.07 ? 0 : 0.004 * smooth(0.05, 0, Math.abs(z))), d = Math.hypot(p[0] / w, z / (0.125 * (W * 0.5 + 0.5))) - 1; return Math.max(d * 0.042, p[1] - y0 - h - wys * smooth(0.05, -0.05, p[2]), y0 - p[1]); }, [0, y0 + 0.02, 0.048], 0.15, { col, slot: 0, gloss: 0.3, k: 0.004 });
  if (id === 'czolenka') { c.egg([0, -0.052, 0.09], [0.038, 0.027, 0.074], { gloss: 0.6 }).egg([0, -0.028, -0.004], [0.031, 0.034, 0.042], { gloss: 0.6, k: 0.03 }).cut(egg([0, -0.006, 0.05], [0.0255, 0.036, 0.066]), { slot: 4, col: N, k: 0.006 }).limb([0, -0.03, -0.026], [0, y0 + 0.008, -0.03], 0.018, 0.0095, { k: 0.01, col: n(0.8) }); c.limb([0, 0.02, -0.004], [0, -0.05, 0.05], 0.028, 0.026, { slot: 4, col: N, gloss: 0.35, k: 0.004 }); }
  else {
    c.egg([0, -0.045, 0.1], [0.043 * W, 0.034, 0.075]).egg([0, -0.034, 0.012], [0.041 * W, 0.05, 0.062], { k: 0.05 }).limb([0, -0.02, -0.004], [0, id === 'robocze' ? 0.05 : 0.004, -0.008], 0.043 * W, 0.041 * W, { k: 0.02 });
    if (id === 'trampki') { c.egg([0, -0.058, 0.142], [0.04, 0.024, 0.036], { col: '#a8a08e', slot: 0, k: 0.006 }); sol(0.026, '#a8a08e'); } else if (id === 'robocze') { c.egg([0, -0.045, 0.135], [0.05, 0.036, 0.05], { k: 0.012, col: n(0.86) }); sol(0.026, '#1d1815'); c.push(p => (p[1] < y0 + 0.02 ? 0.003 * Math.sign(Math.sin(p[2] * 150)) : 0), 0.004); } else { sol(0.016, '#17110f', 0.008); c.push(p => (p[2] > 0.09 && p[1] > -0.07 ? -0.0025 * smooth(0.004, 0, Math.abs(p[2] - 0.115)) : 0), 0.004); }
    for (const z of [0.045, 0.06, 0.075]) c.limb([-0.018, -0.006 - (z - 0.045) * 0.55, z + 0.004], [0.018, -0.006 - (z - 0.045) * 0.55, z + 0.004], 0.0042, 0.0042, { col: id === 'polbuty' ? '#15100e' : '#b8b09c', slot: 0, k: 0.002 });
    c.cut(egg([0, id === 'robocze' ? 0.075 : 0.022, -0.008], [0.031 * W, 0.03, 0.031 * W]), { col: '#120e0d', slot: 0, k: 0.004 });
  }
  c.cut(plane([0, y0, 0], [0, 1, 0]), { col: '#17110f', slot: 0 }); void obc;
  c.paint((p: V3) => smooth(0.075, 0.12, p[2]), { bone: 'nosekL' }).paint(p => 0.5 * smooth(-0.05, y0, p[1]) * clamp(0.3 + noise(p[0] * 40, p[1] * 40, p[2] * 40)), { col: n(0.72, 0.66, 0.56) });
} }] } });
export const DLONIE: Lud[] = [dlon('meska', 1.12, 1.08), dlon('damska', 0.93, 1.1), but('polbuty', 330), but('trampki', 360), but('czolenka', 330), but('robocze', 420)];
