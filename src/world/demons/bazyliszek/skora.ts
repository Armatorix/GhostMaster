import type { IUniform, MeshStandardMaterial, WebGLProgramParametersWithUniforms } from 'three';
import type { Cell } from '../../cell.ts';
import { bodyMat, type Ghost } from '../../spectral.ts';

/** Gniazda faktur: numer zapisany w wierzchołku (`slot`). 0–5 ustawia rzeźba, resztę dokłada ruch. */
export const F = { skora: 0, lastryko: 1, kafel: 2, pioro: 3, mieso: 4, rog: 5, blona: 6, metal: 7, szklo: 8 } as const;

/**
 * Jeden materiał na całe ciało, więc jeden shader. Faktura liczy się w pikselu z pozycji spoczynkowej:
 * z_h wysokość w metrach, z_c mnożnik koloru, z_s zmiana chropowatości, z_g własne światło.
 */
const EVAL = /* glsl */`
uniform float zBump; flat varying float vSl; varying vec2 vUz;
vec3 z_h3(vec3 p){ return vec3(l_hash(p + .5), l_hash(p + 19.7), l_hash(p + 41.3)); }
/* x: odległość do pęknięcia, y: numer bryłki */
vec2 z_bits(vec3 p){ vec3 g = floor(p - .5); float a = 9., b = 9., id = 0.; for (int i = 0; i < 8; i++) { vec3 c = g + vec3(float(i & 1), float((i >> 1) & 1), float((i >> 2) & 1)), v = c + .12 + .76*z_h3(c) - p; float d = dot(v, v); if (d < a) { b = a; a = d; id = l_hash(c + 5.3); } else if (d < b) b = d; } return vec2(sqrt(b) - sqrt(a), id); }
vec3 z_kamyk(float k){ return k < .3 ? vec3(1.75,1.7,1.55) : k < .52 ? vec3(.22,.22,.24) : k < .72 ? vec3(1.05,.66,.52) : k < .88 ? vec3(.62,.84,.74) : vec3(1.2,1.05,.8); }
void z_eval(vec3 P, vec2 U, out float z_h, out vec3 z_c, out float z_s, out float z_g){ z_h = 0.; z_c = vec3(1.); z_s = 0.; z_g = 0.; int k = int(vSl + .5);
  if (k == 0) { float n = l_noise(P*70.), w = l_noise(vec3(P.x*34., P.y*105., P.z*34.)), v = l_vein(P*5.5); z_h = .0012*n + .002*w; z_c = vec3(.82 + .34*(n-.5) + .26*(w-.5)) * mix(vec3(1.), vec3(.7,.68,.98), .7*smoothstep(.3,.8,v)); z_s = -.12*w; }
  else if (k == 1) { vec2 a = z_bits(P*27.), b = z_bits(P*66. + 9.); float c1 = smoothstep(.07, .13, a.x)*step(.34, a.y), c2 = smoothstep(.1, .2, b.x)*step(.55, b.y)*(1.-c1); z_c = mix(mix(vec3(.72 + .2*l_noise(P*9.)), z_kamyk(b.y*2.2 - 1.2), c2*.7), z_kamyk((a.y - .34)*1.5), c1); z_h = .0007*c1; z_s = -.22*c1 - .1*c2; }
  else if (k == 2) { vec2 a = z_bits(P*78.); float old = smoothstep(.4, .7, l_noise(P*8. + 3.)), cr = smoothstep(.06, 0., a.x)*old; z_c = vec3(.86 + .34*l_noise(P*13.)) * (1. - .45*cr); z_h = .0009*l_noise(P*19.) - .0006*cr; z_s = .12*old + .3*cr; }
  else if (k == 3) { float n = l_noise(vec3(P.x*150., P.y*22., P.z*150.)), m = l_noise(P*24.); z_c = vec3(.55 + .8*n)*mix(vec3(1.), vec3(.6,.95,.86), smoothstep(.45,.75,m)); z_h = .0016*n; }
  else if (k == 4) { float n = l_noise(P*92.), m = l_noise(P*36.); z_h = .0026*n*n + .0022*m; z_c = vec3(.6 + .55*m + .3*(n-.5)) * mix(vec3(1.), vec3(.62,.5,.72), .6*smoothstep(.35,.8,l_vein(P*8.))); z_s = -.12*n; }
  else if (k == 5) { float n = l_noise(vec3(P.x*120., P.y*44., P.z*28.)), m = l_noise(P*15.); z_h = .0009*n; z_c = vec3(.74 + .4*n) * mix(vec3(1.), vec3(.5,.45,.42), smoothstep(.5,.75,m)*.8); z_s = .18*(m-.5); }
  else if (k == 6) { float v = l_vein(vec3(U*vec2(1.6,2.4), P.x*3.)*1.3); z_c = vec3(.8 + .4*l_noise(P*30.)) * mix(vec3(1.), vec3(.5,.36,.5), v); z_h = .003*v; z_g = .05 + .05*v; }
  else if (k == 7) { float n = l_noise(P*60.), r = smoothstep(.48, .72, l_fbm(P*17.)); z_c = mix(vec3(1.1 + .2*(n-.5)), vec3(.62,.42,.3), r*.75); z_h = .0006*n; z_s = .4*r; }
  else { float r = length(P.xy - vec2(0., 0.)); z_c = vec3(1. + .4*sin(U.x*3. + U.y*7.)); z_s = -.1 + 0.*r; z_g = .1; } }`;

/** rim: siła obwódki fluxu. */
export function skoraMat(cell: Cell, g: Ghost, rim = 0.6, bump = 1): MeshStandardMaterial {
  const m = bodyMat(cell, g, rim), base = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey(), uni: Record<string, IUniform> = { zBump: { value: bump } };
  m.onBeforeCompile = (s: WebGLProgramParametersWithUniforms, r) => {
    base(s, r); Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float slot; flat varying float vSl; varying vec2 vUz;\nvoid main() { vSl = slot; vUz = uv;');
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', `${EVAL}\nvoid main() {\n  /* błona skrzydeł: dziury i wystrzępiony brzeg */ if (vSl > 5.5 && vSl < 6.5) { float l_m = smoothstep(0., .25, vUz.x)*smoothstep(1., .75, vUz.x), l_cut = 1. - .42*l_m*l_noise(vec3(vUz.x*5. + vBp.x*9., 3., 1.)) - .12*l_m*l_noise(vec3(vUz.x*23., 1., 2.)); if (vUz.y > l_cut || l_noise(vBp*13. + 5.)*l_m*smoothstep(.25,.6,vUz.y) > .62) discard; }`)
      .replace('#include <roughnessmap_fragment>', 'float z_h, z_g, z_s; vec3 z_c; float z_far = 1. - smoothstep(.005, .019, length(fwidth(vBp))); z_eval(vBp, vUz, z_h, z_c, z_s, z_g);\ndiffuseColor.rgb *= mix(vec3(1.), z_c, .3 + .7*z_far);\n#include <roughnessmap_fragment>')
      .replace('#include <metalnessmap_fragment>', 'roughnessFactor = clamp(roughnessFactor + z_s, .07, 1.);\n#include <metalnessmap_fragment>')
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        if (z_far > .02) { float l_hx, l_hy, l_g, l_s; vec3 l_c; z_eval(vBp + dFdx(vBp), vUz, l_hx, l_c, l_s, l_g); z_eval(vBp + dFdy(vBp), vUz, l_hy, l_c, l_s, l_g); vec3 l_sx = dFdx(-vViewPosition), l_sy = dFdy(-vViewPosition), l_r1 = cross(l_sy, normal), l_r2 = cross(normal, l_sx); float l_det = dot(l_sx, l_r1), l_px = length(l_sx) + length(l_sy); vec2 l_dh = clamp(vec2(l_hx - z_h, l_hy - z_h), -1.1*l_px, 1.1*l_px) * zBump * z_far; vec3 l_gr = sign(l_det) * (l_dh.x*l_r1 + l_dh.y*l_r2); normal = normalize(abs(l_det)*normal - l_gr); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += mix(sFlux, sFlux2, .3) * z_g * (.6 + 1.3*sPower);');
  };
  m.customProgramCacheKey = () => `${key}:bazyliszek`; return m;
}
