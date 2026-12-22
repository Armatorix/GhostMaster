import { Color, Vector3 } from 'three';
import type { DemonRig } from '../demons/base.ts';
import type { Flux } from '../flux.ts';
import type { Room3 } from './index.ts';
import { R, V, WALL, clamp, ease, now, plate, roomAt, show, shove, state, veins } from './rites-kit.ts';

/** Czoło strumienia: nie kula, tylko warkocz światła z nitkami rwanymi do tyłu. uX.xy: kierunek lotu na ekranie. */
const HEAD = plate('glowa', /* glsl */`void main(){ vec2 d = normalize(uX.xy + 1e-4), q = vec2(dot(vQ, d), dot(vQ, vec2(-d.y, d.x))); float back = max(0., -q.x), n = l_noise(vec3(q.x*2.2 + uT*9., q.y*5., uS + uT*2.)); float w = .13 + back*.42; float y = q.y + (n-.5)*.5*back;
  float r = length(vec2(q.x*1.5 - .25, q.y*2.4)); float comb = 1. - abs(l_noise(vec3(q.x*1.2 + uT*7., y*9., uS))*2.-1.); float a = exp(-r*r*16.)*1.5 + exp(-y*y/(w*w))*smoothstep(1., .1, back)*step(q.x, .2)*smoothstep(.2, .0, q.x)*comb*comb*.75; a *= smoothstep(1., .7, length(vQ))*uP*l_soft(.35); if (a < .004) discard;
  gl_FragColor = vec4(mix(uA, uB, clamp(exp(-r*r*20.) + comb*.2, 0., 1.))*a, a*.12); }`);

const q0 = V(), q1 = V();
/** Tor lotu: esowata krzywa przez dom, wybrzuszona w stronę otwartej ściany, żeby strumień nie chował się za meblami. */
function flight(a: Vector3, b: Vector3) {
  const d = b.clone().sub(a), L = Math.max(1.5, d.length()), n = V(-d.y, d.x, 0).normalize(), s = (n.y > 0 ? 1 : -1) * clamp(L * 0.26, 0.9, 3.2), z = clamp(1 + L * 0.09, 1, 2.3);
  const p1 = a.clone().addScaledVector(d, 0.2).addScaledVector(n, s).add(V(0, 0.5, z)), p2 = b.clone().addScaledVector(d, -0.26).addScaledVector(n, -s * 0.55).add(V(0, 0.25, z * 0.9));
  return { L, at: (e: number, o: Vector3) => { const u = 1 - e; return o.set(0, 0, 0).addScaledVector(a, u * u * u).addScaledVector(p1, 3 * u * u * e).addScaledVector(p2, 3 * u * e * e).addScaledVector(b, e * e * e); } };
}
/** Wciąga ciało (dir w świecie, w metrach). Kierunek przelicza na układ demona, bo wciąganie działa przed obrotem. */
export function pull(d: DemonRig, dir: Vector3, w: number) { const v = q0.copy(dir).applyAxisAngle(q1.set(0, 1, 0), -d.obj.rotation.y); d.g.sPull.value.set(v.x, v.y, v.z, w); }

export function travel(f: Flux, d: DemonRig, a: Vector3, b: Vector3, arrive: () => void) {
  const s = state(f), was = d.show > 0.15, calm = f.calm; s.homes.delete(d); const col = d.flux, hot = d.flux2, grey = '#8d8577', path = flight(a, b), WAIT = was ? 0.12 : 0.02, dur = clamp(0.52 + path.L * 0.013, 0.56, 0.7), src = roomAt(s, a), z0 = a.clone();
  // zapowiedź: ciało tężeje, drobiny i światło zbiegają się do piersi
  if (was) {
    const dir = path.at(0.3, V()).sub(a).multiplyScalar(0.7).clampLength(1.1, 2.2); d.glow.power = 5;
    f.burst({ kind: 'spark', n: 22, at: a, spread: 1.5, out: -7, jit: 0.2, life: [0.1, 0.17], size: [0.03, 0.012], color: hot, color2: col, power: 1.4, drag: 0.2 }); f.light(a, col, 13, 6, 0.42, k => Math.sin(Math.PI * Math.min(1, k * 1.6)));
    f.loop(0.4, (_dt, k) => { pull(d, dir, ease(0.12, 0.85, k)); d.show = Math.min(d.show, 1 - ease(0.3, 0.95, k)); }, () => { d.show = Math.min(d.show, 0.02); d.g.sPull.value.w = 0; });
    veins(f, src, a.clone().setZ(WALL), col, { r: k => 0.6 + 2.6 * ease(0, 0.5, k), k: k => 0.75 * ease(0, 0.12, k) * (1 - ease(0.2, 1, k)), dur: 1.3 }); shove(src, a, 2.4, 0.35);
  }
  f.after(WAIT, () => {
    if (was) { f.wave(a, 1.9, 0.34, 0.45); f.jolt(0.14); f.burst({ kind: 'smoke', n: 16, at: z0, spread: 0.45, out: 0.9, vel: V(0, 0.5, 0.3), life: [0.7, 1.5], size: [0.16, 0.62], color: col, color2: hot, curl: 0.9, power: 0.55, solid: 0.42 }); f.burst({ kind: 'spark', n: 26, at: z0, spread: 0.3, out: 3.2, life: [0.25, 0.7], size: [0.028, 0.01], color: hot, color2: col, power: 1.7, grav: 2.5, curl: 1.2 }); }
    // głowa pierwsza, strzępy ciała za nią, skręcone w warkocz
    const swell = (e: number) => 0.05 + (0.34 + path.L * 0.012) * Math.sin(Math.PI * Math.min(1, e * 1.04)) ** 0.7 * (1 - 0.45 * e), pace = (k: number) => k * k * (2.2 - 1.2 * k), look = { color: col, color2: hot };
    f.braid(path.at, { ...look, n: calm ? 6 : 10, dur, width: 0.13, power: 0.8, len: 0.42, r: swell, turns: 0.9 + path.L * 0.09, lag: 0.016, pace, fade: 0.5 });
    f.braid(path.at, { ...look, n: calm ? 3 : 7, dur: dur * 1.04, width: 0.035, power: 1.15, len: 0.55, r: e => swell(e) * 1.7, turns: 1.6 + path.L * 0.12, lag: 0.03, pace, fade: 0.6 });
    const head = V(), prev = path.at(0, V()), vel = V(), tail = V(); let room: Room3 | null = src, seen = src; path.at(0, head);
    show(f, HEAD, { at: head, w: 1.9, h: 1.9, dur, color: col, color2: hot, power: k => 1.5 * ease(0, 0.12, k), order: 6, each: p => { p.u.uX.value.set(vel.x, vel.y, 0, 0); } });
    f.light(head, col, calm ? 8 : 15, 6.5, dur + 0.12, () => 1);
    let puff = 0, spark = 0;
    f.loop(dur, (dt, k) => {
      if (dt <= 0) return; prev.copy(head); path.at(pace(k), head); vel.subVectors(head, prev).divideScalar(dt); tail.copy(vel).multiplyScalar(0.1).add(V(0, 0.35, 0));
      puff += dt * (calm ? 26 : 58); while (puff >= 1) { puff--; f.burst({ kind: 'smoke', n: 1, at: q0.lerpVectors(prev, head, Math.random()), spread: 0.16, vel: tail, jit: 0.35, life: [0.6, 1.35], size: [0.12, 0.6], color: col, color2: hot, curl: 0.8, power: 0.45, solid: 0.34, drag: 2.4 }); }
      spark += dt * (calm ? 30 : 95); while (spark >= 1) { spark--; f.burst({ kind: 'spark', n: 1, at: q0.lerpVectors(prev, head, Math.random()), spread: 0.2, vel: tail, out: 1.1, jit: 0.8, life: [0.25, 0.85], size: [0.024, 0.008], color: hot, color2: col, power: 1.6, grav: 2.2, curl: 0.9, drag: 1.6 }); }
      // przebicie przez ścianę albo strop: tynk, mignięcie lampy, żyły biegnące za głową
      const r = roomAt(s, head); if (r === room) return; room = r; if (!r || r === seen) return; seen = r; const wall = V(), hit = head.clone();
      veins(f, r, () => { if (room === r) wall.set(head.x, head.y, WALL); return wall; }, col, { r: q => 1.1 + 1.6 * ease(0, 0.35, q), k: q => 0.85 * ease(0, 0.08, q) * (1 - ease(0.25, 1, q)), dur: 1.15 }); wall.set(head.x, head.y, WALL);
      if (!calm) r.flicker(0.16); shove(r, hit, 2, 0.4); f.burst({ kind: 'smoke', n: 5, at: hit, spread: 0.2, out: 0.7, life: [0.5, 1.1], size: [0.1, 0.42], color: grey, solid: 0.5, power: 0.12, grav: 0.6 }); f.burst({ kind: 'shard', n: 6, at: hit, spread: 0.14, out: 1.8, life: [0.5, 1], size: [0.035, 0.03], color: grey, solid: 0.9, power: 0.3, grav: 7, spin: 6 }); f.burst({ kind: 'spark', n: 12, at: hit, out: 2.6, life: [0.2, 0.5], size: [0.026, 0.01], color: hot, color2: col, power: 1.7, grav: 3 });
    });
    f.after(dur, () => { d.g.sPull.value.w = 0; arrive(); });
  });
}

/** Korzenie ektoplazmy: biegną od mebla po ścianie, a na dole zaginają się na podłogę. */
function roots(f: Flux, p: Vector3, floor: number, col: Color, hot: Color, n: number, far: number) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + R(-0.35, 0.35), L = far * R(0.55, 1.1), w = R(0.12, 0.3), h = R(3, 6), s = R(0, 9), dur = R(0.4, 0.62), t0 = now(), o = V();
    f.trail(() => { const e = 1 - (1 - clamp((now() - t0) / dur)) ** 2.4, g = a + Math.sin(e * h + s) * w; o.set(p.x + Math.cos(g) * L * e, p.y + Math.sin(g) * L * e * 0.8, WALL); if (o.y < floor + 0.04) { o.z = Math.min(-0.2, WALL + (floor + 0.04 - o.y) * 1.3); o.y = floor + 0.04; } return o; }, dur, { color: col, color2: hot, width: R(0.03, 0.06), power: 0.9, len: 0.42, wild: 0.05, fade: 0.8 });
  }
}

export function arrive(f: Flux, d: DemonRig, at: Vector3, room: Room3) {
  const s = state(f), col = d.flux, hot = d.flux2, calm = f.calm, prop = [...room.props].sort((x, y) => Math.hypot(x.at.x - at.x, (x.at.y - at.y) * 0.6) - Math.hypot(y.at.x - at.x, (y.at.y - at.y) * 0.6))[0] ?? null, p = prop ? prop.at.clone() : at.clone().setZ(WALL + 0.4), floor = room.box.y0, dir = V(); s.homes.set(d, { room, prop, at: p, next: 0.6 });
  // uderzenie: mebel łapie ducha
  prop?.kick(0.75); f.after(0.22, () => prop?.kick(0.4)); f.wave(p, 2.6, 0.5, 0.6); f.jolt(0.2); f.light(p, col, 19, 7, 0.9); if (!calm) room.flicker(0.12);
  veins(f, room, p.clone().setZ(WALL), col, { r: k => 0.4 + 5 * (1 - (1 - k) ** 2.2), k: k => 0.8 * ease(0, 0.05, k) * (1 - ease(0.12, 0.85, k)), dur: 1.9 }); roots(f, p, floor, col, hot, calm ? 5 : 10, 2.4);
  f.burst({ kind: 'spark', n: 34, at: p, spread: 0.25, vel: V(0, 0.6, 1), out: 3.6, life: [0.3, 0.8], size: [0.03, 0.01], color: hot, color2: col, power: 1.7, grav: 4, drag: 1.5 }); f.burst({ kind: 'smoke', n: 14, at: p, spread: V(0.5, 0.4, 0.2), vel: V(0, 0.2, 1.1), out: 0.8, life: [0.7, 1.5], size: [0.16, 0.7], color: col, color2: hot, curl: 0.9, power: 0.45, solid: 0.4 });
  // wypływanie: ciało wyciąga się z mebla, wiruje i gęstnieje
  const mid = () => d.obj.position.clone().setY(d.obj.position.y + 0.95); f.tether(p, mid, { n: calm ? 2 : 4, dur: 0.42, width: 0.11, wild: 0.26, color: col, color2: hot, power: 0.8, fade: 0.35 });
  f.loop(0.62, (_dt, k) => { dir.copy(p).sub(d.obj.position).setY(p.y - at.y).multiplyScalar(1.05); pull(d, dir, 1 - ease(0.05, 0.95, k)); }, () => { d.g.sPull.value.w = 0; });
  f.after(0.1, () => f.orbit(d.obj.position, { n: calm ? 2 : 5, dur: 0.65, r: 0.95, h: 1.7, speed: 9, grow: -0.62, width: 0.075, color: col, color2: hot, power: 0.75, len: 0.36, fade: 0.55 }));
  f.after(0.55, () => { const c = mid(); f.wave(c, 1.5, 0.2, 0.4); f.light(c, hot, 5, 4, 0.4); f.burst({ kind: 'dot', n: 16, at: c, spread: V(0.5, 0.8, 0.3), vel: V(0, 0.7, 0), life: [0.6, 1.4], size: [0.035, 0.01], color: hot, color2: col, power: 1.2, curl: 0.7 }); f.burst({ kind: 'smoke', n: 7, at: d.obj.position, spread: V(0.6, 0.05, 0.3), out: 1.1, life: [0.7, 1.4], size: [0.14, 0.55], color: col, power: 0.3, solid: 0.35 }); });
}
