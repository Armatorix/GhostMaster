import { BufferAttribute, BufferGeometry } from 'three';

/** Siatka na tych samych wierzchołkach, ale bez trójkątów, których `zostaw` nie chce. */
function przesiej(g: BufferGeometry, zostaw: (a: number, b: number, c: number) => boolean): BufferGeometry {
  const I = g.index!.array, idx: number[] = []; for (let t = 0; t < I.length; t += 3) if (zostaw(I[t], I[t + 1], I[t + 2])) idx.push(I[t], I[t + 1], I[t + 2]);
  const o = new BufferGeometry(); for (const n in g.attributes) o.setAttribute(n, g.attributes[n]); o.setIndex(new BufferAttribute(g.attributes.position.count > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); return o;
}
const zapas = new WeakMap<BufferGeometry, Map<BufferGeometry, BufferGeometry>>();
const LA = 36, LB = 18, KLATKI = LA * LB;
/**
 * Głowa bez skalpu, który i tak siedzi pod włosami albo czapką. Punkt jest zakryty, gdy promień ze środka czaszki trafia nad nim we włosy,
 * które się nie jeżą (`flap` bliski zera). Od brzegu fryzury zostaje zapas jednego oczka siatki, więc z ukosa nie widać dziury.
 */
export function bezSkalpu(glowa: BufferGeometry, wlosy: BufferGeometry[]): BufferGeometry {
  if (!wlosy.length) return glowa; let m = zapas.get(glowa); if (!m) zapas.set(glowa, (m = new Map())); const byl = m.get(wlosy[0]); if (byl) return byl;
  const CY = 0.2, CZ = -0.01, kosz: number[][] = Array.from({ length: KLATKI }, () => []), tr: number[] = [], ka = (x: number, z: number) => Math.floor(((Math.atan2(x, z) / (Math.PI * 2) + 1) % 1) * LA) % LA, kb = (y: number, r: number) => Math.min(LB - 1, Math.floor((Math.acos(Math.max(-1, Math.min(1, y / (r || 1)))) / Math.PI) * LB));
  for (const h of wlosy) { const P = h.attributes.position.array, F = h.attributes.flap.array, I = h.index!.array; for (let t = 0; t < I.length; t += 3) {
    if (F[I[t]] > 24 || F[I[t + 1]] > 24 || F[I[t + 2]] > 24) continue; const n = tr.length / 9, p: number[] = []; let b0 = LB, b1 = 0, gora = false; const as: number[] = []; for (let k = 0; k < 3; k++) { const x = P[I[t + k] * 3], y = P[I[t + k] * 3 + 1] - CY, z = P[I[t + k] * 3 + 2] - CZ, r = Math.hypot(x, y, z), b = kb(y, r); p.push(x, y, z); b0 = Math.min(b0, b); b1 = Math.max(b1, b); if (Math.hypot(x, z) < 0.02) gora = true; as.push(ka(x, z)); }
    tr.push(p[0], p[1], p[2], p[3] - p[0], p[4] - p[1], p[5] - p[2], p[6] - p[0], p[7] - p[1], p[8] - p[2]); const klatki = new Set<number>(); if (gora || b0 < 2) for (let a = 0; a < LA; a++) klatki.add(a); else { const a0 = as[0], d = as.map(a => ((a - a0 + LA * 1.5) % LA) - LA / 2), lo = Math.min(...d), hi = Math.max(...d); for (let a = lo; a <= hi; a++) klatki.add((a0 + a + LA) % LA); } for (let b = b0; b <= b1; b++) for (const a of klatki) kosz[b * LA + a].push(n);
  } }
  const P = glowa.attributes.position.array, nv = glowa.attributes.position.count, I = glowa.index!.array; let kryje = new Uint8Array(nv);
  for (let i = 0; i < nv; i++) { const x = P[i * 3], y = P[i * 3 + 1] - CY, z = P[i * 3 + 2] - CZ, r = Math.hypot(x, y, z), dx = x / r, dy = y / r, dz = z / r; for (const n of kosz[kb(y, r) * LA + ka(x, z)]) { const q = n * 9, ax = tr[q + 3], ay = tr[q + 4], az = tr[q + 5], bx = tr[q + 6], by = tr[q + 7], bz = tr[q + 8], hx = dy * bz - dz * by, hy = dz * bx - dx * bz, hz = dx * by - dy * bx, a = ax * hx + ay * hy + az * hz; if (Math.abs(a) < 1e-12) continue; const f = 1 / a, sx = -tr[q], sy = -tr[q + 1], sz = -tr[q + 2], u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue; const kx = sy * az - sz * ay, ky = sz * ax - sx * az, kz = sx * ay - sy * ax, v = f * (dx * kx + dy * ky + dz * kz); if (v < 0 || u + v > 1) continue; if (f * (bx * kx + by * ky + bz * kz) > r + 0.002) { kryje[i] = 1; break; } } }
  { const n = kryje.slice(); for (let t = 0; t < I.length; t += 3) if (!(kryje[I[t]] && kryje[I[t + 1]] && kryje[I[t + 2]])) n[I[t]] = n[I[t + 1]] = n[I[t + 2]] = 0; kryje = n; }
  const o = przesiej(glowa, (a, b, c) => !(kryje[a] && kryje[b] && kryje[c])); m.set(wlosy[0], o); return o;
}
/** Spodnie bez tego, co chowa się pod górą stroju: wszystko powyżej `y`. */
export function bezPasa(spodnie: BufferGeometry, y: number): BufferGeometry { const P = spodnie.attributes.position.array; return przesiej(spodnie, (a, b, c) => P[a * 3 + 1] < y || P[b * 3 + 1] < y || P[c * 3 + 1] < y); }
