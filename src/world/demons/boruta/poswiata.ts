import { Color, Mesh, PlaneGeometry, type IUniform } from 'three';
import { fxMat, toFx } from '../../fxlayer.ts';
import type { DemonRig } from '../base.ts';

/** Siarkowa łuna za plecami: ciemna szata odcina się od ciemnej ściany także z widoku całego domu. */
export function poswiata(d: DemonRig): Mesh {
  const g = d.g as unknown as Record<string, IUniform>, m = fxMat({ uniforms: { sShow: g.sShow, sPower: g.sPower, uC: { value: new Color(d.flux) }, uC2: { value: new Color('#8a6a1c') } },
    vert: 'varying vec2 vQ; void main(){ vQ = position.xy*2.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
    frag: /* glsl */`uniform vec3 uC, uC2; uniform float sShow, sPower; varying vec2 vQ;
      void main(){ vec2 p = vec2(vQ.x, vQ.y + .12); vec2 k = p*vec2(1.5, 2.); float n = l_fbm(vec3(k.x + (l_noise(vec3(k, fClock*.3)) - .5)*.9, k.y - fClock*.34, fClock*.12)), r = length(p*vec2(1.15, .95)) + (n - .5)*.75; float w = 1. - abs(n*2. - 1.); float a = smoothstep(.98, .12, r)*smoothstep(1., .72, abs(vQ.x))*smoothstep(1., .8, abs(vQ.y))*(.45 + .75*w*w)*(.15 + .1*sPower)*smoothstep(.35, 1., sShow)*l_soft(.3); if (a < .004) discard; gl_FragColor = vec4(mix(uC2, uC, .3 + .4*w)*a, a*.35); }` });
  const x = toFx(new Mesh(new PlaneGeometry(1, 1), m)); x.name = 'poświata'; x.scale.set(2.7, 3.7, 1); x.position.set(0, 1.62, -0.6); x.renderOrder = 1; x.frustumCulled = false; d.obj.add(x); return x;
}
