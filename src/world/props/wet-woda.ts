import { IcosahedronGeometry, BufferAttribute, BufferGeometry, Color, OctahedronGeometry, Mesh, Sphere, Vector3 } from 'three';
import { mat, type Cell } from '../cell.ts';
import { ODBICIA, TAU, type Chwila } from './wet-kit.ts';

type P3 = [number, number, number];
const VP = /* glsl */`
attribute vec4 aQ, aA, aB; uniform float uK, uC, uU, uBurza; varying float vPiana, vTy;
/* 0 tafla (promień, kąt), 2 struga, 3 palec: punkt powierzchni dla parametrów q */
vec3 w_poz(int ty, vec2 q){ float t = lTime, sd = aQ.y;
  if (ty == 0) { float r = q.x, a = q.y, n = aB.z; vec2 e = vec2(cos(a), sin(a)); float m = pow(pow(abs(e.x), n) + pow(abs(e.y), n), -1./n); vec3 p = vec3(e.x*m*r*aB.x, 0., e.y*m*r*aB.y); float w = 1. - r*r*r*r, sz = min(aB.x, aB.y);
    p.y += .004*sin(r*20. - t*2.1 + sd) + .014*(l_noise(vec3(p.xz*6., t*.6 + sd)) - .5);
    float b = l_noise(vec3(p.xz*6.5 + sd, t*2.1)), b2 = l_noise(vec3(p.xz*3. - sd, t*.9)); p.y += uK * uBurza * w * (.12*b*b + .15*b2*b2 + .02);
    if (aB.w > .01) { float s = 1. - r, y = s < .3 ? 2.*s*s : .18 + .82*(s - .3)/.7, g = mix(1., .44, smoothstep(0., .3, s)) + .22*smoothstep(.42, .74, s); g *= s > .74 ? sqrt(max(0., 1. - pow((s - .74)/.26, 2.))) : 1.;
      float an = a + y*1.6 + t*.9*y, z = l_noise(vec3(cos(an)*1.7 + sd, y*3.6 - t*3.2, sin(an)*1.7)), z2 = l_noise(vec3(cos(an)*4. - sd, y*9. - t*5., sin(an)*4.)); g *= mix(1., .5 + .75*z + .35*z2, smoothstep(.02, .3, s)); float x = mix(aB.x*m, sz, smoothstep(0., .25, s)), x2 = mix(aB.y*m, sz, smoothstep(0., .25, s)), H = aB.w*(.9 + .1*sin(t*7.));
      vec3 o = vec3(cos(an)*g*x, y*H, sin(an)*g*x2); o.xz += vec2(.26*sin(t*2.6 + sd), .34)*y*y*H*.6; float c = smoothstep(0., 1., uC); p = mix(p, vec3(o.x, p.y*.5 + o.y, o.z), c); }
    p.y -= aA.w*uC*.8; p.xz *= 1. - .35*aA.w*uC;
    return p + aA.xyz; }
  if (ty == 2) { float s = q.x, T = aB.w*s*(1. + .35*uC), fl = mix(aA.w, 1., uK); vec3 v = aB.xyz; v.xz += uK*vec2(sin(t*1.7 + sd*9.), .5*sin(t*2.3 + sd*5.))*.45*(1. - aA.w*.4); v *= 1. + uC*.5*sin(t*9. + sd*7.)*.4 + uC*.25; vec3 c = aA.xyz + v*T + vec3(0., -4.9, 0.)*T*T;
    float R = position.x * fl * (1. + .55*(l_noise(vec3(s*7. - t*6., sd*9., 1.)) - .5) + uC*.8) * (1. + s*.4) * (1. - smoothstep(.86, 1., s)); vec3 d = normalize(v + vec3(0., -9.8, 0.)*T + 1e-4), x = normalize(cross(d, vec3(.31, .02, .95))), y = cross(x, d); float w = q.y; return c + (x*cos(w) + y*sin(w))*R*(1. + .25*sin(w*3. + s*14. - t*9.)); }
  { float s = q.x, L = aB.y, i = aB.w, e = uK*(.2 + .07*sin(t*1.3 + i*1.9)) + uC*.95, zg = .5 + .35*sin(t*1.9 + i*.8)*(1. - uC) + uC*.75*smoothstep(0., .5, uU); float an = aB.x*(1. - .25*uC); vec2 kier = vec2(sin(an), cos(an));
    vec3 c = vec3(0., L*(s - .42*zg*s*s*s) - L*(1. - e), 0.); float f = L*(.12*s + .62*zg*s*s); c.xz += kier*f*mix(.3, 1., e); float R = aB.z*(1. - .38*s)*(1. + .16*cos(s*13.)*s) * (s > .86 ? sqrt(max(0., 1. - pow((s - .86)/.14, 2.))) : 1.) * (1. + .12*sin(s*22. - t*7. + q.y*2.));
    vec3 x = vec3(kier.y, 0., -kier.x), y = normalize(vec3(kier.x, -(.12 + 1.24*zg*s)*.9, kier.y)); vec3 o = c + (x*cos(q.y) + y*sin(q.y))*R; if (o.y < -.2) o = vec3(o.x*.4, -.2, o.z*.4); return aA.xyz + o; }
}`;
const V = /* glsl */`{ int ty = int(aQ.x + .5); vec3 n = vec3(0., 1., 0.); vTy = aQ.x; vPiana = 0.; vec2 q = aQ.zw;
  if (ty == 1) { float u = uU; vec3 v = aB.xyz; float s = aB.w * step(u, 1.5) * smoothstep(0., .05, u) * (1. - smoothstep(.9, 1.5, u)); vec3 d = normalize(v + vec3(0., -9.8*u, 0.)); vec3 l = position*s; l += d*dot(l, d)*.9; transformed = aA.xyz + v*u + vec3(0., -4.9*u*u, 0.) + l; transformed.y = max(transformed.y, aA.w); n = normalize(position); vPiana = .25; }
  else if (ty == 4) { float f = fract(lTime/aB.y + aQ.y), s = aB.z * smoothstep(0., .5, f) * (1. - uK), y = f < .6 ? 0. : -aB.x*pow((f - .6)/.4, 2.); s *= step(-aB.x + .01, y); transformed = aA.xyz + vec3(0., y - s, 0.) + position*s*vec3(1., f > .6 ? 1.6 : 1.1, 1.); n = normalize(position); }
  else if (ty == 5) { float f = fract(lTime/aB.y*(1. + uC*.0) + aQ.y), s = aB.z*(.5 + .5*f)*smoothstep(0., .1, f)*smoothstep(1., .93, f)*aA.w; transformed = aA.xyz + vec3(sin(f*19. + aQ.y*9.)*.012, f*aB.x, 0.) + position*s; n = normalize(position); vPiana = .5; }
  else { vec3 p = w_poz(ty, q); float e = .02; vec3 du = w_poz(ty, q + vec2(ty == 0 && q.x > .97 ? -e : e, 0.)) - p, dv = w_poz(ty, q + vec2(0., .12)) - p; if (ty == 0 && q.x > .97) du = -du; n = ty == 0 ? cross(dv, du) : cross(du, dv); n = length(n) > 1e-9 ? normalize(n) : vec3(0., 1., 0.); if (ty == 0 && q.x < .01) n = normalize(mix(vec3(0., 1., 0.), vec3(0., .8, .6), uC)); transformed = p; vPiana = ty == 0 ? smoothstep(.04, .16, p.y - aA.y)*(.45 - .2*uC) : ty == 2 ? .3 : .12; }
  objectNormal = n; vNormal = normalize(normalMatrix * n); }`;
const FC = /* glsl */`float w_f = 1. - smoothstep(.003, .02, length(fwidth(vLw))), w_n = l_noise(vec3(vLw.xz*17., vLw.y*9. - lTime*2.)), w_n2 = l_noise(vec3(vLw*38. + vec3(0., -lTime*3., 0.)));
  float w_p = vPiana * (.3 + .7*smoothstep(.3, .85, w_n*.6 + w_n2*.45)); diffuseColor.rgb = mix(uBar*(.5 + .7*l_noise(vLw*4. + lTime*.2)), vec3(.42,.47,.45), clamp(w_p, 0., .6));`;
const FE = /* glsl */`{ roughnessFactor = mix(.06, .5, clamp(w_p, 0., 1.)); normal = m_bump(normal, (w_n*.75 + w_n2*.25) * .007, w_f); vec3 wn = inverseTransformDirection(normal, viewMatrix), wv = normalize(cameraPosition - vLw); float nv = max(0., dot(wn, wv)), fr = .06 + .94*pow(1. - nv, 4.);
  totalEmissiveRadiance += m_env(reflect(-wv, wn), .08) * fr * 2.2 * (1. - lGloom*.4) + mix(uBar, vec3(dot(uBar, vec3(.35))), .35) * uWnetrze * (.35 + 1.6*pow(1. - nv, 2.)) * (.5 + w_n); }`;

/** Woda jednego mebla: tafle, strugi, kapiące krople, rozbryzg i palce z wody. Wszystko w jednym wywołaniu. */
export class Woda {
  private p: number[] = []; private q: number[] = []; private a: number[] = []; private b: number[] = []; private idx: number[] = []; private cell: Cell; private rnd: () => number;
  readonly u = { uK: { value: 0 }, uC: { value: 0 }, uU: { value: 99 }, uBurza: { value: 1 }, uBar: { value: new Color('#22302a') }, uWnetrze: { value: 0 } };
  constructor(cell: Cell, rnd: () => number, barwa: string, burza = 1) { this.cell = cell; this.rnd = rnd; this.u.uBar.value.set(barwa); this.u.uBurza.value = burza; }
  private v(pos: P3, q: number[], a: number[], b: number[]) { this.p.push(...pos); this.q.push(...q); this.a.push(...a); this.b.push(...b); return this.p.length / 3 - 1; }
  /** Tafla: półosie rx, rz, kształt n (2 elipsa, 5 prostokąt), bryla = wysokość słupa wody przy rzucie. */
  tafla(x: number, y: number, z: number, rx: number, rz: number, o: { n?: number; bryla?: number; /** Przy rzucie zapada się w głąb. */ tonie?: boolean; r?: number; s?: number } = {}) {
    const R = o.r ?? (o.bryla ? 16 : 7), S = o.s ?? 28, sd = this.rnd() * 9, id: number[][] = []; for (let i = 0; i <= R; i++) { id.push([]); for (let j = 0; j <= S; j++) { const r = i / R, w = (j / S) * TAU; id[i].push(this.v([x + Math.cos(w) * r * rx, y, z + Math.sin(w) * r * rz], [0, sd, r, w], [x, y, z, o.tonie ? 1 : 0], [rx, rz, o.n ?? 2, o.bryla ?? 0])); } }
    for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { if (i) this.idx.push(id[i][j], id[i][j + 1], id[i + 1][j]); this.idx.push(id[i][j + 1], id[i + 1][j + 1], id[i + 1][j]); } return this;
  }
  private rura(typ: number, n: number, s: number, x: number, a: number[], b: number[]) { const sd = this.rnd() * 9, id: number[][] = []; for (let i = 0; i <= n; i++) { id.push([]); for (let j = 0; j <= s; j++) id[i].push(this.v([x, 0, 0], [typ, sd, i / n, (j / s) * TAU], a, b)); } for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) this.idx.push(id[i][j], id[i + 1][j], id[i][j + 1], id[i][j + 1], id[i + 1][j], id[i + 1][j + 1]); return this; }
  /** Struga: start, prędkość, czas lotu, promień; spoczynek = ile płynie bez demona (0..1). */
  struga(z: P3, v: P3, czas: number, r: number, spoczynek = 0) { return this.rura(2, 13, 4, r, [...z, spoczynek], [...v, czas]); }
  /** Palec z wody: podstawa pod taflą, kąt zgięcia (0 = ku widzowi), długość, promień. */
  palec(z: P3, kat: number, dl: number, r: number, i: number) { return this.rura(3, 12, 7, 0, [...z, 0], [kat, dl, r, i]); }
  private kula(typ: number, a: number[], b: number[]) { const g = typ === 1 ? new IcosahedronGeometry(1, 0) : new OctahedronGeometry(1, 0), p = g.attributes.position, sd = this.rnd(); for (let i = 0; i < p.count; i++) this.idx.push(this.v([p.getX(i), p.getY(i), p.getZ(i)], [typ, sd, 0, 0], a, b)); g.dispose(); }
  /** Rozbryzg przy rzucie: n kropel z punktu, w górę i ku ludziom. */
  rozbryzg(n: number, x: number, y: number, z: number, rx: number, sila: number, dol = 0.01) { for (let i = 0; i < n * 0.6; i++) { const w = this.rnd() * TAU, s = 0.35 + this.rnd() * 0.65; this.kula(1, [x + Math.cos(w) * rx * s, y, z + Math.sin(w) * rx * 0.5 * s, dol], [Math.cos(w) * 1.1 * s, sila * (0.65 + 0.5 * this.rnd()), Math.sin(w) * 0.8 * s + 0.5, 0.008 + 0.016 * this.rnd() ** 2]); } return this; }
  kapka(x: number, y: number, z: number, spadek: number, okres = 2.2) { this.kula(4, [x, y, z, 0], [spadek, okres, 0.014, 0]); return this; }
  /** Bąble idące w górę: n sztuk, wysokość słupa. */
  bable(n: number, x: number, y: number, z: number, wys: number, rozrzut = 0.04) { for (let i = 0; i < n; i++) this.kula(5, [x + (this.rnd() - 0.5) * rozrzut * 2, y, z + (this.rnd() - 0.5) * rozrzut, 1], [wys, 1.6 + this.rnd() * 1.4, 0.006 + this.rnd() * 0.008, 0]); return this; }
  build(srodek: Vector3, r: number) {
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(this.p.length).fill(0.577), 3)); g.setAttribute('aQ', new BufferAttribute(new Float32Array(this.q), 4)); g.setAttribute('aA', new BufferAttribute(new Float32Array(this.a), 4)); g.setAttribute('aB', new BufferAttribute(new Float32Array(this.b), 4)); g.setIndex(this.idx); g.boundingSphere = new Sphere(srodek, r);
    const m = new Mesh(g, mat(this.cell, { rough: 0.06, grime: 0, extra: { key: 'wet:woda', uniforms: this.u, vertPars: VP, vert: V, fragPars: `uniform vec3 uBar; uniform float uWnetrze; varying float vPiana, vTy;\n${ODBICIA}`, fragColor: FC, fragEmit: FE } })); m.receiveShadow = true; return m;
  }
  krok(z: Chwila, k = z.k, c = z.c) { this.u.uK.value = k; this.u.uC.value = c; this.u.uU.value = z.u; this.u.uWnetrze.value = 0.5 * k + 1.6 * c; }
}
