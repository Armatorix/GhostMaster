/** Kora, słoje, próchno i farba Leszego: drobna faktura w pikselu, w metrach rzeźby. Rodzaje materiału: patrz SLOT w galezie.ts. */
import { CIECIA, DZIUPLE, SERCE, ZNAK } from '../../../sculpt/demons/leszy/miejsca.ts';
const f = (x: number) => x.toFixed(4), v = (p: readonly number[]) => `vec3(${p.map(f).join(',')})`;
const cieta = CIECIA.map(({ c, n, r }, i) => { const war = `{ vec3 q = p - ${v(c)}; float t = dot(q, ${v(n)}); vec3 e = q - t*${v(n)}; float l = length(e)/${f(r)}; if (abs(t) < .03 && l < 1.15) { r = l; w = e; k = ${i}.; } }`; return war; }).join('\n');
export const KORA_GLSL = /* glsl */`
  uniform float uZar, uOko;
  float x_g(float n) { return 1. - abs(n*2. - 1.); }
  vec3 x_r3(vec3 c) { c = fract(c*vec3(.1031, .1030, .0973)); c += dot(c, c.yxz + 33.33); return fract((c.xxy + c.yxx)*c.zyx); }
  /* kora sosny: podłużne płaty rozdzielone szczelinami; 0 na płacie, 1 w szczelinie, y = los płata */
  vec2 x_pl(vec3 p, vec3 f) { vec3 q = p*f + .55*(vec3(l_noise(p*7.), l_noise(p*7. + 9.), l_noise(p*7. + 21.)) - .5); vec3 i = floor(q - .5), u = q - i; float a = 9., b = 9.; vec3 w = i;
    for (int z = 0; z < 2; z++) for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) { vec3 o = vec3(x, y, z), d = o + .1 + .8*x_r3(i + o) - u; float l = dot(d, d); if (l < a) { b = a; a = l; w = i + o; } else b = min(b, l); }
    return vec2(1. - smoothstep(.0, .16 + .3*l_noise(p*9. + 40.), sqrt(b) - sqrt(a)), fract(dot(w, vec3(.137, .731, .389))*7.31)); }
  float x_br(vec3 p, float sk) { return x_pl(p, vec3(13., 13.*sk, 13.)).x; }
  void x_cut(vec3 p, out float r, out vec3 w, out float k) { r = 9.; w = vec3(0.); k = -1.; ${cieta} }
  float x_h(vec3 p, float m) {
    if (m < .5) { vec2 b = x_pl(p, vec3(13., 3.4, 13.)); return -.014*b.x*b.x + .005*b.y + .0065*l_noise(p*vec3(64., 11., 64.)); }
    if (m < 1.5) { float r, k; vec3 w; x_cut(p, r, w, k); return .0009*sin((w.x + w.y*.4)*210. + 5.*l_noise(p*9.)) + .0010*sin(r*70.); }
    if (m < 2.5) return .008*l_noise(p*vec3(30., 5., 30.)) + .004*l_noise(p*vec3(70., 14., 70.));
    if (m < 3.5) return .011*l_noise(p*75.) + .007*l_noise(p*160.);
    if (m < 4.5) return 0.;
    if (m < 5.5) return .0008*l_noise(p*190.);
    if (m < 6.5) return .0022*l_noise(p*70.);
    if (m < 7.5) { vec3 q = p*vec3(22., 15., 22.); return -.010*max(smoothstep(.8, .97, x_g(l_noise(q))), smoothstep(.84, .98, x_g(l_noise(q*1.3 + 5.)))) + .004*l_noise(p*70.); }
    if (m < 8.5) return .0012*l_noise(p*90.);
    if (m < 9.5) return -.005*x_br(p*1.6, .42) + .004*l_noise(p*vec3(80., 30., 80.));
    { float g = l_noise(p*vec3(95., 7., 95.)), s = smoothstep(.80, .97, x_g(l_noise(p*vec3(17., 2.1, 17.) + 3.))); return .0042*g - .013*s; }
  }
  /* x_far: 1 z bliska, 0 z widoku całego domu. Z daleka znika drobnica, która by migotała, a zostaje ciemna bryła, żar w piersi i oczy. */
  void x_c(inout vec3 c, inout float ro, vec3 p, float m, float h) { vec3 zdala = c*(m > .5 && m < 1.5 ? .5 : m > 9.5 ? .95 : .58);
    if (m < .5) { vec2 pp = x_pl(p, vec3(13., 3.4, 13.)); float b = pp.x; c *= mix(1.2, .28, b*b)*(.74 + .55*pp.y)*(.72 + .5*l_noise(p*vec3(64., 11., 64.))); c = mix(c, vec3(.23,.25,.19), .5*smoothstep(.62, .78, l_noise(p*7. + 31.))*(1.-b)); ro = mix(ro, .98, .6);
      ${/* znak wyrębu: ukośne pociągnięcie i kropka, farba spłynęła w bruzdy */''}
      if (p.z > .0 && p.y > 1.7) { vec2 q = p.xy - vec2(${f(ZNAK.x)}, ${f(ZNAK.y)}); q += .012*(vec2(l_noise(p*34.), l_noise(p*34. + 5.)) - .5); float a = abs(dot(q, vec2(.62,.78))) - .024, l = abs(dot(q, vec2(.78,-.62))) - .15, a2 = abs(dot(q, vec2(-.62,.78))) - .022, l2 = abs(dot(q, vec2(.78,.62))) - .13; float s = min(max(a, l), max(a2, l2)); float x = q.x*46., id = floor(x), len = fract(sin(id*17.3)*43.7)*.15*step(.45, fract(sin(id*7.1)*91.7)); float zac = max(abs(fract(x) - .5)/46. - .0045, max(q.y, -q.y - .06 - len)); s = min(s, max(zac, abs(q.x) - .10)); float w = smoothstep(.006, -.004, s)*(1. - .7*b*b)*smoothstep(.1, .3, l_noise(p*48.) + .22); c = mix(c, vec3(.46,.125,.045)*(.75 + .5*l_noise(p*21.)), w*.95); ro = mix(ro, .55, w); } }
    else if (m < 1.5) { float r, k; vec3 w; x_cut(p, r, w, k); float fale = r + .035*(l_noise(p*13.) - .5); float s = .5 + .5*sin(fale*(k < .5 ? 112. : 52.)); c *= mix(.5, 1., smoothstep(.15, .75, s)); float at = atan(w.y, w.x); float p1 = smoothstep(.13, .0, abs(l_noise(vec3(at*2.6, k*3., 1.)) - .5))*smoothstep(1., .2, r)*.8; c *= 1. - .75*p1; c = mix(c, vec3(.09,.06,.035), smoothstep(.93, 1.02, r)*.85); c = mix(c, c*vec3(.72,.74,.70), .55*l_noise(p*9.)); }
    else if (m < 2.5) { float g = l_noise(p*vec3(30., 5., 30.)); c *= .55 + .85*g; ro = .82; }
    else if (m < 3.5) c *= .55 + .9*l_noise(p*75.);
    else if (m > 4.5 && m < 5.5) { c *= .72 + .5*l_noise(p*60.); ro = .46; }
    else if (m > 6.5 && m < 7.5) { c *= .4 + .9*smoothstep(-.010, .003, h); }
    else if (m > 7.5 && m < 8.5) c *= .75 + .5*l_noise(p*24.);
    else if (m > 8.5 && m < 9.5) { float b = x_br(p*1.6, .42); c *= mix(1.12, .42, b)*(.8 + .4*l_noise(p*30.)); }
    else if (m > 9.5) { float g = l_noise(p*vec3(95., 7., 95.)), s = smoothstep(.80, .97, x_g(l_noise(p*vec3(17., 2.1, 17.) + 3.))); c *= (.66 + .6*g)*(1. - .82*s); c = mix(c, c*vec3(.60,.66,.50), .7*smoothstep(.5, .75, l_noise(p*8. + 4.))); ro = .74; }
    c = mix(zdala, c, x_far);
    ${/* wnętrze dziupli jest czarne: światło lampy tam nie sięga */''}
    ${DZIUPLE.map(({ c, r }) => `{ vec3 q = p - ${v([c[0] * 0.95, c[1], c[2]])}; float l = length(q.xy)/${f(r)}; c *= 1. - .97*smoothstep(1.12, .8, l)*smoothstep(.055, -.005, q.z)*step(-.3, q.z); }`).join('\n    ')}
  }
  float x_s(float m) { float bl = mix(.34, 1., x_far); return m > 6.5 && m < 7.5 ? uZar*mix(1., .5, sPower) : m > 7.5 && m < 8.5 ? mix(1., .6, sPower)*mix(.6, 1., x_far) : mix(.85, .26, sPower)*bl; }
  vec3 x_e(vec3 p, float m, float h) {
    vec3 e = vec3(0.);
    ${/* próchno żarzy się od siewki: światło idzie spękaniami */''}
    if (m > 6.5 && m < 7.5 && p.y < 2.05) { float l = length(p - ${v(SERCE)}); e += sFlux*uZar*(mix(.30, 0., x_far)*smoothstep(.62, .1, l) + .5*smoothstep(-.002, -.010, h)*smoothstep(.62, .18, l) + .05*smoothstep(.5, .1, l)); }
    ${/* żebra i korzenie łapią to światło od środka */''}
    if ((m < .5 || (m > 1.5 && m < 2.5)) && p.y > 1. && p.y < 2.05) { float l = length((p - ${v(SERCE)})*vec3(1., .8, 1.)); e += sFlux*uZar*.10*smoothstep(.52, .2, l)*smoothstep(.5, .3, p.z + .12*l_noise(p*20.)); }
    ${/* soki: pod mocą żyłkują bruzdy i słoje */''}
    if (m < .5) e += sFlux*sPower*.55*x_far*smoothstep(.55, 1., x_br(p, .26))*smoothstep(.45, .8, l_noise(p*3. + vec3(0., -lTime*1.4, 0.)));
    if (m > .5 && m < 1.5) { float r, k; vec3 w; x_cut(p, r, w, k); float fala = fract(r*1.2 - lTime*.35); e += sFlux*(.03 + .9*sPower)*pow(.5 + .5*sin((r + .035*(l_noise(p*13.) - .5))*52.), 6.)*smoothstep(.0, .3, fala)*smoothstep(1., .6, fala)*step(r, 1.); }
    ${DZIUPLE.map(({ c, r }) => `{ vec3 q = p - ${v([c[0] * 0.93, c[1], c[2] - 0.06])}; float l = length(q*vec3(1., 1., .6)); e += mix(sFlux2*1.2, sFlux*.16, 1. - (1. - x_far)*(1. - x_far))*uOko*smoothstep(${f(r * 1.7)}, ${f(r * 0.5)}, l); }`).join('\n    ')}
    return e;
  }`;
