import { AddEquation, CustomBlending, FrontSide, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector2, type IUniform, type Object3D, type Side, type Texture } from 'three';
import { GAME, TIME } from './cell.ts';
import { NOISE_FAST, NOISE_TEX } from './glsl.ts';

/** Warstwa 1: wszystko, co widmowe. Rysuje się osobno, z miękkim przenikaniem przez geometrię i z załamaniem obrazu za sobą. */
export const FX_LAYER = 1;
export const toFx = <T extends Object3D>(o: T): T => { o.traverse(c => c.layers.set(FX_LAYER)); return o; };
export const FXU: Record<'fDepth' | 'fRes' | 'fNearFar' | 'fClock' | 'lNoise', IUniform> = { fDepth: { value: null as Texture | null }, fRes: { value: new Vector2(1, 1) }, fNearFar: { value: new Vector2(0.1, 100) }, fClock: GAME, lNoise: { value: NOISE_TEX } };

const HEAD = /* glsl */`
uniform sampler2D fDepth; uniform vec2 fRes, fNearFar; uniform float lTime, fClock;
float l_lin(float d){ float z = d*2.-1.; return 2.*fNearFar.x*fNearFar.y / (fNearFar.y + fNearFar.x - z*(fNearFar.y - fNearFar.x)); }
/* odległość sceny od kamery za tym pikselem */
float l_scene(){ return l_lin(texture2D(fDepth, gl_FragCoord.xy / fRes).r); }
/* 0 za ścianą, 1 przed nią, miękko na głębokości s */
float l_soft(float s){ return smoothstep(0., 1., (l_scene() - l_lin(gl_FragCoord.z)) / s); }
`;
/**
 * Materiał warstwy widmowej. Fragment ma zwrócić kolor PRZEMNOŻONY przez krycie: vec4(rgb, a).
 * a = 0 dodaje czyste światło, a = 1 zasłania tło (dym). Dostępne: lTime (zawsze płynie), fClock (staje w pauzie), l_noise, l_fbm, l_vein, l_curl, l_soft(s), l_scene().
 */
export function fxMat(o: { uniforms?: Record<string, IUniform>; vert: string; frag: string; side?: Side; defines?: Record<string, string> }) {
  return new ShaderMaterial({ uniforms: { ...FXU, lTime: TIME, ...o.uniforms }, defines: o.defines ?? {}, vertexShader: `uniform float lTime, fClock;\n${NOISE_FAST}\n${o.vert}`, fragmentShader: `${HEAD}\n${NOISE_FAST}\n${o.frag}`, side: o.side ?? FrontSide, depthTest: false, depthWrite: false, transparent: true, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor });
}
