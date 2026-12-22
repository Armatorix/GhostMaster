import type { IUniform, MeshStandardMaterial, WebGLProgramParametersWithUniforms } from 'three';
import type { Cell } from '../../cell.ts';
import type { DemonRig } from '../base.ts';
import { bodyMat, type Ghost } from '../../spectral.ts';

/**
 * Drobna faktura liczona w pikselu z pozycji spoczynkowej (vBp): siatka zostaje lekka, a z bliska widać pęknięcia, splot i słomę.
 * Każda faktura ustawia: d_h (wysokość w metrach, daje wypukłości), d_c (mnożnik koloru), d_g (własne światło), d_s (zmiana chropowatości).
 */
const KINDS = {
  /** Węgiel: łupane ścianki, rysy i pęknięcia, w których oddycha karbid. */
  skala: /* glsl */`vec3 wr = vec3(l_noise(vBp*7.), l_noise(vBp*7.+5.), l_noise(vBp*7.+11.)) - .5; vec3 q = vBp*vec3(1.,1.35,1.) + .05*wr + .012*(vec3(l_noise(vBp*31.), l_noise(vBp*31.+5.), l_noise(vBp*31.+11.)) - .5); vec3 a = d_bits(q*7.), b = d_bits(q*vec3(17.,23.,17.) + 7.); float band = smoothstep(.35, .65, l_noise(vec3(vBp.x*2.+3., (vBp.y + vBp.x*.18 + vBp.z*.1)*34., vBp.z*2.)));
    float open = smoothstep(.52, .7, l_noise(vBp*3.1 + sSeed)); open *= 1. - .85*vAux.w; float hot = open * smoothstep(.42, .6, l_noise(vBp*1.9 + sSeed + 4. + vec3(0., lTime*.09, 0.))); float run = .45 + .55*sin(vBp.y*6. - lTime*1.9 + l_noise(vBp*4.)*6.);
    float wd = .3 + 1.2*l_noise(vBp*9. + 2.); d_h = a.z*.02*smoothstep(0., .22, a.x) + b.z*.007*smoothstep(0., .3, b.x) - .006*open*smoothstep(.09, 0., a.x) + .0006*band; d_c = vec3(.72 + .6*a.y*b.y + .3*(b.y-.5)) * mix(.82, 1.2, band); d_c = mix(d_c, vec3(1.9,1.85,1.7), .3*smoothstep(.16,.02,b.x)*smoothstep(.55,.8,l_noise(vBp*12.))); d_c *= 1. - .8*open*smoothstep(.07, 0., a.x); d_s = .25*(b.y-.6);
    d_g = (smoothstep(.05*wd, .0, a.x)*1.9 + smoothstep(.2, 0., a.x)*.13) * hot * (.35 + .65*max(0., run)) + .6*smoothstep(.05, 0., b.x)*open*sPower;`,
  /** Korzeń: podłużne bruzdy i ciemne zagłębienia. */
  korzen: /* glsl */`vec3 q = vBp + .02*vec3(l_noise(vBp*8.), 0., l_noise(vBp*8.+4.)); float n = l_noise(vec3(q.x*62., q.y*9., q.z*62.)), m = l_noise(vec3(q.x*150., q.y*26., q.z*150.)); d_h = .012*n + .004*m; d_c = vec3(.35 + 1.05*n*n + .4*(m-.5)); d_c = mix(d_c, d_c*vec3(1.25,1.3,1.35), smoothstep(.55,.75,l_noise(vBp*11.))); d_s = .1;`,
  /** Czapka z klinów: szwy z dziurkami i przetarta skóra. */
  czapka: /* glsl */`vec2 r = vBp.xz - dMid.xz; float an = (atan(r.x, r.y)/6.2832)*6. + .5, k = abs(fract(an) - .5), R = length(r), w = k*6.2832*R/6.; float up = smoothstep(dMid.y, dMid.y + .03, vBp.y); float seam = smoothstep(.007, .0, w)*up, hole = smoothstep(.0045, .001, length(vec2(w - .016, (fract((vBp.y + R)*42.) - .5)/42.)))*up; float n = l_noise(vBp*38.), old = l_fbm(vBp*9.); vec3 a = d_bits(vBp*30.);
    d_h = .0025*n - .008*seam - .004*hole + .005*smoothstep(.03,.012,w)*up - .0022*smoothstep(.14, 0., a.x)*smoothstep(.45,.7,l_noise(vBp*6.)); d_c = vec3(.7 + .35*n) * (1. - .7*seam - .8*hole); d_c = mix(d_c, d_c*vec3(1.7,1.55,1.35), smoothstep(.5,.7,old)); d_s = .3*(old-.45);`,
  /** Gruba, zmoczona wełna: splot, mechacenie, zacieki. */
  plotno: /* glsl */`float fd = smoothstep(.0015, .0005, length(fwidth(vBp))); float th = sin((vBp.x + vBp.z)*820. + 2.*l_noise(vBp*30.)) * sin(vBp.y*820. + 2.*l_noise(vBp*26. + 5.)) * fd; float fz = l_noise(vBp*62.), lg = l_noise(vBp*24. + 3.), st = l_noise(vec3(vBp.x*16., vBp.y*1.6, vBp.z*16.)); d_h = .00025*th + .0011*fz + .0028*lg; d_c = vec3(.82 + .12*th + .24*(fz-.5) + .3*(lg-.5)) * mix(vec3(1.), vec3(.55,.62,.72), smoothstep(.42, .7, st)); d_s = -.4*smoothstep(.45, .75, st);`,
  /** Słoma: źdźbła biegną od środka na zewnątrz, z przeplotem w kręgach. */
  sloma: /* glsl */`vec2 r = vBp.xz - dMid.xz; float an = atan(r.y, r.x), R = length(r); float st = l_noise(vec3(an*34., R*3.5, 2.)), fi = l_noise(vec3(an*120., R*7., 9.)); float ring = sin(R*88. + 2.*l_noise(vBp*7.)); d_h = .006*st + .0028*fi + .0022*ring; d_c = vec3(.52 + .85*st*st + .3*(fi-.5)) * (1. - .25*smoothstep(-.4, -1., ring)) * mix(vec3(1.), vec3(.55,.6,.62), smoothstep(.5,.8,l_fbm(vBp*4.)));`,
  /** Kłąb pary: miękkie cienie bez splotu. */
  para: /* glsl */`float n = l_noise(vBp*9. + vec3(0., -lTime*.35, 0.)), m = l_noise(vBp*21. + vec3(0., -lTime*.6, 4.)); d_h = .022*n + .008*m; d_c = vec3(.55 + .7*n + .25*(m-.5)); d_s = .3;`,
  /** Wosk: gładka skóra maski z siateczką spękań, ledwo świeci w ciemności (twarz ma być widać z daleka). */
  wosk: /* glsl */`vec3 q = vBp + .012*vec3(l_noise(vBp*24.), l_noise(vBp*24.+5.), l_noise(vBp*24.+11.)); vec3 a = d_bits(q*24.); float ar = smoothstep(.55, .78, l_noise(vBp*8.5 + 3.) + .3*smoothstep(.03, .0, abs(vBp.x)) - .1); float cr = smoothstep(.035, 0., a.x)*ar; d_h = -.0007*cr + .0009*l_noise(vBp*46.); d_c = vec3(1.) - vec3(.42,.4,.34)*cr - .06*ar*a.y; d_c *= mix(vec3(1.), vec3(.93,.88,.78), l_noise(vBp*13.)*.8); d_g = .075;`,
  /** Skóra, drewno, sznur: przetarcia i rysy. */
  skora: /* glsl */`float n = l_noise(vBp*38.), m = l_noise(vec3(vBp.x*70., vBp.y*18., vBp.z*70.)); vec3 a = d_bits(vBp*34.); d_h = .0022*n + .0016*m - .0018*smoothstep(.12, 0., a.x)*smoothstep(.4,.7,l_noise(vBp*7.)); d_c = vec3(.78 + .3*n + .18*(m-.5)); d_s = .2*(n-.5);`,
  /** Stare okucia: rysy, zaśniedziałe zagłębienia. */
  metal: /* glsl */`float n = l_noise(vBp*52.), m = l_noise(vec3(vBp.x*190., vBp.y*30., vBp.z*190.)); float pat = smoothstep(.45, .7, l_fbm(vBp*13.)); d_h = .0008*n + .0003*m; d_c = mix(vec3(1.05 + .25*(m-.5)), vec3(.5,.62,.52), pat*.8); d_s = .35*pat + .12*(m-.5);`,
  /** Pióro: prążki sowy w poprzek i postrzępione końce. Miejsce wzdłuż pióra czyta z wagi strzępienia (kępa musi mieć wisp 0.3). */
  pioro: /* glsl */`float h = clamp((vAux.w/.3 - .4)/.6, 0., 1.), w = l_noise(P*26.), id = l_noise(P*9. + 4.); float bar = smoothstep(.1, .55, sin(h*(20. + 7.*id) + 3.*w + id*9.)) * smoothstep(.1, .3, h); float vane = l_noise(vec3(P.x*170., P.y*24., P.z*170.)); d_h = .0016*vane; d_c = vec3(.72 + .42*vane) * mix(vec3(1.), vec3(.36,.29,.24), .8*bar*smoothstep(.2,.6,id + .25)) * mix(vec3(1.), vec3(.62,.55,.47), smoothstep(.45,.75,w)); d_s = .1;`,
  /** Szlara sowy: promieniste piórka wokół obu oczu, w rzędach. dMid: prawe oko (lewe to odbicie). */
  szlara: /* glsl */`vec2 e = vec2(abs(P.x) - dMid.x, P.y - dMid.y); float R = length(e), an = atan(e.y, e.x), row = R*95. + .8*l_noise(vec3(an*6., 1., 2.)), id = floor(row), f = fract(row), k = l_noise(vec3(an*(26. + 9.*mod(id, 2.)), id*3.1, 5.)), th = l_noise(vec3(an*110., R*30., 9.)); float on = smoothstep(.028, .036, R)*smoothstep(-.01, .02, P.z); d_h = on*(.0035*k + .0022*(1. - f) + .0012*th); d_c = mix(vec3(1.), vec3(.42 + .75*k + .3*(th - .5))*(1. - .4*smoothstep(.72, 1., f)), on);`,
  /** Włosy: cienkie pasma wzdłuż spływu. */
  wlos: /* glsl */`float n = l_noise(vec3(P.x*150., P.y*7., P.z*150.)), m = l_noise(vec3(P.x*330., P.y*13., P.z*330.)); d_h = .0042*n + .0016*m; d_c = vec3(.45 + .9*n + .3*(m-.5)); d_s = -.15*n;`,
  /** Stara zimna skóra dłoni i ciała. */
  cialo: /* glsl */`float n = l_noise(vBp*85.), w = l_noise(vec3(vBp.x*40., vBp.y*130., vBp.z*40.)); d_h = .0010*n + .0016*w; d_c = vec3(.86 + .28*(n-.5) + .2*(w-.5)) * mix(vec3(1.), vec3(.8,.86,1.02), .7*smoothstep(.35,.7,l_vein(vBp*4.)));`,
} as const;
export type Detail = keyof typeof KINDS;

const PARS = /* glsl */`uniform vec3 dMid; uniform float dBump;
vec3 d_h3(vec3 p){ return vec3(l_hash(p + .5), l_hash(p + 19.7), l_hash(p + 41.3)); }
/* x: odległość do pęknięcia, y: numer bryłki, z: nachylenie ścianki */
vec3 d_bits(vec3 p){ vec3 g = floor(p - .5), mv = vec3(0.), mg = vec3(0.); float a = 9., b = 9.; for (int i = 0; i < 8; i++) { vec3 c = g + vec3(float(i & 1), float((i >> 1) & 1), float((i >> 2) & 1)); vec3 v = c + .12 + .76*d_h3(c) - p; float d = dot(v, v); if (d < a) { b = a; a = d; mv = v; mg = c; } else if (d < b) b = d; } vec3 n = normalize(d_h3(mg + 77.) - .5); return vec3(sqrt(b) - sqrt(a), l_hash(mg + 5.3), -dot(mv, n)); }`;

/** Materiał ciała ducha z fakturą. bump: siła wypukłości, mid: środek kapelusza dla słomy. */
export function detailMat(cell: Cell, g: Ghost, kind: Detail, o: { rim?: number; bump?: number; mid?: [number, number, number]; glow?: number; /** Własne światło strzępów (wisp). */ smoke?: number } = {}): MeshStandardMaterial {
  const m = bodyMat(cell, g, o.rim ?? 1), base = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey();
  const uni: Record<string, IUniform> = { dMid: { value: o.mid ?? [0, 0, 0] }, dBump: { value: o.bump ?? 1 }, dGlow: { value: o.glow ?? 1 }, dSmoke: { value: o.smoke ?? 0.16 } };
  m.onBeforeCompile = (s: WebGLProgramParametersWithUniforms, r) => {
    base(s, r); Object.assign(s.uniforms, uni);
    const code = KINDS[kind].replaceAll('vBp', 'P').replaceAll('fwidth(P)', 'fwidth(vBp)');
    s.fragmentShader = s.fragmentShader
      .replace('sFlux * vAux.w * .16', 'sFlux * vAux.w * dSmoke')
      .replace('void main() {', `${PARS} uniform float dGlow, dSmoke;\nvoid d_eval(vec3 P, out float d_h, out vec3 d_c, out float d_g, out float d_s){ d_h = 0.; d_c = vec3(1.); d_g = 0.; d_s = 0.; ${code} }\nvoid main() {`)
      .replace('#include <roughnessmap_fragment>', 'float d_h, d_g, d_s; vec3 d_c; float d_far = 1. - smoothstep(.005, .017, length(fwidth(vBp))); d_eval(vBp, d_h, d_c, d_g, d_s);\ndiffuseColor.rgb *= mix(vec3(1.), d_c, .25 + .75*d_far);\n#include <roughnessmap_fragment>')
      .replace('#include <metalnessmap_fragment>', 'roughnessFactor = clamp(roughnessFactor + d_s, .08, 1.);\n#include <metalnessmap_fragment>')
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        if (d_far > .02) { float l_hx, l_hy, l_g, l_s; vec3 l_c; d_eval(vBp + dFdx(vBp), l_hx, l_c, l_g, l_s); d_eval(vBp + dFdy(vBp), l_hy, l_c, l_g, l_s); vec3 l_sx = dFdx(-vViewPosition), l_sy = dFdy(-vViewPosition), l_r1 = cross(l_sy, normal), l_r2 = cross(normal, l_sx); float l_det = dot(l_sx, l_r1), l_px = length(l_sx) + length(l_sy); vec2 l_dh = clamp(vec2(l_hx - d_h, l_hy - d_h), -1.1*l_px, 1.1*l_px) * dBump * d_far; vec3 l_gr = sign(l_det) * (l_dh.x*l_r1 + l_dh.y*l_r2); normal = normalize(abs(l_det)*normal - l_gr); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += mix(sFlux, sFlux2, .35) * d_g * dGlow * (.8 + 1.1*sPower);');
  };
  m.customProgramCacheKey = () => `${key}:${kind}`; return m;
}
/** Podmienia materiały części modelu: nazwa siatki (także `nazwa:1` dla kęp) → faktura albo gotowy materiał. */
export function dress(d: DemonRig, map: Record<string, MeshStandardMaterial>) { for (const m of d.built.meshes) { const n = map[m.name]; if (n) m.material = n; } }
