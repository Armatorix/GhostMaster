import { BufferAttribute, BufferGeometry, CanvasTexture, Mesh, Quaternion, SRGBColorSpace, Vector3, type Bone, type Object3D } from 'three';
import { mat, type Cell } from '../cell.ts';
import { hashStr } from '../units.ts';
import type { Mebel } from './home-kit.ts';
import type { Chwila } from './wet-kit.ts';

export type V3 = [number, number, number];
export type V2 = [number, number];
/** Ograniczony ruch: szybkie szarpnięcia maleją, powolne zostają. */
export const DRGAWKI = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.3 : 1;
/** Stage liczy ziarno z mapy, pokoju i numeru mebla, więc po ziarnie poznajemy miejsce i dajemy inną ozdobę. Numer mebla w pokoju `idMapy + idPokoju` albo -1. */
export const numerW = (seed: number, gdzie: string) => { for (let i = 0; i < 9; i++) if (hashStr(gdzie + i) === seed) return i; return -1; };
export const wPokoju = (seed: number, ...gdzie: string[]) => gdzie.some(g => numerW(seed, g) >= 0);

/** Pozycje spoczynkowe kości z Mebla (po build): kość przesuwamy względem domu. */
export function domy(k: Mebel) { const d: Record<string, Vector3> = {}; for (const n of Object.keys(k.b)) d[n] = k.b[n].position.clone(); return d; }
export const przesun = (b: Bone, d: Vector3, x = 0, y = 0, z = 0) => { b.position.set(d.x + x, d.y + y, d.z + z); return b; };

/**
 * Kto stoi najbliżej. Mebel nie zna symulacji, ale ludzie są jego sąsiadami w scenie: poznajemy ich po kości uda.
 * `x`, `y`, `z` to twarz tej osoby w układzie mebla, `jest` 0..1 narasta i gaśnie płynnie.
 */
export class Gosc {
  readonly at = new Vector3(0, 1.6, 3); jest = 0; private ludzie: Object3D[] | null = null; private p = new Vector3(); private obj: Object3D;
  constructor(obj: Object3D) { this.obj = obj; }
  krok(dt: number) {
    const o = this.obj; if (!this.ludzie) { if (!o.parent) return this; this.ludzie = o.parent.children.filter(c => c !== o && !!c.getObjectByName('udoL')); }
    let best = 1e9, kto: Object3D | null = null; for (const l of this.ludzie) { if (!l.visible) continue; const dx = l.position.x - o.position.x, dy = l.position.y - o.position.y; if (dy > 1.2 || dy < -2.2) continue; const d = Math.abs(dx); if (d < 6.5 && d < best) { best = d; kto = l; } }
    this.jest += ((kto ? 1 : 0) - this.jest) * (1 - Math.exp(-3 * dt)); if (kto) { this.p.copy(kto.position).sub(o.position); this.p.y += 1.62; this.at.lerp(this.p, 1 - Math.exp(-7 * dt)); } return this;
  }
}

/** Własne malowidło na dowolnej siatce z UV. Rysunek jest w metrach: x od środka, y w górę od zera. */
export function malowidlo(cell: Cell, g: BufferGeometry, klucz: string, w: number, h: number, gest: number, rysuj: (c: CanvasRenderingContext2D) => void, o: { rough?: number; grime?: number } = {}) {
  let t = plotna.get(klucz); if (!t) { const e = document.createElement('canvas'); e.width = Math.round(w * gest); e.height = Math.round(h * gest); const c = e.getContext('2d')!; c.setTransform(e.width / w, 0, 0, -e.height / h, e.width / 2, e.height); rysuj(c); t = new CanvasTexture(e); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; plotna.set(klucz, t); }
  const m = new Mesh(g, mat(cell, { map: t, rough: o.rough ?? 0.5, grime: o.grime ?? 0.5 })); m.receiveShadow = true; return m;
}
const plotna = new Map<string, CanvasTexture>();

/** Płat z funkcji, który można odkształcać co klatkę bez tworzenia obiektów. Normalne liczą się z sąsiadów. */
export class Plat {
  readonly g = new BufferGeometry(); private nu: number; private nv: number; private pos: Float32Array; private nor: Float32Array;
  constructor(us: number[], vs: number[], uv: (u: number, v: number) => V2) {
    this.nu = us.length; this.nv = vs.length; const n = this.nu * this.nv, t = new Float32Array(n * 2), ix: number[] = []; this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3);
    vs.forEach((v, j) => us.forEach((u, i) => { const q = uv(u, v), a = j * this.nu + i; t[a * 2] = q[0]; t[a * 2 + 1] = q[1]; if (i < this.nu - 1 && j < this.nv - 1) ix.push(a, a + 1, a + this.nu + 1, a, a + this.nu + 1, a + this.nu); }));
    this.g.setAttribute('position', new BufferAttribute(this.pos, 3)); this.g.setAttribute('normal', new BufferAttribute(this.nor, 3)); this.g.setAttribute('uv', new BufferAttribute(t, 2)); this.g.setIndex(ix);
  }
  /** f wpisuje punkt (i, j) do tablicy od miejsca o. */
  ugnij(f: (i: number, j: number, p: Float32Array, o: number) => void) {
    const { nu, nv, pos: p, nor: n } = this; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) f(i, j, p, (j * nu + i) * 3);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const o = (j * nu + i) * 3, l = (j * nu + Math.max(0, i - 1)) * 3, r = (j * nu + Math.min(nu - 1, i + 1)) * 3, d = (Math.max(0, j - 1) * nu + i) * 3, u = (Math.min(nv - 1, j + 1) * nu + i) * 3, ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[u] - p[d], by = p[u + 1] - p[d + 1], bz = p[u + 2] - p[d + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, q = Math.hypot(x, y, z) || 1; n[o] = x / q; n[o + 1] = y / q; n[o + 2] = z / q; }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}

/** Wahadło z prawdziwą bezwładnością. `pchnij` dodaje energii zgodnie z ruchem, więc rozkołysuje się i gaśnie jak ciężka rzecz. */
export class Wahadlo {
  a = 0; v = 0; private g: number; private tar: number; constructor(okres = 2, tarcie = 0.5) { this.g = (6.2832 / okres) ** 2; this.tar = tarcie; }
  krok(dt: number, pchnij = 0, granica = 9) { const n = 2; for (let i = 0; i < n; i++) { const h = dt / n; this.v += (-this.g * Math.sin(this.a) - this.v * this.tar + pchnij * (this.v >= 0 ? 1 : -1)) * h; this.a += this.v * h; if (Math.abs(this.a) > granica) { this.a = Math.sign(this.a) * granica; this.v *= -0.45; } } return this.a; }
}

/** Zegarek ognia dla mebli z drewna (Mebel nie ma Chwili). */
export const chwila = (): Chwila => ({ t: 0, dt: 0, k: 0, c: 0, u: 99 });
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

const GORA = new Vector3(0, 1, 0), Q = new Quaternion(), D = new Vector3();
/** Obrót w stopniach, który kładzie bryłę rosnącą w +Y wzdłuż kierunku d. */
export function kierunek(d: V3): V3 { Q.setFromUnitVectors(GORA, D.set(...d).normalize()); const { x, y, z, w } = Q, k = 180 / Math.PI; return [Math.atan2(-2 * (y * z - w * x), 1 - 2 * (x * x + y * y)) * k, Math.asin(Math.max(-1, Math.min(1, 2 * (x * z + w * y)))) * k, Math.atan2(-2 * (x * y - w * z), 1 - 2 * (y * y + z * z)) * k]; }
