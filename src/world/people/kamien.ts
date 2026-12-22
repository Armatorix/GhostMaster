import { TetrahedronGeometry } from 'three';
import type { Skladacz } from './skladacz.ts';

/**
 * Kamienna skorupa w materiale ludzi. Jeden uniform `pKam`: 0..1 kamień pełznie od stóp do głowy, 1..2 skorupa łuszczy się od głowy w dół, 0 nic nie kosztuje.
 * Odłamki to kilkanaście trójkątów wszytych w siatkę: w spoczynku zwinięte do punktu, lot liczy im shader wierzchołków.
 */
export const KAMIEN = {
  vertPars: 'uniform float pKam; varying float vGruz;',
  vert: /* glsl */`vGruz = step(.99, flap) * step(.99, aux.w); if (vGruz > .5) { vec3 l_c = vec3(0., 1., 0.), l_o = (position - l_c)*10.; float l_q = (pKam - 1.)*1.15, l_h = aux.z, l_a = aux.x*18.85, l_y = .25 + 1.45*l_h, l_u = l_q - (1. - l_h)*.62 - .03;
      if (pKam <= 1. || l_u <= 0.) transformed = l_c; else { float l_v = .5 + 1.1*fract(aux.x*7.3), l_g = (l_v + sqrt(l_v*l_v + 19.6*l_y))/9.8, l_t = min(l_u, l_g), l_s = l_t*(7. + 9.*fract(aux.x*3.7)); vec3 l_d = vec3(sin(l_a), 0., cos(l_a)); l_o.xy = mat2(cos(l_s), sin(l_s), -sin(l_s), cos(l_s))*l_o.xy; l_o.yz = mat2(cos(l_a), sin(l_a), -sin(l_a), cos(l_a))*l_o.yz; transformed = l_d*(.17 + l_t*(.35 + .55*fract(aux.x*11.1))) + vec3(0., max(.012, l_y + l_v*l_t - 4.9*l_t*l_t), 0.) + l_o*smoothstep(2., 1.86, pKam); } }
    else if (pKam > 0.) transformed = mix(transformed, position, clamp(min(pKam*3., (2. - pKam)*2.), 0., 1.));`,
  fragPars: 'uniform float pKam; varying float vGruz;',
  /** Kolor: szarość z resztką rysunku stroju, plamy, spękania; na czole fali pęknięcia świecą. */
  fragColor: /* glsl */`float l_kam = 0., l_kr = 0., l_kz = 0.; if (pKam > 0.) { float h = clamp(vPat.y/1.95, 0., 1.), n1 = l_noise(vPat*7.), n2 = l_noise(vPat*23.), n3 = l_noise(vPat*71.);
      if (pKam <= 1.) { float e = pKam*1.3 - h - .2*n1 - .05*n2; l_kam = smoothstep(0., .035, e); l_kz = smoothstep(.16, 0., abs(e - .03)) * (1. - pKam*pKam); }
      else { vec3 l_c = vPat*8.5 + 1.6*vec3(n1, l_noise(vPat*7. + 3.7), l_noise(vPat*7. + 9.1)); float r = l_hash(floor(l_c)), e = r*.42 + (1. - h)*.62 + .06*n3 - (pKam - 1.)*1.22; l_kam = smoothstep(0., .02, e); l_kz = smoothstep(.09, 0., abs(e))*.35; }
      if (vGruz > .5) l_kam = 1.; float c1 = abs(l_noise(vPat*vec3(9., 6.5, 9.) + .6*n2) - .5), c2 = abs(l_noise(vPat*21. + 4.) - .5); l_kr = max(smoothstep(.028, .004, c1), .6*smoothstep(.03, .004, c2)*step(.45, n1));
      float l = sqrt(dot(max(diffuseColor.rgb, 0.), vec3(.3, .59, .11))); vec3 k = mix(vec3(.2, .2, .195), vec3(.4, .4, .39), .55*n1 + .45*n2) * (.5 + 1.05*l) * (.82 + .36*n3) * mix(.55, 1., vAux.x); k = mix(k, k*vec3(.82, .88, .7), smoothstep(.55, .8, l_noise(vPat*4.3 + 7.))*.7); k *= 1. - .82*l_kr; diffuseColor.rgb = mix(diffuseColor.rgb, k, l_kam); } vec3 l_sw = vec3(0.);`,
  /** Przed resztą świecenia: zapamiętuje to, co dodał pokój. */
  fragPrzed: 'l_sw = totalEmissiveRadiance;',
  /** Po reszcie: kamień nie świeci skórą ani włosami, jest matowy i chropowaty. */
  fragEmit: /* glsl */`if (l_kam > .001) { totalEmissiveRadiance = mix(totalEmissiveRadiance, l_sw, l_kam); roughnessFactor = mix(roughnessFactor, .94, l_kam); float hh = (.55*l_noise(vPat*31.) + .3*l_noise(vPat*78.) - .9*l_kr)*.0045*l_kam; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float d = dot(sx, r1); normal = normalize(abs(d)*normal - sign(d)*(dFdx(hh)*r1 + dFdy(hh)*r2)); }
    if (l_kz > .001) totalEmissiveRadiance += vec3(1., .078, .74) * l_kz * (.05 + .9*l_kr);`,
};

/** Odłamki skorupy: w `aux` mają ziarno (kierunek i moment odpadnięcia). */
export function gruz(S: Skladacz, ile = 11) {
  for (let i = 0; i < ile; i++) { const r = 0.0021 + 0.0026 * ((i * 7 % 11) / 11), g = new TetrahedronGeometry(1, 0); S.bryla(g, 'korzen', { col: '#8f8b84', ao: ((i * 0.618) % 1) * 0.98 + 0.01, gloss: (i + 0.5) / ile, odbl: 1, flap: 1, at: [-S.kosc('korzen').at[0], 1 - S.kosc('korzen').at[1], -S.kosc('korzen').at[2]], scale: [r * 1.5, r * 0.7, r * 1.2], rot: [i * 40, i * 77, 0] }); }
}
