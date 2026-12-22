import { DoubleSide, type IUniform, type MeshStandardMaterial } from 'three';
import { OGIEN_GLSL, OKO, USTA_W, WEGIEL } from '../../../sculpt/demons/zima/miara.ts';
import { mat, type Cell } from '../../cell.ts';
import type { Ghost } from '../../spectral.ts';

/** Stan Marzanny, który czytają wszystkie jej shadery. */
export interface Zima {
  /** 0..1: szron na całym ciele (nagłe zamarznięcie). */ zMroz: IUniform<number>;
  /** 0..1: ile płótna twarzy wypaliło się wokół węgla. */ zSpal: IUniform<number>;
  /** Żar w szparach: 0 zgaszony, 1 zwykły, 2 rozdmuchany. */ zZar: IUniform<number>;
  /** 0..1: jak bardzo szeroko otwarty jest szew ust. */ zUsta: IUniform<number>;
}
export const zima = (): Zima => ({ zMroz: { value: 0 }, zSpal: { value: 0 }, zZar: { value: 1 }, zUsta: { value: 0 } });
const f = (x: number) => x.toFixed(4);

const WSPOLNE = /* glsl */`uniform float zMroz, zSpal, zZar, zUsta; ${OGIEN_GLSL}
/* x: odległość do pęknięcia, y: numer bryłki */
vec2 z_kom(vec3 p){ vec3 g = floor(p - .5), m = vec3(0.); float a = 9., b = 9.; for (int i = 0; i < 8; i++) { vec3 c = g + vec3(float(i & 1), float((i >> 1) & 1), float((i >> 2) & 1)), v = c + .12 + .76*vec3(l_hash(c + .5), l_hash(c + 19.7), l_hash(c + 41.3)) - p; float d = dot(v, v); if (d < a) { b = a; a = d; m = c; } else if (d < b) b = d; } return vec2(sqrt(b) - sqrt(a), l_hash(m + 5.3)); }
/* płótno twarzy wypala się od węgla */
float z_wypal(vec3 p){ if (zSpal < .003 || p.z < -.03) return -1.; float d = distance(p, vec3(${WEGIEL.map(f).join(', ')})); return zSpal*.52 - d - .07*(l_fbm(p*17.) - .45) - .012*l_noise(p*90.); }
/* pęknięcia zwęglenia: powyginane, nierównej szerokości */
vec2 z_pek(vec3 p, float g){ p += (vec3(l_noise(p*9.), l_noise(p*9. + 5.), l_noise(p*9. + 11.)) - .5)*.075; vec2 k = z_kom(p*g); k.x += .16*(l_noise(p*31.) - .35); return k; }
/* szron: pełznie płatami z kryształkami na brzegu */
float z_szron(vec3 p){ if (zMroz < .002) return 0.; float n = l_fbm(p*4.3)*.8 + .2*pow(l_noise(p*31.), 2.); return smoothstep(0., .13, zMroz*1.25 - n - .02); }
void z_mroz(inout vec3 c, inout float r, vec3 p, float k){ float n = l_noise(p*70.); c = mix(c, vec3(.30,.42,.50)*(.55 + .75*n), k*.86); r = mix(r, .42 + .3*n, k); }
/* oddech żaru: fala idzie w górę ciała */
float z_oddech(vec3 p){ return .35 + .65*l_noise(vec3(p.x*3., p.y*2.2 - lTime*.55, p.z*3. + lTime*.13)); }`;

/** Faktura rzeźbionych części: m = `slot` z rzeźby (0 słoma, 1 płótno, 2 drewno, 3 twarz, 4 guzik, 5 węgiel, 6 włosy, 7 kwiaty). */
export const FAKTURA = /* glsl */`${WSPOLNE}
float z_dl(vec3 p){ return step(.19, abs(p.x))*step(1.4, p.y); }
float x_h(vec3 p, float m) {
  if (m < .5) { vec3 q = mix(vec3(p.x*110., p.y*7., p.z*110.), vec3(p.x*7., p.y*110., p.z*110.), z_dl(p)); return .0052*l_noise(q) + .0022*l_noise(q*2.3) - .004*z_ogien(p)*smoothstep(.2, 0., z_pek(p, 26.).x); }
  if (m < 1.5) return .0012*x_far*max(l_noise(vec3(p.x*380., p.y*40., 1.)), l_noise(vec3(p.x*40., p.y*380., 7.))) + .0026*l_noise(p*26.);
  if (m < 2.5) { vec3 q = mix(vec3(p.x*90., p.y*8., p.z*90.), vec3(p.x*8., p.y*90., p.z*90.), step(.15, abs(p.x))); return .003*l_noise(q) + .001*l_noise(q*2.7); }
  if (m < 3.5) return .0005*l_noise(p*60.) - .0011*smoothstep(.05, 0., z_kom(p*19. + .3*l_noise(p*20.)).x)*smoothstep(.5, .66, l_noise(p*7. + 2.));
  if (m < 4.5) return .0006*l_noise(p*90.);
  if (m < 5.5) { vec2 a = z_pek(p*1.3, 44.); return .003*a.y + .002*smoothstep(0., .2, a.x); }
  if (m < 6.5) return .0036*l_noise(vec3(p.x*190., p.y*16., p.z*190.)) + .0012*l_noise(vec3(p.x*400., p.y*30., p.z*400.));
  return .0016*l_noise(p*70.);
}
/* rysunek dziecka: kredka i węgiel drukarski, z przerwami tam, gdzie nitka jest wyżej */
float z_kreska(vec2 p, vec2 a, vec2 b, float w){ vec2 d = b - a; return smoothstep(w, w*.45, length(p - a - d*clamp(dot(p - a, d)/dot(d, d), 0., 1.))); }
float z_dziura(vec3 p){ vec2 e = p.xy - vec2(${f(OKO[0] + 0.002)}, ${f(OKO[1])}); float n = l_noise(vec3(p.xy*150., 2.)) - .5; return p.z > .06 ? smoothstep(-.0006, .0006, .0265 + .006*n - length(e*vec2(.92, 1.3))) : 0.; }
void x_c(inout vec3 c, inout float r, vec3 p, float m, float h) {
  float og = z_ogien(p);
  if (m < .5) { c *= .28 + 1.5*smoothstep(.0008, .0062, h); r = mix(r, .72, og); c *= 1. - .5*og*smoothstep(.14, 0., z_pek(p, 26.).x); }
  else if (m < 1.5) { float dz = z_dziura(p), wy = z_wypal(p), sz = abs(p.y - (1.968 + 3.1*p.x*p.x + .004*sin(p.x*70.))), wn = step(abs(p.x), ${f(USTA_W)})*step(.05, p.z);
    if (dz > .5 || wy > 0. || (zUsta > .02 && wn > .5 && sz < .0042*min(1., zUsta*8.)*sqrt(max(0., 1. - pow(p.x/${f(USTA_W)}, 2.))))) discard;
    float nit = l_noise(vec3(p.xy*320., 3.)), kr = smoothstep(.2, .55, nit + .25*l_noise(vec3(p.xy*60., 8.))), fr = step(.05, p.z); vec2 q = p.xy; c *= .62 + .62*smoothstep(.0004, .0032, h);
    /* zacieki rzeki od dołu, osmalenie od węgla */ c *= mix(vec3(1.), vec3(.5,.56,.5), smoothstep(.45, .7, l_noise(vec3(p.x*26., p.y*4., p.z*26.)))*smoothstep(2.12, 1.93, p.y)*.8);
    /* policzki: zamaszyste kółka kredką */ for (int i = 0; i < 2; i++) { float s = i == 0 ? 1. : -1.; vec2 e = q - vec2(s*.093, 2.008); float k = length(e)*(1. + .1*sin(atan(e.y, e.x)*3. + s)), sk = .5 + .5*sin((e.x*.8 + e.y)*520. + 9.*l_noise(vec3(e*60., s))); c = mix(c, vec3(.20,.018,.016), smoothstep(.034, .028, k)*fr*(.35 + .65*kr)*(.45 + .5*sk)); }
    /* rzęsy, brwi i nos węglem */ float k = 0.; for (int i = 0; i < 6; i++) { float a = .35 + float(i)*.48; vec2 d = vec2(cos(a), sin(a)); k = max(k, z_kreska(q, vec2(.05, 2.074) + d*.036, vec2(.05, 2.074) + d*(.054 + .006*sin(float(i)*4.)), .0033)); k = max(k, z_kreska(q, vec2(-.058, 2.072) + d*.034, vec2(-.058, 2.072) + d*(.053 + .006*cos(float(i)*3.)), .0033)); }
    k = max(k, z_kreska(q, vec2(.022, 2.15), vec2(.092, 2.142), .0058)); k = max(k, z_kreska(q, vec2(-.026, 2.14), vec2(-.09, 2.158), .0058)); k = max(k, z_kreska(q, vec2(.004, 2.05), vec2(-.012, 2.012), .0044)); k = max(k, z_kreska(q, vec2(-.012, 2.012), vec2(.01, 2.01), .0044)); c = mix(c, vec3(.010,.009,.010), k*fr*(.35 + .65*kr)*.96);
    /* ciemna szpara szwu */ c *= 1. - .85*smoothstep(.006, .001, sz)*wn;
    float sm = smoothstep(.1, .02, distance(p, vec3(${WEGIEL.map(f).join(', ')})) - .03 + .04*l_noise(p*30.))*.75; sm = max(sm, .55*og*smoothstep(.4, .7, l_noise(p*12.))); sm = max(sm, smoothstep(-.035, 0., wy)); c = mix(c, vec3(.010,.009,.009), sm); c *= 1. - .8*smoothstep(.006, 0., length((p.xy - vec2(${f(OKO[0] + 0.002)}, ${f(OKO[1])}))*vec2(.92, 1.3)) - .0265)*fr*step(0., p.x); r = .92; }
  else if (m < 2.5) c *= .4 + 1.1*smoothstep(.0006, .0034, h);
  else if (m < 3.5) { c *= .86 + .22*l_noise(p*24.); c = mix(c, vec3(.05,.10,.14), .55*l_vein(p*7.)); r = .24; }
  else if (m < 4.5) r = .3;
  else if (m < 5.5) { { vec2 a = z_pek(p*1.3, 44.); c *= .35 + 1.1*a.y; r = .3 + .4*a.y; } }
  else if (m < 6.5) c *= .3 + 1.35*smoothstep(.0006, .0042, h);
  else c *= .7 + .55*l_noise(p*44.);
  /* lewa strona stoi w wodzie: ciemniejsza i lśniąca, na grzbietach szron */
  if (m < .5 || m > 5.5) { float lo = smoothstep(.03, .2, p.x); c *= mix(vec3(1.), vec3(.55,.62,.62), lo); r = mix(r, .3, lo*.7); float s2 = lo*smoothstep(.5, .72, l_noise(p*21.) + .25*l_noise(p*80.)); z_mroz(c, r, p, s2*.75); }
  z_mroz(c, r, p, z_szron(p)*(m > 2.5 && m < 3.5 ? .3 : 1.));
}
vec3 x_e(vec3 p, float m, float h) {
  vec3 e = vec3(0.); float cz = 1. - z_szron(p);
  if (m < .5 || (m > 5.5 && m < 6.5)) { float og = z_ogien(p); if (og > .05) { vec2 a = z_pek(p, 26.); float go = smoothstep(.36, .7, l_noise(p*7.5 + 3.))*og*z_oddech(p)*zZar; e += (mix(sFlux, sFlux2, .3)*smoothstep(.07, -.04, a.x)*1.15 + sFlux*smoothstep(.36, 0., a.x)*.14)*go*cz; } }
  else if (m < 1.5) { float w = z_wypal(p); if (w > -.03) e += mix(sFlux, sFlux2, .6)*smoothstep(-.016, 0., w)*2.6; e += vec3(.013,.012,.010); }
  else if (m > 2.5 && m < 3.5) e += vec3(.030,.046,.055)*(1. + 1.6*zSpal)*(.6 + .4*vAux.x) + sFlux*.35*smoothstep(.03, 0., z_kom(p*19. + .3*l_noise(p*20.)).x)*smoothstep(.5, .66, l_noise(p*7. + 2.))*(.4 + zSpal);
  else if (m > 4.5 && m < 5.5) { vec2 a = z_pek(p*1.3, 44.); float gl = z_oddech(p*2.)*smoothstep(.3, .75, l_noise(p*40. + lTime*.2)); e += (mix(sFlux, sFlux2, .35)*smoothstep(.09, -.05, a.x)*1.7 + sFlux*smoothstep(.45, 0., a.x)*.22)*gl*zZar*cz + sFlux*.012*zZar; }
  return e + sFlux*.05*zMroz*z_szron(p);
}
float x_s(float m) { return (m < .5 ? .55 : m < 1.5 ? .22 : m < 2.5 ? .4 : m < 3.5 ? .5 : .25)/(1. + 1.4*sPower); }
`;

const PARS = 'uniform vec3 sFlux, sFlux2; uniform float sShow, sPower, sBody, sSeed; varying vec3 vBp; varying vec2 vSu; varying float vPc;';
/** Wciąganie ciała do pieczęci: ten sam wzór co w spectral.ts, żeby strój nie został w pokoju. */
const WSYS = /* glsl */`#include <skinning_vertex>
 if (sPull.w > .001) { float l_p = smoothstep(0., 1., clamp(sPull.w*1.75 - l_noise(position*2.4 + sSeed)*.55 - l_noise(position*6.5)*.2, 0., 1.)), l_a = l_p*3.4; vec2 l_z = mat2(cos(l_a), sin(l_a), -sin(l_a), cos(l_a)) * transformed.xz * (1. - .86*l_p); transformed = vec3(l_z.x, mix(transformed.y, .95 + (transformed.y - .95)*.45, l_p), l_z.y) + sPull.xyz*l_p; }`;
const wsys = (m: MeshStandardMaterial, dodaj: string) => { const base = m.onBeforeCompile; m.onBeforeCompile = (q, r) => { base.call(m, q, r); q.vertexShader = q.vertexShader.replace('uniform float lTime;', `uniform float lTime; uniform vec4 sPull; ${dodaj}`).replace('#include <skinning_vertex>', WSYS); }; };
/**
 * Strój ludowy, wstążki, wodorosty i zioła: jeden materiał na wszystko, rodzaj jest w całkowitej części `piece`, ziarno w ułamku.
 * 0 kiecka, 1 halka, 2 zapaska, 3 gorset, 4 rękaw, 5 kryza, 6 wstążka, 7 wodorost, 8 kłos, 9 strzęp, 10 włóczka szwów.
 */
export function strojMat(cell: Cell, g: Ghost, z: Zima) {
  const m = mat(cell, { sculpted: true, vertexColors: true, grime: 0.12, extra: { key: 'marzanna:stroj', uniforms: { ...(g as unknown as Record<string, IUniform>), ...(z as unknown as Record<string, IUniform>) },
    vertPars: PARS + ' attribute float piece;', fragPars: PARS + WSPOLNE + /* glsl */`
      float z_h1(float x){ return fract(sin(x*91.7)*4375.5); }
      float z_kwiat(vec2 p, float R, float n){ float r = length(p), a = atan(p.y, p.x); return smoothstep(.006, -.006, r - R*(.62 + .38*abs(cos(a*n*.5)))); }
      float z_lisc(vec2 p, vec2 a, vec2 b, float w){ vec2 d = b - a; float t = clamp(dot(p - a, d)/dot(d, d), 0., 1.); return smoothstep(.004, -.004, length(p - a - d*t) - w*sin(3.1416*t)); }
      /* haft w metrach: bukiet symetryczny jak wycinanka. zwraca numer barwy: 0 nic, 1 kwiat, 2 środek, 3 liść */
      float z_haft(vec2 p){ p.x = abs(p.x); float c = 0.; if (z_lisc(p, vec2(0.,-.07), vec2(.075,-.03), .016) + z_lisc(p, vec2(.03,-.055), vec2(.12,-.075), .014) + z_lisc(p, vec2(0.,.0), vec2(.05,.075), .013) > .5) c = 3.; if (z_kwiat(p - vec2(0.,.0), .046, 8.) > .5) c = 1.; if (z_kwiat(p - vec2(.105,-.012), .03, 6.) > .5) c = 1.; if (z_kwiat(p - vec2(.066,.088), .02, 5.) > .5) c = 1.; if (min(length(p), min(length(p - vec2(.105,-.012)) + .004, length(p - vec2(.066,.088)) + .007)) < .014) c = 2.; return c; }
      vec3 z_pas(float x){ x = fract(x); vec3 a = vec3(.075,.013,.012), b = vec3(.020,.034,.022), k = vec3(.011,.010,.012), o = vec3(.20,.125,.042), w = vec3(.24,.21,.155), s = vec3(.032,.015,.030); return x < .27 ? a : x < .32 ? o : x < .37 ? k : x < .56 ? b : x < .60 ? w : x < .72 ? s : x < .76 ? o : x < .8 ? k : x < .95 ? mix(a, k, .55) : w; }`,
    vert: /* glsl */`vBp = position; vSu = uv; vPc = piece; { float z_f = flap*(1. - zMroz); transformed += normal*z_f*.05*(sin(uv.y*6. - lTime*2.3 + piece*17.) + .5*sin(uv.y*11. - lTime*3.7 + uv.x*4. + piece*9.)); }`,
    fragColor: /* glsl */`float z_t = floor(vPc), z_s = fract(vPc), u = vSu.x, v = vSu.y, l_a = 1., l_burn = 0., z_rg = .9; vec3 z_c = diffuseColor.rgb; float z_og = z_ogien(vBp), z_n = l_fbm(vBp*8. + z_s*9.), z_sp = l_noise(vec3(vBp.x*170. + vBp.z*170., vBp.y*20., 1.))*.5 + l_noise(vec3((vBp.x + vBp.z)*20., vBp.y*170., 5.))*.5, z_k = 0.;
      if (z_t < .5) { z_c = z_pas(u*11. + .02*sin(v*9.)); float z = v*40.; if (v > .8) { float q = fract(u*56.) - .5, y = (v - .8)/.2; z_c = y < .12 ? vec3(.20,.125,.042) : y < .62 ? mix(vec3(.010,.009,.011), vec3(.22,.045,.035), smoothstep(.16, .1, abs(y - .37 - .3*(abs(q) - .25)))) : y < .7 ? vec3(.20,.125,.042) : vec3(.018,.012,.014); } z_k = .32 + .75*v; l_a = smoothstep(1., .985, v + .02*l_noise(vec3(u*90., 1., 2.))); }
      else if (z_t < 1.5) { z_c = vec3(.30,.275,.225); float x = fract(u*34.) - .5, y = (v - .8)/.2; if (y > 0.) { float q = length(vec2(x*.62, y - .52)); l_a = max(smoothstep(.02, .05, abs(q - .2)*-1. + .09), max(step(y, .22), step(abs(q), .07))); l_a = max(l_a, smoothstep(.16, .1, abs(x))*step(y, .4)); l_a *= smoothstep(.98, .93, y + .28*abs(x)*2.*.6); } z_k = .3 + .85*v; }
      else if (z_t < 2.5) { z_c = vec3(.30,.268,.21); vec2 p = vec2((u - .5)*.56, (1. - v)*.6); float h = z_haft((p - vec2(0., .175))*.92); vec2 r = vec2(abs(fract(u*7.) - .5), 0.); if (h < .5 && p.y < .075 && p.y > .02) { vec2 q = vec2((fract(u*9.) - .5)*.062, p.y - .047); h = z_kwiat(q, .018, 6.) > .5 ? 1. : abs(p.y - .047) < .004 ? 3. : 0.; } float nit = .55 + .6*l_noise(vec3(vBp.xy*300., 2.)); if (h > .5) z_c = (h < 1.5 ? vec3(.26,.035,.030) : h < 2.5 ? vec3(.25,.15,.045) : vec3(.030,.055,.040))*nit; if (p.y < .016) z_c = vec3(.16,.022,.020); z_k = .22 + .95*v; l_a = smoothstep(0., .012, min(u, 1. - u))*smoothstep(1., .99, v + .012*sin(u*150.)); }
      else if (z_t < 3.5) { z_c = vec3(.016,.017,.024); float x = vBp.x, fr = step(0., vBp.z); vec2 p = vec2(abs(x) - .068, vBp.y - 1.43); float h = max(z_kwiat(p, .032, 7.), z_kwiat(p - vec2(-.012,-.09), .022, 6.)); if (fr > .5) { z_c = mix(z_c, vec3(.24,.035,.03), h); z_c = mix(z_c, vec3(.22,.14,.04), step(min(length(p), length(p - vec2(-.012,-.09))), .009)); z_c = mix(z_c, vec3(.03,.06,.04), max(z_lisc(p, vec2(0.,-.02), vec2(.03,-.075), .011), z_lisc(p, vec2(0.,.02), vec2(.02,.09), .011))*(1. - h)); float y = vBp.y*24., k = abs(fract(y) - .5)*2.; float la = smoothstep(.0045, .003, abs(abs(x) - .026*k))*step(abs(x), .028)*step(vBp.y, 1.555)*step(1.2, vBp.y); z_c = mix(z_c, vec3(.32,.28,.2), smoothstep(.024, .018, abs(x))*.85); z_c = mix(z_c, vec3(.19,.03,.028), la); z_c = mix(z_c, vec3(.20,.125,.042), smoothstep(.004, .002, abs(abs(x) - .031))); } z_c = mix(z_c, vec3(.20,.125,.042), smoothstep(.02, .0, v - .0)*0. + step(.955, v)); float top = 1.615 - .085*fr*smoothstep(.11, .02, abs(x)) ; l_a = smoothstep(.0, .004, top - vBp.y); z_k = .75; }
      else if (z_t < 4.5) { z_c = vec3(.29,.262,.21); float b = smoothstep(.02, .0, abs(v - .34) - .05); vec2 q = vec2(fract(u*8.) - .5, (v - .34)*9.); if (b > .5) z_c = z_kwiat(q*.1, .036, 6.) > .5 ? vec3(.26,.035,.03) : abs(abs(v - .34) - .045) < .006 ? vec3(.05,.02,.02) : z_c; if (v > .86 && v < .885) z_c = vec3(.2,.03,.028); if (v > .9) { float x = fract(u*16.) - .5; l_a = smoothstep(1., .97, v + .07*abs(x)*2.) * (1. - step(length(vec2(x, (v - .95)*9.)), .17)); } z_k = .25 + 1.15*v; }
      else if (z_t < 5.5) { z_c = vec3(.31,.28,.22); float x = fract(u*40.) - .5; l_a = smoothstep(1., .95, v + .16*abs(x)*2.)*(1. - step(length(vec2(x, (v - .78)*3.)), .2)); if (abs(v - .56) < .025) z_c = vec3(.2,.03,.028); z_k = .5; }
      else if (z_t < 6.5) { float q = z_h1(floor(z_s*40.)), p = abs(u - .5)*2.; z_c *= .75 + .5*l_noise(vec3(u*30., v*5., z_s*9.)); z_c = mix(z_c, z_c*vec3(2.1,1.7,1.1) + .02, smoothstep(.12, .06, abs(p - .62))); float w = abs(fract(v*12.) - .5)*2.; if (q > .45) z_c = mix(z_c, vec3(.24,.2,.12), smoothstep(.5, .4, p + w*.7)); l_a = smoothstep(0., .06, min(u, 1. - u))*step(v + .06*p, .99); z_k = .35 + .8*v; }
      else if (z_t < 7.5) { float x = (u - .5)*2., w = (.28 + .34*sin(3.1416*min(1., v*.9 + .1)))*(1. + .28*sin(v*37. + z_s*20.)); float n = l_noise(vec3(v*14., z_s*20., 1.)); l_a = smoothstep(w, w - .12, abs(x + .35*sin(v*9. + z_s*30.))); z_c *= .5 + .9*l_noise(vec3(u*9., v*26., z_s*7.)); z_c = mix(z_c, z_c*2.2, smoothstep(.1, .02, abs(x + .35*sin(v*9. + z_s*30.)))); l_a *= smoothstep(1., .9, v + .3*n*v); z_rg = .16; }
      else if (z_t < 8.5) { float x = (u - .5)*2.; if (v < .42) l_a = smoothstep(.10, .05, abs(x)); else { float y = (v - .42)/.4, k = y*9., ro = floor(k) + step(0., x)*.5, fx = fract(k + step(0., x)*.5) - .5; float zi = smoothstep(.36, .28, length(vec2((abs(x) - .17)*1.5, fx*.62)))*step(y, 1.)*step(0., y); float an = 0.; for (int i = 0; i < 5; i++) { float a = float(i)*.11 + .06; an = max(an, smoothstep(.035, .012, abs(abs(x) - .2 - (v - .5 - float(i)*.055)*a*3.4))*step(.5 + float(i)*.055, v)*smoothstep(1., .9, v + .1*z_h1(float(i) + z_s*9.))); } l_a = max(zi, max(an*.9, smoothstep(.07, .03, abs(x))*step(v, .84))); z_c *= mix(.8, 1.25, zi*step(.0, fx)); } z_k = .12; }
      else if (z_t > 9.5) { if (z_wypal(vBp) > -.004) discard; z_c *= .7 + .6*l_noise(vBp*240.); }
      else { float x = (u - .5)*2.; float e = .9 - .5*l_noise(vec3(u*5., z_s*30., 1.)) - .25*l_noise(vec3(u*19., z_s*9., 4.)); l_a = smoothstep(e, e - .05, v)*smoothstep(1., .85, abs(x) + .3*l_noise(vec3(v*8., z_s*9., 2.))); z_k = .3 + .5*v; l_burn = smoothstep(e - .09, e, v)*z_og; }
      z_c *= mix(1., .7 + .6*z_sp, 1. - smoothstep(.0012, .005, length(fwidth(vBp)))); z_c *= mix(vec3(1.), vec3(.46,.44,.36), smoothstep(.42, .74, z_n)*.75);
      /* ogień wyżarł prawą stronę: dziury, zwęglony brzeg, żar */ float z_e = z_og*z_k*(z_t > 7.5 && z_t < 8.5 ? .2 : 1.) - (z_n*1.35 - .1) + .12*(l_noise(vBp*37.) - .5); if (z_t > 9.5) { z_c *= 1. - .5*z_og; } else if (z_t < 5.5 || z_t > 7.5) { l_a *= smoothstep(.02, -.01, z_e); z_c = mix(z_c, vec3(.008,.007,.007), max(smoothstep(-.3, -.05, z_e), .72*z_og)); l_burn = max(l_burn, smoothstep(-.04, .0, z_e)*z_og*smoothstep(.3, .62, l_noise(vBp*9. + 4.))); } else if (z_t < 6.5) { z_c = mix(z_c, vec3(.008), .85*z_og); l_a *= smoothstep(1., .96, v*(1. + 1.1*z_og) + .2*z_n*z_og); l_burn = z_og*smoothstep(.84, .98, v*(1. + 1.1*z_og) + .2*z_n*z_og); }
      /* rzeka: lewa strona mokra, zacieki, szron od dołu */ float z_l = smoothstep(.02, .24, vBp.x); z_c *= mix(vec3(1.), vec3(.5,.6,.64), z_l*.8); z_rg = mix(z_rg, .34, z_l*.75); float z_m = max(z_szron(vBp), z_l*smoothstep(.42, 1.05, l_noise(vBp*13.)*.6 + .5*l_noise(vBp*78.) + .42*(z_t < 2.5 ? v - .45 : 0.))*.8); z_mroz(z_c, z_rg, vBp, z_m);
      diffuseColor.rgb = z_c*(.35 + .65*vAux.x); float l_cloud = l_fbm(vBp*3.6 + vec3(0., lTime*.55, sSeed)); float l_keep = mix(1.05, l_cloud*1.55 - .1, clamp(vAux.w*1.05*(1.-sPower*.35), 0., 1.)), l_gone = l_fbm(vBp*5.2 + sSeed)*.82 + .09 - (sShow*1.12 - .1); if (l_gone > 0.) discard; float l_edge = smoothstep(-.11, 0., l_gone)*step(sShow, .995);
      diffuseColor.a = clamp(l_keep, 0., 1.)*clamp(l_a, 0., 1.); if (diffuseColor.a < .08) discard;`,
    fragEmit: /* glsl */`{ roughnessFactor = z_rg; float l_f = pow(1. - clamp(abs(dot(normalize(vViewPosition), normal)), 0., 1.), 2.4); totalEmissiveRadiance += mix(sFlux, sFlux2, l_cloud)*l_f*(.07 + .3*sPower)*(.4 + .6*max(z_l, z_og));
      totalEmissiveRadiance += mix(sFlux*vec3(.5,.8,1.), sFlux2, l_burn*l_burn*.35)*pow(l_burn, 3.)*1.15*zZar*z_oddech(vBp)*(1. - z_szron(vBp)); totalEmissiveRadiance += sFlux2*l_edge*3. + sFlux*.03*z_szron(vBp); }` } });
  wsys(m, 'uniform float zMroz;'); m.alphaToCoverage = true; m.side = DoubleSide; return m;
}

/** Lód: przezroczysty, z pęknięciami w środku i szronem tam, gdzie patrzy w górę. */
export function lodMat(cell: Cell, g: Ghost, z: Zima) {
  const m = mat(cell, { sculpted: true, vertexColors: true, grime: 0, opacity: 0.99, extra: { key: 'marzanna:lod', uniforms: { ...(g as unknown as Record<string, IUniform>), ...(z as unknown as Record<string, IUniform>) }, vertPars: 'varying vec3 vBp;', vert: 'vBp = position;',
    fragPars: 'uniform vec3 sFlux, sFlux2; uniform float sShow, sPower, sSeed; varying vec3 vBp;' + WSPOLNE,
    fragColor: /* glsl */`diffuseColor.rgb = vec3(.028,.060,.078); if (l_fbm(vBp*5.2 + sSeed)*.82 + .09 > sShow*1.12 - .1) discard;`,
    fragEmit: /* glsl */`{ vec3 l_v = normalize(vViewPosition); float l_f = pow(1. - clamp(abs(dot(l_v, normal)), 0., 1.), 2.2); vec3 q = vBp + (normal - l_v)*.045; vec2 k = z_kom(q*11.); float pek = smoothstep(.05, 0., k.x)*smoothstep(.35, .6, l_noise(q*6.)), bab = smoothstep(.72, .8, l_noise(q*58.)), gora = .75*smoothstep(.5, 1.1, vLn.y + .7*(l_noise(vBp*23.) - .5) + .3*(l_noise(vBp*90.) - .5)) + z_szron(vBp); gora = clamp(gora, 0., 1.);
      roughnessFactor = mix(.06, .6, gora); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17,.25,.31)*(.5 + .8*l_noise(vBp*60.)), gora*.9); diffuseColor.a = clamp(.34 + .55*l_f + .4*pek + .22*bab + .75*gora, 0., 1.)*(.5 + .5*vAux.x);
      totalEmissiveRadiance += mix(sFlux, vec3(.6,.8,.9), .45)*(l_f*.36 + pek*.26 + bab*.06 + .018)*(1. + 2.2*sPower) + sFlux*.012; }` } });
  wsys(m, 'uniform float sSeed;'); m.side = DoubleSide; m.depthWrite = true; return m;
}
