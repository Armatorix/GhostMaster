import { Clay, add, clamp, cross, dot, len, lerp, mul, norm, rand, rgb, smooth, sub, type Part, type Sculpt, type Tufts, type V3 } from './clay.ts';

export interface Mesh { pos: number[]; nor: number[]; col: number[]; aux: number[]; aux2: number[]; bi: number[]; bw: number[]; idx: number[] }
const empty = (): Mesh => ({ pos: [], nor: [], col: [], aux: [], aux2: [], bi: [], bw: [], idx: [] });

/** Siatka z pola odległości (surface nets) z omijaniem pustych bloków. */
function net(c: Clay, res: number): { v: V3[]; f: number[] } {
  const pad = res * 3 + 0.04, lo = c.lo.map(x => x - pad) as V3, n = c.hi.map((x, i) => Math.ceil((x + pad - lo[i]) / res) + 1), [nx, ny, nz] = n;
  const f = new Float32Array(nx * ny * nz).fill(1), at = (i: number, j: number, k: number) => i + nx * (j + ny * k), B = 6;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const h = (B * res) / 2, d = c.dist([lo[0] + i * res + h, lo[1] + j * res + h, lo[2] + k * res + h]), far = Math.abs(d) > h * 1.74 * 1.35 + 0.05;
    for (let z = k; z < Math.min(nz, k + B); z++) for (let y = j; y < Math.min(ny, j + B); y++) for (let x = i; x < Math.min(nx, i + B); x++) f[at(x, y, z)] = far ? Math.sign(d) : c.dist([lo[0] + x * res, lo[1] + y * res, lo[2] + z * res]);
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), v: V3[] = [], out: number[] = [];
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const g = C.map(q => f[at(i + q[0], j + q[1], k + q[2])]); let m = 0; for (let q = 0; q < 8; q++) if (g[q] < 0) m |= 1 << q; if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, cn = 0;
    for (const [a, b] of E) if (g[a] < 0 !== g[b] < 0) { const t = g[a] / (g[a] - g[b]); sx += C[a][0] + (C[b][0] - C[a][0]) * t; sy += C[a][1] + (C[b][1] - C[a][1]) * t; sz += C[a][2] + (C[b][2] - C[a][2]) * t; cn++; }
    id[at(i, j, k)] = v.length; v.push([lo[0] + (i + sx / cn) * res, lo[1] + (j + sy / cn) * res, lo[2] + (k + sz / cn) * res]);
  }
  const quad = (a: number, b: number, d: number, e: number, flip: boolean) => { if (Math.min(a, b, d, e) < 0) return; flip ? out.push(a, d, b, a, e, d) : out.push(a, b, d, a, d, e); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = f[at(i, j, k)] < 0;
    if (s !== f[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== f[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== f[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  return { v, f: out };
}

const four = (w: Map<string, number>, bones: string[]) => { const s = [...w].filter(([b, k]) => k > 0.01 && bones.includes(b)).sort((a, b) => b[1] - a[1]).slice(0, 4); if (!s.length) s.push([bones[0], 1]); const t = s.reduce((a, b) => a + b[1], 0); const i = s.map(q => bones.indexOf(q[0])), k = s.map(q => q[1] / t); while (i.length < 4) { i.push(0); k.push(0); } return { i, k }; };

function vertex(m: Mesh, p: V3, n: V3, col: V3, aux: number[], slot: number, flap: number, b: { i: number[]; k: number[] }) { m.pos.push(...p); m.nor.push(...n); m.col.push(...col.map(x => clamp(x))); m.aux.push(...aux.map(x => clamp(x))); m.aux2.push(slot, clamp(flap)); m.bi.push(...b.i); m.bw.push(...b.k); return m.pos.length / 3 - 1; }

function grow(m: Mesh, c: Clay, tri: { v: V3[]; f: number[] }, t: Tufts, bones: string[], seed: number) {
  const r = rand(t.seed ?? seed), area: number[] = []; let sum = 0;
  for (let i = 0; i < tri.f.length; i += 3) { const [a, b, d] = [tri.v[tri.f[i]], tri.v[tri.f[i + 1]], tri.v[tri.f[i + 2]]]; sum += len(cross(sub(b, a), sub(d, a))) / 2; area.push(sum); }
  const shape = t.shape ?? 'hair', segs = t.segs ?? (shape === 'hair' ? 3 : 3), sides = shape === 'hair' ? t.sides ?? 3 : 0;
  for (let q = 0, made = 0; made < t.count && q < t.count * 30; q++) {
    const x = r() * sum; let a = 0, b = area.length - 1; while (a < b) { const h = (a + b) >> 1; if (area[h] < x) a = h + 1; else b = h; }
    let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const [A, B, D] = [tri.v[tri.f[a * 3]], tri.v[tri.f[a * 3 + 1]], tri.v[tri.f[a * 3 + 2]]], p = add(A, add(mul(sub(B, A), u), mul(sub(D, A), v))), n = c.grad(p);
    if (r() > t.where(p, n)) continue; made++;
    const s = c.sample(p), bw = four(s.w, bones), jit = t.vary ?? 0.25, L = (typeof t.length === 'number' ? t.length : t.length(p)) * (1 + (r() - 0.5) * 2 * jit), W = t.width * (1 + (r() - 0.5) * jit);
    let dir = norm(add(lerp(n, norm(t.flow(p, n)), t.lay ?? 0.6), mul([r() - 0.5, r() - 0.5, r() - 0.5], jit * 1.1)));
    const shade = 1 + (r() - 0.5) * jit, root = t.col ? rgb(t.col[0]) : mul(s.col, 0.55), tip = t.col ? rgb(t.col[1]) : mul(s.col, 1.15), step = L / segs;
    let at = sub(p, mul(n, W * 0.6)), side = norm(cross(dir, Math.abs(n[1]) > 0.9 && Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : n)); let prev: number[] = [];
    for (let k = 0; k <= segs; k++) {
      const h = k / segs, up = norm(cross(side, dir)), cc = mul(lerp(root, tip, h), shade), ao = 0.35 + 0.65 * smooth(0, 0.7, h), aux = [ao, t.glow ?? 0, t.gloss ?? s.gloss, clamp((t.wisp ?? s.wisp) * (0.4 + 0.6 * h))], fl = (t.flap ?? s.flap) * h; const ring: number[] = [];
      if (shape === 'hair') { const w = W * (1 - h) ** 0.8; if (k === segs) ring.push(vertex(m, at, dir, cc, aux, t.slot ?? s.slot, fl, bw)); else for (let e = 0; e < sides; e++) { const g = (e / sides) * 6.2832, o = add(mul(side, Math.cos(g)), mul(up, Math.sin(g))); ring.push(vertex(m, add(at, mul(o, w)), norm(add(o, mul(n, 0.6))), cc, aux, t.slot ?? s.slot, fl, bw)); } }
      else { const w = W * (shape === 'leaf' ? Math.sin(Math.PI * clamp(h * 0.92 + 0.08)) : k === segs ? 0.12 : 0.55 + 0.75 * Math.sin(Math.PI * h * 0.85)), lift = shape === 'feather' ? 0.16 : 0.1; for (const e of [-1, 0, 1]) ring.push(vertex(m, add(add(at, mul(side, w * e)), mul(up, e ? -w * lift : 0)), norm(add(up, mul(side, e * 0.5))), e ? cc : mul(cc, 0.8), aux, t.slot ?? s.slot, fl, bw)); }
      if (prev.length) { if (ring.length === 1) for (let e = 0; e < prev.length; e++) m.idx.push(prev[e], prev[(e + 1) % prev.length], ring[0]); else if (shape === 'hair') for (let e = 0; e < sides; e++) { const g = (e + 1) % sides; m.idx.push(prev[e], prev[g], ring[g], prev[e], ring[g], ring[e]); } else for (let e = 0; e < 2; e++) m.idx.push(prev[e], prev[e + 1], ring[e + 1], prev[e], ring[e + 1], ring[e]); }
      prev = ring; at = add(at, mul(dir, step)); dir = norm(add(dir, [0, -(t.droop ?? 0.2) * (0.6 + h), 0])); side = norm(sub(side, mul(dir, dot(side, dir))));
    }
  }
}

function bakePart(part: Part, bones: string[], seed: number, scale: number): Mesh[] {
  const c = new Clay(part.skin); part.clay(c); const tri = net(c, part.res * scale), m = empty();
  for (const p of tri.v) {
    let q = p; for (let i = 0; i < 3; i++) { const g = c.grad(q, part.res * 0.25), d = c.dist(q); q = sub(q, mul(g, clamp(d, -part.res, part.res) * 0.8)); }
    const n = c.grad(q, part.res * 0.4), s = c.sample(q); let ao = 0;
    for (let i = 1; i <= 5; i++) { const h = 0.012 * i * i + 0.006; ao += (h - c.dist(add(q, mul(n, h)))) / h / 5; }
    vertex(m, q, n, s.col, [clamp(1 - ao * 1.15, 0.06, 1), s.glow, s.gloss, s.wisp], s.slot, s.flap, four(s.w, bones));
  }
  // siatka rozpina się tylko na ściankach o sensownym polu
  for (let i = 0; i < tri.f.length; i += 3) { const [a, b, d] = [tri.f[i], tri.f[i + 1], tri.f[i + 2]]; if (a !== b && b !== d && a !== d) m.idx.push(a, b, d); }
  const out = [m];
  for (const [i, t] of (part.tufts ?? []).entries()) { const h = empty(); grow(h, c, { v: tri.v, f: tri.f }, t, bones, seed + i * 97 + 1); out.push(h); }
  return out;
}

/** Zapis: długość nagłówka, nagłówek JSON, potem bufory jeden za drugim. */
export function bake(s: Sculpt, scale = 1): { bytes: Uint8Array; tris: number; verts: number } {
  const names = s.bones.map(b => b.name), meshes: { name: string; m: Mesh }[] = [];
  s.parts.forEach((p, i) => bakePart(p, names, 1000 + i * 1000, scale).forEach((m, k) => meshes.push({ name: k ? `${p.name}:${k}` : p.name, m })));
  const chunks: Uint8Array[] = [], head: { id: string; bones: Sculpt['bones']; eyes: Sculpt['eyes']; meshes: { name: string; nv: number; ni: number; lo: V3; size: number; wide: boolean }[] } = { id: s.id, bones: s.bones, eyes: s.eyes ?? [], meshes: [] }; let tris = 0, verts = 0;
  const put = (a: ArrayBufferView) => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), n = new Uint8Array(Math.ceil(b.length / 4) * 4); n.set(b); chunks.push(n); };
  for (const { name, m } of meshes) {
    const nv = m.pos.length / 3; if (!nv) continue; const lo: V3 = [1e9, 1e9, 1e9]; let size = 0;
    for (let i = 0; i < m.pos.length; i++) lo[i % 3] = Math.min(lo[i % 3], m.pos[i]); for (let i = 0; i < m.pos.length; i++) size = Math.max(size, m.pos[i] - lo[i % 3]);
    put(Uint16Array.from(m.pos, (x, i) => Math.round(((x - lo[i % 3]) / size) * 65535))); put(Int8Array.from({ length: nv * 4 }, (_, i) => (i % 4 === 3 ? 0 : Math.round(clamp(m.nor[Math.floor(i / 4) * 3 + (i % 4)], -1, 1) * 127))));
    put(Uint8Array.from({ length: nv * 4 }, (_, i) => (i % 4 === 3 ? m.aux2[Math.floor(i / 4) * 2] : Math.round(m.col[Math.floor(i / 4) * 3 + (i % 4)] * 255)))); put(Uint8Array.from(m.aux, x => Math.round(x * 255)));
    put(Uint8Array.from(m.bi)); put(Uint8Array.from(m.bw, x => Math.round(x * 255))); put(Uint8Array.from({ length: nv }, (_, i) => Math.round(m.aux2[i * 2 + 1] * 255)));
    const wide = nv > 65535; put(wide ? Uint32Array.from(m.idx) : Uint16Array.from(m.idx)); head.meshes.push({ name, nv, ni: m.idx.length, lo, size, wide }); tris += m.idx.length / 3; verts += nv;
  }
  const h = new TextEncoder().encode(JSON.stringify(head)), hl = Math.ceil(h.length / 4) * 4, all = new Uint8Array(4 + hl + chunks.reduce((a, b) => a + b.length, 0)); new DataView(all.buffer).setUint32(0, hl, true); all.fill(32, 4, 4 + hl); all.set(h, 4);
  let o = 4 + hl; for (const c of chunks) { all.set(c, o); o += c.length; } return { bytes: all, tris, verts };
}
