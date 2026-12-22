import { Color, CustomBlending, DepthTexture, Group, HalfFloatType, LinearFilter, Mesh, NearestFilter, NoBlending, OneFactor, OrthographicCamera, PerspectiveCamera, PlaneGeometry, RGBAFormat, Scene, ShaderMaterial, UnsignedByteType, UnsignedIntType, Vector2, Vector3, Vector4, WebGLRenderTarget, type IUniform, type WebGLRenderer } from 'three';
import { FXU, FX_LAYER } from './fxlayer.ts';
import { NOISE_FAST } from './glsl.ts';
import type { Flux } from './flux.ts';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (uniforms: Record<string, IUniform>, frag: string) => new ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: `varying vec2 vUv;\n${frag}`, depthTest: false, depthWrite: false, blending: NoBlending });
const LEVELS = 6;
/** Ile z bieżącej klatki fluxu zapamiętuje echo. Jasne rdzenie są ściskane, żeby ślad miał włókna, a nie białą plamę. */
const KEEP = /* glsl */`vec4 keep(vec4 f){ f = min(f, vec4(60.)); float p = max(f.r, max(f.g, f.b)); return vec4(f.rgb*.7/(1. + p*.38), min(f.a, .5)*.7); }`;

/** Nastrój obrazu. Zmienia go scena (świt, koszmar, przegrana). */
export interface Grade { exposure: number; bloom: number; vignette: number; grain: number; /** Barwa cieni i świateł. */ low: Color; high: Color; sat: number; /** 0..1 obraz ściemniony (ekrany menu). */ veil: number }
export const GRADE: Grade = { exposure: 1.5, bloom: 0.75, vignette: 0.6, grain: 0.028, low: new Color('#0d1c33'), high: new Color('#ffe4bd'), sat: 0.74, veil: 0 };

/**
 * Obraz: scena (MSAA, HDR) + warstwa widmowa w połowie rozdzielczości + echo fluxu + bloom + załamania + ziarno.
 * Echo to pamięć warstwy widmowej: poprzednia klatka niesiona wirującym prądem w górę i powoli rozrywana szumem. Dzięki niemu wszystko, co widmowe, ciągnie za sobą języki dymu.
 */
export class Post {
  readonly grade: Grade = { ...GRADE, low: GRADE.low.clone(), high: GRADE.high.clone() };
  /** Siła echa fluxu 0..1. */ echo = 1; /** Co ile klatek odświeżać cienie. */ shadowEvery = 2; /** Cienie kontaktowe 0..1. Zero pomija całe przejście. */ ao = 1;
  private r: WebGLRenderer; private a!: WebGLRenderTarget; private fx!: WebGLRenderTarget; private sum!: WebGLRenderTarget; private occ!: WebGLRenderTarget; private mips: WebGLRenderTarget[] = []; private ech: WebGLRenderTarget[] = []; private quad = new Mesh(new PlaneGeometry(2, 2)); private qs = new Scene(); private qc = new OrthographicCamera(-1, 1, 1, -1, 0, 1); private seed = 0; private frame = 0; private clock = -1;
  private mEcho = pass({ tA: { value: null }, tF: { value: null }, uFrom: { value: new Vector4(1, 0, 0, 0) }, uOrg: { value: new Vector4(0, 0, 0.1, 1) }, uDt: { value: 0 }, uPx: { value: new Vector2() }, fClock: FXU.fClock, lNoise: FXU.lNoise }, /* glsl */`
    uniform sampler2D tA, tF; uniform vec4 uFrom, uOrg; uniform vec2 uPx; uniform float uDt, fClock; ${NOISE_FAST} ${KEEP}
    /* prąd w metrach na sekundę: wir z szumu (bez źródeł) i ciąg w górę */
    vec2 flow(vec2 w){ vec3 p = vec3(w*1.05, fClock*.42); float n = l_noise(p), e = .22; vec2 v = vec2(l_noise(p + vec3(0.,e,0.)) - n, n - l_noise(p + vec3(e,0.,0.)));
      p = vec3(w*2.9 + 19., fClock*.8); n = l_noise(p); v += .62*vec2(l_noise(p + vec3(0.,e,0.)) - n, n - l_noise(p + vec3(e,0.,0.))); return v*3.1 + vec2(0., .5); }
    void main(){ vec4 now = keep(texture2D(tF, vUv)); if (uDt <= 0.) { gl_FragColor = max(texture2D(tA, vUv), vec4(0.)); return; }
      vec2 w = (vUv - uOrg.xy)*vec2(uOrg.w, 1.)/uOrg.z; vec2 v = flow(w)*uOrg.z/vec2(uOrg.w, 1.); vec2 q = (vUv - v*uDt)*uFrom.x + uFrom.yz; vec2 px = uPx; vec4 old = texture2D(tA, q)*.68 + (texture2D(tA, q + px) + texture2D(tA, q - px) + texture2D(tA, q + vec2(px.x,-px.y)) + texture2D(tA, q + vec2(-px.x,px.y)))*.08;
      if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) old = vec4(0.);
      float tear = l_noise(vec3(w*5.5 - vec2(0., fClock*.6), fClock*.5)); old *= exp(-uDt*(1.5 + 2.6*tear)); old = max(old - uDt*(.05 + .16*tear)*vec4(1.,1.,1.,.5), 0.);
      gl_FragColor = max(old, now); }`);
  /** Cienie kontaktowe z głębi: osadzają ludzi i meble na podłodze. 10 próbek na spirali, układ obrotów 4x4 rozmywa dopiero mSum. */
  private mAo = pass({ tD: { value: null }, uPx: { value: new Vector2() }, uCam: { value: new Vector4() }, uOff: { value: new Vector2() } }, /* glsl */`
    uniform sampler2D tD; uniform vec2 uPx, uOff; uniform vec4 uCam;
    vec3 P(vec2 u){ u = (floor(u/uPx) + .5)*uPx; /* zawsze środek piksela głębi, inaczej płaszczyzny dostają prążki */ float z = uCam.x*uCam.y/(uCam.y - texture2D(tD, u).r*(uCam.y - uCam.x)); return vec3((u*2.-1.+uOff)*uCam.zw*z, z); }
    void main(){ if (texture2D(tD, vUv).r > .99999) { gl_FragColor = vec4(1.); return; } vec3 p = P(vUv + uPx*.25); vec3 l = p - P(vUv + uPx*vec2(-.75,.25)), r = P(vUv + uPx*vec2(1.25,.25)) - p, d = p - P(vUv + uPx*vec2(.25,-.75)), u = P(vUv + uPx*vec2(.25,1.25)) - p;
      vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(u.z) ? d : u)); if (n.z > 0.) n = -n; vec2 g = mod(floor(gl_FragCoord.xy), 4.); float a = (g.x*4. + g.y + mod(g.x + g.y, 2.)*7.)*.3927, o = 0.; const float R = .7;
      for (int i = 0; i < 10; i++) { float k = (float(i) + .5)/10., t = a + float(i)*2.4; vec3 v = P(vUv + vec2(cos(t), sin(t))*R*sqrt(k)*.5/(p.z*uCam.zw)) - p; float d2 = dot(v, v), f = max(0., 1. - d2/(R*R)); o += max(0., dot(v, n) - .004 - .0006*p.z)*f*f/(d2 + .004); }
      gl_FragColor = vec4(1. - clamp(o*.16, 0., .88)); }`);
  private mSum = pass({ tD: { value: null }, uCam: { value: new Vector4(0.1, 100, 1, 1) }, tA: { value: null }, tF: { value: null }, tE: { value: null }, tO: { value: null }, uAo: { value: new Vector4() }, uEcho: { value: 1 }, uRef: { value: 0.012 }, uPx: { value: new Vector2() }, uWave: { value: Array.from({ length: 6 }, () => new Vector4(0, 0, 0, 0)) }, uWaveF: { value: new Float32Array(6) }, uAsp: { value: 1 } }, /* glsl */`
    uniform sampler2D tA, tF, tE, tO, tD; uniform vec4 uAo, uCam; float dal(vec2 u){ return uCam.x*uCam.y/(uCam.y - texture2D(tD, u).r*(uCam.y - uCam.x)); } uniform vec2 uPx; uniform float uRef, uAsp, uEcho; uniform vec4 uWave[6]; uniform float uWaveF[6]; ${KEEP}
    /* gęstość fluxu w punkcie: od niej zależy, jak mocno ugina się obraz za nim */
    float dens(vec2 u){ vec4 f = texture2D(tF, u), e = texture2D(tE, u); return min(1., f.a + e.a*.6 + .16*dot(min(f.rgb + e.rgb, vec3(2.)), vec3(.4))); }
    void main(){ vec2 uv = vUv; float crest = 0.; for (int i = 0; i < 6; i++) { if (uWaveF[i] <= 0.) continue; vec2 d = (uv - uWave[i].xy) * vec2(uAsp, 1.); float r = length(d), w = uWave[i].w, x = (r - uWave[i].z) / w; if (abs(x) < 1.) { float s = sin(x*3.1416) * (1.-abs(x)) * uWaveF[i]; uv -= normalize(d + 1e-5) / vec2(uAsp, 1.) * s * .06; crest += max(0., s)*.1; } }
      vec4 f = texture2D(tF, uv), e = texture2D(tE, uv); vec4 t = max(e - keep(f), 0.) * uEcho;
      vec3 lu = min(f.rgb, vec3(60.)) + t.rgb; /* nakładające się wstęgi nie mogą wypalić się do bieli */ lu *= .85 / (1. + max(lu.r, max(lu.g, lu.b))*.32); float a = clamp(f.a + t.a*(1.-f.a), 0., 1.); vec2 b = uv;
      if (a + dot(lu, vec3(1.)) > .004) b += vec2(dens(uv + vec2(uPx.x*3., 0.)) - dens(uv - vec2(uPx.x*3., 0.)), dens(uv + vec2(0., uPx.y*3.)) - dens(uv - vec2(0., uPx.y*3.))) * uRef * 2.4;
      /* mgła urywa się na krawędziach przedmiotów, więc tam ugięcie szatkowałoby cienkie rzeczy (kolumny, trawę, szyldy): obraz faluje tylko w obrębie jednej głębi */ if (b != uv) { float g = dal(uv); if (abs(dal(b) - g) > .25 + .02*g) b = uv; }
      vec3 c = max(texture2D(tA, b).rgb, 0.);
      /* odblask światła ducha na mokrej podłodze sięga setek: ściska się cały kolor naraz, bo ucinanie kanałów osobno zamienia zieleń w cyjan */ float top = max(c.r, max(c.g, c.b)); if (top > 3.) c *= (3. + (top - 3.)/(1. + (top - 3.)*.2))/top; c *= 1. + crest*2.2;
      if (uAo.z > 0.) { float o = (texture2D(tO, b + uAo.xy).r + texture2D(tO, b - uAo.xy).r + texture2D(tO, b + vec2(uAo.x,-uAo.y)).r + texture2D(tO, b + vec2(-uAo.x,uAo.y)).r)*.25; /* lampy i ogień nie przyjmują cienia */ c *= mix(1., o, uAo.z*smoothstep(1.4, .5, max(c.r, max(c.g, c.b)))); } vec3 all = c*(1.-a) + lu;
      /* alfa = ile z tego piksela ma się żarzyć: z fluxu wszystko, ze sceny tylko lampy i oczy */
      float m = max(c.r, max(c.g, c.b)), s = smoothstep(1.05, 2.6, m); vec3 g = c*(1.-a)*s + lu; gl_FragColor = vec4(all, clamp(dot(g, vec3(.34)) / max(1e-4, dot(all, vec3(.34))), 0., 1.)); }`);
  private mDown = pass({ tA: { value: null }, uPx: { value: new Vector2() }, uFirst: { value: 0 } }, /* glsl */`uniform sampler2D tA; uniform vec2 uPx; uniform float uFirst; vec3 s(vec2 o){ vec4 c = texture2D(tA, vUv + o*uPx); if (uFirst > .5) { float l = max(c.r, max(c.g, c.b)); c.rgb *= c.a * smoothstep(.04, .7, l) / (1. + l*.16); } return c.rgb; } void main(){ gl_FragColor = vec4(s(vec2(0.))*.25 + (s(vec2(1.,1.)) + s(vec2(-1.,1.)) + s(vec2(1.,-1.)) + s(vec2(-1.,-1.)))*.125 + (s(vec2(2.,0.)) + s(vec2(-2.,0.)) + s(vec2(0.,2.)) + s(vec2(0.,-2.)))*.0625, 1.); }`);
  private mUp = pass({ tA: { value: null }, uPx: { value: new Vector2() } }, /* glsl */`uniform sampler2D tA; uniform vec2 uPx; void main(){ vec3 c = texture2D(tA, vUv).rgb*4.; c += (texture2D(tA, vUv + vec2(uPx.x,0.)).rgb + texture2D(tA, vUv - vec2(uPx.x,0.)).rgb + texture2D(tA, vUv + vec2(0.,uPx.y)).rgb + texture2D(tA, vUv - vec2(0.,uPx.y)).rgb)*2.; c += texture2D(tA, vUv + uPx).rgb + texture2D(tA, vUv - uPx).rgb + texture2D(tA, vUv + vec2(uPx.x,-uPx.y)).rgb + texture2D(tA, vUv + vec2(-uPx.x,uPx.y)).rgb; gl_FragColor = vec4(c/16.*.9, 1.); }`);
  private mEnd = pass({ tA: { value: null }, tB: { value: null }, uE: { value: new Vector4() }, uG: { value: new Vector4() }, uLow: { value: new Color() }, uHigh: { value: new Color() }, uFlash: { value: new Vector4() }, uTear: { value: 0 }, uAsp: { value: 1 } }, /* glsl */`
    uniform sampler2D tA, tB; uniform vec4 uE, uG, uFlash; uniform vec3 uLow, uHigh; uniform float uTear, uAsp;
    float h(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031 + uG.w*.137); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
    /* kontrast wokół średniej szarości, potem miękkie ramię: czernie zostają czytelne, światła nie wypalają się do kredy */
    vec3 film(vec3 x){ x = pow(max(x, 0.)*7.7, vec3(1.4))*.13; x = x*(1. + x*.05)/(1. + x*.72); return min(x, .74 + .26*(1. - exp(-max(x - .74, 0.)/.26))); /* nigdy ponad 1: inaczej ekran utnie kanały i zmieni barwę */ }
    void main(){ vec2 q = vUv - .5; float r2 = dot(q*vec2(uAsp*.75, 1.), q*vec2(uAsp*.75, 1.)); float ca = .0008 + .0032*r2 + uTear*.012; vec2 uv = vUv; if (uTear > .01) { float b = floor(vUv.y*38.); float g = h(vec2(b, 3.)*19.); uv.x += (g > .82 ? (g-.9)*.32 : 0.) * uTear; }
      vec4 m = texture2D(tA, uv); vec3 c = vec3(texture2D(tA, uv + q*ca).r, m.g, texture2D(tA, uv - q*ca).b), b = texture2D(tB, uv).rgb; c += b * uE.y * .3; c += uFlash.rgb * uFlash.a; c *= uE.x;
      /* flux trzyma swój kolor także wtedy, gdy świeci bardzo mocno; tylko sam rdzeń bieleje */
      float pk = max(c.r, max(c.g, c.b)); vec3 hue = c/max(pk, 1e-4) * film(vec3(pk)); float hot = m.a, over = smoothstep(1.2, 9., pk); c = mix(film(c), hue, max(.35 + .37*hot, over)); c += (1. - c)*over*.55;
      float l = dot(c, vec3(.25,.6,.15)); float sc = (max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)))/max(1e-3, max(c.r, max(c.g, c.b)));
      /* nasycony kolor ma tylko flux: im jaskrawszy tynk czy koc, tym mocniej gaśnie */ c = max(mix(vec3(l), c, mix(uG.x*mix(1.08, .7, smoothstep(.45, .95, sc)), 1.12, hot)), 0.); c = mix(c + uLow*(1.-l)*(1.-l)*.2, c*mix(vec3(1.), uHigh, .7*(1.-hot)), smoothstep(.0, .5, l));
      float v = uE.z * smoothstep(.12, 1.05, r2*1.65); c *= 1. - v*vec3(1., .93, .84); c *= 1. - uG.z*.78;
      c = pow(max(c, 0.), vec3(1./2.2)); float g = h(gl_FragCoord.xy) + h(gl_FragCoord.xy*.5 + 71.) - 1.; c += g * uG.y * (1. - l*.75); gl_FragColor = vec4(c, 1.); }`);

  constructor(r: WebGLRenderer) { this.r = r; this.qs.add(this.quad); this.quad.frustumCulled = false; const u = this.mUp; u.blending = CustomBlending; u.blendSrc = u.blendDst = OneFactor; u.transparent = true; }
  private made: Promise<unknown> | null = null;
  /** Shadery obróbki obrazu, w tle. */
  prepare() { return this.made ??= this.r.compileAsync(new Group().add(...[this.mEcho, this.mAo, this.mSum, this.mDown, this.mUp, this.mEnd].map(m => new Mesh(this.quad.geometry, m))), this.qc, this.qs); }
  size(w: number, h: number, fxScale: number, samples: number) {
    for (const t of [this.a, this.fx, this.sum, this.occ, ...this.mips, ...this.ech]) t?.dispose(); const o = { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false } as const;
    const d = new DepthTexture(w, h, UnsignedIntType); d.minFilter = d.magFilter = NearestFilter; this.a = new WebGLRenderTarget(w, h, { ...o, depthBuffer: true, depthTexture: d, samples });
    const fw = Math.max(2, Math.round(w * fxScale)), fh = Math.max(2, Math.round(h * fxScale)), eh = Math.min(fh, 340), ew = Math.max(2, Math.round((eh * w) / h)); this.fx = new WebGLRenderTarget(fw, fh, o); this.sum = new WebGLRenderTarget(w, h, o); this.occ = new WebGLRenderTarget(Math.max(2, w >> 1), Math.max(2, h >> 1), { ...o, type: UnsignedByteType }); this.mAo.uniforms.uPx.value.set(1 / w, 1 / h); this.mAo.uniforms.tD.value = d; this.mSum.uniforms.tO.value = this.occ.texture; this.ech = [0, 1].map(() => new WebGLRenderTarget(ew, eh, o)); this.mips = Array.from({ length: LEVELS }, (_, i) => new WebGLRenderTarget(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)), o));
    FXU.fDepth.value = d; (FXU.fRes.value as Vector2).set(fw, fh); this.mSum.uniforms.uPx.value.set(1 / fw, 1 / fh); this.mEcho.uniforms.uPx.value.set(1 / ew, 1 / eh); this.mSum.uniforms.uAsp.value = this.mEnd.uniforms.uAsp.value = w / h; this.clock = -1;
  }
  /** Następna klatka na pewno odświeży cienie. */ refresh() { this.frame = 0; }
  private blit(m: ShaderMaterial, to: WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.qc); }
  private v = new Vector3(); private o = new Vector3(); private last = new Vector3(0, 0, 0.1);
  /** Przesuwa pamięć fluxu razem z kamerą i niesie ją prądem przez dt sekund gry. */
  private remember(cam: PerspectiveCamera) {
    const r = this.r, now = FXU.fClock.value as number, u = this.mEcho.uniforms, fresh = this.clock < 0 || now < this.clock || now - this.clock > 1; const dt = fresh ? 0 : Math.min(0.05, now - this.clock); this.clock = now;
    if (fresh) for (const t of this.ech) { r.setRenderTarget(t); r.setClearColor(0x000000, 0); r.clear(); }
    // płaszczyzna domu z = -2: gdzie na ekranie leży jej początek i ile ekranu zajmuje metr
    const o = this.o.set(0, 0, -2).project(cam), ox = o.x * 0.5 + 0.5, oy = o.y * 0.5 + 0.5, m = Math.max(1e-4, Math.abs(this.v.set(0, 1, -2).project(cam).y * 0.5 + 0.5 - oy)), l = this.last, k = l.z / m;
    (u.uFrom.value as Vector4).set(k, l.x - ox * k, l.y - oy * k, 0); (u.uOrg.value as Vector4).set(ox, oy, m, cam.aspect); l.set(ox, oy, m); u.uDt.value = dt; if (fresh) { u.uDt.value = 1e-5; (u.uFrom.value as Vector4).set(1, 0, 0, 0); }
    u.tA.value = this.ech[0].texture; u.tF.value = this.fx.texture; this.blit(this.mEcho, this.ech[1]); this.ech.reverse();
  }
  render(scene: Scene, cam: PerspectiveCamera, flux: Flux | null, to: WebGLRenderTarget | null = null) {
    const r = this.r, g = this.grade; (FXU.fNearFar.value as Vector2).set(cam.near, cam.far);
    // cienie co drugą klatkę (na słabszym sprzęcie rzadziej): przy tym tempie nikt tego nie widzi, a to czwarta część kosztu obrazu
    r.shadowMap.autoUpdate = false; if (this.frame++ % this.shadowEvery === 0) r.shadowMap.needsUpdate = true; r.setClearColor(0x000000, 1); cam.layers.set(0); r.setRenderTarget(this.a); r.clear(); r.render(scene, cam); r.shadowMap.needsUpdate = false;
    const bg = scene.background; scene.background = null; cam.layers.set(FX_LAYER); r.setRenderTarget(this.fx); r.setClearColor(0x000000, 0); r.clear(); r.render(scene, cam); cam.layers.set(0); scene.background = bg; this.remember(cam); r.setClearColor(0x000000, 1);
    if (this.ao > 0) { const m = cam.projectionMatrix.elements, u = this.mAo.uniforms; u.uCam.value.set(cam.near, cam.far, 1 / m[0], 1 / m[5]); u.uOff.value.set(m[8], m[9]); this.blit(this.mAo, this.occ); }
    const w = this.mSum.uniforms; w.tD.value = this.a.depthTexture; w.uCam.value.set(cam.near, cam.far, 1, 1); w.uAo.value.set(1 / this.occ.width, 1 / this.occ.height, this.ao, 0); for (let i = 0; i < 6; i++) { const q = flux?.waves[i]; if (!q) { w.uWaveF.value[i] = 0; continue; } const k = q.t / q.dur, dist = this.v.copy(q.at).distanceTo(cam.position), px = q.size / (2 * dist * Math.tan((cam.fov * Math.PI) / 360)); this.v.copy(q.at).project(cam); w.uWave.value[i].set(this.v.x * 0.5 + 0.5, this.v.y * 0.5 + 0.5, px * (1 - (1 - k) ** 2), px * 0.22 + 0.01); w.uWaveF.value[i] = q.force * (1 - k); }
    w.tA.value = this.a.texture; w.tF.value = this.fx.texture; w.tE.value = this.ech[0].texture; w.uEcho.value = this.echo; this.blit(this.mSum, this.sum);
    let src = this.sum; this.mips.forEach((m, i) => { this.mDown.uniforms.tA.value = src.texture; this.mDown.uniforms.uPx.value.set(1 / src.width, 1 / src.height); this.mDown.uniforms.uFirst.value = i ? 0 : 1; this.blit(this.mDown, m); src = m; });
    // w górę: każdy poziom dokłada do większego szerszą poświatę
    r.autoClear = false; for (let i = LEVELS - 1; i > 0; i--) { const u = this.mUp.uniforms; u.tA.value = this.mips[i].texture; u.uPx.value.set(1 / this.mips[i].width, 1 / this.mips[i].height); this.blit(this.mUp, this.mips[i - 1]); } r.autoClear = true;
    const e = this.mEnd.uniforms; this.seed = (this.seed + 1.37) % 97; e.tA.value = this.sum.texture; e.tB.value = this.mips[0].texture; e.uE.value.set(g.exposure, g.bloom, g.vignette, 0); e.uG.value.set(g.sat, g.grain, g.veil, this.seed); e.uLow.value.copy(g.low); e.uHigh.value.copy(g.high); e.uFlash.value.set(flux?.flashColor.r ?? 0, flux?.flashColor.g ?? 0, flux?.flashColor.b ?? 0, flux ? flux.flash * 0.9 : 0); e.uTear.value = flux?.tear ?? 0; this.blit(this.mEnd, to); r.setRenderTarget(null);
  }
}
