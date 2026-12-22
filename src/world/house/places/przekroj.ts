import type { Mason, P2, P3, Skin } from '../mason.ts';

/** Wnęka w ścianie przekroju: prostokąt, głębokość i strzałka łuku nad nim. */
export interface Wneka { x0: number; x1: number; y0: number; y1: number; d: number; luk?: number }
/** Spokojna fala do gruntu, skał i pokładów: ten sam kształt w każdej klatce i na każdej mapie. */
export const fala = (x: number, y: number, s = 0) => Math.sin(x * 0.83 + s) * Math.cos(y * 1.13 - s * 2) + 0.5 * Math.sin(x * 2.1 - y * 1.7 + s * 3) + 0.3 * Math.sin(x * 5.3 + y * 4.1 + s);
const osie = (a: number, b: number, k: (v: number) => number, ciecia: number[]) => { const o = [a]; for (let v = a; v < b; ) { v = Math.min(b, v + k(v)); o.push(v); } for (const c of ciecia) if (c > a && c < b) o.push(c - 0.004, c + 0.004); return [...new Set(o)].sort((p, q) => p - q); };
/**
 * Własny kawałek przekroju ziemi z wnękami o równych krawędziach. Brzegi zanurzają się w zwykły grunt, więc nie widać szwu.
 * `krok`: gęstość siatki w poziomie zależnie od x, `ton`: jasność w punkcie, `szew`: które brzegi chować (l, r, d, u).
 */
export function przekroj(m: Mason, X: P2, Y: P2, w: readonly Wneka[], skin: Skin, o: { krok?: (x: number) => number; pion?: number; ton?: (x: number, y: number, z: number) => number; szew?: string; z?: number; chrop?: number } = {}) {
  const szew = o.szew ?? 'lrdu', Z = o.z ?? 0.34, chrop = o.chrop ?? 0.07, xs = osie(X[0], X[1], o.krok ?? (() => 0.34), w.flatMap(q => [q.x0, q.x1])), ys = osie(Y[0], Y[1], () => o.pion ?? 0.3, w.flatMap(q => [q.y0, q.y1])), k = 1 / (skin.s ?? 1.6), nu = xs.length - 1, nv = ys.length - 1;
  const p = (u: number, v: number): P3 => { const x = xs[Math.round(u * nu)]; let y = ys[Math.round(v * nv)]; const b = Math.min(1, Math.min(szew.includes('l') ? x - X[0] : 9, szew.includes('r') ? X[1] - x : 9, szew.includes('d') ? y - Y[0] : 9, szew.includes('u') ? Y[1] - y : 9) / 0.4), n = w.find(q => x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1); let z = Z - (1 - b) * 0.75 + chrop * fala(x * 1.7, y * 1.9, 4);
    if (n) z = -n.d + 0.12 * fala(x * 1.6, y * 1.8, 2); for (const q of w) if (q.luk && x > q.x0 && x < q.x1) { const e = Math.abs(y - q.y1), f = Math.max(0, 1 - e / (y > q.y1 ? 0.7 : 1.5)); y -= q.luk * ((x - (q.x0 + q.x1) / 2) / ((q.x1 - q.x0) / 2)) ** 2 * f; } return [x, y, z]; };
  m.sheet(nu, nv, p, skin, (_u, _v, q) => [(q[0] + q[2] * 0.8) * k, (q[1] + q[2] * 0.8) * k], (_u, _v, q) => (o.ton ?? (() => 1))(q[0], q[1], q[2]));
}
