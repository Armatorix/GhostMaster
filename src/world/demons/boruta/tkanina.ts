import { Matrix4, Quaternion, Vector3, type Bone, type MeshStandardMaterial, type WebGLProgramParametersWithUniforms } from 'three';
import { restAt } from '../plachta.ts';
import type { DemonRig } from '../base.ts';

/** Łańcuch sukna: kości od zaczepu w dół i kierunek, w którym się rozwiewa (układ modelu). */
interface Pasmo { b: Bone[]; r: Vector3[]; len: number[]; p: Vector3[]; v: Vector3[]; bok: Vector3; grupa: string; sztyw: number; pion: number; noga: boolean; faza: number; on: boolean }
const A = new Vector3(), G = new Vector3(), D = new Vector3(), O = new Vector3(), F = new Vector3(), W = new Vector3(), T = new Vector3(), S = new Vector3(), Qp = new Quaternion(), Qo = new Quaternion(), Qb = new Quaternion(), Qw = new Quaternion(), Qs = new Quaternion(), Ql = new Quaternion(), M = new Matrix4();
/** Prawdziwa bezwładność sukna: węzły żyją w świecie, gonią swoje miejsce w pozie i nie rozciągają się. Kości tylko pokazują, gdzie sukno akurat jest. */
export class Tkanina {
  private l: Pasmo[] = []; /** Podmuch w świecie (m/s²). */ readonly wiatr = new Vector3(); /** Siła rozwiania na boki dla grupy łańcuchów. */ readonly roz: Record<string, number> = {}; /** Kule, z których sukno się zsuwa (kolana). */ readonly kule: { at: Vector3; r: number }[] = []; private readonly d: DemonRig; private readonly rest;
  constructor(d: DemonRig) { this.d = d; this.rest = restAt(d); }
  /** koniec: dokąd sięga ostatnia kość, względem niej. pion: 0 trzyma się ciała, 1 zawsze zwisa. */
  dodaj(grupa: string, names: string[], koniec: [number, number, number], o: { sztyw?: number; pion?: number; noga?: boolean } = {}) {
    const b = names.map(n => this.d.rig.bones[n]), r = b.map((_, i) => (i < b.length - 1 ? this.d.rig.rest[names[i + 1]].clone() : new Vector3(...koniec))), at = this.rest(names[0]); this.l.push({ b, r, len: r.map(q => q.length()), p: b.map(() => new Vector3()), v: b.map(() => new Vector3()), bok: new Vector3(at.x, 0, at.z).normalize(), grupa, sztyw: o.sztyw ?? 60, pion: o.pion ?? 0.6, noga: o.noga ?? false, faza: this.l.length * 1.7, on: false });
  }
  krok(dt: number, t: number, calm = false) {
    const obj = this.d.built.obj; obj.updateWorldMatrix(true, false); obj.matrixWorld.decompose(T, Qo, S); const sc = S.x, n = Math.min(3, Math.ceil(dt / 0.011)), h = n ? Math.min(dt, 0.04) / n : 0;
    for (const c of this.l) {
      const up = c.b[0].parent!; up.updateWorldMatrix(true, false); up.matrixWorld.decompose(T, Qp, S); A.copy(c.b[0].position).applyMatrix4(up.matrixWorld); Qb.copy(Qp).slerp(Qo, c.pion); const N = c.b.length, fresh = !c.on || c.p[0].distanceToSquared(A) > 2.5; D.copy(c.bok).applyQuaternion(Qo); const roz = this.roz[c.grupa] ?? 0;
      if (fresh) { G.copy(A); for (let k = 0; k < N; k++) { G.addScaledVector(O.copy(c.r[k]).applyQuaternion(Qb), sc); c.p[k].copy(G); c.v[k].set(0, 0, 0); } c.on = true; }
      for (let q = 0; q < n; q++) { G.copy(A); W.copy(A); for (let k = 0; k < N; k++) {
        const p = c.p[k], v = c.v[k], e = (k + 1) / N, len = c.len[k] * sc; G.addScaledVector(O.copy(c.r[k]).applyQuaternion(Qb), sc); O.copy(p);
        F.subVectors(G, p).multiplyScalar(c.sztyw / (1 + 0.55 * k)).addScaledVector(v, -5.2).addScaledVector(this.wiatr, e).addScaledVector(D, roz * e * 14); F.y += roz * e * 5; const g = calm ? 0.25 : 0.7; F.x += g * e * Math.sin(t * 1.31 + c.faza); F.z += g * e * Math.sin(t * 1.07 + c.faza * 1.6 + 1);
        v.addScaledVector(F, h); p.addScaledVector(v, h); if (c.noga) for (const s of this.kule) { F.subVectors(p, s.at); const y = Math.abs(F.y) / (s.r * 1.7); if (y >= 1) continue; F.y = 0; const r = s.r * Math.sqrt(1 - y * y), al = F.dot(D), lat = Math.sqrt(Math.max(0, F.lengthSq() - al * al)); if (lat < r) { const brak = Math.sqrt(r * r - lat * lat) - al; if (brak > 0) p.addScaledVector(D, Math.min(brak, 0.05)); } } F.subVectors(p, W); const l = F.length() || 1e-4; p.copy(W).addScaledVector(F, len / l); if (h > 0) v.subVectors(p, O).divideScalar(h).clampLength(0, 9); W.copy(p); } }
      Qw.copy(Qp); W.copy(A); for (let k = 0; k < N; k++) { F.subVectors(c.p[k], W).normalize(); O.copy(c.r[k]).normalize().applyQuaternion(Qb); Qs.setFromUnitVectors(O, F).multiply(Qb); c.b[k].quaternion.copy(Ql.copy(Qw).invert().multiply(Qs)); Qw.copy(Qs); W.copy(c.p[k]); }
    }
  }
}
/** Rzecz wzięta w dłoń: kość `b` wędruje od swojego miejsca (k = 0) do miejsca `off` w układzie kości `hand` (k = 1). */
export function chwyc(b: Bone, hand: Bone, off: Matrix4, k: number) { if (k <= 0.001) return; hand.updateWorldMatrix(true, false); b.parent!.updateWorldMatrix(true, false); M.copy(b.parent!.matrixWorld).invert().multiply(hand.matrixWorld).multiply(off).decompose(T, Qs, S); b.position.lerp(T, k); b.quaternion.slerp(Qs, k); }

/** To samo wciąganie w nić, które ma ciało (spectral.ts), dla własnych materiałów szat i futra. */
export function wciag(m: MeshStandardMaterial) {
  const old = m.onBeforeCompile; m.onBeforeCompile = (s: WebGLProgramParametersWithUniforms, r) => { old.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>\nuniform vec4 sPull;').replace('#include <skinning_vertex>', /* glsl */`#include <skinning_vertex>
    if (sPull.w > .001) { float l_p = smoothstep(0., 1., clamp(sPull.w*1.75 - l_noise(position*2.4 + sSeed)*.55 - l_noise(position*6.5)*.2, 0., 1.)), l_a = l_p*3.4; vec2 l_z = mat2(cos(l_a), sin(l_a), -sin(l_a), cos(l_a)) * transformed.xz * (1. - .86*l_p); transformed = vec3(l_z.x, mix(transformed.y, .95 + (transformed.y - .95)*.45, l_p), l_z.y) + sPull.xyz*l_p; }`); };
}
