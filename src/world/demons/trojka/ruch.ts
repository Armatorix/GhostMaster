import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import type { DemonRig } from '../base.ts';

export const TAU = Math.PI * 2;
/** Miękkie przejście 0→1 między a i b. */
export const ease = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Wzbiera od a do b, trwa do c, opada do d. */
export const swell = (x: number, a: number, b: number, c: number, d: number) => ease(a, b, x) * (1 - ease(c, d, x));
/** Uderzenie w chwili a: skok do 1 i drgające wygaszanie. */
export const thud = (x: number, a: number, decay = 5, freq = 22) => (x < a ? 0 : Math.exp(-(x - a) * decay) * Math.cos((x - a) * freq));
/** Szybki początek, twarde zatrzymanie: ruch narzędzia albo szarpnięcie głowy. */
export const snap = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return 1 - (1 - t) ** 3; };
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Powolny, nieregularny ruch -1..1. */
export const drift = (t: number, seed = 0) => 0.6 * Math.sin(t + seed) + 0.4 * Math.sin(t * 1.73 + seed * 2.1 + 1);

const M = new Matrix4(), T = new Vector3(), P = new Vector3(), D = new Vector3(), E = new Vector3(), W = new Vector3(), R1 = new Vector3(), R2 = new Vector3(), qA = new Quaternion(), qB = new Quaternion(), EU = new Euler();
/** Sięga dłonią do punktu w układzie modelu (metry rzeźby). pole: w którą stronę wypycha łokieć. k: siła 0..1. */
export function reach(d: DemonRig, arm: string, fore: string, hand: string, to: Vector3, k: number, pole: Vector3) {
  if (k <= 0.001) return; const b = d.rig.bones, A = b[arm], F = b[fore], up = A.parent!; up.updateWorldMatrix(true, false); M.copy(up.matrixWorld).invert().multiply(d.built.obj.matrixWorld);
  T.copy(to).applyMatrix4(M).sub(A.position); P.copy(pole).transformDirection(M); const f = d.rig.rest[fore], h = d.rig.rest[hand], a = f.length(), c = h.length(), L = Math.max(Math.abs(a - c) + 0.01, Math.min(a + c - 0.004, T.length()));
  D.copy(T).normalize(); P.addScaledVector(D, -P.dot(D)).normalize(); const cs = (a * a + L * L - c * c) / (2 * a * L), sn = Math.sqrt(Math.max(0, 1 - cs * cs)); E.copy(D).multiplyScalar(cs).addScaledVector(P, sn);
  qA.setFromUnitVectors(R1.copy(f).normalize(), E); W.copy(D).multiplyScalar(L).addScaledVector(E, -a).normalize().applyQuaternion(qB.copy(qA).invert()); A.quaternion.slerp(qA, k); F.quaternion.slerp(qA.setFromUnitVectors(R2.copy(h).normalize(), W), k);
}
/** Ustawia kość w układzie modelu, bez względu na to, co robią rodzice. Zero = tak, jak została wyrzeźbiona (np. łańcuch wisi pionowo). */
export function hold(d: DemonRig, bone: string, x: number, y: number, z: number, k = 1) {
  const b = d.rig.bones[bone], up = b.parent!; up.updateWorldMatrix(true, false); up.matrixWorld.decompose(T, qA, W); d.built.obj.matrixWorld.decompose(T, qB, W); qA.invert().multiply(qB).multiply(qB.setFromEuler(EU.set(x, y, z))); b.quaternion.slerp(qA, k);
}
/** Punkt kości (z przesunięciem) w układzie modelu, czyli w metrach rzeźby. Tam żyją cele dla `reach` i siatki dodane w setup. */
export function local(d: DemonRig, bone: string, out: Vector3, off?: Vector3) { const b = d.rig.bones[bone]; b.updateWorldMatrix(true, false); if (off) out.copy(off); else out.set(0, 0, 0); return d.built.obj.worldToLocal(out.applyMatrix4(b.matrixWorld)); }
const B1 = new Matrix4(), B2 = new Matrix4(), X = new Vector3(), Y = new Vector3(), Z = new Vector3();
const basis = (m: Matrix4, along: Vector3, out: Vector3) => { Y.copy(along).normalize(); Z.copy(out).addScaledVector(Y, -out.dot(Y)).normalize(); X.crossVectors(Y, Z); return m.makeBasis(X, Y, Z); };
/** Obraca dłoń w układzie modelu: kierunek palców i grzbietu z rzeźby (rest) na żądany (want). */
export function face(d: DemonRig, bone: string, restAlong: Vector3, restOut: Vector3, along: Vector3, out: Vector3, k = 1) {
  if (k <= 0.001) return; basis(B1, restAlong, restOut); basis(B2, along, out).multiply(B1.transpose()); const b = d.rig.bones[bone], up = b.parent!; up.updateWorldMatrix(true, false); up.matrixWorld.decompose(T, qA, W); d.built.obj.matrixWorld.decompose(T, qB, W); qA.invert().multiply(qB).multiply(qB.setFromRotationMatrix(B2)); b.quaternion.slerp(qA, k);
}
/** Zdarza się raz, gdy czas od rzucenia mocy mija chwilę `at`. */
export function once(d: DemonRig, key: string, since: number, at: number) { const k = `raz:${key}`, was = (d.bag[k] as number | undefined) ?? 99; d.bag[k] = since; return since >= at && (was < at || was > since); }

const DOWN = new Vector3(0, -1, 0), G = new Vector3();
/** Ciężarek na sznurku: prawdziwe wahadło w świecie, więc lampa buja się od każdego ruchu ręki. */
export class Pendulum {
  readonly p = new Vector3(); readonly v = new Vector3(); readonly dir = new Vector3(0, -1, 0); private on = false; readonly L: number; readonly air: number;
  constructor(L: number, air = 0.7) { this.L = L; this.air = air; }
  /** at: punkt zaczepienia w świecie. push: dodatkowe przyspieszenie (wiatr, podmuch). */
  step(at: Vector3, dt: number, push?: Vector3) {
    if (!this.on || this.p.distanceTo(at) > this.L * 4) { this.p.copy(at); this.p.y -= this.L; this.v.set(0, 0, 0); this.on = true; } const n = Math.min(4, Math.ceil(dt / 0.012)), h = Math.min(dt, 0.05) / Math.max(1, n);
    for (let i = 0; i < n; i++) { this.v.y -= 9.8 * h; if (push) this.v.addScaledVector(push, h); this.v.multiplyScalar(1 - this.air * h); G.copy(this.p); this.p.addScaledVector(this.v, h).sub(at).setLength(this.L).add(at); if (h > 0) this.v.copy(this.p).sub(G).divideScalar(h); } return this.dir.subVectors(this.p, at).normalize();
  }
}
/** Obraca kość tak, żeby to, co w rzeźbie wisi w dół, wisiało w kierunku `dir` (świat). */
export function hang(d: DemonRig, bone: string, dir: Vector3) { const b = d.rig.bones[bone]; b.parent!.updateWorldMatrix(true, false); b.parent!.matrixWorld.decompose(T, qA, W); d.built.obj.matrixWorld.decompose(T, qB, W); qA.invert(); G.copy(dir).applyQuaternion(qB.clone().invert()); b.quaternion.setFromUnitVectors(DOWN, G).premultiply(qB).premultiply(qA); }

/** Jak `hold`, ale z gotowym obrotem w układzie modelu. */
export function holdQ(d: DemonRig, bone: string, q: Quaternion) { const b = d.rig.bones[bone], up = b.parent!; up.updateWorldMatrix(true, false); up.matrixWorld.decompose(T, qA, W); d.built.obj.matrixWorld.decompose(T, qB, W); b.quaternion.copy(qA.invert().multiply(qB).multiply(q)); }
/** Obrót kości w układzie modelu. */
export function turnOf(d: DemonRig, bone: string, out: Quaternion) { const b = d.rig.bones[bone]; b.updateWorldMatrix(true, false); b.matrixWorld.decompose(T, out, W); d.built.obj.matrixWorld.decompose(T, qB, W); return out.premultiply(qB.invert()); }
