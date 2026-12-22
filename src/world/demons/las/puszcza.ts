/** Rośliny, które wyrastają na oczach: puszcza i korzenie z mocy Leszego. Jedna siatka na gatunek, reszta to instancje; wzrost liczy karta graficzna. */
import { BufferGeometry, Color, DoubleSide, InstancedBufferAttribute, InstancedMesh, Matrix4, Object3D, Vector3, Vector4, type IUniform, type MeshStandardMaterial } from 'three';
import { OUT, mat, type Cell } from '../../cell.ts';
import { Krzew, SLOT, type P3 } from './galezie.ts';

/** x: sekundy od rzucenia, y: 0..1 jak bardzo wszystko się już cofa, z: siła światła na rosnących końcach, w: ścisk (korzenie na nogach). */
export interface Wzrost { uG: IUniform<Vector4>; uGk: IUniform<Color>; /** Siła chłodnej krawędzi. */ uKs: IUniform<number> }
export const wzrost = (kolor: string, ksiezyc = 0): Wzrost => ({ uG: { value: new Vector4(0, 0, 1, 0) }, uGk: { value: new Color(kolor) }, uKs: { value: ksiezyc } });
/** Oświetlony materiał rośliny. aI: opóźnienie (s), tempo (1/s; ujemne: więdnie do zera w chwili x), kolejność cofania 0..1 (od 2: nie więdnie, tylko wchodzi w tylną ścianę), ziarno. */
export const zywe = (cell: Cell, u: Wzrost): MeshStandardMaterial => mat(cell, { vertexColors: true, side: DoubleSide, rough: 0.88, grime: 0.1, extra: { key: 'leszy-rosnie', uniforms: u as unknown as Record<string, IUniform>,
  vertPars: 'attribute vec3 aMid; attribute vec4 aU, aI; uniform vec4 uG; varying vec4 vRo; varying vec3 vRp;',
  vert: /* glsl */`{ float sci = step(1.5, aI.z), g = clamp((uG.x - aI.x)*aI.y, 0., 1.), cof = clamp(uG.y*1.7 - (aI.z - 2.*sci)*.7, 0., 1.); cof *= cof*(3. - 2.*cof); g = (1. - (1. - g)*(1. - g))*(1. - cof*mix(1., smoothstep(.8, 1., cof), sci)); float k = clamp((g*1.24 - aU.x)/.22, 0., 1.), tip = k*(1. - k)*4.*step(.001, g), gr = length(position - aMid);
    transformed = mix(aMid, position, k*(1. + .3*sin(k*3.1416))*(1. - uG.w*.06*(.5 + .5*sin(uG.x*3.1 + aI.w*9. + position.y*7.))));
    vec3 w_ = vec3(l_noise(position*1.3 + vec3(lTime*.8, aI.w*9., 0.)), l_noise(position*1.7 + vec3(3., lTime*.9, aI.w*9.)), l_noise(position*1.3 + vec3(aI.w*9., 7., lTime*.7))) - .5; transformed += w_*(aU.y*.16 + .012*min(2., position.y)) + w_*tip*.12;
    #ifdef USE_INSTANCING
    { vec3 os = vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)); transformed += sci*cof*1.75*(vec3(0., 0., -1.)*mat3(instanceMatrix))/max(os, vec3(1e-6)); }
    #endif
    vRo = vec4(tip*uG.z*(1. - .85*smoothstep(.02, .09, gr))*(1. - cof)*step(0., aI.y), aU.z, aU.w, k); vRp = position + aI.w*7.; }`,
  fragPars: 'uniform vec3 uGk; uniform float uKs; varying vec4 vRo; varying vec3 vRp;',
  fragColor: /* glsl */`if (vRo.w < .02) discard; { float n = l_noise(vRp*vec3(34., 6., 34.)), j = dot(diffuseColor.rgb, vec3(.333)); diffuseColor.rgb *= (.45 + .55*vRo.z)*(.62 + .76*n); float br = smoothstep(.24, .34, j); if (br > 0.) diffuseColor.rgb *= 1. - .82*br*smoothstep(.62, .74, l_noise(vRp*vec3(9., 38., 9.)))*smoothstep(.35, .6, l_noise(vRp*4.)); }`,
  /* księżyc, którego nie ma: chłodna krawędź na pniach, żeby las odcinał się od tapety */
  fragEmit: 'totalEmissiveRadiance += uGk*(vRo.x*.5 + vRo.y*1.5) + vec3(1.)*uGk.g*vRo.x*vRo.x*.1; { float kr = 1. - abs(dot(normal, normalize(vViewPosition))); totalEmissiveRadiance += (diffuseColor.rgb*.5 + .05)*vec3(.62, .80, .80)*uKs*kr*kr*(.25 + .75*smoothstep(-.5, .9, dot(normal, vec3(-.62, .55, .3)))); }' } });

const KORA = ['#2a2018', '#9a836a', '#a8957b'] as const, BRZOZA = ['#69645a', '#d6d0c0', '#b4ae9f'] as const, KORZEN = ['#20170f', '#84705a', '#a18b6d'] as const;
export type Gatunek = 'sosna' | 'brzoza' | 'runo' | 'konar' | 'oplot' | 'luk' | 'iskra';
const cache = new Map<Gatunek, BufferGeometry>();
/** Pokój ma 3.32 m, więc pnie wchodzą w sufit i nie widać, że się kończą. */
const PRZEPIS: Record<Gatunek, (k: Krzew) => void> = {
  sosna(k) {
    k.ziarno(3).galaz({ p: [[0, -0.05, 0], [0.03, 0.8, 0.02], [-0.02, 1.7, 0.03], [0.05, 2.6, -0.01], [0.09, 3.4, 0.02]], r: [0.2, 0.15, 0.14, 0.13, 0.12], col: KORA, sides: 8, rings: 3, relief: 0.3, sek: 0.08, wzrost: [0.02, 0.8] });
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + k.rnd(-0.3, 0.3), L = k.rnd(0.35, 0.6), x = Math.sin(a), z = Math.cos(a); k.galaz({ p: [[x * 0.1, 0.22, z * 0.1], [x * 0.24, 0.07, z * 0.24], [x * L, -0.02, z * L]], r: [0.07, 0.05, 0.012], col: KORA, sides: 5, rings: 2, wzrost: [0.0, 0.3] }); }
    for (let i = 0; i < 6; i++) { const y = 0.9 + i * 0.4, a = i * 2.4 + k.rnd(0, 0.6), L = k.rnd(0.18, 0.55), x = Math.sin(a), z = Math.cos(a) * 0.6; k.galaz({ p: [[x * 0.1, y, z * 0.1], [x * L * 0.6, y + 0.05, z * L * 0.6], [x * L, y - 0.03, z * L]], r: [0.024, 0.015, 0.005], col: KORA, sides: 4, rings: 1, wzrost: [0.3 + y * 0.18, 0.5 + y * 0.18] }); if (i > 2) for (let j = 0; j < 4; j++) { const t = 0.45 + j * 0.13, c: P3 = [x * L * t, y + 0.03, z * L * t]; for (const e of [-1, 1]) k.lisc(c, [x + e * z * 1.6, 0.5, z - e * x * 1.6], 0.15, { prosty: true, szer: 0.05, col: '#1d2a17', col2: '#3f5630', flap: 0.3, u: 0.86 }); } }
  },
  brzoza(k) {
    k.ziarno(8).galaz({ p: [[0, -0.05, 0], [-0.05, 0.9, 0.02], [0.03, 1.8, -0.02], [-0.02, 2.7, 0.02], [0.04, 3.4, 0]], r: [0.105, 0.085, 0.076, 0.066, 0.058], col: BRZOZA, sides: 7, rings: 2, relief: 0.1, sek: 0.1, wzrost: [0.02, 0.8] });
    for (let i = 0; i < 8; i++) { const y = 1.5 + i * 0.22, a = i * 2.4, L = k.rnd(0.25, 0.5), x = Math.sin(a), z = Math.cos(a) * 0.6, e: P3 = [x * L, y + 0.05, z * L]; k.galaz({ p: [[x * 0.05, y, z * 0.05], [x * L * 0.6, y + 0.14, z * L * 0.6], e, [x * L * 1.12, y - 0.2, z * L * 1.12]], r: [0.014, 0.009, 0.006, 0.002], col: ['#2a231b', '#54483a'], sides: 4, rings: 1, wzrost: [0.35 + y * 0.12, 0.6 + y * 0.12] }); for (let j = 0; j < 4; j++) k.lisc([x * L * (0.7 + j * 0.1), y + 0.1 - j * 0.07, z * L * (0.7 + j * 0.1)], [k.rnd(-0.6, 0.6), -1, k.rnd(-0.4, 0.6)], k.rnd(0.07, 0.11), { prosty: true, szer: 0.36, col: '#4a5a26', col2: '#7d8a3e', flap: 0.9, u: 0.9 }); }
  },
  runo(k) {
    k.ziarno(12); for (let i = 0; i < 7; i++) k.piorko([k.rnd(-0.05, 0.05), 0, k.rnd(-0.05, 0.05)], i * 0.9 + k.rnd(-0.25, 0.25), k.rnd(0.5, 0.85), k.rnd(0.5, 0.95), { pary: 6, u: [0.05, 0.85], flap: 0.7, col: '#1f2c15', col2: '#5f7a38' });
    for (let i = 0; i < 3; i++) { const a = k.rnd(0, 6.28), R = k.rnd(0.12, 0.4); k.grzyb([Math.sin(a) * R, 0, Math.cos(a) * R], [k.rnd(-0.3, 0.3), 1, k.rnd(-0.3, 0.3)], k.rnd(0.09, 0.2), k.rnd(0.025, 0.05), { u: 0.75, glow: 0.7 }); }
    for (let i = 0; i < 16; i++) { const a = k.rnd(0, 6.28), R = k.rnd(0.05, 0.55), v = Krzew.krzywa([[Math.sin(a) * R, 0, Math.cos(a) * R], [0, 0, 0]], 0, pkt()); k.wlos(v, pkt(k.rnd(-0.4, 0.4), 1, k.rnd(-0.3, 0.4)), k.rnd(0.12, 0.34), 0.008, { col: ['#1f2b12', '#77883f'], segs: 2, opad: 0.25, flap: 0.8 }); }
  },
  konar(k) {
    k.ziarno(21); const g = (p: P3[], r: number[], u: [number, number]) => k.galaz({ p, r, col: KORA, sides: 6, rings: 2, wzrost: u, relief: 0.25 });
    g([[0, 0.08, 0], [0.08, -0.2, 0.06], [0.34, -0.36, 0.16], [0.66, -0.4, 0.22], [0.98, -0.56, 0.3]], [0.075, 0.062, 0.045, 0.028, 0.008], [0, 0.7]); g([[0.05, -0.1, 0.04], [-0.2, -0.26, 0.16], [-0.48, -0.3, 0.2], [-0.72, -0.46, 0.3]], [0.05, 0.036, 0.022, 0.006], [0.15, 0.75]); g([[0.34, -0.36, 0.16], [0.44, -0.58, 0.3], [0.42, -0.84, 0.36]], [0.03, 0.02, 0.005], [0.45, 0.85]);
    for (const [x, y, z] of [[0.45, -0.4, 0.18], [0.66, -0.42, 0.22], [0.82, -0.5, 0.26], [0.98, -0.58, 0.3], [-0.34, -0.3, 0.18], [-0.52, -0.34, 0.22], [-0.72, -0.48, 0.3], [0.44, -0.62, 0.3], [0.42, -0.84, 0.36], [0.2, -0.32, 0.1]] as P3[]) { for (let i = 0; i < 4; i++) k.lisc([x, y, z], [k.rnd(-0.9, 0.9), k.rnd(-1, 0.1), k.rnd(-0.3, 1)], k.rnd(0.12, 0.2), { prosty: i > 1, szer: i > 1 ? 0.26 : 0.32, col: '#33411c', col2: '#6d6a30', flap: 0.8, u: 0.88 }); for (let i = 0; i < 2; i++) k.wlos(pkt(x, y, z), pkt(k.rnd(-0.1, 0.1), -1, k.rnd(-0.1, 0.1)), k.rnd(0.2, 0.55), 0.007, { col: ['#3f4a33', '#8f9a80'], segs: 3, flap: 0.6 }); }
  },
  /** Cztery korzenie: wychodzą z podłogi wokół stóp i zaciskają się na łydkach i kolanach. */
  oplot(k) {
    k.ziarno(31); for (let i = 0; i < 5; i++) { const a0 = i * 1.257 + 0.3, s = i % 2 ? 1 : -1, H = [0.95, 0.62, 0.8, 0.46, 0.7][i], ile = [1.5, 1.2, 1.35, 1, 1.25][i], p: P3[] = [[Math.sin(a0) * 0.72, -0.08, Math.cos(a0) * 0.52], [Math.sin(a0) * 0.56, 0.15, Math.cos(a0) * 0.42], [Math.sin(a0) * 0.36, 0.05, Math.cos(a0) * 0.29]]; for (let j = 0; j <= 7; j++) { const t = j / 7, a = a0 + s * t * ile * 6.283, R = 0.235 - 0.055 * t + (j === 7 ? 0.05 : 0); p.push([Math.sin(a) * R * 1.12, 0.05 + H * t, Math.cos(a) * R * 0.86]); }
      const g = [0.042, 0.034, 0.038, 0.03, 0.034][i]; k.galaz({ p, r: [g * 1.5, g * 1.6, g * 1.35, g * 1.2, g * 1.1, g, g * 0.9, g * 0.8, g * 0.6, g * 0.4, g * 0.12], col: KORZEN, sides: 6, rings: 3, relief: 0.35, sek: 0.22, wzrost: [0, 0.85] });
      for (let j = 0; j < 5; j++) { const c = p[3 + j], o: P3 = [c[0] * k.rnd(1.3, 1.8), c[1] + k.rnd(0.04, 0.16), c[2] * k.rnd(1.3, 1.8)]; k.galaz({ p: [c, o], r: [0.01, 0.002], col: KORZEN, sides: 4, rings: 1, wzrost: [0.4 + j * 0.09, 0.6 + j * 0.09] }); if (j % 2) k.lisc(o, [o[0], 0.6, o[2]], 0.08, { prosty: true, col: '#4a7a34', col2: '#9bd07a', glow: 0.35, u: 0.9, szer: 0.4 }); } }
  },
  /** Gruby korzeń, który wyskakuje z podłogi i wraca pod deski. */
  luk(k) {
    k.ziarno(44).galaz({ p: [[-0.62, -0.12, 0], [-0.4, 0.13, 0.03], [-0.02, 0.27, -0.03], [0.32, 0.17, 0.04], [0.62, -0.1, 0]], r: [0.05, 0.075, 0.068, 0.058, 0.035], col: KORZEN, sides: 8, rings: 3, relief: 0.35, sek: 0.25, wzrost: [0, 0.8] });
    for (const [x, y, s] of [[-0.3, 0.2, 1], [0.05, 0.27, -1], [0.3, 0.18, 1]] as const) k.galaz({ p: [[x, y, 0], [x + 0.06, y - 0.02, s * 0.13], [x + 0.12, -0.03, s * 0.27]], r: [0.026, 0.02, 0.006], col: KORZEN, sides: 5, rings: 2, wzrost: [0.4, 0.8] });
    for (let i = 0; i < 9; i++) k.wlos(pkt(k.rnd(-0.4, 0.4), 0.12, k.rnd(-0.03, 0.03)), pkt(k.rnd(-0.4, 0.4), -0.6, k.rnd(-0.8, 0.8)), k.rnd(0.06, 0.15), 0.006, { col: ['#2a2017', '#6b5945'], segs: 2, slot: SLOT.korzen });
  },
  iskra(k) { k.plat([pkt(), pkt(0.001), pkt(0.001, 0.001), pkt(0, 0.001)], '#000000'); },
};
function pkt(x = 0, y = 0, z = 0) { return new Vector3(x, y, z); }
/** Geometria gatunku, liczona raz na całą grę. */
export function gatunek(n: Gatunek) { let g = cache.get(n); if (!g) { const k = new Krzew(); PRZEPIS[n](k); cache.set(n, (g = k.roslina())); } return g; }
export interface Sadzonka { x: number; y: number; z: number; obrot?: number; skala?: number; wys?: number; pochyl?: number; /** Kiedy wschodzi (s) i jak długo rośnie. */ od: number; dl: number; /** 0..1: kiedy się cofa; +2: wchodzi w ścianę zamiast zwiędnąć. */ cof?: number }
const O = new Object3D();
/** Sadzi rośliny jednego gatunku jednym wywołaniem rysowania. */
export function sadz(n: Gatunek, m: MeshStandardMaterial, list: readonly Sadzonka[]) {
  const b = gatunek(n), g = new BufferGeometry(), a = new Float32Array(list.length * 4); for (const k of Object.keys(b.attributes)) g.setAttribute(k, b.attributes[k]); g.setIndex(b.index);
  const im = new InstancedMesh(g, m, list.length); list.forEach((q, i) => { O.position.set(q.x, q.y, q.z); O.rotation.set(0, q.obrot ?? 0, q.pochyl ?? 0); const s = q.skala ?? 1; O.scale.set(s, q.wys ?? s, s); O.updateMatrix(); im.setMatrixAt(i, O.matrix); a.set([q.od, 1 / q.dl, q.cof ?? Math.random(), Math.random()], i * 4); }); g.setAttribute('aI', new InstancedBufferAttribute(a, 4)); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; return im;
}
/** Jedna niewidoczna iskra trzyma program shadera przy życiu, więc pierwszy rzut puszczy nie przycina. */
export function rozgrzej() { for (const n of ['sosna', 'brzoza', 'runo', 'konar', 'oplot', 'luk'] as const) gatunek(n); const m = sadz('iskra', zywe(OUT, wzrost('#000000')), [{ x: 0, y: 0, z: 0, od: 0, dl: 1 }]); m.setMatrixAt(0, new Matrix4().makeScale(1e-4, 1e-4, 1e-4)); return m; }
