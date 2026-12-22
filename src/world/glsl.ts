import { Data3DTexture, DataUtils, HalfFloatType, LinearFilter, RedFormat, RepeatWrapping } from 'three';
import { seeded } from './units.ts';

/** Wspólne kawałki GLSL. Nazwy mają przedrostek l_, żeby nie zderzały się z three.js. */
export const NOISE = /* glsl */`
float l_hash(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float l_noise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(l_hash(i),l_hash(i+vec3(1,0,0)),f.x),mix(l_hash(i+vec3(0,1,0)),l_hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(l_hash(i+vec3(0,0,1)),l_hash(i+vec3(1,0,1)),f.x),mix(l_hash(i+vec3(0,1,1)),l_hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float l_fbm(vec3 p){ return l_noise(p)*.5 + l_noise(p*2.03+7.1)*.25 + l_noise(p*4.1+3.7)*.125 + .0625; }
/* cienkie żyły: 1 na nitce, 0 poza nią */
float l_vein(vec3 p){ vec3 w = vec3(l_noise(p*1.3+4.), l_noise(p*1.3+9.), l_noise(p*1.3+17.)); float a = abs(l_noise(p*1.7 + w*1.6)*2.-1.); float b = abs(l_noise(p*3.9 + w*2.2 + 5.)*2.-1.); return max(pow(1.-a, 9.), .6*pow(1.-b, 11.)); }
/* pole prądu bez źródeł: wirujący flux */
vec3 l_curl(vec3 p){ float e = .15; vec3 a = vec3(l_noise(p), l_noise(p+31.4), l_noise(p+67.9));
  vec3 dx = vec3(l_noise(p+vec3(e,0,0)), l_noise(p+31.4+vec3(e,0,0)), l_noise(p+67.9+vec3(e,0,0))) - a, dy = vec3(l_noise(p+vec3(0,e,0)), l_noise(p+31.4+vec3(0,e,0)), l_noise(p+67.9+vec3(0,e,0))) - a, dz = vec3(l_noise(p+vec3(0,0,e)), l_noise(p+31.4+vec3(0,0,e)), l_noise(p+67.9+vec3(0,0,e))) - a;
  return vec3(dy.z-dz.y, dz.x-dx.z, dx.y-dy.x) / e; }
`;

const N3 = 64;
/** Szum w teksturze 3D (powtarza się co 64 jednostki). Ten sam rozkład co `l_noise` z rachunku, a kilka razy tańszy. */
export const NOISE_TEX = (() => {
  const rnd = seeded(77), a = new Uint16Array(N3 ** 3); for (let i = 0; i < a.length; i++) a[i] = DataUtils.toHalfFloat(rnd());
  const t = new Data3DTexture(a, N3, N3, N3); t.format = RedFormat; t.type = HalfFloatType; t.minFilter = t.magFilter = LinearFilter; t.wrapS = t.wrapT = t.wrapR = RepeatWrapping; t.unpackAlignment = 2; t.needsUpdate = true; return t;
})();
/** To samo API co NOISE, ale czyta szum z tekstury: materiał musi dostać uniform `lNoise` = NOISE_TEX. */
export const NOISE_FAST = NOISE.replace(/float l_noise[\s\S]*?float l_fbm/, `uniform highp sampler3D lNoise;
float l_noise(vec3 p){ vec3 i = floor(p), f = p - i; return texture(lNoise, (i + f*f*(3.-2.*f) + .5) / ${N3}.).r; }
float l_fbm`);
