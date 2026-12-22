import { Mesh, PlaneGeometry, type IUniform } from 'three';
import { OUT, mat } from '../../cell.ts';

/** Woda, która nigdzie nie płynie: kożuch rzęsy (0..1) i cienkie zmarszczki światła zamiast piany. */
export function stojaca(x0: number, x1: number, z0: number, z1: number, y: number, rzesa: number) {
  const uRzesa: IUniform<number> = { value: rzesa }, w = new Mesh(new PlaneGeometry(x1 - x0, z1 - z0, 1, 1), mat(OUT, { color: '#070c10', rough: 0.14, metal: 0.25, grime: 0, extra: { key: 'stojaca', uniforms: { uRzesa }, fragPars: 'uniform float uRzesa;', fragEmit: /* glsl */`{
    vec2 p = vLw.xz*vec2(1.1, 2.6) + vec2(lTime*.05, 0.); float a = l_noise(vec3(p, lTime*.16)), b = l_noise(vec3(p + vec2(.07, 0.), lTime*.16)), c = l_noise(vec3(p + vec2(0., .07), lTime*.16));
    float k = l_noise(vec3(vLw.xz*vec2(.42, .62), 7.)) + .3*l_noise(vec3(vLw.xz*2.3, 3.)) + .16*l_noise(vec3(vLw.xz*13., 5.)), r = smoothstep(1.2 - .75*uRzesa, 1.26 - .7*uRzesa, k);
    vec3 n = normalize(vec3((a-b)*1.9*(1.-r), 1., (a-c)*1.5*(1.-r))); normal = normalize((viewMatrix*vec4(n, 0.)).xyz);
    float s = pow(clamp(1. - abs(a - .52)*11., 0., 1.), 2.)*smoothstep(.42, .7, l_noise(vec3(vLw.xz*vec2(.5, .8), lTime*.07)));
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.030, .048, .018), vec3(.075, .10, .036), l_noise(vec3(vLw.xz*21., 1.))), r); roughnessFactor = mix(roughnessFactor, .95, r); metalnessFactor *= 1. - r;
    totalEmissiveRadiance += vec3(.022, .036, .044)*s*(1. - r) + vec3(.004, .007, .003)*r; }` } }));
  w.rotation.x = -Math.PI / 2; w.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); w.receiveShadow = true; return w;
}
