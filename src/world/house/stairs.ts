import { BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Mesh, Vector3, type ShaderMaterial } from 'three';
import { fxMat, toFx } from '../fxlayer.ts';
import { DOOR, SLAB3, STAIR_W, Z } from '../units.ts';
import type { Fx } from './haze.ts';
import { Mason, type Skin } from './mason.ts';
import { shade, type Part, type Plan, type Shaft } from './plan.ts';
import type { Papers } from './tex.ts';
import { joists } from './walls.ts';

const N = 12, HR = 0.9, /** Od tego miejsca biegu poręcz wystaje już nad podłogę wyższego piętra i należy do górnego pokoju. */ CUT = 9;
/** Schody (albo drabina, gdy bieg jest bardzo stromy) w siatce dolnego pokoju. */
export function stairs(p: Plan, s: Shaft, m: Mason) {
  const wood: Skin = { t: 'drewno', c: shade(p.st.wood, 1.2), s: 1.3, vary: 0.14, gloss: 0.3 }, dark: Skin = { ...wood, c: shade(p.st.wood, 0.85) }, iron: Skin = { t: 'tynk', c: '#55575d', s: 0.8, gloss: 0.6 }, modern = p.lv.id === 'deweloper', H = s.by - s.ay, dx = s.bx - s.ax, sg = Math.sign(dx) || 1, zf = Z.stairs + STAIR_W / 2 - 0.03, zb = Z.stairs - STAIR_W / 2 + 0.03, at = (t: number): [number, number] => [s.ax + dx * t, s.ay + H * t];
  if (s.ladder) {
    const off = sg * 0.16, rail = modern ? iron : dark; for (const z of [zf, zb]) m.beam([s.ax + off - (dx / H) * 0.05, s.ay, z], [s.bx + off + (dx / H) * 0.75, s.by + 0.75, z], 0.065, 0.11, rail, { bevel: 0.012 }); for (let i = 0; i < N; i++) { const [x, y] = at((i + 0.7) / N), gone = m.rnd() < 0.08; if (!gone) m.box(x + off, y, Z.stairs, 0.17, 0.045, STAIR_W - 0.08, wood, { grain: 2, bevel: 0.01, rot: [m.R(-1.5, 1.5), 0, 0] }); } return;
  }
  for (const z of [zf, zb]) m.beam([s.ax - sg * 0.05, s.ay - 0.02, z], [s.bx, s.by - 0.12, z], 0.055, 0.26, modern ? iron : dark, { bevel: 0.012 });
  const w = Math.abs(dx) / N + 0.07, red = p.lv.id === 'wesele' || p.lv.id === 'kamienica'; for (let i = 0; i < N; i++) { const [x, y] = at((i + 0.62) / N); const top = i >= N - 2; m.box(x, y - 0.022, Z.stairs, w, 0.045, STAIR_W, modern ? { t: 'beton', c: top ? '#b4b8bc' : '#8e9297', s: 1, glow: top ? 0.1 : 0 } : top ? { ...wood, c: shade(p.st.wood, 1.9, 0.8), glow: 0.1 } : wood, { grain: 2, bevel: 0.01, rot: [m.R(-1, 1), 0, m.R(-1.4, 1.4)], jit: 0.004 }); if (red) m.box(x, y + 0.006, Z.stairs, w + 0.012, 0.018, 0.46, { t: 'lino', c: '#6a1f2a', s: 0.9, vary: 0.12 }, { rot: [0, m.R(-2, 2), 0] }); }
  // poręcz z przodu i słupek na dole
  const hr = HR, a = at(0.02), b = at(CUT / N); m.beam([a[0], a[1] + hr, zf], [b[0], b[1] + hr, zf], 0.055, 0.06, modern ? iron : wood, { bevel: 0.014 }); m.box(a[0], a[1] + hr / 2 + 0.02, zf, 0.1, hr + 0.12, 0.1, modern ? iron : dark, { bevel: 0.016 }); if (!modern) m.lathe([[0.001, 0.13], [0.05, 0.1], [0.06, 0.06], [0.035, 0.01], [0.05, 0]].reverse().map(q => [q[0], q[1]] as const), a[0], a[1] + hr + 0.08, zf, dark, 9);
  for (let i = 1; i < CUT; i++) { const [x, y] = at(i / N); if (m.rnd() < 0.12) continue; if (modern) m.tube([[x, y, zf], [x, y + hr, zf]], 0.011, iron, 4, false); else m.lathe([[0.016, 0], [0.024, 0.12], [0.014, 0.3], [0.026, 0.46], [0.014, 0.62], [0.018, hr - 0.02]], x, y, zf, dark, 6, [m.R(-2, 2), 0, m.R(-3, 3)]); }
}
/** Wnętrze otworu w stropie: belki, deski i łuna. Należy do dolnego pokoju, więc świeci na nie jego lampa. */
export function shaft(p: Plan, s: Shaft, m: Mason) {
  const beton = p.st.slab === 'beton', own = s.from.r.unlit ? 0.22 : 0.05, side: Skin = beton ? { t: 'beton', c: '#5b5953', s: 1.3, glow: own } : { t: 'deski', c: shade(p.st.wood, 0.95, 0.85), s: 1.1, glow: own }, lo = s.by - SLAB3 - 0.02, hi = s.by - 0.045, tone = (_u: number, v: number) => 1.5 - 1.15 * v, wall = (ax: number, az: number, bx: number, bz: number) => m.sheet(6, 3, (u, v) => [ax + (bx - ax) * u, lo + (hi - lo) * v, az + (bz - az) * u], side, (u, v) => [(u * Math.hypot(bx - ax, bz - az)) / side.s!, (v * (hi - lo)) / side.s!], tone);
  wall(s.x0, s.z0, s.x1, s.z0); wall(s.x1, s.z1, s.x0, s.z1); wall(s.x0, s.z1, s.x0, s.z0); wall(s.x1, s.z0, s.x1, s.z1);
  if (beton) { for (let x = s.x0 + 0.15; x < s.x1 - 0.08; x += m.R(0.22, 0.4)) m.tube([[x, lo + 0.1, s.z0], [x + m.R(-0.02, 0.02), lo + 0.09, s.z0 + 0.09], [x + m.R(-0.05, 0.05), lo + m.R(0, 0.05), s.z0 + m.R(0.13, 0.22)]], 0.012, { t: 'blacha', c: '#b98468', s: 0.5, glow: 0.08 }, 5); return; }
  // czoła belek w tylnym i bocznych licach, pod nimi rygiel
  const end: Skin = { t: 'czolo', c: shade(p.st.wood, 2.3, 0.75), s: 0.3, vary: 0.16, glow: 0.14 }, tier = p.tiers.find(t => t.rooms.includes(s.from))!; for (const x of joists({ x0: tier.x0, x1: tier.x1 })) for (const dx of [-0.22, 0.22]) if (x + dx > s.x0 + 0.09 && x + dx < s.x1 - 0.09) m.box(x + dx, lo + 0.13, s.z0 + 0.03, 0.14, 0.17, 0.08, end, { bevel: 0.016, jit: 0.006 });
  m.box((s.x0 + s.x1) / 2, lo + 0.03, s.z0 + 0.03, s.x1 - s.x0, 0.05, 0.06, { ...side, t: 'drewno', c: shade(p.st.wood, 1.5, 0.8) }, { grain: 0, bevel: 0.01 }); for (const [x, e] of [[s.x0, 1], [s.x1, -1]] as const) m.box(x + e * 0.03, lo + 0.03, (s.z0 + s.z1) / 2, 0.06, 0.05, s.z1 - s.z0, { ...side, t: 'drewno', c: shade(p.st.wood, 1.5, 0.8) }, { grain: 2, bevel: 0.01 });
}
/** Krawędź otworu, barierka i koniec poręczy na wyższym piętrze (w siatce górnego pokoju). */
export function balustrade(p: Plan, s: Shaft, m: Mason) {
  const modern = p.lv.id === 'deweloper', steel: Skin = { t: 'tynk', c: '#7d8289', s: 0.8, gloss: 0.6 }, c: Skin = modern ? steel : { t: 'drewno', c: shade(p.st.wood, 1.75, 0.85), s: 1.2, vary: 0.1, gloss: 0.3 }, worn: Skin = modern ? { ...steel, c: '#b4b9bf', gloss: 0.8 } : { t: 'drewno', c: shade(p.st.wood, 2.35, 0.7), s: 1.2, vary: 0.1, gloss: 0.5 }, y = s.by, far = s.bx > s.ax ? s.x0 : s.x1, near = s.bx > s.ax ? s.x1 : s.x0, z = s.z0 - 0.03;
  // wytarta listwa dookoła i jasny przekrój desek podłogi
  const lip = 0.075; for (let x = s.x0 - lip; x < s.x1 + lip - 0.05; ) { const w = Math.min(s.x1 + lip - x, m.R(0.5, 1.1)); for (const zz of [s.z1 + lip / 2, s.z0 - lip / 2]) m.box(x + w / 2, y - 0.004, zz, w - 0.006, 0.036, lip, worn, { grain: 0, bevel: 0.008, jit: 0.003 }); x += w; } for (const x of [s.x0 - lip / 2, s.x1 + lip / 2]) m.box(x, y - 0.004, (s.z0 + s.z1) / 2, lip, 0.036, s.z1 - s.z0, worn, { grain: 2, bevel: 0.008 });
  m.wall(s.x0, s.z0, s.x1, s.z0, y - 0.045, y, worn).wall(s.x0, s.z1, s.x0, s.z0, y - 0.045, y, worn).wall(s.x1, s.z0, s.x1, s.z1, y - 0.045, y, worn);
  // słupki i poręcze: jasny, wyślizgany wierzch i przednia krawędź
  const post = (x: number, zz: number) => { const rot = [m.R(-2, 2), 0, m.R(-2, 2)] as const; m.box(x, y + 0.45, zz, 0.056, 0.9, 0.056, c, { bevel: 0.01, rot }); m.box(x, y + 0.45, zz + 0.03, 0.02, 0.86, 0.008, worn, { rot, skip: 'b' }); m.box(x, y + 0.925, zz, 0.075, 0.045, 0.075, worn, { bevel: 0.014, rot }); }, rail = (a: readonly [number, number, number], b: readonly [number, number, number], cap: boolean) => { m.beam(a, b, 0.05, 0.055, c, { bevel: 0.01 }); if (cap) m.beam([a[0], a[1] + 0.034, a[2]], [b[0], b[1] + 0.034, b[2]], 0.066, 0.02, worn, { bevel: 0.007 }); };
  for (const h of [0.86, 0.45]) { rail([far, y + h, z], [near, y + h + m.R(-0.03, 0.03), z], h > 0.6); rail([far, y + h, z], [far, y + h + m.R(-0.02, 0.02), s.z1], h > 0.6); } post(far, z); post(near, z); post(far, s.z1); post((far + near) / 2, z);
  if (s.ladder) return; // koniec poręczy schodów wychodzi z otworu
  const zf = Z.stairs + STAIR_W / 2 - 0.03, at = (t: number): [number, number] => [s.ax + (s.bx - s.ax) * t, s.ay + (s.by - s.ay) * t], a = at(CUT / N), b = at(1); rail([a[0], a[1] + HR, zf], [b[0], b[1] + HR, zf], true); post(b[0], zf);
  for (let i = CUT; i < N; i++) { const [x, yy] = at(i / N); if (modern) m.tube([[x, yy, zf], [x, yy + HR, zf]], 0.012, c, 4, false); else m.lathe([[0.016, 0], [0.024, 0.12], [0.014, 0.3], [0.026, 0.46], [0.014, 0.62], [0.018, HR - 0.02]], x, yy, zf, c, 6, [m.R(-2, 2), 0, m.R(-3, 3)]); }
}

// ------------------------------------------------------------------ drzwi i łańcuchy
interface Leaf { g: Group; part: Part; side: number; k: number; ph: number; shut: Map<string, number> }
export interface Doors { obj: Group[]; chains: Fx; lock(room: string, k: number): void; step(t: number): void }
/** Skrzydła wszystkich drzwi. Otwarte leżą przy ścianie, zatrzaśnięte oplatają widmowe łańcuchy. */
export function buildDoors(p: Plan, paps: Papers): Doors {
  const list: Leaf[] = [], by = new Map<string, Leaf[]>();
  for (const k of p.parts) {
    if (!k.door) continue; const own = k.exit ? (k.right ?? k.left)! : k.floor % 2 ? k.left! : k.right!, side = own === k.left ? -1 : 1, m = new Mason(paps, 60 + list.length * 7 + p.seed), W = DOOR.w - 0.03, H = DOOR.h - 0.03, c = k.exit ? '#4a5a4c' : shade(own.look.trim, 1.35), s: Skin = { t: 'drewno', c, s: 1.4, gloss: 0.35 }, pan: Skin = { ...s, c: shade(c, 0.78) }, modern = p.lv.id === 'deweloper';
    if (modern) m.box(0, H / 2, W / 2, 0.05, H, W, { t: 'tynk', c: '#5f646c', s: 1.6, gloss: 0.5 }, { bevel: 0.01 }); else { m.box(0, H / 2, W / 2, 0.036, H, W, pan, { grain: 1 }); for (const [y, h] of [[0.12, 0.24], [1.02, 0.16], [H - 0.09, 0.18]]) m.box(0, y, W / 2, 0.062, h, W, s, { grain: 2, bevel: 0.01 }); for (const z of [0.07, W / 2, W - 0.07]) m.box(0, H / 2, z, 0.06, H, 0.14, s, { grain: 1, bevel: 0.01 }); }
    for (const e of [-1, 1]) { m.box(e * 0.04, 1.06, W - 0.09, 0.02, 0.2, 0.055, { t: 'blacha', c: '#8a6c3a', s: 0.4, gloss: 0.7 }, { bevel: 0.006 }); m.tube([[e * 0.045, 1.1, W - 0.09], [e * 0.09, 1.1, W - 0.09], [e * 0.092, 1.09, W - 0.21]], 0.012, { t: 'blacha', c: '#a07e42', s: 0.4, gloss: 0.8 }, 5); }
    const g = new Group(); g.add(m.mesh(k.exit ? own.cell : own.cell, { grime: 0.7 })); g.position.set(k.exit ? k.x + (k.kind === 2 ? -0.06 : 0.06) : k.x, k.y0 + 0.02, Z.door - DOOR.w / 2 + 0.015); const l: Leaf = { g, part: k, side, k: 0, ph: list.length * 1.7, shut: new Map() }; list.push(l); for (const r of [k.left, k.right]) if (r) { const a = by.get(r.r.id) ?? []; a.push(l); by.set(r.r.id, a); }
  }
  const { fx, uK } = chainsMesh(list.map(l => ({ x: l.g.position.x, y: l.part.y0, w: l.part.kind === 1 ? 0.33 : p.st.T / 2 + 0.24, cx: l.part.kind === 1 ? l.part.x : l.part.x + (l.part.kind === 2 ? -1 : 1) * p.st.T * 0.5 })));
  return { obj: list.map(l => l.g), chains: fx, lock: (r, k) => { for (const l of by.get(r) ?? []) { l.shut.set(r, k); l.k = Math.max(...l.shut.values()); } }, step: t => { let any = 0; list.forEach((l, i) => { const k = l.k, e = Math.min(1, k * 1.9), shut = 1 - (1 - e) ** 3, rattle = k > 0.05 ? Math.sin(t * 41 + i) * 0.012 * k : 0; l.g.rotation.y = l.side * ((1 - shut) * (2.86 + 0.035 * Math.sin(t * 0.5 + l.ph)) + rattle); uK[i] = Math.max(0, (k - 0.25) / 0.75); any = Math.max(any, uK[i]); }); fx.mesh.visible = any > 0.004; } };
}
function chainsMesh(doors: { x: number; y: number; w: number; cx: number }[]): { fx: Fx; uK: Float32Array } {
  const S = 84, P: number[] = [], D: number[] = [], M: number[] = [], ix: number[] = [], uK = new Float32Array(12), a = new Vector3(), b = new Vector3(), c = new Vector3();
  doors.forEach((d, i) => {
    for (const w of [0, 1, 2]) { const turns = w === 2 ? 1 : 1.75, dir = w === 1 ? -1 : 1, f = (u: number, o: Vector3) => { const an = dir * u * turns * 6.283 + w * 2.2; return w === 2 ? o.set(d.cx + Math.cos(an) * (d.w + 0.1), d.y + 1.25 + 0.1 * Math.cos(an), Z.door + Math.sin(an) * 0.86) : o.set(d.cx + Math.cos(an) * d.w, d.y + 0.3 + 1.95 * u + 0.08 * Math.sin(an * 2), Z.door + Math.sin(an) * 0.76); }; let len = 0; const base = P.length / 3; f(0, a); for (let q = 0; q <= S; q++) { const u = q / S; f(u, b); len += b.distanceTo(a); a.copy(b); f(u + 0.004, c).sub(b); for (const e of [-1, 1]) { P.push(b.x, b.y, b.z); D.push(c.x, c.y, c.z, 0); M.push(e, u, len, i); } } for (let q = 0; q < S; q++) { const o = base + q * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
    const o = P.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(d.cx, d.y + 1.18, Z.door + 0.9); D.push(x, y, 0, 1); M.push(x, 0, y, i); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
  });
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aD', new BufferAttribute(new Float32Array(D), 4)); g.setAttribute('aM', new BufferAttribute(new Float32Array(M), 4)); g.setIndex(ix);
  const m = toFx(new Mesh(g, fxMat({ side: DoubleSide, uniforms: { uK: { value: uK }, uC: { value: new Color('#8fc4ff') }, uC2: { value: new Color('#f0fbff') } },
    vert: /* glsl */`attribute vec4 aD, aM; uniform float uK[12]; varying vec4 vM; varying float vK, vT; void main(){ vK = uK[int(aM.w + .5)]; vM = aM; vT = aD.w; vec3 p = position; vec4 mv; if (aD.w > .5) { mv = viewMatrix * vec4(p, 1.); mv.xy += aD.xy * .2 * smoothstep(.55, .95, vK) * (1. + .5*(1.-vK)); } else { p += .05*(1.-vK)*vec3(sin(aM.z*9. + lTime*20.), cos(aM.z*7. + lTime*23.), 0.); mv = viewMatrix * vec4(p, 1.); vec3 d = (viewMatrix * vec4(aD.xyz, 0.)).xyz; vec3 s = cross(normalize(d), normalize(-mv.xyz)); mv.xyz += normalize(s + vec3(1e-5)) * aM.x * .075; } gl_Position = projectionMatrix * mv; }`,
    frag: /* glsl */`varying vec4 vM; varying float vK, vT; uniform vec3 uC, uC2; void main(){ if (vK <= .002) discard; float a = 0., hot = 0.;
      if (vT > .5) { vec2 q = vec2(vM.x, vM.z); vec2 b = abs(q - vec2(0.,-.22)) - vec2(.46,.36); float body = smoothstep(.06, 0., length(max(b, 0.)) + min(max(b.x,b.y), 0.) - .06); float sh = smoothstep(.1, .02, abs(length((q - vec2(0.,.2))*vec2(1.,.82)) - .34)) * step(.12, q.y); float key = smoothstep(.13,.09, length(q - vec2(0.,-.14))) + smoothstep(.05,.02,abs(q.x))*step(-.45,q.y)*step(q.y,-.14); a = max(body*(.62 - .6*min(key,1.)), sh); hot = .4; a *= smoothstep(.5, .9, vK); }
      else { float seg = vM.z/.13, id = floor(seg), f = fract(seg) - .5; float ring = smoothstep(.2, .06, abs(length(vec2(f*1.75, vM.x*1.15)) - .72)); float bar = smoothstep(.3, .12, abs(vM.x)) * smoothstep(.62, .5, abs(f)); a = mod(id, 2.) < .5 ? ring : bar; float run = vK*1.25 - vM.y; a *= smoothstep(0., .06, run); hot = smoothstep(.16, 0., run) * (1.-smoothstep(.96, 1., vK)) * 2.; float halo = pow(max(0., 1.-abs(vM.x)), 2.); a = a*.95 + halo*.14*smoothstep(0.,.06,run); hot += .35*smoothstep(.6, .9, l_noise(vec3(vM.z*3. - lTime*3., vM.w, lTime))); }
      a *= smoothstep(0., .15, vK) * (.28 + .72*l_soft(.35)); if (a < .004) discard; vec3 c = mix(uC, uC2, clamp(hot, 0., 1.)); gl_FragColor = vec4(c*a*(1.15 + hot*1.6), a*.35); }` })));
  m.frustumCulled = false; m.renderOrder = 3; return { fx: { mesh: m, dispose: () => { g.dispose(); (m.material as ShaderMaterial).dispose(); } }, uK };
}
