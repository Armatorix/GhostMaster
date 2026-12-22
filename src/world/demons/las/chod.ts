/** Chód drzewa: cztery podpory stoją w miejscu, aż ciało za bardzo się od nich odchyli. Wtedy korzenie się zrywają, kończyna idzie i zapuszcza je na nowo. */
import { Quaternion, Vector3, type Bone } from 'three';
import { KOSTKA, NADG, PALCE, STOPA } from '../../../sculpt/demons/leszy/miejsca.ts';
import type { Anim, DemonRig } from '../base.ts';
import { gladko, klamra, wyskok } from '../buo/ruch.ts';

export interface Podpora { n: 'L' | 'P'; s: 1 | -1; reka: boolean; dom: Vector3; /** Punkt na podłodze, względem demona, ale bez jego obrotu. */ p: Vector3; z: Vector3; k: Vector3; /** 0..1 krok, 1 = stoi. */ u: number; /** 0..1: jak mocno wrosła. */ kor: number; /** Gdzie jest teraz, w układzie modelu. */ tu: Vector3; lot: number }
const Y = new Vector3(0, 1, 0), T = new Vector3(), Q = new Quaternion();
export class Chod {
  readonly lapy: Podpora[] = [[KOSTKA, 'L', false], [KOSTKA, 'P', false], [NADG, 'L', true], [NADG, 'P', true]].map(([m, n, reka]) => { const s = n === 'L' ? 1 : -1, v = m as readonly number[], dom = new Vector3(v[0] * s, v[1], v[2]); return { n: n as 'L' | 'P', s, reka: reka as boolean, dom, p: dom.clone(), z: dom.clone(), k: dom.clone(), u: 1, kor: 1, tu: dom.clone(), lot: 0 }; });
  /** Zdarzenia tej klatki: która podpora się zerwała albo wrosła. */
  readonly zd: { i: number; wbija: boolean }[] = []; private czas = 3.5; private kol = 0; /** Przesunięcie ciężaru ciała: x i przechył. */ cx = 0; cz = 0;
  /** stoi: 0 = klei podpory do ciała (wejście, zniknięcie), wolne: które ręce zajęte są mocą. */
  krok(a: Anim, stoi: boolean, zajete: number) {
    const { dt, d } = a, yaw = d.yaw; this.zd.length = 0; let cx = 0, cz = 0; this.czas -= dt; const idzie = this.lapy.some(l => l.u < 1);
    if (!stoi) for (const l of this.lapy) { l.p.copy(l.dom).applyAxisAngle(Y, yaw); l.u = 1; l.kor = 1; }
    if (stoi && !idzie) { let best = -1, m = 0; this.lapy.forEach((l, i) => { if (l.reka && zajete > 0.05) return; const e = T.copy(l.p).applyAxisAngle(Y, -yaw).distanceTo(l.dom) / (l.reka ? 0.3 : 0.17); if (e > m) { m = e; best = i; } }); if (m < 1 && this.czas < 0 && zajete < 0.05) { best = [2, 1, 3, 0][this.kol++ % 4]; m = 1; } if (m >= 1 && best >= 0) { const l = this.lapy[best]; l.u = 0; l.z.copy(l.p); l.k.copy(l.dom).add(T.set((Math.random() - 0.5) * 0.12, 0, (Math.random() - 0.35) * 0.14)).applyAxisAngle(Y, yaw + (yaw > 0 ? 0.05 : -0.05)); this.czas = 2.6 + Math.random() * 2.6; } }
    this.lapy.forEach((l, i) => {
      l.lot = 0; if (l.u < 1) { const u0 = l.u; l.u = Math.min(1, l.u + dt / (l.reka ? 1.15 : 1.35)); const u = l.u, k = gladko(0.28, 0.76, u); if (u0 < 0.26 && u >= 0.26) this.zd.push({ i, wbija: false }); if (u0 < 0.77 && u >= 0.77) this.zd.push({ i, wbija: true }); l.p.lerpVectors(l.z, l.k, k); l.lot = Math.sin(Math.PI * gladko(0.26, 0.78, u)); l.kor = u < 0.27 ? 1 - 0.18 * gladko(0, 0.27, u) : u < 0.77 ? 0.3 : 0.3 + 0.7 * wyskok(0.77, 1, u, 2.4); const w = Math.sin(Math.PI * klamra(u / 0.9)); cx -= l.s * 0.05 * w; cz += l.s * (l.reka ? 0.035 : 0.05) * w; }
      l.tu.copy(l.p).applyAxisAngle(Y, -yaw); l.tu.y = l.dom.y + l.lot * (l.reka ? 0.3 : 0.17); l.tu.z += l.lot * 0.05;
    });
    const g = 1 - Math.exp(-6 * dt); this.cx += (cx - this.cx) * g; this.cz += (cz - this.cz) * g;
  }
  /** Korzenie stóp kurczą się przy zerwaniu i zwisają w locie. */
  korzenie(b: Record<string, Bone>, puls: number) { for (const l of this.lapy) if (!l.reka) for (let j = 0; j < 5; j++) { const k = b[`k${j}${l.n}`], a = STOPA[j][0] * l.s, q = klamra(l.kor * (0.92 + 0.08 * Math.sin(puls + j * 2.1)), 0.2, 1.25); k.scale.set(q, 0.5 + 0.5 * q, q); if (l.lot > 0.01) k.quaternion.setFromAxisAngle(T.set(Math.cos(a), 0, -Math.sin(a)), 0.75 * l.lot); } }
}

const V = (p: readonly number[]) => new Vector3(p[0], p[1], p[2]);
/** Osie zginania palców: z łuku opartego o podłogę do wyprostowanej gałęzi. */
const PALEC = PALCE.map(([a, b, c]) => { const u = V(b).sub(V(a)).normalize(), v = V(c).sub(V(b)).normalize(); return { os: v.clone().cross(u).normalize(), kat: v.angleTo(u), u }; });
/** otw: 0 = palce stoją na podłodze, 1 = wyprostowane jak gałęzie. zac: 0..1 zaciska. rozst: rozstawia na boki. drga: drżenie w radianach. */
export function dlon(d: DemonRig, n: 'L' | 'P', otw: number, zac: number, rozst = 0, drga = 0, t = 0) {
  const s = n === 'L' ? 1 : -1; PALEC.forEach((f, i) => { const os = T.set(f.os.x, f.os.y * s, f.os.z * s), j = drga * Math.sin(t * 31 + i * 1.9); d.rig.bones[`f${i}b${n}`].quaternion.setFromAxisAngle(os, otw * f.kat * 0.86 - zac * 0.75 + j); d.rig.bones[`f${i}a${n}`].quaternion.setFromAxisAngle(os, otw * 0.16 - zac * 0.4 + j * 0.5).premultiply(Q.setFromAxisAngle(Y, (i - 2) * -0.16 * rozst * -s)); });
}
