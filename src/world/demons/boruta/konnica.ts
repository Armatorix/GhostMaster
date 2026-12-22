import { BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Mesh, Object3D, Vector3, Vector4, type IUniform } from 'three';
import { KON } from '../../../sculpt/demons/boruta/miary.ts';
import { fxMat, toFx } from '../../fxlayer.ts';
import { Rig } from '../../model.ts';
import type { DemonRig } from '../base.ts';

const N = KON.length, S = Math.sin, TAU = Math.PI * 2;
const VERT = (poza: string) => /* glsl */`attribute vec4 aux, kI, kW; uniform mat4 kB[${N}]; uniform vec4 kG, kS; varying vec3 vN, vE, vB, vW; varying vec4 vA;
  void main(){ mat4 m = kB[int(kI.x)]*kW.x + kB[int(kI.y)]*kW.y + kB[int(kI.z)]*kW.z + kB[int(kI.w)]*kW.w; vec4 w = m*vec4(position, 1.); vec3 n = normalize(mat3(m)*normal); vB = position; vA = aux; float dir = kG.z; ${poza} vW = w.xyz; vN = normalize((viewMatrix*vec4(n, 0.)).xyz); vec4 mv = viewMatrix*w; vE = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`;
/** Ściany, z których konnica wypada i w które wpada: za nimi nie ma nic, na progu zostaje rozżarzony brzeg. */
const BRAMA = /* glsl */`uniform vec3 uC, uC2; uniform vec4 kG, kS; varying vec3 vN, vE, vB, vW; varying vec4 vA; float brama(){ return min(vW.x - kG.x, kG.y - vW.x) + (l_noise(vW*vec3(3.,5.,5.) + fClock*2.) - .55)*.7; }`;

/** Widmowy jeździec: własny szkielet konia, jedna gęsta siatka w zwykłej scenie i jeden płaszcz płomieni w warstwie widmowej. */
export class Jezdziec {
  readonly rig = new Rig(KON); readonly miejsce = new Object3D(); readonly cialo: Mesh; readonly plomien: Mesh; readonly pochodnia: boolean;
  /** kG: ściany x0, x1, kierunek, siła. kS: ziarno, prędkość 0..1, -, -. */ readonly u: { uC: IUniform<Color>; uC2: IUniform<Color>; kB: IUniform<Float32Array>; kG: IUniform<Vector4>; kS: IUniform<Vector4> };
  constructor(g: BufferGeometry, i: number, flux: Color, flux2: Color) {
    this.pochodnia = i % 3 === 1; this.miejsce.add(this.rig.root); this.u = { uC: { value: flux.clone() }, uC2: { value: flux2.clone() }, kB: { value: this.rig.skeleton.boneMatrices as Float32Array }, kG: { value: new Vector4(-1e3, 1e3, 1, 1) }, kS: { value: new Vector4(i * 7.3, 1, 0, 0) } }; const uniforms = this.u as unknown as Record<string, IUniform>;
    const m = fxMat({ side: DoubleSide, uniforms, vert: VERT('{ float f = aux.w*(.35 + .65*l_noise(position*3. + vec3(0., 0., fClock*5. + kS.x))); w.x -= dir*f*.22*kS.y; w.y += aux.w*.07*sin(fClock*17. + position.z*7. + kS.x); }'), frag: /* glsl */`${BRAMA}
      void main(){ float b = brama(); if (b < 0.) discard; float d = abs(dot(normalize(vN), normalize(vE))), rim = pow(1. - d, 2.2), up = .5 + .5*normalize(vN).y; vec3 q = vB*vec3(3.4, 3.4, 2.2) + vec3(0., 0., fClock*3.2 + kS.x); float fl = l_fbm(q);
        if (vA.w > .03 && fl + .16*(1. - rim) < vA.w*.52) discard; float zyla = pow(max(0., 1. - abs(fl - .5)*13.), 2.)*(1. - vA.w), s = abs(vB.x);
        vec3 c = mix(vec3(.004,.004,.003), uC*.028 + vec3(.012,.008,.003), up*up*vA.x*(.35 + .8*fl));
        /* czaprak z obszyciem, popręg i uzda, guzy i pas jeźdźca */
        vec2 cz = vec2(vB.z + .12, vB.y - 1.27); float ram = max(abs(cz.x) - .34, abs(cz.y) - .2); if (s > .17 && vB.y < 1.5) c += uC*(.42*smoothstep(.02, .008, abs(ram)) + .16*step(ram, -.045)*smoothstep(.45, .6, sin(cz.x*52.)*sin(cz.y*52.)));
        float uzda = min(abs(vB.y - 1.83 + (vB.z - 1.)*.35), abs(vB.z - 1.13 - (vB.y - 1.75)*.3)); if (vB.z > .84 && vB.y > 1.6) c += uC*.34*smoothstep(.016, .006, uzda);
        if (vB.y > 1.52 && vB.z > -.3 && vB.z < .2 && s < .2) { c += uC2*.5*smoothstep(.02, .01, length(vec2(vB.x, (fract((vB.y - .02)*14.) - .5)/14.)))*step(0., vB.z) + uC*.3*smoothstep(.03, .02, abs(vB.y - 1.63)); c += vec3(.05,.006,.008)*up; }
        c += uC*(rim*.34 + zyla*.13) + uC2*pow(1. - d, 5.)*.5 + mix(uC, uC2, .55)*vA.y*(.5 + .35*l_noise(q*2.)) + mix(uC, uC2, .7)*smoothstep(.5, 0., b)*2.2; float a = kG.w*(.94 - .3*vA.w); gl_FragColor = vec4(c*kG.w, a); }` });
    m.depthTest = m.depthWrite = true; this.cialo = new Mesh(g, m); this.cialo.renderOrder = 2;
    const p = fxMat({ side: DoubleSide, uniforms, vert: VERT('{ float t = l_noise(vec3(w.xy*2.4, w.z*2.4) + vec3(dir*fClock*3., -fClock*1.4, kS.x)), j = smoothstep(.4, .9, t); w.xyz += n*(.02 + .04*t + .04*aux.w); w.x -= dir*(.03 + .6*j*(.25 + .75*aux.w + .25*max(0., n.y)))*kS.y; w.y += .08*j; }'), frag: /* glsl */`${BRAMA}
      void main(){ float b = brama(); if (b < 0.) discard; float d = clamp(dot(normalize(vN), normalize(vE)), 0., 1.), rim = pow(1. - d, 1.7)*smoothstep(0., .25, d); vec3 q = vW*vec3(1.6, 4.6, 4.6) + vec3(kG.z*fClock*2.2, -fClock*1.3, kS.x); float r1 = 1. - abs(l_noise(q)*2. - 1.), r2 = 1. - abs(l_noise(q*2.4 + 5.)*2. - 1.), f = r1*r1*r1*.8 + pow(r2, 5.)*.6; float a = (rim*(.045 + .14*vA.w) + .02*vA.w + .02*vA.y)*f*kG.w*l_soft(.25)*smoothstep(0., .4, b); if (a < .004) discard; gl_FragColor = vec4(mix(uC, uC2, clamp(f*f*.5, 0., 1.))*a*.8, 0.); }` });
    this.plomien = toFx(new Mesh(g, p)); this.plomien.renderOrder = 4; for (const x of [this.cialo, this.plomien]) { x.frustumCulled = false; x.matrixAutoUpdate = false; } this.poza(i, 0);
  }
  /** Galop: f to faza kroku w pełnych cyklach, t czas do falowania płaszcza. */
  poza(f: number, t: number) {
    const b = this.rig.bones, a = f * TAU, i = this.u.kS.value.x; this.rig.reset(); b.kon.position.y += 0.075 * S(a + 0.5); b.kon.rotation.x = 0.1 * S(a); b.kzad.rotation.x = 0.17 * S(a - 0.9); b.kprzod.rotation.x = -0.13 * S(a + 0.3); b.kszyja.rotation.x = 0.2 - 0.17 * S(a + 0.1); b.kkark.rotation.x = 0.02 - 0.1 * S(a - 0.4); b.kleb.rotation.x = -0.16 + 0.12 * S(a - 0.6);
    for (const [n, o] of [['L', 0], ['P', 0.13]] as const) {
      const p = a + (o + 0.48) * TAU, z = Math.max(0, S(p + 1.35)); b[`kf1${n}`].rotation.x = -0.22 + 0.82 * S(p); b[`kf2${n}`].rotation.x = 1.55 * z * z + 0.06; b[`kf3${n}`].rotation.x = 0.9 * z; // przód: zamach, zgięty nadgarstek, wyrzut
      const q = a + o * TAU, y = Math.max(0, S(q + 1.2)); b[`kz1${n}`].rotation.x = -0.08 + 0.74 * S(q); b[`kz2${n}`].rotation.x = 0.95 * y * y - 0.1; b[`kz3${n}`].rotation.x = -0.75 * y * y + 0.3 * Math.max(0, S(q)); }
    b.kogon1.rotation.x = 0.35 + 0.22 * S(a - 1.2); b.kogon2.rotation.x = 0.25 * S(a - 2); b.kogon3.rotation.x = 0.3 * S(a - 2.8); b.kogon1.rotation.y = 0.2 * S(t * 5 + i);
    b.jazda.position.y += 0.07 * S(a - 1.1); b.jtulow.rotation.x = 0.26 + 0.09 * S(a - 0.7); b.jglowa.rotation.x = -0.16 - 0.06 * S(a - 0.9); b.jplaszcz.rotation.x = 0.5 + 0.2 * S(a - 1.6); b.jplaszcz2.rotation.x = 0.35 + 0.3 * S(a - 2.5); b.jplaszcz.rotation.z = 0.12 * S(t * 7 + i);
    const zam = this.pochodnia ? 0 : S(t * 7.5 + i); b.jramie.rotation.set(this.pochodnia ? 0.1 + 0.06 * S(a) : 0.35 + 0.55 * zam, 0, 0.12); b.jlokiec.rotation.x = this.pochodnia ? 0.12 : 0.3 + 0.5 * S(t * 7.5 + i - 0.9); (this.pochodnia ? b.jszabla : b.jpochodnia).scale.setScalar(0.001);
    this.miejsce.updateMatrixWorld(true); this.rig.skeleton.update();
  }
  /** Punkt kości w świecie. */
  gdzie(n: string, out: Vector3) { return out.setFromMatrixPosition(this.rig.bones[n].matrixWorld); }
}
/** Oddział czeka przy demonie: gotowe siatki i skompilowane shadery, żeby Zajazd ruszył bez przycięcia. */
export class Konnica {
  readonly jezdzcy: Jezdziec[]; readonly grupa = new Group(); wolna = true; private klatki = 0;
  constructor(d: DemonRig, ile = 7) {
    const src = d.built.meshes.find(m => m.name === '_kon')!, base = d.rig.skeleton.bones.findIndex(b => b.name === 'kon'), si = src.geometry.getAttribute('skinIndex'), g = new BufferGeometry(), idx = new Uint8Array(si.count * 4); src.visible = false; for (let i = 0; i < si.count; i++) for (let k = 0; k < 4; k++) idx[i * 4 + k] = Math.max(0, si.getComponent(i, k) - base);
    for (const n of ['position', 'normal', 'aux']) g.setAttribute(n, src.geometry.getAttribute(n)); g.setAttribute('kW', src.geometry.getAttribute('skinWeight')); g.setAttribute('kI', new BufferAttribute(idx, 4)); g.setIndex(src.geometry.index);
    this.jezdzcy = Array.from({ length: ile }, (_, i) => new Jezdziec(g, i, d.flux, d.flux2)); for (const j of this.jezdzcy) { j.miejsce.scale.setScalar(1e-4); j.poza(0, 0); this.grupa.add(j.cialo, j.plomien); } d.obj.add(this.grupa);
  }
  /** Przez pierwsze klatki rysuje się wielkości ziarnka piasku: karta graficzna poznaje shadery. */
  rozgrzej() { if (this.klatki < 5 && ++this.klatki === 5 && this.wolna) this.grupa.visible = false; }
}
