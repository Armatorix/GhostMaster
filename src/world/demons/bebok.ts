import { Vector3, type Bone } from 'three';
import model from '../../models/bebok.bin';
import { Dangle } from '../model.ts';
import type { DemonSpec } from './base.ts';
import { Echo, Moce, bezMrugania, cios, faktura, faza, gladko, klamra, obroc, siegnij, spojrz, tik } from './buo/ruch.ts';

/** Drobna faktura: 0 skóra, 1 filc, 2 płótno worka, 3 drewno, 4 żelazo. */
const FAKTURA = /* glsl */`
float x_h(vec3 p, float m) {
  if (m < .5) { vec3 q = p*vec3(1., 1.25, 1.) + .02*l_noise(p*31.); float r = 1.-abs(l_noise(q*58.)*2.-1.), s = 1.-abs(l_noise(q*27.+4.)*2.-1.); return -.0014*pow(r, 4.) - .0028*pow(s, 5.) + .0008*l_noise(p*210.); }
  if (m < 1.5) return .006*l_noise(vec3(p.x*95., p.y*13., p.z*95.)) + .003*l_noise(vec3(p.x*210., p.y*40., p.z*210.));
  if (m < 2.5) return .0024*x_far*max(l_noise(vec3((p.x+p.z)*300., p.y*26., 1.)), l_noise(vec3((p.x+p.z)*26., p.y*300., 7.))) + .004*l_noise(p*24.);
  if (m < 3.5) return .003*l_noise(vec3(p.x*160., p.y*14., p.z*60.));
  return .0016*l_noise(p*110.);
}
void x_c(inout vec3 c, inout float r, vec3 p, float m, float h) {
  if (m < .5) { c *= .72 + .5*smoothstep(-.0026, .0004, h); r = clamp(r + .25*(l_noise(p*60.)-.5), .2, 1.); }
  else if (m < 1.5) { c *= .45 + 1.1*smoothstep(.001, .0075, h); }
  else if (m < 2.5) { c *= .5 + .7*smoothstep(.25, .65, l_fbm(p*6.)); }
  else if (m < 3.5) { c *= .5 + 1.*smoothstep(.0005, .0024, h); }
}
vec3 x_e(vec3 p, float m, float h) { return vec3(0.); }
float x_s(float m) { return (m > .5 && m < 1.5 ? .7 : 1.)/(1. + 2.4*sPower); }
`;

/** Jak szeroko odginają się palce twarzy przy BU!. */
const ROZSTAW = [1.05, 0.45, 0.5, 1.15];
interface Torba { moce: Moce; koltuny: Dangle[]; palce: Dangle[]; echa: Echo[]; nos: Dangle; worek: Dangle; oko: { y: number; x: number; t: number } }
const V = (x: number, y: number, z: number) => new Vector3(x, y, z), LEWO = V(0, 0, 0), PRAWO = V(0, 0, 0), G = V(0, 0, 0), P = V(0, 0, 0), POLE = V(0, 0, 0);
const GULE: [string, Vector3, number][] = [['gula1', V(-0.45, 0.45, 0.6), 0], ['gula2', V(-0.95, 0.05, 0.1), 2.1], ['gula3', V(0, 0.8, -0.35), 4.4]];
/** Dłoń: zgiecie > 0 zaciska, < 0 prostuje; rozstaw rozkłada palce. */
const dlon = (b: Record<string, Bone>, n: 'L' | 'P', zgiecie: number, rozstaw: number, bebni = 0, t = 0) => { const s = n === 'L' ? 1 : -1; for (let i = 0; i < 5; i++) { const w = Math.max(0, Math.sin(t * 13 - i * 0.9)) * bebni, k = i === 4 ? 0.7 : 1; b[`f${i}a${n}`].rotation.set(zgiecie * k - w * 0.5, s * rozstaw * (i === 4 ? -1.2 : (i - 1.5) * 0.7), 0); b[`f${i}b${n}`].rotation.x = zgiecie * 1.15 * k + w * 0.25; } };

export const spec: DemonSpec = {
  model, flux: '#8e5cff', flux2: '#c79bff', scale: 1.06, aura: 0.12,
  setup(d) {
    faktura(d, FAKTURA); const b = d.rig.bones, l = (...n: string[]) => n.map(q => b[q]);
    d.bag.b = { moce: new Moce(), koltuny: ['kA', 'kB', 'kC', 'kD'].map(k => new Dangle(l(`${k}1`, `${k}2`, `${k}3`), 20, 0.8)), palce: [0, 1, 2, 3].map(i => new Dangle(l(`pal${i}a`, `pal${i}b`, `pal${i}c`), 38, 0.55)), echa: [...[0, 1, 2, 3].map(i => new Echo(l(`pal${i}a`, `pal${i}b`, `pal${i}c`), 9, 0.45)), new Echo(l('nos1', 'nos2'), 11, 0.35)], nos: new Dangle(l('nos1', 'nos2'), 60, 0.5), worek: new Dangle(l('sack'), 34, 0.28), oko: { y: 0, x: 0, t: 0 } } satisfies Torba;
  },
  animate(a) {
    const { b, t, dt, near, d } = a, q = d.bag.b as Torba, m = q.moce.krok(a), sd = d.g.sSeed.value;
    // ---- wagi mocy
    const ch = faza(m[0], 0, 0.16, 1.35, 1.8), chT = Math.sin(m[0] * 41) * ch, zam = faza(m[1], 0, 0.24, 0.27, 0.36), siega = cios(m[1], 0.27, 0.42, 0.78, 1.05, 2.4), chwyt = faza(m[1], 0.4, 0.47, 1.35, 1.7), oglada = faza(m[1], 0.85, 1.1, 1.4, 1.75);
    const garnie = faza(m[2], 0, 0.3, 0.42, 0.62), pakuje = faza(m[2], 0.4, 0.62, 0.95, 1.2), klepie = faza(m[2], 1.05, 1.25, 1.75, 2.05), kula = faza(m[3], 0, 0.22, 0.28, 0.36), bu = cios(m[3], 0.29, 0.44, 1.5, 2.25, 2.6), ryk = faza(m[3], 0.32, 0.4, 1.35, 1.7), drga = a.calm ? 0 : ryk * Math.sin(t * 57);
    const cicho = 1 - klamra(ch + zam + siega + garnie + pakuje + kula + bu);
    // ---- spoczynek: oddech, ciężar z nogi na nogę, poprawianie worka, bębnienie palcami
    const br = Math.sin(t * 1.9 + sd), br2 = Math.sin(t * 1.9 + sd - 0.7), sw = Math.tanh(1.8 * Math.sin(t * 0.47 + sd)), hop = tik(t, 8.5, 0.9, sd) * cicho, bebni = tik(t, 6.3, 1.5, sd + 0.4) * cicho + near * 0.35 * cicho, szarp = tik(t, 3.7, 0.26, sd + 0.2), krok = tik(t, 7.1, 0.8, sd + 0.7) * cicho;
    const sk = 1 - 0.2 * kula + 0.4 * bu; b.root.scale.set(sk * (1 + 0.1 * kula), sk * (1 - 0.12 * kula), sk * (1 + 0.05 * kula));
    b.hips.position.x += 0.05 * sw * cicho; b.hips.position.y += 0.012 * br - 0.035 * near + 0.03 * hop - 0.13 * kula + 0.16 * bu - 0.1 * siega - 0.03 * ch; b.hips.position.z += 0.05 * near - 0.1 * zam + 0.2 * siega; b.hips.rotation.z = -0.04 * sw; b.hips.rotation.y = 0.35 * zam - 0.3 * siega + 0.12 * garnie - 0.45 * pakuje;
    b.spine.rotation.x = 0.03 * br2 + 0.08 * near + 0.16 * ch + 0.35 * kula - 0.3 * bu + 0.28 * siega + 0.2 * garnie - 0.12 * pakuje; b.spine.rotation.z = 0.05 * sw * cicho + 0.03 * chT;
    b.chest.rotation.x = 0.035 * br + 0.1 * ch + 0.3 * kula - 0.42 * bu + 0.12 * siega - 0.15 * hop; b.chest.rotation.y = 0.3 * zam - 0.35 * siega - 0.3 * pakuje + 0.06 * drga; b.chest.rotation.z = -0.07 * sw * cicho + 0.1 * hop + 0.15 * pakuje; b.chest.scale.setScalar(1 + 0.022 * br + 0.06 * bu); b.chest.position.y += 0.016 * chT + 0.025 * hop + 0.07 * bu;
    // ---- głowa: gdy nikogo nie ma, rozgląda się skokami; gdy ktoś jest blisko, przykleja wzrok
    const o = q.oko; if ((o.t -= dt) < 0) { o.t = 0.7 + Math.random() * 2; o.y = (Math.random() - 0.5) * 1.1; o.x = (Math.random() - 0.5) * 0.3; }
    spojrz(a, 1, G); const cz = klamra(near * 1.6 + a.power, 0, 1), hy = (o.y * (1 - cz) + G.y * 0.75 * cz), hx = (o.x * (1 - cz) + klamra(G.x, -0.7, 0.5) * 0.7 * cz); q.oko.y += 0;
    const gl = b.head.userData as { y?: number; x?: number }; gl.y = (gl.y ?? 0) + (hy - (gl.y ?? 0)) * (1 - Math.exp(-11 * dt)); gl.x = (gl.x ?? 0) + (hx - (gl.x ?? 0)) * (1 - Math.exp(-9 * dt));
    const hz = 0.1 * Math.sin(t * 0.63 + sd) + 0.2 * szarp * (Math.sin(t * 0.9) > 0 ? 1 : -1) + 0.28 * oglada + 0.05 * chT + 0.16 * drga * 0.5, hxx = gl.x - 0.05 * br + 0.13 * Math.sin(m[0] * 20.5) * ch + 0.12 * ch + 0.45 * kula + 0.25 * bu - 0.5 * siega * 0.4 + 0.35 * oglada - 0.08 * near;
    b.neck.rotation.x = -0.12 * bu; b.head.rotation.set(hxx, gl.y * (1 - 0.6 * kula) + 0.35 * klepie, hz); b.head.position.y += 0.012 * br2 + 0.2 * bu - 0.05 * near - 0.08 * siega - 0.06 * kula; b.head.position.z += 0.05 * near + 0.1 * bu + 0.12 * siega;
    b.jaw.rotation.x = 0.03 + 0.03 * br + 0.12 * near + 0.22 * ch * (0.5 + 0.5 * Math.sin(m[0] * 20.5)) + 0.15 * siega + 0.95 * bu + 0.05 * drga + 0.06 * szarp; b.jaw.position.y -= 0.045 * bu; b.jaw.rotation.z = 0.05 * Math.sin(t * 0.8) + 0.05 * chT;
    // ---- oczy: każde mruga osobno, duże wyłazi przy BU!
    const mr = Math.max(tik(t, 3.4, 0.17, sd), 0.55 * ch, kula), mp = Math.max(tik(t, 4.3, 0.15, sd + 0.5), 0.8 * ch, kula); b.lidL.rotation.x = 0.12 - 0.12 * near + 1.12 * mr - 0.75 * bu; b.lidP.rotation.x = 0.1 + 0.85 * mp - 0.6 * bu; b.okoL.scale.setScalar(1 + 0.05 * near + 0.5 * bu + 0.03 * drga); b.okoP.scale.setScalar(1 + 0.7 * bu - 0.03 * drga); b.okoL.position.z += 0.045 * bu; b.okoP.position.z += 0.03 * bu;
    b.browL.position.y += 0.012 * near + 0.05 * bu + 0.02 * szarp - 0.02 * ch; b.browP.position.y -= 0.012 * near - 0.05 * bu; b.browL.rotation.z = 0.15 * Math.sin(t * 0.7) * cicho + 0.3 * bu; b.browP.rotation.z = -0.3 * bu;
    // ---- ręce: knykcie stoją na podłodze, dopóki moc ich nie oderwie
    const S = sk; LEWO.set(0.66 + 0.05 * near, 0.2, 0.2 + 0.13 * near); PRAWO.set(-0.66 - 0.05 * near, 0.2, 0.2 + 0.06 * near); PRAWO.y += 0.12 * krok; PRAWO.z += 0.1 * krok; PRAWO.x += 0.05 * krok;
    LEWO.lerp(P.set(0.17, 0.5, 0.36), ch); PRAWO.lerp(P.set(-0.1, 0.76 + 0.012 * chT, 0.66), ch); // chichot: łapa na usta, druga trzyma brzuch
    PRAWO.lerp(P.set(-0.7, 0.34, -0.35), zam); PRAWO.lerp(P.set(-0.12, 0.2, 1.75), siega); PRAWO.lerp(P.set(-0.2, 0.72, 0.72), oglada); LEWO.lerp(P.set(0.62, 0.2, 0.42), klamra(zam + siega)); // łap za kostkę
    LEWO.lerp(P.set(0.75, 0.42, 0.85), garnie); PRAWO.lerp(P.set(-0.75, 0.42, 0.85), garnie); LEWO.lerp(P.set(0.02, 1.3, 0.28), pakuje); PRAWO.lerp(P.set(-0.3, 1.5, 0.02), pakuje); PRAWO.lerp(P.set(-0.52, 1.18 + 0.1 * Math.abs(Math.sin(m[2] * 9)), 0), klepie); // do worka
    LEWO.lerp(P.set(0.13, 0.98, 0.6), kula); PRAWO.lerp(P.set(-0.12, 0.96, 0.6), kula); LEWO.lerp(P.set(0.98, 1.5 + 0.03 * drga, 0.42), bu); PRAWO.lerp(P.set(-0.98, 1.58 - 0.03 * drga, 0.42), bu); if (bu > 0) { LEWO.multiplyScalar(1 + (S - 1) * 0.55); PRAWO.multiplyScalar(1 + (S - 1) * 0.55); }
    siegnij(d, b.armL, b.foreL, b.handL, LEWO, POLE.set(0.8, 0.55 - 0.3 * bu, -0.5), 1.35); siegnij(d, b.armP, b.foreP, b.handP, PRAWO, POLE.set(-0.8, 0.55 - 0.3 * bu, -0.5), 2.1);
    obroc(d, b.handL, 0.5 * ch - 1.35 * bu - 0.3 * garnie - 1.3 * kula, -1.1 * ch - 0.35 * garnie - 0.5 * kula, 0.2 * bu + 0.6 * garnie); obroc(d, b.handP, -1.25 * ch - 1.35 * bu - 0.3 * garnie - 1.3 * kula - 1.1 * oglada + 0.9 * klepie, 0.9 * ch + 0.35 * garnie + 0.5 * kula + 0.4 * oglada, -0.2 * bu - 0.6 * garnie);
    dlon(b, 'L', 0.35 * ch + 0.5 * pakuje - 0.55 * bu - 0.35 * garnie - 0.1 * kula, 0.25 * bu + 0.2 * garnie, bebni, t); dlon(b, 'P', 0.1 * ch + 1.15 * chwyt - 0.55 * siega * (1 - chwyt) + 0.6 * pakuje - 0.55 * bu - 0.35 * garnie - 0.9 * oglada * gladko(1.15, 1.35, m[1]), 0.25 * bu + 0.3 * siega * (1 - chwyt) + 0.2 * garnie, bebni * 0.5, t + 0.4);
    // ---- nogi stoją, ciało się przelewa
    for (const [n, s] of [['L', 1], ['P', -1]] as const) { siegnij(d, b[`leg${n}`], b[`shin${n}`], b[`foot${n}`], P.set(s * (0.2 + 0.09 * bu), 0.07 * S, 0.03 + (n === 'P' ? -0.08 : 0.12) * siega), POLE.set(s * 0.7, 0, 0.8), 1.25); obroc(d, b[`foot${n}`], 0, s * 0.15 * bu, 0); }
    // ---- worek i to, co w nim siedzi
    const niep = 0.35 + 0.9 * near + 1.6 * klepie + 1.4 * pakuje + 1.2 * bu + 0.8 * ch, w = cios(m[2], 0.62, 0.82, 1.5, 2.1, 3); b.sack.scale.set(1 + 0.02 * br2 + 0.2 * w, 1 + 0.02 * br + 0.16 * w - 0.12 * pakuje, 1 + 0.2 * w); b.sack.rotation.set(-0.05 * br - 0.12 * hop + 0.25 * bu, 0, -0.06 * sw + 0.05 * chT);
    for (const [n, v, f] of GULE) { const k = Math.max(0, Math.sin(t * (0.9 + niep * 1.7) + f) * Math.sin(t * 1.7 + f * 2.3)) ** 1.5; b[n].position.addScaledVector(v, 0.13 * k * Math.min(1.5, niep) + 0.012 * Math.sin(t * 9 + f) * niep); b[n].rotation.set(0.5 * k, 0, 0.6 * Math.sin(t * 1.1 + f) * k); }
    // ---- wszystko, co wisi
    b.kA1.rotation.x -= 0.9 * bu; b.kB1.rotation.x -= 0.9 * bu; b.kC1.rotation.z += 0.9 * bu; b.kD1.rotation.z -= 0.9 * bu; for (let i = 0; i < 4; i++) { const s = i < 2 ? 1 : -1, r = ROZSTAW[i]; b[`pal${i}a`].rotation.z += s * r * bu; b[`pal${i}a`].rotation.x -= (1.25 - 0.6 * r) * bu; b[`pal${i}b`].rotation.x -= 0.35 * bu + 0.1 * drga; b[`pal${i}b`].rotation.z += s * 0.15 * bu; b[`pal${i}c`].rotation.x += (0.7 + 0.25 * Math.sin(t * 13 + i * 1.7)) * bu; } /* twarz-rękawica otwiera palce, jakby chciała złapać */ b.nos1.rotation.x -= 0.9 * bu; b.nos1.rotation.z += 0.06 * Math.sin(t * 1.3) + 0.12 * szarp;
    for (const c of q.koltuny) c.step(dt, 0.03 + 0.1 * a.power); for (const c of q.palce) c.step(dt, 0.02); q.nos.step(dt); q.worek.step(dt); for (const e of q.echa) e.krok(dt, b.head.rotation.x, b.head.rotation.z);
  },
  ambient(d, flux, a) {
    const { dt } = a, m = (d.bag.b as Torba).moce; bezMrugania(d);
    // kurz spod łóżka osypuje się z sierści, z worka ulatują fiołkowe drobiny
    if (d.every('kurz', 1.4 + 2 * a.near, dt)) flux.burst({ kind: 'smoke', n: 1, at: d.boneAt('spine', P).add(G.set((Math.random() - 0.5) * 0.7, -0.25, (Math.random() - 0.5) * 0.5)), spread: 0.12, vel: V(0, 0.05, 0.1), jit: 0.12, size: [0.05, 0.3], life: [1.4, 2.6], color: '#6d6258', solid: 0.55, power: 0.5, curl: 0.25 });
    if (d.every('iskra', 3 + 3 * a.near, dt)) flux.burst({ kind: 'dot', n: 1, at: d.boneAt(['gula1', 'gula2', 'gula3'][(Math.random() * 3) | 0], P), spread: 0.22, vel: V(0, 0.28, 0.05), jit: 0.12, size: [0.028, 0.006], life: [1, 2.2], color: d.flux, color2: d.flux2, power: 1.6, curl: 0.5 });
    if (a.power < 0.25 && d.every('smuga', 0.4 + 0.5 * a.near, dt)) { const r = Math.random() > 0.5 ? 'f1bL' : 'f1bP', p = V(0, 0, 0); flux.trail(() => d.boneAt(r, p), 1.3, { color: d.flux, color2: d.flux2, width: 0.035, power: 0.5, wild: 0.5 }); }
    if (m.raz(3, 0.3)) { const s = d.boneAt('hips', V(0, 0, 0)); flux.burst({ kind: 'smoke', n: 16, at: s, spread: 0.4, out: 1.9, size: [0.16, 0.7], life: [0.9, 1.9], color: '#7a6d60', solid: 0.7, power: 0.5, curl: 0.5, drag: 2.2 }); for (const h of ['handL', 'handP']) { const p = V(0, 0, 0); flux.trail(() => d.boneAt(h, p), 1, { color: d.flux, color2: d.flux2, width: 0.06, power: 1, wild: 0.5 }); } }
    if (m.raz(1, 0.28)) { const p = V(0, 0, 0); for (let i = 0; i < 2; i++) flux.trail(() => d.boneAt('handP', p), 0.9, { color: d.flux, color2: d.flux2, width: 0.045, power: 1, wild: 0.5 + i }); }
    if (m.raz(2, 0.62)) flux.burst({ kind: 'dot', n: 10, at: d.boneAt('sack', V(0, 0, 0)), spread: 0.3, out: 1.1, size: [0.05, 0.01], color: d.flux2, color2: d.flux, power: 2, curl: 0.6 });
  },
};
