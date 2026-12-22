import { AdditiveBlending, Color, ConeGeometry, DoubleSide, Matrix4, Mesh, PlaneGeometry, ShaderMaterial, SkinnedMesh, Vector3, type Bone, type IUniform } from 'three';
import model from '../../models/ognik.bin';
import { TIME } from '../cell.ts';
import { FXU, fxMat, toFx } from '../fxlayer.ts';
import { NOISE_FAST } from '../glsl.ts';
import { Dangle } from '../model.ts';
import type { DemonRig, DemonSpec } from './base.ts';
import { Moce, cios, faktura, faza, gladko, klamra, obroc, siegnij, spojrz, tik } from './buo/ruch.ts';

/** Drobna faktura: 0 zwęglona kość z żarem w pęknięciach, 1 brzozowa kora z czarnymi kreskami, 2 spalona szmata, 4 gałązki. oZar: ile światła zostało w środku. */
const FAKTURA = /* glsl */`
uniform float oZar;
float x_pek(vec3 p, float f) { vec3 q = p*f + .6*l_noise(p*f*.7); return 1.-abs(l_noise(q)*2.-1.); }
float x_kreska(vec3 p) { float a = atan(p.x, p.z - .01); return smoothstep(.75, .81, l_noise(vec3(a*4.1 + 7., p.y*74., 2.)) + .08*l_noise(p*90.)); }
/* sęk na brzozie: ciemna obwódka otworu i brew jak odwrócone V */
float x_sek(vec2 q, vec2 r, float kat) { float d = length(q/r), n = l_noise(vec3(q*55., 3.)); float o = smoothstep(1.75, 1.25, d + n*.5); q.y -= r.y*1.95; q.x += kat*q.y; float b = smoothstep(.0085, .004, abs(q.y + .55*abs(q.x) - .012) + .006*n)*smoothstep(.075, .05, abs(q.x)); return max(o, b); }
float x_znaki(vec3 p) { if (p.z < 0.) return 0.; return max(max(x_sek(p.xy - vec2(.062, 1.452), vec2(.036, .031), .3), x_sek(p.xy - vec2(-.06, 1.44), vec2(.032, .021), -.5)), smoothstep(1.9, 1.3, length((p.xy - vec2(.004, 1.335))/vec2(.017, .025)) + .5*l_noise(p*60.))); }
float x_h(vec3 p, float m) {
  if (m < .5) return -.0034*pow(x_pek(p, 19.), 9.) - .0016*pow(x_pek(p, 47.), 5.) + .0014*l_noise(p*120.);
  if (m < 1.5) { float a = atan(p.x, p.z - .01); return .0034*l_noise(vec3(a*1.7, p.y*58., 5.)) + .0012*l_noise(vec3(a*9., p.y*160., 1.)) - .0022*x_kreska(p); }
  if (m > 3.5) return .003*l_noise(p*vec3(120., 60., 120.));
  return .003*l_noise(p*60.);
}
void x_c(inout vec3 c, inout float r, vec3 p, float m, float h) {
  if (m < .5) c *= .4 + .8*smoothstep(-.002, .0014, h);
  else if (m < 1.5) { c *= .62 + .5*smoothstep(.0, .004, h); c = mix(c, vec3(.012, .009, .008), .93*max(x_kreska(p), x_znaki(p))); }
}
vec3 x_e(vec3 p, float m, float h) {
  vec3 zar = vec3(1., .26, .05); float puls = (.7 + .3*sin(lTime*2.3 + p.y*8. + 4.*l_noise(p*5. + lTime*.4)))*oZar;
  if (m < .5) { vec3 q = p - vec3(0., .965, .02); float g = pow(x_pek(p, 19.), 16.); return zar*g*(.35 + 2.2*exp(-dot(q, q)*26.))*(.7 + 1.3*sPower)*puls; }
  if (m > 1.5 && m < 2.5) return zar*pow(x_pek(p, 26.), 9.)*(.3 + sPower)*puls;
  return vec3(0.);
}
float x_s(float m) { float z = min(oZar, 1.2)/(1. + 2.6*sPower); return m < .5 ? .08 + .34*z : m < 1.5 ? .12 + .5*z : .1 + .35*z; }
`;
interface U { [k: string]: IUniform }
const BLEKIT = new Color('#5fb4ff'), kolory = (d: DemonRig): U => ({ sFlux: d.g.sFlux, sFlux2: d.g.sFlux2, sShow: d.g.sShow, sPower: d.g.sPower, sSeed: d.g.sSeed, oBlue: { value: BLEKIT } }) as unknown as U;
const PARS = 'uniform vec3 sFlux, sFlux2, oBlue; uniform float sShow, sPower, sSeed, oJasno, oZiarno;';
/** Rozciąga kwadrat przodem do kamery wokół kości. */
const PLAT = (r: number, w: number, dy: number) => `varying vec2 vQ; void main(){ vQ = position.xy; float k = length(modelMatrix[0].xyz); vec4 mv = modelViewMatrix*vec4(0.,0.,0.,1.); mv.xy += position.xy*k*vec2(${r.toFixed(4)}, ${(r * w).toFixed(4)}) + vec2(0., k*${(r * dy).toFixed(4)}); gl_Position = projectionMatrix*mv; }`;
/**
 * Płomień: bursztynowa otoczka w warstwie widmowej, a biało-błękitny rdzeń w zwykłej scenie.
 * Echo z post.ts niesie warstwę widmową w górę, więc biały środek zostawiałby tam różowe smugi; sam bursztyn zostawia języki ognia. oJasno: 0 zgaszony, 1 zwykły, 3 oślepia.
 */
const plomien = (d: DemonRig, r: number, ziarno: number, jezyk = 1): Plomien => {
  const jasno = { value: 1 }, u = { ...kolory(d), oJasno: jasno, oZiarno: { value: ziarno } }, kw = new PlaneGeometry(2, 2);
  const m = toFx(new Mesh(kw, fxMat({ side: DoubleSide, uniforms: u, vert: PLAT(r, 1 + 0.45 * jezyk, 0.3 * jezyk),
    frag: `${PARS} varying vec2 vQ; void main(){ vec2 q = vQ; float up = clamp(q.y*.5+.5, 0., 1.); q.x += (l_noise(vec3(q.y*1.6 - lTime*2.1, oZiarno, 1.)) - .5)*.3*up; float n = l_fbm(vec3(q*vec2(1.9,1.3) - vec2(0., lTime*1.7), oZiarno*3.)); float r = length(vec2(q.x*(1. + .9*up), q.y + .24)); float b = smoothstep(.9, .08, r + (n-.44)*(.6 + 1.*up));
      vec3 c = mix(sFlux2*.75, sFlux, b)*b*b*.62*(1. - .75*smoothstep(.45, .1, r)); float e = oJasno*smoothstep(0., .6, sShow)*l_soft(.05); gl_FragColor = vec4(c*e, 0.); }` })));
  const rdzen = new Mesh(kw, new ShaderMaterial({ side: DoubleSide, transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { ...u, lTime: TIME, lNoise: FXU.lNoise }, vertexShader: PLAT(r * 0.62, 1 + 0.5 * jezyk, 0.02),
    fragmentShader: `uniform float lTime; ${NOISE_FAST} ${PARS} varying vec2 vQ; void main(){ vec2 q = vQ; q.x += (l_noise(vec3(q.y*1.9 - lTime*2.6, oZiarno, 4.)) - .5)*.3*(q.y*.5+.5); float n = l_noise(vec3(q*2.2 - vec2(0., lTime*2.2), oZiarno)); float r = length(vec2(q.x*(1.15 + .5*q.y), q.y*.9 + .12)) + (n-.5)*.3; float o = smoothstep(.95, .35, r), s = smoothstep(.62, .12, r), w = smoothstep(.3, .0, r);
      vec3 c = mix(vec3(1., .6, .24)*o*.6, vec3(.05, .3, 1.)*1.15, s) + vec3(.35,.75,1.)*w*.95; gl_FragColor = vec4(c*o*oJasno*smoothstep(0., .6, sShow), 1.); }` })); rdzen.renderOrder = 5; m.add(rdzen); m.renderOrder = 6; return { m, jasno };
};
/** Snop światła bijący z oczodołu. */
const snop = (d: DemonRig, dl: number, R: number, ziarno: number): Plomien => { const jasno = { value: 1 }, g = new ConeGeometry(R, dl, 20, 6, true); g.translate(0, -dl / 2, 0); g.rotateX(-Math.PI / 2); const m = toFx(new Mesh(g, fxMat({ side: DoubleSide, uniforms: { ...kolory(d), oJasno: jasno, oZiarno: { value: ziarno } },
  vert: `${PARS} varying vec3 vN, vV; varying float vL; varying vec3 vW; void main(){ vL = position.z/${dl.toFixed(3)}; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position, 1.); vV = normalize(-mv.xyz); vW = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*mv; }`,
  frag: `${PARS} varying vec3 vN, vV, vW; varying float vL; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float k = pow(f, 1.6)*pow(1.-vL, 1.7)*smoothstep(0., .07, vL); float n = .55 + .9*l_fbm(vW*5. + vec3(0., -lTime*.4, oZiarno)); gl_FragColor = vec4(mix(sFlux, oBlue, .55*exp(-vL*7.))*k*n*oJasno*.17*smoothstep(.3, 1., sShow)*l_soft(.25), 0.); }` }))); m.renderOrder = 3; return { m, jasno }; };
/** Smuga żaru i dymu zamiast nóg: rozpięta na kościach ogona. */
const smuga = (d: DemonRig, zar: IUniform<number>) => { const z = d.built.meshes.find(q => q.name === '_smuga')!; z.visible = false; const m = toFx(new SkinnedMesh(z.geometry, fxMat({ side: DoubleSide, uniforms: { ...kolory(d), oJasno: zar, oZiarno: { value: 0 } } as unknown as U,
  vert: `#include <common>\n#include <skinning_pars_vertex>\n${PARS} varying vec3 vB, vN, vV; void main(){ vB = position; vec3 objectNormal = normal;\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n float dol = smoothstep(.62, -.1, position.y), n = l_noise(position*7. + vec3(0., lTime*1.5, sSeed)); vec3 transformed = position + normal*(-.012 + .05*n - .02*dol) + l_curl(position*3. + vec3(0., lTime*.7, sSeed))*.05*dol;\n#include <skinning_vertex>\n vec4 mv = modelViewMatrix*vec4(transformed, 1.); vN = normalize(normalMatrix*objectNormal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
  frag: `${PARS} varying vec3 vB, vN, vV; void main(){ float dol = smoothstep(.66, .0, vB.y), f = abs(dot(normalize(vN), normalize(vV))); vec3 p = vB + .05*l_noise(vB*9. + vec3(0., lTime*.8, 0.)); float n = l_fbm(p*vec3(13.,3.2,13.) + vec3(0., lTime*1.5, sSeed)), z = pow(1.-abs(l_noise(p*vec3(17.,2.6,17.) + vec3(0., lTime*1.1, sSeed))*2.-1.), 5.);
      float strzep = smoothstep(.12 + .5*dol, .5 + .42*dol, n + .22*f); float koniec = smoothstep(-.22, .2, vB.y), brzeg = smoothstep(.12, .75, f); float a = strzep*brzeg*koniec*(.3 + .4*dol);
      vec3 zar = mix(mix(sFlux, sFlux2, smoothstep(.0, .5, dol)), vec3(.85, .16, .04), smoothstep(.45, 1., dol)); vec3 c = zar*(z*(1.1 - .5*dol) + .16*(1.-dol)*n)*brzeg*koniec*oJasno*(.6 + .9*sPower) + vec3(.034,.027,.025)*a; float e = smoothstep(0., .6, sShow)*l_soft(.1); gl_FragColor = vec4(c*e, a*e*.85); }` }))); m.bind(d.rig.skeleton, d.built.obj.matrixWorld); m.frustumCulled = false; m.renderOrder = 2; d.built.obj.add(m); };

interface Plomien { m: Mesh; jasno: { value: number } }
interface Torba { moce: Moce; zar: { value: number }; rdzen: Plomien; lampa: Plomien; oczy: Plomien[]; snopy: Plomien[]; swiatla: { p: Plomien; at: Vector3; v: Vector3 }[]; szmaty: Dangle[]; ogon: Dangle; gl: { x: number; y: number; z: number; t: number; tz: number } }
const V = (x: number, y: number, z: number) => new Vector3(x, y, z), LEWO = V(0, 0, 0), PRAWO = V(0, 0, 0), G = V(0, 0, 0), P = V(0, 0, 0), W = V(0, 0, 0), POLE = V(0, 0, 0), PSTRYK = [0.32, 0.68, 1.04], ODWR = new Matrix4();
const bim = (t: number, o: number, dl: number) => (t > o && t < o + dl ? Math.sin(((t - o) / dl) * Math.PI) : 0);
const dlon = (b: Record<string, Bone>, n: 'L' | 'P', zgiecie: number, wachlarz: number, t: number, drg = 0) => { const s = n === 'L' ? 1 : -1; for (let i = 0; i < 5; i++) { const f = 0.1 * Math.sin(t * 1.9 - i * 0.7) + drg * Math.sin(t * 61 + i * 2.1), k = i === 4 ? 0.7 : 1; b[`f${i}a${n}`].rotation.set(-(zgiecie * k + f), 0, s * wachlarz * (i === 4 ? -0.5 : (i - 1.4) * 0.22)); b[`f${i}b${n}`].rotation.x = -(zgiecie * 1.2 * k + f * 1.4 + 0.15); } };

export const spec: DemonSpec = {
  model, flux: '#ffb347', flux2: '#ff7a26', aura: 0.12, float: 0.4, scale: 1.08,
  setup(d) {
    const zar = { value: 1 }; faktura(d, FAKTURA, { oZar: zar }); smuga(d, zar); const b = d.rig.bones, l = (...n: string[]) => n.map(q => b[q]);
    const rdzen = plomien(d, 0.17, 1.3), lampa = plomien(d, 0.13, 4.1, 1.4), oczy = [plomien(d, 0.034, 7.7, 0.4), plomien(d, 0.026, 9.2, 0.4)], snopy = [snop(d, 0.95, 0.17, 2), snop(d, 0.85, 0.12, 5), snop(d, 0.5, 0.1, 8)];
    b.rdzen.add(rdzen.m); b.head.add(lampa.m, oczy[0].m, oczy[1].m, snopy[0].m, snopy[1].m); b.jaw.add(snopy[2].m); lampa.m.position.set(0, 0.18, 0.01); snopy[0].m.position.set(0.062, 0.232, 0.1); snopy[0].m.rotation.set(0.12, 0.16, 0); snopy[1].m.position.set(-0.06, 0.22, 0.1); snopy[1].m.rotation.set(0.16, -0.14, 0); snopy[2].m.position.set(0.004, 0.0, 0.15); snopy[2].m.rotation.set(0.3, 0, 0);
    const swiatla = [0, 1, 2].map(i => ({ p: plomien(d, [0.075, 0.055, 0.062][i], 12 + i * 5, 1.2), at: V(0, 1, 0.3), v: V(0, 0, 0) })); for (const s of swiatla) d.lift.add(s.p.m);
    d.bag.o = { moce: new Moce(), zar, rdzen, lampa, oczy, snopy, swiatla, szmaty: ['sA', 'sB', 'sC'].map(k => new Dangle(l(`${k}1`, `${k}2`), 12, 0.7)), ogon: new Dangle(l('og0', 'og1', 'og2', 'og3', 'og4'), 15, 0.62), gl: { x: 0, y: 0, z: 0, t: 0, tz: 0 } } satisfies Torba;
  },
  animate(a) {
    const { b, t, dt, near, d } = a, q = d.bag.o as Torba, m = q.moce.krok(a), sd = d.g.sSeed.value;
    // ---- wagi mocy
    const mru = faza(m[0], 0, 0.2, 1.25, 1.7), pst = PSTRYK.reduce((s, o) => s + bim(m[0], o - 0.05, 0.2), 0), ciemno = PSTRYK.reduce((s, o) => s + (m[0] > o + 0.02 && m[0] < o + 0.19 ? 1 : 0), 0), rozbl = PSTRYK.reduce((s, o) => s + Math.exp(-(((m[0] - o - 0.26) / 0.08) ** 2)), 0);
    const wabi = faza(m[1], 0, 0.45, 1.95, 2.5), kiw = wabi * (0.5 - 0.5 * Math.cos(klamra(m[1] - 0.45, 0, 1.5) * 12.57)), odplyw = faza(m[1], 0.9, 1.9, 2.0, 2.8);
    const rozw = faza(m[2], 0, 0.26, 0.29, 0.38), klask = cios(m[2], 0.28, 0.37, 0.72, 0.95, 1.4), luk = faza(m[2], 0.7, 0.9, 1.15, 1.6), prad = faza(m[2], 0.35, 0.38, 0.85, 1.15), szok = a.calm ? 0 : prad * Math.sin(t * 91) * Math.sin(t * 37);
    const klebek = faza(m[3], 0, 0.36, 0.56, 0.66), wsysa = gladko(0.05, 0.42, m[3]) * (1 - gladko(0.56, 0.62, m[3])), wybuch = cios(m[3], 0.57, 0.74, 1.5, 1.95, 2.1), gasnie = gladko(1.42, 1.62, m[3]) * (1 - gladko(2.3, 3.1, m[3])), drga = faza(m[3], 0.6, 0.66, 1.35, 1.6) * (a.calm ? 0 : Math.sin(t * 53));
    const cicho = 1 - klamra(mru + wabi + rozw + klask + luk + klebek + wybuch + gasnie), skok = a.calm ? 0 : tik(t, 4.6, 0.22, sd) * cicho, mig = tik(t, 3.1, 0.12, sd + 0.4) * cicho, serce = Math.max(0, Math.sin(t * 3.1)) ** 6 + 0.6 * Math.max(0, Math.sin(t * 3.1 - 0.75)) ** 8;
    // ---- żar: serce bije światłem, moce je gaszą i rozpalają
    const zar = klamra((1 + 0.22 * serce - 0.55 * mig + 0.25 * near) * (1 - (a.calm ? 0.45 : 0.94) * klamra(ciemno)) * (1 - 0.97 * wsysa) * (1 - 0.95 * gasnie) + (a.calm ? 0.3 : 1.1) * rozbl * mru + 0.8 * prad * (a.calm ? 0.5 : 0.5 + 0.5 * Math.sin(t * 71)) + 1.5 * wybuch * (1 - gasnie), 0, 3.2); q.zar.value = zar;
    if (ciemno > 0) d.g.sShow.value *= 0.62; if (gasnie > 0) d.g.sShow.value *= 1 - 0.38 * gasnie; if (skok > 0.5) d.g.sShow.value *= 0.8;
    // ---- unosi się jak dym w przeciągu: całe ciało goni za klatką żeber
    const S = 1 - 0.16 * klebek + 0.36 * wybuch * (1 - 0.6 * gasnie); b.root.scale.setScalar(S); b.root.position.set(0.06 * Math.sin(t * 0.71 + sd) + 0.05 * skok * Math.sin(t * 40) + 0.02 * szok - 0.16 * odplyw, 0.035 * Math.sin(t * 1.13 + sd) + 0.06 * near + 0.16 * klebek - 0.06 * wybuch + 0.05 * rozw, 0.05 * Math.sin(t * 0.53) + 0.08 * near - 0.15 * odplyw - 0.1 * rozw);
    const pochyl = -0.09 * Math.cos(t * 0.71 + sd); b.hips.rotation.set(0.12 + 0.05 * Math.sin(t * 0.9) + 0.3 * klebek - 0.25 * wybuch - 0.2 * rozw + 0.12 * klask, -0.3 * wabi, pochyl); b.spine.rotation.set(0.06 * Math.sin(t * 1.13 - 0.5) + 0.26 * klebek - 0.2 * wybuch - 0.22 * rozw + 0.2 * klask + 0.16 * luk - 0.12 * wabi, 0.05 * Math.sin(t * 0.6), pochyl * 0.6 + 0.05 * szok); b.chest.rotation.set(0.08 + 0.05 * Math.sin(t * 1.13 - 1) + 0.26 * klebek - 0.3 * wybuch - 0.25 * rozw + 0.22 * klask + 0.18 * luk, 0.3 * wabi - 0.12 * mru, 0.05 * Math.sin(t * 0.8) + 0.06 * szok + 0.04 * drga);
    // ---- żebra oddychają, a przy Korkach otwierają się jak drzwiczki pieca
    const roz = 0.05 + 0.05 * Math.sin(t * 1.7) + 0.05 * serce + 0.1 * near - 0.12 * klebek + 1.25 * wybuch + 0.12 * prad; b.zebL.rotation.set(0, roz, 0.12 * wybuch + 0.03 * drga); b.zebP.rotation.set(0, -roz, -0.12 * wybuch - 0.03 * drga);
    // ---- głowa: ptasie, urywane ruchy; blisko ludzi zastyga i pochyla się ciekawie
    spojrz(a, 1.4, G); const o = q.gl, cz = klamra(near * 1.5 + a.power + wabi); if ((o.t -= dt) < 0) { o.t = 0.5 + Math.random() * 1.7; o.tz = (Math.random() - 0.5) * 0.7; } const e = d.lift.matrixWorld.elements, widz = -Math.atan2(e[8], e[10]), cel = G.y * 0.8 * cz + (1 - cz) * o.tz * 1.5, hy = klamra(cel + 0.5 * klamra(widz - cel, -1.3, 1.3), -1.35, 1.35); /* w połowie zwrócony do widza, żeby było widać światło w oczodołach */ o.y += (hy - o.y) * (1 - Math.exp(-15 * dt)); o.x += (klamra(G.x, -0.5, 0.6) * 0.8 * cz - o.x) * (1 - Math.exp(-7 * dt)); o.z += (o.tz * (0.35 + 0.4 * near) - o.z) * (1 - Math.exp(-17 * dt));
    b.neck.rotation.set(0.05 - 0.1 * wybuch + 0.12 * klebek, 0, o.z * 0.4); b.head.rotation.set(-0.12 + o.x + 0.05 * Math.sin(t * 1.13 - 1.6) + 0.3 * klebek - 0.18 * wybuch + 0.22 * klask - 0.2 * rozw + 0.2 * luk + 0.12 * kiw + 0.08 * szok, o.y * (1 - klebek) + pst * 0.25 * (m[0] > 0.9 ? 1 : m[0] > 0.6 ? -1 : 1), o.z + 0.22 * wabi + 0.3 * pst * (m[0] > 0.6 && m[0] < 0.95 ? -1 : 1) + 0.07 * drga + 0.05 * szok); b.head.position.y += 0.012 * Math.sin(t * 1.13 - 1.2) + 0.03 * wybuch;
    b.jaw.rotation.x = 0.02 + 0.03 * serce + 0.05 * near + 0.14 * kiw + 0.2 * prad + 0.5 * wybuch + 0.04 * drga; b.jaw.position.y -= 0.004 + 0.006 * near + 0.015 * kiw + 0.095 * wybuch; for (const [i, s] of [[1, 1], [2, 1], [3, -1]] as const) { b[`luska${i}`].rotation.x = s * (0.04 * Math.sin(t * 2.1 + i) + 0.55 * wybuch) * (i === 2 ? 0.4 : 1); b[`luska${i}`].rotation.z = (i === 1 ? -0.45 : i === 2 ? 0.6 : 0) * wybuch; } b.kablak.rotation.set(0.05 * Math.sin(t * 1.9), 0, 0.05 * Math.sin(t * 1.4) + 0.3 * wybuch + 0.04 * drga);
    // ---- ręce: lewa niesie światełko, prawa dynda i strzela iskrami
    LEWO.set(0.4 + 0.02 * Math.sin(t * 0.9), 1.02 + 0.035 * Math.sin(t * 1.13 - 0.8) + 0.05 * near, 0.4 + 0.16 * near); PRAWO.set(-0.42 + 0.03 * Math.sin(t * 0.8), 0.7 + 0.04 * Math.sin(t * 1.13 - 1.5) + 0.12 * near, 0.12 + 0.12 * near);
    PRAWO.lerp(P.set(-0.3, 1.36 + 0.05 * pst, 0.36), mru); PRAWO.lerp(P.set(-0.2, 1.2 + 0.04 * kiw, 0.72 - 0.14 * kiw), wabi); LEWO.lerp(P.set(0.45, 0.85, -0.12), wabi);
    LEWO.lerp(P.set(0.66, 1.3, -0.16), rozw); PRAWO.lerp(P.set(-0.66, 1.36, -0.16), rozw); LEWO.lerp(P.set(0.035 + 0.02 * szok, 1.13 + 0.03 * szok, 0.52), klask); PRAWO.lerp(P.set(-0.035 - 0.02 * szok, 1.13 - 0.03 * szok, 0.52), klask); LEWO.lerp(P.set(0.5, 0.88, 0.4), luk); PRAWO.lerp(P.set(-0.5, 0.95, 0.36), luk);
    LEWO.lerp(P.set(-0.1, 0.98, 0.22), klebek); PRAWO.lerp(P.set(0.1, 0.88, 0.24), klebek); LEWO.lerp(P.set(0.86, 1.18 + 0.02 * drga, 0.3), wybuch); PRAWO.lerp(P.set(-0.86, 1.32 - 0.02 * drga, 0.26), wybuch); if (wybuch > 0) { LEWO.multiplyScalar(1 + (S - 1) * 0.7); PRAWO.multiplyScalar(1 + (S - 1) * 0.7); } LEWO.add(b.root.position); PRAWO.add(b.root.position);
    siegnij(d, b.armL, b.foreL, b.handL, LEWO, POLE.set(0.7, -0.6 + 0.5 * wybuch, -0.5), 1.35); siegnij(d, b.armP, b.foreP, b.handP, PRAWO, POLE.set(-0.7, -0.6 + 0.5 * wybuch, -0.5), 1.5);
    const niesie = cicho; obroc(d, b.handL, -1.55 * niesie - 0.7 * wabi * 0.4 - 1.5 * klask - 0.6 * rozw - 1.1 * luk - 2.5 * wybuch - 0.9 * klebek - 0.7 * mru, -1.35 * klask - 0.3 * niesie, 0.3 * niesie + 0.2 * wybuch, 0.95); obroc(d, b.handP, -0.25 * cicho - 2.5 * mru - 1.75 * wabi - 1.5 * klask - 0.6 * rozw - 1.1 * luk - 2.5 * wybuch - 0.9 * klebek, 1.35 * klask, -0.2 * wybuch, 0.6 + 0.4 * (1 - cicho));
    dlon(b, 'L', 0.35 * niesie + 0.05 * klask + 0.5 * klebek - 0.25 * wybuch - 0.2 * luk, 0.7 * niesie + wybuch + 0.8 * luk + 0.6 * rozw, t, 0.09 * prad + 0.05 * Math.abs(drga)); dlon(b, 'P', 0.3 * cicho + 0.5 * mru + 0.75 * wabi + 0.05 * klask + 0.5 * klebek - 0.25 * wybuch - 0.2 * luk, 0.3 * cicho + wybuch + 0.8 * luk + 0.6 * rozw, t + 1, 0.09 * prad + 0.05 * Math.abs(drga));
    if (wabi > 0) { b.f0aP.rotation.x += 0.75 * wabi - 0.35 * kiw; b.f0bP.rotation.x += 0.95 * wabi - 1.5 * kiw; } if (pst > 0) { b.f1aP.rotation.x -= 0.7 * pst; b.f4aP.rotation.z += 0.5 * pst; }
    // ---- ogon dymu i szmaty
    for (let i = 0; i < 5; i++) { const k = b[`og${i}`]; k.rotation.z += (0.12 + 0.05 * i) * Math.sin(t * 1.55 + sd - i * 0.95) + 0.12 * wybuch * Math.sin(t * 9 - i); k.rotation.x += (0.07 + 0.03 * i) * Math.sin(t * 1.2 + sd - i * 0.8) - 0.3 * klebek + 0.1 * wybuch; } q.ogon.step(dt, 0.02); for (const s of q.szmaty) s.step(dt, 0.12 + 0.2 * near); b.sA1.rotation.z += 0.7 * wybuch; b.sB1.rotation.z -= 0.7 * wybuch; b.sC1.rotation.x += 0.7 * wybuch;
    // ---- płomienie
    q.rdzen.jasno.value = zar * (1 + 0.2 * serce); q.rdzen.m.scale.setScalar(klamra(0.75 + 0.15 * serce + 0.25 * Math.max(0, zar - 1) - 0.5 * wsysa, 0.05, 2)); q.lampa.jasno.value = 0.8 * zar; const mrg = Math.max(tik(t, 3.9, 0.16, sd + 0.1), klebek * 0.9);
    q.oczy.forEach((e, i) => { const s = i ? -1 : 1; e.m.position.set(s * 0.061 + 0.012 * klamra(G.y - o.y, -1, 1), (i ? 0.22 : 0.232) - 0.008 * klamra(G.x - o.x, -1, 1), 0.098); e.jasno.value = (1 - mrg) * (0.25 + 1.5 * Math.max(zar, gasnie * gladko(1.9, 2.4, m[3]))) * (1 - 0.8 * gasnie * (1 - gladko(1.9, 2.4, m[3]))); e.m.scale.set(1 + 0.5 * wybuch, 1, 1); }); q.snopy.forEach((e, i) => { e.jasno.value = (1 - mrg) * zar * (i === 2 ? 0.25 + 2 * wybuch + 0.8 * kiw : 0.75 + 0.5 * near + 1.4 * wybuch); });
    // ---- światełka: jedno nad dłonią, dwa krążą; przy Korkach wpadają do serca
    q.swiatla.forEach((s, i) => {
      const g = t * [0.9, 1.15, -0.8][i] + i * 2.4 + sd, R = 0.6 + 0.08 * Math.sin(t * 0.7 + i); P.set(Math.cos(g) * R, 1.0 + 0.32 * Math.sin(t * 0.83 + i * 2.1), Math.sin(g) * R * 0.75 + 0.05); if (i === 0) P.lerp(d.lift.worldToLocal(d.boneAt('f1aL', W)).add(G.set(0, 0.17 + 0.02 * Math.sin(t * 2.3), 0.02)), cicho);
      if (i === 1 && wabi > 0) P.lerp(W.copy(a.look).applyMatrix4(ODWR.copy(d.lift.matrixWorld).invert()).multiplyScalar(0.6).add(G.set(0.12 * Math.sin(t * 5), 0.45 + 0.1 * Math.sin(t * 4), 0)), wabi * gladko(0.3, 1.1, m[1]) * 0.8); P.lerp(W.set(0, 0.98, 0.05), wsysa); if (wybuch > 0) P.multiplyScalar(1 + 0.7 * wybuch);
      s.v.addScaledVector(W.copy(P).sub(s.at), dt * (i || cicho < 0.5 ? 34 : 60)).multiplyScalar(Math.exp(-7.5 * dt)); s.at.addScaledVector(s.v, dt); s.p.m.position.copy(s.at); s.p.jasno.value = (0.95 + 0.25 * Math.sin(t * 7 + i * 3)) * (1 - 0.9 * gasnie) * (1 - 0.75 * klamra(ciemno)) + 0.6 * wybuch; });
  },
  ambient(d, flux, a) {
    const { dt } = a, q = d.bag.o as Torba, m = q.moce, zar = q.zar.value; d.glow.power *= klamra(0.08 + 0.92 * zar, 0, 1.6);
    if (d.every('iskra', 5 + 4 * a.near, dt)) { const r = Math.random(); flux.burst({ kind: 'spark', n: 1, at: d.boneAt(r < 0.35 ? 'rdzen' : r < 0.55 ? 'head' : ['f0bP', 'f1bP', 'f2bP', 'f1bL'][(r * 40 | 0) % 4], P), spread: 0.05, vel: V(0, 0.35, 0.05), jit: 0.3, grav: -0.2, size: [0.011, 0.003], life: [0.5, 1.4], color: '#ffd08a', color2: '#ff5a1a', power: 2, curl: 0.9 }); }
    if (d.every('dym', 2.2, dt)) flux.burst({ kind: 'smoke', n: 1, at: d.boneAt(Math.random() > 0.4 ? 'og4' : 'luska3', P), spread: 0.05, vel: V(0, 0.22, 0), jit: 0.08, size: [0.05, 0.3], life: [1.2, 2.4], color: '#3a302a', color2: '#1a1614', solid: 0.75, power: 0.5, curl: 0.45 });
    q.swiatla.forEach((s, i) => { if (d.every(`ogonek${i}`, 0.5, dt)) { const p = V(0, 0, 0); flux.trail(() => s.p.m.getWorldPosition(p), 2.3, { color: '#ff9a2e', color2: '#ffd08a', width: 0.03, power: 0.5, wild: 0.2 }); } });
    if (d.every('smuga', 0.4, dt)) { const p = V(0, 0, 0); flux.trail(() => d.boneAt('og4', p), 2.4, { color: '#c2561c', color2: '#4a2a1a', width: 0.08, power: 0.5, solid: 0.35, wild: 0.5 }); }
    for (const o of PSTRYK) if (m.raz(0, o)) flux.burst({ kind: 'spark', n: 7, at: d.boneAt('f1bP', P), out: 1.5, size: [0.016, 0.004], life: [0.15, 0.5], color: '#ffe2b0', color2: '#ff7a26', power: 2.4, grav: 2 });
    if (m.raz(2, 0.36)) { flux.burst({ kind: 'spark', n: 26, at: d.boneAt('f1bL', V(0, 0, 0)), out: 3, size: [0.02, 0.004], life: [0.2, 0.7], color: '#9cc8ff', color2: '#ff9a3a', power: 1.9, grav: 4 }); }
    if (m.raz(2, 0.72)) for (const f of ['f0b', 'f2b']) { const p = V(0, 0, 0), r = V(0, 0, 0); flux.tether(() => d.boneAt(`${f}L`, p), () => d.boneAt(`${f}P`, r), { n: 3, dur: 0.5, wild: 0.2, color: '#5f9cff', color2: d.flux, width: 0.016, power: 1.3 }); }
    if (m.raz(3, 0.06)) for (let i = 0; i < 2; i++) flux.orbit(() => d.boneAt('rdzen', W), { n: 2, dur: 0.5, r: 0.9, h: 0.2, grow: -0.95, speed: 11, color: d.flux, color2: d.flux2, width: 0.022, power: 0.8 });
    if (m.raz(3, 0.6)) { const p = V(0, 0, 0); flux.burst({ kind: 'spark', n: 40, at: d.boneAt('rdzen', p), out: 4, size: [0.022, 0.005], life: [0.4, 1.2], color: '#ffd9a0', color2: '#ff7a26', power: 1.9, curl: 1, drag: 2 }); for (const h of ['f1bL', 'f1bP', 'og4']) { const r = V(0, 0, 0); flux.trail(() => d.boneAt(h, r), 0.75, { color: d.flux, color2: d.flux2, width: 0.045, power: 0.9 }); } }
    if (m.raz(3, 1.6)) flux.burst({ kind: 'smoke', n: 9, at: d.boneAt('chest', P), spread: 0.25, vel: V(0, 0.35, 0), jit: 0.2, size: [0.15, 0.6], life: [1.2, 2.4], color: '#2a2320', solid: 0.85, power: 0.4, curl: 0.5 });
  },
};
