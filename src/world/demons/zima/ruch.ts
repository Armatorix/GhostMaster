import { Vector3 } from 'three';
import type { DemonRig } from '../base.ts';
import { hold } from '../trojka/ruch.ts';

/** Sprężyna: goni cel z przestrzeleniem. w: szybkość, z: tłumienie (1 = bez drgań). */
export class Spr {
  x = 0; v = 0; readonly w: number; readonly z: number;
  constructor(w: number, z: number) { this.w = w; this.z = z; }
  krok(dt: number, cel: number, pchnij = 0) { const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let i = 0; i < n; i++) { this.v += ((cel - this.x) * this.w * this.w - 2 * this.z * this.w * this.v + pchnij) * h; this.x += this.v * h; } return this.x; }
}
const P = new Vector3(), A = new Vector3(), lim = (x: number, m: number) => Math.max(-m, Math.min(m, x));
/** Przyspieszenie kości w układzie demona. Gdy czas ciała stoi (mróz), pamięta miejsce, żeby po odtajaniu nie szarpnęło. */
class Czujnik {
  private p = new Vector3(); private v = new Vector3(); private on = false; readonly a = new Vector3();
  krok(d: DemonRig, kosc: string, dt: number, stoi: boolean) {
    d.boneAt(kosc, P); if (!this.on || stoi || dt <= 0) { this.p.copy(P); this.v.multiplyScalar(stoi ? 0 : 1); this.a.set(0, 0, 0); this.on = true; return this.a; }
    A.copy(P).sub(this.p).divideScalar(dt); this.a.copy(A).sub(this.v).divideScalar(Math.max(dt, 0.008)); this.v.copy(A); this.p.copy(P); if (this.v.lengthSq() > 90) { this.v.set(0, 0, 0); this.a.set(0, 0, 0); }
    const y = d.obj.rotation.y, c = Math.cos(y), s = Math.sin(y), x = this.a.x, z = this.a.z; return this.a.set(lim(x * c - z * s, 22), lim(this.a.y, 22), lim(x * s + z * c, 22));
  }
}
/** Coś, co zwisa: warkocz, wstążki, wodorosty. Pierwsza kość trzyma pion, następne gonią poprzednią. Na mrozie sztywnieje w tej pozie, w jakiej była. */
export class Zwis {
  private c = new Czujnik(); private x: Spr[]; private z: Spr[]; readonly k: string[]; readonly m: number;
  constructor(k: string[], w = 6, m = 1, tlum = 0.22) { this.k = k; this.m = m; this.x = k.map((_, i) => new Spr(w * (1 - 0.13 * i), tlum)); this.z = k.map((_, i) => new Spr(w * (1 - 0.13 * i), tlum)); }
  krok(d: DemonRig, dt: number, stoi: boolean, wx = 0, wz = 0) {
    const a = this.c.krok(d, this.k[0], dt, stoi), n = this.k.length; if (!stoi && dt > 0) for (let i = 0; i < n; i++) { const f = i ? 0 : this.m; this.x[i].krok(dt, i ? this.x[i - 1].x * 1.12 + wx * 0.4 : wx, a.z * f); this.z[i].krok(dt, i ? this.z[i - 1].x * 1.12 + wz * 0.4 : wz, -a.x * f); }
    hold(d, this.k[0], lim(this.x[0].x, 1.2), 0, lim(this.z[0].x, 1.2)); for (let i = 1; i < n; i++) d.rig.bones[this.k[i]].rotation.set(lim(this.x[i].x - this.x[i - 1].x, 0.7), 0, lim(this.z[i].x - this.z[i - 1].x, 0.7));
  }
}
/** Kiecka jak dzwon: cała buja się za biodrami, rąbek dogania z opóźnieniem, przy obrocie i skoku się rozkłada. */
export class Dzwon {
  private c = new Czujnik(); private x1 = new Spr(5.2, 0.24); private z1 = new Spr(5.2, 0.24); private x2 = new Spr(4.3, 0.2); private z2 = new Spr(4.3, 0.2); private f = new Spr(7, 0.3); readonly n: number;
  constructor(n: number) { this.n = n; }
  krok(d: DemonRig, dt: number, stoi: boolean, t: number, pochX: number, pochZ: number, rozloz: number) {
    const a = this.c.krok(d, 'hips', dt, stoi), b = d.rig.bones; if (!stoi && dt > 0) { this.x1.krok(dt, -pochX * 0.7, a.z * 1.1); this.z1.krok(dt, -pochZ * 0.7, -a.x * 1.1); this.x2.krok(dt, this.x1.x * 1.35, 0); this.z2.krok(dt, this.z1.x * 1.35, 0); this.f.krok(dt, rozloz, -a.y * 0.9); }
    for (let i = 0; i < this.n; i++) { const g = (i / this.n) * Math.PI * 2, s = Math.sin(g), c = Math.cos(g), fala = 0.035 * Math.sin(t * 1.9 - i * 1.3), r = lim(this.f.x, 0.55) + fala, p = b[`sk${i}1`], q = b[`sk${i}2`]; p.rotation.set(lim(this.x1.x, 0.45) - r * c, 0, lim(this.z1.x, 0.45) + r * s); q.rotation.set(lim(this.x2.x - this.x1.x, 0.35) - (r * 0.55 + fala) * c, 0, lim(this.z2.x - this.z1.x, 0.35) + (r * 0.55 + fala) * s); }
  }
}
