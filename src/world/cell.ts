import { Color, DoubleSide, FrontSide, MeshStandardMaterial, Vector3, Vector4, type IUniform, type Side, type Texture, type WebGLProgramParametersWithUniforms } from 'three';
import { NOISE_FAST as NOISE, NOISE_TEX } from './glsl.ts';
import type { Box } from './units.ts';

/** Zegar wspólny dla wszystkich shaderów. Przesuwa go scena. */
export const TIME: IUniform<number> = { value: 0 };
/** Zegar gry: staje w pauzie. Przesuwa go Flux. */
export const GAME: IUniform<number> = { value: 0 };

/**
 * Komórka światła: jedna na pokój, jedna na każdą chodzącą postać, jedna (OUT) na zewnątrz.
 * Materiały z tej samej komórki dzielą uniformy, więc zmiana lampy albo szronu działa od razu na wszystko w pokoju.
 */
export class Cell {
  readonly u = {
    lLampA: { value: new Vector4(0, 0, 0, 0) }, lLampB: { value: new Vector4(0, 0, 0, 0) }, // xyz, w = moc
    lLampC: { value: new Color('#ffb066') },
    lAmb: { value: new Color('#1a2436') }, // światło, które jest zawsze
    lLo: { value: new Vector3(-1e3, -1e3, -1e3) }, lHi: { value: new Vector3(1e3, 1e3, 1e3) }, lAo: { value: 0 },
    lPulA: { value: new Vector4(0, 0, 0, 0) }, lPulAc: { value: new Vector4(0, 0, 0, 0) }, // żyły fluxu: xyz źródło, w = promień; rgb kolor, w = siła
    lPulB: { value: new Vector4(0, 0, 0, 0) }, lPulBc: { value: new Vector4(0, 0, 0, 0) },
    lFrost: { value: 0 }, lWet: { value: 0 }, lGloom: { value: 0 }, // 0..1: szron, mokro, mrok zjadający kolory
  };
  constructor(b?: Box) { if (b) { this.u.lLo.value.set(b.x0, b.y0, b.z0); this.u.lHi.value.set(b.x1, b.y1, b.z1); this.u.lAo.value = 1; } }
  lamps(spots: Vector3[], power: number, color?: Color) { const a = spots[0], b = spots[1]; if (a) this.u.lLampA.value.set(a.x, a.y, a.z, power); else this.u.lLampA.value.w = 0; if (b) this.u.lLampB.value.set(b.x, b.y, b.z, power); else this.u.lLampB.value.w = 0; if (color) this.u.lLampC.value.copy(color); }
  dim(power: number) { this.u.lLampA.value.w = power; if (this.u.lLampB.value.x || this.u.lLampB.value.y) this.u.lLampB.value.w = power; }
  /** Żyły ektoplazmy rozchodzące się po ścianach i meblach od punktu. slot 0 albo 1. */
  veins(slot: 0 | 1, at: Vector3, radius: number, color: Color, k: number) { const p = slot ? this.u.lPulB : this.u.lPulA, c = slot ? this.u.lPulBc : this.u.lPulAc; p.value.set(at.x, at.y, at.z, radius); c.value.set(color.r, color.g, color.b, k); }
  /** Miękko przejmuje światło innej komórki (człowiek przechodzi między pokojami). */
  follow(o: Cell, k: number) { const a = this.u, b = o.u; a.lLampA.value.lerp(b.lLampA.value, k); a.lLampB.value.lerp(b.lLampB.value, k); a.lLampC.value.lerp(b.lLampC.value, k); a.lAmb.value.lerp(b.lAmb.value, k); a.lPulA.value.lerp(b.lPulA.value, k); a.lPulAc.value.lerp(b.lPulAc.value, k); a.lFrost.value += (b.lFrost.value - a.lFrost.value) * k; a.lWet.value += (b.lWet.value - a.lWet.value) * k; a.lGloom.value += (b.lGloom.value - a.lGloom.value) * k; }
}
/** Świat poza domem: bez lampy, sama noc. */
export const OUT = new Cell();

const PARS = /* glsl */`
varying vec3 vLw; varying vec3 vLn;
uniform float lTime, lGame; uniform vec4 lLampA, lLampB, lPulA, lPulAc, lPulB, lPulBc; uniform vec3 lLampC, lAmb, lLo, lHi; uniform float lAo, lFrost, lWet, lGloom, lGrime;
${NOISE}
float l_boxAo(vec3 p, vec3 n){ if (lAo < .5) return 1.; vec3 a = max(p - lLo, 0.), b = max(lHi - p, 0.); float o = 1.; vec3 m = 1. - abs(n);
  o *= mix(1., smoothstep(-.12, .8, a.x), .55*m.x); o *= mix(1., smoothstep(-.12, .8, b.x), .55*m.x); o *= mix(1., smoothstep(-.1, .55, a.y), .6*m.y); o *= mix(1., smoothstep(-.12, .9, b.y), .6*m.y); o *= mix(1., smoothstep(-.2, 1.1, a.z), .55*m.z); return o; }
vec3 l_pulse(vec4 p, vec4 c){ if (c.w <= .001) return vec3(0.); float d = distance(vLw, p.xyz), r = p.w; float in_ = smoothstep(r, r*.55, d); if (in_ <= 0.) return vec3(0.);
  float v = l_vein(vLw*1.55 + vec3(0., -lGame*.12, 0.)); float front = smoothstep(.55, 0., abs(d - r*.86)); float run = .55 + .45*sin(d*5. - lGame*7.); return c.rgb * c.w * in_ * (v*(1.5*run + 1.8*front) + .045*front); }
`;
const LAMP = (n: string) => /* glsl */`if (${n}.w > .001) { vec3 l_to = ${n}.xyz - vLw; float l_d2 = dot(l_to, l_to); float l_d = sqrt(l_d2); IncidentLight l_il; l_il.color = lLampC * ${n}.w * l_boxAo(vLw, vLn) / (1. + l_d2*.55); l_il.direction = normalize((viewMatrix * vec4(l_to / l_d, 0.)).xyz); l_il.visible = true;
  float l_wrap = .22 * max(0., dot(normal, l_il.direction) * .5 + .5); RE_Direct(l_il, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); reflectedLight.directDiffuse += l_il.color * l_wrap * BRDF_Lambert(material.diffuseColor); }`;

export interface MatOpts {
  color?: string; rough?: number; metal?: number; glow?: string; glowPower?: number; map?: Texture; bumpMap?: Texture; bumpScale?: number; emissiveMap?: Texture;
  /** Brud i zacieki 0..1 (domyślnie 0.5). */ grime?: number;
  side?: Side; vertexColors?: boolean; flat?: boolean; opacity?: number;
  /** Atrybut `aux` (ao, glow, gloss, wisp) i `aux2` z rzeźbiarni. */ sculpted?: boolean;
  /** Dodatkowe uniformy i wstawki GLSL. */ extra?: { key: string; uniforms: Record<string, IUniform>; vertPars?: string; vert?: string; fragPars?: string; fragColor?: string; fragEmit?: string };
}
/**
 * Podstawowy materiał świata. Oświetla go lampa jego komórki, księżyc z cieniem i światła duchów.
 * vert: kod po `#include <begin_vertex>` (zmienna `transformed`), fragColor: po ustaleniu `diffuseColor`, fragEmit: dodaje do `totalEmissiveRadiance`.
 */
export function mat(cell: Cell, o: MatOpts = {}): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ color: o.color ?? '#ffffff', roughness: o.rough ?? 0.82, metalness: o.metal ?? 0, side: o.side ?? FrontSide, vertexColors: o.vertexColors ?? false, flatShading: o.flat ?? false });
  if (o.map) m.map = o.map; if (o.bumpMap) { m.bumpMap = o.bumpMap; m.bumpScale = o.bumpScale ?? 1; }
  if (o.glow) { m.emissive.set(o.glow); m.emissiveIntensity = o.glowPower ?? 1; } if (o.emissiveMap) m.emissiveMap = o.emissiveMap;
  if (o.opacity !== undefined && o.opacity < 1) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = false; }
  const grime = { value: o.grime ?? 0.5 }, x = o.extra, sc = !!o.sculpted;
  m.onBeforeCompile = (s: WebGLProgramParametersWithUniforms) => {
    Object.assign(s.uniforms, cell.u, { lTime: TIME, lGame: GAME, lGrime: grime, lNoise: { value: NOISE_TEX } }, x?.uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vLw; varying vec3 vLn; uniform float lTime;\n${sc ? 'attribute vec4 aux; attribute float flap; varying vec4 vAux;' : ''}\n${NOISE}\n${x?.vertPars ?? ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${sc ? 'vAux = aux; { vec3 l_f = position*3.; transformed += flap * .09 * (vec3(l_noise(l_f + vec3(lTime*1.7,0.,0.)), l_noise(l_f + vec3(0.,lTime*1.3,5.)), l_noise(l_f + vec3(3.,0.,lTime*1.9))) - .5); }' : ''}\n${x?.vert ?? ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 l_w = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nl_w = instanceMatrix * l_w;\n#endif\nvLw = (modelMatrix * l_w).xyz; vLn = normalize(mat3(modelMatrix) * objectNormal); }`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${PARS}\n${sc ? 'varying vec4 vAux;' : ''}\n${x?.fragPars ?? ''}`)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        float l_ao = l_boxAo(vLw, vLn); float l_n = l_fbm(vLw*2.3), l_n2 = l_noise(vLw*11.);
        ${sc ? 'l_ao = min(l_ao, 1.) * mix(1., vAux.x, .92);' : ''}
        { float g = lGrime * smoothstep(.42, .78, l_n + .22*l_n2 + .25*(1.-l_ao)); diffuseColor.rgb *= 1. - .62*g; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.82,.78,.62), g*.7); }
        ${x?.fragColor ?? ''}
        float l_fr = smoothstep(1. - lFrost*1.1, 1.18 - lFrost*1.1, l_fbm(vLw*3.1) + .28*pow(l_noise(vLw*26.),3.) + .2*(1.-l_ao)) * step(.001, lFrost);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62,.78,.9)*(.75+.5*l_n2), l_fr*.85);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3,.5,.2)))*vec3(.42,.5,.62), lGloom*.75);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${sc ? 'roughnessFactor = mix(.95, .16, vAux.z);' : ''} roughnessFactor = mix(roughnessFactor, .45, l_fr*.7); roughnessFactor = mix(roughnessFactor, .12, lWet * smoothstep(.35, .7, l_n + .2));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += l_pulse(lPulA, lPulAc) + l_pulse(lPulB, lPulBc);\n${x?.fragEmit ?? ''}`)
      .replace('#include <lights_fragment_end>', `${LAMP('lLampA')}\n${LAMP('lLampB')}\nreflectedLight.indirectDiffuse += lAmb * l_ao * BRDF_Lambert(material.diffuseColor) * PI * (.72 + .28*vLn.y);\n#include <lights_fragment_end>\nreflectedLight.directDiffuse *= mix(1., l_ao, .55); reflectedLight.directSpecular *= l_ao;`);
  };
  m.customProgramCacheKey = () => `licho:${sc ? 1 : 0}:${x?.key ?? ''}`;
  return m;
}
export const twoSided = DoubleSide;
