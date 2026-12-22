import { Euler, Matrix4, Quaternion, Vector3, type Bone } from 'three';
import type { Lalka } from './budowa.ts';
import { kl, type Poza } from './poza.ts';

const A = new Vector3(), B = new Vector3(), C = new Vector3(), D = new Vector3(), E = new Vector3(), H = new Vector3(), T = new Vector3(), N = new Vector3(), K = new Vector3(), Q = new Quaternion(), Q2 = new Quaternion(), QE = new Quaternion(), EU = new Euler(), M1 = new Matrix4(), M2 = new Matrix4(), X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0);
/** Obrót przenoszący parę kierunków (d0, b0) na (d1, b1); b tylko wskazuje stronę. */
function para(out: Quaternion, d0: Vector3, b0: Vector3, d1: Vector3, b1: Vector3) {
  const z0 = A.crossVectors(d0, b0).normalize(), y0 = B.crossVectors(z0, d0).normalize(); M1.makeBasis(d0, y0, z0); const z1 = C.crossVectors(d1, b1).normalize(), y1 = D.crossVectors(z1, d1).normalize(); M2.makeBasis(d1, y1, z1); return out.setFromRotationMatrix(M2.multiply(M1.transpose()));
}
interface Strona { s: 1 | -1; bark: Bone; ramie: Bone; przed: Bone; dlon: Bone; palce: Bone; palce2: Bone; kciuk: Bone; udo: Bone; lyd: Bone; stopa: Bone; nos: Bone; brk: Vector3; rmk: Vector3; bio: Vector3; kostka: Vector3; dR: Vector3; dF: Vector3; pal: Vector3; wn: Vector3; dU: Vector3; dL: Vector3; /** Kąt uda do przodu. */ kat: number; kol: Vector3 }

/** Zamienia pozę na obroty kości: kręgosłup z kątów, kończyny z punktów (dwie kości i cel). */
export class Szkielet {
  private l: Lalka; readonly str: [Strona, Strona]; private r: Record<string, Vector3>; private qm = new Quaternion(); private q1 = new Quaternion(); private q2 = new Quaternion(); private pm = new Vector3(); private p2 = new Vector3(); private qb = new Quaternion(); private qa = new Quaternion(); private qh = new Quaternion(); private qg = new Quaternion(); readonly lin: number;
  constructor(l: Lalka) {
    this.l = l; this.r = l.rig.rest; const b = l.b, r = this.r; this.lin = l.m.ram + l.m.prz;
    this.str = ([['L', 1], ['P', -1]] as const).map(([n, s]): Strona => ({ s, bark: b[`bark${n}`], ramie: b[`ramie${n}`], przed: b[`przed${n}`], dlon: b[`dlon${n}`], palce: b[`palce${n}`], palce2: b[`palce2${n}`], kciuk: b[`kciuk${n}`], udo: b[`udo${n}`], lyd: b[`lydka${n}`], stopa: b[`stopa${n}`], nos: b[`nosek${n}`], brk: r[`bark${n}`], rmk: r[`ramie${n}`], bio: r[`udo${n}`], kostka: new Vector3(s * l.m.biodro[0], l.m.kos, -0.012), dR: r[`przed${n}`].clone().normalize(), dF: r[`dlon${n}`].clone().normalize(), pal: new Vector3(s * Math.sin(l.m.kat), -Math.cos(l.m.kat), 0), wn: new Vector3(-s * Math.cos(l.m.kat), -Math.sin(l.m.kat), 0), dU: r[`lydka${n}`].clone().normalize(), dL: r[`stopa${n}`].clone().normalize(), kat: 0, kol: new Vector3() })) as [Strona, Strona];
  }
  private kat(b: Bone, x: number, y: number, z: number) { b.quaternion.setFromEuler(EU.set(x, y, z, 'YXZ')); return b.quaternion; }
  ustaw(p: Poza, skala: number) {
    const b = this.l.b, r = this.r, m = this.l.m; this.pm.set(p.mx, m.mied + p.my, p.mz); this.qm.copy(this.kat(b.miednica, p.mrx, p.mry, p.mrz));
    // miednica schodzi, jeśli niosąca noga by nie sięgnęła
    const L = (m.udo + m.lyd) * 0.997; let spad = 0; for (const S of this.str) { const le = S.s > 0, pl = le ? p.Lpl : p.Ppl; if (pl < 0.05) continue; H.copy(S.bio).applyQuaternion(this.qm).add(this.pm); const tx = S.kostka.x + S.s * (le ? p.Lsx : p.Psx), ty = S.kostka.y + (le ? p.Lsy : p.Psy), tz = S.kostka.z + (le ? p.Lsz : p.Psz), d2 = (H.x - tx) ** 2 + (H.z - tz) ** 2, max = ty + Math.sqrt(Math.max(0.01, L * L - d2)); spad = Math.max(spad, (H.y - max) * pl); } this.pm.y -= Math.min(0.35, spad); b.miednica.position.copy(this.pm);
    this.kat(b.kreg1, p.k1x, p.k1y, p.k1z); this.q1.copy(this.qm).multiply(b.kreg1.quaternion); this.kat(b.kreg2, p.k2x, p.k2y, p.k2z); this.q2.copy(this.q1).multiply(b.kreg2.quaternion);
    this.p2.copy(r.kreg1).applyQuaternion(this.qm).add(this.pm); this.p2.add(T.copy(r.kreg2).applyQuaternion(this.q1)); this.kat(b.szyja, p.sx, p.sy, p.sz); this.kat(b.glowa, p.gx, p.gy, p.gz);
    this.qg.copy(b.szyja.quaternion).multiply(b.glowa.quaternion); for (const S of this.str) { this.ramie(S, p); this.nogi(S, p); } void skala;
  }
  /** Rozwiązuje trójkąt: z H do T, długości a i b, zgięcie w stronę N. Wynik: środkowy staw w K. */
  private staw(a: number, b: number) { E.subVectors(T, H); let d = E.length(); const mx = (a + b) * 0.9985, mn = Math.abs(a - b) + 0.02; if (d > mx || d < mn) { const k = d > mx ? mx : mn; E.multiplyScalar(k / Math.max(d, 1e-5)); T.copy(H).add(E); d = k; } E.divideScalar(d); N.addScaledVector(E, -N.dot(E)).normalize(); const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x)); K.copy(H).addScaledVector(E, x).addScaledVector(N, h); }
  /** Punkt z pozy wypalonej (układ górnego kręgu) przeniesiony tam, gdzie jest teraz głowa. */
  wGlowie(v: Vector3) { const r = this.r, b = this.l.b; return v.sub(r.szyja).sub(r.glowa).applyQuaternion(b.glowa.quaternion).add(r.glowa).applyQuaternion(b.szyja.quaternion).add(r.szyja); }
  private ramie(S: Strona, p: Poza) {
    const le = S.s > 0, s = S.s, m = this.l.m, hy = le ? p.Ly : p.Py, up = kl((hy + 0.25) * 0.55, 0, 0.62), bg = (le ? p.Lbg : p.Pbg) * 0.42 + up, bp = (le ? p.Lbp : p.Pbp) * 0.4; this.kat(S.bark, 0, -s * bp, s * bg); this.qb.copy(this.q2).multiply(S.bark.quaternion);
    H.copy(S.brk).applyQuaternion(this.q2).add(this.p2); H.add(T.copy(S.rmk).applyQuaternion(this.qb)); T.set(s * (le ? p.Lx : p.Px), hy, le ? p.Lz : p.Pz).multiplyScalar(this.lin).applyQuaternion(this.q2).add(H); const zg = le ? p.Lgl : p.Pgl; if (zg > 0.001) { G.set(s * (le ? p.Lx : p.Px), hy, le ? p.Lz : p.Pz).multiplyScalar(this.lin).add(S.brk).add(S.rmk); this.wGlowie(G).applyQuaternion(this.q2).add(this.p2); T.lerp(G, zg); } N.set(s * (le ? p.Lex : p.Pex), le ? p.Ley : p.Pey, le ? p.Lez : p.Pez).applyQuaternion(this.q2); this.staw(m.ram, m.prz);
    // w pozie wypalonej łokieć patrzy w tył (-Z)
    const tyl = V1.set(0, 0, -1), d1 = V2.subVectors(K, H).normalize(), pol = V3.copy(N); para(this.qa, S.dR, tyl, d1, pol); S.ramie.quaternion.copy(QE.copy(this.qb).invert()).multiply(this.qa);
    const d2 = V4.subVectors(T, K).normalize(); if (Math.abs(d2.dot(pol)) > 0.995) pol.copy(d1); const pol2 = V5.copy(pol).addScaledVector(d2, -pol.dot(d2)); if (pol2.dot(pol) < 0 || pol2.lengthSq() < 1e-4) pol2.copy(d1).negate(); para(Q, S.dF, tyl, d2, pol2.normalize());
    // dłoń ma własny kierunek; połowę skrętu bierze na siebie przedramię
    const f = V1.set(s * (le ? p.Lfx : p.Pfx), le ? p.Lfy : p.Pfy, le ? p.Lfz : p.Pfz).applyQuaternion(QG.identity().slerp(this.qg, zg)).applyQuaternion(this.q2).normalize(), w = V2.set(s * (le ? p.Ldx : p.Pdx), le ? p.Ldy : p.Pdy, le ? p.Ldz : p.Pdz).applyQuaternion(QG).applyQuaternion(this.q2); if (Math.abs(w.dot(f)) > 0.97 * w.length()) w.add(V3.set(0.3, 0.2, 0.5)); para(this.qh, S.pal, S.wn, f, w);
    Q2.copy(Q).invert().multiply(this.qh); const tw = 2 * Math.atan2(Q2.x * S.dF.x + Q2.y * S.dF.y + Q2.z * S.dF.z, Q2.w), t = Math.atan2(Math.sin(tw), Math.cos(tw)); Q.multiply(Q2.setFromAxisAngle(S.dF, t * 0.5)); S.przed.quaternion.copy(QE.copy(this.qa).invert()).multiply(Q); S.dlon.quaternion.copy(QE.copy(Q).invert()).multiply(this.qh);
    const zw = le ? p.Lzw : p.Pzw; S.palce.rotation.set(0, 0, -s * zw * 1.35); S.palce2.rotation.set(0, 0, -s * zw * 1.55); S.kciuk.rotation.set(0, s * zw * 0.5, -s * (zw * 0.75 - 0.1));
  }
  private nogi(S: Strona, p: Poza) {
    const le = S.s > 0, s = S.s, m = this.l.m; H.copy(S.bio).applyQuaternion(this.qm).add(this.pm); T.set(S.kostka.x + s * (le ? p.Lsx : p.Psx), S.kostka.y + (le ? p.Lsy : p.Psy), S.kostka.z + (le ? p.Lsz : p.Psz)); N.set(s * (le ? p.Lko : p.Pko), 0, 1).applyAxisAngle(Y, p.mry); this.staw(m.udo, m.lyd); S.kol.copy(K); S.kat = Math.atan2(K.z - H.z, H.y - K.y);
    const prz = V1.set(0, 0, 1), d1 = V2.subVectors(K, H).normalize(); para(this.qa, S.dU, prz, d1, N); S.udo.quaternion.copy(QE.copy(this.qm).invert()).multiply(this.qa); const d2 = V4.subVectors(T, K).normalize(), pol = V5.copy(N).addScaledVector(d2, -N.dot(d2)); if (pol.lengthSq() < 1e-4) pol.copy(d1); if (pol.dot(d1) < -0.2 && N.dot(d2) < -0.6) pol.copy(d1).addScaledVector(d2, -d1.dot(d2)); para(Q, S.dL, prz, d2, pol.normalize()); S.lyd.quaternion.copy(QE.copy(this.qa).invert()).multiply(Q);
    Q2.setFromAxisAngle(Y, s * (le ? p.Lsk : p.Psk)).multiply(this.qh.setFromAxisAngle(X, le ? p.Lsp : p.Psp)); S.stopa.quaternion.copy(QE.copy(Q).invert()).multiply(Q2); S.nos.rotation.set(-(le ? p.Lsn : p.Psn), 0, 0);
  }
  /** Obrót dłoni w układzie korzenia (dla łańcucha kadzielnicy). */
  qDloni(out: Quaternion) { const S = this.str[1]; return out.copy(this.q2).multiply(S.bark.quaternion).multiply(S.ramie.quaternion).multiply(S.przed.quaternion).multiply(S.dlon.quaternion); }
}
const G = new Vector3(), QG = new Quaternion(), V1 = new Vector3(), V2 = new Vector3(), V3 = new Vector3(), V4 = new Vector3(), V5 = new Vector3();
