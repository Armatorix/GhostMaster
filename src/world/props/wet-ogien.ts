import { BufferAttribute, BufferGeometry, Group, Mesh, Sphere, Vector2, Vector3 } from 'three';
import { fxMat, toFx } from '../fxlayer.ts';
import type { Chwila } from './wet-kit.ts';

/** Twarz wspólna dla ognia i ekranów: jasność 0..1 w kole jednostkowym, usta 0..1. */
export const TWARZ = /* glsl */`
float l_elipsa(vec2 p, vec2 r){ return length(p/r); }
/* szeroka gęba przyciśnięta do szyby: rozgnieciony nos, okrągłe oczka i uśmiech z za wieloma zębami */
float l_twarz(vec2 p, float usta, float t){ p.x += .03*sin(t*3.1 + p.y*4.); float o = 1. - smoothstep(.66, 1., l_elipsa(p - vec2(0., -.04), vec2(.8 + .07*smoothstep(.2, -.5, p.y), .86)));
  vec2 e = vec2(abs(p.x) - .3, p.y - .24 - .03*sign(p.x)); float ocz = smoothstep(1.3, .75, l_elipsa(e, vec2(.15, .135))), zr = smoothstep(.04, .018, length(e - vec2(.025*sin(t*1.3)*sign(p.x), -.02))), wor = smoothstep(2.3, .9, l_elipsa(e + vec2(0., .03), vec2(.15, .135)));
  float my = p.y + .4 - .5*p.x*p.x, H = .04 + .2*usta, W = .5 + .1*usta, us = smoothstep(1.12, .92, l_elipsa(vec2(p.x + .015*sin(t*7.), my), vec2(W, H)));
  float zx = fract(p.x*11. + .5), zab = smoothstep(.0, .12, zx)*smoothstep(1., .88, zx)*smoothstep(H*.18, H*.34, abs(my) - .012*l_hash(vec3(floor(p.x*11. + .5), sign(my), 3.)))*us;
  float nos = smoothstep(1.15, .5, l_elipsa(vec2(abs(p.x) - .07, p.y + .07), vec2(.04, .03))), czub = smoothstep(1., .5, l_elipsa(p - vec2(0., -.02), vec2(.17, .13))), pol = smoothstep(.06, .0, abs(l_elipsa(p - vec2(0., -.34), vec2(.62, .42)) - 1.))*step(.3, abs(p.x))*step(p.y, .02);
  float s = .36 + .2*czub + .16*smoothstep(.35, .6, p.y) + .16*smoothstep(.2, .0, length(vec2(abs(p.x) - .47, p.y + .1))); return o*(s*(1. - .5*pol)*(1. - .62*wor)*(1. - ocz)*(1. - us)*(1. - .75*nos) + .9*zr + .72*zab); }
/* ta sama gęba jako wypukłość 0..1 */
float l_relief(vec2 p, float usta){ float o = smoothstep(1., .35, l_elipsa(p - vec2(0., -.04), vec2(.88, .92))); vec2 e = vec2(abs(p.x) - .3, p.y - .24); float ocz = smoothstep(1.4, .3, l_elipsa(e, vec2(.15, .15))), us = smoothstep(1.3, .5, l_elipsa(vec2(p.x, p.y + .4 - .5*p.x*p.x), vec2(.5, .06 + .16*usta))), nos = smoothstep(1.1, .2, l_elipsa(p - vec2(0., -.03), vec2(.2, .16))); return o*(.74 + .22*nos - .3*ocz - .34*us); }
`;
const VERT = /* glsl */`
attribute vec3 aC; attribute vec4 aW; attribute vec3 aP; uniform float uK, uC, uU; uniform vec2 uWiatr; uniform float uMoc[4]; varying vec2 vQ; varying vec4 vW; varying vec3 vP; varying float vMo;
void main(){ vQ = position.xy; vW = aW; vP = aP; vMo = uMoc[int(aP.y + .5)]; int ty = int(aW.w + .5); vec3 c = (modelMatrix * vec4(aC, 1.)).xyz, w = cameraPosition - c; vec3 pr = normalize(vec3(w.z, 0., -w.x)), up = vec3(0., 1., 0.); vec2 q = position.xy;
  if (ty <= 1) { float h = aW.y * (1. + uK*(ty == 1 ? .9 + .5*sin(lTime*2.3 + aW.z*3.) : .3) + uC*(ty == 1 ? 1.7 : .7)), y = q.y; c += pr*q.x*aW.x*(1. - .25*uK*float(ty)); c.y += y*h; float g = y*y*h; c.xz += uWiatr*g; c.x += (uK*.18 + uC*.1)*sin(lTime*3.7 + y*5. + aW.z*2.)*g; }
  else if (ty == 2) { float T = 1.4 + aW.z*.21, f = fract(lTime/T + aW.z*.37); vec3 p = vec3(sin(aW.z*7. + f*5.)*.12 + uWiatr.x*f*.6, f*aW.y*(1. + uC), cos(aW.z*5. + f*4.)*.08 + uWiatr.y*f*.8 + uC*f*.9); c += p; float s = aW.x*(1. - f)*smoothstep(0., .1, f)*(.4 + .6*uK + uC); c += (pr*q.x + up*(q.y*2. - 1.))*s; }
  else if (ty == 3 || ty == 7) c += pr*q.x*aW.x + up*(q.y*2. - 1.)*aW.y;
  else if (ty == 4) c += vec3(q.x*aW.x, 0., (q.y*2. - 1.)*aW.y);
  else if (ty == 5) c += vec3(q.x*aW.x, (q.y*2. - 1.)*aW.y, 0.);
  else { float f = fract(lTime*.22 + aW.z*.37); c += vec3(sin(f*6. + aW.z)*.05*f + uWiatr.x*f*.5, f*aW.y, uWiatr.y*f*.5); c += (pr*q.x + up*(q.y*2. - 1.))*aW.x*(.3 + f); vQ.y = q.y*2. - 1.; vMo *= f; }
  gl_Position = projectionMatrix * viewMatrix * vec4(c, 1.);
#ifdef SCENA
  if (ty == 3) gl_Position = vec4(2., 2., 2., 1.); else if (ty < 4 || ty == 7) vMo *= 1. - clamp(uK*1.4 + uC*2., 0., 1.);
#else
  if (ty == 4 || ty == 5 || ty == 6) gl_Position = vec4(2., 2., 2., 1.); else if (ty != 3) vMo *= clamp(uK*1.4 + uC*2., 0., 1.);
#endif
}`;
const FRAG = /* glsl */`
#ifdef SCENA
#define MIEKKO(s) 1.
#else
#define MIEKKO(s) l_soft(s)
#endif
uniform float uK, uC, uU, uTwarz; varying vec2 vQ; varying vec4 vW; varying vec3 vP; varying float vMo; ${TWARZ}
vec3 barwa(float f, float gaz){ vec3 a = mix(vec3(.55,.05,.004), vec3(1.7,.42,.05), smoothstep(.05, .5, f)); a = mix(a, vec3(3.4,1.75,.55), smoothstep(.45, 1., f)); vec3 b = mix(vec3(.02,.06,.4), vec3(.25,.7,1.9), smoothstep(.1, .8, f)); return mix(a, b, gaz); }
void main(){ int ty = int(vW.w + .5); vec2 q = vQ; float t = lTime, sd = vW.z; if (vMo <= .001) discard;
  if (ty == 0) { float sz = clamp(vW.x*3.4, 1., 3.4); q.x += (l_noise(vec3(q.x*sz, q.y*2.2 - t*2.3, sd)) - .5)*.9*q.y; float n = l_fbm(vec3(q.x*sz*1.6, q.y*2.9 - t*2.7, sd*3. + t*.35)), n2 = l_noise(vec3(q.x*sz*2.2 + sd, t*1.4, 4.)), h = (1. - pow(abs(q.x), 2.2))*(.55 + .62*n2) - q.y + (n - .5)*1.5*(.25 + q.y), f = smoothstep(0., .55, h)*smoothstep(0., .16, vQ.y + .12 - .2*vQ.x*vQ.x);
    if (uTwarz > .001) { vec2 g = vec2(vQ.x*.95, (vQ.y - .46)*2.25) + .06*vec2(l_noise(vec3(vQ*4., t*3.)) - .5, 0.); float tw = l_twarz(g, .35 + .65*uC + .2*sin(t*2.6), t), kolo = 1. - smoothstep(.6, 1., length(g*vec2(1.3, .95))); f = mix(f, max(f*.16*(1. - kolo) + f*tw*1.5, tw*kolo*.95), uTwarz*smoothstep(.0, .5, kolo)); }
    f *= MIEKKO(.05)*smoothstep(1., .82, abs(vQ.x))*smoothstep(1., .9, vQ.y); vec3 c = barwa(f, vP.x) * f * vMo; gl_FragColor = vec4(c, f*.35*(1. - vP.x)); }
  else if (ty == 1) { float y = q.y, w = .62*sqrt(max(0., y*1.15 + .03))*pow(max(0., 1. - y), .75)*1.7, d = 1. - abs(q.x + (l_noise(vec3(y*2. - t*3., sd, t)) - .5)*.35*y*(1. + 2.*uK))/max(w, .001), f = smoothstep(0., .6, d)*smoothstep(0., .04, y); vec3 c = mix(vec3(.12,.25,1.1)*.8, vec3(3.6,2.,.75), smoothstep(.06, .3, y)) * f; c *= .55 + .9*smoothstep(.1, .8, d); f *= MIEKKO(.03); gl_FragColor = vec4(c*vMo*step(.001, f), f*.3); }
  else if (ty == 2) { float d = 1. - smoothstep(0., 1., length(vec2(q.x, q.y*2. - 1.))); gl_FragColor = vec4(vec3(3.2,.95,.2)*d*d*vMo*MIEKKO(.05), 0.); }
  else if (ty == 6) { float r = length(q), d = (1. - smoothstep(.1, 1., r))*l_fbm(vec3(q*1.7, t*.4 + sd)); float a = d*(1. - vMo)*.5*smoothstep(0., .15, vMo); gl_FragColor = vec4(vec3(.03,.032,.036)*a, a)*MIEKKO(.2); }
  else if (ty == 7) { float kr = floor(t*26.), y = q.y*2. - 1., kon = 1. - q.x*q.x, l = 0.; for (int i = 0; i < 2; i++) { float fi = float(i), n = (l_noise(vec3(q.x*2.2 + kr*3.7, sd + fi*7., kr)) - .5)*1.5 + (l_noise(vec3(q.x*9., kr*1.9, sd + fi*5.)) - .5)*.55; float d = abs(y - n*kon*(.7 + .3*fi) - (vP.z - 1.)*kon); l += min(1.6, .011/(d + .007) - .02)*(i == 0 ? 1. : .5*step(.5, l_hash(vec3(kr, sd, 2.)))); } l = max(0., l)*smoothstep(1., .8, abs(q.x))*smoothstep(1., .8, abs(y)); gl_FragColor = vec4(vec3(.62,.8,1.25)*l*.95*vMo*MIEKKO(.03)*(.5 + .5*l_hash(vec3(kr, sd, 9.))), 0.); }
  else { vec2 u = vec2(q.x, q.y*2. - 1.); float r = length(u), d = pow(max(0., 1. - r), 2.2), s = ty == 3 ? MIEKKO(.4) : 1.; vec3 b = vP.x < .5 ? vec3(1.,.42,.12) : vP.x < 1.5 ? vec3(.25,.5,1.) : vP.x < 2.5 ? vec3(.62,.75,.9) : vec3(.45,.72,.55); gl_FragColor = vec4(b*d*vP.z*vMo*s*(.88 + .12*sin(t*11. + sd)*sin(t*7.3)), 0.); }
}`;

/**
 * Ogień jednego mebla: płomienie, iskry, łuki, plamy światła, dym. Zwykły ogień rysuje się w scenie, żeby echo fluxu go nie smużyło.
 * Na warstwie widmowej są aureole, a z opętaniem przechodzi tam cały ogień: dopiero wtedy ciągnie za sobą dym.
 */
export class Ogien {
  /** Zaczepienie każdego płomienia (po 4 wierzchołki), gdy ogień jedzie na ruchomej części. */ punkty!: BufferAttribute;
  private p: number[] = []; private c: number[] = []; private w: number[] = []; private a: number[] = []; private idx: number[] = []; private rnd: () => number;
  readonly u = { uK: { value: 0 }, uC: { value: 0 }, uU: { value: 99 }, uTwarz: { value: 0 }, uWiatr: { value: new Vector2() }, uMoc: { value: [1, 1, 1, 1] } };
  constructor(rnd: () => number) { this.rnd = rnd; }
  private quad(x: number, y: number, z: number, w: number, h: number, typ: number, barwa: number, grupa: number, sila: number) { const b = this.p.length / 3, sd = this.rnd() * 9; for (const [i, j] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { this.p.push(i, j, 0); this.c.push(x, y, z); this.w.push(w, h, sd, typ); this.a.push(barwa, grupa, sila); } this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3); return this; }
  /** Płomień: podstawa, pół szerokości, wysokość. gaz = niebieski. */
  plomien(x: number, y: number, z: number, w: number, h: number, o: { gaz?: boolean; grupa?: number } = {}) { return this.quad(x, y, z, w, h, 0, o.gaz ? 1 : 0, o.grupa ?? 0, 1); }
  swieczka(x: number, y: number, z: number, h = 0.09, grupa = 0) { return this.quad(x, y, z, h * 0.36, h, 1, 0, grupa, 1); }
  iskry(n: number, x: number, y: number, z: number, h: number, grupa = 0) { for (let i = 0; i < n; i++) this.quad(x + (this.rnd() - 0.5) * 0.3, y, z, 0.012 + this.rnd() * 0.01, h * (0.6 + this.rnd() * 0.6), 2, 0, grupa, 1); return this; }
  /** Poświata: aureola, plama na podłodze albo na ścianie. barwa: 0 ogień, 1 gaz, 2 ekran, 3 zielona lampka. */
  poswiata(rodzaj: 'aureola' | 'podloga' | 'sciana', x: number, y: number, z: number, w: number, h: number, sila: number, barwa = 0, grupa = 0) { return this.quad(x, y, z, w, h, rodzaj === 'aureola' ? 3 : rodzaj === 'podloga' ? 4 : 5, barwa, grupa, sila); }
  /** Łuk elektryczny między dwoma punktami w poziomie; wygiecie unosi go w górę. */
  luk(x: number, y: number, z: number, w: number, h: number, grupa = 0, wygiecie = 0) { return this.quad(x, y, z, w, h, 7, 0, grupa, 1 + wygiecie); }
  dym(n: number, x: number, y: number, z: number, w: number, h: number, grupa = 0) { for (let i = 0; i < n; i++) this.quad(x, y, z, w, h, 6, 0, grupa, 1); return this; }
  build(srodek: Vector3, r: number) {
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('aC', new BufferAttribute(new Float32Array(this.c), 3)); g.setAttribute('aW', new BufferAttribute(new Float32Array(this.w), 4)); g.setAttribute('aP', new BufferAttribute(new Float32Array(this.a), 3)); g.setIndex(this.idx); g.boundingSphere = new Sphere(srodek, r); const w = fxMat({ uniforms: this.u, vert: VERT, frag: FRAG, side: 2, defines: { SCENA: '1' } }); w.depthTest = true; w.polygonOffset = true; w.polygonOffsetFactor = w.polygonOffsetUnits = -2; const zar = new Mesh(g, w), duch = toFx(new Mesh(g, fxMat({ uniforms: this.u, vert: VERT, frag: FRAG, side: 2 }))); zar.renderOrder = 4; const o = new Group(); o.add(zar, duch); this.punkty = g.getAttribute('aC') as BufferAttribute; return o;
  }
  /** moc: jasność grup płomieni 0..3. */
  krok(z: Chwila, moc: number[], wiatr: [number, number] = [0, 0], twarz = 0) { const u = this.u; u.uK.value = z.k; u.uC.value = z.c; u.uU.value = z.u; u.uTwarz.value = twarz; u.uWiatr.value.set(wiatr[0], wiatr[1]); moc.forEach((m, i) => { u.uMoc.value[i] = m; }); }
}
