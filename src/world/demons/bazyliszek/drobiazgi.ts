import { BufferAttribute, Mesh, PlaneGeometry, Vector3, type IUniform, type Material } from 'three';
import { EYE, HIPS, PALCE, SKULL, WAZ, WING, naSznurze } from '../../../sculpt/demons/bazyliszek/miary.ts';
import type { V3 } from '../../../sculpt/clay.ts';
import { fxMat, toFx } from '../../fxlayer.ts';
import type { DemonRig } from '../base.ts';
import { lin, lin2, plachta, restAt, rurka, smooth, type Sheet } from '../plachta.ts';
import { F } from './skora.ts';

const V = (x: number, y: number, z: number) => new Vector3(x, y, z), W = (p: V3, s = 1) => V(p[0] * s, p[1], p[2]), S = (x: number, y: number, z: number) => V(SKULL[0] + x, SKULL[1] + y, SKULL[2] + z);
type Aux = [number, number, number, number]; type Col = [number, number, number];

/** Zęby, język, sznur ze znaleziskami, błony skrzydeł i smętny koguci ogon na końcu węża. */
export function drobiazgi(d: DemonRig, m: Material) {
  const list: Sheet[] = [], slots: number[] = [], add = (slot: number, ...s: Sheet[]) => { for (const q of s) { list.push(q); slots.push(slot); } }, at = restAt(d), one = (b: string) => (): [string, number][] => [[b, 1]], plain = (c: Col, gloss: number, ao = 1) => ({ col: () => c, aux: (): Aux => [ao, 0, gloss, 0] });
  // zęby w obu połówkach dzioba, dłuższe ku przodowi, krzywe i z lukami
  const kosc = lin('#cdc19c'), nasada = lin('#5b3a3e');
  for (const s of [1, -1]) for (let i = 0; i < 9; i++) {
    if ((i * 5 + (s > 0 ? 1 : 4)) % 11 === 0) continue; const t = i / 8, z = 0.155 + t * 0.215, w = 0.079 * (1 - t) ** 0.62 + 0.012, k = ((i * 7 + (s > 0 ? 0 : 3)) % 5) / 5, h = 0.034 + 0.02 * k + 0.014 * t, look = { segs: 3, sides: 4, col: (_u: number, v: number) => lin2(nasada, kosc, smooth(0, 0.35, v)), aux: (): Aux => [0.95, 0.04, 0.8, 0] };
    add(F.rog, rurka([S(s * w, -0.052, z), S(s * w * 1.05, -0.052 - h * 0.55, z + 0.004), S(s * w * 0.9, -0.052 - h, z - 0.004)], v => 0.0082 * (1 - v) + 0.0005, one('head'), look)); if (i < 8) add(F.rog, rurka([S(s * w * 0.84, -0.1, z + 0.014), S(s * w * 0.9, -0.1 + h * 0.5, z + 0.02), S(s * w * 0.8, -0.1 + h * 0.88, z + 0.012)], v => 0.0072 * (1 - v) + 0.0005, one('jaw'), look));
  }
  // język: długi, rozdwojony
  const jez = lin('#5d2f4a'), jezyk = (_u: number, v: number): [string, number][] => { const x = v * 3, k = Math.min(2, Math.floor(x)), f = x - k; return k < 2 ? [[`tongue${k + 1}`, 1 - f], [`tongue${k + 2}`, f]] : [['tongue3', 1]]; };
  add(F.mieso, rurka([S(0, -0.09, 0.1), S(0, -0.085, 0.2), S(0, -0.085, 0.3), S(0, -0.085, 0.4)], v => 0.017 - 0.008 * v, jezyk, { segs: 11, sides: 6, col: () => jez, aux: () => [0.9, 0.12, 0.95, 0] })); for (const s of [1, -1]) add(F.mieso, rurka([S(0, -0.085, 0.395), S(s * 0.012, -0.083, 0.435), S(s * 0.034, -0.076, 0.48)], v => 0.0085 * (1 - v) + 0.001, one('tongue3'), { segs: 4, sides: 4, col: () => jez, aux: () => [1, 0.2, 0.95, 0] }));
  // sznur od snopowiązałki
  const loop = Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * Math.PI * 2; return W(naSznurze(a)).add(V(0, 0.006 * Math.sin(a * 9), 0)); }); add(F.pioro, rurka(loop, v => 0.0085 + 0.0018 * Math.sin(v * 150), one('neck2'), { segs: 48, sides: 5, col: () => lin('#7d6b4a'), aux: () => [0.9, 0, 0.1, 0] }));
  const wire = (b: string, L: number) => { const p = at(b); add(F.metal, rurka([p.clone(), p.clone().add(V(0.003, -L * 0.5, 0.012)), p.clone().add(V(0, -L, 0.012))], () => 0.0042, one(b), { segs: 3, sides: 4, ...plain(lin('#5b5a57'), 0.6) })); return p.add(V(0, -L, 0.012)); };
  /** Bryła obrotowa dookoła osi Y przez c. */
  const toczone = (b: string, c: Vector3, prof: [number, number][], look: { col: () => Col; aux: () => Aux }, nu = 14, tilt = 0): Sheet => ({ nu, nv: prof.length - 1, bones: one(b), ...look, at: (u, v) => { const x = Math.min(prof.length - 1.0001, v * (prof.length - 1)), i = Math.floor(x), k = x - i, r = prof[i][0] + (prof[i + 1][0] - prof[i][0]) * k, y = prof[i][1] + (prof[i + 1][1] - prof[i][1]) * k, a = -u * Math.PI * 2, p = V(Math.cos(a) * r, y, Math.sin(a) * r); return p.applyAxisAngle(V(1, 0, 0), tilt).add(c); } });
  { // dzwonek od roweru: czasza, denko, młoteczek
    const c = wire('dzwonek', 0.035).add(V(0, -0.028, 0.016)), chrom = plain(lin('#7f7c74'), 0.95), ciemny = plain(lin('#3a3835'), 0.5); add(F.metal, toczone('dzwonek', c, [[0.001, 0.036], [0.018, 0.035], [0.038, 0.026], [0.05, 0.008], [0.054, -0.012], [0.066, -0.021], [0.063, -0.026]], chrom, 16, 0.35), toczone('dzwonek', c, [[0.057, -0.018], [0.03, -0.026], [0.001, -0.028]], ciemny, 12, 0.35), toczone('dzwonek', c, [[0.001, 0.046], [0.009, 0.043], [0.01, 0.034]], ciemny, 8, 0.35));
    add(F.metal, rurka([c.clone().add(V(0.045, -0.012, -0.01)), c.clone().add(V(0.078, -0.008, 0.012)), c.clone().add(V(0.094, 0.012, 0.022))], v => 0.006 + 0.005 * smooth(0.7, 1, v), one('dzwonek'), { segs: 4, sides: 5, ...ciemny }));
  }
  { // klucz od piwnicy z blaszką
    const c = wire('klucz', 0.05), zel = plain(lin('#6d6154'), 0.75), ring = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return c.clone().add(V(Math.sin(a) * 0.03, -0.028 + Math.cos(a) * 0.03, 0)); }); add(F.metal, rurka(ring, () => 0.0075, one('klucz'), { segs: 14, sides: 5, ...zel }), rurka([c.clone().add(V(0, -0.056, 0)), c.clone().add(V(0, -0.12, 0)), c.clone().add(V(0, -0.2, 0))], v => (v < 0.12 ? 0.0125 : 0.0085), one('klucz'), { segs: 8, sides: 6, ...zel }));
    for (const [y, L] of [[-0.162, 0.034], [-0.185, 0.042]] as const) add(F.metal, rurka([c.clone().add(V(0, y, 0)), c.clone().add(V(L, y, 0))], () => 0.0085, one('klucz'), { segs: 2, sides: 4, ...zel })); const bl = lin('#8d8b7c'), t0 = c.clone().add(V(-0.034, -0.03, 0.008)); add(F.metal, { nu: 8, nv: 2, bones: one('klucz'), ...plain(bl, 0.7), at: (u, v) => { const a = -u * Math.PI * 2; return V(Math.cos(a) * 0.027 * v, -0.036 + Math.sin(a) * 0.036 * v, 0.004 * (1 - v)).add(t0); } });
  }
  { // lusterko: jedyne, czego się boi
    const c = wire('lustro', 0.03).add(V(0, -0.075, 0.004)), ram = plain(lin('#6b5a4e'), 0.7), ring = Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return c.clone().add(V(Math.sin(a) * 0.058, Math.cos(a) * 0.072, 0)); }); add(F.metal, rurka(ring, () => 0.0088, one('lustro'), { segs: 20, sides: 5, ...ram }));
    add(F.szklo, { nu: 14, nv: 2, bones: one('lustro'), col: (_u, v) => lin2(lin('#c3d3dd'), lin('#6c8494'), v), aux: () => [1, 0.03, 1, 0], at: (u, v) => { const a = -u * Math.PI * 2; return V(Math.cos(a) * 0.056 * v, Math.sin(a) * 0.07 * v, 0.004).add(c); } }); add(F.metal, { nu: 14, nv: 1, bones: one('lustro'), ...ram, at: (u, v) => { const a = u * Math.PI * 2; return V(Math.cos(a) * 0.057 * v, Math.sin(a) * 0.071 * v, -0.005).add(c); } });
  }
  // błony: między palcami i od palca do boku
  const ciemna = lin('#2b2430'), jasna = lin('#6a4c62');
  for (const [n, s] of [['L', 1], ['P', -1]] as const) for (let i = 0; i < 3; i++) {
    const wr = W(WING[2], s), el = W(WING[1], s), sh = W(WING[0], s), bok = V(s * 0.2, 0.84, -0.14), line = (q: number, v: number) => (q < 3 ? wr.clone().lerp(W(PALCE[q], s), v).add(V(0, 0.03 * Math.sin(Math.PI * v), 0)) : v < 0.35 ? wr.clone().lerp(el, v / 0.35) : v < 0.7 ? el.clone().lerp(sh, (v - 0.35) / 0.35) : sh.clone().lerp(bok, (v - 0.7) / 0.3)), who = (q: number, v: number): [string, number][] => (q < 3 ? [[`pal${n}${q}`, 1]] : v < 0.35 ? [[`wing2${n}`, 1]] : v < 0.7 ? [[`wing1${n}`, 1]] : [['chest', smooth(0.7, 1, v)], [`wing1${n}`, 1 - smooth(0.7, 1, v)]]);
    const sag = (u: number, v: number) => v * (1 - 0.16 * Math.sin(Math.PI * u)); add(F.blona, { nu: 6, nv: 7, at: (u, v) => line(i, sag(u, v)).lerp(line(i + 1, sag(u, v)), u).add(V(0, 0, -0.045 * Math.sin(Math.PI * u) * v)), bones: (u, v) => [...who(i, sag(u, v)).map(([b, k]) => [b, k * (1 - u)] as [string, number]), ...who(i + 1, sag(u, v)).map(([b, k]) => [b, k * u] as [string, number])], col: (u, v) => lin2(ciemna, jasna, 0.2 + 0.8 * v * Math.sin(Math.PI * u)), aux: (_u, v) => [0.5 + 0.5 * v, 0.04, 0.55, 0.15 * v], flap: (u, v) => 0.5 * Math.sin(Math.PI * u) * v });
  }
  // ogon koguta przyklejony do ogona węża
  const z0 = WAZ.z - WAZ.L + 0.16, sierp = lin('#1b2422'), rdza = lin('#5a5447'), y0 = HIPS[1];
  for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.34, L = 0.62 - 0.05 * Math.abs(i - 2.5) + (i % 2) * 0.09, w = 0.026 + 0.006 * (i % 3), sp = (v: number) => V(Math.sin(a) * (0.03 + 0.24 * v ** 1.3), y0 + 0.02 + 0.3 * v - 0.34 * v ** 2.6 + 0.05 * Math.cos(a * 2) * v, z0 - L * v ** 0.92); add(F.pioro, { nu: 2, nv: 8, at: (u, v) => { const p = sp(v), e = V(Math.cos(a), 0.55 * (i % 2 ? 1 : -1), 0).normalize(); return p.addScaledVector(e, (u - 0.5) * 2 * w * (0.35 + 0.95 * Math.sin(Math.PI * Math.min(1, v * 0.86 + 0.1)))).add(V(0, u === 0.5 ? 0.008 : 0, 0)); }, bones: (_u, v) => [[`w${WAZ.n - 1}`, smooth(-0.1, 0.4, v)], [`w${WAZ.n - 2}`, 1 - smooth(-0.1, 0.4, v)]], col: (_u, v) => lin2(sierp, rdza, v * v), aux: (_u, v) => [0.5 + 0.5 * v, 0, 0.7, 0.35 * v * v], flap: (_u, v) => 0.6 * v }); }
  const mesh = plachta(d, list, m), pc = mesh.geometry.attributes.piece, sl = new Float32Array(pc.count); for (let i = 0; i < pc.count; i++) sl[i] = slots[pc.getX(i)]; mesh.geometry.setAttribute('slot', new BufferAttribute(sl, 1)); return mesh;
}

/** Spojrzenie: przy otwartym oku płyną z niego ciężkie pierścienie i jadowita łuna. oK: otwarcie 0..1, oB: siła rzutu. */
export interface Lypnij { oK: IUniform<number>; oB: IUniform<number> }
export function lypie(d: DemonRig, s: 1 | -1): Lypnij {
  const u: Lypnij = { oK: { value: 0 }, oB: { value: 0 } }, head = d.rig.bones.head, r = restAt(d)('head'), e = W(EYE, s).sub(r), m = toFx(new Mesh(new PlaneGeometry(1, 1), fxMat({ uniforms: { ...(u as unknown as Record<string, IUniform>), sShow: d.g.sShow, sFlux: d.g.sFlux as IUniform, sFlux2: d.g.sFlux2 as IUniform },
    vert: 'uniform float oK, oB; varying vec2 q; void main(){ float z = 1.1 + 1.5*oB; q = position.xy*z; vec4 mv = modelViewMatrix*vec4(0., 0., 0., 1.); mv.xyz += normalize(-mv.xyz)*.14; mv.xy += q; gl_Position = projectionMatrix*mv; }',
    frag: /* glsl */`varying vec2 q; uniform float oK, oB, sShow; uniform vec3 sFlux, sFlux2; void main(){ if (oK < .01) discard; float r = length(q), an = atan(q.y, q.x), R = .55 + .75*oB; if (r > R) discard; float n = l_noise(vec3(q*3.4, fClock*.5)) - .5, x = r + n*.12*smoothstep(.05,.4,r);
      float fall = pow(1. - r/R, 1.7), ring = pow(.5 + .5*sin(x*46. - fClock*8.5), 5.)*smoothstep(.17, .36, r), wisp = l_noise(vec3(q.x*5., q.y*5. + fClock*.8, 4.)); float slit = exp(-pow(abs(q.y)/(.012 + .05*oK), 1.5) - r*r*34.); float core = .010/(r*r + .012);
      float a = (ring*(.18 + .3*oB)*(.35 + .9*wisp) + core*(.06 + .03*oB)*smoothstep(.02,.1,r) + slit*.35*(1. - .6*oK) + .05*wisp*oB) * fall * oK * sShow * l_soft(.35); if (a < .003) discard; gl_FragColor = vec4(mix(sFlux, sFlux2, clamp(ring*.35 + core*.04, 0., .7))*a, a*.18); }` })));
  m.position.copy(e); m.frustumCulled = false; m.renderOrder = 6; head.add(m); return u;
}
