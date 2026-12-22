import { Vector3 } from 'three';
import type { Rig3 } from '../camera.ts';
import type { DemonRig } from '../demons/base.ts';
import type { At, Flux } from '../flux.ts';
import { COLD, PALE, R, V, WALL, clamp, ease, now, plate, roomAt, show, shove, state, val, veins } from './rites-kit.ts';

/**
 * Dusza: jasny sobowtór człowieka narysowany polem odległości. uX.x: rozciągnięcie w dół (0..1), uX.y: przerażenie rąk, uX.z: pochylenie. Tabliczka 2.2 x 3 m, stopy w y = -1.2.
 */
const SOUL = plate('dusza', /* glsl */`
  float cap(vec2 p, vec2 a, vec2 b, float r0, float r1){ vec2 d = b-a; float h = clamp(dot(p-a, d)/dot(d, d), 0., 1.); return length(p-a-d*h) - mix(r0, r1, h); }
  float un(float a, float b, float k){ float h = max(k-abs(a-b), 0.)/k; return min(a, b) - h*h*k*.25; }
  void main(){ vec2 p = vQ*vec2(1.1, 1.5) + vec2(0., 1.2); float low = smoothstep(1.15, -.25, p.y); float n = l_noise(vec3(p*vec2(3.2, 2.1) + vec2(0., uT*2.6), uS + uT*.9)) - .5, n2 = l_noise(vec3(p*7.5 + vec2(uS, uT*4.), uT)) - .5;
    p.x += uX.z*(p.y-1.)*.35 + n*(.06 + .42*low*low) + sin(p.y*5. - uT*9.)*.07*low; p.y += n2*.05; float w = uT*13.;
    float d = length((p - vec2(0., 1.74))*vec2(1., .86)) - .155; d = un(d, cap(p, vec2(0., 1.42), vec2(0., .95), .17, .12), .12);
    float a = uX.y; vec2 e1 = vec2(-.46, mix(1.2, 1.66, a)), h1 = vec2(-.5 + .05*sin(w), mix(.86, 2.12, a)), e2 = vec2(.45, mix(1.22, 1.6, a)), h2 = vec2(.56 + .05*sin(w*1.13 + 1.), mix(.9, 2.04, a));
    d = un(d, cap(p, vec2(-.17, 1.42), e1, .07, .05), .07); d = un(d, cap(p, e1, h1, .05, .055), .04); d = un(d, cap(p, vec2(.17, 1.42), e2, .07, .05), .07); d = un(d, cap(p, e2, h2, .05, .055), .04);
    float L = mix(.15, -.35, uX.x); d = un(d, cap(p, vec2(-.07, .95), vec2(-.1 + .1*sin(uT*7.), L), .1, .015), .1); d = un(d, cap(p, vec2(.07, .95), vec2(.12 + .12*sin(uT*6. + 2.), L - .06), .1, .012), .1);
    /* twarz: same dziury, wielkie oczy i krzyk */
    vec2 f = p - vec2(0., 1.74); float hole = min(length((f - vec2(-.06, .035))*vec2(1., .8)) - .034, length((f - vec2(.064, .04))*vec2(1., .74)) - .038); hole = min(hole, length((f - vec2(.004, -.08))*vec2(1., .62)) - .036*(.8 + .4*a));
    float in_ = smoothstep(.02, -.02, d), rim = exp(-abs(d)*19.), glow = exp(-max(d, 0.)*6.5); float fib = 1. - abs(l_noise(vec3(p.x*7. + n*3., p.y*2.2 + uT*3.2, uS))*2.-1.); fib *= fib;
    float eat = smoothstep(uK*1.15 - .3, uK*1.15 + .12, l_fbm(vec3(p*3.4 + vec2(0., uT), uS)) + .16); float k = in_*(.07 + .4*fib) + rim*(.55 + .45*fib) + glow*.05; k *= mix(eat, 1., .15) * smoothstep(1., .78, abs(vQ.x)) * smoothstep(1., .85, abs(vQ.y)); float dark = smoothstep(.012, -.012, hole); k *= 1. - dark*.92;
    k *= uP * l_soft(.35); if (k < .004) discard; gl_FragColor = vec4(mix(uA, uB, clamp(rim*.7 + fib*.25, 0., 1.))*k, in_*uP*(.16 + .5*dark)); }`);

/** Rozdarty pierścień: łuki światła, które pękają i odlatują. uX.x, uX.y: podłoga i strop w układzie tabliczki. */
const RING = plate('rozdarcie', /* glsl */`void main(){ float r = length(vQ), g = atan(vQ.y, vQ.x); vec2 c = vec2(cos(g), sin(g)); float n = l_fbm(vec3(c*1.7, uS + uT)) - .5, n2 = l_noise(vec3(c*3.4, uS*2. + uT*2.)); float q = (1.-(1.-uK)*(1.-uK)*(1.-uK))*.8 + .05; float d = abs(r - q - n*.3*(.3 + uK));
  float gap = smoothstep(.36 + uK*.4, .62 + uK*.4, n2), th = mix(.034, .01, uK); float a = (smoothstep(th, 0., d)*1.1 + exp(-d*24.)*.1) * gap * smoothstep(0., .12, uK); float ray = pow(l_noise(vec3(c*11., uS + 5.)), 5.)*smoothstep(q + .3, q, r)*smoothstep(q - .35, q, r)*1.4; a = (a + ray*(1.-uK)) * (1.-uK) * uP * smoothstep(1., .92, r) * smoothstep(uX.x, uX.x + .1, vQ.y) * smoothstep(uX.y, uX.y - .1, vQ.y) * l_soft(.4); if (a < .004) discard; gl_FragColor = vec4(mix(uA, uB, a)*a, a*.08); }`);

const up = (v: Vector3, y: number) => v.clone().setY(v.y + y);

/** Strach: zimne pasmo wychodzi z ust i piersi, rozciąga się i wpada w demona. */
export function harvest(f: Flux, d: DemonRig, from: At, amount: number) {
  const s = state(f), a = clamp(amount), col = d.flux, hot = d.flux2, chest = val(from).clone(), mouth = () => up(val(from), 0.42), heart = () => d.boneAt('chest'), L = chest.distanceTo(heart()), dur = clamp(0.55 + L * 0.045, 0.6, 1.05), dir = heart().sub(chest).normalize(), quiet = a < 0.22;
  // z ust: para oddechu ściągana w stronę demona; z piersi: światło
  f.burst({ kind: 'smoke', n: 2 + Math.round(a * 8), at: mouth, spread: 0.05, vel: dir.clone().multiplyScalar(1.9).setY(dir.y * 1.9 + 0.12), jit: 0.3, life: [0.35, 0.8], size: [0.04, 0.12 + 0.2 * a], color: PALE, color2: COLD, curl: 0.5, drag: 1.6, power: 0.16 + 0.2 * a, solid: 0.06 });
  if (!quiet) { f.light(() => up(val(from), 0.2), COLD, 2 + 8 * a, 3.6, 0.55, k => Math.sin(Math.PI * Math.min(1, k * 1.8 + 0.08))); f.orbit(() => up(val(from), -0.75), { n: 1 + Math.round(a * 2), dur: 0.32, r: 0.42, h: 1.2, speed: 11, grow: -0.7, width: 0.035 + 0.03 * a, color: COLD, color2: PALE, power: 0.6, len: 0.26, fade: 0.25 }); }
  const thread = (start: At, width: number, power: number, lag: number, arc: number) => {
    const p0 = val(start).clone(), side = R(-1, 1) * (0.2 + 0.25 * a), sw = R(0.8, 1.6), g0 = R(0, 6.3), t = V();
    f.after(lag, () => f.braid((e, o) => { const b = heart(), q = 1 - e, x = q * q, y = 2 * q * e, z = e * e; t.lerpVectors(p0, b, 0.4); t.y += arc; t.z += 0.55 + side; o.set(p0.x * x + t.x * y + b.x * z, p0.y * x + t.y * y + b.y * z, p0.z * x + t.z * y + b.z * z); const w = Math.sin(Math.PI * e) * 0.14; o.x += Math.cos(g0 + e * 6.3 * sw) * w; o.y += Math.sin(g0 + e * 6.3 * sw) * w; },
      { n: 1, dur, width, power, len: 0.5, color: COLD, color2: PALE, pace: k => k * k * (0.55 + 0.45 * k), fade: 0.35, solid: 0.05 }));
  };
  thread(mouth, 0.03 + 0.05 * a, 0.62 + 0.35 * a, 0, R(0.35, 0.7)); const n = Math.round(a * 5); for (let i = 0; i < n; i++) thread(i % 2 ? from : mouth, R(0.02, 0.05) + 0.03 * a, 0.55 + 0.4 * a, 0.05 + i * 0.045, R(0.1, 1));
  f.after(0.08, () => f.burst({ kind: 'dot', n: 2 + Math.round(a * 12), at: from, spread: 0.16, vel: dir.clone().multiplyScalar(L / dur), jit: 0.45, life: [dur * 0.55, dur * 0.95], size: [0.026, 0.012], color: PALE, color2: col, power: 1.1, drag: 0.05, curl: 0.3, delay: 0.22 }));
  // połknięcie: demon na moment tężeje od środka. Gdy boi się kilka osób naraz, wystarczy jedno
  const last = s.fed.get(d) ?? -9; if (now() - last < 0.12) return; s.fed.set(d, now());
  f.after(dur, () => { const c = heart(); f.light(heart, hot, 2 + 5 * a, 3.4, 0.45); f.burst({ kind: 'spark', n: 4 + Math.round(a * 16), at: c, spread: 0.6 + 0.3 * a, out: -3.6, jit: 0.2, life: [0.12, 0.22], size: [0.022, 0.01], color: PALE, color2: col, power: 1.3, drag: 0.3 }); if (a > 0.4) { f.wave(c, 1.2 + a, 0.16 + 0.14 * a, 0.42); f.orbit(d.obj.position, { n: 2 + Math.round(a * 2), dur: 0.5, r: 0.5, h: 1.6, speed: 9, grow: 0.7, width: 0.05, color: col, color2: hot, power: 0.65, len: 0.32 }); } });
}

/** Panika: ze strachu dusza wyskakuje z ciała, wisi chwilę na nitce i ciało wciąga ją z powrotem w biegu. */
export function panic(f: Flux, _cam: Rig3, head: At) {
  const s = state(f), at = () => val(head), p = at().clone(), calm = f.calm, side = Math.random() < 0.5 ? -1 : 1, DUR = 1.25, off = V(), t0 = now(), room = roomAt(s, up(p, -0.6)), feet = () => up(at(), -1.95);
  f.burst({ kind: 'spark', n: 12, at: up(p, -0.6), spread: 1.3, out: -8, jit: 0.2, life: [0.08, 0.14], size: [0.024, 0.01], color: PALE, color2: COLD, power: 0.8, drag: 0.1 });
  const lift = (t: number) => { const j = ease(0.02, 0.2, t), back = ease(0.78, 1.12, t), h = (0.62 + 0.07 * Math.sin(t * 21)) * j * (1 - back); return off.set(side * 0.8 * j * (1 - back), h, 0.45 * j * (1 - back)); };
  const soul = () => feet().add(lift(now() - t0)).add(V(0, 1.2, 0));
  f.after(0.06, () => {
    show(f, SOUL, { at: soul, w: 2.2, h: 3, dur: DUR, order: 6, color: '#3c98ff', color2: PALE, power: k => 1.05 * ease(0, 0.05, k) * (1 - ease(0.8, 1, k)), each: (q, _k, t) => { q.u.uX.value.set(ease(0.7, 1.1, t), ease(0.02, 0.16, t) * (1 - 0.6 * ease(0.75, 1.1, t)), side * (0.25 * Math.sin(t * 15) + ease(0.75, 1.1, t) * 0.8), 0); q.u.uK.value = ease(0.72, 1.25, t) * 0.75; } });
    const ring = (size: number, dur: number, power: number, color: string) => { const c = up(p, -0.55), lo = ((room?.box.y0 ?? p.y - 2) - c.y) / (size / 2), hi = ((room?.box.y1 ?? p.y + 1.4) - c.y) / (size / 2); show(f, RING, { at: c, w: size, h: size, dur, color, color2: PALE, power: () => power, order: 5, each: q => { q.u.uX.value.set(lo, hi, 0, 0); } }); };
    ring(4.4, 0.55, 0.42, COLD); f.after(0.09, () => ring(2.8, 0.45, 0.28, '#3f86ff'));
    f.wave(up(p, -0.5), 3.6, 0.62, 0.65); f.jolt(0.34); f.rip(0.3); f.light(soul, '#7ab8ff', calm ? 4 : 7, 6.5, 1.1, k => (1 - k) ** 0.8); shove(room, p, 3.2, 0.55); if (!calm) room?.flicker(0.3);
    veins(f, room, V(p.x, p.y - 0.4, WALL), '#4f9dff', { r: k => 0.5 + 3.4 * ease(0, 0.4, k), k: k => 0.55 * ease(0, 0.06, k) * (1 - ease(0.15, 1, k)), dur: 1 });
    f.burst({ kind: 'spark', n: 16, at: up(p, -0.3), spread: 0.2, out: 5, life: [0.25, 0.65], size: [0.026, 0.01], color: PALE, color2: COLD, power: 1.1, drag: 2, grav: 2 }); f.burst({ kind: 'smoke', n: 8, at: up(p, -0.6), spread: 0.3, out: 1.2, vel: V(0, 0.8, 0.2), life: [0.6, 1.2], size: [0.12, 0.5], color: '#4f93e0', color2: '#8cc0ff', curl: 0.9, power: 0.28, solid: 0.12 });
    // nitka trzyma duszę przy ciele
    f.tether(() => up(at(), -0.7), () => soul().add(V(0, 0.1, 0)), { n: 3, dur: 1.0, width: 0.045, wild: 0.14, color: '#4fa4ff', color2: PALE, power: 0.75, fade: 0.25 }); f.trail(() => soul().add(V(0, 0.4, 0)), 1.05, { width: 0.16, color: '#3c98ff', color2: '#9fd0ff', power: 0.35, len: 0.4, wild: 0.6 });
  });
  // za biegnącym ciągną się strzępy
  f.after(1.0, () => { for (let i = 0; i < (calm ? 1 : 3); i++) { const y = [-0.45, -0.8, -0.2][i], z = R(-0.12, 0.12); f.trail(() => up(at(), y).add(V(0, 0, z)), 2.6 + i * 0.3, { color: '#4fa4ff', color2: PALE, width: [0.12, 0.08, 0.05][i], power: 0.6, len: 0.75 + 0.15 * i, wild: 0.75, fade: 0.9 }); } f.stream({ kind: 'smoke', rate: 9, dur: 2.6, at: () => up(at(), -0.7), spread: 0.18, vel: V(0, 0.25, 0), life: [0.6, 1.2], size: [0.1, 0.42], color: '#9fd0ff', curl: 0.7, power: 0.3, solid: 0.14 }); f.stream({ kind: 'dot', rate: 9, dur: 2.6, at: () => up(at(), -0.6), spread: 0.25, life: [0.5, 1.1], size: [0.028, 0.01], color: PALE, color2: COLD, power: 1, curl: 0.6 }); });
}

/** Człowiek wsiąka w noc: chłodny obłok połyka sylwetkę, resztka strachu ulatuje w górę. */
export function gone(f: Flux, at: Vector3) {
  const g = V(at.x, at.y - 0.95, at.z); f.burst({ kind: 'smoke', n: 16, at, spread: V(0.4, 0.9, 0.3), vel: V(0, 0.15, 0), out: 0.35, life: [1.2, 2.4], size: [0.35, 0.95], color: '#1b2942', color2: '#0b1220', curl: 0.5, power: 0.5, solid: 0.7 }); f.burst({ kind: 'smoke', n: 9, at: g, spread: V(0.9, 0.08, 0.4), out: 0.6, life: [1.2, 2.4], size: [0.3, 0.9], color: '#6d8cbd', curl: 0.35, power: 0.22, solid: 0.3 });
  for (let i = 0; i < 3; i++) { const x = R(-0.2, 0.2), t0 = now(), h = R(1.8, 2.8), w = R(0, 6); f.trail(() => { const t = now() - t0; return V(at.x + x + Math.sin(t * 2.6 + w) * 0.28 * t, at.y - 0.2 + (t / 1.3) ** 1.5 * h, at.z + Math.cos(t * 2.1 + w) * 0.2 * t); }, 1.3, { color: '#86b9ec', color2: PALE, width: 0.05, power: 0.6, len: 0.6, wild: 0.5, fade: 0.8 }); }
  f.burst({ kind: 'dot', n: 12, at, spread: V(0.25, 0.7, 0.2), vel: V(0, 0.7, 0), life: [0.8, 1.9], size: [0.03, 0.01], color: PALE, color2: '#6d9fe0', power: 0.9, curl: 0.8 }); f.light(at, '#9cc6ff', 4, 4, 0.7);
}
