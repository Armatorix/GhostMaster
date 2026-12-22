/**
 * Odchudzanie wypalonej siatki: zwija krawędzie tam, gdzie powierzchnia jest gładka, a zostawia szczegóły (usta, palce, kołnierze).
 * Wierzchołki tylko znikają, nigdy się nie przesuwają, więc normalne, barwy i wagi kości zostają dokładne.
 */
export interface Surowa { name: string; nv: number; pos: Float32Array; nor: Int8Array; col: Uint8Array; aux: Uint8Array; bi: Uint8Array; bw: Uint8Array; fl: Uint8Array; idx: Uint32Array }

class Kopiec {
  private k: Float64Array; private v: Int32Array; n = 0;
  constructor(cap: number) { this.k = new Float64Array(cap); this.v = new Int32Array(cap); }
  put(key: number, val: number) {
    if (this.n === this.k.length) { const k = new Float64Array(this.n * 2), v = new Int32Array(this.n * 2); k.set(this.k); v.set(this.v); this.k = k; this.v = v; }
    let i = this.n++; while (i) { const p = (i - 1) >> 1; if (this.k[p] <= key) break; this.k[i] = this.k[p]; this.v[i] = this.v[p]; i = p; } this.k[i] = key; this.v[i] = val;
  }
  pop() {
    const out = this.v[0], key = this.k[--this.n], val = this.v[this.n]; let i = 0;
    for (;;) { let c = i * 2 + 1; if (c >= this.n) break; if (c + 1 < this.n && this.k[c + 1] < this.k[c]) c++; if (this.k[c] >= key) break; this.k[i] = this.k[c]; this.v[i] = this.v[c]; i = c; }
    this.k[i] = key; this.v[i] = val; return out;
  }
}

/** gesto(x, y, z): ile razy ważniejsze jest dane miejsce (1 = zwykłe, 6 = twarz). */
export function redukuj(m: Surowa, cel: number, gesto: (x: number, y: number, z: number) => number = () => 1): Surowa {
  const T0 = m.idx.length / 3; if (T0 <= cel) return m;
  const { pos: P, nv } = m, tri = Uint32Array.from(m.idx), alive = new Uint8Array(T0).fill(1), at: Set<number>[] = Array.from({ length: nv }, () => new Set()), Q = new Float64Array(nv * 10), gone = new Uint8Array(nv), ver = new Int32Array(nv), waga = new Float64Array(nv);
  for (let i = 0; i < nv; i++) waga[i] = gesto(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  const plane = (v: number, a: number, b: number, c: number, d: number, w: number) => { const o = v * 10; Q[o] += w * a * a; Q[o + 1] += w * a * b; Q[o + 2] += w * a * c; Q[o + 3] += w * a * d; Q[o + 4] += w * b * b; Q[o + 5] += w * b * c; Q[o + 6] += w * b * d; Q[o + 7] += w * c * c; Q[o + 8] += w * c * d; Q[o + 9] += w * d * d; };
  const nrm = (a: number, b: number, c: number) => { const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; };
  const edges = new Map<number, number>();
  for (let t = 0; t < T0; t++) {
    const v = [tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]], n = nrm(v[0], v[1], v[2]), l = Math.hypot(n[0], n[1], n[2]); for (const q of v) at[q].add(t);
    if (l > 1e-14) { const a = n[0] / l, b = n[1] / l, c = n[2] / l, d = -(a * P[v[0] * 3] + b * P[v[0] * 3 + 1] + c * P[v[0] * 3 + 2]); for (const q of v) plane(q, a, b, c, d, l); }
    for (let k = 0; k < 3; k++) { const a = Math.min(v[k], v[(k + 1) % 3]), b = Math.max(v[k], v[(k + 1) % 3]), key = a * nv + b; edges.set(key, (edges.get(key) ?? 0) + 1); }
  }
  // brzeg siatki i granice barw trzymają się swojego miejsca
  const brzeg = new Uint8Array(nv), sz = new Uint8Array(nv);
  for (const [key, n] of edges) { const a = Math.floor(key / nv), b = key % nv; if (n === 1) brzeg[a] = brzeg[b] = 1; if (m.col[a * 4 + 3] !== m.col[b * 4 + 3]) sz[a] = sz[b] = 1; }
  // granica gniazd dostaje własne płaszczyzny, żeby szew nie ząbkował
  for (let t = 0; t < T0; t++) for (let k = 0; k < 3; k++) { const a = tri[t * 3 + k], b = tri[t * 3 + ((k + 1) % 3)], c = tri[t * 3 + ((k + 2) % 3)], sa = m.col[a * 4 + 3]; if (sa !== m.col[b * 4 + 3] || sa === m.col[c * 4 + 3]) continue; const q = nrm(a, b, c), ex = P[b * 3] - P[a * 3], ey = P[b * 3 + 1] - P[a * 3 + 1], ez = P[b * 3 + 2] - P[a * 3 + 2], nx = ey * q[2] - ez * q[1], ny = ez * q[0] - ex * q[2], nz = ex * q[1] - ey * q[0], l = Math.hypot(nx, ny, nz); if (l < 1e-14) continue; const w = (ex * ex + ey * ey + ez * ez) * 1.5, d = -(nx * P[a * 3] + ny * P[a * 3 + 1] + nz * P[a * 3 + 2]) / l; plane(a, nx / l, ny / l, nz / l, d, w); plane(b, nx / l, ny / l, nz / l, d, w); }
  const cost = (u: number, v: number) => {
    if (m.col[u * 4 + 3] !== m.col[v * 4 + 3] || (sz[u] && !sz[v]) || (brzeg[u] && !brzeg[v])) return 1e9;
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], q = (o: number) => Q[o] * x * x + 2 * Q[o + 1] * x * y + 2 * Q[o + 2] * x * z + 2 * Q[o + 3] * x + Q[o + 4] * y * y + 2 * Q[o + 5] * y * z + 2 * Q[o + 6] * y + Q[o + 7] * z * z + 2 * Q[o + 8] * z + Q[o + 9];
    let e = Math.max(0, q(u * 10) + q(v * 10)); const d2 = (P[u * 3] - x) ** 2 + (P[u * 3 + 1] - y) ** 2 + (P[u * 3 + 2] - z) ** 2; let c = 0, w = 0, a = 0;
    for (let k = 0; k < 3; k++) c += ((m.col[u * 4 + k] - m.col[v * 4 + k]) / 255) ** 2; for (let k = 0; k < 3; k++) a += ((m.aux[u * 4 + k] - m.aux[v * 4 + k]) / 255) ** 2;
    for (let k = 0; k < 4; k++) { const b = m.bi[u * 4 + k], wu = m.bw[u * 4 + k]; if (wu) { let wv = 0; for (let j = 0; j < 4; j++) if (m.bi[v * 4 + j] === b) wv += m.bw[v * 4 + j]; w += ((wu - wv) / 255) ** 2; } }
    const nn = 1 - (m.nor[u * 4] * m.nor[v * 4] + m.nor[u * 4 + 1] * m.nor[v * 4 + 1] + m.nor[u * 4 + 2] * m.nor[v * 4 + 2]) / 16129;
    e += d2 * d2 * (0.02 + c * 6 + w * 2.5 + a * 0.8 + nn * 1.2 + (sz[u] ? 0.25 : 0)); return e * waga[u];
  };
  const ring = (v: number) => { const s = new Set<number>(); for (const t of at[v]) for (let k = 0; k < 3; k++) s.add(tri[t * 3 + k]); s.delete(v); return s; };
  const pu: number[] = [], pv: number[] = [], pw: number[] = [], heap = new Kopiec(edges.size * 3), push = (u: number, v: number) => { const c = cost(u, v); if (c < 1e8) { pu.push(u); pv.push(v); pw.push(ver[u] + ver[v] * 1e6); heap.put(c, pu.length - 1); } };
  for (const key of edges.keys()) { const a = Math.floor(key / nv), b = key % nv; push(a, b); push(b, a); }
  let T = T0;
  while (T > cel && heap.n) {
    const i = heap.pop(), u = pu[i], v = pv[i]; if (gone[u] || gone[v] || pw[i] !== ver[u] + ver[v] * 1e6) continue;
    const ru = ring(u), rv = ring(v); let wsp = 0; for (const q of ru) if (rv.has(q)) wsp++; let dzielone = 0; for (const t of at[u]) if (at[v].has(t)) dzielone++; if (wsp !== dzielone || dzielone === 0) continue;
    let ok = true; for (const t of at[u]) { if (at[v].has(t)) continue; const o = [tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]], a = nrm(o[0], o[1], o[2]), q = o.map(x => (x === u ? v : x)), b = nrm(q[0], q[1], q[2]), la = Math.hypot(a[0], a[1], a[2]), lb = Math.hypot(b[0], b[1], b[2]); if (lb < 1e-9 || a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < 0.25 * la * lb) { ok = false; break; } let mx = 0; for (let k = 0; k < 3; k++) { const e = q[k], f = q[(k + 1) % 3]; mx = Math.max(mx, (P[e * 3] - P[f * 3]) ** 2 + (P[e * 3 + 1] - P[f * 3 + 1]) ** 2 + (P[e * 3 + 2] - P[f * 3 + 2]) ** 2); } if (lb < mx * 0.06) { ok = false; break; } }
    if (!ok) continue;
    for (const t of [...at[u]]) { if (at[v].has(t)) { alive[t] = 0; T--; for (let k = 0; k < 3; k++) at[tri[t * 3 + k]].delete(t); } else { for (let k = 0; k < 3; k++) if (tri[t * 3 + k] === u) tri[t * 3 + k] = v; at[v].add(t); } }
    for (let k = 0; k < 10; k++) Q[v * 10 + k] += Q[u * 10 + k]; gone[u] = 1; at[u].clear(); ver[v]++; for (const q of ring(v)) { push(q, v); push(v, q); }
  }
  const map = new Int32Array(nv).fill(-1), idx: number[] = []; let n = 0; for (let t = 0; t < T0; t++) if (alive[t]) for (let k = 0; k < 3; k++) { const q = tri[t * 3 + k]; if (map[q] < 0) map[q] = n++; idx.push(map[q]); }
  const o: Surowa = { name: m.name, nv: n, pos: new Float32Array(n * 3), nor: new Int8Array(n * 4), col: new Uint8Array(n * 4), aux: new Uint8Array(n * 4), bi: new Uint8Array(n * 4), bw: new Uint8Array(n * 4), fl: new Uint8Array(n), idx: Uint32Array.from(idx) };
  for (let i = 0; i < nv; i++) { const j = map[i]; if (j < 0) continue; for (let k = 0; k < 3; k++) o.pos[j * 3 + k] = P[i * 3 + k]; for (let k = 0; k < 4; k++) { o.nor[j * 4 + k] = m.nor[i * 4 + k]; o.col[j * 4 + k] = m.col[i * 4 + k]; o.aux[j * 4 + k] = m.aux[i * 4 + k]; o.bi[j * 4 + k] = m.bi[i * 4 + k]; o.bw[j * 4 + k] = m.bw[i * 4 + k]; } o.fl[j] = m.fl[i]; }
  return o;
}
