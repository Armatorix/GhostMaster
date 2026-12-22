import { CircleGeometry, DoubleSide, LatheGeometry, Mesh, Vector2, Vector3, type Bone, type IUniform } from 'three';
import model from '../../models/utopiec.bin';
import { fxMat, toFx } from '../fxlayer.ts';
import { Dangle } from '../model.ts';
import type { DemonRig, DemonSpec } from './base.ts';
import { Echo, Moce, bezMrugania, cios, faktura, faza, gladko, klamra, obroc, siegnij, spojrz, tik } from './buo/ruch.ts';

/** Drobna faktura: 0 mokra skóra z kroplami, 1 włosy, 2 płótno, 3 płynąca woda, 4 kamień i muszle. */
const FAKTURA = /* glsl */`
float x_kr(vec3 p, float f) { vec3 i = floor(p*f), q = fract(p*f) - .5; float h = l_hash(i); vec3 o = (vec3(l_hash(i+3.), l_hash(i+7.), l_hash(i+13.)) - .5)*.5; return h > .62 ? smoothstep(.3*h, .0, length(q - o)) : 0.; }
float x_h(vec3 p, float m) {
  if (m < .5) return .0017*x_kr(p, 46.) + .0009*l_noise(p*160.) - .0006*pow(1.-abs(l_noise(p*vec3(30.,40.,30.))*2.-1.), 5.);
  if (m < 1.5) return .0045*l_noise(vec3(p.x*150., p.y*7., p.z*150.)) + .002*l_noise(vec3(p.x*320., p.y*14., p.z*320.));
  if (m < 2.5) return .0016*x_far*max(l_noise(vec3((p.x+p.z)*420., p.y*36., 1.)), l_noise(vec3((p.x+p.z)*36., p.y*420., 7.))) + .007*l_noise(p*vec3(26.,11.,26.)) + .002*l_noise(p*70.);
  if (m < 3.5) { float a = atan(p.x, p.z); return .014*l_noise(vec3(a*2.2 + p.y*7. - lTime*.9, p.y*9. - lTime*1.3, length(p.xz)*14.)) + .006*l_noise(p*31. + vec3(0., -lTime*1.6, 0.)); }
  return .003*l_noise(p*85.);
}
void x_c(inout vec3 c, inout float r, vec3 p, float m, float h) {
  if (m < .5) { float z = l_vein(p*vec3(3.4,2.3,3.4)); c *= .72 + .5*l_noise(p*34.); c = mix(c, vec3(.05,.13,.13), .55*z); r = clamp(r - .15*step(.0012, h), .08, 1.); }
  else if (m < 1.5) c *= .35 + 1.2*smoothstep(.001, .006, h);
  else if (m < 2.5) { /* wyblakłe niebieskie prążki tylko na jasnym płótnie */ float u = p.x*.8 + p.z*.55 + .012*l_noise(p*9.), k = abs(fract(u*27.) - .5); c = mix(c, c*vec3(.2, .3, .46), .8*smoothstep(.13, .07, k)*smoothstep(.03, .12, c.g)); c *= .55 + .75*smoothstep(.0005, .0055, h); }
  else if (m < 3.5) { r = .2; c *= .6 + .9*smoothstep(.004, .017, h); }
}
vec3 x_e(vec3 p, float m, float h) { if (m > 2.5 && m < 3.5) { float a = atan(p.x, p.z); float v = l_vein(vec3(a*.9 + p.y*2.2 - lTime*.22, p.y*1.7 - lTime*.35, 2.)); return sFlux*(.01 + .34*v)*(.6 + 1.2*sPower)*smoothstep(-.02, .25, p.y); } return vec3(0.); }
float x_s(float m) { return (m > .5 && m < 1.5 ? .4 : 1.)/(1. + 2.*sPower); }
`;


/** Zewnętrzna powłoka wiru i kałuża z kręgami: warstwa widmowa, więc załamują obraz za sobą. */
function woda(d: DemonRig, sila: IUniform<number>) {
  const u = { sFlux: d.g.sFlux, sFlux2: d.g.sFlux2, sShow: d.g.sShow, sPower: d.g.sPower, sSeed: d.g.sSeed, wSila: sila } as unknown as Record<string, IUniform>, par = 'uniform vec3 sFlux, sFlux2; uniform float sShow, sPower, sSeed, wSila;';
  const prof = Array.from({ length: 15 }, (_, i) => { const y = (i / 14) * 0.86; return new Vector2(0.135 + 0.06 * gladko(0.7, 0.25, y) + 0.34 * gladko(0.26, 0, y) ** 1.7, y); });
  const wir = toFx(new Mesh(new LatheGeometry(prof, 36), fxMat({ side: DoubleSide, uniforms: u,
    vert: `${par} varying vec3 vP, vN, vV; void main(){ vec3 p = position; float a = atan(p.x, p.z); float n = l_noise(vec3(a*1.3 + p.y*6. - lTime*1.5, p.y*5. - lTime*1.8, sSeed)); p.xz *= 1. + (.16 + .3*wSila)*(n - .4)*(.4 + p.y); p.y *= 1. + .3*wSila*n; vP = position; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(p, 1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    frag: `${par} varying vec3 vP, vN, vV; void main(){ float a = atan(vP.x, vP.z), f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.2); vec2 k = vec2(cos(a), sin(a)); float s = l_fbm(vec3(k*2.2, vP.y*4.) + vec3(0., 0., -lTime*1.4) + vec3(vP.y*3. + lTime*.4)); float w = smoothstep(.46, .62, s) * smoothstep(.86, .45, vP.y + .3*(s-.4)) ; float e = (f*.55 + w*.5) * smoothstep(0., .5, sShow) * smoothstep(.86, .5, vP.y) * l_soft(.2); gl_FragColor = vec4(mix(sFlux, sFlux2, s)*e*(.34 + .8*sPower + .5*wSila), e*.55); }` }))); wir.renderOrder = 2;
  const kaluza = toFx(new Mesh(new CircleGeometry(0.95, 48).rotateX(-Math.PI / 2), fxMat({ uniforms: u, side: DoubleSide,
    vert: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position*vec3(1.,1.,.72), 1.); }',
    frag: `${par} varying vec3 vP; void main(){ float r = length(vP.xz), a = atan(vP.x, vP.z), n = l_fbm(vec3(vP.xz*3.2, sSeed + lTime*.12)); float brzeg = smoothstep(.9, .78, r + (n-.45)*.75 - wSila*.2); float k = 0.; for (int i = 0; i < 4; i++) { float T = lTime*.55 + float(i)*.25, j = floor(T); T -= j; vec2 c = (vec2(l_hash(vec3(j, float(i), 1.)), l_hash(vec3(j, float(i), 5.))) - .5)*1.; float q = abs(distance(vP.xz, c) - T*.34); k += smoothstep(.022, 0., q)*(1.-T)*(1.-T); }
      float lin = smoothstep(.10, .0, abs(r + (n-.45)*.75 - .8 - wSila*.2)); float sm = smoothstep(.5, .66, l_fbm(vec3(vP.xz*5. + .3*sin(lTime*.7 + vP.zx*6.), lTime*.35))); float e = brzeg*smoothstep(0., .6, sShow)*l_soft(.03); gl_FragColor = vec4((sFlux*(.05 + .22*sm + .22*lin) + sFlux2*k*.5)*e*(.75 + 1.4*sPower), e*(.42 + .3*k)); }` }))); kaluza.position.set(0, 0.02, 0.05); kaluza.renderOrder = 1;
  d.rig.root.add(wir, kaluza); return { wir, kaluza };
}

interface Torba { moce: Moce; wlosy: { d: Dangle; e: Echo; b: Bone[]; w: number }[]; sznur: Dangle; poly: Dangle[]; sila: IUniform<number>; gl: { x: number; y: number }; plusk: number }
const V = (x: number, y: number, z: number) => new Vector3(x, y, z), LEWO = V(0, 0, 0), PRAWO = V(0, 0, 0), G = V(0, 0, 0), P = V(0, 0, 0), POLE = V(0, 0, 0), KAP = [0.5, 1.0, 1.5], KROKI = [0.34, 0.66, 0.98, 1.3];
const puls = (t: number, o: number, dl = 0.32) => (t > o && t < o + dl ? Math.sin(((t - o) / dl) * Math.PI) : 0);
/** Dłoń z błoną: wachlarz > 0 rozkłada palce, zgiecie zaciska je w pięść; w wodzie falują po kolei. */
const dlon = (b: Record<string, Bone>, n: 'L' | 'P', zgiecie: number, wachlarz: number, t: number) => { const s = n === 'L' ? 1 : -1; for (let i = 0; i < 5; i++) { const f = 0.13 * Math.sin(t * 1.5 - i * 0.55), k = i === 4 ? 0.6 : 1; b[`f${i}a${n}`].rotation.set(-(zgiecie * k + f), 0, s * wachlarz * (i === 4 ? -0.5 : (i - 1.4) * 0.22)); b[`f${i}b${n}`].rotation.x = -(zgiecie * 1.25 * k + f * 1.3 + 0.1); } };

export const spec: DemonSpec = {
  model, flux: '#1fd6a2', flux2: '#58dcc0', aura: 0.1, scale: 1.02,
  setup(d) {
    faktura(d, FAKTURA); const b = d.rig.bones, l = (...n: string[]) => n.map(q => b[q]), sila = { value: 0 }; woda(d, sila);
    d.bag.u = { moce: new Moce(), sila, plusk: 0, gl: { x: 0, y: 0 }, sznur: new Dangle(l('sznur1', 'sznur2'), 26, 0.5), poly: [new Dangle(l('pola1'), 16, 0.5), new Dangle(l('pola2'), 16, 0.5), new Dangle(l('polaT'), 16, 0.5)],
      wlosy: [...['hA', 'hB', 'hC', 'hD', 'hE'].map((h, i) => ({ b: l(`${h}1`, `${h}2`, `${h}3`, `${h}4`), w: [0.6, 1, 1, 0.8, 1.1][i] })), { b: l('wasL0', 'wasL1', 'wasL2', 'wasL3'), w: 0.9 }, { b: l('wasP0', 'wasP1', 'wasP2', 'wasP3'), w: 0.9 }].map(h => ({ ...h, d: new Dangle(h.b, 13, 0.55), e: new Echo(h.b, 4.2, 0.62) })) } satisfies Torba;
  },
  animate(a) {
    const { b, t, dt, near, d } = a, q = d.bag.u as Torba, m = q.moce.krok(a), sd = d.g.sSeed.value, fala = (o: number, w = 0.85) => Math.sin(t * w + sd - o);
    // ---- wagi mocy
    const kap = faza(m[0], 0, 0.4, 1.75, 2.3), kapD = KAP.reduce((s, o) => s + puls(m[0], o - 0.12, 0.3), 0) * kap;
    const idz = faza(m[1], 0, 0.28, 1.55, 2.1), krL = puls(m[1], KROKI[0]) + puls(m[1], KROKI[2]), krP = puls(m[1], KROKI[1]) + puls(m[1], KROKI[3]);
    const unos = faza(m[2], 0, 0.28, 0.3, 0.42), nurek = cios(m[2], 0.3, 0.46, 0.98, 1.14, 1.4), trzyma = faza(m[2], 0.42, 0.5, 0.95, 1.05), wyrwal = cios(m[2], 1.0, 1.2, 1.6, 2.1, 2);
    const zbiera = faza(m[3], 0, 0.3, 0.34, 0.46), wstal = cios(m[3], 0.36, 0.62, 1.75, 2.7, 1.7), ryk = faza(m[3], 0.42, 0.6, 1.6, 1.95), zalewa = faza(m[3], 1.6, 1.85, 2.1, 2.7), drga = a.calm ? 0 : ryk * Math.sin(t * 43);
    const cicho = 1 - klamra(kap + idz + unos + nurek + wyrwal + zbiera + wstal), bulgot = tik(t, 7.3, 0.7, sd) * cicho, kiwa = tik(t, 5.1, 0.9, sd + 0.3) * cicho;
    q.sila.value = klamra(0.12 * near + 0.5 * (krL + krP) + 0.8 * nurek + 0.6 * wyrwal + 0.4 * zbiera + wstal, 0, 1.2);
    const S = 1 - 0.08 * zbiera + 0.15 * wstal; b.root.scale.setScalar(S);
    // ---- tułów kołysze się jak wodorost: fala idzie od wody do głowy
    b.hips.position.x += (0.035 * fala(0) + 0.05 * (krP - krL)) ; b.hips.position.z += 0.03 * fala(1.2, 0.61) + 0.03 + 0.05 * near + 0.16 * idz - 0.1 * nurek - 0.08 * wyrwal; b.hips.position.y += 0.018 * fala(0.4, 1.2) - 0.035 * (krL + krP) - 0.17 * zbiera + 0.22 * wstal - 0.2 * nurek + 0.07 * unos - 0.03 * idz; b.hips.rotation.set(0.05 + 0.16 * idz + 0.3 * nurek - 0.1 * unos, -0.35 * unos + 0.3 * nurek, 0.03 * fala(0.3) + 0.09 * (krL - krP));
    b.spine.rotation.set(0.05 + 0.02 * fala(0.8, 1.2) + 0.07 * near + 0.14 * idz + 0.62 * nurek - 0.16 * unos + 0.35 * zbiera - 0.2 * wstal - 0.22 * wyrwal, 0.05 * fala(0.9), 0.045 * fala(0.7) + 0.06 * (krP - krL)); b.chest.rotation.set(0.1 + 0.025 * fala(1.3, 1.2) + 0.06 * near + 0.1 * idz + 0.42 * nurek - 0.2 * unos + 0.3 * zbiera - 0.3 * wstal + 0.35 * zalewa - 0.1 * wyrwal, 0.07 * fala(1.5) - 0.25 * kap, 0.05 * fala(1.3) + 0.03 * drga);
    b.brzuch.scale.setScalar(1 + 0.025 * fala(0, 1.5) + 0.1 * bulgot + 0.3 * zbiera - 0.14 * ryk + 0.08 * kapD); b.brzuch.position.z += 0.02 * bulgot;
    // ---- głowa przekrzywiona; gdy ktoś podejdzie, powoli przechyla się na drugą stronę
    spojrz(a, 1.75, G); const cz = klamra(0.25 + near * 1.3 + a.power), hy = G.y * 0.7 * cz + (1 - cz) * 0.5 * fala(0, 0.31), hx = klamra(G.x, -0.5, 0.6) * 0.7 * cz; q.gl.x += (hx - q.gl.x) * (1 - Math.exp(-2.6 * dt)); q.gl.y += (hy - q.gl.y) * (1 - Math.exp(-2.6 * dt));
    const przechyl = (0.3 - 0.52 * gladko(0.35, 0.8, near)) * (1 - 0.85 * wstal) + 0.07 * fala(1.9) + 0.22 * kiwa; b.neck.rotation.set(0.24 + 0.05 * near + 0.1 * idz - 0.1 * nurek - 0.32 * wstal + 0.25 * zalewa, 0, przechyl * 0.4); b.head.rotation.set(-0.3 + q.gl.x + 0.03 * fala(2, 1.2) + 0.34 * kap + 0.1 * kapD - 0.25 * nurek + 0.35 * zbiera - 0.2 * ryk + 0.1 * zalewa, q.gl.y * (1 - 0.5 * kap) - 0.38 * kap, przechyl * 0.7 + 0.03 * drga); b.head.position.y += 0.02 * near + 0.06 * wstal;
    b.jaw.rotation.x = 0.05 + 0.025 * fala(0, 1.3) + 0.16 * near + 0.25 * bulgot + 0.14 * kapD + 0.3 * nurek + 0.95 * ryk + 0.04 * drga; b.jaw.position.y -= 0.05 * ryk + 0.01 * near;
    const mr = tik(t, 4.7, 0.42, sd), mp = tik(t, 4.7, 0.42, sd - 0.03); b.lidL.rotation.x = 0.16 + 1.2 * mr - 0.65 * ryk - 0.15 * near; b.lidP.rotation.x = 0.1 + 1.15 * mp - 0.6 * ryk - 0.2 * near + 0.35 * kap; for (const o of [b.okoL, b.okoP]) o.scale.setScalar(1 + 0.06 * near + 0.24 * ryk);
    // ---- ręce dryfują, dogania je woda
    LEWO.set(0.44 + 0.05 * fala(2.2), 0.9 + 0.05 * fala(2.6, 1.05) + 0.12 * near, 0.17 + 0.07 * fala(3, 0.7) + 0.3 * near); PRAWO.set(-0.44 + 0.05 * fala(2.5), 0.87 + 0.05 * fala(0.9, 0.97) + 0.05 * near, 0.15 + 0.07 * fala(1.2, 0.74) + 0.18 * near);
    PRAWO.lerp(P.set(-0.24, 1.6 + 0.035 * kapD, 0.52), kap); LEWO.lerp(P.set(0.33, 1.84, 0.06), kap); // kap, kap: palec kapie, druga dłoń nasłuchuje
    LEWO.lerp(P.set(0.4, 1.02 - 0.24 * krL, 0.5 + 0.1 * krL), idz); PRAWO.lerp(P.set(-0.4, 1.02 - 0.24 * krP, 0.5 + 0.1 * krP), idz); // ślady: dłonie wciskają kroki w podłogę
    PRAWO.lerp(P.set(-0.34, 2.36, 0.12), unos); LEWO.lerp(P.set(0.55, 1.15, 0.25), klamra(unos + nurek)); PRAWO.lerp(P.set(-0.16 + 0.02 * trzyma * Math.sin(t * 37), -0.02, 0.5), nurek); PRAWO.lerp(P.set(-0.36, 1.5, 0.6), wyrwal); LEWO.lerp(P.set(0.62, 0.95, -0.05), wyrwal);
    LEWO.lerp(P.set(0.06, 1.05, 0.34), zbiera); PRAWO.lerp(P.set(-0.1, 1.16, 0.32), zbiera); LEWO.lerp(P.set(0.8, 2.12 + 0.02 * drga, 0.72), wstal); PRAWO.lerp(P.set(-0.66, 2.5 - 0.02 * drga, 0.42), wstal); LEWO.lerp(P.set(0.62, 1.05, 0.85), zalewa); PRAWO.lerp(P.set(-0.62, 1.05, 0.85), zalewa);
    siegnij(d, b.armL, b.foreL, b.handL, LEWO, POLE.set(0.8, -0.25 + 0.2 * wstal, -0.7), 1.3); siegnij(d, b.armP, b.foreP, b.handP, PRAWO, POLE.set(-0.8, -0.25 + 0.2 * wstal, -0.7), 2.2);
    // dłoń w spoczynku wisi palcami w dół; -PI wokół x podnosi palce do góry
    const luz = 0.75; obroc(d, b.handL, -0.2 - 0.2 * near + 0.12 * fala(3) - 2.6 * kap - 0.9 * idz + 0.5 * krL * idz - 2.7 * wstal * (1 - zalewa) - 1.3 * zalewa - 0.8 * zbiera, 0.8 * kap, 0.15 + 0.1 * fala(2.7) + 0.35 * wstal, luz + 0.25 * klamra(kap + idz + wstal + zbiera)); obroc(d, b.handP, -0.2 - 0.1 * near + 0.12 * fala(1.3) + 0.15 * kap - 0.9 * idz + 0.5 * krP * idz - 2.9 * unos + 0.1 * nurek - 2.4 * wyrwal - 2.7 * wstal * (1 - zalewa) - 1.3 * zalewa - 0.8 * zbiera, 0, -0.15 + 0.1 * fala(1) - 0.35 * wstal, luz + 0.25 * klamra(kap + idz + unos + nurek + wyrwal + wstal + zbiera));
    dlon(b, 'L', 0.22 - 0.2 * near - 0.3 * wstal - 0.1 * kap - 0.15 * idz, 0.3 * near + wstal + 0.5 * idz + 0.4 * kap, t); dlon(b, 'P', 0.25 - 0.15 * near - 0.3 * wstal + 0.95 * trzyma + 1.25 * wyrwal - 0.2 * unos - 0.15 * idz + 0.25 * kap, 0.2 * near + wstal + 0.7 * unos + 0.5 * idz - 0.6 * kap, t + 0.7);
    if (kap > 0) { b.f0aP.rotation.x += 0.38 * kap; b.f0bP.rotation.x += 0.5 * kap - 0.35 * kapD; }
    // ---- woda: słup idzie za biodrami i rośnie z nimi
    const hxz = b.hips.position; b.woda3.position.x += hxz.x * 0.55; b.woda3.position.z += (hxz.z - 0.02) * 0.5; b.woda2.position.x += hxz.x * 0.25; b.woda2.rotation.y = 0.16 * fala(0, 0.7) + 0.5 * wstal; b.woda3.rotation.y = 0.22 * fala(0.6, 0.7); b.woda1.scale.set(1 + 0.03 * fala(0, 1.7) + 0.12 * (krL + krP) + 0.35 * wstal + 0.2 * nurek, 1 + 0.42 * wstal - 0.2 * zbiera, 1 + 0.03 * fala(1, 1.7) + 0.12 * (krL + krP) + 0.35 * wstal + 0.2 * nurek);
    // ---- włosy, wąsy, poły koszuli i sznur
    const wzn = 0.1 * near + 0.95 * ryk + 0.35 * wstal - 0.25 * zalewa, ped = 0.25 * nurek + 0.2 * unos; q.wlosy.forEach((h, i) => {
      h.b.forEach((k, j) => { k.rotation.z += 0.055 * h.w * Math.sin(t * 1.25 + sd - j * 0.85 - i * 1.7) * (1 + 1.2 * wzn); k.rotation.x += 0.045 * h.w * Math.sin(t * 1.02 + sd * 2 - j * 0.8 - i * 2.3) * (1 + 1.2 * wzn) - ped * 0.2; });
      const w = wzn * (0.8 + 0.2 * Math.sin(t * 3 + i)); if (i === 0) { h.b[1].rotation.x -= 0.9 * w; h.b[2].rotation.x -= 0.5 * w; } else if (i === 3) { h.b[1].rotation.x += 0.7 * w; h.b[2].rotation.x += 0.5 * w; } else { const s = i === 1 || i === 5 ? 1 : -1, mw = i > 4 ? 0.55 : 0.8; h.b[1].rotation.z += s * mw * w; h.b[2].rotation.z += s * mw * 0.75 * w; }
      h.d.step(dt); h.e.krok(dt, b.head.rotation.x + b.neck.rotation.x + b.chest.rotation.x + b.spine.rotation.x, b.head.rotation.z + b.neck.rotation.z + b.chest.rotation.z); });
    for (const p of q.poly) p.step(dt, 0.1 + 0.3 * wstal); b.pola1.rotation.z += 0.3 * wstal; b.pola2.rotation.z -= 0.3 * wstal; b.sznur1.rotation.z += 0.06 * fala(0, 1.1) + 0.35 * wstal; b.sznur2.rotation.z -= 0.05 * fala(0.8, 1.1) + 0.15 * wstal; q.sznur.step(dt);
  },
  ambient(d, flux, a) {
    const { dt } = a, q = d.bag.u as Torba, m = q.moce, kropla = (k: string, r = 0.02, n = 1) => flux.burst({ kind: 'drop', n, at: d.boneAt(k, P), spread: r, vel: V(0, -0.1, 0), jit: 0.06, grav: 7, drag: 0.1, size: [0.016, 0.014], life: [0.35, 0.5], color: '#9fe6d2', power: 0.85, solid: 0.35 });
    bezMrugania(d);
    if (d.every('palce', 2 + 2 * a.near, dt)) kropla([`f1bL`, `f0bP`, `f2bP`, `f3bL`][(Math.random() * 4) | 0]);
    if (d.every('wlosy', 1.6, dt)) kropla(['hA4', 'hB4', 'hC4', 'wasP3', 'wasL3'][(Math.random() * 5) | 0], 0.04);
    if (d.every('babel', 1.7 + 2 * a.near, dt)) flux.burst({ kind: 'bubble', n: 1, at: d.boneAt('woda2', P), spread: 0.24, vel: V(0, 0.42, 0.05), jit: 0.08, size: [0.02, 0.055], life: [1, 2], color: d.flux2, power: 0.7, curl: 0.35 });
    if (d.every('opar', 0.9, dt)) flux.burst({ kind: 'smoke', n: 1, at: d.boneAt('woda1', P), spread: 0.45, vel: V(0, 0.08, 0.05), jit: 0.14, size: [0.12, 0.5], life: [1.6, 2.8], color: '#2c6f62', color2: '#123a35', solid: 0.4, power: 0.45, curl: 0.2 });
    if (d.every('wstega', 0.3 + 0.3 * a.near, dt)) { const h = Math.random() > 0.5 ? 'handL' : 'handP', p = V(0, 0, 0); flux.trail(() => d.boneAt(h, p), 2, { color: d.flux, color2: d.flux2, width: 0.04, power: 0.5, wild: 0.6 }); }
    for (const o of KAP) if (m.raz(0, o)) { kropla('f0bP', 0.004, 2); flux.burst({ kind: 'drop', n: 1, at: d.boneAt('f0bP', P), spread: 0.001, vel: V(0, 0, 0), jit: 0, grav: 5, drag: 0.1, size: [0.045, 0.045], life: [0.62, 0.66], color: d.flux2, power: 2 }); }
    for (const [i, o] of KROKI.entries()) if (m.raz(1, o + 0.15)) flux.burst({ kind: 'drop', n: 7, at: d.boneAt('woda1', P).add(G.set((i % 2 ? -1 : 1) * 0.2, 0.03, 0.4)), spread: 0.08, vel: V(0, 1.6, 0.6), jit: 0.6, grav: 7, size: [0.03, 0.02], life: [0.35, 0.55], color: '#9fe6d2', power: 1 });
    if (m.raz(2, 0.42) || m.raz(2, 1.04)) { flux.burst({ kind: 'drop', n: 22, at: d.boneAt('woda1', P).add(G.set(-0.1, 0.05, 0.4)), spread: 0.12, vel: V(0, 3, 0.3), jit: 0.9, grav: 8, size: [0.04, 0.02], life: [0.5, 0.8], color: '#9fe6d2', power: 1.1 }); const p = V(0, 0, 0); flux.trail(() => d.boneAt('handP', p), 1, { color: d.flux, color2: d.flux2, width: 0.06, power: 1, wild: 0.5 }); }
    if (m.raz(3, 0.4)) { flux.burst({ kind: 'drop', n: 40, at: d.boneAt('woda2', P), spread: 0.3, out: 1.6, vel: V(0, 3.4, 0.2), jit: 0.8, grav: 8, size: [0.045, 0.02], life: [0.6, 1], color: '#9fe6d2', power: 1.1 }); for (const h of ['handL', 'handP', 'hA4', 'hC4']) { const p = V(0, 0, 0); flux.trail(() => d.boneAt(h, p), 1.3, { color: d.flux, color2: d.flux2, width: 0.06, power: 0.9, wild: 0.6 }); } }
  },
};
