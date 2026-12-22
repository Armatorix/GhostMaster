import { CylinderGeometry, DoubleSide, Mesh, PlaneGeometry, SphereGeometry, Vector3, type IUniform } from 'three';
import model from '../../models/skarbnik.bin';
import type { Glow } from '../flux.ts';
import { mat } from '../cell.ts';
import { fxMat, toFx } from '../fxlayer.ts';
import { Dangle } from '../model.ts';
import type { DemonRig, DemonSpec } from './base.ts';
import { detailMat, dress } from './trojka/detal.ts';
import { Billow } from './trojka/klab.ts';
import { Pendulum, drift, ease, hang, hold, mix, once, reach, snap, swell, thud } from './trojka/ruch.ts';

const FLUX = '#d8ff6a', FLUX2 = '#f6ffd0', N = 10;
const HEAD_OF_HAMMER = new Vector3(0, 0.324, 0.368), FLAME = new Vector3(0, -0.158, 0.142);
interface Bag { dangles: Dangle[]; lamp: Pendulum; anchor: Vector3; flame: Vector3; tip: Vector3; lit: number; u: { fK: IUniform<number>; core?: Mesh }; dust: Billow; glow?: Glow }
const R = new Vector3(), L = new Vector3(), OUT_R = new Vector3(-0.75, -0.35, -0.6), OUT_L = new Vector3(0.75, -0.35, -0.6), V = new Vector3();
const to = (v: Vector3, x: number, y: number, z: number, k: number) => { v.x += (x - v.x) * k; v.y += (y - v.y) * k; v.z += (z - v.z) * k; };
/** Jedno stuknięcie: zamach (-1), uderzenie w chwili `at` (+1), odbicie do zera. */
const knock = (x: number, at: number) => -swell(x, at - 0.3, at - 0.12, at - 0.07, at - 0.005) + swell(x, at - 0.06, at, at + 0.03, at + 0.3);

/** Płomień karbidówki i snop światła z odbłyśnika. */
function lampLight(d: DemonRig, u: Bag['u']) {
  const flame = toFx(new Mesh(new PlaneGeometry(0.9, 0.9), fxMat({ uniforms: { fK: u.fK }, vert: 'varying vec2 q; void main(){ q = position.xy/.45; vec4 mv = modelViewMatrix * vec4(0.,0.,0.,1.); mv.xy += position.xy; mv.z += .06; gl_Position = projectionMatrix * mv; }',
    frag: /* glsl */`varying vec2 q; uniform float fK; void main(){ if (fK < .01) discard; float r = length(q), fl = .9 + .1*sin(lTime*31.) + .08*sin(lTime*17.3); vec2 p = q*vec2(1., 1.) - vec2(0., .035 + .01*sin(lTime*23.)); float tongue = smoothstep(.085, .0, length(p*vec2(1.7, 1. - .5*step(0., p.y)))); float halo = .022/(r*r*3. + .02) * smoothstep(1., .25, r); float ray = pow(max(0., 1. - abs(q.x*q.y)*90.), 3.)*smoothstep(.55, .0, r)*.16; float a = (tongue*.35 + halo*.2 + ray*.8) * fl * fK; vec3 c = mix(vec3(.62,.95,.22), vec3(1.,1.,.86), clamp(tongue + halo*.6, 0., 1.)); gl_FragColor = vec4(c*a, 0.); }` })));
  flame.position.copy(FLAME); flame.renderOrder = 6;
  const core = new Mesh(new SphereGeometry(1, 14, 10), mat(d.cell, { color: '#000000', grime: 0, extra: { key: 'karbid', uniforms: { fK: u.fK, sShow: d.g.sShow }, fragPars: 'uniform float fK, sShow;', fragColor: 'if (fK*sShow < .04) discard;', fragEmit: 'float l_e = clamp(dot(normalize(vViewPosition), normal), 0., 1.); totalEmissiveRadiance += mix(vec3(.55,.9,.2), vec3(1.,1.,.82), l_e*l_e) * fK * 9.;' } })); core.name = 'płomień'; core.position.copy(FLAME); d.rig.bones.lamp.add(core); u.core = core;
  const geo = new CylinderGeometry(0.95, 0.08, 2.3, 28, 1, true); geo.translate(0, 1.15, 0); geo.rotateX(Math.PI / 2);
  const beam = toFx(new Mesh(geo, fxMat({ side: DoubleSide, uniforms: { fK: u.fK }, vert: 'varying float h; varying vec3 n, v, w; void main(){ h = position.z/2.3; vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; n = normalize(mat3(modelMatrix)*vec3(position.xy, 0.)); v = normalize(cameraPosition - p.xyz); gl_Position = projectionMatrix*viewMatrix*p; }',
    frag: /* glsl */`varying float h; varying vec3 n, v, w; uniform float fK; void main(){ float e = pow(abs(dot(normalize(n), normalize(v))), 2.2); float dust = .45 + .9*l_fbm(w*3.1 + vec3(0., -lTime*.16, lTime*.07)); float a = e*pow(1.-h, 1.7)*smoothstep(0., .04, h)*dust*fK*.15*l_soft(.35); gl_FragColor = vec4(vec3(.86,1.,.5)*a, 0.); }` })));
  beam.position.set(0, -0.165, 0.12); beam.rotation.x = 0.16; beam.renderOrder = 3; for (const m of [flame, beam]) { m.frustumCulled = false; d.rig.bones.lamp.add(m); }
}

export const spec: DemonSpec = {
  model, flux: FLUX, flux2: FLUX2, aura: 0.075, body: 1, float: 0.05,
  setup(d) {
    const rock = detailMat(d.cell, d.g, 'skala', { rim: 0.34, smoke: 0.03 }), root = detailMat(d.cell, d.g, 'korzen', { rim: 0.22 }), hide = detailMat(d.cell, d.g, 'skora', { rim: 0.3 }), iron = detailMat(d.cell, d.g, 'metal', { rim: 0.2 });
    dress(d, { body: rock, arms: rock, _hands: rock, head: rock, _rubble: rock, _beard: root, _cap: detailMat(d.cell, d.g, 'czapka', { rim: 0.3, mid: [0, 2.12, 0.245] }), _belt: hide, _rope: hide, _hammer: hide, _brass: iron, _lamp: iron, _chain: iron });
    const b = d.rig.bones, u: Bag['u'] = { fK: { value: 1 } }, dust = new Billow(d.g, { lit: '#4a4a42', dark: '#070707', flash: FLUX, size: [0.72, 0.42, 0.6], density: 1, fill: -0.02, scale: 6, rise: -0.12, swirl: 0.9, solid: 0.9 }); dust.mesh.position.set(0, 0.3, 0); d.built.obj.add(dust.mesh); lampLight(d, u);
    const bag: Bag = { dangles: [new Dangle([b.beard1, b.beard2, b.beard3, b.beard4], 30, 0.7), new Dangle([b.beardL, b.beardL2], 34, 0.6), new Dangle([b.beardP, b.beardP2], 34, 0.6), new Dangle([b.rope1, b.rope2], 22, 0.8), new Dangle([b.tail1, b.tail2, b.tail3], 18, 1)], lamp: new Pendulum(0.42, 0.55), anchor: new Vector3(), flame: new Vector3(), tip: new Vector3(), lit: 1, u, dust }; Object.assign(d.bag, bag);
  },
  animate({ d, b, t, dt, cast, since, power, near, tier }) {
    const g = d.bag as unknown as Bag, s = tier ? since : 99, c = (i: number) => cast === i && s < 4, seed = d.g.sSeed.value, u = (t + seed) % 11.5;
    // --- spoczynek: ciężki oddech, trzy stuknięcia, długie nasłuchiwanie
    const busy = s < 3 ? 1 - ease(2.2, 3, s) : 0, idle = 1 - busy, listen = swell(u, 5.9, 6.6, 9.4, 10.4) * idle, lift = swell(u, 3, 4, 5.5, 6.1) * idle, tap = (knock(u, 4.3) + knock(u, 4.85) + knock(u, 5.4)) * idle, br = Math.sin(t * 1.15 + seed) * (1 - 0.85 * listen), slow = drift(t * 0.55, seed);
    let lean = 0.1 + 0.1 * near, turn = 0.1 * slow + 0.16 * lift, roll = 0.035 * drift(t * 0.7, 3), sink = 0.014 * br, nod = 0.02 - 0.04 * near, look = -0.12 * slow, tilt = 0.05 * drift(t * 0.6, 7), swellUp = 0, boom = 0, pull = 0;
    R.set(-0.93, 1.02 + 0.02 * br, 0.5); L.set(0.84, 1.22 + 0.02 * br + 0.05 * slow, 0.62); let rx = -0.55, ry = 0, rz = 0.16, lx = -0.8, jaw = 0.02 * near, lampOn = 1;
    to(R, -0.72, 1.36, 0.6, lift); R.z += 0.16 * tap; R.y -= 0.06 * tap; rx += lift * -0.05 + 0.75 * tap; sink -= 0.02 * Math.max(0, tap);
    look += 0.62 * listen; tilt += 0.34 * listen; nod += 0.1 * listen; turn += 0.16 * listen; lean += 0.12 * listen; to(L, 0.8, 1.04, 0.52, listen); jaw += 0.06 * listen; // ucho do ściany, nawet broda nieruchomieje
    to(L, 0.62, 1.52, 0.78, near * 0.75 * (1 - listen) * idle);
    // --- 0: stukanie w ściany, trzy razy za siebie
    if (c(0)) { const k = swell(s, 0, 0.17, 1.15, 1.75), h = knock(s, 0.26) + knock(s, 0.62) + knock(s, 0.98); turn += -0.95 * k; look += 0.85 * k; tilt += -0.12 * k + 0.1 * Math.max(0, h) * k; lean -= 0.1 * k; to(R, -0.98, 1.72, -0.5, k); R.z -= 0.26 * h * k; rx = mix(rx, -0.75 - 0.95 * h, k); ry = 0.3 * k; boom += 0.3 * Math.max(0, h); jaw += 0.18 * k; to(L, 0.7, 1.3, 0.78, k); }
    // --- 1: zatrzask, ręce jak skrzydła wrót
    if (c(1)) { const w = swell(s, 0, 0.2, 0.25, 0.34), h = swell(s, 0.24, 0.33, 0.95, 1.75), th = thud(s, 0.33, 4.5, 30); to(R, -1.5, 1.72, 0.05, w); to(L, 1.5, 1.72, 0.05, w); to(R, -0.2, 1.32, 0.9, h); to(L, 0.24, 1.42, 0.92, h); lean += -0.34 * w + 0.32 * h; nod += -0.12 * w - 0.12 * h; rx = mix(rx, -0.2, h); rz = mix(rz, -0.95, h) + 0.7 * w; swellUp += 0.09 * w; sink += -0.12 * h + 0.03 * th; roll += 0.05 * th; boom += 0.7 * h * Math.exp(-(s - 0.33) * 3); pull += w; jaw += 0.3 * h * Math.exp(-(s - 0.3) * 2); }
    // --- 2: chłód szybu, zdmuchuje własną lampę
    if (c(2)) { const k = swell(s, 0, 0.3, 1.5, 2.5), inh = swell(s, 0.05, 0.42, 0.46, 0.6), blow = swell(s, 0.46, 0.56, 1.2, 1.7); to(L, 0.36, 2.0, 0.86, k); to(R, -0.98, 0.9, 0.2, k); look += 0.32 * k; turn += 0.12 * k; lean += -0.22 * inh + 0.18 * blow; nod += -0.16 * inh + 0.02 * blow; swellUp += 0.12 * inh - 0.04 * blow; jaw += 0.1 * inh + 0.42 * blow; sink += 0.05 * inh - 0.08 * blow; lampOn = 1 - ease(0.5, 0.58, s) + ease(2.5, 3.3, s) * (Math.sin(t * 41) > -0.2 ? 1 : 0.2); tilt += 0.04 * Math.sin(t * 38) * blow; }
    // --- 3: tąpnięcie, oburącz w spąg
    if (c(3)) { const w = swell(s, 0, 0.24, 0.29, 0.36), h = snap(0.28, 0.37, s) * (1 - ease(1.25, 2.5, s)), th = thud(s, 0.37, 2.6, 34); to(R, -0.34, 2.5, 0.02, w); to(L, 0.1, 2.44, 0.05, w); to(R, -0.16, 0.62, 0.98, h); to(L, 0.2, 0.74, 0.9, h); rx = mix(rx, -1.25, w); rx = mix(rx, 0.95, h); lean += -0.36 * w + 0.66 * h; nod += 0.06 * w - 0.62 * h; swellUp += 0.14 * w; sink += 0.16 * w - 0.26 * h + 0.05 * th; roll += 0.05 * th; jaw += 0.25 * w + 0.5 * h; boom += 1.5 * h * Math.exp(-(s - 0.36) * 0.9); pull += w * 1.2; lampOn = s > 0.36 && s < 1.4 ? (Math.sin(s * 60) > 0 ? 1.4 : 0.15) : 1; }
    // --- ciało
    b.hips.position.y += sink; b.hips.rotation.z = roll * 0.6; b.hips.rotation.y = turn * 0.3; b.spine.rotation.set(lean * 0.45, turn * 0.3, roll * 0.5); b.chest.rotation.set(lean * 0.55 - 0.02 * br, turn * 0.4, roll * 0.5); b.chest.scale.setScalar(1 + 0.012 * br + swellUp);
    b.neck.rotation.set(-lean * 0.4 + nod * 0.4, look * 0.35, tilt * 0.35); b.head.rotation.set(-lean * 0.35 + nod * 0.6 + 0.03 * Math.sin(t * 27) * power, look * 0.65 - turn * 0.5, tilt * 0.65); b.head.scale.setScalar(1.2 / (1 + swellUp)); b.jaw.rotation.x = jaw; b.jaw.position.y -= jaw * 0.05;
    for (const [n, k] of [['L', 1], ['P', -1]] as const) { b[`clav${n}`].rotation.z = k * (0.03 * br + (n === 'L' ? L.y - 1.4 : R.y - 1.4) * 0.22); b[`clav${n}`].position.y += 0.012 * br; }
    reach(d, 'armP', 'foreP', 'handP', R, 1, OUT_R); reach(d, 'armL', 'foreL', 'handL', L, 1, OUT_L); hold(d, 'handP', rx, ry, rz); hold(d, 'handL', lx, 0, -0.08); const tapF = Math.max(0, Math.sin(t * 6.2)) * listen; b.fingAL.rotation.y = 0.12 * tapF; b.fingBL.rotation.y = 0.12 * Math.max(0, Math.sin(t * 6.2 - 0.9)) * listen;
    // --- bryłki: krążą, przy zamachu lgną do ciała, przy uderzeniu wylatują
    for (let i = 0; i < N; i++) { const r = b[`rub${i}`], p = r.position, a = Math.atan2(p.z, p.x) + t * (0.16 + 0.05 * (i % 4)), q = Math.hypot(p.x, p.z) * (1 - 0.3 * Math.min(1, pull) + 0.9 * boom), y = p.y + 0.045 * Math.sin(t * (0.9 + 0.13 * i) + i * 2) + pull * 0.12 + boom * (0.25 + 0.09 * ((i * 7) % 5)); p.set(Math.cos(a) * q, y, Math.sin(a) * q * 0.86); r.rotation.set(t * (0.2 + 0.06 * i) + boom * 2, t * 0.33 + i, boom * (i - 4)); }
    b.grit1.rotation.y = t * 0.42; b.grit2.rotation.y = t * 0.7; b.grit1.position.y += 0.03 * Math.sin(t * 1.1) + boom * 0.5; b.grit2.position.y += 0.03 * Math.sin(t * 1.4 + 2) + boom * 0.35; b.grit1.scale.setScalar(1 + boom * 0.7 - pull * 0.2); b.grit2.scale.setScalar(1 + boom * 0.9 - pull * 0.2);
    b.tail1.rotation.set(0.05 * Math.sin(t * 0.9), 0.3 * Math.sin(t * 0.4), 0.05 * slow); b.tail2.rotation.z = 0.12 * Math.sin(t * 1.1 + 1); b.tail3.rotation.set(0.2 * Math.sin(t * 1.3), 0, 0.22 * Math.sin(t * 1.5 + 2)); for (const q of g.dangles) q.step(dt);
    // --- lampa wisi naprawdę
    d.boneAt('chain1', g.anchor); hang(d, 'chain1', g.lamp.step(g.anchor, dt)); b.lamp.rotation.y = 0.35 * Math.sin(t * 0.8 + seed) + 0.5 * near * Math.sin(t * 0.5); g.lit = lampOn; g.u.fK.value = d.show * lampOn * (0.8 + 0.12 * Math.sin(t * 11) * Math.sin(t * 7.3) + 0.6 * power); const fl = Math.min(1.3, g.u.fK.value); g.u.core?.scale.set(0.017 * fl, (0.03 + 0.006 * Math.sin(t * 29) + 0.004 * Math.sin(t * 47)) * fl, 0.022 * fl);
    g.dust.u.kFlash.value = 0.03 + 0.2 * boom; g.dust.turn(dt * (1 + 2 * boom)); g.dust.mesh.scale.setScalar(1 + 0.45 * Math.min(1.4, boom)); g.dust.u.kShow.value = 0.9;
  },
  ambient(d, flux, { dt, cast, since, tier }) {
    const g = d.bag as unknown as Bag; g.flame.copy(FLAME).applyMatrix4(d.rig.bones.lamp.matrixWorld); g.tip.copy(HEAD_OF_HAMMER).applyMatrix4(d.rig.bones.hammer.matrixWorld);
    g.glow ??= flux.light(() => g.flame, '#e6ff9a', 1, 4.2, 1e9, () => d.show * g.lit * 2.6);
    if (d.every('pył', 4, dt)) flux.burst({ kind: 'smoke', n: 1, at: d.boneAt('tail2', V), spread: 0.3, vel: V.clone().set(0, -0.12, 0.05), jit: 0.12, life: [1.4, 2.4], size: [0.1, 0.34], color: '#1c1c1a', color2: '#0a0a0a', solid: 0.8, curl: 0.35, power: 0.7 });
    if (d.every('okruch', 2.5, dt)) flux.burst({ kind: 'shard', n: 1, at: d.boneAt('hips', V), spread: 0.4, jit: 0.15, life: [0.7, 1.1], size: [0.018, 0.012], color: '#4b4a46', color2: '#1c1c1c', solid: 1, grav: 3.2, drag: 0.3, spin: 6 });
    if (d.every('iskra', 3, dt)) flux.burst({ kind: 'dot', n: 1, at: d.boneAt(Math.random() < 0.5 ? 'chest' : 'tail1', V), spread: 0.45, vel: V.clone().set(0, 0.25, 0), jit: 0.2, life: [0.9, 1.8], size: [0.014, 0.004], color: FLUX, power: 1.6, curl: 0.9 });
    const hit = (n: number) => flux.burst({ kind: 'spark', n, at: g.tip, spread: 0.05, out: 2.6, jit: 1.2, life: [0.25, 0.6], size: [0.02, 0.006], color: FLUX2, color2: FLUX, power: 2.2, grav: 6 });
    if (tier && cast === 0) for (const [i, at] of [0.26, 0.62, 0.98].entries()) if (once(d, `stuk${i}`, since, at)) hit(9);
    if (tier && cast === 1 && once(d, 'zatrzask', since, 0.33)) hit(16);
    if (tier && cast === 2 && once(d, 'dech', since, 0.5)) flux.burst({ kind: 'smoke', n: 9, at: g.flame, spread: 0.08, vel: new Vector3(0.3, 0.1, 1.3), jit: 0.3, life: [0.8, 1.6], size: [0.08, 0.5], color: '#cfe0dc', color2: '#5a6a70', solid: 0.25, power: 0.45, curl: 0.6, delay: 0.4 });
    if (tier && cast === 3 && once(d, 'tąpnięcie', since, 0.37)) hit(34);
  },
};
