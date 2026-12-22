import { BufferAttribute, BufferGeometry, Color, Mesh, type Vector3 } from 'three';
import { mat, type Cell } from '../cell.ts';
import { ODBICIA, type Chwila } from './wet-kit.ts';
import { TWARZ } from './wet-ogien.ts';

export type Program = 'snieg' | 'komputer' | 'oscyloskop' | 'laptop' | 'szyba';
const NR: Record<Program, number> = { snieg: 0, komputer: 1, oscyloskop: 2, laptop: 3, szyba: 4 };
const FP = /* glsl */`
varying vec2 vE; uniform float uK, uC, uU, uTyp, uMoc; uniform vec3 uBar; ${ODBICIA} ${TWARZ}
float e_h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
/* linijki udawanego tekstu */
float e_tekst(vec2 p, float w, float s){ vec2 i = floor(p*vec2(w*2.2, w)), f = fract(p*vec2(w*2.2, w)); float dl = .25 + .7*e_h(vec2(i.y, s)); return step(p.x, dl) * step(.22, e_h(i + s)) * step(.2, f.y)*step(f.y, .75) * step(.12, f.x); }
vec3 e_obraz(vec2 u){ float t = lTime, kl = floor(t*24.); vec2 p = u*2. - 1.; float fala = uC*.055*sin(u.y*17. + t*31.) + uK*.02*sin(u.y*9. - t*4.)*step(.6, l_noise(vec3(u.y*4., t*2., 1.)));
  p.x += fala; u.x += fala*.5; float tw = l_twarz(p*vec2(1.25, 1.)*(1.12 - .32*uC) + vec2(.12*sin(t*.7), .05), .25 + .75*max(uC, smoothstep(.5, 1., sin(t*.9))*uK*.6), t);
  float zyje = smoothstep(.35, 1., uK*(.62 + .5*sin(t*1.3)*sin(t*.41 + 1.)) + uC);
  if (uTyp < .5) { float s = e_h(floor(u*vec2(210., 150.)) + kl), g = .5 + .5*l_noise(vec3(u*3., t*3.)), pas = smoothstep(.12, 0., abs(fract(u.y + t*.13) - .5))*.5; float j = s*s*(.3 + .55*g) + pas*s*.6; j = mix(j, s*.14 + tw*(.55 + .75*s), zyje); return mix(vec3(.62,.72,.85), vec3(.9,.95,1.), s) * j * (1. + 2.2*uC); }
  if (uTyp < 1.5) { vec2 q = vec2(u.x, 1. - u.y); float txt = e_tekst(fract((q - vec2(.06,.12))*vec2(1.1,1.) + vec2(0., floor(uK*t*9.)/22.)), 22., floor(uK*t*3.)), ram = step(.05, q.y)*step(q.y, .09); vec3 tl = vec3(.01,.035,.025); float kur = step(.5, fract(t*1.2))*step(abs(q.x - .1), .018)*step(abs(q.y - .9), .018); vec3 c = tl + uBar*(txt*.75*step(.12, q.y)*step(q.y, .86) + ram*.35 + kur);
    float zn = e_h(floor(u*vec2(56., 34.)) + floor(t*7.)); float lit = step(1. - tw*1.15, zn)*step(.18, fract(u.x*56.))*step(.2, fract(u.y*34.)); return mix(c, tl*.6 + uBar*(lit*1.4 + tw*.16), zyje) * (1. + 1.8*uC); }
  if (uTyp < 2.5) { float x = u.x, puls = 0.; for (int i = 0; i < 2; i++) { float f = fract(x*1.6 - float(i)*.8 + .2) - .5; puls += exp(-pow(f*26., 2.))*.62 - exp(-pow((f - .06)*30., 2.))*.28 + exp(-pow((f - .2)*13., 2.))*.12; } float krzyk = (l_noise(vec3(x*16., t*9., 2.)) - .5)*1.3*(.35 + sin(x*3.14)); float y = mix(puls*.8, krzyk, clamp(uK*.55 + uC, 0., 1.)); float d = abs(p.y*.9 - y*(.8 + uC*.5)), sl = fract(x - t*.42), l = smoothstep(.09, .0, d)*(.22 + .78*pow(sl, 1.6)) + .5*smoothstep(.35, 0., d)*.18; float si = max(step(.94, fract(u.x*8.)), step(.93, fract(u.y*6.)))*.05; float oko = tw*zyje*.35; return uBar*(l*1.7 + si + oko + .02)*(1. + uC); }
  if (uTyp < 3.5) { float b = floor(u.x*26.), h = .12 + .7*pow(l_noise(vec3(b*.9, t*(1.6 + 4.*uK), 3.)), 1.5)*(.35 + .65*uK + .5*uC), s = step(u.y*1.25, h)*step(.2, fract(u.x*26.))*step(.25, fract(u.y*18.)); vec3 c = mix(uBar, vec3(1.,.35,.16), smoothstep(.45, .8, u.y))*s*.8 + step(.84, u.y)*e_tekst(vec2(u.x, (u.y - .84)*5.), 5., 3.)*.35; return mix(c, uBar*tw*1.3, zyje*.85); }
  float d = l_twarz(p*vec2(1.1, 1.), .3 + .7*uC, t)*zyje; return uBar*(d*.8 + .02*uK); }
`;
/** Ekran kineskopu, oscyloskopu, laptopa: wypukła szyba z obrazem liczonym w shaderze. */
export class Ekran {
  readonly u = { uK: { value: 0 }, uC: { value: 0 }, uU: { value: 99 }, uTyp: { value: 0 }, uMoc: { value: 1 }, uBar: { value: new Color() }, uNap: { value: 0 } }; readonly mesh: Mesh;
  constructor(cell: Cell, program: Program, w: number, h: number, wypuklosc: number, barwa = '#7dffb0', napor = 0) {
    this.u.uTyp.value = NR[program]; this.u.uNap.value = napor; this.u.uBar.value.set(barwa); const X = napor ? 26 : 8, Y = napor ? 22 : 6, p: number[] = [], n: number[] = [], uv: number[] = [], ix: number[] = []; for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) { let x = (i / X) * 2 - 1, y = (j / Y) * 2 - 1; const u = i / X, v = j / Y, kx = x * (1 - 0.045 * y * y), ky = y * (1 - 0.045 * x * x); x = kx; y = ky; p.push((x * w) / 2, (y * h) / 2, wypuklosc * (1 - 0.5 * (x * x + y * y))); const a = (2 * wypuklosc * x) / w, b = (2 * wypuklosc * y) / h, l = Math.hypot(a, b, 1); n.push(a / l, b / l, 1 / l); uv.push(u, v); if (i < X && j < Y) { const q = j * (X + 1) + i; ix.push(q, q + 1, q + X + 2, q, q + X + 2, q + X + 1); } }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix);
    this.mesh = new Mesh(g, mat(cell, { color: '#0b0f0e', rough: 0.09, grime: 0.15, extra: { key: 'wet:ekran', uniforms: this.u, vertPars: `varying vec2 vE; uniform float uK, uC, uNap; ${TWARZ}\nfloat e_wyp(vec2 u){ vec2 p = u*2. - 1.; return uNap*(uC + .16*uK*smoothstep(.3, 1., sin(lTime*.9)))*l_relief(p*vec2(1.2, 1.)*.94, uC)*smoothstep(1., .8, max(abs(p.x), abs(p.y))); }`, vert: 'vE = uv; if (uNap*(uC + uK) > .001) { float h = e_wyp(uv), hx = e_wyp(uv + vec2(.02, 0.)), hy = e_wyp(uv + vec2(0., .02)); transformed.z += h; objectNormal = normalize(objectNormal - vec3((hx - h)/.013, (hy - h)/.01, 0.)); vNormal = normalize(normalMatrix * objectNormal); }', fragPars: FP, fragEmit: /* glsl */`{ vec2 u = vE; float w = smoothstep(0., .05, u.x)*smoothstep(1., .95, u.x)*smoothstep(0., .05, u.y)*smoothstep(1., .95, u.y), li = .82 + .18*sin(u.y*520.)*(1. - smoothstep(.002, .006, length(fwidth(vLw)))); vec3 wn = normalize(vLn), wv = normalize(cameraPosition - vLw); float ku = .75 + .5*l_noise(vLw*9.); totalEmissiveRadiance += e_obraz(u)*w*li*uMoc*ku*mix(1., .15 + 1.25*max(0., dot(wn, vec3(.38,.62,.68))), min(1., uC*1.4)) + (.05 + .7*pow(1. - max(0., dot(wn, wv)), 3.))*m_env(reflect(-wv, wn), .1); }` } }));
  }
  at(v: [number, number, number], rx = 0, ry = 0) { this.mesh.position.set(...v); this.mesh.rotation.set((rx * Math.PI) / 180, (ry * Math.PI) / 180, 0); return this.mesh; }
  krok(z: Chwila, moc = 1) { this.u.uK.value = z.k; this.u.uC.value = z.c; this.u.uU.value = z.u; this.u.uMoc.value = moc; }
}
export type { Vector3 };
