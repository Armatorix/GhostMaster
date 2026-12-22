import { DoubleSide, Mesh, PlaneGeometry, Vector3, type Color } from 'three';
import model from '../../models/leszy.bin';
import { fxMat, toFx } from '../fxlayer.ts';
import { Dangle } from '../model.ts';
import type { Anim, DemonRig, DemonSpec } from './base.ts';
import { Moce, bezMrugania, cios, faktura, faza, gladko, klamra, obroc, siegnij, spojrz, tik, wyskok } from './buo/ruch.ts';
import { Chod, dlon } from './las/chod.ts';
import { KORA_GLSL } from './las/kora.ts';
import { rozgrzej } from './las/puszcza.ts';
import { obrosnij } from './las/zielen.ts';

/** Moc 1: kiedy dłoń wbija się w podłogę i kiedy ją wyrywa. */
const WBIJA = 0.4, WYRYWA = 1.55;
/** Skoki głowy w mocy 2: pełne koło w czterech szarpnięciach. */
const OBROTY = [0.28, 0.62, 0.98, 1.4];
interface Torba { moce: Moce; chod: Chod; u: { uZar: { value: number }; uOko: { value: number } }; ziem: { gK: { value: number }; gP: { value: number } }; wej: number; zn: number; gl: { y: number; x: number; vy: number; vx: number; gy: number; gx: number; nast: number }; drz: number; trz: number; trzN: number; wisi: Dangle[]; trzask: boolean }
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), P = V(), G = V(), CEL = V(), POLE = V(), R = Math.random;

/** Grzybnia na podłodze i mgła przy ziemi: trzy płaskie karty warstwy widmowej. */
function ziemia(d: DemonRig) {
  const u = { gK: { value: 0 }, gP: { value: 0 }, gA: { value: d.flux as Color }, gB: { value: d.flux2 as Color } }, vert = 'varying vec2 vP; varying vec3 vW; void main(){ vP = position.xy; vec4 w = modelMatrix*vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }';
  const g = toFx(new Mesh(new PlaneGeometry(4.4, 2.6), fxMat({ uniforms: u, side: DoubleSide, vert, frag: /* glsl */`varying vec2 vP; varying vec3 vW; uniform float gK, gP; uniform vec3 gA, gB;
    void main(){ float r = length(vP*vec2(.8, 1.25)); float brzeg = gK*1.75; if (r > brzeg) discard; vec3 q = vec3(vP*1.35, 3.); float n = l_vein(q)*.8 + l_vein(q*2.3 + 5.)*.55; float fala = fract(r*.55 - fClock*.16); float pul = smoothstep(.0, .12, fala)*smoothstep(.5, .12, fala); float a = n*smoothstep(brzeg, brzeg - .7, r)*smoothstep(.05, .35, r)*(.035 + .4*pul*(.22 + gP) + .16*gP); a *= smoothstep(.06, .0, abs(l_scene() - l_lin(gl_FragCoord.z)) - .02); if (a < .003) discard; gl_FragColor = vec4(mix(gA, gB, pul*n*.7)*a*1.5, a*.12); }` }))); g.rotation.x = -Math.PI / 2; g.position.y = 0.015; g.renderOrder = 1; d.obj.add(g);
  const m = fxMat({ uniforms: u, side: DoubleSide, vert, frag: /* glsl */`varying vec2 vP; varying vec3 vW; uniform float gK, gP; uniform vec3 gA, gB;
    void main(){ float y = vP.y + .4, x = vP.x/2.1; float n = l_fbm(vec3(vW.x*1.5 - fClock*.09, vW.y*2.6 - fClock*.05, vW.z*2. + fClock*.07)); float top = .16 + .5*n + .3*gP; float a = smoothstep(top, top - .45, y)*smoothstep(1., .45, abs(x))*smoothstep(.34, .7, n + .12)*gK*.55; a *= l_soft(.35); if (a < .004) discard; vec3 c = mix(vec3(.05,.085,.065), gA*.2, .16 + .4*gP); gl_FragColor = vec4(c*a*1.5, a*.62); }` });
  for (const z of [0.72, 0.1, -0.5]) { const k = toFx(new Mesh(new PlaneGeometry(4.2, 0.8), m)); k.position.set(z * 0.3, 0.4, z); k.renderOrder = 2; d.obj.add(k); }
  return u;
}

export const spec: DemonSpec = { model, flux: '#5cff5a', flux2: '#dcffc4', aura: 0.09,
  setup(d) {
    obrosnij(d); d.obj.add(rozgrzej()); const u = { uZar: { value: 1 }, uOko: { value: 1 } }; faktura(d, KORA_GLSL, u); const b = d.rig.bones, l = (...n: string[]) => n.map(q => b[q]);
    d.bag.u = { moce: new Moce(), chod: new Chod(), u, ziem: ziemia(d), wej: 0, zn: 0, gl: { y: 0, x: 0, vy: 0, vx: 0, gy: 0, gx: 0, nast: 0 }, drz: 0, trz: 0, trzN: 2, trzask: false, wisi: [new Dangle(l('broda1', 'broda2', 'broda3'), 16, 0.5), new Dangle(l('tas1', 'tas2', 'tas3', 'tas4'), 9, 0.7), new Dangle(l('mechL1', 'mechL2'), 14, 0.5), new Dangle(l('mechP1', 'mechP2'), 14, 0.5), new Dangle(l('fred1', 'fred2'), 18, 0.5)] } satisfies Torba;
  },
  animate(a: Anim) {
    const { b, t, dt, near, d, calm } = a, q = d.bag.u as Torba, m = q.moce.krok(a), sd = d.g.sSeed.value, wiatr = (o: number, w = 0.55) => 0.62 * Math.sin(t * w + sd - o) + 0.38 * Math.sin(t * w * 1.83 + sd * 1.7 - o * 1.4);
    // ---- wejście: wyrasta z podłogi. Zniknięcie: siada i rozsypuje się.
    if (d.showGoal > 0.5) { if (!q.wej && d.show > 0.9) q.wej = 9; if (d.show < 0.12 && q.zn > 0) q.wej = 0; q.zn = 0; q.wej += dt; d.g.sShow.value = Math.max(d.show, gladko(0, 0.45, q.wej)); } else q.zn += dt;
    const w = q.wej, pien = wyskok(0.05, 0.75, w, 0.9), kreg = 1 - gladko(0.2, 1.05, w), ram = wyskok(0.25, 1.05, w, 1.1), rogi = wyskok(0.6, 1.5, w, 1.7), pada = gladko(0, 0.6, q.zn);
    // ---- wagi mocy
    const wdech = faza(m[0], 0, 0.22, 0.28, 0.42), szum = faza(m[0], 0.26, 0.4, 1.0, 1.7), trzep = calm ? 0 : szum * Math.sin((m[0] - 0.26) * 19) * Math.exp(-(m[0] - 0.26) * 1.1);
    const zamach = faza(m[1], 0, 0.26, 0.3, 0.4), wbite = faza(m[1], 0.32, WBIJA, WYRYWA, WYRYWA + 0.12), wyrw = cios(m[1], WYRYWA, WYRYWA + 0.25, 1.95, 2.6, 1.6), nap = wbite * gladko(0.5, 0.8, m[1]), pra = klamra(zamach + wbite + wyrw);
    const drog = cios(m[2], 0.05, 0.42, 1.9, 2.7, 1.2), kolo = OBROTY.reduce((s, o) => s + (m[2] < o || m[2] > 6 ? 0 : wyskok(o, o + 0.26, m[2], 1.5)), 0) * (Math.PI / 2);
    const kuca = faza(m[3], 0, 0.28, 0.3, 0.5), wstal = cios(m[3], 0.32, 0.72, 2.5, 3.5, 1.1), ryk = faza(m[3], 0.42, 0.66, 1.9, 2.5), drga = calm ? 0 : (ryk * 0.6 + nap) * Math.sin(t * 41);
    const cicho = 1 - klamra(wdech + szum + pra + drog + kuca + wstal), oddech = Math.sin(t * 0.95 + sd);
    // ---- trzaski: ciało zastyga, po czym puszcza jednym szarpnięciem
    q.trzN -= dt; q.trzask = false; if (q.trzN < 0) { q.trzN = 1.6 + R() * 3.6; if (!calm) { q.trz = (R() < 0.5 ? -1 : 1) * (0.6 + 0.4 * R()); q.drz = Math.max(q.drz, 0.35); q.trzask = true; } } q.trz *= Math.exp(-2.1 * dt); q.drz *= Math.exp(-2.4 * dt); q.drz = Math.max(q.drz, 0.9 * szum, nap * 0.5, ryk * 0.7);
    q.chod.krok(a, w > 1.3 && q.zn === 0, klamra(pra + drog + wstal + kuca)); const { cx, cz } = q.chod; if (q.chod.zd.length) q.drz = Math.max(q.drz, q.chod.zd[0].wbija ? 0.8 : 0.5);
    const lk = (i: number) => q.chod.lapy[i];
    // ---- tułów: drzewo na wietrze, fala idzie od korzeni do korony
    b.root.scale.set(0.55 + 0.45 * pien, 0.16 + 0.84 * pien, 0.55 + 0.45 * pien).multiplyScalar(1 - 0.12 * pada);
    b.hips.position.x += 0.045 * wiatr(0) + cx - 0.1 * zamach + 0.1 * wbite; b.hips.position.y += -0.11 + 0.008 * oddech - 0.05 * near - 0.14 * kuca + 0.2 * wstal - 0.05 * wbite + 0.05 * wdech + 0.05 * drog - 0.32 * pada - 0.1 * kreg; b.hips.position.z += 0.03 * wiatr(1.1, 0.41) + 0.05 * near + 0.12 * wbite - 0.12 * wyrw - 0.08 * wstal;
    b.hips.rotation.set(0.02 - 0.04 * wstal, 0.05 * wiatr(0.5) - 0.12 * zamach + 0.16 * wbite, -0.028 * wiatr(0.2) + cz * 0.5);
    b.spine.rotation.set(0.12 + 0.012 * oddech + 0.05 * near + 0.18 * kuca - 0.2 * wstal + 0.1 * wbite - 0.12 * wyrw - 0.1 * wdech + 0.05 * szum + 0.85 * kreg + 0.5 * pada, 0.05 * wiatr(0.8) + 0.03 * q.trz - 0.2 * zamach + 0.16 * wbite, -0.035 * wiatr(0.6) + cz * 0.6 + 0.02 * q.trz);
    b.chest.rotation.set(0.05 - 0.018 * oddech + 0.04 * near + 0.12 * kuca - 0.22 * wstal + 0.08 * wbite - 0.1 * wyrw - 0.12 * wdech + 0.6 * kreg + 0.4 * pada + 0.006 * drga, 0.05 * wiatr(1.2) - 0.05 * q.trz, -0.04 * wiatr(1.0) + 0.03 * q.trz + 0.05 * trzep + 0.008 * drga);
    b.garb.scale.setScalar(1 + 0.012 * oddech + 0.05 * wdech + 0.05 * wstal);
    // ---- żebra i siewka: oddycha nią, nie płucami
    const otw = 0.03 * oddech + 0.12 * wdech + 0.62 * wstal + 0.03 * drga; b.zebroL.rotation.y = 0.35 * otw; b.zebroP.rotation.y = -0.35 * otw; b.zebroL.rotation.z = 0.2 * otw; b.zebroP.rotation.z = -0.2 * otw; b.zebroL.scale.setScalar(1 + 0.1 * otw); b.zebroP.scale.setScalar(1 + 0.1 * otw);
    b.serce.scale.setScalar((0.95 + 0.05 * oddech + 0.22 * wstal) * klamra(rogi, 0, 1.2) * (1 - 0.6 * pada)); b.serce.rotation.set(0.06 * wiatr(2, 1.3), 0.3 * wiatr(1, 0.7), 0.07 * wiatr(2.4, 1.2));
    q.u.uZar.value = (0.62 + 0.26 * oddech + 0.35 * near + 0.5 * wdech + 0.6 * (zamach + nap) + 0.5 * drog + 2.4 * wstal) * (1 - pada); q.u.uOko.value = (0.8 + 0.6 * near + 1.4 * klamra(szum + pra + drog + wstal)) * gladko(0.7, 1.2, w); q.ziem.gK.value = gladko(0.1, 1.6, w) * (1 - gladko(0, 0.7, q.zn)); q.ziem.gP.value += (klamra(0.25 * near + 0.9 * nap + wstal + 0.4 * drog) - q.ziem.gP.value) * (1 - Math.exp(-4 * dt));
    // ---- głowa: patrzy skokami, jak ktoś, kto zapomniał, że ma szyję; bywa, że obróci się za daleko
    spojrz(a, 2.1, G); const g = q.gl; g.nast -= dt; if (g.nast < 0) { g.nast = 0.7 + R() * 1.9 - 0.5 * near; const c = klamra(0.35 + near); g.gy = G.y * c + (1 - c) * (R() - 0.5) * 1.5; g.gx = klamra(G.x, -0.25, 0.5) * c; if (!calm && Math.abs(g.gy - g.y) > 0.2) q.drz = Math.max(q.drz, 0.4); } { const h = Math.min(dt, 0.033), sp = calm ? 30 : 150, tl = calm ? 11 : 13; g.vy += ((g.gy - g.y) * sp - g.vy * tl) * h; g.vx += ((g.gx - g.x) * sp - g.vx * tl) * h; g.y += g.vy * h; g.x += g.vx * h; }
    const C = 19, cy = (t + sd * 3) % C, bok = Math.floor((t + sd * 3) / C) % 2 ? 1 : -1, daleko = calm ? 0 : cicho * (1 - gladko(0.75, 0.95, near)) * ([11, 11.55, 12.1].reduce((s, o) => s + (cy < o ? 0 : wyskok(o, o + 0.24, cy, 1.4)), 0) - [14.6, 15.0, 15.4].reduce((s, o) => s + (cy < o ? 0 : wyskok(o, o + 0.24, cy, 1.4)), 0)) * 0.86 * bok;
    const pat = g.y * (1 - 0.8 * klamra(drog + wstal)), skret = pat + daleko + (calm ? 0.4 * drog * Math.sin(m[2] * 2) : m[2] < 6 ? kolo * (m[2] < OBROTY[3] + 0.5 ? 1 : 0) : 0), wykr = gladko(0.9, 2.1, Math.abs(((skret + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI));
    b.neck1.rotation.set(-0.06 - 0.22 * wykr - 0.12 * wstal + 0.1 * kuca - 0.16 * wbite + 0.3 * kreg + 0.3 * pada, pat * 0.18, -0.04 * wiatr(1.4) + 0.12 * trzep); b.neck2.rotation.set(-0.08 + 0.1 * wykr - 0.06 * wdech - 0.14 * wstal, pat * 0.22, 0.14 * trzep); b.head.position.z += 0.14 * wykr; b.head.position.y += 0.05 * wykr;
    b.head.rotation.set(-0.02 + g.x + 0.02 * oddech + 0.24 * kuca - 0.05 * wstal - 0.12 * wdech + 0.16 * szum - 0.12 * nap + 0.3 * kreg + 0.4 * pada + 0.012 * drga, skret * 0.6 + (skret - pat) * 0.4, (0.1 + 0.05 * wiatr(1.9) + 0.05 * q.trz) * (1 - wstal) + 0.3 * near * bok * 0.5 + 0.3 * trzep + 0.015 * drga);
    b.jaw.rotation.x = 0.03 + 0.03 * Math.max(0, oddech) + 0.1 * near + 0.14 * wdech + 0.22 * szum + 0.2 * nap + 0.62 * ryk + 0.02 * drga + 0.1 * tik(t, 6.1, 0.5, sd); b.jaw.position.y -= 0.03 * ryk;
    // ---- poroże drży z opóźnieniem i dorasta na końcu
    const dr = (o: number, f = 21) => (calm ? 0.2 : 1) * q.drz * Math.sin(t * f - o); for (const [k, o, si] of [['antL1', 0, 0.3], ['antL2', 0.9, 0.8], ['antL3', 1.9, 1.4], ['antP1', 0.4, 0.3], ['antP2', 1.5, 0.9]] as const) { const s = k[3] === 'L' ? 1 : -1; b[k].rotation.set(0.02 * si * wiatr(1.6 + o) + 0.022 * si * dr(o), 0.016 * si * dr(o + 1, 17), s * (0.025 * si * wiatr(1.8 + o) + 0.028 * si * dr(o + 0.5, 23) - 0.05 * si * wstal + 0.12 * si * pada)); if (k[4] === '1') b[k].scale.setScalar(klamra(0.05 + 0.95 * rogi, 0.05, 1.2) * (1 + 0.04 * wstal)); }
    // ---- nogi i ręce stoją tam, gdzie wrosły
    for (const i of [0, 1]) { const l = lk(i), n = l.n; siegnij(d, b[`leg${n}`], b[`shin${n}`], b[`foot${n}`], CEL.copy(l.tu).setY(l.tu.y - 0.01), POLE.set(l.s * 0.35, 0, 0.9), 1.12); obroc(d, b[`foot${n}`], 0.5 * l.lot, 0, 0, 1); } q.chod.korzenie(b, t * 1.1);
    const L = lk(2), Pr = lk(3);
    CEL.copy(L.tu); CEL.y += 0.05 * wdech; CEL.lerp(P.set(1.2, 1.78 + 0.03 * wiatr(0, 1.2), 0.62), drog); CEL.lerp(P.set(0.78, 0.34, 0.66), kuca); CEL.lerp(P.set(1.12, 2.78 + 0.015 * drga, 0.5), wstal); CEL.lerp(P.set(0.5, 0.7, 0.5), 1 - klamra(ram)); siegnij(d, b.armL, b.foreL, b.handL, CEL, POLE.set(0.75, -0.35 * klamra(drog + wstal), -0.6), 1.25);
    CEL.copy(Pr.tu); CEL.y += 0.05 * wdech; CEL.lerp(P.set(-0.62, 2.5, 0.62), zamach); CEL.lerp(P.set(-0.5 + 0.01 * drga, 0.13 - 0.02 * nap, 0.98), wbite); CEL.lerp(P.set(-0.66, 1.15, 0.92), wyrw); CEL.lerp(P.set(-1.15, 2.24 + 0.03 * wiatr(1, 1.2), 0.56), drog); CEL.lerp(P.set(-0.78, 0.34, 0.66), kuca); CEL.lerp(P.set(-1.0, 2.9 - 0.015 * drga, 0.52), wstal); CEL.lerp(P.set(-0.5, 0.7, 0.5), 1 - klamra(ram)); siegnij(d, b.armP, b.foreP, b.handP, CEL, POLE.set(-0.75, -0.35 * klamra(drog + wstal), -0.6), 1.3);
    obroc(d, b.handL, 0.55 * L.lot - 0.2 * drog - 1.5 * wstal, 1.25 * drog + 0.3 * wstal, 0, 1); obroc(d, b.handP, 0.55 * Pr.lot - 1.1 * zamach + 0.5 * wbite - 0.9 * wyrw - 0.35 * drog - 1.55 * wstal, -1.25 * drog - 0.3 * wstal, 0, 1);
    const rusz = 0.05 * Math.max(0, wiatr(2, 0.9)); dlon(d, 'L', klamra(0.25 * L.lot + drog + wstal), 0.5 * L.lot + 0.15 * kuca, drog * -0.4 + wstal, 0.02 * Math.abs(drga), t); dlon(d, 'P', klamra(0.25 * Pr.lot + 0.7 * zamach + drog + wstal + 0.3 * wyrw), 0.5 * Pr.lot + 0.55 * wyrw + 0.15 * kuca - rusz, zamach + wstal - 0.4 * drog, 0.05 * Math.abs(drga) * nap + 0.02 * Math.abs(drga), t);
    // ---- brody z porostów, taśma i korzonki
    const pod = 0.05 + 0.04 * near + 0.3 * szum + 0.25 * ryk; for (const [i, h] of q.wisi.entries()) h.step(dt, pod * [0.6, 1.6, 0.7, 0.7, 0.4][i]); b.broda1.rotation.x -= 0.5 * ryk + b.head.rotation.x * 0.6; b.tas1.rotation.z += 0.35 * szum * Math.sin(t * 6);
  },
  ambient(d, flux, a) {
    const { dt, near } = a, q = d.bag.u as Torba, m = q.moce, k = (n: string) => d.boneAt(n, P); bezMrugania(d);
    const lisc = (gdzie: Vector3, n: number, sp: number, out = 0, vel?: Vector3) => flux.burst({ kind: 'leaf', n, at: gdzie, spread: sp, out, vel: vel ?? V(0.1, -0.15, 0.15), jit: 0.35, life: [1.4, 2.8], size: [0.05, 0.042], color: '#6b5030', color2: '#3a2f1e', solid: 0.95, curl: 1.1, grav: 0.35, drag: 0.9, spin: 4 });
    const ziemia = (gdzie: Vector3, n: number, si: number) => { flux.burst({ kind: 'shard', n, at: gdzie, spread: 0.12, out: 0.7 * si, vel: V(0, 1.5 * si, 0.25), jit: 0.5, life: [0.5, 1], size: [0.03, 0.022], color: '#3c2d1e', color2: '#1e160e', solid: 1, grav: 7, spin: 6, power: 0.8 }); flux.burst({ kind: 'smoke', n: Math.ceil(n / 4), at: gdzie, spread: 0.2, out: 0.4, vel: V(0, 0.22, 0.1), jit: 0.15, life: [0.9, 1.7], size: [0.12, 0.5], color: '#6b5a44', color2: '#2c241a', solid: 0.5, power: 0.5, curl: 0.3 }); };
    // ---- zarodniki, pyłki, mgła, od czasu do czasu liść
    if (d.every('zar', 5 + 7 * near + 20 * a.power, dt)) flux.burst({ kind: 'dot', n: 1, at: k(['chest', 'garb', 'foreL', 'foreP', 'hips', 'serce'][(R() * 6) | 0]), spread: V(0.5, 0.4, 0.4), vel: V(0, 0.14, 0.08), jit: 0.12, life: [2.4, 4.6], size: [0.013, 0.006], color: d.flux, color2: d.flux2, power: 1.5, solid: 0, curl: 0.5, drag: 0.6 });
    if (d.every('pyl', 2.2, dt)) flux.burst({ kind: 'dot', n: 1, at: G.copy(d.obj.position).add(P.set((R() - 0.5) * 3, 0.2 + R() * 1.6, (R() - 0.5) * 1.1)), spread: 0.1, vel: V(0.05, 0.05, 0), jit: 0.06, life: [2, 4], size: [0.008, 0.008], color: d.flux2, power: 0.9, solid: 0, curl: 0.35 });
    if (d.every('mgla', 1.1, dt)) flux.burst({ kind: 'smoke', n: 1, at: G.copy(d.obj.position).add(P.set((R() - 0.5) * 2.4, 0.08, 0.3)), spread: 0.2, vel: V(0, 0.04, 0.12), jit: 0.14, life: [2, 3.6], size: [0.25, 0.8], color: '#31503d', color2: '#101c15', solid: 0.35, power: 0.45, curl: 0.2 });
    if (d.every('lisc', 0.4 + 0.5 * near, dt)) lisc(k(R() < 0.5 ? 'antL3' : 'antP2'), 1, 0.2);
    if (q.trzask) flux.burst({ kind: 'dot', n: 5, at: k(['armL', 'armP', 'foreL', 'neck1'][(R() * 4) | 0]), spread: 0.1, out: 0.3, jit: 0.2, life: [0.5, 1.1], size: [0.012, 0.004], color: '#8b7a5c', solid: 0.9, grav: 1.5, power: 0.7 });
    for (const z of q.chod.zd) { const l = q.chod.lapy[z.i], o = k(`${l.reka ? 'hand' : 'foot'}${l.n}`); o.y = d.obj.position.y + 0.04; ziemia(G.copy(o), z.wbija ? 12 : 9, z.wbija ? 0.7 : 1); if (z.wbija) for (let i = 0; i < 2; i++) { const an = R() * 6.28, L = 0.4 + R() * 0.4, c = G.clone().setY(d.obj.position.y + 0.02); flux.rope(1.1, { color: d.flux, color2: d.flux2, width: 0.016, power: 0.8, solid: 0 }, (e, s, out) => { const v = e * Math.min(1, s * 2.5); out.set(c.x + Math.sin(an + v) * L * v, c.y, c.z + Math.cos(an + v) * L * 0.7 * v); }); } }
    // ---- wejście i zniknięcie
    if (q.wej > 0.3 && q.wej < 1.3 && d.every('rosnie', 26, dt)) { ziemia(G.copy(d.obj.position).add(P.set((R() - 0.5) * 1.6, 0.04, (R() - 0.3) * 0.9)), 4, 1.1); }
    if (q.zn > 0) for (let i = 0; i < 5; i++) lisc(k(['garb', 'chest', 'armL', 'armP', 'foreL', 'foreP', 'head', 'antL2', 'antP2', 'hips', 'spine', 'handL', 'handP'][(R() * 13) | 0]), 2, 0.28, 0.5, V(0.3, 0.5, 0.3));
    // ---- moce
    if (m.raz(0, 0.3)) { lisc(k('antL2'), 9, 0.35, 0.9, V(0.3, 0.2, 1.4)); lisc(k('antP2'), 6, 0.3, 0.9, V(-0.3, 0.2, 1.4)); }
    if (m.raz(1, WBIJA)) { const o = k('handP').setY(d.obj.position.y + 0.04); ziemia(G.copy(o), 26, 1.6); flux.burst({ kind: 'spark', n: 14, at: G, spread: 0.1, out: 2, vel: V(0, 1.4, 0), jit: 0.6, life: [0.2, 0.5], size: [0.018, 0.006], color: d.flux2, power: 2.2, curl: 1 }); }
    if (m.raz(1, WYRYWA)) ziemia(k('handP').clone().setY(d.obj.position.y + 0.05), 30, 1.9);
    for (const o of OBROTY) if (m.raz(2, o + 0.1)) flux.burst({ kind: 'dot', n: 14, at: k('neck2'), spread: 0.16, out: 0.8, jit: 0.4, life: [0.5, 1.2], size: [0.016, 0.005], color: '#8b7a5c', solid: 0.9, grav: 1.6, power: 0.8 });
    if (m.raz(3, 0.38)) { for (const n of ['footL', 'footP', 'handL', 'handP']) ziemia(k(n).clone().setY(d.obj.position.y + 0.05), 12, 1.6); lisc(k('garb'), 22, 0.7, 1.4, V(0, 0.6, 0.6)); flux.burst({ kind: 'dot', n: 60, at: k('serce'), spread: 0.25, out: 2.2, vel: V(0, 0.3, 1), jit: 0.7, life: [1.2, 3], size: [0.022, 0.006], color: d.flux, color2: d.flux2, power: 2, curl: 1.1, drag: 1.2 }); }
  },
};
