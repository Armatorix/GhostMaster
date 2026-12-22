import { Bone, BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, Euler, ExtrudeGeometry, FrontSide, LatheGeometry, Matrix3, Matrix4, Quaternion, Shape, ShapeGeometry, Skeleton, SkinnedMesh, Sphere, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, Vector4, type IUniform } from 'three';
import { mat, type Cell } from '../cell.ts';
import { Kit, type Surf } from '../kit.ts';
import type { PropRig } from './index.ts';

/** Warsztat stolarza: Kit, w którym cały mebel jest jedną siatką z kośćmi. Ruchome części nie kosztują wywołań, a słoje, łuszcząca się farba i splot tkaniny powstają w shaderze. */

/** Powierzchnie z Kit i nasze: paint = farba łuszcząca się do drewna, decal = malunek z ubytkami, paper, void = czerń wnętrza z poświatą opętania, cien = miękki cień pod meblem (krycie do 0.55), z którego w opętaniu świeci, duch = świeci tylko opętane, leaf, lace = koronka, krata i pasy = tkaniny we wzór, ziemia = spękana glina, w szczelinach żarzy się flux. */
export type Look = Surf | 'paint' | 'decal' | 'paper' | 'void' | 'cien' | 'duch' | 'leaf' | 'lace' | 'krata' | 'pasy' | 'ziemia';
type V3 = [number, number, number];
export interface Opt {
  /** Obrót w stopniach. */ rot?: V3; surf?: Look; round?: number; scale?: V3; vary?: number;
  /** Moc świecenia (glow, duch) albo zużycie farby 0..1 (paint, decal). */ p?: number;
  /** Kierunek słojów, domyślnie najdłuższy bok. */ grain?: 0 | 1 | 2; rough?: number;
  /** [powiew, oddech] w metrach: jak mocno wierzchołek buja się na wietrze i unosi od oddechu. */ wave?: [number, number] | ((x: number, y: number, z: number) => [number, number]);
  /** Rozmiar tkaniny w metrach, gdy wzór ma iść za fałdami. */ uv?: [number, number]; two?: boolean; /** Ziarno mrugania świateł. */ tag?: number;
  sides?: number; open?: boolean; arc?: number; segs?: number; holes?: [number, number][][];
}
/** [chropowatość, metal, numer w shaderze, worek: 0 zwykły, 1 dwustronny, 2 przezroczysty] */
const LOOK: Record<Look, [number, number, number, 0 | 1 | 2]> = { matte: [0.9, 0, 0, 0], wood: [0.62, 0, 1, 0], cloth: [1, 0, 2, 0], gloss: [0.2, 0, 0, 0], metal: [0.36, 0.55, 8, 0], glass: [0.05, 0, 12, 2], glow: [2.5, 0, 7, 0], paint: [0.55, 0.4, 3, 0], decal: [0.6, 0.35, 4, 0], paper: [0.95, 0, 5, 0], void: [1, 0, 6, 0], cien: [1, 0, 16, 2], duch: [1, 0, 9, 0], leaf: [0.55, 0, 10, 1], lace: [1, 0, 11, 2], krata: [1, 0, 13, 0], pasy: [1, 0, 14, 0], ziemia: [1, 0, 15, 0] };

const VERT_PARS = /* glsl */`attribute vec4 aS; attribute vec3 aG, aH; attribute vec2 aW; varying vec4 vS; varying vec3 vG, vH, vB; uniform vec4 uH, uLump;`;
const VERT = /* glsl */`vS = aS; vG = aG; vH = aH; vB = position;
  if (aW.x != 0.) { float q = lTime*1.15 + position.x*2.1 + position.y*1.4 + position.z*1.7; transformed += aW.x * (1. + uH.z*3.) * vec3(.3*sin(q*1.3 + 2.), .12*sin(q*1.9), sin(q) + .45*sin(q*2.3 + position.x*6.) + 1.35*smoothstep(0., .6, uH.z)); }
  if (aW.y != 0.) { vec3 l_d = position - uLump.xyz; transformed += objectNormal * aW.y * (uH.w * (.75 + .25*sin(position.x*6. + position.z*5. + lTime*1.7)) + uLump.w * exp(-dot(l_d, l_d)*26.)); }`;
const FRAG_PARS = /* glsl */`varying vec4 vS; varying vec3 vG, vH, vB; uniform vec4 uH; uniform vec3 uFx;
vec3 m_bump(vec3 n, float h){ vec3 p = -vViewPosition, sx = dFdx(p), sy = dFdy(p), r1 = cross(sy, n), r2 = cross(n, sx); float d = dot(sx, r1); return normalize(abs(d)*n - sign(d)*(dFdx(h)*r1 + dFdy(h)*r2)); }`;
const FRAG_COLOR = /* glsl */`
  int mK = int(vS.z + .5); float mR = vS.x, mM = vS.y, mZ = 0.; vec3 mE = vec3(0.); vec3 mq = vG + vS.w*37.; float mPx = length(fwidth(vG)), mN = 1. - smoothstep(.003, .016, mPx), mW = 1. - smoothstep(.0005, .0014, mPx);
  vec3 mD = vH - abs(vG); float mEd = max(min(mD.x, mD.y), min(max(mD.x, mD.y), mD.z));
  if (mK == 1 || mK == 3 || mK == 4) {
    float r = l_noise(vec3(mq.x*1.2, mq.y*19., mq.z*19.)), f = l_noise(vec3(mq.x*5., mq.yz*95.)), b = l_noise(mq*vec3(3., 8., 8.)), w = smoothstep(.024, .003, mEd + .03*(b - .3));
    if (mK == 1) { float cr = smoothstep(.04, 0., abs(l_noise(vec3(mq.x*.7, mq.yz*11.) + 3.) - .5)) * smoothstep(.45, .7, b); diffuseColor.rgb *= (.52 + .86*r) * (1. - .3*mN*(1.-f)) * (1. - .75*cr*mN); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*1.75 + vec3(.018,.012,.007), w*.6); mZ = r*.0025 + (f*.0011 - cr*.003)*mN; mR = mix(mR, .85, .4*r); }
    else { float n = l_fbm(vec3(mq.x*2.4, mq.yz*5.5)) + .3*w + .16*(f - .5), th = mix(.92, .5, vS.y), c = smoothstep(th, th + .018, n);
      if (mK == 4) { if (c > .5) discard; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.33))), .22) * (.7 + .5*b); }
      else { float cq = smoothstep(.07, 0., abs(l_noise(vec3(mq.x*34., mq.yz*62.)) - .5)) * mN * smoothstep(.4, .7, b); diffuseColor.rgb = mix(diffuseColor.rgb*(.78 + .38*r)*(1. - .35*cq), vec3(.15,.095,.055)*(.45 + 1.1*r), c); diffuseColor.rgb *= 1. - .5*smoothstep(th - .05, th, n)*(1.-c); mZ = (1.-c)*.0022 + cq*-.0006; mR = mix(mR, .92, c); } mM = 0.; }
  } else if (mK == 2 || mK == 13 || mK == 14) {
    if (mK == 13) { vec2 g = smoothstep(.46, .54, abs(fract(vG.xy*7.) - .5)*2.); diffuseColor.rgb = mix(vec3(.5,.45,.36), diffuseColor.rgb, .12 + .44*g.x + .44*g.y); }
    if (mK == 14) { float s = fract(vG.x*8.5), g = smoothstep(.1,.14,s) - smoothstep(.36,.4,s) + smoothstep(.44,.46,s) - smoothstep(.5,.52,s); diffuseColor.rgb = mix(vec3(.46,.42,.34), diffuseColor.rgb, g); }
    float lo = l_noise(vB*6.), st = l_fbm(vB*2.7 + vS.w*9.), wv = sin(vG.x*1700.)*sin((vG.y + vG.z)*1700.)*mW; diffuseColor.rgb *= (.72 + .45*lo) * (1. + .2*wv); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.66,.52,.34), smoothstep(.5, .78, st)*.7); mZ = wv*.0003 + lo*.006;
  } else if (mK == 5) { float e = smoothstep(.05, 0., mEd), pg = sin(vG.z*1500.)*mN*step(vH.z, 5.); diffuseColor.rgb *= (.85 + .25*l_noise(mq*9.)) * (1. - .16*pg); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.7,.52,.3), .7*e);
  } else if (mK == 6) { vec3 p = vec3(vB.xy*2.6 + vec2(0., -lTime*.28), vB.z*2.6 + vS.w*9.); float f = l_fbm(p + 1.3*l_noise(p*1.6 + lTime*.2)); diffuseColor.rgb = vec3(.0035,.003,.004); mE = uFx * (uH.x*.4 + uH.y*.5) * pow(f*1.38, 6.) * smoothstep(0., min(.16, .9*(vH.x + vH.y + vH.z - max(vH.x, max(vH.y, vH.z)) - min(vH.x, min(vH.y, vH.z)))), mEd);
  } else if (mK == 7) { float on = l_hash(vec3(floor(vS.w*997.), floor(lTime*7. + vS.w*5.), 3.)); mE = diffuseColor.rgb * mix(vS.x, on > .55 ? max(vS.x*1.5, 1.6) : .02, clamp(uH.x*.3*step(.8, vS.w)*step(.8, l_noise(vec3(lTime*2.6, vS.w*40., 1.)) + .25) + uH.y, 0., 1.)); diffuseColor.rgb *= .25; mR = .5; mM = 0.;
  } else if (mK == 8) { float r = smoothstep(.5, .74, l_fbm(mq*9.) + .22*l_noise(mq*55.) - .1)*mix(1., .35, smoothstep(.03, .16, diffuseColor.r - diffuseColor.b)), w = smoothstep(.012, .002, mEd); diffuseColor.rgb = mix(diffuseColor.rgb*(1. + .8*w), vec3(.12,.055,.028), r*.8); mR = mix(mR + .25*l_noise(mq*30.), .95, r); mM *= 1. - .8*r; mZ = r*.0015*mN;
  } else if (mK == 9) { mE = uFx * vS.x * (uH.x*.75 + uH.y*2.) * (.55 + .6*l_noise(vec3(vB.xy*9., lTime*2.3))) * (1. - .75*smoothstep(.015, .075, abs(vG.x))); mR = .4;
  } else if (mK == 10) { float n = l_noise(mq*22.); diffuseColor.rgb *= .6 + .7*n; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2,.13,.05), smoothstep(.62, .85, l_noise(vB*7.)));
  } else if (mK == 11) { vec2 c = vG.xy/.17, i = floor(c), q = fract(c) - .5; float r = length(q), a = atan(q.y, q.x), ro = smoothstep(.03, 0., r - .2 - .13*abs(cos(a*3. + i.x))) * smoothstep(.05, .08, r), ne = smoothstep(.2, .34, length(fract(vG.xy*88.) - .5)); float hem = smoothstep(.05, .035, vG.y - .018*abs(sin(vG.x*42.)));
    diffuseColor.a = clamp(mix(.4, .16 + .6*ne, mN) + ro*.4 + hem*.35, 0., .93); if (vG.y < .016*abs(sin(vG.x*42.))) discard; diffuseColor.rgb *= .8 + .3*l_noise(vB*5.);
  } else if (mK == 12) { float d = l_fbm(vB*3.4 + 5.); diffuseColor.rgb = mix(vec3(.012,.018,.02), vec3(.16,.17,.15), smoothstep(.45, .8, d)*.55); diffuseColor.a = .1 + .3*smoothstep(.45, .85, d); }
  else if (mK == 15) { vec2 g = vB.xz*8.5 + .7*vec2(l_noise(vB*7.), l_noise(vB*7. + 9.)), i = floor(g), q = fract(g); float a = 9., b = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)); float d = length(o + vec2(l_hash(vec3(i + o, 1.)), l_hash(vec3(i + o, 7.)))*.8 + .1 - q); if (d < a) { b = a; a = d; } else b = min(b, d); }
    float cr = smoothstep(.13, .02, b - a + .1*l_noise(vB*30.)); diffuseColor.rgb *= (.55 + .8*l_noise(vB*13.)) * (1. - .8*cr); mE = uFx * cr * (uH.x*.55 + uH.y*2.2) * smoothstep(.3, .8, l_noise(vB*4. + vec3(0., 0., lTime*.5))); mZ = -cr*.012 + .006*l_noise(vB*40.)*mN; }
  else if (mK == 16) { float hm = vH.x + vH.y + vH.z - max(vH.x, max(vH.y, vH.z)) - min(vH.x, min(vH.y, vH.z)), e = smoothstep(0., min(.42, .95*hm), mEd), f = l_fbm(vec3(vB.xy*2.6 + vec2(0., -lTime*.28), vB.z*2.6 + vS.w*9.) + 1.3*l_noise(vB*4. + lTime*.2)), g = pow(f*1.38, 6.); diffuseColor.rgb = vec3(.006,.005,.006); diffuseColor.a = e*min(.95, .55 + .4*max(uH.x, uH.y)*min(1., g)); mE = uFx * (uH.x*.45 + uH.y*.6) * g; }
  else { diffuseColor.rgb *= .84 + .3*l_noise(mq*7.); }
`;
const FRAG_EMIT = /* glsl */`
  { float mF = 1. - abs(dot(normalize(vViewPosition), normal)); roughnessFactor = mix(roughnessFactor, mR, 1. - l_fr*.7); roughnessFactor = clamp(roughnessFactor, .05, 1.); metalnessFactor = mM; if (mZ != 0.) normal = m_bump(normal, mZ);
    if (mK == 2 || mK == 13 || mK == 14 || mK == 11) diffuseColor.rgb *= 1. + 1.1*mF*mF*mF; if (mK == 12) diffuseColor.a += .5*pow(mF, 3.); totalEmissiveRadiance += mE; }`;

/** Prostopadłościan ze ściętymi krawędziami. Normalne ścian na narożach dają gładki, zaokrąglony połysk za 44 trójkąty. */
function chamfer(w: number, h: number, d: number, r: number) {
  const p: number[] = [], n: number[] = [], ix: number[] = [], H = [w / 2, h / 2, d / 2], id = (ax: number, s: number[]) => ax * 8 + (s[0] > 0 ? 1 : 0) + (s[1] > 0 ? 2 : 0) + (s[2] > 0 ? 4 : 0);
  for (let ax = 0; ax < 3; ax++) for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const s = i >> j & 1 ? 1 : -1; p.push(s * (H[j] - (j === ax ? 0 : r))); n.push(j === ax ? s : 0); }
  const tri = (a: number, b: number, c: number) => { const P = (i: number, j: number) => p[i * 3 + j], u = [0, 1, 2].map(j => P(b, j) - P(a, j)), v = [0, 1, 2].map(j => P(c, j) - P(a, j)), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; ix.push(a, ...(x[0] * P(a, 0) + x[1] * P(a, 1) + x[2] * P(a, 2) > 0 ? [b, c] : [c, b])); };
  const S2 = [-1, 1]; for (let ax = 0; ax < 3; ax++) { const u = (ax + 1) % 3, v = (ax + 2) % 3, at = (a: number, sa: number, su: number, sv: number) => { const s = [0, 0, 0]; s[ax] = sa; s[u] = su; s[v] = sv; return id(a, s); }; for (const s of S2) { tri(at(ax, s, -1, -1), at(ax, s, 1, -1), at(ax, s, 1, 1)); tri(at(ax, s, -1, -1), at(ax, s, 1, 1), at(ax, s, -1, 1)); for (const q of S2) { tri(at(u, -1, s, q), at(u, 1, s, q), at(v, 1, s, q)); tri(at(u, -1, s, q), at(v, 1, s, q), at(v, -1, s, q)); } } }
  for (const a of S2) for (const b of S2) for (const c of S2) tri(id(0, [a, b, c]), id(1, [a, b, c]), id(2, [a, b, c]));
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3)); g.setIndex(ix); return g;
}

interface Bag { p: number[]; n: number[]; c: number[]; s: number[]; g: number[]; h: number[]; w: number[]; b: number[]; i: number[] }
const RAD = Math.PI / 180, Mx = new Matrix4(), Nx = new Matrix3(), Vp = new Vector3(), Vn = new Vector3(), Qt = new Quaternion(), Eu = new Euler(), Ps = new Vector3(), Sc = new Vector3();

export class Mebel extends Kit {
  /** Kości: części ruchome po nazwie. '' to korpus. */ readonly b: Record<string, Bone> = {};
  readonly u = { uH: { value: new Vector4() }, uLump: { value: new Vector4() }, uFx: { value: new Color('#9cc3d6') } };
  private piv = new Map<string, Vector3>(); private order: string[] = []; private bagi: (Bag | null)[] = [null, null, null]; private at = 0; tris = 0;
  constructor(cell: Cell, seed = 1) { super(cell, seed); this.bone('', [0, 0, 0]); }
  private bone(name: string, p: V3, parent?: string) { const o = new Bone(), q = this.piv.get(parent ?? ''); o.name = name; o.position.set(p[0] - (q?.x ?? 0), p[1] - (q?.y ?? 0), p[2] - (q?.z ?? 0)); this.piv.set(name, new Vector3(...p)); if (name) this.b[parent ?? ''].add(o); this.b[name] = o; this.order.push(name); }
  /** Następne bryły należą do części `name` z osią w `pivot` (współrzędne mebla). `parent`: część, za którą idzie. */
  override part(name = '', pivot: V3 = [0, 0, 0], parent = '') { if (!this.b[name]) this.bone(name, pivot, parent); this.at = this.order.indexOf(name); return this; }
  r(a: number, b: number) { return a + (b - a) * this.rnd(); }
  pick<T>(...a: T[]) { return a[Math.floor(this.rnd() * a.length) % a.length]; }

  override geo(g: BufferGeometry, x: number, y: number, z: number, col: string, o: Opt = {}) {
    const [r0, m0, kind, side] = LOOK[o.surf ?? 'matte'], bi = side === 0 && o.two ? 1 : side, B = (this.bagi[bi] ??= { p: [], n: [], c: [], s: [], g: [], h: [], w: [], b: [], i: [] }), P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, base = B.p.length / 3, r = o.rot ?? [0, 0, 0];
    Mx.compose(Ps.set(x, y, z), Qt.setFromEuler(Eu.set(r[0] * RAD, r[1] * RAD, r[2] * RAD)), Sc.set(...(o.scale ?? [1, 1, 1]))); Nx.getNormalMatrix(Mx); g.computeBoundingBox(); const bb = g.boundingBox!, H = [(bb.max.x - bb.min.x) / 2, (bb.max.y - bb.min.y) / 2, (bb.max.z - bb.min.z) / 2], C = [(bb.max.x + bb.min.x) / 2, (bb.max.y + bb.min.y) / 2, (bb.max.z + bb.min.z) / 2], ax = o.grain ?? (H[0] >= H[1] && H[0] >= H[2] ? 0 : H[1] >= H[2] ? 1 : 2), q1 = (ax + 1) % 3, q2 = (ax + 2) % 3, a1 = H[q1] >= H[q2] ? q1 : q2, a2 = a1 === q1 ? q2 : q1, hard = g.userData.box === true, sh = g.userData.ao as number[] | undefined, cc = new Color(col).multiplyScalar(1 + (this.rnd() - 0.5) * 2 * (o.vary ?? 0.09)), rn = o.tag ?? this.rnd(), glow = kind === 7 || kind === 9, s0 = glow ? o.p ?? r0 : o.rough ?? r0, s1 = kind === 3 || kind === 4 ? o.p ?? m0 : m0;
    for (let i = 0; i < P.count; i++) {
      const q = [P.getX(i), P.getY(i), P.getZ(i)]; Vp.set(q[0], q[1], q[2]).applyMatrix4(Mx); Vn.set(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(Nx).normalize(); B.p.push(Vp.x, Vp.y, Vp.z); B.n.push(Vn.x, Vn.y, Vn.z); const l = sh?.[i] ?? 1; B.c.push(cc.r * l, cc.g * l, cc.b * l); B.s.push(s0, s1, kind, rn); B.b.push(this.at, 0, 0, 0);
      if (o.uv && T) { B.g.push(T.getX(i) * o.uv[0], T.getY(i) * o.uv[1], 0); B.h.push(o.uv[0], o.uv[1], 9); } else { B.g.push(q[ax] - C[ax], q[a1] - C[a1], q[a2] - C[a2]); if (hard) B.h.push(H[ax], H[a1], H[a2]); else B.h.push(9, 9, 9); }
      const w = typeof o.wave === 'function' ? o.wave(Vp.x, Vp.y, Vp.z) : o.wave; B.w.push(w?.[0] ?? 0, w?.[1] ?? 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) B.i.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) B.i.push(base + i); g.dispose(); return this;
  }
  override box(w: number, h: number, d: number, x: number, y: number, z: number, col: string, o: Opt = {}) { const r = Math.min(o.round ?? 0.01, w / 2.2, h / 2.2, d / 2.2), g = r > 0.003 ? chamfer(w, h, d, r) : new BoxGeometry(w, h, d); g.userData.box = true; return this.geo(g, x, y, z, col, o); }
  override cyl(r0: number, r1: number, h: number, x: number, y: number, z: number, col: string, o: Opt = {}) { return this.geo(new CylinderGeometry(r1, r0, h, o.sides ?? 10, 1, o.open ?? false), x, y, z, col, o); }
  override ball(r: number, x: number, y: number, z: number, col: string, o: Opt = {}) { const n = o.sides ?? 8; return this.geo(new SphereGeometry(r, n, Math.max(4, Math.round(n * 0.7))), x, y, z, col, o); }
  override ring(R: number, r: number, x: number, y: number, z: number, col: string, o: Opt = {}) { return this.geo(new TorusGeometry(R, r, 5, o.segs ?? 14, o.arc ?? 6.2832), x, y, z, col, o); }
  override lathe(pts: [number, number][], x: number, y: number, z: number, col: string, o: Opt = {}) { return this.geo(new LatheGeometry(pts.map(p => new Vector2(Math.max(p[0], 0.0005), p[1])), o.sides ?? 10, 0, o.arc ?? 6.28319), x, y, z, col, o); }
  override tube(pts: V3[], r: number, col: string, o: Opt = {}) { return this.geo(new TubeGeometry(new CatmullRomCurve3(pts.map(p => new Vector3(...p))), o.segs ?? pts.length * 3, r, o.sides ?? 5), 0, 0, 0, col, o); }
  override slab(pts: [number, number][], d: number, x: number, y: number, z: number, col: string, o: Opt = {}) { const s = new Shape(pts.map(p => new Vector2(p[0], p[1]))); for (const q of o.holes ?? []) s.holes.push(new Shape(q.map(p => new Vector2(p[0], p[1])))); const b = o.round ?? 0.008; return this.geo(new ExtrudeGeometry(s, { depth: Math.max(0.001, d - b * 2), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 4 }), x, y, z + b, col, o); }
  /** Płaski wielokąt przodem do widza: malunek, naklejka, łata. */
  flat(pts: [number, number][], x: number, y: number, z: number, col: string, o: Opt = {}) { return this.geo(new ShapeGeometry(new Shape(pts.map(p => new Vector2(p[0], p[1])))), x, y, z, col, { surf: 'decal', ...o }); }
  /** Powierzchnia z funkcji: u i v od 0 do 1. Pościel, firany, worki, ziemia. loop = zszyta w u, flip = na lewą stronę. */
  sheet(nu: number, nv: number, f: (u: number, v: number) => V3, col: string, o: Opt & { loop?: boolean; flip?: boolean; /** Cień w fałdach: mnożnik barwy 0..1. */ ao?: (u: number, v: number) => number } = {}) {
    const p: number[] = [], t: number[] = [], ix: number[] = [], sh: number[] = [], W = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...f(i / nu, j / nv)); t.push(i / nu, j / nv); sh.push(o.ao?.(i / nu, j / nv) ?? 1); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if (o.flip) ix.push(a, c, b, b, c, d); else ix.push(a, b, c, b, d, c); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(t), 2)); g.setIndex(ix); g.computeVertexNormals(); g.userData.ao = sh;
    if (o.loop) { const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * W, b = a + nu; Vn.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, Vn.x, Vn.y, Vn.z); n.setXYZ(b, Vn.x, Vn.y, Vn.z); } } return this.geo(g, 0, 0, 0, col, o);
  }
  /** Poduszka, worek, siedzisko: elipsoida ściśnięta do pudełka. e: 1 = jajko, 0.3 = prawie kostka. lump = nierówności w m. */
  blob(w: number, h: number, d: number, x: number, y: number, z: number, col: string, o: Opt & { e?: number; lump?: number; nu?: number; nv?: number } = {}) {
    const e = o.e ?? 0.5, q = this.r(0, 9), L = o.lump ?? 0, pw = (v: number) => Math.sign(v) * Math.abs(v) ** e; return this.geo(ballGrid(o.nu ?? 12, o.nv ?? 8, (a, b) => { const X = pw(Math.cos(b)) * pw(Math.cos(a)), Y = pw(Math.sin(b)), Z = pw(Math.cos(b)) * pw(Math.sin(a)), l = 1 + L * (Math.sin(X * 5 + q) * Math.cos(Z * 4 + q * 2) + 0.6 * Math.sin(Y * 7 + q * 3 + X * 3)); return [X * w / 2 * l, Y * h / 2 * l, Z * d / 2 * l]; }), x, y, z, col, { surf: 'cloth', ...o });
  }
  /** Kwiatowy płatek albo liść jako malunek: długość, szerokość, kąt w stopniach. */
  petal(l: number, w: number, ang: number, x: number, y: number, z: number, col: string, o: Opt = {}) { return this.flat([[0, 0], [w * 0.36, l * 0.25], [w * 0.5, l * 0.55], [w * 0.28, l * 0.85], [0, l], [-w * 0.28, l * 0.85], [-w * 0.5, l * 0.55], [-w * 0.36, l * 0.25]], x, y, z, col, { ...o, rot: [0, 0, ang] }); }

  override build() {
    const root = this.b['']; this.obj.add(root); this.obj.updateMatrixWorld(true); const bones = this.order.map(n => this.b[n]), sk = new Skeleton(bones), all = new Sphere(new Vector3(0, 1.1, 0.4), 4), uniforms: Record<string, IUniform> = this.u;
    this.bagi.forEach((B, i) => { if (!B) return; const g = new BufferGeometry(), f = (n: string, a: number[], s: number) => g.setAttribute(n, new BufferAttribute(new Float32Array(a), s)); f('position', B.p, 3); f('normal', B.n, 3); f('color', B.c, 3); f('aS', B.s, 4); f('aG', B.g, 3); f('aH', B.h, 3); f('aW', B.w, 2); g.setAttribute('skinIndex', new BufferAttribute(new Uint8Array(B.b), 4)); const w = new Uint8Array(B.b.length); for (let q = 0; q < w.length; q += 4) w[q] = 255; g.setAttribute('skinWeight', new BufferAttribute(w, 4, true)); g.setIndex(B.i); this.tris += B.i.length / 3;
      const m = new SkinnedMesh(g, mat(this.cell, { rough: 0.7, metal: 0.01, grime: 0.55, vertexColors: true, side: i ? DoubleSide : FrontSide, ...(i === 2 ? { opacity: 0.99 } : {}), extra: { key: 'mebel', uniforms, vertPars: VERT_PARS, vert: VERT, fragPars: FRAG_PARS, fragColor: FRAG_COLOR, fragEmit: FRAG_EMIT } })); m.bind(sk); m.boundingSphere = all; m.castShadow = i < 2; m.receiveShadow = true; this.obj.add(m); });
    return this.obj;
  }
  /** Zamyka mebel: składa siatkę i podpina ruch. `make` szykuje sprężyny i oddaje funkcję klatki. `live` = mebel rusza się też w spoczynku (zegar, firany). */
  rig(depth: number, make: (m: Ruch) => () => void, o: { rest?: { y: number; z: number }; live?: boolean } = {}): PropRig {
    this.build(); const m = new Ruch(this.r(0, 50)), move = make(m), { uH, uFx } = this.u, pA = this.cell.u.lPulAc.value, pB = this.cell.u.lPulBc.value; let asleep = false; const go = () => { m.wind = m.k * 0.6 + m.c; m.breath = 0; move(); uH.value.set(m.k, m.c, m.wind, m.breath); };
    go(); return { obj: this.obj, depth, rest: o.rest, haunt: (t, k, c) => { m.step(t, k, c); const idle = m.k < 1e-3 && m.c < 1e-3; if (idle && asleep && !o.live) return; asleep = idle && m.still(); const pul = pB.w > pA.w ? pB : pA, top = Math.max(pul.x, pul.y, pul.z); if (pul.w > 0.02 && top > 0.01) { const f = uFx.value; f.r += (pul.x / top - f.r) * 0.12; f.g += (pul.y / top - f.g) * 0.12; f.b += (pul.z / top - f.b) * 0.12; } go(); } };
  }
}
function ballGrid(nu: number, nv: number, f: (a: number, b: number) => V3) {
  const p: number[] = [], ix: number[] = [], W = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...f((i / nu) * 2 * Math.PI, (j / nv - 0.5) * Math.PI));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if (j) ix.push(a, c, b); if (j < nv - 1) ix.push(b, c, d); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); g.computeVertexNormals(); const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * W, b = a + nu; Vn.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, Vn.x, Vn.y, Vn.z); n.setXYZ(b, Vn.x, Vn.y, Vn.z); } for (let i = 0; i <= nu; i++) { n.setXYZ(i, 0, -1, 0); n.setXYZ(nv * W + i, 0, 1, 0); } return g;
}

const hash1 = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
/** Gładki szum -1..1 w czasie: niespokojne ruchy, które się nie powtarzają. */
export const nz = (x: number) => { const i = Math.floor(x), f = x - i, a = hash1(i), b = hash1(i + 1); return (a + (b - a) * f * f * (3 - 2 * f)) * 2 - 1; };
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/** Gładki próg. */
export const sm = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
/** Sprężyna: część dogania cel i przelatuje za niego. Z `stop` odbija się od zera jak drzwi od futryny. */
export class Spr {
  x = 0; v = 0; private k: number; private d: number; private stop: boolean; constructor(k = 180, d = 12, stop = false) { this.k = k; this.d = d; this.stop = stop; }
  to(g: number, dt: number) { for (let i = 0; i < 2; i++) { this.v += ((g - this.x) * this.k - this.v * this.d) * dt / 2; this.x += this.v * dt / 2; if (this.stop && this.x < 0) { this.x *= -0.4; this.v = Math.abs(this.v) * 0.35; } } return this.x; }
}
/** Stan opętania wygładzony w czasie. Moc i szarpnięcie przychodzą skokiem, a mebel ma masę. */
export class Ruch {
  /** Czas w s, krok, opętanie i moc 0..1. */ t = 0; dt = 0; k = 0; c = 0; wind = 0; breath = 0;
  /** Faza wirowania: rośnie, póki działa moc, i zeruje się po niej. Kąt = fi * tempo * c, więc obrót rusza i wraca gładko. */ fi = 0; /** Losowe przesunięcie w czasie: dwa takie same meble nie ruszają się równo. */ readonly o: number; /** Moc po pierwszym wygładzeniu. Drugie daje rozbieg, więc nic nie teleportuje się w jednej klatce. */ private ped = 0; private s: Spr[] = [];
  constructor(o: number) { this.o = o; }
  spr(k?: number, d?: number, stop?: boolean) { const s = new Spr(k, d, stop); this.s.push(s); return s; }
  still() { return this.s.every(s => Math.abs(s.x) + Math.abs(s.v) < 2e-3); }
  step(t: number, k: number, c: number) { this.dt = this.t ? clamp(t - this.t, 0, 0.05) : 0; this.t = t; this.k += (k - this.k) * (1 - Math.exp(-6 * this.dt)); this.ped += (c - this.ped) * (1 - Math.exp(-(c > this.ped ? 15 : 9) * this.dt)); this.c += (this.ped - this.c) * (1 - Math.exp(-(this.ped > this.c ? 9 : 12) * this.dt)); this.fi = this.c < 2e-3 ? 0 : this.fi + this.dt * Math.min(1, this.c * 2); }
  /** Szum -1..1: f = tempo, s = numer toru. */ n(f: number, s = 0) { return nz(this.t * f + this.o + s * 17.3); }
  /** Fala -1..1. */ w(f: number, s = 0) { return Math.sin(this.t * f + this.o + s * 2.1); }
}
