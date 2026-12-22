import { Color, Euler, Mesh, PlaneGeometry, Quaternion, Vector3, type IUniform } from 'three';
import model from '../../models/strzyga.bin';
import type { Glow } from '../flux.ts';
import { fxMat, toFx } from '../fxlayer.ts';
import { Dangle } from '../model.ts';
import { seam } from '../../sculpt/demons/trojka/szew.ts';
import { bodyMat, type Ghost } from '../spectral.ts';
import type { DemonSpec } from './base.ts';
import { detailMat, dress } from './trojka/detal.ts';
import { igly, type Igla } from './trojka/igly.ts';
import { drift, ease, holdQ, local, mix, once, reach, snap, swell, thud, turnOf } from './trojka/ruch.ts';

const FLUX = '#e8f0ff', FLUX2 = '#ffffff', RED = '#ff2a12', PHI = [-0.12, -0.05, 0, 0.05, 0.14, 0.38, 0.76, 1.14];
/** Poza skrzydła: [wzniesienie, do przodu (dookoła pionu), zgięcie] ramienia, przedramienia i dłoni, potem lotki: wychylenie, wachlarz, dookoła pionu, zgięcie. Radiany. */
type Wing = readonly number[];
const REST: Wing = [-0.84, 0.06, 0, 0.3, 1.98, 0, -0.85, 1.9, 0, 0.26, -0.82, 1.5, 0.05], WARY: Wing = [-0.66, 0.3, 0, 0.3, 1.62, 0, -0.15, 1.45, 0, 0.2, -0.7, 1.35, 0.08], SPREAD: Wing = [0.28, -0.12, 0, 0.12, 0.08, 0, 0.36, 0.05, 0, 0.16, 0.12, 0, -0.1], UP: Wing = [0.78, -0.1, 0, 0.62, 0.1, 0, 0.95, 0.1, 0, 0.5, 0.05, 0, -0.1],
  MANTLE: Wing = [0.42, 0.75, 0, -0.18, 1.0, 0.1, -0.62, 1.05, 0.35, 0.05, -0.25, 0.7, 0.35], BACK: Wing = [0.42, -0.95, 0, 0.5, -1.1, 0, 0.62, -1.0, 0, 0.36, 0.16, -0.9, -0.35];
interface Bag { mute: [IUniform<number>, number][]; chains: Dangle[]; slit: { oK: IUniform<number>; oW: IUniform<number> }; eye: Vector3; glow?: Glow; open: number; from: number[]; to: number[]; when: number; k: number; w: number[] }
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), Q = V(), P = V(), AT = V(), q2 = new Quaternion(), E = new Euler(0, 0, 0, 'YXZ'), q0 = new Quaternion(), q1 = new Quaternion(), ELBOW = [V(0.9, -0.5, -0.1), V(-0.9, -0.5, -0.1)];
const blend = (w: number[], to: Wing, k: number) => { for (let i = 0; i < w.length; i++) w[i] += (to[i] - w[i]) * k; };
const abs = (s: number, elev: number, yaw: number, bend: number, out: Quaternion) => out.setFromEuler(E.set(-bend, -s * yaw, s * elev));
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export const spec: DemonSpec = {
  model, flux: FLUX, flux2: FLUX2, aura: 0.075, body: 1, float: 0.03,
  setup(d) {
    const mute: Bag['mute'] = [], tame = (k: number, red = false): Ghost => { const u = { value: 0 }; mute.push([u, k]); return red ? { ...d.g, sFlux: { value: new Color(RED) }, sFlux2: { value: new Color('#ff7a3a') }, sPower: u } : { ...d.g, sPower: u }; }, dim = tame(0.3), calmed = tame(0.22), cloth = detailMat(d.cell, dim, 'plotno', { rim: 0.5, smoke: 0.04 }), plume = detailMat(d.cell, dim, 'pioro', { rim: 0.26, smoke: 0 }), skin = detailMat(d.cell, calmed, 'cialo', { rim: 0.45 }), hem = detailMat(d.cell, dim, 'plotno', { rim: 0.06, smoke: 0.02 }), wax = detailMat(d.cell, calmed, 'wosk', { rim: 0.3 }), hair = detailMat(d.cell, calmed, 'wlos', { rim: 0.3, smoke: 0.02 }), strands = detailMat(d.cell, calmed, 'wlos', { rim: 0.05, smoke: 0 });
    const red = tame(0.12, true), inner = bodyMat(d.cell, red, 0.5), innerFur = bodyMat(d.cell, red, 0.1);
    dress(d, { gown: cloth, 'gown:1': hem, shroud: cloth, rags: cloth, _skin: skin, _hands: skin, _maskL: wax, _maskP: wax, _hair: hair, '_hair:1': strands, '_skin:1': plume, _sickle: detailMat(d.cell, calmed, 'metal', { rim: 0.2 }), _wings: plume, '_wings:1': plume, '_wings:2': plume, '_wings:3': plume, _mantle: plume, '_mantle:1': plume, _owl: detailMat(d.cell, red, 'szlara', { rim: 0.35, mid: [0.046, 2.197, 0], smoke: 0 }), '_owl:1': innerFur });
    // podwójny rząd igiełek: w dziobie u góry i u dołu, i wzdłuż pęknięcia na obu połówkach maski
    const fang = (bone: string, list: Igla[]) => { const m = new Mesh(igly(list, local(d, bone, V()), [0.42, 0.3, 0.2], [0.93, 0.88, 0.76]), inner); m.frustumCulled = false; m.castShadow = true; d.rig.bones[bone].add(m); }, up: Igla[] = [], low: Igla[] = [], edge: Record<string, Igla[]> = { L: [], P: [] };
    for (const row of [0, 1]) { for (let i = 0; i < 13 - row; i++) { const a = ((i + row * 0.5) / 12 - 0.5) * 3.5, x = Math.sin(a), r = 0.8 + 0.4 * rnd(i + row * 31), z = 0.072 - row * 0.02 - 0.03 * x * x; up.push({ at: V(x * (0.041 - 0.005 * row), 2.081 + Math.cos(a) * (0.043 - 0.004 * row), z), dir: V(-x * 0.45, -1, 0.12), len: (0.034 - 0.009 * row) * r, r: 0.0031, hook: V(0, 0, -0.25) }); low.push({ at: V(x * (0.043 - 0.006 * row), 2.038 + 0.038 * x * x, 0.08 - row * 0.016 - 0.052 * x * x), dir: V(-x * 0.35, 1, 0.1), len: (0.036 - 0.01 * row) * (1.6 - r), r: 0.0031, hook: V(0, 0, -0.25) }); }
      for (const [n, sd] of [['L', 1], ['P', -1]] as const) for (let i = 0; i < 15; i++) { const y = 2.04 + (i + row * 0.5) * 0.0172, z = (row ? 0.09 : 0.112) * Math.sqrt(Math.max(0.05, 1 - ((y - 2.17) / 0.158) ** 2)) + 0.012; edge[n].push({ at: V(sd * 0.007 + seam([0, y, 0]), y, z), dir: V(-sd, 0.12 * (rnd(i + row * 9) - 0.5), -0.35), len: (0.034 - 0.01 * row) * (0.65 + 0.6 * rnd(i * 3 + row * 17)), r: 0.0028, hook: V(0, -0.2, -0.3) }); } }
    fang('owl', up); fang('jaw', low); fang('maskL', edge.L); fang('maskP', edge.P);
    // czerwone światło, które wycieka szczeliną, a po otwarciu bije z całej twarzy
    const slit: Bag['slit'] = { oK: { value: 0 }, oW: { value: 0 } }, halo = toFx(new Mesh(new PlaneGeometry(1.5, 1.5), fxMat({ uniforms: { ...slit, sShow: d.g.sShow } as Record<string, IUniform>, vert: 'uniform float oW; varying vec2 q; void main(){ q = position.xy/.75; vec4 mv = modelViewMatrix*vec4(position.xy, 0., 1.); mv.z += mix(.2, -.25, oW); gl_Position = projectionMatrix*mv; }',
      frag: /* glsl */`varying vec2 q; uniform float oK, oW, sShow; void main(){ if (oK < .01) discard; float r = length(q), w = mix(.012, .2, oW), an = atan(q.y, q.x); float slit = exp(-pow(abs(q.x)/w, 1.4)) * smoothstep(.24 + .16*oW, .02, abs(q.y)); float ray = l_noise(vec3(an*5., r*1.2 - fClock*1.7, 3.))*l_noise(vec3(an*13., r*2. - fClock*2.6, 8.)); float glow = .03/(r*r*2.2 + .035)*smoothstep(1., .2, r); float a = (slit*.9*(1. - oW)*(1. - oW) + oW*(glow*.05 + ray*.75*smoothstep(1., .1, r)*smoothstep(.02, .22, r))) * oK * sShow * (.86 + .14*sin(lTime*31.)) * mix(1., l_soft(.12), oW); gl_FragColor = vec4(mix(vec3(1.,.09,.03), vec3(1.,.5,.26), clamp(slit*.6 + glow*.25, 0., 1.))*a, 0.); }` })));
    halo.position.set(0, 0.01, 0.1); halo.frustumCulled = false; halo.renderOrder = 6; d.rig.bones.head.add(halo); halo.position.y = 0.14;
    const b = d.rig.bones, bag: Bag = { mute, chains: ['L', 'P'].flatMap(n => [new Dangle([1, 2, 3, 4].map(i => b[`hair${n}${i}`]), 24, 0.7), new Dangle([1, 2, 3, 4].map(i => b[`rag${n}${i}`]), 12, 0.9)]), slit, eye: V(), open: 0, from: [0, 0, 0], to: [0, 0, 0], when: -9, k: -1, w: [...REST] }; Object.assign(d.bag, bag);
  },
  animate({ d, b, t, dt, cast, since, power, near, tier, look }) {
    const g = d.bag as unknown as Bag; for (const [u, m] of g.mute) u.value = power * m; const s = tier ? since : 99, c = (i: number) => cast === i && s < 4.2, seed = d.g.sSeed.value, w = g.w; for (let i = 0; i < w.length; i++) w[i] = REST[i];
    // --- głowa: posąg, potem skręt szybszy niż mrugnięcie
    d.built.obj.worldToLocal(Q.copy(look)); const seek = Math.max(-1.5, Math.min(1.5, Math.atan2(Q.x, Q.z))), gap = 2.7 - 1.1 * near, k = Math.floor((t + seed) / gap);
    if (k !== g.k) { g.k = k; g.when = t; for (let i = 0; i < 3; i++) g.from[i] = g.to[i]; const r = rnd(k), r2 = rnd(k + 0.37), side = r2 > 0.5 ? 1 : -1; if (r < 0.2) g.to = [side * (2.3 + 0.5 * r2), 0.05, 0]; else if (r < 0.42) g.to = [seek, 0.05, side * (1.0 + 0.55 * r2)]; else if (r < 0.7) g.to = [seek * 0.6 + side * 0.9 * r2, -0.05, side * 0.2]; else g.to = [seek, 0.02 + 0.1 * r2, side * 0.12]; }
    const hk = snap(0, 0.17, t - g.when), jolt = thud(t - g.when, 0.15, 13, 40) * 0.05; let yaw = mix(g.from[0], g.to[0], hk) + jolt * 2, nod = mix(g.from[1], g.to[1], hk) + 0.08 * near, roll = mix(g.from[2], g.to[2], hk) + jolt, open = 0, reachNeck = 0, crouch = 0.02 * near, lean = 0.05 + 0.1 * near, twist = 0, rise = 0, jaw = 0.1, spasm = 0, flail = 0, hands = 0, calm = 1;
    blend(w, WARY, near * 0.75); const ruffle = swell((t + seed) % 6.3, 5.2, 5.3, 5.5, 5.9); for (let i = 0; i < 1; i++) w[9] += 0.05 * ruffle; const still = Math.sin(t * 0.8 + seed) * 0.006;
    const still0 = (a: number, z: number, kk: number) => { yaw = mix(yaw, a, kk); roll = mix(roll, z, kk); };
    // --- 0: szelest skrzydeł, coś dużego siada na parapecie
    if (c(0)) { const o = swell(s, 0.02, 0.2, 0.95, 1.7), beat = Math.sin((s - 0.06) * 21) * swell(s, 0.05, 0.2, 0.5, 1.05); blend(w, SPREAD, o * 0.92); blend(w, UP, Math.max(0, beat) * 0.9 * o); w[0] -= 0.42 * Math.max(0, -beat); w[3] -= 0.3 * Math.max(0, -beat); w[9] -= 0.4 * beat * o; rise += 0.24 * swell(s, 0.08, 0.35, 0.5, 0.95) - 0.07 * thud(s, 0.95, 6, 14); crouch += 0.2 * swell(s, 0.8, 0.98, 1.05, 1.6) + 0.12 * swell(s, 0, 0.08, 0.1, 0.2); lean += 0.28 * o; nod += 0.2 * o; still0(seek, 0.5 * swell(s, 1.0, 1.12, 1.6, 1.75), o); flail = o * 0.6; }
    // --- 1: cień za plecami, rozpina nad ofiarą namiot z piór
    if (c(1)) { const f = swell(s, 0, 0.16, 0.2, 0.42), o = swell(s, 0.18, 0.5, 1.7, 2.7), cr = ease(0.55, 1.6, s); w[7] += 0.7 * f; w[4] += 0.6 * f; crouch += 0.2 * f; blend(w, MANTLE, o); w[9] += 0.05 * Math.sin(t * 3) * o; rise += 0.26 * o; lean += 0.12 * f + 0.34 * o; nod += 0.36 * o; still0(seek * 0.5, 1.45 * cr, o); calm = 1 - o; reachNeck += 0.1 * o; open = 0.07 * o; }
    // --- 2: pisk
    if (c(2)) { const f = swell(s, 0, 0.17, 0.2, 0.3), o = snap(0.2, 0.3, s) * (1 - ease(1.05, 1.9, s)), sh = Math.sin(t * 71) * o; blend(w, WARY, f); blend(w, BACK, o); w[9] += 0.07 * Math.sin(t * 53) * o; lean += -0.24 * f + 0.4 * o; nod += -0.45 * f - 0.36 * o; reachNeck += 0.17 * o - 0.04 * f; still0(seek + 0.05 * sh, 0.06 * Math.sin(t * 63) * o, Math.max(f, o)); open = 0.24 * o + 0.03 * sh; jaw = 0.5 * o; crouch += 0.1 * f; spasm = o; }
    // --- 3: druga dusza: pazury na krawędziach maski, rozdarcie, pełny obrót głowy, zatrzaśnięcie
    if (c(3)) {
      const grab = swell(s, 0.02, 0.2, 0.27, 0.4), o = snap(0.25, 0.42, s) * (1 - ease(2.35, 2.5, s)), wide = snap(0.28, 0.5, s) * (1 - ease(2.5, 3.6, s)), spin = ease(0.95, 1.3, s) * Math.PI * 2, sh = Math.sin(t * 47) * o;
      hands = grab; blend(w, UP, wide); w[0] += 0.1 * Math.sin(t * 9) * wide; w[3] += 0.12 * Math.sin(t * 9 - 0.6) * wide; w[6] += 0.16 * Math.sin(t * 9 - 1.1) * wide; w[9] -= 0.14 * Math.sin(t * 9 - 1.5) * wide; open = 0.05 * grab + o * (0.94 + 0.05 * Math.sin(t * 23)); jaw = 0.2 + 0.55 * o + 0.1 * sh; still0(seek * 0.6, 0.0, Math.max(grab, wide)); yaw += spin + 0.03 * sh; roll += 0.035 * Math.sin(t * 39) * o - 0.4 * swell(s, 2.5, 2.6, 3.1, 3.4); nod += 0.24 * grab - 0.12 * o; lean += 0.2 * grab + 0.2 * o; crouch += 0.18 * grab; rise += 0.26 * wide; reachNeck += 0.13 * o; spasm = o; flail = wide; calm = 1 - wide; }
    g.open = open;
    // --- ciało: nic nie oddycha
    b.hips.position.y += still + rise - crouch * 0.5; b.hips.rotation.set(lean * 0.2, 0.02 * drift(t * 0.3, seed), 0); b.spine.rotation.set(lean * 0.4 + crouch * 0.5, twist, 0); b.chest.rotation.set(lean * 0.4 + crouch * 0.4, twist, 0.008 * Math.sin(t * 90) * spasm); const back = -(lean + crouch * 0.9) * 0.5;
    b.neck.rotation.set(back + nod * 0.25 + 0.5 * reachNeck, yaw * 0.3, roll * 0.2); b.neck2.rotation.set(nod * 0.25, yaw * 0.3, roll * 0.3); b.head.rotation.set(back + nod * 0.5 - 0.5 * reachNeck, yaw * 0.4, roll * 0.5); b.neck.position.y += reachNeck * 0.3; b.neck2.position.y += reachNeck * 0.5; b.neck2.position.z += reachNeck * 0.35; b.head.position.y += reachNeck * 0.5; b.head.position.z += reachNeck * 0.35;
    // --- maska i to, co pod nią
    const crackle = near * 0.012 * (0.5 + 0.5 * Math.sin(t * 13)), op = open + crackle; for (const [n, k2] of [['L', 1], ['P', -1]] as const) { const m = b[`mask${n}`]; const fl = op * op * 0.012; m.rotation.set(-0.12 * op, k2 * 0.36 * op, -k2 * (0.34 * op + fl * Math.sin(t * 19 + k2))); m.position.x += k2 * (0.135 * op + fl * Math.sin(t * 23)); m.position.z += 0.05 * op; m.position.y += fl * Math.sin(t * 17 + k2 * 2) - 0.02 * op; }
    b.owl.scale.setScalar(0.78 + 0.62 * ease(0.05, 0.75, op)); b.owl.position.z += 0.075 * ease(0.1, 0.8, op); b.jaw.rotation.x = jaw * 0.75; b.jaw.position.y -= 0.055 * jaw; b.beak.rotation.x = -0.25 * jaw; g.slit.oW.value = ease(0.08, 0.7, op); g.slit.oK.value = Math.min(1.3, 0.22 * near + op * 6) * (1 + 0.3 * power);
    // --- skrzydła
    turnOf(d, 'chest', q0); for (const [n, sd] of [['L', 1], ['P', -1]] as const) {
      const lag = sd > 0 ? 0 : 0.35, fl = flail * 0.05 * Math.sin(t * 31 + lag * 5) + 0.03 * ruffle * Math.sin(t * 46 + lag * 9);
      b[`clav${n}`].rotation.z = sd * Math.max(-0.04, 0.06 + w[0] * 0.2); holdQ(d, `arm${n}`, abs(sd, w[0] + fl * 0.5, w[1], w[2], q1).premultiply(q0)); holdQ(d, `fore${n}`, abs(sd, w[3] + fl, w[4], w[5], q1).premultiply(q0)); holdQ(d, `hand${n}`, abs(sd, w[6] + fl * 1.4, w[7], w[8], q1).premultiply(q0));
      if (hands > 0) { local(d, 'head', P, Q.set(sd * 0.2, 0.05, 0.2)); reach(d, `arm${n}`, `fore${n}`, `hand${n}`, P, hands, ELBOW[sd > 0 ? 0 : 1]); q1.setFromEuler(E.set(-0.5, sd * -2.5, sd * 0.9)).premultiply(q0); const hb = b[`hand${n}`], keep = q2.copy(hb.quaternion); holdQ(d, `hand${n}`, q1); hb.quaternion.copy(keep.slerp(hb.quaternion, hands)); }
      for (let i = 0; i < 8; i++) { const hang = i / 7, sway = 0.012 * Math.sin(t * 1.4 - i * 0.5 + sd) + fl * (0.7 + hang) + 0.04 * ruffle * Math.sin(t * 38 + i * 1.7); holdQ(d, `quill${n}${i}`, abs(sd, w[9] + PHI[i] * w[10] + sway, w[11] * (0.4 + 0.6 * hang), w[12] - 0.05 * (i % 2) - 0.12 * (1 - calm) * hang * Math.sin(t * 6 - i), q1).premultiply(q0)); }
      const claw = 0.22 * near + 0.5 * hands + 0.3 * spasm, tw = 0.05 * Math.sin(t * 2.2 + sd) + 0.25 * swell((t + seed + sd) % 5.1, 4, 4.06, 4.1, 4.25); for (const [f, k3] of [['fingA', 1], ['fingB', 1.15]] as const) { b[`${f}${n}`].rotation.z = -sd * (0.15 - claw * 0.5 + tw * k3); b[`${f}${n}2`].rotation.z = -sd * (0.35 + claw * 0.9 + tw); } b[`thumb${n}`].rotation.y = sd * 0.3 * claw;
    }
    // --- suknia: prawie nieruchoma, dopóki nic się nie dzieje
    const air = 0.018 + 0.1 * flail + 0.12 * rise + 0.05 * spasm; for (let i = 1; i <= 3; i++) for (const [n, ph, sx, sz] of [['F', 0, 1, 0], ['B', 2, -1, 0], ['L', 1, 0, 1], ['P', 3, 0, -1]] as const) { const q = b[`gown${n}${i}`], wv = Math.sin(t * (1.3 + 6 * flail) - i * 0.9 + ph) * air * i * 0.5; q.rotation.x = -lean * 0.12 + wv * 0.8 - sx * rise * 0.2 * i; q.rotation.z = wv + sz * rise * 0.22 * i; }
    for (const n of ['L', 'P']) { const sd = n === 'L' ? 1 : -1; b[`hair${n}1`].rotation.set(-b.head.rotation.x - b.neck.rotation.x - lean * 0.5, 0, -roll * 0.8 + sd * 0.02); b[`rag${n}1`].rotation.x = -lean * 0.7 + 0.25 * flail; b[`rag${n}2`].rotation.x = 0.12 * flail * Math.sin(t * 7); b[`rag${n}1`].rotation.z = sd * 0.25 * flail; } for (const q of g.chains) q.step(dt);
    d.g.sBody.value = c(1) ? 1 - 0.4 * swell(s, 0.2, 0.6, 1.5, 2.6) : 1;
  },
  ambient(d, flux, { dt, cast, since, tier }) {
    const g = d.bag as unknown as Bag, w = AT; g.glow ??= flux.light(() => d.boneAt('owl', g.eye).add(P.set(0, -0.3, 0.42)), RED, 1, 5, 1e9, () => d.show * Math.min(1, g.open * 1.2) * 0.6);
    if (d.every('pióro', 0.8, dt)) flux.burst({ kind: 'feather', n: 1, at: d.boneAt(`quill${Math.random() < 0.5 ? 'L' : 'P'}${2 + Math.floor(Math.random() * 5)}`, w), spread: 0.12, vel: V(0, -0.16, 0.1), jit: 0.16, life: [2.4, 3.6], size: [0.055, 0.045], color: '#b9b2a2', color2: '#5a534a', solid: 0.95, curl: 0.35, spin: 1.6, drag: 2 });
    if (d.every('oddech', 2.2, dt)) flux.burst({ kind: 'smoke', n: 1, at: d.boneAt('jaw', w), spread: 0.02, vel: V(Math.sin(d.yaw) * 0.35, -0.05, 0.42), jit: 0.05, life: [0.9, 1.5], size: [0.03, 0.2], color: '#cfe0f2', color2: '#7f93ab', solid: 0.2, power: 0.35, curl: 0.25 });
    if (d.every('szron', 4, dt)) flux.burst({ kind: 'flake', n: 1, at: d.boneAt('gownF3', w), spread: 0.55, vel: V(0, 0.12, 0), jit: 0.1, life: [1.2, 2.2], size: [0.012, 0.02], color: '#dcecff', power: 0.9, solid: 0.1, curl: 0.4, spin: 1 });
    const plume = (n: number, out: number) => flux.burst({ kind: 'feather', n, at: d.boneAt('chest', w), spread: 0.6, out, jit: 0.7, vel: V(0, 0.5, 0.2), life: [1.6, 3], size: [0.07, 0.05], color: '#cfc8b6', color2: '#5a534a', solid: 0.95, curl: 0.9, spin: 3, grav: 0.5, drag: 1.8 });
    if (tier && cast === 0 && once(d, 'szelest', since, 0.22)) plume(9, 1.1); if (tier && cast === 2 && once(d, 'pisk', since, 0.28)) plume(7, 1.8); if (tier && cast === 3 && once(d, 'dusza', since, 0.4)) plume(20, 2.4);
  },
};
