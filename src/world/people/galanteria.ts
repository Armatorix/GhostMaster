import { BoxGeometry, BufferAttribute, BufferGeometry, ConeGeometry, Matrix4, Vector3 } from 'three';
import type { Bryla, Kosci, Skladacz, V } from './skladacz.ts';

/** Punkt na tkaninie: miejsce, normalna i wagi kości. Dodatek przyszyty w takim punkcie gnie się razem z materiałem. */
export interface Punkt { p: V; n: V; bi: number[]; bw: number[] }
/** Promień: skąd i dokąd szukać tkaniny. */
export type Promien = [V, V];
export interface Tasma extends Bryla {
  /** Ile odcinków wzdłuż i położenia kolumn w poprzek (-1..1). */ n: number; kol?: number[];
  /** Grubość nad tkaniną i największa odległość trafienia. */ gr?: number; max?: number;
  /** Czy promień może trafić w rękaw. */ rece?: boolean; /** Tylko jedna strona ciała. */ strona?: number;
  /** Tkany wzór: barwa pola (wiersz, kolumna); pola nie zlewają się ze sobą. */ barwa?: (i: number, k: number) => string | null;
}
const E1 = new Vector3(), E2 = new Vector3(), E3 = new Vector3(), M = new Matrix4();
const jedn = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Przyszywa paski, guziki, klamry i frędzle do gotowej tkaniny. Ostre krawędzie tam, gdzie siatka rzeźby jest za gruba, i ani bajta w plikach. */
export class Krawiec {
  readonly S: Skladacz; private bones: Kosci; private tr: Float32Array; private vi: Uint32Array; private zr: { g: BufferGeometry; i: number }[] = []; private reka: Uint8Array;
  constructor(S: Skladacz, bones: Kosci, geo: BufferGeometry[]) {
    this.S = S; this.bones = bones; const n = geo.reduce((a, g) => a + g.index!.count / 3, 0), reczne = new Set(bones.map((b, i) => (/^(ramie|przed)/.test(b.name) ? i : -1))); this.tr = new Float32Array(n * 9); this.vi = new Uint32Array(n * 3); this.reka = new Uint8Array(n); let t = 0;
    geo.forEach((g, gi) => { const P = g.attributes.position.array, I = g.index!.array, bi = g.attributes.skinIndex.array, bw = g.attributes.skinWeight.array; for (let q = 0; q < I.length; q += 3, t++) { const a = I[q] * 3, b = I[q + 1] * 3, c = I[q + 2] * 3; for (let k = 0; k < 3; k++) { this.tr[t * 9 + k] = P[a + k]; this.tr[t * 9 + 3 + k] = P[b + k] - P[a + k]; this.tr[t * 9 + 6 + k] = P[c + k] - P[a + k]; this.vi[t * 3 + k] = I[q + k]; } let r = 0; for (let k = 0; k < 3; k++) for (let e = 0; e < 4; e++) if (reczne.has(bi[I[q + k] * 4 + e])) r += bw[I[q + k] * 4 + e]; this.reka[t] = r > 383 ? 1 : 0; this.zr[t] = { g, i: gi }; } });
  }
  /** Najdalsze trafienie w tkaninę na odcinku o długości `max`. strona: 1 albo -1, gdy liczy się tylko jedna połowa ciała. */
  traf(o: V, d0: V, max = 0.4, rece = true, strona = 0): Punkt | null {
    const d = jedn(d0), T = this.tr; let naj = -1, bt = -1, bu = 0, bv = 0;
    for (let t = 0, q = 0; t < this.reka.length; t++, q += 9) {
      if (!rece && this.reka[t]) continue; const e1x = T[q + 3], e1y = T[q + 4], e1z = T[q + 5], e2x = T[q + 6], e2y = T[q + 7], e2z = T[q + 8], hx = d[1] * e2z - d[2] * e2y, hy = d[2] * e2x - d[0] * e2z, hz = d[0] * e2y - d[1] * e2x, a = e1x * hx + e1y * hy + e1z * hz; if (a > -1e-10 && a < 1e-10) continue;
      const f = 1 / a, sx = o[0] - T[q], sy = o[1] - T[q + 1], sz = o[2] - T[q + 2], u = f * (sx * hx + sy * hy + sz * hz); if (u < -1e-4 || u > 1.0001) continue; const kx = sy * e1z - sz * e1y, ky = sz * e1x - sx * e1z, kz = sx * e1y - sy * e1x, v = f * (d[0] * kx + d[1] * ky + d[2] * kz); if (v < -1e-4 || u + v > 1.0001) continue; const w = f * (e2x * kx + e2y * ky + e2z * kz); if (w > bt && w > 0 && w <= max && (!strona || (o[0] + d[0] * w) * strona > 0.002)) { bt = w; naj = t; bu = u; bv = v; }
    }
    if (naj < 0) return null; const g = this.zr[naj].g, N = g.attributes.normal.array, I = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, w3 = [1 - bu - bv, bu, bv], n: V = [0, 0, 0], wagi = new Map<number, number>();
    for (let k = 0; k < 3; k++) { const i = this.vi[naj * 3 + k]; for (let e = 0; e < 3; e++) n[e] += N[i * 3 + e] * w3[k]; for (let e = 0; e < 4; e++) { const x = W[i * 4 + e] * w3[k]; if (x > 0.5) wagi.set(I[i * 4 + e], (wagi.get(I[i * 4 + e]) ?? 0) + x); } }
    const s = [...wagi].sort((a, b) => b[1] - a[1]).slice(0, 4), suma = s.reduce((a, b) => a + b[1], 0) || 1; while (s.length < 4) s.push([0, 0]); return { p: [o[0] + d[0] * bt, o[1] + d[1] * bt, o[2] + d[2] * bt], n: jedn(n), bi: s.map(x => x[0]), bw: s.map(x => (x[1] / suma) * 255) };
  }
  /** Taśma na tkaninie: `prom(t, u)` daje promień dla miejsca t (0..1 wzdłuż) i u (-1..1 w poprzek). Brzegi są podwinięte. */
  tasma(prom: (t: number, u: number) => Promien, o: Tasma) {
    const kol = o.kol ?? [-0.88, 0.88], us = [-1, ...kol, 1], gr = o.gr ?? 0.004, siatka: (Punkt | null)[][] = [];
    for (let i = 0; i <= o.n; i++) siatka.push(us.map((u, k) => { const [a, d] = prom(i / o.n, u), P = this.traf(a, d, o.max, o.rece ?? true, o.strona); if (!P) return null; const h = k === 0 || k === us.length - 1 ? -0.005 : gr; return { ...P, p: [P.p[0] + P.n[0] * h, P.p[1] + P.n[1] * h, P.p[2] + P.n[2] * h] as V }; }));
    return this.zszyj(siatka, o);
  }
  /** Siatka punktów zamieniona na tkaninę. */
  zszyj(siatka: (Punkt | null)[][], o: Bryla & Pick<Tasma, 'barwa'>) {
    const pos: number[] = [], bi: number[] = [], bw: number[] = [], idx: number[] = [], daj = (P: Punkt) => { pos.push(...P.p); bi.push(...P.bi); bw.push(...P.bw); return pos.length / 3 - 1; }; let odwr: boolean | null = null; const nr = siatka.map(w => w.map(P => (P ? daj(P) : -1))), barwy: (string | undefined)[] = [], pola: number[] = [];
    for (let i = 0; i + 1 < siatka.length; i++) for (let k = 0; k + 1 < siatka[i].length; k++) {
      const a = siatka[i][k], b = siatka[i][k + 1], c = siatka[i + 1][k], d = siatka[i + 1][k + 1]; if (!a || !b || !c || !d) continue; if (Math.hypot(a.p[0] - c.p[0], a.p[1] - c.p[1], a.p[2] - c.p[2]) > 0.16) continue;
      if (odwr === null) { E1.set(b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]); E2.set(c.p[0] - a.p[0], c.p[1] - a.p[1], c.p[2] - a.p[2]); E3.crossVectors(E1, E2); if (E3.length() > 1e-9) odwr = E3.x * a.n[0] + E3.y * a.n[1] + E3.z * a.n[2] < 0; }
      if (o.barwa) { const f = o.barwa(i, k); if (f === null) continue; barwy.push(f); } const q = [nr[i][k], nr[i][k + 1], nr[i + 1][k], nr[i + 1][k + 1]]; pola.push(...q); odwr ? idx.push(q[0], q[2], q[1], q[1], q[2], q[3]) : idx.push(q[0], q[1], q[2], q[1], q[3], q[2]);
    }
    if (!idx.length) return this; const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); if (!o.barwa) { this.S.zWagami(g, bi, bw, this.bones, o); return this; }
    // pola wzoru nie dzielą wierzchołków, ale normalne biorą ze wspólnej siatki, żeby tkanina była gładka
    const P = g.attributes.position.array, N = g.attributes.normal.array, h = new BufferGeometry(), p2: number[] = [], n2: number[] = [], bi2: number[] = [], bw2: number[] = [], ix: number[] = []; pola.forEach(v => { for (let e = 0; e < 3; e++) { p2.push(P[v * 3 + e]); n2.push(N[v * 3 + e]); } for (let e = 0; e < 4; e++) { bi2.push(bi[v * 4 + e]); bw2.push(bw[v * 4 + e]); } }); for (let i = 0; i < pola.length; i += 4) odwr ? ix.push(i, i + 2, i + 1, i + 1, i + 2, i + 3) : ix.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
    g.dispose(); h.setAttribute('position', new BufferAttribute(new Float32Array(p2), 3)); h.setAttribute('normal', new BufferAttribute(new Float32Array(n2), 3)); h.setIndex(ix); this.S.zWagami(h, bi2, bw2, this.bones, o, pola.map((_, i) => barwy[i >> 2])); return this;
  }
  /** Sztywna bryła przyszyta w punkcie: +Z wzdłuż normalnej, +Y jak najbliżej `gora`. */
  przyszyj(P: Punkt | null, g: BufferGeometry, o: Bryla & { gora?: V; ponad?: number; kat?: number } = {}) {
    if (!P) return this; const z = E3.set(...P.n).normalize(), y = E2.set(...(o.gora ?? [0, 1, 0] as V)); y.addScaledVector(z, -y.dot(z)); if (y.lengthSq() < 1e-6) y.set(0, 0, 1).addScaledVector(z, -z.z); y.normalize(); const x = E1.crossVectors(y, z); if (o.kat) { const c = Math.cos(o.kat), s = Math.sin(o.kat), nx = x.clone().multiplyScalar(c).addScaledVector(y, s); y.multiplyScalar(c).addScaledVector(x, -s); x.copy(nx); }
    M.makeBasis(x, y, z); const h = o.ponad ?? 0; M.setPosition(P.p[0] + P.n[0] * h, P.p[1] + P.n[1] * h, P.p[2] + P.n[2] * h); g.applyMatrix4(M); const nv = g.attributes.position.count, bi: number[] = [], bw: number[] = []; for (let i = 0; i < nv; i++) { bi.push(...P.bi); bw.push(...P.bw); } this.S.zWagami(g, bi, bw, this.bones, o); return this;
  }
  /** Wypukły guzik. */
  guzik(P: Punkt | null, r: number, o: Bryla = {}) { return this.przyszyj(P, kopulka(r, r * 0.55, r > 0.009 ? 8 : 6), { gloss: 0.75, ...o }); }
  /** Prosta blaszka, klamra, naszywka. */
  plytka(P: Punkt | null, w: number, h: number, gr: number, o: Bryla & { gora?: V; ponad?: number; kat?: number } = {}) { return this.przyszyj(P, new BoxGeometry(w, h, gr), { ponad: gr * 0.4, ...o }); }
  /** Klamra: ramka i język. */
  klamra(P: Punkt | null, w: number, h: number, o: Bryla & { gora?: V } = {}) { const g = h * 0.17; for (const [x, y, a, b] of [[0, h / 2, w, g], [0, -h / 2, w, g], [w / 2, 0, g, h + g], [-w / 2, 0, g, h + g], [w * 0.12, 0, w * 0.76, g * 0.8]]) { const q = new BoxGeometry(a, b, 0.007); q.translate(x, y, 0); this.przyszyj(P, q, { ponad: 0.007, gloss: 0.8, ...o }); } return this; }
  /** Frędzle: rząd zwężonych nitek zwisających z podanych punktów. */
  fredzle(pts: (Punkt | null)[], dl: number, r: number, o: Bryla & { falowanie?: number; odch?: number } = {}) { for (const [i, P] of pts.entries()) { if (!P) continue; const l = dl * (0.88 + 0.24 * (((i * 7919) % 17) / 17)), g = new ConeGeometry(r, l, 4, 1, true); g.rotateX(Math.PI); g.translate(0, -l / 2, 0); const v = g.attributes.position as BufferAttribute; for (let k = 0; k < v.count; k++) if (v.getY(k) < -l * 0.5) { v.setX(k, v.getX(k) + Math.sin(i * 2.3) * l * 0.1); } const h = o.odch ?? 0.005; g.translate(P.p[0] + P.n[0] * h, P.p[1], P.p[2] + P.n[2] * h); const bi: number[] = [], bw: number[] = []; for (let k = 0; k < v.count; k++) { bi.push(...P.bi); bw.push(...P.bw); } this.S.zWagami(g, bi, bw, this.bones, { gloss: 0.2, ...o, flap: o.falowanie ?? 0.2 }); } return this; }
}
/** Niska kopułka podstawą do -Z. */
export function kopulka(r: number, h: number, boki = 9): BufferGeometry {
  const pos: number[] = [], nor: number[] = [], idx: number[] = []; for (const [k, z, nz] of [[1, -0.001, 0.2], [0.86, h * 0.72, 0.62]] as const) for (let i = 0; i < boki; i++) { const a = (i / boki) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = Math.sqrt(1 - nz * nz); pos.push(c * r * k, s * r * k, z); nor.push(c * q, s * q, nz); } pos.push(0, 0, h); nor.push(0, 0, 1);
  for (let i = 0; i < boki; i++) { const a = i, b = (i + 1) % boki; idx.push(a, b, a + boki, b, b + boki, a + boki, boki + a, boki + b, 2 * boki); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx); return g;
}
