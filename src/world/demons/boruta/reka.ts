import { Matrix4, Vector3 } from 'three';
import { BLADE, DLON, EDGE, GRZBIET, KCIUK, PALCE, WRIST, dlon } from '../../../sculpt/demons/boruta/miary.ts';
import type { DemonRig } from '../base.ts';
import { face, reach } from '../trojka/ruch.ts';

type T3 = readonly [number, number, number];
const A = new Vector3(), B = new Vector3(), C = new Vector3();
/** Ręka pana: gdzie jest nadgarstek, dokąd idą palce, gdzie patrzy grzbiet i jak zgięte są palce. Kolejne `poz` nakładają się z wagą k. x liczy się od środka ciała na zewnątrz. */
export class Reka {
  readonly to = new Vector3(); readonly along = new Vector3(0, -1, 0); readonly out = new Vector3(0, 0, 1); wsk = 0; sro = 0; mal = 0; kc = 0; readonly lokiec = new Vector3(); private readonly a0: Vector3; private readonly o0: Vector3; private readonly zgiecie: Vector3; private readonly chwyt: Vector3; readonly n: 'L' | 'P'; readonly s: 1 | -1;
  constructor(n: 'L' | 'P') { this.n = n; const s = this.s = n === 'L' ? 1 : -1, m = (v: T3) => new Vector3(v[0] * s, v[1], v[2]); this.a0 = m(PALCE); this.o0 = m(GRZBIET); this.zgiecie = m(KCIUK).multiplyScalar(-s); this.chwyt = m(PALCE).multiplyScalar(0.66).addScaledVector(m(KCIUK), -0.7).multiplyScalar(s).normalize(); }
  poz(at: T3, along: T3, out: T3, palce: number, k = 1) { if (k <= 0) return; const s = this.s, i = 1 - k; this.to.multiplyScalar(i).addScaledVector(A.set(at[0] * s, at[1], at[2]), k); this.kier(A.set(along[0] * s, along[1], along[2]), B.set(out[0] * s, out[1], out[2]), palce, k); }
  private kier(a: Vector3, o: Vector3, palce: number, k: number) { const i = 1 - k; this.along.multiplyScalar(i).addScaledVector(a.normalize(), k); this.out.multiplyScalar(i).addScaledVector(o.normalize(), k); this.wsk = this.wsk * i + palce * k; this.sro = this.sro * i + palce * k; this.mal = this.mal * i + palce * k; this.kc = this.kc * i + palce * k; }
  /** Dłoń z szablą: dokąd mierzy głownia i dokąd ostrze. Układ modelu, bez odbicia. */
  szabla(at: T3, glownia: T3, ostrze: T3, k = 1) { if (k <= 0) return; this.to.multiplyScalar(1 - k).addScaledVector(A.set(...at), k); A.set(...glownia).normalize(); B.set(...ostrze); B.addScaledVector(A, -B.dot(A)).normalize(); C.crossVectors(B, A).multiplyScalar(-this.s); this.kier(B, C, 1.25, k); }
  /** Wpisuje pozę w kości. */
  ruszaj(d: DemonRig) {
    const { n, s } = this, b = d.rig.bones; this.lokiec.set(0.85 * s, -0.45, -0.35); reach(d, `arm${n}`, `fore${n}`, `hand${n}`, this.to, 1, this.lokiec); face(d, `hand${n}`, this.a0, this.o0, this.along, this.out);
    for (const [q, k] of [['wsk', this.wsk], ['sro', this.sro], ['mal', this.mal]] as const) { b[`${q}1${n}`].quaternion.setFromAxisAngle(this.zgiecie, k * 0.85); b[`${q}2${n}`].quaternion.setFromAxisAngle(this.zgiecie, k * 1.05); } b[`kciuk${n}`].quaternion.setFromAxisAngle(this.chwyt, this.kc * 0.6);
  }
}
/** Miejsce szabli w prawej dłoni: głownia wychodzi od strony kciuka, ostrze idzie za palcami. */
export function chwytSzabli() {
  const m = (v: T3) => new Vector3(-v[0], v[1], v[2]), P = new Matrix4().makeBasis(m(KCIUK), m(PALCE), m(KCIUK).cross(m(PALCE))), Q = new Matrix4().makeBasis(new Vector3(...BLADE), new Vector3(...EDGE), new Vector3(...BLADE).cross(new Vector3(...EDGE))), at = dlon(0.012 * DLON, 0.075 * DLON, -0.024 * DLON); return P.multiply(Q.transpose()).setPosition(-(at[0] - WRIST[0]), at[1] - WRIST[1], at[2] - WRIST[2]);
}
