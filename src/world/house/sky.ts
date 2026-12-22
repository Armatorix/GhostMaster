import { Color, LessEqualDepth, Mesh, PerspectiveCamera, ShaderMaterial, SphereGeometry, Vector2, Vector3, type Camera, type IUniform } from 'three';
import { TIME } from '../cell.ts';
import { NOISE_FAST, NOISE_TEX } from '../glsl.ts';

/** Gdzie na ekranie wisi oko: ułamek połowy kadru od środka celu kamery. Domyślnie wędruje z godziną. */
export interface SkyOpts { /** Prostokąt, który oko ma omijać (dom). */ box: { x0: number; x1: number; y0: number; y1: number }; /** Stałe miejsce oka (ekran tytułowy), w ułamkach połowy kadru, dla kamery patrzącej na wprost z pochyleniem pitch. */ fix?: { x: number; y: number; tallX: number; tallY: number; pitch: number }; /** Promień gałki jako ułamek połowy wysokości kadru. */ size?: number; /** Jak bardzo oko podąża za obrotem kamery 0..1. */ follow?: number }

/**
 * Niebo na jednej kuli: noc, gwiazdy, chmury i oko Licha zamiast księżyca.
 * Oko stoi daleko za domem, ale obraca się częściowo razem z kamerą, więc nigdy nie znika z kadru.
 */
export class Sky {
  readonly mesh: Mesh; readonly u: Record<string, IUniform>; private box; private o: SkyOpts; private gaze = new Vector2(); private gazeTo = new Vector2(); private look = new Vector3(); private dir = new Vector3(0, 0.2, -1); private fwd = new Vector3(); private clock = 0; private lid = 1; private nextBlink = 3; private blink = 9; private slit = 0.4; private slitTo = 0.4; private nextSlit = 5; private nextDart = 2; private dart = new Vector2();
  constructor(o: SkyOpts) {
    this.o = o; this.box = o.box; this.u = { lTime: TIME, lNoise: { value: NOISE_TEX }, eDir: { value: new Vector3(0, 0.2, -1) }, eUp: { value: new Vector3(0, 1, 0) }, eRt: { value: new Vector3(1, 0, 0) }, eR: { value: 0.06 }, eGaze: { value: new Vector2() }, eLid: { value: 1 }, eSlit: { value: 0.4 }, uDawn: { value: 0 }, uFog: { value: new Color('#0a1120') } };
    const m = new ShaderMaterial({ uniforms: this.u, depthWrite: false, depthFunc: LessEqualDepth, side: 1, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; gl_Position.z = p.w * .999999; }', fragmentShader: `uniform float lTime; ${NOISE_FAST} ${FRAG}` });
    this.mesh = new Mesh(new SphereGeometry(100, 24, 16), m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 50; this.mesh.onBeforeRender = (_r, _s, c) => this.aim(c);
  }
  /** Ustawia oko względem kadru domowego widoku: obok domu, a w środku nocy nad dachem. */
  private aim(c: Camera) {
    if (!(c instanceof PerspectiveCamera)) return; const b = this.box, tan = Math.tan((c.fov * Math.PI) / 360), asp = c.aspect, tall = asp < 0.9, D = Math.max((b.x1 - b.x0) / (2 * tan * asp * (tall ? 1.11 : 0.87)), (b.y1 - b.y0) / (2 * tan * 0.745)) + 1.2, hx = (b.x0 + b.x1) / 2, hy = (b.y0 + b.y1) / 2, u = Math.max(0, Math.min(1, this.clock / 6.9)), far = 90;
    c.getWorldDirection(this.fwd); const yaw = Math.atan2(-this.fwd.x, -this.fwd.z), pitch = Math.asin(-this.fwd.y), fo = this.o.follow ?? 0.97;
    const m = Math.max(0, Math.min(1, (u - 0.36) / 0.26)), e = 0.24 * u + 0.76 * m * m * (3 - 2 * m); let sx = -0.66 + 1.32 * e, sy = 0.645 + 0.08 * Math.sin(u * Math.PI); if (tall) { sx = -0.6 + 1.2 * e; sy = Math.min(0.8, (b.y1 - hy) / D / tan - 0.07 + 0.2 * Math.sin(u * Math.PI)); }
    // punkt w świecie widziany z domowej kamery, obrócony wokół domu o część obrotu kamery
    const k = D + far, X = sx * tan * asp * k, Y = sy * tan * k + 0.1 * -far, a = yaw * fo, pz = -far, P = this.dir.set(X * Math.cos(a) + pz * Math.sin(a), Y - (pitch - 0.1) * fo * far * 1.1, -X * Math.sin(a) + pz * Math.cos(a)); P.x += hx; P.y += hy; P.z -= 1.2;
    P.sub(c.position); let dist = P.length(); const fx = this.o.fix; if (fx) { P.set((tall ? fx.tallX : fx.x) * tan * asp, (tall ? fx.tallY : fx.y) * tan - fx.pitch, -1); dist = P.length(); } P.divideScalar(dist); if (fx) dist = k; const E = this.u.eDir.value as Vector3, R = this.u.eRt.value as Vector3, U = this.u.eUp.value as Vector3; E.copy(P); R.set(0, 1, 0).cross(E).negate().normalize(); U.crossVectors(R, E).normalize(); const small = Math.min(1, asp / 0.8); this.u.eR.value = (this.o.size ?? 0.21) * tan * (k / dist) * (fx ? 0.55 + 0.45 * small : 0.2 + 0.8 * small);
    // spojrzenie: od oka do punktu, rzutowane na płaszczyznę oka
    const g = this.gazeTo.set(0, 0); const q = this.fwd.copy(this.look).sub(c.position).normalize(), x = q.dot(R) - 0, y = q.dot(U), l = Math.hypot(x, y) || 1, s = Math.min(1, l * 2.6); g.set((x / l) * s * 0.4, (y / l) * s * 0.36);
  }
  step(dt: number, clock: number, look: Vector3) {
    this.clock = clock; this.look.copy(look); const dawn = Math.max(0, Math.min(1, (clock - 6.4) / 1.5)); this.u.uDawn.value = dawn; const R = Math.random;
    if ((this.nextBlink -= dt) < 0) { this.nextBlink = R() < 0.25 ? 0.35 : 3.5 + R() * 7; this.blink = 0; } this.blink += dt; const bl = this.blink < 0.34 ? 1 - Math.sin((this.blink / 0.34) * Math.PI) ** 0.7 : 1, open = 1 - Math.min(1, dawn * 1.5); this.lid += (Math.min(bl, open) - this.lid) * Math.min(1, dt * 26); this.u.eLid.value = this.lid;
    if ((this.nextSlit -= dt) < 0) { this.nextSlit = 4 + R() * 9; this.slitTo = R() < 0.4 ? 0.12 : 0.34 + R() * 0.4; } this.slit += (this.slitTo - this.slit) * Math.min(1, dt * 2.6); this.u.eSlit.value = this.slit;
    if ((this.nextDart -= dt) < 0) { this.nextDart = 0.6 + R() * 2.8; this.dart.set((R() - 0.5) * 0.1, (R() - 0.5) * 0.07); } this.gaze.x += (this.gazeTo.x + this.dart.x - this.gaze.x) * Math.min(1, dt * 7); this.gaze.y += (this.gazeTo.y + this.dart.y - this.gaze.y) * Math.min(1, dt * 7); (this.u.eGaze.value as Vector2).copy(this.gaze);
  }
  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as ShaderMaterial).dispose(); }
}

const FRAG = /* glsl */`
varying vec3 vD; uniform vec3 eDir, eUp, eRt, uFog; uniform vec2 eGaze; uniform float eR, eLid, eSlit, uDawn;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x+q.y)*q.z); }
float fb(vec3 p){ return l_noise(p)*.5 + l_noise(p*2.03 + 7.1)*.25 + l_noise(p*4.1 + 3.7)*.125 + l_noise(p*8.3 + 1.9)*.0625 + .03; }
/* powieka: krzywa górna i dolna w układzie oka, o = otwarcie */
vec2 lids(float x, float o){ float c = 1. - min(1., x*x/2.05); float s = sqrt(max(0., c)); return vec2(mix(-.16, .92, o)*pow(s, 1.15) + .05*x*o - .02, mix(-.2, -.7, o)*pow(s, .95) + .05*x - .02); }
void main(){
  vec3 d = normalize(vD); float up = d.y; vec2 q = vec2(dot(d, eRt), dot(d, eUp)) / eR; float front = step(0., dot(d, eDir)), r = length(q);
  // noc: od czerni u góry do zimnej łuny nad horyzontem
  vec3 hi = mix(vec3(.0022,.004,.009), vec3(.075,.085,.135), uDawn), lo = mix(vec3(.009,.017,.031), vec3(.30,.165,.20), uDawn); vec3 c = mix(lo, hi, smoothstep(-.02, .42, up)); c += vec3(.24,.085,.085)*uDawn*exp(-abs(up-.02)*11.);
  // gwiazdy
  { vec2 g = vec2(atan(d.x, -d.z), up)*62.; vec2 id = floor(g), f = fract(g) - .5; float h = h21(id); vec2 o = vec2(h21(id+7.), h21(id+13.)) - .5; float s = smoothstep(.06*fract(h*37.) + .02, 0., length(f - o*.7)) * step(.62, h); c += vec3(.75,.85,1.)*s*(.35 + .65*fract(h*91.))*(.7 + .3*sin(lTime*(1.+h*3.) + h*60.))*(1.-uDawn)*smoothstep(.02,.2,up)*.75; }
  // chmury: dwie warstwy płynące z różną prędkością
  vec2 sp = d.xz / max(.09, up + .16); vec3 cp = vec3(sp*.62, 0.); float w = l_noise(cp*1.4 + lTime*.012); float n1 = fb(cp + vec3(lTime*.011, .7*w, lTime*.006)), n2 = fb(cp*2.1 + vec3(lTime*.021 + 9., w, 3.)); float cl = smoothstep(.4, .74, n1*.72 + n2*.34); float hor = smoothstep(-.02, .16, up);
  float halo = front*exp(-max(0., r - .8)*.62), wide = front*exp(-r*.2); vec3 moon = mix(vec3(.86,.93,.80), vec3(1.,.74,.66), uDawn*.6); float open = eLid;
  vec3 cc = mix(vec3(.010,.016,.028), vec3(.30,.19,.23), uDawn*.85) + moon*(halo*.15 + wide*.05)*(.35 + .65*open)*(1. - .55*uDawn)*(.35 + 1.1*n2); c = mix(c, cc, cl*hor*.9); c += moon*(halo*.026 + wide*.010)*(.3 + .7*open)*(1.-uDawn*.7);

  if (front > .5 && r < 3.6) {
    // powieki z chmur: krawędź rozrywa szum, w głębi robi się gęsto
    float o = eLid; vec3 lp = vec3(q*1.15, lTime*.05); float ln = fb(lp + vec3(lTime*.03, 0., 0.)) - .47, lf = l_noise(vec3(q*6.5 + vec2(lTime*.1, 0.), 4.)) - .5, l3 = l_noise(vec3(q*15. + vec2(lTime*.16, 0.), 8.)) - .5; vec2 L = lids(q.x, o); float yy = q.y + ln*.36 + lf*.07 + l3*.025; float inU = L.x - yy, inD = yy - L.y; float in_ = min(inU, inD); float ap = smoothstep(-.012, .085, in_) * step(abs(q.x), 1.43);
    if (ap > 0.) {
      // gałka: martwy księżyc, morza i kratery, a po nich siatka żył
      float R = 1.2; vec2 s = q / R; float rr = dot(s, s); float z = sqrt(max(0., 1. - min(1., rr))); vec3 n = vec3(s, z);
      float ma = fb(vec3(q*1.25, 2.)), mb = l_noise(vec3(q*4.6, 9.)), mc = l_noise(vec3(q*11., 12.)); vec3 sc = vec3(.60,.61,.50)*(.42 + .78*ma); sc *= 1. - .42*smoothstep(.5, .62, ma + .18*mb - .06); sc *= 1. - .3*smoothstep(.62, .8, mb)*smoothstep(1., .72, mc); sc *= .86 + .28*mc;
      float vr = length(q - eGaze*1.1); vec2 wq = q + .15*vec2(l_noise(vec3(q*3.,1.))-.5, l_noise(vec3(q*3.,6.))-.5) + .04*vec2(l_noise(vec3(q*9.,2.))-.5, l_noise(vec3(q*9.,5.))-.5); float ang = atan(wq.y - eGaze.y, wq.x - eGaze.x); float v1 = 1. - abs(l_noise(vec3(ang*4.6, vr*1.3, 3.))*2.-1.), v2 = 1. - abs(l_noise(vec3(ang*11., vr*3.2, 8.))*2.-1.), v3 = 1. - abs(l_noise(vec3(ang*21., vr*7., 15.))*2.-1.); float pls = .82 + .18*sin(lTime*2.1 - vr*4.); float ve = pow(v1, 16.)*1.15 + pow(v2, 18.)*.8 + pow(v3, 18.)*.4; ve *= smoothstep(.66, 1.2, vr)*pls; sc = mix(sc, vec3(.30,.030,.028), clamp(ve, 0., .94)); sc = mix(sc, vec3(.34,.11,.08), .62*smoothstep(.7, 1.42, abs(q.x))); sc = mix(sc, sc*vec3(.95,.62,.5), .5*smoothstep(.4, 0., in_));
      // tęczówka: włókna w dwóch pierścieniach, ciemny rąbek, żar przy źrenicy
      vec2 iq = (q - eGaze) / vec2(1. - .3*abs(eGaze.x), 1. - .3*abs(eGaze.y)); float ir = length(iq)/.62, ia = atan(iq.y, iq.x), wv = l_noise(vec3(iq*5., 4.)) - .5; float fi = l_noise(vec3(ia*8. + wv*1.4, ir*1.1, 11.)), f2 = l_noise(vec3(ia*23. + wv*3., ir*2.2, 5.)), f3 = l_noise(vec3(ia*52., ir*3.4, 7.)); float fib = .30 + 1.5*fi*f2 + .5*(f3-.5)*smoothstep(.2,.6,ir); float col = ir + .24*(fi-.5); vec3 ic = mix(vec3(1.05,.40,.035), vec3(.42,.40,.06), smoothstep(.30, .52, col)); ic = mix(ic, vec3(.075,.17,.075), smoothstep(.46, .78, col)); ic = mix(ic, vec3(.012,.03,.018), smoothstep(.74, .99, ir)); ic *= fib; ic += vec3(.95,.42,.05)*pow(f2, 5.)*smoothstep(.95, .3, ir)*1.5; float cr = exp(-pow((ir - .47 - .05*(fi-.5))*15., 2.)); ic += vec3(.40,.26,.05)*cr*f2*.8; float fleck = smoothstep(.77, .84, l_noise(vec3(iq*13., 31.)))*smoothstep(.3,.45,ir); ic = mix(ic, vec3(.12,.05,.01), fleck*.7);
      float irm = smoothstep(1.03, .95, ir); sc *= 1. - .62*smoothstep(1.34, 1., ir); vec3 e = mix(sc, ic, irm);
      // pionowa źrenica: studnia, na dnie której coś się tli
      float pw = eSlit*.40 + .035, ph = .80; float px = abs(iq.x)/.62, py = abs(iq.y)/.62; float pe = px/pw + pow(py/ph, 2.2) + .16*(l_noise(vec3(iq*15., 2.)) - .5); float pu = smoothstep(1.1, .9, pe); vec3 pit = vec3(.004,.002,.004) + vec3(.030,.004,.002)*smoothstep(.55, .0, pe)*l_noise(vec3(iq*7., lTime*.5)); e = mix(e, pit, pu*irm); e += vec3(1.7,.62,.07)*irm*smoothstep(1.75, 1.08, pe)*(1.-pu)*(.35 + .5*f2)*smoothstep(1.02, .55, py);
      // bryła, cień powieki, mokry blask
      float li = .20 + .92*max(0., dot(n, normalize(vec3(-.42,.50,.76)))); li *= mix(.35, 1., smoothstep(0., .55, z)); e *= li; e *= mix(.10, 1., smoothstep(-.02, .52, inU + .05*ln)) * mix(.42, 1., smoothstep(0., .3, inD)); vec2 hq = q - eGaze*.55 - vec2(-.25,.26); float gl = smoothstep(.10, .03, length(hq*vec2(1.,1.35)) + .05*lf) + .35*smoothstep(.05, .012, length(hq - vec2(.47,-.5))); e += vec3(.62,.72,.85)*gl*1.25; float br = smoothstep(.5,.0,abs(hq.x+.05))*smoothstep(.035,.0,abs(hq.y - .17 - .06*cos(hq.x*5.)))*.10; e += vec3(.6,.7,.8)*br; float wet = smoothstep(.09, .03, abs(inD - .06))*.32; e += vec3(.55,.60,.56)*wet*smoothstep(.35, .8, l_noise(vec3(q*8., 1.)));
      c = mix(c, e*1.5, ap);
    }
    // chmurne wały powiek, podświetlone od środka, i rzęsy-strzępy
    float ed = max(0., -in_), patch_ = smoothstep(.3, .75, l_noise(vec3(q*2.3 + vec2(lTime*.04, 0.), 14.))); float rim = exp(-ed*11.) * smoothstep(1.66, 1.05, abs(q.x)); float dn = fb(vec3(q*2.1 + vec2(lTime*.02,0.), 7.)), dl = fb(vec3(q*2.1 + vec2(lTime*.02,0.) - normalize(q + vec2(.001))*.22, 7.)); float sh = clamp(.5 + (dn - dl)*3.4, 0., 1.); float body = smoothstep(1.05 + .5*ln, .05, ed) * (1.-ap) * smoothstep(2.35, 1.05, abs(q.x)*(1. + .2*ln)); vec3 lc = mix(vec3(.010,.015,.024), vec3(.24,.16,.19), uDawn*.8) * (.35 + 1.5*dn) + moon*(.030 + .15*exp(-ed*3.4))*sh*(.22 + .78*o)*(1. - .4*uDawn); c = mix(c, lc, body*.93); c += moon*rim*(1.-ap)*(.03 + .22*o)*patch_*(.4 + 1.4*sh);
    float cu = L.x + .34 + .06*o + .05*ln, crease = exp(-pow((yy - cu)*8., 2.)) * smoothstep(1.45, .5, abs(q.x)); c *= 1. - .68*crease*(1.-ap); c += moon*.045*exp(-pow((yy - cu - .1)*8., 2.))*smoothstep(1.45,.5,abs(q.x))*sh*(.3 + .7*o); float bag = exp(-pow((yy - L.y + .2)*10., 2.)) * smoothstep(1.2, .3, abs(q.x)); c *= 1. - .5*bag*(1.-ap);
    float la = atan(q.x*.8, q.y + 1.15), ls = l_noise(vec3(la*17. + .4*sin(r*3. + lTime*.2), r*.8 - lTime*.05, 40.)); float lash = smoothstep(.60, .82, ls) * smoothstep(0., .12, yy - L.x) * smoothstep(.85, .1, yy - L.x) * smoothstep(1.35, .8, abs(q.x)); c = mix(c, c*.28, lash*.8);
    float th = smoothstep(.60, .86, fb(vec3(q*vec2(.5,1.7) + vec2(lTime*.05, 0.), 21.) )); c = mix(c, cc*1.2, th*.62*smoothstep(1.8,.2,r));
  }
  // grzbiet lasu na horyzoncie
  { float az = atan(d.x, -d.z), hg = .004 + .012*l_noise(vec3(az*4., 1., 1.)); for (float k = 0.; k < 2.; k++) { float w = az*(97. + k*56.) + k*.37, id = floor(w), a = h21(vec2(id, 3. + k)), f = abs(fract(w) - .5 - .24*(a - .5))*2.; float tier = .16*abs(fract((1.-f)*5.) - .5); hg = max(hg, .004 + .009*l_noise(vec3(az*4., 1., 1.)) + .021*(.25 + .75*a*a)*max(0., 1. - f*(1.05 + .5*a) - tier)*(.45 + .75*l_noise(vec3(az*11., 2., 1.)))); } float t = smoothstep(hg + .0016, hg - .0006, up); c = mix(c, mix(uFog*.34, vec3(.050,.036,.050), uDawn), t); c = mix(c, mix(uFog*.7, vec3(.13,.085,.10), uDawn), exp(-max(0., up + .02)*30.)*.7); c *= mix(1., .12, (1. - smoothstep(-.30, -.10, up))*uDawn); }
  gl_FragColor = vec4(max(c, 0.), 1.);
}`;
