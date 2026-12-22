import { Color, Vector3 } from 'three';
import type { Rig3 } from '../camera.ts';
import type { DemonRig } from '../demons/base.ts';
import type { At, Flux, Rope } from '../flux.ts';
import { BLESSED, GOLD, R, V, WALL, clamp, ease, now, plate, roomAt, show, shove, state, topOf, val, veins, type Noose } from './rites-kit.ts';
import { pull } from './rites-travel.ts';

/** Słup światła. uX.x: 1 = świeci z dołu do góry, uX.y: szerokość u podstawy. */
const SHAFT = plate('slup', /* glsl */`void main(){ float h = vQ.y*.5+.5, x = abs(vQ.x); float y = mix(1.-h, h, uX.x); float w = mix(uX.y, 1., y)*.8; float n = l_noise(vec3(vQ.x*7. + uS, h*1.6 - uT*2.2, uT*.6)), n2 = l_noise(vec3(vQ.x*19., h*.8 - uT*3., uS)); float a = smoothstep(w, 0., x)*(.3 + .9*n*n + .7*pow(n2, 4.)) + exp(-x*x/(w*w*.02 + .0006))*.5; a *= smoothstep(1., .25, y)*smoothstep(0., .04, y)*uP*l_soft(.5); if (a < .004) discard; gl_FragColor = vec4(mix(uA, uB, clamp(a*.7, 0., 1.))*a, a*.05); }`);

/** Pęknięcia w ścianie, z których bije światło. uX.x: jak daleko doszły 0..1, uX.y: rozwarcie. */
const CRACK = plate('pekniecie', /* glsl */`
  float h(float x){ return fract(sin(x*127.1 + uS)*43758.5); }
  void main(){ vec2 p = vQ; float r = length(p), g = atan(p.y, p.x)/6.2832 + .5; float glow = 0., line = 0.;
    for (int o = 0; o < 3; o++) { float N = o == 0 ? 7. : o == 1 ? 13. : 23., from = o == 0 ? 0. : o == 1 ? .22 : .42; float bend = (l_noise(vec3(p*3.2, float(o)*7. + uS)) - .5)*.09 + (l_noise(vec3(p*11., float(o)*3. + uS)) - .5)*.028; float q = (g + bend)*N, id = mod(floor(q), N), c = .5 + (h(id + float(o)*31.) - .5)*.6; float d = abs(fract(q) - c)/N*6.2832*r; float len = uX.x*(.45 + .55*h(id*3.1 + float(o)*17.)); float on = step(from, r + .02)*smoothstep(len, len - .12, r); float w = (.004 + .016*uX.y)*(1. - r*.8)/(1. + float(o)*.7); line += smoothstep(w, w*.25, d)*on; glow += exp(-d*24./(1. + uX.y))*on*(.42 - float(o)*.12); }
    float ringd = abs(r - .3 - (l_noise(vec3(p*4., uS)) - .5)*.18); line += smoothstep(.007, .002, ringd)*step(.3, uX.x)*step(.52, l_noise(vec3(p*5., uS*2.))); float hub = exp(-r*r*60.)*uX.y*1.4; float beam = pow(l_noise(vec3(cos(g*6.2832)*3., sin(g*6.2832)*3., uS + uT*.7)), 3.)*exp(-r*2.4)*uX.y*1.5;
    float a = (min(line, 1.4)*1.5 + glow + hub + beam)*uP*smoothstep(1., .8, r); if (a < .004) discard; gl_FragColor = vec4(mix(uA, uB, clamp(line + hub, 0., 1.))*a, min(1., a)*.1); }`);

/** Lej w podłodze: ciemny wir ze złotym brzegiem. */
const PIT = plate('lej', /* glsl */`void main(){ float r = length(vQ), g = atan(vQ.y, vQ.x); float s = g*2. + 5.5*log(r + .06) + uT*9.; float n = l_noise(vec3(cos(s)*1.6, sin(s)*1.6, r*4. + uS)), n2 = l_noise(vec3(vQ*6., uT)); float open = uX.x*(.86 + .14*n2); float hole = smoothstep(open, open*.35, r); float arm = smoothstep(.45, .85, n)*smoothstep(open*1.25, open*.7, r)*smoothstep(.02, .3, r); float rim = exp(-abs(r - open*.92)*22.)*step(.02, open); float a = (arm*.9 + rim*1.1)*uP; gl_FragColor = vec4(mix(uA, uB, rim)*a*smoothstep(1., .9, r), clamp(hole*1.1*min(1., uP), 0., .93)*smoothstep(1., .9, r)); }`);

const ropes = new WeakMap<Noose, Rope[]>();
const INCENSE = '#d9a45a', ASH = '#6e5a3c';

/** Okadzanie, wołane co klatkę. Pierwsze wywołanie zawiązuje pętle, a gdy wywołań zabraknie, pętle pękają. */
export function ritual(f: Flux, hand: At, d: DemonRig, k: number, dt: number) {
  const s = state(f); k = clamp(k); let n = s.nooses.get(d); const room = s.homes.get(d)?.room ?? null, base = d.obj.position;
  if (!n) {
    const me: Noose = (n = { last: now(), k, hand, done: false }); s.nooses.set(d, me); const list: Rope[] = []; ropes.set(me, list); const loops = f.calm ? 2 : 4;
    for (let i = 0; i < loops; i++) {
      const y0 = [0.35, 0.8, 1.2, 1.6][i], w = (i % 2 ? -1 : 1) * R(1.3, 1.9), tilt = R(0.12, 0.3) * (i % 2 ? 1 : -1), g0 = R(0, 6.3); let turn = g0;
      list.push(f.rope(60, { color: GOLD, color2: BLESSED, width: 0.075, power: 0.85, solid: 0.12, fade: 0.35 }, (u, t, o) => { if (u === 0) turn += (w * (0.7 + 2.6 * me.k * me.k)) / 60; const q = me.k, r = (1.55 - 1.05 * ease(0, 0.95, q)) * (0.45 + 0.55 * ease(0, 0.5, t)) + 0.09 * Math.sin(u * 19 + t * 4 + i) * (1 - q * 0.6), a = turn - u * 5.7 * ease(0, 1.4, t); o.set(base.x + Math.cos(a) * r, base.y + y0 * (1 - 0.12 * q) + Math.sin(a) * tilt * r + 0.05 * Math.sin(u * 13 - t * 5), base.z + Math.sin(a) * r * 0.8); }));
    }
    // smycz: dym od dłoni egzorcysty do pętli
    for (let i = 0; i < 2; i++) list.push(f.rope(60, { color: INCENSE, color2: GOLD, width: 0.13 - i * 0.05, power: 0.6, solid: 0.24, fade: 0.5 }, (u, t, o) => { const h = val(me.hand), reach = ease(0, 0.8, t), e = (1 - u) * reach, r = 1.2 - 0.75 * me.k, dx = Math.sign(h.x - base.x) || 1, bx = base.x + dx * r, by = base.y + 0.95, w = Math.sin(Math.PI * e); o.set(h.x + (bx - h.x) * e + Math.sin(e * 7 - t * 3.2 + i * 2) * 0.1 * w, h.y - 0.15 + (by - h.y + 0.15) * e + w * (0.34 + 0.2 * Math.sin(e * 6 - t * 2.4 + i * 3)), h.z + (base.z + 0.3 - h.z) * e + Math.cos(e * 8 - t * 2.7 + i) * 0.16 * w); }));
    f.light(() => V(base.x, base.y + 1.1, base.z + 0.9), GOLD, 1, 4.5, 60, () => (me.done ? 0 : 1.5 + 7 * me.k * me.k * (0.8 + 0.2 * Math.sin(now() * 17))));
    const guard = () => { if (me.done) return; if (now() - me.last > 0.12) { snap(f, d, me); return; } f.after(0.03, guard); }; f.after(0.03, guard);
  }
  if (dt <= 0) { n.last = now(); return; } n.last = now(); n.k = k; n.hand = hand; const h = val(hand), to = V(base.x - h.x, 0, base.z - h.z), L = Math.max(0.6, to.length()); to.divideScalar(L);
  const often = (key: string, rate: number) => { const v = (s.acc[key] ?? 0) + rate * dt; s.acc[key] = v % 1; return v >= 1; };
  if (often('kadzidlo', 10 + 9 * k)) f.burst({ kind: 'smoke', n: 1, at: h, spread: 0.08, vel: to.clone().multiplyScalar(0.55 * L).setY(0.22), jit: 0.16, life: [1.3, 2.2], size: [0.07, 0.46], color: INCENSE, color2: ASH, curl: 0.45, drag: 0.6, power: 0.5, solid: 0.42 });
  if (often('iskra', 7 + 16 * k)) { const a = R(0, 6.3), r = 1.5 - 1.05 * k; f.burst({ kind: 'dot', n: 1, at: V(base.x + Math.cos(a) * r, base.y + R(0.1, 1.5), base.z + Math.sin(a) * r * 0.8), spread: 0.05, vel: V(0, 0.35, 0), life: [0.5, 1.1], size: [0.03, 0.01], color: BLESSED, color2: GOLD, power: 1.2, curl: 0.6 }); }
  // im ciaśniej, tym mocniej demon się szarpie: strzępy odrywają się od ciała, a krąg na ścianach zaciska się wokół niego
  if (k > 0.35 && often('szarpniecie', 4 + 14 * k)) f.burst({ kind: 'smoke', n: 1, at: V(base.x, base.y + R(0.4, 1.5), base.z), spread: 0.35, vel: V(R(-1, 1), 0.7, 0.3), life: [0.5, 1], size: [0.1, 0.4], color: d.flux, color2: d.flux2, curl: 1, power: 0.5, solid: 0.25 });
  if (k > 0.3) { const q = ease(0.3, 1, k); d.g.sPull.value.set(Math.sin(now() * 31) * 0.25, 0.25, Math.cos(now() * 27) * 0.15, q * (0.16 + 0.1 * Math.sin(now() * 23))); }
  room?.cell.veins(1, V(base.x, base.y + 0.8, WALL), 4.6 - 3.3 * ease(0, 1, k), new Color(GOLD), 0.16 + 0.42 * k);
}
function close(f: Flux, d: DemonRig, n: Noose) { n.done = true; const s = state(f); if (s.nooses.get(d) === n) s.nooses.delete(d); for (const r of ropes.get(n) ?? []) r.stop(); d.g.sPull.value.w = 0; s.homes.get(d)?.room.cell.veins(1, d.obj.position, 0.01, d.flux, 0); }
/** Okadzanie przerwane: pętle pękają, a demon wybucha śmiechem fluxu. */
function snap(f: Flux, d: DemonRig, n: Noose) {
  close(f, d, n); const c = d.obj.position.clone().setY(d.obj.position.y + 0.95), r = 1.5 - 1.05 * n.k; f.wave(c, 2.4, 0.35, 0.5); f.light(c, d.flux, 10, 6, 0.6);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, x = Math.cos(a), z = Math.sin(a); f.burst({ kind: 'spark', n: 1, at: V(c.x + x * r, c.y + R(-0.6, 0.6), c.z + z * r * 0.8), vel: V(x * 3.4, R(0.5, 2.4), z * 2), life: [0.35, 0.8], size: [0.036, 0.012], color: BLESSED, color2: GOLD, power: 1.4, grav: 6, drag: 1 }); }
  f.burst({ kind: 'smoke', n: 14, at: c, spread: r * 0.7, out: 1.4, life: [0.8, 1.5], size: [0.16, 0.6], color: INCENSE, color2: ASH, curl: 0.8, power: 0.4, solid: 0.4 });
}

/** Wypędzenie: złoto rozrywa ciało, a podłoga je połyka. */
export function banish(f: Flux, d: DemonRig, at: Vector3) {
  const s = state(f), home = s.homes.get(d), n = s.nooses.get(d); if (n) close(f, d, n); s.homes.delete(d); const room = home?.room ?? roomAt(s, at), calm = f.calm, base = d.obj.position.clone(), c = at.clone(), pit = V(base.x, base.y + 0.03, base.z + 0.05), col = d.flux, hot = d.flux2, T = 1.05;
  // błysk: światło od środka rozcina sylwetkę
  f.bang(0.22, '#ffdc94'); f.wave(c, 4, 0.8, 0.8); f.jolt(0.55); f.rip(0.3); f.light(c, GOLD, 30, 9, 0.7); f.light(() => V(pit.x, pit.y + 0.7, pit.z + 0.5), GOLD, 17, 6, 1.4, k => (k < 0.75 ? 0.6 + 0.4 * Math.sin(k * 60) : (1 - k) * 4)); if (!calm) room?.flicker(0.5); shove(room, c, 4, 0.8);
  show(f, SHAFT, { at: V(pit.x, pit.y + 1.45, pit.z), w: 1.8, h: 2.9, face: 'pole', dur: 1.15, color: GOLD, color2: BLESSED, order: 4, power: k => 1.5 * ease(0, 0.06, k) * (1 - ease(0.55, 1, k)), each: q => { q.u.uX.value.set(1, 0.3, 0, 0); } });
  f.burst({ kind: 'spark', n: 70, at: c, spread: 0.35, out: 5.5, life: [0.3, 0.9], size: [0.036, 0.01], color: BLESSED, color2: GOLD, power: 1.8, grav: 5, drag: 1.4 }); f.burst({ kind: 'smoke', n: 16, at: c, spread: 0.5, out: 1.6, life: [0.5, 1], size: [0.2, 0.7], color: col, color2: hot, curl: 1, power: 0.6, solid: 0.35 });
  show(f, PIT, { at: pit, w: 3, h: 2.2, face: 'floor', dur: T + 0.5, color: GOLD, color2: BLESSED, order: 2, power: k => 1.2 * (1 - ease(0.8, 1, k)), each: (q, _k, t) => { q.u.uX.value.x = 0.92 * ease(0.05, 0.35, t) * (1 - ease(T * 0.85, T + 0.32, t)); } });
  // ciało rozciąga się w lej, za nim spirala strzępów, coraz szybsza i ciaśniejsza
  const down = V(0, -1.5, 0.05); f.loop(0.75, (_dt, k) => { pull(d, down, ease(0.05, 1, k)); d.show = Math.max(0.03, 1 - ease(0.45, 1, k)); }, () => { d.show = 0; d.g.sPull.value.w = 0; });
  const N = calm ? 5 : 12; for (let i = 0; i < N; i++) { const g0 = (i / N) * 6.283, lag = R(0, 0.22), y0 = R(0.5, 2.1), r0 = R(0.8, 1.7), gold = i % 3 === 0, o = V(); f.after(lag, () => { const b = now(); f.trail(() => { const e = clamp((now() - b) / (T - lag * 0.6)), r = r0 * (1 - e) ** 0.8 + 0.03, a = g0 + 3.5 * e + 9 * e * e; return o.set(pit.x + Math.cos(a) * r, pit.y + y0 * (1 - e * e) + 0.02, pit.z + Math.sin(a) * r * 0.8); }, T - lag * 0.6, { color: gold ? GOLD : col, color2: gold ? BLESSED : hot, width: R(0.05, 0.12), power: 0.8, len: 0.36, wild: 0, fade: 0.25 }); }); }
  veins(f, room, V(pit.x, pit.y + 0.3, WALL), GOLD, { r: k => 5.5 * (1 - ease(0.12, 0.72, k)) + 0.2, k: k => 0.95 * ease(0, 0.06, k) * (1 - ease(0.7, 0.85, k)), dur: 1.45 });
  // lej zamyka się: głuche uderzenie, kurz, popiół
  f.after(T + 0.22, () => { f.wave(pit, 2.4, 0.42, 0.5); f.jolt(0.3); f.light(V(pit.x, pit.y + 0.4, pit.z + 0.3), GOLD, 9, 5, 0.45); shove(room, pit, 3, 0.45); for (let i = 0; i < 20; i++) { const a = R(0, 6.283); f.burst({ kind: 'smoke', n: 1, at: V(pit.x + Math.cos(a) * 0.2, pit.y + 0.08, pit.z + Math.sin(a) * 0.16), vel: V(Math.cos(a) * 2.6, 0.12, Math.sin(a) * 1.7), jit: 0.15, life: [0.8, 1.7], size: [0.12, 0.6], color: '#a8906a', color2: ASH, drag: 2.6, curl: 0.3, power: 0.22, solid: 0.42 }); } f.burst({ kind: 'dot', n: 26, at: up(pit, 0.2), spread: V(0.7, 0.2, 0.5), vel: V(0, 0.6, 0), life: [1, 2.3], size: [0.03, 0.01], color: GOLD, color2: '#a34d1c', power: 1, curl: 0.8 }); });
}
const up = (v: Vector3, y: number) => v.clone().setY(v.y + y);

/** Talizman pęka: pęknięcia, wybuch nici i słomy, a potem uwolniony duch przebija wszystkie stropy i dach. */
export function seal(f: Flux, cam: Rig3, at: Vector3, color: string) {
  const s = state(f), room = roomAt(s, at), calm = f.calm, col = new Color(color), pale = col.clone().lerp(new Color('#ffffff'), 0.55), floor = room?.box.y0 ?? at.y - 2.4, wall = V(at.x, at.y, WALL - 0.06), heart = V(at.x, floor + 1.1, -2.6), roof = topOf(s) + 0.4, BOOM = 0.5, FREE = 2.4;
  cam.lunge(at, 2.6, 0.36);
  // 1. światło szuka wyjścia: pęknięcia rosną, mebli i lamp dostaje dreszcz
  show(f, CRACK, { at: wall, w: 4.6, h: 4.6, face: 'wall', dur: 2.3, color: '#ffcf86', color2: '#fff6df', order: 2, power: k => 1.25 * (1 - 0.45 * ease(0.22, 0.3, k)) * (1 - ease(0.42, 1, k)), each: (q, _k, t) => { q.u.uX.value.set(0.18 + 0.4 * ease(0, BOOM, t) + 0.5 * ease(BOOM, BOOM + 0.1, t), 0.12 + 0.5 * ease(0.1, BOOM, t) + 0.8 * ease(BOOM - 0.02, BOOM + 0.05, t) * (1 - ease(BOOM + 0.05, BOOM + 0.45, t)), 0, 0); q.u.uA.value.set('#ffcf86').lerp(col, ease(BOOM, BOOM + 0.5, t)); } });
  f.light(V(at.x, at.y, at.z + 0.7), '#ffd796', 24, 8, BOOM + 0.05, k => k * k * (0.6 + 0.4 * Math.sin(k * 50))); f.burst({ kind: 'spark', n: 60, at, spread: 2.2, out: -4.6, jit: 0.3, life: [0.3, 0.46], size: [0.03, 0.01], color: '#ffe8bd', color2: col, power: 1.5, drag: 0.1, delay: 0.1 }); if (!calm) room?.flicker(BOOM + 0.7); if (room) for (const p of room.props) p.kick(0.4); f.jolt(0.25);
  // 2. wybuch
  f.after(BOOM, () => {
    f.bang(0.5, '#ffe9c4'); f.rip(0.75); f.jolt(1); f.wave(at, 9, 1, 1.15); f.after(0.13, () => f.wave(at, 5, 0.7, 0.8)); f.light(V(at.x, at.y - 0.3, at.z + 1.1), '#ffdca4', 34, 13, 0.6); f.light(up(heart, 0.4), col, 22, 10, 2.2, k => (1 - k) * (0.75 + 0.25 * Math.sin(k * 45)));
    for (const r of s.rooms) { if (!calm) f.after(Math.hypot(r.box.x0 - at.x, r.box.y0 - at.y) * 0.02, () => r.flicker(0.4)); shove(r, at, 9, 0.8); }
    veins(f, room, wall, col, { r: k => 0.8 + 8 * (1 - (1 - k) ** 2.4), k: k => 1.25 * ease(0, 0.04, k) * (1 - ease(0.3, 1, k)), dur: 2.6 });
    f.burst({ kind: 'spark', n: 80, at, spread: 0.2, vel: V(0, 0.8, 2.2), out: 6.5, life: [0.35, 1.3], size: [0.026, 0.009], color: '#ffdf9f', color2: col, power: 1.05, grav: 5, drag: 1.1 }); f.burst({ kind: 'smoke', n: 30, at, spread: 0.4, vel: V(0, 0, 1.6), out: 2.6, life: [1, 2.2], size: [0.25, 1.15], color: col, color2: col.clone().multiplyScalar(0.35), curl: 1.1, power: 0.3, solid: 0.5, drag: 1.7 });
    // słoma, drzazgi i czerwone nici talizmanu
    f.burst({ kind: 'leaf', n: 46, at, spread: 0.2, vel: V(0, 1.4, 2), out: 3.6, life: [1.3, 2.6], size: [0.1, 0.085], color: '#c8a75c', color2: '#7d6330', solid: 0.95, power: 0.5, grav: 3.2, drag: 1.6, spin: 9, curl: 0.5 }); f.burst({ kind: 'shard', n: 26, at, spread: 0.2, vel: V(0, 1, 2), out: 4.2, life: [0.9, 1.7], size: [0.07, 0.06], color: '#7a5a3c', color2: '#3a2a1c', solid: 1, power: 0.4, grav: 8, drag: 0.7, spin: 10 });
    for (let i = 0; i < (calm ? 7 : 16); i++) { const g = R(0, 6.283), v = V(Math.cos(g) * R(1.6, 4.6), Math.sin(g) * R(1.4, 4) + 1.6, R(0.8, 4)), b = now(), o = V(), red = i % 3 !== 0, w = R(4, 9), T = R(0.9, 1.5); f.trail(() => { const t = now() - b, q = (1 - Math.exp(-1.5 * t)) / 1.5; o.set(at.x + v.x * q + Math.sin(t * w) * 0.12, Math.max(floor + 0.04, at.y + v.y * q - 2.3 * t * t), Math.min(0.6, at.z + v.z * q + Math.cos(t * w) * 0.1)); return o; }, T, { color: red ? '#b3202c' : '#d8c9a4', color2: red ? '#ff5a5a' : '#fff2cf', width: 0.024, power: 0.75, solid: 0.9, len: 0.34, wild: 0.5, fade: 0.9 }); }
    // 3. duch zbiera się pośrodku pokoju
    f.orbit(V(heart.x, floor, heart.z), { n: calm ? 3 : 7, dur: FREE - BOOM, r: 1.5, h: 2.5, speed: 6.5, grow: -0.6, width: 0.13, color: col, color2: pale, power: 0.8, len: 0.55 }); f.orbit(V(heart.x, floor, heart.z), { n: calm ? 2 : 5, dur: FREE - BOOM, r: 0.7, h: 2.2, speed: -8.5, grow: 0.5, width: 0.045, color: pale, color2: '#ffffff', power: 0.8, len: 0.4 });
    f.stream({ kind: 'smoke', rate: 16, dur: FREE - BOOM - 0.2, at: V(heart.x, floor + 0.15, heart.z), spread: V(0.9, 0.08, 0.5), vel: V(0, 1.1, 0), life: [0.8, 1.5], size: [0.2, 0.7], color: col, color2: pale, curl: 0.9, power: 0.4, solid: 0.3 }); f.stream({ kind: 'dot', rate: 34, dur: FREE - BOOM, at: V(heart.x, floor + 0.2, heart.z), spread: V(1, 0.2, 0.6), vel: V(0, 1.7, 0), life: [0.6, 1.3], size: [0.034, 0.01], color: pale, color2: col, power: 1.4, curl: 1 });
  });
  // 4. ucieczka przez stropy i dach
  f.after(FREE - 0.3, () => { f.burst({ kind: 'spark', n: 46, at: heart, spread: 2, out: -6, jit: 0.3, life: [0.22, 0.34], size: [0.032, 0.01], color: pale, color2: col, power: 1.6, drag: 0.1 }); if (!calm) room?.flicker(0.6); });
  f.after(FREE, () => {
    f.wave(heart, 4, 0.6, 0.6); f.jolt(0.6); f.light(heart, col, 24, 9, 0.5); const top = roof + 6; let y = heart.y; const o = V();
    f.braid((e, q) => { q.set(heart.x + Math.sin(e * 5) * 0.35, heart.y + (top - heart.y) * e, heart.z + 2.2 * e * e); }, { n: calm ? 5 : 11, dur: 1.05, width: 0.2, power: 0.9, color: col, color2: pale, r: e => 0.25 + 0.75 * e, turns: 2.4, lag: 0.03, len: 0.6, pace: k => k * k });
    show(f, SHAFT, { at: V(heart.x, (heart.y + top) / 2, heart.z), w: 3.4, h: top - heart.y + 2, face: 'pole', dur: 1.7, color: col, color2: pale, order: 3, power: k => 1.1 * ease(0.1, 0.35, k) * (1 - ease(0.5, 1, k)), each: q => { q.u.uX.value.set(1, 0.18, 0, 0); } });
    const cuts = [...new Set(s.rooms.filter(r => heart.x > r.box.x0 && heart.x < r.box.x1 && r.box.y1 > heart.y).map(r => r.box.y1))].sort((a, b) => a - b), last = cuts.length ? cuts[cuts.length - 1] : roof - 0.4;
    f.loop(1.05, (_dt, k) => { const was = y; y = heart.y + (top - heart.y) * k * k; for (const c of cuts) if (was < c && y >= c) breach(f, V(heart.x, c, heart.z), col, pale, c === last, calm); for (const r of s.rooms) if (y > r.box.y0 && was <= r.box.y0 && heart.x > r.box.x0 && heart.x < r.box.x1) { r.flicker(0.3); veins(f, r, o.set(heart.x, r.box.y0 + 1.2, WALL).clone(), col, { r: q => 0.6 + 3 * q, k: q => 0.9 * (1 - q), dur: 1.2 }); shove(r, o, 4, 0.7); } });
  });
}
/** Dziura w stropie: tynk i deski lecą w górę i w dół. big: dach. */
function breach(f: Flux, p: Vector3, col: Color, pale: Color, big: boolean, calm: boolean) {
  const n = big ? 1 : 0.4; f.wave(p, big ? 7 : 2.6, big ? 0.9 : 0.4, big ? 1 : 0.5); f.jolt(big ? 0.9 : 0.35); f.light(p, pale, big ? 34 : 14, big ? 11 : 6, big ? 0.9 : 0.4); if (big) { f.bang(calm ? 0.1 : 0.2, pale); f.rip(0.35); }
  f.burst({ kind: 'shard', n: Math.round(54 * n), at: p, spread: V(0.7, 0.1, 0.6), vel: V(0, big ? 4.6 : 1, 1.2), out: 3, life: [0.9, 2.2], size: [big ? 0.15 : 0.08, big ? 0.13 : 0.07], color: '#6b5138', color2: '#2c2118', solid: 1, power: 0.4, grav: 7.5, drag: 0.5, spin: 9 }); f.burst({ kind: 'smoke', n: Math.round(34 * n), at: p, spread: V(0.8, 0.15, 0.6), vel: V(0, big ? 2.2 : 0.4, 0.6), out: 1.9, life: [1, 2.6], size: [0.3, big ? 1.5 : 0.8], color: '#8f8472', color2: '#4d463c', solid: 0.6, power: 0.2, drag: 1.4, curl: 0.5 });
  f.burst({ kind: 'spark', n: Math.round(80 * n), at: p, spread: 0.4, vel: V(0, big ? 3.5 : 0.5, 0.5), out: 4.4, life: [0.4, 1.2], size: [0.04, 0.012], color: pale, color2: col, power: 1.9, grav: 4, drag: 1 }); if (big) { f.burst({ kind: 'smoke', n: 22, at: p, spread: V(0.5, 0.3, 0.5), vel: V(0, 3.4, 0), out: 1, life: [1.2, 2.6], size: [0.3, 1.3], color: col, color2: pale, solid: 0.3, power: 0.55, drag: 1, curl: 1 }); f.burst({ kind: 'dot', n: 40, at: p, spread: 0.8, vel: V(0, 2.4, 0), out: 1.6, life: [1.4, 3], size: [0.04, 0.012], color: pale, color2: col, power: 1.3, curl: 1.1 }); }
}
