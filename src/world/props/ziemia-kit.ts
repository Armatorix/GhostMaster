import { BufferAttribute, BufferGeometry, Euler, Matrix4, Quaternion, SkinnedMesh, Sphere, Vector3, type Group, type Object3D } from 'three';
import type { Cell } from '../cell.ts';
import { maluj, tabliczka, type Napis } from '../napis.ts';
import { Mebel } from './home-kit.ts';
import { Warsztat } from './wet-kit.ts';

export type P3 = [number, number, number];
export type P2 = [number, number];
const RAD = Math.PI / 180;

/** Szkielet złożonego mebla. Obrazy i napisy przypinają się do tych samych kości, więc jadą z ruchomymi częściami bez dodatkowych wywołań. */
export const szkielet = (obj: Group) => obj.children.find((o): o is SkinnedMesh => o instanceof SkinnedMesh)!.skeleton;
/** Siatka przypięta do szkieletu mebla; `kosci` to nazwa kości każdego wierzchołka. */
export function przypnij(obj: Group, g: BufferGeometry, m: SkinnedMesh['material'], kosci: string[], r = 2.2) {
  const sk = szkielet(obj), nr = new Map(sk.bones.map((b, i) => [b.name, i])), n = kosci.length, si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4); kosci.forEach((k, i) => { si[i * 4] = nr.get(k) ?? 0; sw[i * 4] = 255; }); g.setAttribute('skinIndex', new BufferAttribute(si, 4)); g.setAttribute('skinWeight', new BufferAttribute(sw, 4, true));
  const s = new SkinnedMesh(g, m); s.boundingSphere = new Sphere(new Vector3(0, 1, 0.5), r); s.bind(sk, new Matrix4()); s.receiveShadow = true; obj.add(s); return s;
}

export interface Plakietka { n: Napis; at: P3; /** Obrót w stopniach. */ rot?: P3; /** Część mebla, z którą jedzie napis. */ na?: string }
/** Wiele tabliczek w jednym wywołaniu: napisy trafiają do wspólnej tekstury. `gest` zagęszcza piksele ponad zwykłe 256 na metr. Wołać po `build()`. */
export function plakietki(cell: Cell, obj: Group, klucz: string, l: Plakietka[], o: { gest?: number; glow?: number; grime?: number } = {}) {
  const q = 0.01, szer = Math.max(...l.map(p => p.n.w), Math.sqrt(l.reduce((s, p) => s + p.n.w * p.n.h, 0)) * 1.25), gest = o.gest ?? 2; let x = 0, y = 0, rz = 0, W = 0;
  const m = l.map(({ n }) => { if (x && x + n.w > szer) { x = 0; y += rz + q; rz = 0; } const r: P2 = [x, y]; x += n.w + q; W = Math.max(W, x - q); rz = Math.max(rz, n.h); return r; }), H = y + rz;
  const wzor = tabliczka(cell, { w: W * gest, h: H * gest, bg: '#12100e', rysuj: (c, PW, PH) => l.forEach(({ n }, i) => { c.save(); c.translate((m[i][0] / W) * PW, (m[i][1] / H) * PH); maluj(c, (n.w / W) * PW, (n.h / H) * PH, n); c.restore(); }) }, { klucz: `ziemia:${klucz}:${l.map(p => p.n.txt?.join('/')).join('|')}`, glow: o.glow, grime: o.grime });
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], ix: number[] = [], na: string[] = [], M = new Matrix4(), v = new Vector3(), e = 0.004;
  l.forEach(({ n, at, rot = [0, 0, 0], na: kosc = '' }, i) => { M.compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(rot[0] * RAD, rot[1] * RAD, rot[2] * RAD)), new Vector3(1, 1, 1)); const b = pos.length / 3; for (const [a, d] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { v.set((a - 0.5) * n.w, (d - 0.5) * n.h, 0).applyMatrix4(M); pos.push(v.x, v.y, v.z); v.set(0, 0, 1).transformDirection(M); nor.push(v.x, v.y, v.z); uv.push((m[i][0] + n.w * (a ? 1 - e : e)) / W, 1 - (m[i][1] + n.h * (d ? e : 1 - e)) / H); na.push(kosc); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix); wzor.geometry.dispose(); return przypnij(obj, g, wzor.material, na);
}

/** Wierzchołek między dwiema kośćmi: pierwsza, druga, udział drugiej. */
export type Zszycie = (p: Vector3) => [string, string, number];
/** Rozkłada bryły zbudowane na części-znaczniku między prawdziwe kości, żeby zginały się gładko. Wołać po `build()`. */
export function zszyj(obj: Group, reguly: Record<string, Zszycie>) {
  const p = new Vector3(); for (const m of obj.children) { if (!(m instanceof SkinnedMesh)) continue; const nr = new Map(m.skeleton.bones.map((b, i) => [b.name, i])), si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, P = m.geometry.attributes.position, r = new Map(Object.entries(reguly).map(([n, f]) => [nr.get(n), f]));
    for (let i = 0; i < si.count; i++) { const f = r.get(si.getX(i)); if (!f) continue; const [a, b, w] = f(p.fromBufferAttribute(P, i)); si.setXYZW(i, nr.get(a) ?? 0, nr.get(b) ?? 0, 0, 0); sw.setXYZW(i, 1 - w, w, 0, 0); } }
}
/** Część z osią: tyle wspólnego mają oba warsztaty. */
interface Czesci { part(name?: string, pivot?: P3, rodzic?: string): unknown }
/** Łańcuch kości `n0…nN` wzdłuż łamanej. Każda jest dzieckiem poprzedniej, zagięcie rozchodzi się na pół ogniwa w obie strony. */
export function lancuch(k: Czesci, n: string, pts: P3[], rodzic = ''): Zszycie {
  pts.forEach((p, i) => k.part(`${n}${i}`, p, i ? `${n}${i - 1}` : rodzic)); const A = pts.map(p => new Vector3(...p)), d = new Vector3(), q = new Vector3(), last = pts.length - 1;
  return p => { let best = 1e9, s = 0; for (let i = 0; i < last; i++) { d.subVectors(A[i + 1], A[i]); const u = q.subVectors(p, A[i]).dot(d) / d.lengthSq(), f = Math.max(i ? 0 : -0.5, Math.min(i === last - 1 ? 1.5 : 1, u)), e = q.addScaledVector(d, -f).lengthSq(); if (e < best) { best = e; s = i + f; } } const i = Math.floor(s + 0.5), w = s + 0.5 - i, a = Math.max(0, i - 1), b = Math.min(last, i); return [`${n}${a}`, `${n}${Math.max(0, b)}`, Math.min(1, w)]; };
}

/** Kto stoi najbliżej w tym samym pokoju. Mebel zna jego głowę we własnych współrzędnych i dogania ją z bezwładnością; gdy nikogo nie ma, wzrok błądzi. */
export class Wzrok {
  readonly cel = new Vector3(0, 1.5, 2.8); /** 0..1: czy naprawdę kogoś widzi. */ jest = 0; private obj: Group; private cell: Cell; private ludzie: { o: Object3D; g: Object3D }[] | null = null; private p = new Vector3(); private q = new Vector3(); private tempo: number;
  constructor(obj: Group, cell: Cell, tempo = 3) { this.obj = obj; this.cell = cell; this.tempo = tempo; }
  krok(t: number, dt: number) {
    if (!this.ludzie && this.obj.parent) this.ludzie = this.obj.parent.children.flatMap(o => { const g = o === this.obj ? undefined : o.getObjectByName('glowa'); return g ? [{ o, g }] : []; });
    const { p, q } = this, lo = this.cell.u.lLo.value, hi = this.cell.u.lHi.value; let best = 1e9; q.set(1.5 * Math.sin(t * 0.37), 1.45 + 0.25 * Math.sin(t * 0.53), 2.7);
    for (const l of this.ludzie ?? []) { if (!l.o.visible) continue; p.setFromMatrixPosition(l.g.matrixWorld); if (p.x < lo.x || p.x > hi.x || p.y < lo.y || p.y > hi.y + 0.3) continue; p.sub(this.obj.position); const d = p.lengthSq(); if (d < best) { best = d; q.copy(p); } }
    const f = 1 - Math.exp(-this.tempo * dt); this.cel.lerp(q, f); this.jest += ((best < 1e9 ? 1 : 0) - this.jest) * f; return this.cel;
  }
}
/** Środek pokoju względem mebla: −1 na lewo, 1 na prawo. Mebel ustawia się przodem do ludzi, a nie do ściany. */
export const strona = (obj: Group, cell: Cell) => { const lo = cell.u.lLo.value.x, hi = cell.u.lHi.value.x; return lo < -900 ? 1 : (lo + hi) / 2 >= obj.position.x ? 1 : -1; };

/** Kulka za osiem trójkątów: ośmiościan z normalnymi kuli. Guzik, koralik, okruch styropianu. */
export function kulka(r: number) { const g = new BufferGeometry(), p = [r, 0, 0, -r, 0, 0, 0, r, 0, 0, -r, 0, 0, 0, r, 0, 0, -r]; g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(p.map(v => v / r)), 3)); g.setIndex([0, 2, 4, 2, 1, 4, 1, 3, 4, 3, 0, 4, 2, 0, 5, 1, 2, 5, 3, 1, 5, 0, 3, 5]); return g; }
const gest = (n: number, q: number, min: number) => Math.max(min, Math.round(n * q));
/** Warsztat z jednym pokrętłem gęstości: krągłości dostają `q` zwykłej liczby boków, a toczone bryły nie mają fazowanych krawędzi. */
export class Oszczedny extends Warsztat {
  private q: number; constructor(cell: Cell, seed: number, q: number) { super(cell, seed); this.q = q; }
  override cyl(...[a, b, h, x, y, z, c, o = {}]: Parameters<Warsztat['cyl']>) { return super.cyl(a, b, h, x, y, z, c, { ...o, sides: gest(o.sides ?? 14, this.q, 5) }); }
  override ball(...[r, x, y, z, c, o = {}]: Parameters<Warsztat['ball']>) { return super.ball(r, x, y, z, c, { ...o, gladko: gest(o.gladko ?? 10, this.q, 5) }); }
  override ring(...[R, r, x, y, z, c, o = {}]: Parameters<Warsztat['ring']>) { return super.ring(R, r, x, y, z, c, { ...o, sides: gest(o.sides ?? 6, this.q, 4), segs: gest(o.segs ?? 20, this.q, 6) }); }
  override lathe(...[p, x, y, z, c, o = {}]: Parameters<Warsztat['lathe']>) { return super.lathe(p, x, y, z, c, { faza: 0, ...o, sides: gest(o.sides ?? 20, this.q, 7) }); }
  override tube(...[p, r, c, o = {}]: Parameters<Warsztat['tube']>) { return super.tube(p, r, c, { ...o, segs: gest(o.segs ?? p.length * 3, this.q, 3), sides: gest(o.sides ?? 6, this.q, 4) }); }
}
/** To samo pokrętło dla mebli z `home-kit`. */
export class OszczednyMebel extends Mebel {
  private q: number; constructor(cell: Cell, seed: number, q: number) { super(cell, seed); this.q = q; }
  override cyl(...[a, b, h, x, y, z, c, o = {}]: Parameters<Mebel['cyl']>) { return super.cyl(a, b, h, x, y, z, c, { ...o, sides: gest(o.sides ?? 10, this.q, 4) }); }
  override ball(...[r, x, y, z, c, o = {}]: Parameters<Mebel['ball']>) { return super.ball(r, x, y, z, c, { ...o, sides: gest(o.sides ?? 8, this.q, 4) }); }
  override ring(...[R, r, x, y, z, c, o = {}]: Parameters<Mebel['ring']>) { return super.ring(R, r, x, y, z, c, { ...o, segs: gest(o.segs ?? 14, this.q, 6) }); }
  override lathe(...[p, x, y, z, c, o = {}]: Parameters<Mebel['lathe']>) { return super.lathe(p, x, y, z, c, { ...o, sides: gest(o.sides ?? 10, this.q, 6) }); }
  override tube(...[p, r, c, o = {}]: Parameters<Mebel['tube']>) { return super.tube(p, r, c, { ...o, segs: gest(o.segs ?? p.length * 3, this.q, 3), sides: gest(o.sides ?? 5, this.q, 3) }); }
  override blob(...[w, h, d, x, y, z, c, o = {}]: Parameters<Mebel['blob']>) { return super.blob(w, h, d, x, y, z, c, { ...o, nu: gest(o.nu ?? 12, this.q, 6), nv: gest(o.nv ?? 8, this.q, 4) }); }
  override box(...[w, h, d, x, y, z, c, o = {}]: Parameters<Mebel['box']>) { return super.box(w, h, d, x, y, z, c, Math.min(w, h, d) < 0.03 || Math.max(w, h, d) < 0.12 ? { ...o, round: 0 } : o); }
}
