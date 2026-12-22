import { Matrix4, Quaternion, Vector3, type Bone } from 'three';
import { WAZ, gruby } from '../../../sculpt/demons/bazyliszek/miary.ts';
import type { DemonRig } from '../base.ts';

const HAK = 22, SPIRALA = 140, PTS = HAK + SPIRALA, STEP = WAZ.L / (WAZ.n - 1), TAU = Math.PI * 2;
const clamp = (x: number) => Math.max(0, Math.min(1, x)), smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
const M = new Matrix4(), X = new Vector3(), Y = new Vector3(), Z = new Vector3(), T = new Vector3(), REF = new Vector3(), P1 = new Vector3(), P2 = new Vector3(), S0 = new Vector3(), S1 = new Vector3();

/** Obrót, w którym +Y kości idzie wzdłuż `along`, a +X jak najbliżej `side`. Bok, a nie przód: szyja pochyla się aż do poziomu i przód by wtedy zwariował. */
export function rama(along: Vector3, side: Vector3, out: Quaternion) { Y.copy(along).normalize(); Z.crossVectors(side, Y).normalize(); X.crossVectors(Y, Z); return out.setFromRotationMatrix(M.makeBasis(X, Y, Z)); }

/** Jak leżą zwoje w tej klatce. */
export interface Uklad {
  /** Obrót całego kłębu (rad): powolna zmiana przelewa ciało przez zwoje. */ obrot: number;
  /** Promień wewnętrzny i zewnętrzny. */ r0: number; r1: number;
  /** Fala boczna: amplituda (m) i faza. */ fala: number; faza: number;
  /** Garb wędrujący przez ciało 0..1 i jego faza. */ garb: number; faza2: number;
  /** Wysokość stosu (1 = zwykły). */ stos: number;
  /** Bat ogona: wysokość czubka (m) i zamach (rad). */ ogon: number; bat: number;
  /** Nasada: kierunek, w którym ciało schodzi z bioder, i jak daleko trzyma prostą. */ dir: Vector3; proste: number;
  /** Ile ciała (m) jest jeszcze nie wyciągnięte: przesuwa węża po jego własnym torze, aż do mebla. */ cofka: number; mebel: Vector3;
}

/** Krzywa, po której płynie wąż: hak od bioder w dół i do tyłu, potem spirala zwojów, na końcu droga do mebla. */
export class Zwoje {
  private p = new Float32Array((PTS + 1) * 3); private len = new Float32Array(PTS + 1); private bones: Bone[]; private at = Array.from({ length: WAZ.n }, () => new Vector3()); private r = new Float32Array(WAZ.n);
  /** Długość drogi od czubka ogona do mebla. */ readonly dojscie = 1.3;
  constructor(d: DemonRig) { this.bones = Array.from({ length: WAZ.n }, (_, i) => d.rig.bones[`w${i}`]); }
  private set(i: number, x: number, y: number, z: number) { const p = this.p, o = i * 3; p[o] = x; p[o + 1] = y; p[o + 2] = z; this.len[i] = i ? this.len[i - 1] + Math.hypot(x - p[o - 3], y - p[o - 2], z - p[o - 1]) : 0; }
  /** Punkt spirali: q radianów od jej początku za plecami. */
  private spiral(q: number, u: Uklad, out: Vector3) {
    const th = Math.PI * 0.86 + u.obrot - q, s = 0.9 + q * 0.46, r = gruby(Math.min(WAZ.L, s)), k = smooth(0, 12, q), ramp = smooth(0.2, 1.6, q), garb = u.garb * Math.max(0, Math.sin(q * 1.25 - u.faza2)) ** 4 * ramp;
    const R = mix(u.r0, u.r1, k) + ramp * u.fala * Math.sin(q * 2.9 - u.faza) * (0.5 + 0.12 * q) + 0.03 * Math.sin(q * 1.7 + 1), y = r * 0.87 - 0.006 + u.stos * (0.33 * (1 - smooth(1.6, 6.6, q)) + 0.012) + garb * 0.16 + 0.3 * u.fala * ramp * (1 + Math.sin(q * 2.3 - u.faza * 1.1));
    return out.set(Math.sin(th) * R * 1.06 + 0.02, y, Math.cos(th) * R - 0.02);
  }
  uloz(h: Vector3, u: Uklad) {
    this.spiral(0, u, S0); this.spiral(0.05, u, S1); T.subVectors(S1, S0).normalize(); const far = h.distanceTo(S0); P1.copy(h).addScaledVector(u.dir, Math.max(0.18, far * u.proste)); P2.copy(S0).addScaledVector(T, -Math.min(0.34, far * 0.42));
    for (let i = 0; i <= HAK; i++) { const e = i / HAK, w = 1 - e, a = w * w * w, b = 3 * w * w * e, c = 3 * w * e * e, g = e * e * e; this.set(i, h.x * a + P1.x * b + P2.x * c + S0.x * g, h.y * a + P1.y * b + P2.y * c + S0.y * g, h.z * a + P1.z * b + P2.z * c + S0.z * g); }
    for (let i = 1; i <= SPIRALA; i++) { this.spiral((i / SPIRALA) * TAU * 2.9, u, S1); this.set(HAK + i, S1.x, S1.y, S1.z); }
    let j = 0; const { at, bones } = this, n = WAZ.n;
    for (let i = 0; i < n; i++) {
      const s = i * STEP + u.cofka, v = at[i];
      if (s <= WAZ.L) { while (j < PTS - 1 && this.len[j + 1] < s) j++; this.lerpAt(j, s, v); }
      else { // od czubka ogona do mebla łukiem, bez załamania: zaczyna się w kierunku ogona
        const e = clamp((s - WAZ.L) / this.dojscie), e2 = e * e, e3 = e2 * e; this.punkt(WAZ.L, S0); this.punkt(WAZ.L - 0.25, S1); T.subVectors(S0, S1).setY(0.1).normalize(); v.set(0, 0, 0).addScaledVector(S0, 2 * e3 - 3 * e2 + 1).addScaledVector(T, 1.5 * (e3 - 2 * e2 + e)).addScaledVector(u.mebel, 3 * e2 - 2 * e3); T.subVectors(u.mebel, S0); v.addScaledVector(T, 0.9 * (e3 - e2)); v.y = Math.max(v.y, 0.14); }
      const f = clamp((i - (n - 9)) / 8); if (f > 0) { const k = f * f * (1 - clamp(u.cofka)); v.y += u.ogon * k; v.x += Math.sin(u.bat) * 0.2 * k; v.z += Math.cos(u.bat) * 0.1 * k + 0.12 * k; }
    }
    for (let i = 0; i < n; i++) {
      const a = at[Math.max(0, i - 1)], c = at[Math.min(n - 1, i + 1)], b = bones[i], s = i * STEP; T.subVectors(c, a); if (i === 0) T.normalize().multiplyScalar(0.7).add(X.copy(u.dir).multiplyScalar(0.3)); if (T.lengthSq() < 1e-6) T.copy(u.dir); T.normalize();
      // grzbiet niesiemy od kości do kości i po trochu prostujemy do góry: bez tego pionowy słup ciała przekręcałby się w jednej klatce
      if (i === 0) { const up = smooth(0.1, 1.1, u.cofka); REF.set(0, 0.25 + 0.75 * up, -1 + up); } REF.addScaledVector(T, -REF.dot(T)).normalize(); Y.set(0, 1, 0).addScaledVector(T, -T.y); REF.addScaledVector(Y, 0.5 * Y.lengthSq()).normalize();
      // w rzeźbie wąż biegnie wzdłuż -Z, grzbietem do góry
      Z.copy(T).negate(); Y.copy(REF); X.crossVectors(Y, Z); b.position.copy(at[i]); b.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); const hid = s + u.cofka > WAZ.L + this.dojscie * 0.92 ? 0.06 : 1, q = 0.9 / 0.46, sw = u.garb * 0.1 * Math.max(0, Math.sin((s / 0.46 - q) * 1.25 - u.faza2)) ** 4; b.scale.set(hid * (1 + sw), hid * (1 + sw), hid); this.r[i] = gruby(s) * hid;
    }
  }
  private lerpAt(j: number, s: number, out: Vector3) { const p = this.p, o = j * 3, d = this.len[j + 1] - this.len[j] || 1, k = clamp((s - this.len[j]) / d); return out.set(mix(p[o], p[o + 3], k), mix(p[o + 1], p[o + 4], k), mix(p[o + 2], p[o + 5], k)); }
  /** Punkt toru w odległości s od bioder. */
  punkt(s: number, out: Vector3) { let j = 0; while (j < PTS - 1 && this.len[j + 1] < s) j++; return this.lerpAt(j, s, out); }
  /** Wierzch zwojów pod punktem (x, z): na czym można postawić szpony. */
  wierzch(x: number, z: number, from = 5) { let a = 0, w = 1e-6; for (let i = from; i < WAZ.n; i++) { const p = this.at[i], d = (p.x - x) ** 2 + (p.z - z) ** 2, r = this.r[i], y = p.y + Math.sqrt(Math.max(0, r * r - d * 0.7)), k = Math.exp(-d / 0.014 + 9 * (y - 0.4)); a += k * y; w += k; } return a / w; }
}
