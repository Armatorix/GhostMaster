/** Ruch wspólny dla beboka, utopca i ognika: fazy mocy, sięganie rękami, włosy z opóźnieniem, drobna faktura w shaderze. */
import { Euler, Quaternion, Vector3, type Bone, type IUniform, type MeshStandardMaterial, type WebGLProgramParametersWithUniforms } from 'three';
import { damp } from '../../units.ts';
import type { Anim, DemonRig } from '../base.ts';

export const klamra = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const gladko = (a: number, b: number, x: number) => { const t = klamra((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** 0→1 z przeskokiem ponad cel: uderzenie, które dopiero po chwili siada. */
export const wyskok = (a: number, b: number, x: number, sila = 1.9) => { const t = klamra((x - a) / (b - a)) - 1; return 1 + (sila + 1) * t ** 3 + sila * t * t; };
/** Narasta od a do b, trwa do c, wraca do d. */
export const faza = (t: number, a: number, b: number, c: number, d: number) => gladko(a, b, t) * (1 - gladko(c, d, t));
/** Uderzenie z przeskokiem od a do b, trwa do c, wraca do d. */
export const cios = (t: number, a: number, b: number, c: number, d: number, sila = 1.9) => (t < a ? 0 : wyskok(a, b, t, sila)) * (1 - gladko(c, d, t));
/** Nierówny tik: krótkie szarpnięcia co kilka sekund, 0..1. */
export const tik = (t: number, co: number, dl: number, ziarno = 0) => { const n = Math.floor(t / co + ziarno), p = ((t / co + ziarno) % 1) * co, start = (Math.sin(n * 12.9898 + ziarno * 78.2) * 43758.5453) % 1, s = Math.abs(start) * (co - dl); return p > s && p < s + dl ? Math.sin(((p - s) / dl) * Math.PI) : 0; };

/** Każda moc ma własny zegar, więc koniec jednej animacji nie ucina się, gdy zaczyna się druga. */
export class Moce {
  readonly s = [99, 99, 99, 99]; private p = [99, 99, 99, 99];
  krok(a: Anim) { for (let i = 0; i < 4; i++) { this.p[i] = this.s[i]; this.s[i] += a.dt; } if (a.since < 60) this.s[a.cast] = a.since; return this.s; }
  /** Prawda raz, w klatce, w której moc i minęła chwilę t. */
  raz(i: number, t: number) { return this.s[i] >= t && this.s[i] < t + 0.5 && (this.p[i] < t || this.p[i] > this.s[i]); }
}

const A = new Vector3(), B = new Vector3(), C = new Vector3(), D = new Vector3(), E = new Vector3(), Q = new Quaternion(), Q2 = new Quaternion();
/**
 * Kończyna sięga celu (układ modelu: metry, stopy w y = 0). lokiec: kierunek, w którym wystaje zgięcie. ile: 0..1 waga.
 * rozciag > 1 pozwala kończynie wydłużyć się ponad miarę: łapa beboka i utopca ma być za długa.
 */
export function siegnij(d: DemonRig, gora: Bone, srodek: Bone, koniec: Bone, cel: Vector3, lokiec: Vector3, rozciag = 1, ile = 1) {
  if (ile <= 0.001) return; const p = gora.parent!; p.updateWorldMatrix(true, false);
  const u = A.copy(d.rig.rest[srodek.name]), v = B.copy(d.rig.rest[koniec.name]); let l1 = u.length(), l2 = v.length();
  const t = p.worldToLocal(d.built.obj.localToWorld(C.copy(cel))).sub(gora.position), n = t.length() || 1e-4, k = klamra(n / ((l1 + l2) * 0.998), 1, rozciag); l1 *= k; l2 *= k;
  const L = klamra(n, Math.abs(l1 - l2) + 1e-3, (l1 + l2) * 0.999); t.multiplyScalar(1 / n);
  const pole = p.worldToLocal(d.built.obj.localToWorld(D.copy(lokiec).add(cel))).sub(p.worldToLocal(d.built.obj.localToWorld(E.copy(cel)))); pole.addScaledVector(t, -pole.dot(t)).normalize();
  const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), z = D.copy(pole).multiplyScalar(h).addScaledVector(t, a);
  Q.setFromUnitVectors(u.normalize(), E.copy(z).normalize()); const w = E.copy(t).multiplyScalar(L).sub(z).normalize().applyQuaternion(Q2.copy(Q).invert()); Q2.setFromUnitVectors(v.normalize(), w);
  gora.quaternion.slerp(Q, ile); srodek.quaternion.slerp(Q2, ile); if (k > 1) { const kk = 1 + (k - 1) * ile; srodek.position.multiplyScalar(kk); koniec.position.multiplyScalar(kk); }
}
const KAT = new Euler();
/** Ustawia dłoń (albo stopę) względem całego modelu, niezależnie od przedramienia. */
export function obroc(d: DemonRig, b: Bone, x: number, y: number, z: number, ile = 1) {
  if (ile <= 0.001) return; b.parent!.updateWorldMatrix(true, false); b.parent!.getWorldQuaternion(Q).invert(); d.built.obj.getWorldQuaternion(Q2); Q.multiply(Q2); Q2.setFromEuler(KAT.set(x, y, z)); b.quaternion.slerp(Q.multiply(Q2), ile);
}
/** Ile głowa musi jeszcze dokręcić, żeby patrzeć na cel: x = pochylenie, y = skręt. */
export function spojrz(a: Anim, wys: number, out: Vector3) { const p = a.d.lift.worldToLocal(out.copy(a.look)); return out.set(-Math.atan2(p.y - wys, Math.hypot(p.x, p.z)), klamra(Math.atan2(p.x, p.z), -1.3, 1.3), 0); }

/** Łańcuch, który spóźnia się za obrotem rodzica: końcówka dogania ostatnia. ciezar: 1 = zawsze wisi pionowo. */
export class Echo {
  private f: { x: number; z: number }[]; readonly bones: Bone[]; readonly szybko: number; readonly ciezar: number;
  constructor(bones: Bone[], szybko = 7, ciezar = 0.7) { this.bones = bones; this.szybko = szybko; this.ciezar = ciezar; this.f = bones.map(() => ({ x: 0, z: 0 })); }
  krok(dt: number, x: number, z: number) { let px = x, pz = z, gx = x * (1 - this.ciezar), gz = z * (1 - this.ciezar); this.f.forEach((s, i) => { s.x = damp(s.x, gx, this.szybko, dt); s.z = damp(s.z, gz, this.szybko, dt); const b = this.bones[i]; b.rotation.x += s.x - px; b.rotation.z += s.z - pz; px = gx = s.x; pz = gz = s.z; }); }
}

/**
 * Drobna faktura liczona w shaderze: z bliska pory, zmarszczki, splot i słoje, a siatka zostaje rzadka.
 * `glsl` ma zdefiniować: float x_h(vec3 p, float m) (wysokość w metrach), void x_c(inout vec3 kolor, inout float szorstkosc, vec3 p, float m, float h)
 * vec3 x_e(vec3 p, float m, float h) (własne światło) i float x_s(float m) (ile fluxu zostaje na tym materiale). m = `slot` z rzeźby: rodzaj materiału.
 */
export function faktura(d: DemonRig, glsl: string, uniforms: Record<string, IUniform> = {}) {
  const done = new Set<MeshStandardMaterial>();
  for (const q of d.built.meshes) {
    const m = q.material as MeshStandardMaterial; if (done.has(m)) continue; done.add(m); const old = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (s: WebGLProgramParametersWithUniforms, r) => {
      old.call(m, s, r); Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vXm = slot;\n#include <begin_vertex>\n if (flap > .001) transformed += flap * .03 * (vec3(l_noise(position*13.), l_noise(position*13. + 7.), l_noise(position*13. + 19.)) - .5);').replace('#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>\nattribute float slot; varying float vXm;');
      s.fragmentShader = s.fragmentShader
        .replace('void main() {', `varying float vXm; float x_far = 0., x_hh = 0.;\n${glsl}\nvoid main() {`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nx_far = 1. - smoothstep(.0025, .011, length(fwidth(vBp))); x_hh = x_h(vBp, vXm); x_c(diffuseColor.rgb, roughnessFactor, vBp, vXm, x_hh);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 x_p = -vViewPosition, x_x = dFdx(x_p), x_y = dFdy(x_p), x_a = cross(x_y, normal), x_b = cross(normal, x_x); float x_d = dot(x_x, x_a), x_s = sign(x_d); if (x_far > .01) normal = normalize(abs(x_d)*normal - x_far*x_s*((x_h(vBp + dFdx(vBp), vXm) - x_hh)*x_a + (x_h(vBp + dFdy(vBp), vXm) - x_hh)*x_b)); }`)
        .replace('#include <lights_physical_fragment>', 'totalEmissiveRadiance = totalEmissiveRadiance*x_s(vXm) + x_e(vBp, vXm, x_hh);\n#include <lights_physical_fragment>');
    };
    m.customProgramCacheKey = () => `${key}:${d.id}`; m.needsUpdate = true;
  }
}
/** Mamy rzeźbione powieki na kościach, więc wbudowane mruganie gałki trzeba zgasić (wołaj w ambient). */
export const bezMrugania = (d: DemonRig) => { for (const e of d.built.eyes) e.u.eLid.value = 0; };
