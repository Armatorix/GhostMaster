/** Dłuta wspólne dla beboka, utopca i ognika: rzut na powierzchnię, krzywe, szwy, kosmyki. Tylko przy budowaniu. */
import { Clay, add, clamp, cross, dot, len, lerp, mul, noise, norm, sub, type Mix, type V3 } from '../../clay.ts';

/** Najbliższy punkt powierzchni bryły (o < 0 = pod nią, > 0 = nad nią). */
export function rzut(c: Clay, p: V3, o = 0): V3 { let q = p; for (let i = 0; i < 14; i++) q = sub(q, mul(c.grad(q, 0.004), (c.dist(q) - o) * 0.85)); return q; }
/** Z zewnątrz do powierzchni wzdłuż promienia od a w stronę b. */
export function promien(c: Clay, a: V3, b: V3, o = 0): V3 { const u = norm(sub(b, a)), L = len(sub(b, a)); let t = 0; for (let i = 0; i < 60 && t < L; i++) { const d = c.dist(add(a, mul(u, t))) - o; if (d < 0.0008) break; t += d * 0.7; } return add(a, mul(u, t)); }
/** Punkty co równy krok parametru na gładkiej krzywej. */
export function krzywa(pts: V3[], n: number): V3[] {
  const at = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  return Array.from({ length: n + 1 }, (_, q) => { const x = (q / n) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(x)), t = x - i, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); return [0, 1, 2].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)) as V3; });
}
/** Ściegi w poprzek linii leżącej na bryle `na`. */
export function sciegi(c: Clay, na: Clay, linia: V3[], n: number, dl: number, r: number, m: Mix) {
  const k = krzywa(linia, n); for (let i = 0; i < n; i++) { const p = rzut(na, lerp(k[i], k[i + 1], 0.5), r * 0.7), t = norm(sub(k[i + 1], k[i])), nn = na.grad(p, 0.006), w = norm(add(cross(t, nn), mul(t, (i % 2 ? 1 : -1) * 0.25))), a = rzut(na, add(p, mul(w, dl / 2)), -r * 0.6), b = rzut(na, add(p, mul(w, -dl / 2)), -r * 0.6), q = add(p, mul(nn, r * 0.5)); c.limb(a, q, r * 0.8, r, { ...m, k: 0.002 }).limb(q, b, r, r * 0.8, { ...m, k: r }); }
}
/** Linia przyklejona do bryły, np. świecący szew. */
export function linia(c: Clay, na: Clay, pts: V3[], n: number, r: number, m: Mix, o = 0) { const k = krzywa(pts, n).map(p => rzut(na, p, o)); for (let i = 0; i < n; i++) c.limb(k[i], k[i + 1], r, r, { ...m, k: i ? r : 0.001 }); }
/** Skołtuniony kosmyk: zwisa od a do b, w środku gruby jak filc, na końcu cienki. */
export function koltun(c: Clay, a: V3, b: V3, out: V3, r: number, m: Mix, bones: string[], s: number) {
  const w = (i: number) => noise(s * 3.7 + i * 1.9, s, i) - 0.5, mid = add(lerp(a, b, 0.45), mul(out, 1)), L = len(sub(b, a));
  c.tube([a, add(lerp(a, mid, 0.5), [w(1) * L * 0.1, L * 0.05, w(2) * L * 0.06]), add(mid, [w(3) * L * 0.16, 0, w(4) * L * 0.1]), add(lerp(mid, b, 0.6), [w(5) * L * 0.2, 0, w(6) * L * 0.12]), b], [r * 0.75, r, r * (1.05 + w(7) * 0.5), r * 0.72, r * 0.12], m, bones, 2);
}
/** Cienka błona rozpięta na trójkącie (pławna, skrzydło, strzęp płótna); r = połowa grubości. */
export function blona(a: V3, b: V3, c: V3, r: number): (p: V3) => number {
  const ab = sub(b, a), bc = sub(c, b), ca = sub(a, c), n = cross(ab, sub(c, a)), nn = dot(n, n) || 1e-12, bok = (p: V3, o: V3, e: V3) => { const q = sub(p, o), t = clamp(dot(q, e) / (dot(e, e) || 1e-12)); return len(sub(q, mul(e, t))); };
  return p => { const q = sub(p, a); return (dot(cross(ab, n), q) <= 0 && dot(cross(bc, n), sub(p, b)) <= 0 && dot(cross(ca, n), sub(p, c)) <= 0 ? Math.abs(dot(n, q)) / Math.sqrt(nn) : Math.min(bok(p, a, ab), bok(p, b, bc), bok(p, c, ca))) - r; };
}
