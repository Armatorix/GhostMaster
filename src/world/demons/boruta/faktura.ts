import { BLADE, EDGE, GRIP } from '../../../sculpt/demons/boruta/miary.ts';

/** Drobna faktura ciała i stroju Boruty (patrz `faktura` w buo/ruch.ts). m: slot z rzeźby (M w glowa.ts), p: miejsce w spoczynku. */
const v3 = (v: readonly number[]) => `vec3(${v.map(x => x.toFixed(5)).join(',')})`;
export const GLSL = `const vec3 B_GRIP = ${v3(GRIP)}, B_GLOWNIA = ${v3(BLADE)}, B_OSTRZE = ${v3(EDGE)};` + /* glsl */`
bool b_is(float m, float k){ return abs(m - k) < .5; }
float b_r(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
/* wycięcie kontusza na piersi: ujemne wewnątrz, czyli na żupanie */
float b_klin(vec3 p){ return abs(p.x) - (.055 + .2*smoothstep(1.3, 1.86, p.y)); }
float b_petl(vec3 p){ if (p.y < 1.4 || p.y > 1.79) return 9.; float k = b_klin(p), y = (fract((p.y - 1.4)/.078) - .5)*.078; vec2 e = vec2(k - .108, y); return min(min(length(vec2(max(0., abs(k - .055) - .045), abs(y) - .0065)) - .0042, length(e) - .0115), abs(length(vec2(abs(e.x) - .001, abs(e.y) - .014)) - .009) - .0032); }
bool b_piers(vec3 p){ return abs(p.x) < .335 && p.z > .0 && p.y > 1.02 && p.y < 1.97; }
/* miejsce na materiale: na piersi wprost, na rękawie wzdłuż ręki i dookoła */
vec2 b_uv(vec3 p){ if (b_piers(p)) return p.xy; p.x = abs(p.x); vec3 a = vec3(.39,1.8,-.02), b = vec3(.64,1.47,-.05), c = vec3(.7,1.17,.13); bool up = dot(p - b, normalize(b - a) + normalize(c - b)) < 0.; vec3 o = up ? a : b, d = normalize(up ? b - a : c - b), q = p - o; float t = dot(q, d) + (up ? 0. : .415); q -= d*dot(q, d); vec3 e = normalize(cross(d, vec3(0.,0.,1.))), f = cross(d, e); return vec2(atan(dot(q, e), dot(q, f))*.085, t); }
float b_adam(vec2 q){ vec2 g = q/vec2(.115, .155); g.x += .5*mod(floor(g.y), 2.); vec2 f = fract(g) - .5; float r = length(f*vec2(1., 1.2)), a = atan(f.x, f.y); float kw = smoothstep(.05, -.03, r - (.27 + .12*abs(cos(a*3.)))), oko = smoothstep(.02, .06, abs(r - .12)); float pn = smoothstep(.05, .015, abs(length(f*vec2(.9, 1.)) - .46)); return clamp(kw*oko + pn*.7, 0., 1.); }
/* pasma włosów (gęstość f): na zwoju wąsa liczone po promieniu, dalej po wysokości, na brodzie po x */
float b_wlos(vec3 p, float f, float o){ vec3 q = vec3(abs(p.x), p.y, p.z); if (p.y < 2.035 && q.x < .13) return l_noise(vec3((p.x*1.1 + p.z*.4)*f + o, p.y*9., p.z*9.)); float w = smoothstep(.15, .2, q.x); return mix(l_noise(vec3((q.y - .12*q.x)*f + o, q.x*9., q.z*20.)), l_noise(vec3(length(q.xy - vec2(.237, 2.205))*f + o, atan(q.y - 2.205, q.x - .237)*1.6, q.z*20.)), w); }
float x_h(vec3 p, float m) {
  if (b_is(m, 1.)) return .0011*l_noise(p*210.) + .0016*l_fbm(p*70.) + .0012*(1. - abs(2.*l_noise(p*vec3(60.,95.,60.)) - 1.));
  if (b_is(m, 2.)) return .0022*l_noise(vec3(p.x*30., p.y*30., p.z*30.)) + .0016*l_noise(p*vec3(170.,40.,170.));
  if (b_is(m, 3.) || b_is(m, 4.)) { if (b_piers(p)) { float k = b_klin(p); if (k > 0. && k < .026) return .0035*sin(k*121.) + .0009*sin(p.y*900. + k*500.); if (k > 0.) { float pt = b_petl(p); if (pt < .006) return .006*smoothstep(.004, -.006, pt) + .0008*l_noise(p*300.); } if (k <= 0.) return .0006*b_adam(p.xy*.9) + .0004*l_noise(p*300.) - .003*smoothstep(-.02, 0., k); return .0008*l_noise(p*170.) + .0004*l_noise(p*vec3(130.,300.,130.)); }
    if (b_is(m, 4.)) return .0007*b_adam(b_uv(p)) + .0005*l_noise(p*280.); return .0008*l_noise(p*170.) + .0004*l_noise(p*vec3(130.,300.,130.)); }
  if (b_is(m, 5.)) return .006*l_noise(p*vec3(95.,16.,95.)) + .003*l_noise(p*vec3(190.,30.,190.));
  if (b_is(m, 6.)) return .0034*b_wlos(p, 230., 0.) + .002*b_wlos(p, 520., 3.);
  if (b_is(m, 7.)) return .0012*l_noise(p*120.) + .0005*l_noise(p*420.);
  if (b_is(m, 8.)) return .0009*l_noise(p*vec3(420.,60.,420.));
  if (b_is(m, 9.)) return .0018*l_noise(vec3(p.x*40. , p.y*330., p.z*40.));
  if (b_is(m, 10.)) return .0016*l_noise(p*130.) + .0012*(1. - abs(2.*l_noise(p*55.) - 1.));
  return .0004*l_noise(p*90.); }
void x_c(inout vec3 c, inout float r, vec3 p, float m, float h) {
  if (b_is(m, 1.)) { float v = 1. - abs(2.*l_noise(p*13. + 3.) - 1.); c *= .72 + .5*l_noise(p*36.); c = mix(c, c*vec3(.72,.62,.75), smoothstep(.86, .99, v)*.8); c = mix(c, c*1.22, smoothstep(.55, .85, l_noise(p*160.))*.4*x_far); r = clamp(r + .1 - .18*l_noise(p*90.), .3, 1.); }
  else if (b_is(m, 2.)) { c *= .6 + .7*l_noise(p*vec3(60.,20.,60.)); c = mix(c, c*2.1, smoothstep(.72, .95, l_noise(p*vec3(210.,34.,210.)))*.5*x_far); r = .4 + .25*l_noise(p*40.); }
  else if (b_is(m, 3.) || b_is(m, 4.)) { bool pi = b_piers(p); float k = b_klin(p); bool zup = pi ? k < 0. : b_is(m, 4.); float burn = smoothstep(.5, .68, l_fbm(p*4.2 + 8.) + .1*l_noise(p*30.));
    if (zup) { float ad = b_adam(pi ? p.xy*.9 : b_uv(p)); vec3 base = vec3(.33,.215,.085); c = mix(c, base, .8)*(.5 + .55*l_noise(p*18.)); c *= mix(.62, 1.35, ad); r = mix(.62, .36, ad); if (pi) c *= 1. - .75*smoothstep(-.05, -.004, k); else c *= .72; c = mix(c, vec3(.02,.013,.01), burn*(.35 + .5*x_far))*(1.7 - .7*x_far); }
    else if (pi && k < .026) { c = mix(vec3(.12,.07,.02), vec3(.62,.43,.15), .5 + .5*sin(p.y*900. + k*500.)*x_far)*(.55 + .6*l_noise(p*40.))*(.4 + .6*x_far); r = .38; }
    else if (pi && x_far > .15 && b_petl(p) < 0.) { c = vec3(.5,.34,.11)*(.45 + .8*l_noise(p*160.)); r = .35; }
    else { if (b_is(m, 4.)) c = vec3(.1,.018,.022); c *= .6 + .75*l_noise(p*130.)*x_far + .35*(1. - x_far); c = mix(c, c*vec3(1.5,1.2,1.05), smoothstep(.55, .8, l_fbm(p*5. + 2.))*.5); c = mix(c, vec3(.013,.009,.008), burn*(.4 + .5*x_far))*(1.8 - .8*x_far); r = .95; } }
  else if (b_is(m, 5.)) { c *= .3 + .8*l_noise(p*vec3(120.,20.,120.)); r = .95; }
  else if (b_is(m, 6.)) { float q = b_wlos(p, 300., 5.); c *= .4 + 1.1*q; c = mix(c, vec3(.3,.28,.26), smoothstep(.72, .9, b_wlos(p, 160., 9.))*.55); r = .42 + .3*q; }
  else if (b_is(m, 7.)) { c *= .55 + .75*l_noise(p*55.); r = .24 + .4*l_noise(p*70.); }
  else if (b_is(m, 8.)) { c *= .7 + .4*l_noise(p*vec3(300.,40.,300.)); }
  else if (b_is(m, 9.)) { c *= .55 + .7*l_noise(vec3(p.x*30., p.y*260., p.z*30.)); }
  else if (b_is(m, 10.)) { c *= .55 + .7*l_noise(p*75.); }
  else { float d = l_fbm(vec3(p.x*26., p.y*13., p.z*26.) + 2.*l_noise(p*11.)); c = mix(vec3(.13,.13,.135), vec3(.5,.49,.46), smoothstep(.35, .7, d)); r = .2 + .2*d; } }
/* żar chodzi po nadpalonych miejscach sukna */
vec3 x_e(vec3 p, float m, float h) { if (b_is(m, 11.)) { vec3 q = p - B_GRIP; float t = dot(q, B_GLOWNIA), e = dot(q, B_OSTRZE) + .13*t*t/.81; return mix(sFlux, sFlux2, .5)*smoothstep(.004, .024, e)*step(.05, t)*(.12 + 2.2*sPower)*(.6 + .6*l_noise(vec3(t*9. - lTime*2.5, e*60., 1.))); } if (!(b_is(m, 3.) || b_is(m, 4.))) return vec3(0.); float b = l_fbm(p*4.2 + 8.) + .1*l_noise(p*30.), e = smoothstep(.5, .512, b)*smoothstep(.54, .518, b), w = smoothstep(.55, .8, l_noise(p*5. + vec3(0., -lTime*.25, sSeed))); return mix(vec3(1.,.22,.03), sFlux, .35 + .5*sPower)*e*w*(.22 + 1.2*sPower); }
float x_s(float m) { return b_is(m, 7.) ? 1. : b_is(m, 6.) || b_is(m, 5.) ? .16 : b_is(m, 1.) ? .34 : b_is(m, 2.) ? .55 : b_is(m, 11.) ? .5 : .62 - .38*x_far; }
`;
