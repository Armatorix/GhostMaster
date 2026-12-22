import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Euler, Group, LatheGeometry, Matrix4, Mesh, Quaternion, Shape, Skeleton, SkinnedMesh, Bone, Sphere, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, Vector4, type Object3D } from 'three';
import { mat } from '../cell.ts';
import { Kit, type Put, type Surf } from '../kit.ts';
import type { PropRig } from './index.ts';

type P3 = [number, number, number];
type P2 = [number, number];

/** Tworzywa: numer w shaderze, chropowatość, metaliczność. */
const TW = {
  gladkie: [0, 0.86, 0], drewno: [1, 0.72, 0], emalia: [2, 0.22, 0], zelazo: [3, 0.5, 0.75], mosiadz: [4, 0.34, 0.85], kafel: [5, 0.2, 0], kamien: [6, 0.93, 0], plastik: [7, 0.5, 0],
  tkanina: [8, 0.98, 0], wegiel: [9, 0.95, 0], wosk: [10, 0.42, 0], papier: [11, 0.95, 0], koronka: [12, 0.98, 0], cegla: [13, 0.95, 0], lakier: [14, 0.28, 0], chrom: [15, 0.16, 1], kratka: [16, 0.98, 0],
} as const satisfies Record<string, readonly [number, number, number]>;
export type Tworzywo = keyof typeof TW;
const Z_SURF: Record<Surf, Tworzywo> = { matte: 'gladkie', wood: 'drewno', cloth: 'tkanina', gloss: 'emalia', metal: 'zelazo', glass: 'gladkie', glow: 'gladkie' };

export interface Dot extends Put {
  tw?: Tworzywo; rough?: number; metal?: number;
  /** Kanał świecenia 1..8: jasność ustawia `lampka(kanal, moc)` w ruchu. */ kanal?: number;
  /** Widać też od środka (firanki, misy bez grubości). */ obie?: boolean;
  /** Ugięcie bryły przed ustawieniem (współrzędne lokalne). */ gnij?: (v: Vector3) => void;
  /** Krzywizna starego drewna: losowe przesunięcie rogów pudełka w m. */ krzywo?: number;
}

/** Wypukłości z wysokości i udawane odbicie pokoju: wspólne dla mebli, wody i ekranów. */
export const ODBICIA = /* glsl */`
vec3 m_bump(vec3 n, float h, float s){ vec3 q = -vViewPosition, dx = dFdx(q), dy = dFdy(q), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1); vec3 g = sign(det) * (dFdx(h)*r1 + dFdy(h)*r2); return normalize(abs(det)*n - s*g); }
/* udawane odbicie pokoju: ciepły sufit z lampą, zimny przód */
vec3 m_env(vec3 r, float ro){ float L = lLampA.w/13.; float s = pow(max(0., dot(r, normalize(lLampA.xyz - vLw))), mix(70., 5., ro)); return lLampC * L * (.03 + .13*smoothstep(-.1, .9, r.y) + 1.1*s*(1.-ro)) + lAmb*(.35 + .9*smoothstep(-.1, .9, r.z)); }
`;
const PARS = /* glsl */`
varying vec4 vM, vL; varying float vGl; uniform vec3 uMot, uLitC; uniform vec4 uLit; uniform float uDol, uZar, uZal;
float m_r, m_m, m_h, m_f; vec3 m_e;
${ODBICIA}`;
const BARWA = /* glsl */`{ int md = int(vM.z + .5); vec3 q = vL.xyz, p = q + vL.w*vec3(7.3,3.1,5.7), c = diffuseColor.rgb; m_r = vM.x; m_m = vM.y; m_h = 0.; m_e = vec3(0.);
  m_f = 1. - smoothstep(.003, .016, length(fwidth(vLw))); float n1 = l_noise(p*5.), n2 = l_noise(p*21.), n3 = mix(.5, l_noise(p*64.), m_f), up = smoothstep(.55, .95, vLn.y);
  if (md == 1) { float w = l_noise(vec3(p.x*.9, p.yz*4.)), g = l_noise(vec3(p.x*2.2, p.yz*34.)), s = .5 + .5*sin((p.y + p.z)*46. + w*13.), f = mix(.5, g, .35 + .65*m_f), cr = smoothstep(.09, .0, abs(l_noise(vec3(p.x*.7, p.yz*11.)) - .5)) * smoothstep(.45, .75, n1);
    c *= .6 + .5*f + .2*s*w; c *= 1. - .62*cr; m_h = f*.5 - cr*.9; c = mix(c, vec3(dot(c, vec3(.4)))*vec3(.8,.82,.8), .35*n1); }
  else if (md == 2 || md == 14) { float e = md == 2 ? 0. : -.07; float ch = n1*.6 + n2*.3 + n3*.1 + e, chip = smoothstep(.69, .715, ch), halo = smoothstep(.55, .71, ch), st = smoothstep(.5, .9, l_noise(vec3(p.x*11., p.y*1.1, p.z*11.)));
    c *= mix(vec3(1.), vec3(.74,.62,.42), st*.55 + halo*.55); c = mix(c, mix(vec3(.018,.016,.018), vec3(.17,.062,.022), n2), chip); m_r = mix(m_r + st*.12, .9, chip); m_h = -chip*1.1; }
  else if (md == 3) { float ru = smoothstep(.42, .7, n1*.6 + n2*.4); c = mix(c, vec3(.15,.056,.022)*(.5 + n3), ru*.85); m_m *= 1. - ru; m_r = mix(m_r, .96, ru); m_h = ru*n3*.8; }
  else if (md == 4) { float pa = smoothstep(.48, .8, n1*.55 + n2*.45); c = mix(c, vec3(.05,.1,.075), pa*.65); m_m *= 1. - pa*.7; m_r = mix(m_r, .85, pa); }
  else if (md == 5) { vec2 u = q.xy; float r = length(u), a = atan(u.y, u.x), k = fract(vL.w*3.77) > .5 ? .785 : 0.; float ros = smoothstep(.05, -.03, r - .6*(.35 + .65*abs(cos(a*2. + k)))), oko = smoothstep(.04, -.03, r - .15), pier = smoothstep(.045, .0, abs(r - .76)), rog = smoothstep(.05, -.03, length(abs(u) - 1.) - .36), kr = smoothstep(.05, .0, abs(l_noise(p*7.) - .5)) * m_f;
    float w = max(max(ros*(1. - oko), rog*.9), pier*.6) * smoothstep(.12, .45, n2 + .2); c = mix(c, uMot, w*.85); c *= .84 + .3*n1; c *= 1. - .35*kr; m_h = max(ros*(1. - oko), rog*.9)*.36 + oko*.3; m_r += .2*kr + .1*n2; }
  else if (md == 6) { c *= .55 + .55*n1 + .25*n2; m_h = n1*1.4 + n2*.9 + n3*.35; float mch = smoothstep(.45, .75, n1*.5 + l_n*.5 + up*.22 - smoothstep(.1, .9, vLw.y - uDol)*.22); c = mix(c, vec3(.035,.055,.02)*(.6 + n2), mch*.75); }
  else if (md == 7) { c *= mix(vec3(1.), vec3(.95,.8,.55), n1*.5); m_h = n3*.08; m_r += .2*n2; }
  else if (md == 8 || md == 16) { float w = sin(q.x*420.)*sin(q.y*420.)*m_f; if (md == 16) c = mix(c, uMot, .42*step(.5, fract(q.x*7.)) + .42*step(.5, fract(q.y*7.))); c *= .78 + .3*n1 + .1*n2 + .05*w; m_h = w*.06 + n1*.5; }
  else if (md == 9) { float cr = pow(1. - abs(n1*2. - 1.), 5.) + .7*pow(1. - abs(n2*2. - 1.), 7.), od = .55 + .45*l_noise(vec3(p.xy*3., lTime*.9 + vL.w*9.)); c = mix(c, vec3(.24,.23,.22), smoothstep(.55, .85, n2)*up*.8); m_e = (vec3(1.5,.3,.04)*cr*1.5 + vec3(.5,.06,.01)*(1. - vLn.y*.6)*.5) * uZar * od; m_h = n1*2.; }
  else if (md == 10) { c *= .82 + .25*n1; m_e = c * uLitC * uLit.w * (.055 + .1 / (1. + 9.*dot(uLit.xyz - vLw, uLit.xyz - vLw))); }
  else if (md == 11) { float y = (q.y + 1.)*5.; c = mix(c, uMot, .8*step(.5, fract(y)) * step(.36, l_noise(vec3(q.x*11., floor(y)*3., vL.w*9.))) * step(abs(q.x), .78) * step(abs(q.y), .82)); c *= .75 + .35*n1; }
  else if (md == 12) { vec2 u = q.xy; float r = length(u), a = atan(u.y, u.x), lim = .93 + .06*cos(a*14.); float dz = smoothstep(.0, .3, sin(a*14.)*sin(r*26.) - .12); if (r > lim || dz*step(.28, r)*step(r, .84) > .5) discard; c *= .8 + .3*n1; }
  else if (md == 13) { vec2 u = abs(vLn.z) > .5 ? q.xy : abs(vLn.x) > .5 ? q.zy : q.xz; u.y /= .078; float ro = floor(u.y); u.x = u.x/.25 + .5*mod(ro, 2.); vec2 f = fract(u), id = vec2(floor(u.x), ro); float h = l_hash(vec3(id, 3.)), m = smoothstep(.0, .05, f.x)*smoothstep(1., .95, f.x)*smoothstep(.0, .14, f.y)*smoothstep(1., .86, f.y); c = mix(vec3(.11,.1,.085), c*(.55 + .8*h), m) * (.7 + .5*n2); m_h = m*1.6 + n2*.5; }
  else if (md == 15) { c *= .8 + .25*n1; m_r += .3*smoothstep(.6, .8, n2); }
  else { c *= .8 + .3*n1 + .1*n3; m_h = n3*.25; }
  float ku = up * smoothstep(.3, .75, n1*.4 + l_n*.6) * step(vGl, .01) * (md == 9 ? 0. : 1.); c = mix(c, vec3(.17,.155,.13), ku*.3); m_r = mix(m_r, 1., ku*.55);
  if (md != 10) c *= mix(.42, 1., smoothstep(-.05, .32, vLw.y - uDol + .1*n1));
  if (uZal > .001 && md != 8 && md != 16) { float zk = l_noise(vLw*8.)*1.6, z = smoothstep(.52, .82, l_noise(vec3(vLw.x*24. + zk, vLw.y*2.4 + lTime*1.6, vLw.z*24. - zk))) * uZal * (1. - smoothstep(.1, .55, vLn.y)*.85); c *= 1. - .4*z; m_r = mix(m_r, .2, z); m_h += z*.8; }
  diffuseColor.rgb = c * (vL.w >= 100. ? .16 : 1.); }`;
const SWIATLO = /* glsl */`{ metalnessFactor = m_m * (1. - l_fr); roughnessFactor = clamp(roughnessFactor * m_r, .05, 1.); normal = m_bump(normal, m_h * .006, mix(.35, 1., m_f)); vec3 wn = inverseTransformDirection(normal, viewMatrix), wv = normalize(cameraPosition - vLw); float gl = 1. - roughnessFactor, fr = pow(1. - max(0., dot(wn, wv)), 5.);
  vec3 f0 = mix(vec3(.05), diffuseColor.rgb, metalnessFactor); totalEmissiveRadiance += (f0 + (1. - f0)*fr*gl*.6) * m_env(reflect(-wv, wn), roughnessFactor) * mix(.25, 1.5, gl) * l_ao;
  if (uLit.w > .001) { vec3 ll = uLit.xyz - vLw; float d2 = dot(ll, ll); totalEmissiveRadiance += diffuseColor.rgb * uLitC * uLit.w * max(0., dot(wn, ll/sqrt(d2 + 1e-4))*.75 + .25) / (.06 + d2*1.6) * .2; }
  totalEmissiveRadiance += m_e + vColor.rgb * vGl; }`;

/** Pudełko ze ściętymi krawędziami i gładkim cieniowaniem: 44 trójkąty zamiast 300. */
function skrzynka(w: number, h: number, d: number, r: number, off?: (i: number) => P3) {
  const H = [w / 2, h / 2, d / 2], pos: number[] = [], nor: number[] = [], id = (s: number[], ax: number) => ((s[0] > 0 ? 1 : 0) + (s[1] > 0 ? 2 : 0) + (s[2] > 0 ? 4 : 0)) * 3 + ax, idx: number[] = [], S2 = [-1, 1];
  for (let c = 0; c < 8; c++) { const s = [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1], o = off?.(c) ?? [0, 0, 0]; for (let ax = 0; ax < 3; ax++) for (let j = 0; j < 3; j++) { pos.push(s[j] * (H[j] - (j === ax ? 0 : r)) + o[j]); nor.push(j === ax ? s[j] : 0); } }
  const tri = (a: number, b: number, c: number) => { const A = pos.slice(a * 3, a * 3 + 3), B = pos.slice(b * 3, b * 3 + 3), C = pos.slice(c * 3, c * 3 + 3), u = B.map((v, i) => v - A[i]), v = C.map((q, i) => q - A[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], o = n[0] * (A[0] + B[0] + C[0]) + n[1] * (A[1] + B[1] + C[1]) + n[2] * (A[2] + B[2] + C[2]); if (o >= 0) idx.push(a, b, c); else idx.push(a, c, b); };
  const quad = (a: number, b: number, c: number, e: number) => { tri(a, b, c); tri(a, c, e); };
  for (let ax = 0; ax < 3; ax++) { const u = (ax + 1) % 3, v = (ax + 2) % 3; for (const s of S2) { const q = (a: number, b: number) => { const e = [0, 0, 0]; e[ax] = s; e[u] = a; e[v] = b; return id(e, ax); }; quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)); }
    if (r > 0) for (const a of S2) for (const b of S2) { const q = (l: number, f: number) => { const e = [0, 0, 0]; e[ax] = l; e[u] = a; e[v] = b; return id(e, f); }; quad(q(-1, u), q(1, u), q(1, v), q(-1, v)); } }
  if (r > 0) for (let c = 0; c < 8; c++) tri(c * 3, c * 3 + 1, c * 3 + 2);
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx); return g;
}
/** Kafel: lico, skos i boki, bez pleców. 18 trójkątów. */
function plytka(w: number, h: number, d: number, r: number) {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], ring = (x: number, y: number, z: number, n: (sx: number, sy: number) => P3) => { const b = pos.length / 3; for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(sx * x, sy * y, z); nor.push(...n(sx, sy)); } return b; };
  const f = ring(w / 2 - r, h / 2 - r, d, () => [0, 0, 1]), s = Math.SQRT1_2 * 0.9, e = ring(w / 2, h / 2, d - r, (x, y) => [x * s, y * s, 0.42]), b = ring(w / 2, h / 2, 0, (x, y) => [x * s, y * s, 0]); idx.push(f, f + 1, f + 2, f, f + 2, f + 3);
  for (const [a, o] of [[f, e], [e, b]]) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; idx.push(o + i, o + j, a + j, o + i, a + j, a + i); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx); return g;
}
/** Profil tokarski z fazką na każdym ostrym załamaniu: krawędź łapie światło. */
function fazuj(pts: P2[], f: number): P2[] {
  const out: P2[] = []; pts.forEach((p, i) => { const a = pts[i - 1], b = pts[i + 1]; if (!a || !b) { out.push(p); return; } const u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(u[0], u[1]) || 1, lv = Math.hypot(v[0], v[1]) || 1, cos = (u[0] * v[0] + u[1] * v[1]) / (lu * lv); if (cos > 0.75) { out.push(p); return; } const e = Math.min(f, lu * 0.4), g = Math.min(f, lv * 0.4); out.push([p[0] - (u[0] / lu) * e, p[1] - (u[1] / lu) * e], [p[0] + (v[0] / lv) * g, p[1] + (v[1] / lv) * g]); }); return out;
}
/** Normalne po ugięciu, wspólne na szwie. */
function wygladz(g: BufferGeometry) {
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, m = new Map<string, number[]>(); for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`; const l = m.get(k); if (l) l.push(i); else m.set(k, [i]); }
  for (const l of m.values()) if (l.length > 1) { let x = 0, y = 0, z = 0; for (const i of l) { x += n.getX(i); y += n.getY(i); z += n.getZ(i); } const d = Math.hypot(x, y, z) || 1; for (const i of l) n.setXYZ(i, x / d, y / d, z / d); }
}

export interface Chwila { t: number; dt: number; /** Opętanie 0..1. */ k: number; /** Rzut mocy, wygładzony: narasta w 0.1 s, opada z `cast`. */ c: number; /** Sekundy od ostatniego uderzenia mocy. */ u: number }
type Mebel = { mesh: SkinnedMesh; u: { uGl: { value: number[] }; uMot: { value: Color }; uLit: { value: Vector4 }; uLitC: { value: Color }; uDol: { value: number }; uZar: { value: number }; uZal: { value: number } } };

/**
 * Kit z jednym szkieletem: wszystkie bryły i ruchome części to jedna siatka i jedno wywołanie, a materiał każdej bryły (rdza, słoje, odpryski emalii, wzór kafla) liczy shader.
 * Szkło idzie do osobnej siatki. Ruszaj kośćmi z `kosc[nazwa]`; ich położenie spoczynkowe jest w `dom[nazwa]`.
 */
export class Warsztat extends Kit {
  readonly kosc: Record<string, Bone> = {}; readonly dom: Record<string, Vector3> = {}; tris = 0;
  private osie: { name: string; at: Vector3; up: string }[] = [{ name: '', at: new Vector3(), up: '' }]; private akt = 0; private a = { pos: [] as number[], nor: [] as number[], col: [] as number[], m: [] as number[], l: [] as number[], b: [] as number[], idx: [] as number[] }; private szklo: BufferGeometry[] = [];
  private katy: Record<string, number> = {}; private dt = 0; private lampa = new Vector3(); readonly u: Mebel['u'] = { uGl: { value: [0, 0, 0, 0, 0, 0, 0, 0] }, uMot: { value: new Color('#2c4364') }, uLit: { value: new Vector4() }, uLitC: { value: new Color('#ff9a45') }, uDol: { value: 0 }, uZar: { value: 0 }, uZal: { value: 0 } };

  /** Druga barwa: wzór na kaflach, kratka, druk. */
  motyw(c: string) { this.u.uMot.value.set(c); return this; }
  /** Własne światło mebla (tylko na nim samym): punkt i barwa. Moc ustawia `swiec`. */
  lampaW(x: number, y: number, z: number, c: string) { this.lampa.set(x, y, z); this.u.uLitC.value.set(c); return this; }
  swiec(moc: number) { this.u.uLit.value.w = moc; }
  lampka(kanal: number, moc: number) { this.u.uGl.value[kanal - 1] = moc; }
  /** Kąt, który narasta z prędkością w rad/s i zostaje tam, gdzie stanął. */
  krec(n: string, v: number) { return (this.katy[n] = (this.katy[n] ?? 0) + v * this.dt); }
  /** Losowa liczba z zakresu, powtarzalna z ziarna. */
  los(a: number, b: number) { return a + (b - a) * this.rnd(); }

  override part(name = '', pivot: P3 = [0, 0, 0], rodzic = '') { let i = this.osie.findIndex(o => o.name === name); if (i < 0) { i = this.osie.length; this.osie.push({ name, at: new Vector3(...pivot), up: rodzic }); } this.akt = i; return this; }
  override geo(g: BufferGeometry, x: number, y: number, z: number, col: string, o: Dot = {}): this {
    const plask = o.tw === 'koronka' ? new Float32Array(g.attributes.position.array) : null; if (o.gnij) { const p = g.attributes.position, v = new Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); o.gnij(v); p.setXYZ(i, v.x, v.y, v.z); } wygladz(g); }
    const r = o.rot ?? [0, 0, 0], M = new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler((r[0] * Math.PI) / 180, (r[1] * Math.PI) / 180, (r[2] * Math.PI) / 180)), new Vector3(...(o.scale ?? [1, 1, 1]))), n = g.attributes.position.count, L = plask ?? new Float32Array(g.attributes.position.array), kolor = new Color(col).multiplyScalar(1 + (this.rnd() - 0.5) * 2 * (o.vary ?? 0.09));
    if (o.surf === 'glass') { const s = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(s.attributes)) if (k !== 'position' && k !== 'normal') s.deleteAttribute(k); s.applyMatrix4(M); this.szklo.push(s); this.tris += s.attributes.position.count / 3; return this; }
    g.computeBoundingBox(); const bb = g.boundingBox!, sz = bb.getSize(new Vector3()), mid = bb.getCenter(new Vector3()), tw = o.tw ?? Z_SURF[o.surf ?? 'matte'], [nr, ro, me] = TW[tw], unor = nr === 5 || nr === 11 || nr === 12, ax = sz.y >= sz.x && sz.y >= sz.z ? 1 : sz.x >= sz.z ? 0 : 2, order = nr === 1 ? [ax, (ax + 1) % 3, (ax + 2) % 3] : [0, 1, 2], seed = this.rnd() * 10, kan = o.kanal ?? (o.surf === 'glow' ? 1 : 0);
    g.applyMatrix4(M); const A = this.a, P = g.attributes.position, N = g.attributes.normal, base = A.pos.length / 3, flip = M.determinant() < 0; const put = (s: number) => { for (let i = 0; i < n; i++) {
      A.pos.push(P.getX(i), P.getY(i), P.getZ(i)); A.nor.push(N.getX(i) * s, N.getY(i) * s, N.getZ(i) * s); A.col.push(kolor.r, kolor.g, kolor.b); A.m.push(o.rough ?? ro, o.metal ?? me, nr, kan); const q = [L[i * 3], L[i * 3 + 1], L[i * 3 + 2]]; const sw = kan ? seed + 100 : seed; if (plask) A.l.push(q[0], q[1], 0, sw); else if (unor) A.l.push((q[0] - mid.x) / (sz.x / 2 || 1), sz.y > 1e-4 ? (q[1] - mid.y) / (sz.y / 2) : (q[2] - mid.z) / (sz.z / 2 || 1), 0, sw); else A.l.push(q[order[0]], q[order[1]], q[order[2]], sw); A.b.push(this.akt); } };
    const tn = (a: number, b: number) => Math.abs(L[a * 3] - L[b * 3]) + Math.abs(L[a * 3 + 1] - L[b * 3 + 1]) + Math.abs(L[a * 3 + 2] - L[b * 3 + 2]) < 1e-7, ix = (g.index ? Array.from(g.index.array) : Array.from({ length: n }, (_, i) => i)).filter((_, i, w) => { const q = i - (i % 3); return !tn(w[q], w[q + 1]) && !tn(w[q + 1], w[q + 2]) && !tn(w[q], w[q + 2]); }), tri = (b: number, f: boolean) => { for (let i = 0; i < ix.length; i += 3) A.idx.push(b + ix[i], b + ix[i + (f ? 2 : 1)], b + ix[i + (f ? 1 : 2)]); this.tris += ix.length / 3; };
    put(1); tri(base, flip); if (o.obie) { put(-1); tri(base + n, !flip); } g.dispose(); return this;
  }
  override box(w: number, h: number, d: number, x: number, y: number, z: number, col: string, o: Dot = {}) { const [, sr, naj] = [w, h, d].sort((a, b) => a - b), r = naj < 0.075 || sr < 0.022 ? 0 : Math.min(o.round ?? 0.012, w / 2.1, h / 2.1, d / 2.1), q = o.krzywo; return this.geo(skrzynka(w, h, d, r > 0.002 ? r : 0, q ? () => [this.los(-q, q), this.los(-q, q), this.los(-q, q)] : undefined), x, y, z, col, o); }
  /** Kafel albo tabliczka: tył w z, lico w z + d. */
  kafel(w: number, h: number, d: number, x: number, y: number, z: number, col: string, o: Dot = {}) { return this.geo(plytka(w, h, d, o.round ?? 0.012), x, y, z, col, { tw: 'kafel', ...o }); }
  override cyl(r0: number, r1: number, h: number, x: number, y: number, z: number, col: string, o: Dot & { sides?: number; open?: boolean } = {}) { return this.geo(new CylinderGeometry(r1, r0, h, o.sides ?? 14, 1, o.open ?? false), x, y, z, col, o); }
  override ball(r: number, x: number, y: number, z: number, col: string, o: Dot & { gladko?: number } = {}) { const s = o.gladko ?? 10; return this.geo(new SphereGeometry(r, s, Math.ceil(s * 0.65)), x, y, z, col, o); }
  override ring(R: number, r: number, x: number, y: number, z: number, col: string, o: Dot & { arc?: number; segs?: number; sides?: number } = {}) { return this.geo(new TorusGeometry(R, r, o.sides ?? 6, o.segs ?? 20, o.arc ?? 6.2832), x, y, z, col, o); }
  override lathe(pts: P2[], x: number, y: number, z: number, col: string, o: Dot & { sides?: number; faza?: number } = {}) { return this.geo(new LatheGeometry(fazuj(pts, o.faza ?? 0.008).map(p => new Vector2(p[0], p[1])), o.sides ?? 20), x, y, z, col, o); }
  override tube(pts: P3[], r: number, col: string, o: Dot & { segs?: number; sides?: number } = {}) { return this.geo(new TubeGeometry(new CatmullRomCurve3(pts.map(p => new Vector3(...p))), o.segs ?? Math.max(4, pts.length * 3), r, o.sides ?? 6), 0, 0, 0, col, o); }
  override slab(pts: P2[], d: number, x: number, y: number, z: number, col: string, o: Dot & { holes?: P2[][] } = {}) { const s = new Shape(pts.map(p => new Vector2(p[0], p[1]))); for (const q of o.holes ?? []) s.holes.push(new Shape(q.map(p => new Vector2(p[0], p[1])))); const b = o.round ?? 0.008; return this.geo(new ExtrudeGeometry(s, { depth: Math.max(0.001, d - b * 2), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 6 }), x, y, z + b, col, o); }
  /** Zwis kabla między dwoma punktami. */
  kabel(a: P3, b: P3, zwis: number, col = '#141312', r = 0.011) { const m: P3 = [(a[0] + b[0]) / 2 + this.los(-0.05, 0.05), Math.min(a[1], b[1]) - zwis, (a[2] + b[2]) / 2 + this.los(0, 0.05)]; return this.tube([a, [a[0] * 0.8 + m[0] * 0.2, (a[1] + m[1]) / 2, a[2]], m, [b[0] * 0.8 + m[0] * 0.2, (b[1] + m[1]) / 2, b[2]], b], r, col, { segs: 10, sides: 4, tw: 'plastik' }); }

  override build(): Group {
    const A = this.a, g = new BufferGeometry(), n = A.pos.length / 3, w = new Uint8Array(n * 4), s = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { s[i * 4] = A.b[i]; w[i * 4] = 255; }
    g.setAttribute('position', new BufferAttribute(new Float32Array(A.pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(A.nor), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(A.col), 3)); g.setAttribute('aM', new BufferAttribute(new Float32Array(A.m), 4)); g.setAttribute('aL', new BufferAttribute(new Float32Array(A.l), 4)); g.setAttribute('skinIndex', new BufferAttribute(s, 4)); g.setAttribute('skinWeight', new BufferAttribute(w, 4, true)); g.setIndex(A.idx);
    const bones = this.osie.map(o => { const b = new Bone(); b.name = o.name; return b; }); this.osie.forEach((o, i) => { const up = i && o.up ? this.osie.findIndex(q => q.name === o.up) : 0; bones[i].position.copy(o.at); if (i) { if (up) bones[i].position.sub(this.osie[up].at); bones[up].add(bones[i]); } const n = o.name || 'korpus'; this.kosc[n] = bones[i]; this.dom[n] = bones[i].position.clone(); });
    const mesh = new SkinnedMesh(g, mat(this.cell, { rough: 1, metal: 1, grime: 0.45, vertexColors: true, extra: { key: 'wet:mebel', uniforms: this.u, vertPars: 'attribute vec4 aM, aL; uniform float uGl[8]; varying vec4 vM, vL; varying float vGl;', vert: 'vM = aM; vL = aL; vGl = aM.w > .5 ? uGl[int(aM.w - .5)] : 0.;', fragPars: PARS, fragColor: BARWA, fragEmit: SWIATLO } }));
    mesh.castShadow = mesh.receiveShadow = true; g.computeBoundingSphere(); mesh.boundingSphere = new Sphere(g.boundingSphere!.center.clone(), g.boundingSphere!.radius + 0.6); this.obj.add(bones[0], mesh); this.obj.updateMatrixWorld(true); mesh.bind(new Skeleton(bones), new Matrix4());
    if (this.szklo.length) { const k = szklana(this.szklo), m = new Mesh(k, mat(this.cell, { color: '#1c2622', rough: 0.05, opacity: 0.16, grime: 0.1, side: DoubleSide })); m.receiveShadow = false; m.renderOrder = 3; this.obj.add(m); }
    this.a = { pos: [], nor: [], col: [], m: [], l: [], b: [], idx: [] }; return this.obj;
  }
  /** Woda, ogień albo ekran na wskazanej kości (domyślnie na korpusie). */
  dodaj<T extends Object3D>(o: T, n = 'korpus') { this.kosc[n].add(o); return o; }
  /** Gotowy mebel z ruchem. `ruch` dostaje wygładzone wartości; przy k = c = 0 ma zostawić mebel w spoczynku. */
  rig(depth: number, ruch: (z: Chwila) => void, wisi = false): PropRig {
    const z: Chwila = { t: 0, dt: 0, k: 0, c: 0, u: 99 }, at = new Vector3(); let last = -1, byl = 0;
    const haunt = (t: number, k: number, cast: number) => { z.dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, t - last)); last = t; this.dt = z.dt; z.t = t; z.k = k; z.u = cast > byl + 0.04 ? 0 : z.u + z.dt; byl = cast; z.c += Math.max(-7 * z.dt, Math.min(9 * z.dt, cast - z.c)); if (z.c < 1e-4) z.c = 0; this.obj.getWorldPosition(at); this.u.uDol.value = wisi ? -1e3 : at.y; this.u.uLit.value.set(at.x + this.lampa.x, at.y + this.lampa.y, at.z + this.lampa.z, this.u.uLit.value.w); ruch(z); };
    return { obj: this.obj, depth, haunt };
  }
  /** Kość wraca do domu z przesunięciem. */
  ustaw(n: string, dx = 0, dy = 0, dz = 0) { const h = this.dom[n]; this.kosc[n].position.set(h.x + dx, h.y + dy, h.z + dz); return this.kosc[n]; }
}
function szklana(l: BufferGeometry[]) { const n = l.reduce((s, g) => s + g.attributes.position.count, 0), p = new Float32Array(n * 3), q = new Float32Array(n * 3); let o = 0; for (const g of l) { p.set(g.attributes.position.array, o); q.set(g.attributes.normal.array, o); o += g.attributes.position.count * 3; g.dispose(); } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('normal', new BufferAttribute(q, 3)); return g; }

// ------------------------------------------------------------ ruch
/** Płynny niepokój −1..1, inny dla każdego i. */
export const drga = (t: number, i = 0) => Math.sin(t * 1.7 + i * 5.1) * 0.5 + Math.sin(t * 2.9 + i * 3.3) * 0.3 + Math.sin(t * 5.3 + i * 1.7) * 0.2;
/** Napady: 0..1, włącza się co `okres` sekund na część `ile` tego czasu. */
export const napad = (t: number, i = 0, okres = 3, ile = 0.4) => { const x = (((t / okres + i * 0.37) % 1) + 1) % 1; return gladko(x / 0.08) * (1 - gladko((x - ile + 0.08) / 0.08)); };
/** Trzaśnięcia: n uderzeń, które gasną razem z rzutem. */
export const trzask = (c: number, n = 3) => Math.abs(Math.sin(Math.PI * n * (1 - c))) * c;
/** Dygot przy rzucie. */
export const dygot = (t: number, i = 0) => Math.sin(t * 47 + i * 2.1) * 0.6 + Math.sin(t * 71 + i * 4.7) * 0.4;
export const gladko = (x: number) => { const q = Math.max(0, Math.min(1, x)); return q * q * (3 - 2 * q); };
export const TAU = Math.PI * 2;
