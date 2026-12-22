import type { Vector3 } from 'three';
import type { FxCall, Room3 } from '../index.ts';
import { BILL, BLOB, V, bolt, bone, boom, clamp, ease, env, folk, gather, hull, kind, lampAt, mid, mood, pick, prey, ring, rnd, shove, show, spot, spread, thing, things, veins, wide } from './common.ts';
import { items } from './items.ts';

const BLUE = '#4f8dff', AMBER = '#ffb347';
/** Oczy z płomieni: dwie łezki ognia z błękitnym rdzeniem. uP.x: rozwarcie, uP.y: rozstaw. */
const FEYES = kind({ id: 'oczy-plomienie', geo: 'quad', vert: BILL, frag: /* glsl */`varying vec2 vQ; void main(){ vec2 p = vQ*vec2(1.35,1.35); float s = sign(p.x); p.x = abs(p.x) - uP.y; p.y += .22; float n = l_noise(vec3(p.x*4. + s*7. + uS*30., p.y*2.6 - fClock*3.6, fClock*1.1)) - .5; p.x += n*.24*smoothstep(-.2, .7, p.y); float w = .33*uP.x*sqrt(max(0., 1.-pow(clamp((p.y-.12)/.55, -1., 1.), 2.)))*(1. - .7*smoothstep(-.1,.75,p.y)); float d = abs(p.x) - w; float in_ = smoothstep(.06, -.08, d)*step(-.45, p.y), core = smoothstep(.17, .02, length((p - vec2(0.,-.1))*vec2(1.3,.8)))*uP.x; float g = exp(-length(p*vec2(1.,.8))*3.6)*smoothstep(1., .5, length(vQ)); float pu = smoothstep(.065, .03, length((p - vec2(0.,-.12))*vec2(1.,.3)))*step(.4, uP.x); float a = uA*l_soft(.4); gl_FragColor = vec4((uC*(in_*.8 + g*.25*uP.x) + uC2*core*1.3)*(1.-pu)*a, max(core*.25, pu*.95)*a); }` });
/** Płomyk: kropla ognia z błękitnym sercem. uP.x: wyciągnięcie w górę. */
const ORB = kind({ id: 'plomyk', geo: 'quad', vert: BILL, frag: /* glsl */`varying vec2 vQ; void main(){ vec2 p = vQ; float y = p.y + .35; float n = l_fbm(vec3(p.x*2.4 + uS*40., p.y*1.7 - fClock*2.9, fClock*.8 + uS*9.)); p.x += (n-.45)*.5*smoothstep(-.3, .8, p.y); float w = .36*(1.-smoothstep(-.1, 1.15*uP.x, y))*smoothstep(-.42, -.05, y - .05); float d = abs(p.x) - w; float in_ = smoothstep(.1, -.16, d), heart = smoothstep(.27, .03, length((p - vec2(0.,-.3))*vec2(1.,.9))); float g = exp(-length((p - vec2(0.,-.2))*vec2(1.,.8))*3.4)*smoothstep(1., .45, length(vQ)); float a = uA*l_soft(.3); gl_FragColor = vec4((uC*(in_*1.1 + g*.45) + uC2*heart*1.5 + vec3(1.,.95,.8)*in_*heart*.5)*a, in_*.1*a); }` });
const lampSpark = (c: FxCall, r: Room3, n: number, k = 1) => { const p = lampAt(r); c.flux.burst({ kind: 'spark', n, at: p, spread: 0.08, out: 2.6 * k, vel: V(0, -0.4, 0), grav: 6, drag: 0.6, life: [0.35, 0.95], size: [0.028, 0.012], color: '#ffd9a0', color2: AMBER, power: 2.4 }); show(c, BLOB, { at: p, size: 2.1 * k, ttl: 0.22, fade: [0.01, 0.18], color: AMBER, color2: '#fff0cf', p: [0, 0.3, 1.3], order: 6 }); };

// ------------------------------------------------------------------ Mruganie: gdy gaśnie, coś patrzy
function flicker(c: FxCall) {
  const r = c.room, vs = folk(c), offs: [number, number][] = c.calm ? [[0.2, 0.9]] : [[0.14, 0.3], [0.68, 0.42], [1.36, 0.62]]; gather(c, lampAt(r), { n: 16, r: 1.3, t: 0.14 }); bolt(c, bone(c, 'head'), lampAt(r), { ttl: 0.16, wide: 0.05, jag: 0.25, arms: 2, reach: 0.4, power: 0.9, again: 1 });
  offs.forEach(([t, d], i) => {
    mood(c, r, { lamp: 0.985, gloom: 0.7, delay: t, in: c.calm ? 0.4 : 0.03, hold: d, out: c.calm ? 0.4 : 0.03 }); if (!c.calm) c.flux.after(t + d + 0.04, () => { lampSpark(c, r, 14, 0.8); if (i === offs.length - 1) boom(c, lampAt(r), 1.8, 0.3); });
    const n = 3 + i * 2, near = 0.25 + i * 0.3; for (let q = 0; q < n; q++) { const v = vs[q % Math.max(1, vs.length)], home = V(r.box.x0 + ((q + rnd(0.25, 0.75)) / n) * wide(r), r.box.y0 + rnd(0.5, 2.7), rnd(-4, -3)), p = v ? home.lerp(v.head().add(V(rnd(-1.2, 1.2), rnd(-0.6, 0.6), -0.7)), near) : home, z = rnd(0.55, 0.8) * (1 + i * 0.22);
      show(c, FEYES, { at: p, size: [z * 1.15, z * 0.85, 1], ttl: d + 0.1, delay: t + rnd(0, 0.06), fade: [0.05, 0.05], color: AMBER, color2: BLUE, p: [1, 0.42], order: 5, each: (s, k) => { s.u.uP.value.x = env(k, 0.12, 0.7, 0.1) * (Math.abs(k - 0.55) < 0.04 ? 0.15 : 1); s.mesh.position.x = p.x + Math.sin(k * 5 + q) * 0.05; } }); }
  });
}

// ------------------------------------------------------------------ Za mną!
function wisp(c: FxCall) {
  const v = prey(c), a = c.from.clone(), h0 = v.head(), via = V((a.x + h0.x) / 2, (a.y + h0.y) / 2 + 0.3, -0.9), go = 0.62, turn = 0.85, home = 1.7, T = go + turn + home, p = a.clone(), q = V(), end = V(a.x + Math.sign(h0.x - a.x || 1) * 0.7, c.room.box.y0 + 1.5, -1.3), bez = (x: Vector3, y: Vector3, k: number, out: Vector3) => { const u = 1 - k; return out.set(x.x * u * u + 2 * via.x * u * k + y.x * k * k, x.y * u * u + 2 * via.y * u * k + y.y * k * k, x.z * u * u + 2 * via.z * u * k + y.z * k * k); };
  gather(c, a, { n: 18, r: 0.9, t: 0.18 }); mood(c, c.room, { lamp: 0.35, in: 0.3, hold: 1.8, out: 0.8 }); veins(c, c.room, a, { r: 1.8, k: 0.25, hold: 0.2, out: 0.7 });
  const move = (t: number) => { const h = v.head(); if (t < go) bez(a, q.copy(h).add(V(0.7, 0.05, 0.2)).clone(), ease(0, go, t), p); else if (t < go + turn) { const k = (t - go) / turn, g = k * 6.283 * 1.15; p.copy(h).add(V(Math.cos(g) * 0.7, 0.05 - 0.25 * Math.sin(k * 3.14), Math.sin(g) * 0.55 + 0.2)); } else { const k = ease(0, home, t - go - turn); bez(end, h.clone().add(V(Math.cos(7.2) * 0.7, 0.05, 0.6)), 1 - k, p); p.y += Math.abs(Math.sin((t - go - turn) * 7)) * 0.16; } p.y += Math.sin(t * 9) * 0.04; };
  show(c, ORB, { at: () => p, size: [0.95, 1.25, 1], ttl: T, fade: [0.12, 0.35], color: AMBER, color2: BLUE, p: [0.8], order: 6, each: (s, _k, t) => { move(t); s.u.uP.value.x = 0.7 + 0.18 * Math.sin(t * 13); s.u.uR.value = clamp((q.copy(p).x - s.mesh.position.x) * 3, -0.6, 0.6); s.mesh.position.copy(p); } });
  c.flux.light(() => p, AMBER, 7, 5.5, T, k => env(k, 0.05, 0.8, 0.15) * (0.85 + 0.15 * Math.sin(k * 90))); c.flux.trail(() => p, T, { color: AMBER, color2: '#fff0c8', width: 0.08, wild: 0.6, power: 0.6 }); c.flux.stream({ kind: 'spark', rate: 26, dur: T, at: () => p, spread: 0.08, vel: V(0, 0.5, 0), jit: 0.4, life: [0.5, 1], size: [0.02, 0.008], color: '#ffd9a0', color2: AMBER, power: 1.6, curl: 0.7 });
  /* Droga jak przez bagno: światełka zostają i gasną po kolei. */
  for (let i = 0; i < 9; i++) c.flux.after(go + turn + 0.12 + i * 0.17, () => { const at = p.clone().add(V(rnd(-0.12, 0.12), -0.35, rnd(-0.2, 0.2))), z = rnd(0.36, 0.5); show(c, ORB, { at, size: [z, z * 1.35, 1], ttl: 1.9, fade: [0.12, 0.8], color: AMBER, color2: BLUE, p: [0.7], order: 5, power: 0.75 }); });
  c.flux.after(go, () => { c.flux.orbit(v.feet, { color: AMBER, color2: '#fff0c8', n: 2, r: 0.55, h: 1.9, width: 0.05, dur: turn, speed: 7, power: 0.6 }); ring(c, () => v.head().add(V(0, 0, 0.1)), 0.6, { wall: true, ttl: 0.5, thick: 0.1, power: 0.5 }); });
}

// ------------------------------------------------------------------ Zwarcie
function spark(c: FxCall) {
  const r = c.room, b = r.box, f = c.flux, L = lampAt(r), hit = 0.24, dir = L.x > c.from.x ? 1 : -1, wall = V(c.from.x - dir * 0.3, b.y0 + 2, b.z0 + 0.12), roof = V((c.from.x + L.x) / 2, b.y1 - 0.08, -3), hot = { color: '#ff9a2e', color2: '#fff1cf' };
  gather(c, c.from, { n: 26, r: 1.1, t: 0.2 }); veins(c, r, c.from, { r: 5, k: 0.35, in: 0.24, hold: 0.1, out: 0.9 }); mood(c, r, { lamp: 0.5, in: 0.05, hold: 0.12, out: 0.05, pulse: t => (c.calm ? 1 : Math.sin(t * 90) > 0 ? 1.7 : 0.3) });
  bolt(c, bone(c, 'chest'), wall, { ...hot, ttl: 0.3, wide: 0.1, jag: 0.22, arms: 4, reach: 0.5, again: 3 }); bolt(c, wall, roof, { ...hot, ttl: 0.28, delay: 0.05, wide: 0.1, jag: 0.24, arms: 4, reach: 0.6, again: 3 }); bolt(c, roof, L, { ...hot, ttl: 0.26, delay: 0.1, wide: 0.1, jag: 0.2, arms: 4, reach: 0.6, again: 3 });
  f.after(hit, () => { f.jolt(0.45); f.bang(0.1, '#ffcf8a'); boom(c, L, 3, 0.55); f.light(L, '#ffb35a', 20, 9, 0.5); show(c, BLOB, { at: L, size: 3.4, ttl: 0.24, fade: [0.01, 0.2], color: AMBER, color2: '#fff3da', p: [0, 0.4, 0.9], order: 6 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + rnd(0, 0.6), e = V(L.x + Math.cos(a) * rnd(1.2, 2.4), clamp(L.y + Math.sin(a) * 1.5, b.y0 + 0.3, b.y1 - 0.05), rnd(-4.2, -2.4)); bolt(c, L, e, { ...hot, ttl: 0.32, wide: 0.11, jag: 0.28, arms: 5, reach: 0.7, again: 2, power: 1.4 }); }
    f.burst({ kind: 'spark', n: 170, at: V(L.x, L.y - 0.25, L.z), spread: 0.12, out: 4.4, vel: V(0, -1.6, 0), grav: 6, drag: 1.1, life: [0.35, 0.95], size: [0.024, 0.01], color: '#ffe2b0', color2: '#ff8a1e', power: 2.6 }); f.burst({ kind: 'smoke', n: 16, at: L, spread: 0.2, out: 1, color: '#5a5048', solid: 0.6, power: 0.2, size: [0.15, 0.8], life: [0.9, 2], curl: 0.6 }); shove(c, r, 0.45, L); });
  f.after(hit + 0.02, () => things(c, r.cell, items.glass(), { rough: 0.08, opacity: 0.75, vertexColors: true }, Array.from({ length: 16 }, () => thing(L.clone().add(V(rnd(-0.1, 0.1), 0, rnd(-0.1, 0.1))), { vel: V(rnd(-2.6, 2.6), rnd(-0.5, 2), rnd(-1.5, 2.2)), size: rnd(0.5, 1) })), 2, { floor: b.y0, bounce: 0.25, shadow: false }));
  /* Po ciemku prąd jeszcze błądzi po meblach. */
  for (let i = 0; i < 9; i++) f.after(hit + 0.35 + i * 0.2 + rnd(0, 0.1), () => { const p = r.props.length ? pick(r.props) : null, o = p ? p.at : mid(r), w = p ? p.w * 0.5 : 0.6, h = p ? p.h * 0.5 : 0.5, a = V(o.x + rnd(-w, w), o.y + rnd(-h, h), o.z + 0.42), e = V(o.x + rnd(-w, w) * 1.5, o.y + rnd(-h, h), o.z + 0.42), z = 1 - i * 0.07; bolt(c, a, e, { ...hot, ttl: 0.2, wide: 0.07, jag: 0.22, arms: 3, reach: 0.4, again: 1, power: 1.3 * z }); f.light(a, AMBER, 4 * z, 3.5, 0.2); f.burst({ kind: 'spark', n: 5, at: e, out: 1.4, grav: 6, life: [0.3, 0.6], size: [0.022, 0.01], color: '#ffd9a0', color2: '#ff8a1e', power: 2 }); });
}

// ------------------------------------------------------------------ Korki!
/** Pierścień smolistej ciemności, który toczy się przez cały dom. uV[0].xy źródło, uP: promień czoła, grubość. */
const DARK = kind({ id: 'ciemnosc', geo: 'box', side: 1, vert: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }', frag: /* glsl */`varying vec3 vW; void main(){ vec3 ro = cameraPosition, rd = normalize(vW-ro), fw = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); float b = min(length(vW-ro), l_scene()/max(.2, dot(rd, fw))), a = max(0., (.2 - ro.z)/rd.z); if (b <= a) discard; float st = (b-a)/13., j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))), A = 0.; vec3 C = vec3(0.);
  for (int i = 0; i < 13; i++) { vec3 p = ro + rd*(a + (float(i)+j)*st); float n = l_fbm(vec3(p.xy*.75, p.z*.6 - fClock*.8) + vec3(0.,0.,uS*20.)), r = length((p.xy - uV[0].xy)*vec2(1.,1.25)) + (n-.5)*2.6; float x = uP.x - r; float d = smoothstep(0., .35, x)*smoothstep(uP.y, uP.y*.35, x), e = smoothstep(.36, .0, abs(x - .1))*smoothstep(.4,.66,n); float al = 1.-exp(-(d*2.8)*st); C += (1.-A)*(uC*e*.3 + uC2*e*e*.2)*st; A += (1.-A)*al; }
  gl_FragColor = vec4(C, min(.985, A))*uA; }` });
function blackout(c: FxCall) {
  const f = c.flux, h = hull(c.rooms), S = 14, hit = 0.57, far = Math.max(...c.rooms.map(r => Math.hypot(mid(r).x - c.from.x, mid(r).y - c.from.y))) + 5, T = far / S, b = c.room.box, chest = bone(c, 'chest');
  /* 0–0.56 s: Ognik zamyka się i wciąga prąd z lampy i gniazdek. 0.57 s: żebra otwierają się jak drzwiczki pieca, a żar uderza w lampy, gniazdka i ściany, nie w niego. 1.45 s: sam gaśnie. 2.3 s: rozpala się od nowa. */
  const socks = [-1, 1].flatMap(s => [2.1, 4.2].map(d => V(c.from.x + s * d, b.y0 + 0.38, b.z0 + 0.06))).filter(p => p.x > b.x0 + 0.3 && p.x < b.x1 - 0.3), lamp = lampAt(c.room);
  mood(c, c.room, { lamp: 0.75, in: 0.4, hold: 0.12, out: 0.05, pulse: t => (c.calm ? 1 : 0.75 + 0.25 * Math.sin(t * 61)) }); gather(c, c.from, { n: 24, r: 3, t: 0.42, size: 0.04 });
  for (const p of [lamp, ...socks.slice(0, 3)]) f.fly(p, chest, { color: AMBER, color2: '#ffe9c4', n: 1, dur: 0.42, arc: 0.25, swirl: 0.2, width: 0.035 });
  show(c, DARK, { at: V((h.x0 + h.x1) / 2, (h.y0 + h.y1) / 2, -2.2), size: [h.x1 - h.x0 + 1.2, h.y1 - h.y0 + 1, 4.6], ttl: T + 0.7, delay: hit, fade: [0.03, 0.4], color: '#ff8a1e', color2: '#ffd9a0', v: [c.from], p: [0, 4.2], order: 7, each: (s, _k, t) => { s.u.uP.value.x = t * S; } });
  f.after(hit, () => { f.jolt(0.8); f.bang(0.1, '#ffcf8a'); boom(c, c.from, 9, 1, 1); veins(c, c.room, V(c.from.x, c.from.y, b.z0), { r: 6, k: 0.26, in: 0.12, hold: 0.1, out: 0.6 }); f.light(V(lamp.x, lamp.y - 0.3, lamp.z), AMBER, 26, 10, 0.5);
    for (const p of socks) { bolt(c, p, () => V(p.x + (lamp.x - p.x) * 0.45, b.y1 - 0.1, b.z0 + 0.15), { color: '#ff9a2e', color2: '#fff1cf', ttl: 0.34, wide: 0.07, arms: 5, reach: 0.7, again: 3, power: 1.1 }); show(c, BLOB, { at: V(p.x, p.y, p.z + 0.15), size: 1.1, ttl: 0.3, fade: [0.01, 0.24], color: AMBER, color2: '#fff0cf', p: [0, 0.3, 1.1], order: 4 }); f.burst({ kind: 'spark', n: 12, at: p, spread: 0.05, out: 2.4, vel: V(0, 0.8, 1.2), grav: 7, drag: 0.6, life: [0.35, 0.8], size: [0.026, 0.012], color: '#ffd9a0', color2: AMBER, power: 2.2 }); } });
  spread(c, S, (r, w, i) => {
    const t = hit + w; if (!c.calm) f.after(Math.max(0, t - 0.05), () => { lampSpark(c, r, 16, 1); if (i < 5) f.light(lampAt(r), AMBER, 14, 6, 0.3); }); shove(c, r, 0.5, c.from, t, 30); mood(c, r, { gloom: 0.55, delay: t, in: 0.1, hold: 1.4, out: 1.6 });
    /* W mroku całego domu otwierają się płomienne oczy i patrzą. */
    const n = c.rooms.length > 7 ? 2 : 3, vs = folk(c, r); for (let q = 0; q < n; q++) { const v = vs[q], p = v ? v.head().add(V(rnd(-1, 1), rnd(0, 0.6), -1.1)) : spot(r, -4, -3.2, 0.7, 2.6), z = rnd(0.7, 1.05); show(c, FEYES, { at: p, size: [z * 1.15, z * 0.85, 1], ttl: rnd(1.4, 2.1), delay: t + 0.35 + rnd(0, 0.45), fade: [0.08, 0.1], color: AMBER, color2: BLUE, p: [1, 0.42], order: 5, each: (s, k) => { s.u.uP.value.x = env(k, 0.1, 0.72, 0.1) * (Math.abs(k - 0.35) < 0.03 || Math.abs(k - 0.7) < 0.025 ? 0.12 : 1); } }); }
  });
}

export const ognik = { flicker, wisp, spark, blackout };
