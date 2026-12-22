import { Mesh, PlaneGeometry, Vector3, type IUniform } from 'three';
import model from '../../models/planetnik.bin';
import type { Glow } from '../flux.ts';
import { fxMat, toFx } from '../fxlayer.ts';
import { bodyMat } from '../spectral.ts';
import type { DemonRig, DemonSpec } from './base.ts';
import { detailMat, dress } from './trojka/detal.ts';
import { Billow } from './trojka/klab.ts';
import { drift, ease, face, hold, local, mix, once, reach, snap, swell, thud } from './trojka/ruch.ts';
import { Sznur } from './trojka/sznur.ts';

const FLUX = '#4aa8ff', FLUX2 = '#cfe9ff';
interface Cloud { v: Billow; rain: Mesh; rope: Sznur; p: Vector3; vel: Vector3; home: Vector3; size: number; flash: number; bolt: number; next: number; again: number }
interface Bag { herd: Cloud[]; hem: Billow; storm: Billow; beard: Billow[]; last: Vector3; glow?: Glow; flash: number }
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), P = V(), AT = V(), GLOW = V(), H = V(), F = V(), Q = V(), D = V(), U = V(), BRIM = V(0.47, -0.05, 0.27), OUT_P = V(-0.6, -0.5, -0.5), OUT_L = V(0.95, -0.1, 0.1);
const ALONG_L = V(0.09, -0.95, 0.27), BACK_L = V(1, 0, 0.06), ALONG_P = V(-0.09, -0.95, 0.27), ROPE_P = V(-0.1, 0.35, 0.94);
const to = (v: Vector3, x: number, y: number, z: number, k: number) => { v.x += (x - v.x) * k; v.y += (y - v.y) * k; v.z += (z - v.z) * k; };

/** Kurtyna deszczu pod chmurką. */
function drizzle(d: DemonRig, w: number, h: number) {
  const geo = new PlaneGeometry(w, h); geo.translate(0, -h / 2, 0);
  const m = toFx(new Mesh(geo, fxMat({ uniforms: { sShow: d.g.sShow, rP: { value: 1 } } as Record<string, IUniform>, vert: 'varying vec2 q; void main(){ q = uv; vec4 c = modelViewMatrix*vec4(0.,0.,0.,1.); c.xy += position.xy; c.x += position.y*.28; gl_Position = projectionMatrix*c; }',
    frag: /* glsl */`varying vec2 q; uniform float sShow, rP; void main(){ float x = q.x*26., i = floor(x), r = l_hash(vec3(i, 3., 7.)), sp = 2.2 + 1.6*r, y = q.y*1.6 + fClock*sp + r*9., k = fract(y), id = l_hash(vec3(i, floor(y), 2.)); float a = smoothstep(.5, .1, abs(fract(x)-.5)*2.) * smoothstep(0., .1, k)*smoothstep(.42, .1, k) * step(.35, id) * smoothstep(0., .45, q.y)*smoothstep(1., .85, q.y)*smoothstep(0., .2, q.x)*smoothstep(1., .8, q.x)*sShow*rP; gl_FragColor = vec4(vec3(.45,.62,.8)*a*.5, a*.12); }` }))); m.frustumCulled = false; m.renderOrder = 1; return m;
}

export const spec: DemonSpec = {
  model, flux: FLUX, flux2: FLUX2, aura: 0.07, body: 1, float: 0.04,
  setup(d) {
    const wool = detailMat(d.cell, d.g, 'plotno', { rim: 0.75, smoke: 0.05, bump: 1.3 }), vapor = detailMat(d.cell, d.g, 'para', { rim: 0.5, smoke: 0.07 });
    dress(d, { coat: wool, sleeves: wool, _sash: wool, _hands: detailMat(d.cell, d.g, 'cialo', { rim: 0.8 }), hat: detailMat(d.cell, d.g, 'sloma', { rim: 0.35, mid: [0, 2.6, 0.08] }), _band: detailMat(d.cell, d.g, 'skora', { rim: 0.3 }), _beard: vapor, _void: bodyMat(d.cell, d.g, 0) });
    const puff = (size: [number, number, number], o: { lit?: string; dark?: string; fill?: number; scale?: number; density?: number; swirl?: number } = {}) => new Billow(d.g, { lit: o.lit ?? '#8d9bac', dark: o.dark ?? '#0d121b', flash: '#9fd2ff', size, density: o.density ?? 1.5, fill: o.fill ?? 0.16, scale: o.scale ?? 7, rise: 0.05, solid: 0.95, swirl: o.swirl }), root = d.built.obj;
    const herd = ([[0.4, 0.21, 0.27, -0.4, 0.66, -0.12], [0.3, 0.17, 0.22, -0.52, 0.2, 0.24], [0.22, 0.13, 0.18, -0.06, 0.95, -0.3]] as const).map(([x, y, z, hx, hy, hz], i): Cloud => { const v = puff([x, y, z], { scale: 6.5 + i, lit: '#64728a', dark: '#06090f', fill: 0.2 }), rain = drizzle(d, x * 1.5, 0.5 + 0.3 * x), rope = new Sznur(d.cell, d.g, { sag: 0.05 + 0.02 * i, wind: 0.012, r: 0.0095 }); root.add(v.mesh, rain, rope.mesh); return { v, rain, rope, p: V(-1.1, 2.3, 0), vel: V(), home: V(hx, hy, hz), size: x, flash: 0, bolt: 0, next: 0.5 + i * 0.9, again: 0 }; });
    const hem = puff([0.95, 0.42, 0.66], { swirl: 0.12, lit: '#74849a', dark: '#0a0e15', fill: 0.14, scale: 4.6, density: 1.5 }), beards = [puff([0.19, 0.2, 0.15], { fill: 0.05, scale: 11, density: 1.2 }), puff([0.24, 0.19, 0.16], { fill: 0.08, scale: 10, density: 1.6 }), puff([0.28, 0.15, 0.14], { fill: 0.02, scale: 10, density: 1.5 })], storm = puff([0.34, 0.26, 0.32], { swirl: 2.2, fill: 0.1, scale: 8, density: 1.3 }); hem.mesh.position.set(-0.3, 0.24, -0.05); storm.u.kShow.value = 0; root.add(hem.mesh, storm.mesh, ...beards.map(k => k.mesh)); Object.assign(d.bag, { herd, hem, storm, beard: beards, last: V(), flash: 0 } satisfies Bag);
  },
  animate({ d, b, t, dt, cast, since, power, near, tier }) {
    const g = d.bag as unknown as Bag, s = tier ? since : 99, c = (i: number) => cast === i && s < 4, seed = d.g.sSeed.value, step = Math.min(dt, 0.05);
    // --- wiatr, którego nikt inny nie czuje: długie podmuchi i krótkie szarpnięcia
    let W = 0.45 + 0.35 * drift(t * 0.55, seed) + 0.12 * Math.sin(t * 2.3 + seed); const fight = ease(0.5, 0.85, W), br = Math.sin(t * 1.3 + seed);
    let lean = -0.17 - 0.1 * W, bow = 0.1 + 0.07 * near, turn = 0.05 * drift(t * 0.5, 2), rise = 0.012 * br - 0.02 * fight, look = 0, nod = 0.06 - 0.1 * near, tilt = 0.09 + 0.05 * W, hatUp = 0, hatSpin = 0, flare = 0, whip = 0, open = 0, fog = 0, ring = 0, fury = 0.2 * near, dive = 0;
    P.set(-0.66 - 0.05 * W, 1.74 + 0.05 * Math.sin(t * 1.1) + 0.06 * W, 0.28); const tug = Math.max(0, Math.sin(t * 0.7 + seed)) ** 6; P.x += 0.16 * tug; P.y -= 0.08 * tug; H.set(0.5, 1.5, 0.35);
    look = 0.1 * drift(t * 0.4, 5); let hatK = 1;
    // --- 0: przeciąg, zagarnia wiatr i rzuca nim przez pokój
    if (c(0)) { const w = swell(s, 0, 0.22, 0.24, 0.4), h = snap(0.22, 0.42, s) * (1 - ease(1.0, 1.8, s)); hatK = 1 - swell(s, 0, 0.16, 1.1, 1.8); H.set(0.45, 1.6, 0.4); to(H, -0.35, 2.05, 0.55, w); to(H, 1.15, 2.0, 0.5, h); turn += -0.55 * w + 0.6 * h; lean = mix(lean, 0.14, Math.max(w, h)) - 0.22 * h; W = mix(W, 0.1, w) + 1.1 * h; whip = h; tilt += 0.12 * h; look += 0.3 * h; to(P, -0.78, 1.5, -0.1, h); open = h; rise -= 0.05 * h; }
    // --- 1: mgła, kłania się nisko, a spod płaszcza wylewa się mleko
    if (c(1)) { const k = swell(s, 0.05, 0.55, 1.9, 3), up = swell(s, 0, 0.16, 0.2, 0.5); hatK = 1 - swell(s, 0, 0.25, 2.0, 2.9); fog = k; bow += 0.5 * k - 0.12 * up; nod += 0.42 * k - 0.2 * up; lean = mix(lean, 0, k); tilt = mix(tilt, 0, k); H.set(0.82, 1.38 - 0.14 * k + 0.1 * up, 0.42); to(P, -0.86, 1.34, 0.42, k); rise -= 0.1 * k; W *= 1 - 0.7 * k; flare += 0.16 * k; open = k; }
    // --- 2: grzmot, zrywa chmury w dół jak pranie ze sznura
    if (c(2)) { const w = swell(s, 0, 0.17, 0.19, 0.27), h = snap(0.18, 0.28, s) * (1 - ease(0.85, 1.7, s)), th = thud(s, 0.28, 4, 32); to(P, -0.42, 2.78, 0.32, w); to(P, -0.2, 1.32, 0.52, h); bow += -0.2 * w + 0.36 * h; rise += 0.1 * w - 0.12 * h + 0.03 * th; lean += 0.1 * w - 0.06 * h; turn += 0.35 * w - 0.25 * h; nod += -0.25 * h; dive = h; fury = Math.max(fury, h * 1.3 * Math.exp(-(s - 0.25))); tilt += 0.06 * th; W += 0.5 * h; whip = 0.4 * h; }
    // --- 3: nawałnica, burza jest pod kapeluszem
    if (c(3)) { const w = swell(s, 0, 0.26, 0.29, 0.42), h = snap(0.28, 0.5, s) * (1 - ease(2.0, 3.2, s)), th = thud(s, 0.42, 3, 26); hatK = 1 - ease(0.22, 0.32, s) + ease(2.6, 3.3, s); to(P, -0.3, 1.5, 0.34, w); to(P, -0.72, 2.72, 0.2, h); H.set(0.3, 1.5, 0.36); to(H, 0.78, 2.7, 0.22, h); bow += 0.4 * w - 0.26 * h; rise += -0.24 * w + 0.16 * h + 0.03 * th; lean = mix(lean, 0.03 * Math.sin(t * 5), Math.max(w, h)); tilt = mix(tilt, 0.1 * Math.sin(t * 7), h); nod += 0.3 * w - 0.3 * h; flare = 0.75 * h - 0.12 * w; hatUp = 0.2 * h; hatSpin = h * s * 5; ring = h; fury = Math.max(fury, 1.6 * h); W = mix(W, 0.7, h); whip = 0.8 * h; turn += 0.2 * Math.sin(t * 3.1) * h; open = h; }
    // --- ciało
    b.hips.position.y += rise; b.hips.position.x += lean * -0.12; b.hips.rotation.set(bow * 0.15, turn * 0.3, lean * 0.3); b.spine.rotation.set(bow * 0.35, turn * 0.3, lean * 0.4); b.chest.rotation.set(bow * 0.45 + 0.015 * br, turn * 0.4, lean * 0.35); b.neck.rotation.set(-bow * 0.3 + nod * 0.4, look * 0.4, -lean * 0.35); b.head.rotation.set(-bow * 0.3 + nod * 0.6, look * 0.6 - turn * 0.6, -lean * 0.3 + 0.03 * Math.sin(t * 9) * fight);
    b.hat.rotation.set(-0.17 - 0.05 * fight + 0.05 * Math.sin(t * 8.3) * fight * hatK - 0.12 * hatUp, hatSpin, tilt + 0.05 * Math.sin(t * 11) * fight + 0.1 * whip * Math.sin(t * 17)); b.hat.position.y += 0.03 + hatUp + 0.015 * fight * Math.abs(Math.sin(t * 7));
    for (const [n, k] of [['L', 1], ['P', -1]] as const) b[`clav${n}`].rotation.z = k * (n === 'L' ? Math.max(0, H.y - 1.9) * 0.3 + 0.12 * hatK : Math.max(0, P.y - 1.9) * 0.4);
    // --- ręce: lewa na rondzie, prawa na sznurach
    if (hatK > 0) { local(d, 'hat', Q, BRIM); H.lerp(Q, Math.min(1, hatK)); } reach(d, 'armL', 'foreL', 'handL', H, 1, OUT_L); reach(d, 'armP', 'foreP', 'handP', P, 1, OUT_P);
    face(d, 'handL', ALONG_L, BACK_L, D.set(mix(0.72, -0.72, hatK), mix(-0.42 + 0.75 * ring, 0.3, hatK), mix(0.5, -0.36, hatK)), U.set(mix(0.35, 0.2, hatK), 0.9, mix(-0.5 * open, 0.32, hatK))); face(d, 'handP', ALONG_P, ROPE_P, D.set(-0.7, -0.25 - 0.3 * dive + 0.9 * ring, 0.42), U.set(-0.35, 0.9, 0.05));
    const grab = 0.35 * hatK, wig = (i: number) => 0.07 * Math.sin(t * 2.1 + i) + 0.12 * Math.sin(t * 13 + i) * fury * 0.4; b.fingAL.rotation.z = grab * 0.6 - 0.25 * open + wig(0); b.fingAL2.rotation.z = grab + wig(1); b.fingBL.rotation.z = grab * 0.7 - 0.25 * open + wig(2); b.fingBL2.rotation.z = grab * 1.1 + wig(3); b.thumbL.rotation.z = -0.3 * open;
    // --- płaszcz, broda, pas i mankiety: fala biegnie w dół tkaniny
    const amp = 0.05 + 0.11 * W + 0.16 * whip, sp = 4.6 + 3 * Math.min(1.2, W); for (let i = 1; i <= 3; i++) { const l = i * 0.4; for (const [n, ph, sx, sz] of [['F', 0, 1, 0], ['B', 2.4, -1, 0], ['L', 1.1, 0, 1], ['P', 3.6, 0, -1]] as const) { const q = b[`coat${n}${i}`], wave = Math.sin(t * sp - i * 1.05 + ph) * amp * l; q.rotation.z = -lean * 0.28 - (0.05 + 0.13 * W) * (0.5 + l * 0.6) + wave * (n === 'P' ? 1.3 : 0.9) + sz * flare * (0.5 + 0.35 * i) * 0.55; q.rotation.x = -bow * 0.32 + Math.cos(t * sp * 0.8 - i * 0.9 + ph) * amp * l * 0.8 - sx * flare * (0.5 + 0.35 * i) * 0.55; q.rotation.y = 0.5 * ring * Math.sin(t * 6 - i * 0.8); } }
    for (let i = 1; i <= 4; i++) { const wv = Math.sin(t * (sp + 0.6) - i * 0.95); b[`beard${i}`].rotation.z = (i === 1 ? lean * -0.6 : 0) - 0.05 - 0.1 * W * i * 0.4 + wv * amp * (0.35 + 0.22 * i) - 0.35 * ring * (i > 1 ? 1 : 0); b[`beard${i}`].rotation.x = -(i === 1 ? bow * 0.6 + nod * 0.6 : 0) + 0.07 * Math.sin(t * 3.7 - i) - 0.16 * ring; b[`beard${i}`].scale.setScalar(1 + 0.02 * Math.sin(t * 2 - i) + 0.1 * fog); b[`sash${i}`].rotation.z = -0.1 * W + wv * amp * (0.7 + 0.3 * i) - 0.2 * whip; b[`sash${i}`].rotation.y = Math.sin(t * sp * 0.9 - i * 1.2 + 1) * amp * 1.4; }
    for (const n of ['L', 'P']) { const k = n === 'L' ? 1 : -1; hold(d, `cuff${n}`, 0.15 * Math.sin(t * sp * 0.7 + k), 0, -0.3 * W + 0.12 * Math.sin(t * sp + k) - 0.3 * whip); b[`cuff${n}2`].rotation.z = -0.3 * W + 0.2 * Math.sin(t * sp - 0.9 + k); }
    // --- stado: każda chmurka ma bezwładność, ciągnie sznur i mruczy błyskawicą
    local(d, 'handP', F, Q.set(-0.007, -0.07, 0.02)); g.flash = 0;
    g.herd.forEach((k, i) => {
      const bob = Math.sin(t * (0.9 + i * 0.23) + i * 2), a = t * 5.2 + i * 2.094; Q.set(F.x + k.home.x - 0.12 * W, F.y + k.home.y * (1 - 0.1 * W) + 0.05 * bob, F.z + k.home.z + 0.06 * Math.sin(t * 0.7 + i)); to(Q, -0.35 - 0.1 * i, 2.28 - 0.16 * i, 0.62 - 0.12 * i, dive); to(Q, Math.cos(a) * 1.02, 2.2 + 0.16 * Math.sin(t * 3 + i * 2), Math.sin(a) * 0.8, ring); Q.y = Math.min(Q.y, 2.86); if (fog) Q.y -= 0.25 * fog;
      const kk = 16 + 170 * dive + 50 * ring, n = Math.max(1, Math.ceil(step / 0.012)); for (let j = 0; j < n; j++) { const h = step / n; k.vel.addScaledVector(D.subVectors(Q, k.p), kk * h).multiplyScalar(1 - (4.2 + 14 * dive + 4 * ring) * h); k.p.addScaledVector(k.vel, h); } if (k.p.distanceTo(Q) > 3) k.p.copy(Q);
      k.next -= step * (1 + 2.2 * near + 9 * fury); k.again -= step; if (k.next <= 0) { k.next = 1.4 + 3.4 * Math.random(); k.flash = k.bolt = 0.7 + 0.5 * Math.random(); k.v.u.kSeed.value = Math.random() * 60; k.again = 0.09 + 0.08 * Math.random(); } else if (k.again <= 0 && k.again > -0.05 && k.flash > 0.05) { k.flash = Math.max(k.flash, 0.8); k.bolt = 0.9; k.v.u.kSeed.value += 3.1; k.again = -1; } if (c(2) && once(d, `łup${i}`, s, 0.27 + i * 0.05)) { k.flash = 2.4; k.bolt = 1.6; k.v.u.kSeed.value = Math.random() * 60; k.again = 0.1; }
      k.flash *= Math.exp(-6.5 * step); k.bolt *= Math.exp(-11 * step); k.v.u.kFlash.value = 0.05 + k.flash * 1.15; k.v.u.kBolt.value = k.bolt; if (k.flash > g.flash) { g.flash = k.flash; g.last.copy(k.p); } const sq = 1 + 0.05 * bob + 0.2 * dive + 0.12 * k.flash; k.v.mesh.position.copy(k.p); k.v.mesh.scale.set(sq * (1 + Math.min(0.3, Math.abs(k.vel.x) * 0.06)), sq * (1 - Math.min(0.2, Math.abs(k.vel.x) * 0.04)), sq);
      k.rain.position.copy(k.p); k.rain.position.y -= 0.05; k.rope.a.copy(F); k.rope.b.copy(k.p); k.rope.b.y -= k.size * 0.22; k.rope.s.y = 0.008 + 0.012 * W + 0.02 * fury; k.rope.s.x = 0.05 * (1 - dive); k.v.u.kShow.value = 1;
    });
    local(d, 'beard2', g.beard[0].mesh.position, Q.set(-0.01, -0.02, 0.04)); local(d, 'beard3', g.beard[1].mesh.position, Q.set(-0.06, -0.06, 0.03)); local(d, 'beard4', g.beard[2].mesh.position, Q.set(-0.16, -0.1, 0)); for (const k of g.beard) { k.mesh.scale.setScalar(1 + 0.4 * fog + 0.25 * ring); k.u.kFlash.value = 0.04 + g.flash * 0.35; }
    // --- kłęby u dołu i burza pod kapeluszem
    const hm = g.hem.mesh; hm.position.x = -0.28 + 0.1 * fog; hm.position.y = 0.24 + rise * 0.4 + 0.05 * fog; hm.scale.set(1 + 0.75 * fog + 0.35 * ring, 1 + 0.35 * fog + 0.5 * ring, 1 + 0.7 * fog + 0.3 * ring); g.hem.u.kA.value.x = 0.9 + 0.7 * fog; g.hem.u.kA.value.y = 0.02 + 0.13 * fog; g.hem.u.kFlash.value = 0.03 + 0.12 * power + 0.5 * g.flash * (0.3 + ring); g.hem.swirl = 0.12 + 3 * ring; g.hem.turn(step); g.storm.turn(step);
    local(d, 'head', g.storm.mesh.position, Q.set(0, 0.2, 0.05)); g.storm.u.kShow.value = ring; g.storm.mesh.scale.setScalar(0.7 + 0.5 * ring); g.storm.u.kFlash.value = 0.25 + g.flash * 1.4; g.storm.u.kBolt.value = ring * (0.25 + 1.1 * Math.max(0, Math.sin(t * 27) * Math.sin(t * 11.3))); if (ring > 0.1 && Math.sin(t * 27) > 0.96) g.storm.u.kSeed.value = Math.floor(t * 8);
    d.g.sBody.value = 1 - 0.45 * fog;
  },
  ambient(d, flux, { dt, cast, since, tier }) {
    const g = d.bag as unknown as Bag, w = AT, root = d.built.obj; g.glow ??= flux.light(() => root.localToWorld(GLOW.copy(g.last)), '#9fcfff', 1, 4.5, 1e9, () => d.show * g.flash * 5);
    if (d.every('kapelusz', 5, dt)) { const a = Math.random() * 6.283; flux.burst({ kind: 'drop', n: 1, at: w.set(Math.cos(a) * 0.58, -0.17, Math.sin(a) * 0.58).applyMatrix4(d.rig.bones.hat.matrixWorld), spread: 0.02, jit: 0.05, life: [0.7, 0.85], size: [0.009, 0.007], color: '#9ec4e0', solid: 0.3, grav: 7, drag: 0.1, power: 0.8 }); }
    if (d.every('para', 2.5, dt)) flux.burst({ kind: 'smoke', n: 1, at: d.boneAt(Math.random() < 0.6 ? 'coatP3' : 'beard4', w), spread: 0.12, vel: V(-0.55, 0.05, 0.1), jit: 0.12, life: [1.2, 2.2], size: [0.1, 0.42], color: '#6d7e92', color2: '#2a3442', solid: 0.55, curl: 0.4, power: 0.5 });
    if (d.every('trzask', 1.6, dt)) { const k = g.herd[Math.floor(Math.random() * 3)]; flux.burst({ kind: 'spark', n: 2, at: root.localToWorld(w.copy(k.p)), spread: k.size * 0.7, out: 1.2, jit: 0.6, life: [0.12, 0.3], size: [0.012, 0.004], color: FLUX2, power: 2, curl: 1 }); }
    if (tier && cast === 0 && once(d, 'podmuch', since, 0.3)) flux.burst({ kind: 'leaf', n: 12, at: d.boneAt('chest', w), spread: 0.5, vel: V(1.6, 0.4, 0.9), jit: 0.9, life: [0.8, 1.6], size: [0.045, 0.035], color: '#8d7a4c', color2: '#4d4430', solid: 0.95, curl: 1.4, grav: 0.4, spin: 5 });
    if (tier && cast === 3 && once(d, 'nawałnica', since, 0.42)) flux.burst({ kind: 'leaf', n: 22, at: d.boneAt('hat', w), spread: 0.4, out: 1.8, jit: 0.8, life: [1, 2], size: [0.05, 0.03], color: '#b29a66', color2: '#4d4430', solid: 0.95, curl: 1.8, grav: -0.2, spin: 7 });
  },
};
