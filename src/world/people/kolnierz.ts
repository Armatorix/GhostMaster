import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Vector3 } from 'three';
import type { Sylwetka, Stroj } from './obsada.ts';
import { rura, type Kosci, type Skladacz, type V } from './skladacz.ts';

const gl = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lerp = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** Krój kołnierza: gniazdo, długość rogu, rozstaw rogów, a dla rozcięcia V jego rozchylenie i spód (względem szyi). */
interface Kroj { slot: number; rog: number; roz: number; wys?: number; szer?: number; v?: number; dol?: number; ton?: string; lam?: number; /** Patki na rogach: gniazdo barwy. */ patka?: number }
const KROJE: Partial<Record<Stroj, Kroj | Kroj[]>> = {
  koszula: { slot: 3, rog: 0.085, roz: 0.062, v: 0.5, dol: 0.095, ton: '#ffffff' }, bluzka: { slot: 3, rog: 0.09, roz: 0.075, v: 0.36, dol: 0.18, szer: 0.034 },
  garnitur: { slot: 8, rog: 0.062, roz: 0.045, v: 0.27, dol: 0.34, lam: 3 }, kitel: { slot: 8, rog: 0.062, roz: 0.05, v: 0.42, dol: 0.26, lam: 3 }, kamizelka: { slot: 8, rog: 0.066, roz: 0.05, v: 0.34, dol: 0.23, lam: 3 },
  kurtka: { slot: 3, rog: 0.1, roz: 0.085, wys: 0.036, szer: 0.045, v: 0.4, dol: 0.13, ton: '#e6e2da' },
  mundur: { slot: 3, rog: 0.072, roz: 0.046, wys: 0.036, szer: 0.036, ton: '#f2efe8', patka: 9 }, kontusz: { slot: 8, rog: 0.066, roz: 0.052, wys: 0.034, szer: 0.03 },
  skora: [{ slot: 8, rog: 0.075, roz: 0.05, v: 0.3, dol: 0.13 }, { slot: 3, rog: 0.125, roz: 0.1, wys: 0.03, szer: 0.058, ton: '#ded6ca' }],
};
/** Promień szyi z sylwetek rzeźbiarni. */
export const SZYJA: Record<Sylwetka, number> = { m: 0.053, k: 0.042, g: 0.068, gk: 0.053, c: 0.042 };

/** Rzut na tułów: najdalszy punkt powierzchni wzdłuż osi `os` (2 = przód, -2 = plecy, 1 = góra) dla pozostałych dwóch współrzędnych. */
function rzutnik(geo: BufferGeometry[]) {
  return (kier: 1 | 2 | -2, a: number, b: number): number | null => { let top: number | null = null; const os = Math.abs(kier), j = os === 2 ? 1 : 2; for (const g of geo) { const P = g.attributes.position.array, I = g.index!.array; for (let t = 0; t < I.length; t += 3) { const p = I[t] * 3, q = I[t + 1] * 3, r = I[t + 2] * 3, ax = P[p], ay = P[p + j], bx = P[q] - ax, by = P[q + j] - ay, cx = P[r] - ax, cy = P[r + j] - ay, D = bx * cy - by * cx; if (Math.abs(D) < 1e-12) continue; const u = ((a - ax) * cy - (b - ay) * cx) / D, v = (bx * (b - ay) - by * (a - ax)) / D; if (u < 0 || v < 0 || u + v > 1) continue; const z = P[p + os] + u * (P[q + os] - P[p + os]) + v * (P[r + os] - P[p + os]); if (top === null || (z - top) * kier > 0) top = z; } } return top; };
}

/** Szelki: dwie taśmy z przodu przez ramiona, na plecach schodzące się w igrek. */
export function szelki(S: Skladacz, bones: Kosci, geo: BufferGeometry[], yPas: number, ySzyi: number) {
  const rz = rzutnik(geo), O = 0.0045, X = 0.092, tasma = (pts: V[], w: number, segs: number) => { const c = new CatmullRomCurve3(pts.map(p => new Vector3(...p)), false, 'centripetal'), pos: number[] = [], idx: number[] = [], d = new Vector3(), bok = new Vector3(), g = new Vector3(), p = new Vector3(); for (let i = 0; i <= segs; i++) { c.getPointAt(i / segs, p); c.getTangentAt(i / segs, d); bok.set(1, 0, 0).addScaledVector(d, -d.x).normalize(); g.crossVectors(bok, d).normalize(); for (const [a, h] of [[-1.05, -0.007], [-0.92, 0.0015], [0.92, 0.0015], [1.05, -0.007]]) pos.push(p.x + bok.x * a * w + g.x * h, p.y + bok.y * a * w + g.y * h, p.z + bok.z * a * w + g.z * h); if (i) for (let k = 0; k < 3; k++) { const e = (i - 1) * 4 + k; idx.push(e, e + 1, e + 5, e, e + 5, e + 4); } } const q = new BufferGeometry(); q.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); q.setIndex(idx); q.computeVertexNormals(); S.naTkaninie(q, geo, bones, { slot: 5, col: '#ffffff', gloss: 0.3, ao: 0.95 }); };
  const przod = (x: number, y: number): V => [x, y, Math.max(...[-0.012, 0, 0.012].map(e => rz(2, x + e, y) ?? 0)) + O], tyl = (x: number, y: number): V => [x, y, Math.min(...[-0.012, 0, 0.012].map(e => rz(-2, x + e, y) ?? 0)) - O], gora = (x: number, z: number): V => [x, Math.max(...[-0.012, 0, 0.012].map(e => rz(1, x + e, z) ?? 0)) + O, z], yW = ySzyi - 0.27;
  for (const s of [1, -1]) { const pts: V[] = []; for (let i = 0; i <= 7; i++) { const y = yPas + ((ySzyi - 0.065 - yPas) * i) / 7; pts.push(przod(s * (X + 0.022 * gl(1.35, 0.95, y)), y)); } for (const z of [0.035, -0.01, -0.05]) pts.push(gora(s * X, z)); for (let i = 0; i <= 4; i++) { const k = i / 4; pts.push(tyl(s * (X * 0.97 - (X - 0.012) * k), ySzyi - 0.075 + (yW - ySzyi + 0.075) * k)); } tasma(pts, 0.0145, 24); }
  const p: V[] = []; for (let i = 0; i <= 5; i++) p.push(tyl(0, yW + 0.018 + ((yPas - yW - 0.018) * i) / 5)); tasma(p, 0.0165, 7);
}

/** Wykładany kołnierz z rogami i lamówka rozcięcia pod szyją: czyste krawędzie tam, gdzie siatka rzeźby jest za gruba. */
export function kolnierz(S: Skladacz, stroj: Stroj, sylw: Sylwetka, szy: V, k2: V, geo: BufferGeometry[], yb?: number) {
  if (stroj === 'bluza') { const rz = rzutnik(geo); for (const s of [1, -1]) { const p = (x: number, d: number, o = 0.004): V => [x * s, szy[1] - d, (rz(2, x * s, szy[1] - d) ?? szy[2] + 0.1) + o]; S.bryla(rura([p(0.034, 0.0, 0.0), p(0.036, 0.035), p(0.041, 0.09), p(0.038 + 0.006 * s, 0.15 + 0.012 * s, 0.006)], [0.0042], [0.0042], 6, 10), 'kreg2', { slot: 8, gloss: 0.2, at: [-k2[0], -k2[1], -k2[2]] }); } return; }
  if (stroj === 'fartuch') { // chustka kucharska: zrolowany pas wokół szyi, węzeł i dwa końce
    const rz = rzutnik(geo), at: V = [-k2[0], -k2[1], -k2[2]], R = SZYJA[sylw] + 0.026, kol: V[] = []; for (let i = 0; i <= 16; i++) { const f = (i / 16) * Math.PI * 2 + Math.PI, x = Math.sin(f) * R, z = szy[2] - 0.006 + Math.cos(f) * R; kol.push([x, Math.max(szy[1] - 0.004, Math.min(szy[1] + 0.034, (rz(1, x, z) ?? szy[1]) + 0.012)) - 0.012 * gl(0.2, 1, Math.cos(f)), z + 0.012 * gl(0.4, 1, Math.cos(f))]); }
    S.bryla(rura(kol, [0.021], [0.017], 8, 26, [0, 1, 0]), 'kreg2', { slot: 5, gloss: 0.12, at }); const y = szy[1] - 0.024, z = Math.max(szy[2] + R + 0.012, (rz(2, 0, y) ?? 0) + 0.008);
    S.bryla(rura([[-0.017, y + 0.006, z], [0, y, z + 0.012], [0.017, y - 0.004, z]], [0.012, 0.02, 0.012], [0.01, 0.015, 0.01], 8, 6), 'kreg2', { slot: 5, col: '#dcd8d4', gloss: 0.12, at });
    for (const [s, l] of [[1, 0.1], [-1, 0.078]]) { const p = (x: number, d: number): V => [x * s, y - d, Math.max(z - 0.05, rz(2, x * s, y - d) ?? 0) + 0.009]; S.bryla(rura([[0.004 * s, y - 0.006, z + 0.004], p(0.024, l * 0.5), p(0.043, l)], [0.01, 0.024, 0.02], [0.006, 0.006, 0.003], 7, 8), 'kreg2', { slot: 5, col: s > 0 ? '#ffffff' : '#e4e0dc', gloss: 0.12, at }); } return;
  }
  const kr = KROJE[stroj]; if (kr) for (const K of [kr].flat()) kroj(S, K, sylw, szy, k2, rzutnik(geo), yb);
}
/** Stójka: sztywny pierścień wokół szyi, z przodu lekko rozchylony. */
export function stojka(S: Skladacz, sylw: Sylwetka, szy: V, k2: V, o: { slot: number; ton?: string; wys: number; szer?: number; gloss?: number }) {
  const R = SZYJA[sylw] + (o.szer ?? 0.014), n = 18, pos: number[] = [], idx: number[] = []; for (let i = 0; i <= n; i++) { const a = Math.PI + 0.07 + ((Math.PI * 2 - 0.14) * i) / n + Math.PI, x = Math.sin(a), z = Math.cos(a), prz = gl(0.2, 1, z); for (const [r, y] of [[R + 0.006, -0.03], [R + 0.004, o.wys * (1 - 0.22 * prz)], [R - 0.001, o.wys * (1 - 0.22 * prz) + 0.002], [R - 0.004, -0.01]]) pos.push(x * r, szy[1] + y - 0.012 * prz, szy[2] - 0.004 + z * r + 0.012 * prz); if (i) for (let k = 0; k < 3; k++) { const e = (i - 1) * 4 + k; idx.push(e, e + 4, e + 1, e + 1, e + 4, e + 5); } }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); S.bryla(g, 'kreg2', { slot: o.slot, col: o.ton ?? '#ffffff', gloss: o.gloss ?? 0.15, ao: 0.95, at: [-k2[0], -k2[1], -k2[2]] });
}
function kroj(S: Skladacz, K: Kroj, sylw: Sylwetka, szy: V, k2: V, rz: ReturnType<typeof rzutnik>, yb?: number) {
  const R = SZYJA[sylw] + 0.0105, zc = szy[2] - 0.006, y0 = szy[1], przod = (x: number, y: number) => rz(2, x, y) ?? zc + R, N = 12, wys = K.wys ?? 0.03, szer = K.szer ?? 0.03, at: V = [-k2[0], -k2[1], -k2[2]];
  /** Wypycha punkt nad tkaninę: w górę, a z przodu także do przodu. */
  const wynurz = (p: V, u: number, luz: number) => { const z = gl(0.4, 0.75, u); for (let i = 0; i < 12; i++) { const g = rz(1, p[0], p[2]), f = rz(2, p[0], p[1]); if (g === null || p[1] > g + luz || (f !== null && p[2] > f + luz)) return; p[1] += 0.0035 * (1 - 0.6 * z); p[2] += 0.004 * z; } };
  for (const s of [1, -1]) {
    const pos: number[] = [], idx: number[] = [], rog: V = [s * K.roz, y0 - K.rog, przod(s * K.roz, y0 - K.rog) + 0.007]; let yOst = y0;
    for (let i = 0; i <= N; i++) {
      const u = i / N, f = u * 2.98, sx = Math.sin(f) * s, cz = -Math.cos(f), e = gl(0.58, 1, u), wl: V = [sx * R, y0 - 0.022, zc + cz * R], gora: V = [sx * R * 1.02 + s * 0.004 * e, y0 + wys - (wys - 0.004) * gl(0.42, 1, u), zc + cz * R * 1.02 + 0.006 * e], kx = sx * (R + szer), kz = zc + cz * (R + szer); if (u < 0.72) yOst = Math.min(rz(1, kx, kz) ?? yOst, y0 + 0.012); const brzeg = lerp([kx, yOst + 0.006, kz], rog, e), sr = lerp(gora, brzeg, 0.5); const wyp = 0.009 * (1 - 0.35 * e); sr[0] += sx * wyp; sr[1] += wyp * 0.8; sr[2] += cz * wyp * (u > 0.7 ? 1.2 : 1); wynurz(brzeg, u, 0.008); wynurz(sr, u, 0.011); wynurz(gora, u, 0.006);
      const pod: V = [brzeg[0] - sx * 0.003, brzeg[1] + 0.004, brzeg[2] - cz * 0.003 - 0.004 * e]; for (const p of [wl, gora, sr, brzeg, pod]) pos.push(...p);
    }
    for (let i = 0; i < N; i++) for (let k = 0; k < 5; k++) { const a = i * 5 + k, b = i * 5 + ((k + 1) % 5), c = a + 5, d = b + 5; if (s < 0) idx.push(a, b, d, a, d, c); else idx.push(a, d, b, a, c, d); } const e = N * 5; for (let k = 1; k < 4; k++) s < 0 ? idx.push(e, e + k, e + k + 1) : idx.push(e, e + k + 1, e + k);
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); S.bryla(g, 'kreg2', { slot: K.slot, col: K.ton ?? '#ffffff', gloss: K.slot === 3 && K.rog > 0.12 ? 0.55 : 0.15, ao: 0.95, at });
    if (K.patka) { const p: number[] = [], ix: number[] = [], W = 5, pt = (i: number, k: number): V => [pos[(i * 5 + k) * 3], pos[(i * 5 + k) * 3 + 1], pos[(i * 5 + k) * 3 + 2]]; for (let i = N - W + 1; i <= N; i++) { const a = lerp(pt(i, 1), pt(i, 2), 0.35), b = pt(i, 2), c = lerp(pt(i, 2), pt(i, 3), 0.88), t = (i - N + W - 1) / (W - 1); for (const q of [a, b, c]) p.push(q[0] - s * 0.003 * gl(0.7, 1, t), q[1] + 0.0025, q[2] + 0.0042); if (i > N - W + 1) for (let k = 0; k < 2; k++) { const e = (i - N + W - 2) * 3 + k; s < 0 ? ix.push(e, e + 1, e + 4, e, e + 4, e + 3) : ix.push(e, e + 4, e + 1, e, e + 3, e + 4); } } const h = new BufferGeometry(); h.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); h.setIndex(ix); h.computeVertexNormals(); S.bryla(h, 'kreg2', { slot: K.patka, col: '#ffffff', gloss: 0.3, ao: 0.95, at }); }
    if (K.v) { const yd = yb ?? y0 - K.dol!, h = y0 - 0.015 - yd, pts: V[] = []; for (let i = 0; i <= 5; i++) { const y = yd + (h * i) / 5 - 0.004, x = s * (K.v * Math.max(0, y - yd) + 0.002); pts.push([x, y, Math.max(przod(x, y), przod(x + s * 0.008, y)) + 0.001]); } S.bryla(rura(pts, [0.0062], [0.0042], 5, 9, [0, 0, 1]), 'kreg2', { slot: K.lam ?? K.slot, col: '#e2dfda', gloss: 0.15, ao: 0.95, at }); }
  }
}
