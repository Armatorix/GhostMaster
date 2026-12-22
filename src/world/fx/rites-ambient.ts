import { BufferAttribute, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, type Vector4 } from 'three';
import type { Flux } from '../flux.ts';
import { fxMat, toFx } from '../fxlayer.ts';
import type { Room3 } from './index.ts';
import { R, V, now, state, warm } from './rites-kit.ts';

/** Życie domu, gdy nic się nie dzieje: ćmy i kurz pod lampami, chłód przy podłodze, nitki z opętanych mebli. Stożki światła rysuje dom (house/haze.ts). */
const MAX = 40, FULL = 13;
interface Moth { a: number; b: number; w: number; r: number; dart: number; seed: number }
interface Air { geo: InstancedBufferGeometry; at: InstancedBufferAttribute; set: InstancedBufferAttribute; tint: InstancedBufferAttribute; moths: Map<string, Moth[]> }
const ALL = new WeakMap<Flux, Air>();

function build(f: Flux): Air {
  const geo = new InstancedBufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const make = (name: string, n: number) => { const b = new InstancedBufferAttribute(new Float32Array(MAX * n), n); b.setUsage(DynamicDrawUsage); geo.setAttribute(name, b); return b; }, at = make('aAt', 4), set = make('aSet', 3), tint = make('aTint', 3); geo.instanceCount = 0;
  // aAt: miejsce i moc. aSet: ziarno, obrót, wielkość
  const m = toFx(new Mesh(geo, fxMat({ side: DoubleSide,
    vert: /* glsl */`uniform vec2 fRes; attribute vec4 aAt; attribute vec3 aSet, aTint; varying vec2 vQ; varying vec4 vT; varying float vS;
      void main(){ vQ = position.xy; vS = aSet.x; vT = vec4(aTint, aAt.w); vec4 mv = viewMatrix * vec4(aAt.xyz, 1.); float px = 2.*max(.1, -mv.z)/(projectionMatrix[1][1]*fRes.y), s = max(aSet.z, px*1.5), flap = .22 + .78*abs(sin(fClock*27. + aSet.x*40.)), c = cos(aSet.y), n = sin(aSet.y); vT.w *= min(1., aSet.z/s*1.3); mv.xy += mat2(c, n, -n, c)*vec2(position.x*flap, position.y)*s; gl_Position = projectionMatrix * mv; }`,
    frag: /* glsl */`varying vec2 vQ; varying vec4 vT; varying float vS;
      void main(){ vec2 q = vec2(abs(vQ.x), vQ.y); float w = smoothstep(.62, .5, length((q - vec2(.42,.2))*vec2(1.,1.2))) + smoothstep(.38, .27, length(q - vec2(.3,-.4))); float a = min(1., w)*(.65 + .35*l_noise(vec3(q*6., vS*9.))) + smoothstep(.12,.05,q.x)*step(abs(vQ.y),.5); a = min(a, 1.)*l_soft(.1); if (a < .01) discard; gl_FragColor = vec4(vT.rgb*a*vT.w, a*.85); }` })));
  m.frustumCulled = false; m.renderOrder = 0; f.obj.add(m); return { geo, at, set, tint, moths: new Map() };
}
const lampsOf = (r: Room3): Vector4[] => [r.cell.u.lLampA.value, r.cell.u.lLampB.value].filter(l => l.x || l.y);

export function ambient(f: Flux, rooms: Room3[], dt: number) {
  const s = state(f); s.rooms = rooms; if (!s.warm) { s.warm = true; warm(f); f.floors = rooms.map(r => r.box); } let air = ALL.get(f); if (!air) ALL.set(f, (air = build(f))); const t = now(), calm = f.calm; let n = 0;
  const put = (x: number, y: number, z: number, p: number, seed: number, turn: number, size: number) => { if (n >= MAX) return; air.at.setXYZW(n, x, y, z, p); air.set.setXYZ(n, seed, turn, size); air.tint.setXYZ(n, 0.95, 0.72, 0.42); n++; };
  const often = (key: string, rate: number) => { const v = (s.acc[key] ?? Math.random()) + rate * dt; s.acc[key] = v % 1; return v >= 1; };
  const lit: Vector4[] = [], dark: Room3[] = [];
  for (const r of rooms) {
    const ls = lampsOf(r); if (!r.lit || !ls.length) dark.push(r);
    ls.forEach((l, i) => {
      const p = l.w / FULL; if (p < 0.02) return; if (r.lit) lit.push(l);
      // ćmy: krążą po powyginanej orbicie, co jakiś czas uderzają w klosz
      const key = `${r.id}${i}`; let ms = air.moths.get(key); if (!ms) air.moths.set(key, (ms = Array.from({ length: Math.random() < 0.45 ? 2 : 1 }, () => ({ a: R(0, 6.3), b: R(0, 6.3), w: R(2.2, 4.2) * (Math.random() < 0.5 ? -1 : 1), r: R(0.24, 0.5), dart: R(0, 3), seed: Math.random() }))));
      for (const m of ms) { if (dt > 0) { m.a += m.w * dt * (0.7 + 0.6 * Math.sin(t * 1.7 + m.b)); m.dart -= dt; if (m.dart < -0.25) m.dart = R(1, 4); } const q = m.dart < 0 ? 0.35 : 1, rr = m.r * q * (1 + 0.35 * Math.sin(t * 2.3 + m.b)), x = l.x + Math.cos(m.a) * rr, y = l.y - 0.16 + Math.sin(m.a * 1.7 + m.b) * 0.2 * q, z = l.z + 0.1 + Math.sin(m.a) * rr * 0.8; put(x, y, z, 0.5 * p, m.seed, Math.cos(m.a * 1.3) * 0.9, 0.05); }
    });
  }
  air.geo.instanceCount = n; for (const b of [air.at, air.set, air.tint]) { b.clearUpdateRanges(); b.addUpdateRange(0, n * b.itemSize); b.needsUpdate = n > 0; }
  if (dt <= 0) return;
  // cały dom razem: kurz do 12, mgła do 3, nitki i iskry do 8 cząstek na sekundę
  if (lit.length && often('kurz', calm ? 6 : 12)) { const l = lit[(Math.random() * lit.length) | 0], h = R(0.25, 2.1), w = 0.15 + h * 0.5; f.burst({ kind: 'dot', n: 1, at: V(l.x + R() * w, l.y - h, l.z + R(-0.6, 1) * w), spread: 0.02, vel: V(0, -0.03, 0), jit: 0.05, life: [4, 7], size: [0.014, 0.014], color: '#ffd59a', color2: '#d79a58', power: 0.85, curl: 0.09, drag: 0.4 }); }
  if (dark.length && often('chlod', Math.min(3, dark.length * 0.9))) { const b = dark[(Math.random() * dark.length) | 0].box; f.burst({ kind: 'smoke', n: 1, at: V(R(b.x0 + 0.6, b.x1 - 0.6), b.y0 + 0.14, R(-3.4, -0.5)), spread: 0.1, vel: V(R(-0.12, 0.12), 0.01, 0), jit: 0.03, life: [4, 6.5], size: [0.5, 1.25], color: '#7f9ccc', color2: '#4d6592', power: 0.16, solid: 0.13, curl: 0.06, spin: 0.15 }); }
  for (const [d, h] of s.homes) {
    h.next -= dt; if (h.next > 0 || d.show < 0.4) continue; h.next = R(0.5, 1.15) * Math.max(1, s.homes.size * 0.5) * (calm ? 1.8 : 1); const p = h.prop, w = p ? p.w * 0.46 : 0.4, hh = p ? p.h * 0.48 : 0.4, left = Math.random() < 0.5 ? -1 : 1, top = Math.random() < 0.55, x = top ? R(-w, w) : left * w, y = top ? hh : R(-hh, hh), t0 = t, T = R(1.3, 2), k = R(0, 6.3), sw = R(0.08, 0.2), rise = R(0.55, 1.1), o = V();
    f.trail(() => { const e = Math.min(1, (now() - t0) / T); return o.set(h.at.x + x + Math.sin(e * 5 + k) * sw * (0.3 + e) + (top ? 0 : left * 0.25 * e), h.at.y + y + rise * e * (0.5 + 0.5 * e), h.at.z + 0.12 + Math.cos(e * 4.3 + k) * sw); }, T, { color: d.flux, color2: d.flux2, width: R(0.02, 0.042), power: 0.5, len: 1.15, wild: 0.18, fade: 1.1 });
    f.burst({ kind: 'dot', n: 2, at: V(h.at.x + x, h.at.y + y, h.at.z + 0.1), spread: 0.12, vel: V(0, 0.35, 0), life: [0.9, 1.9], size: [0.022, 0.008], color: d.flux2, color2: d.flux, power: 0.9, curl: 0.5 });
  }
}
