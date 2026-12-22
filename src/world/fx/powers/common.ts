import { BackSide, BoxGeometry, BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, Object3D, PlaneGeometry, Quaternion, SkinnedMesh, Vector3, Vector4, type ColorRepresentation, type IUniform, type Material, type Side } from 'three';
import { mat, type Cell, type MatOpts, OUT } from '../../cell.ts';
import { fxMat, toFx } from '../../fxlayer.ts';
import type { At, Flux } from '../../flux.ts';
import { middle } from '../../units.ts';
import type { FxCall, Room3, Victim } from '../index.ts';
import { items } from './items.ts';

/** Klocki wspólne dla wszystkich mocy: widma z własnym shaderem, nastrój pokoju, żyły, błyskawice, prawdziwe przedmioty. */
export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
export const pick = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/** Miękkie przejście 0..1 między a i b. */
export const ease = (a: number, b: number, x: number) => { const k = clamp((x - a) / Math.max(1e-4, b - a)); return k * k * (3 - 2 * k); };
/** Obwiednia: narasta przez a sekund, trzyma h, opada przez d. */
export const env = (t: number, a: number, h: number, d: number) => ease(0, a, t) * (1 - ease(a + h, a + h + d, t));
export const val = (a: At) => (typeof a === 'function' ? a() : a);
export const WHITE = new Color('#ffffff');

// ------------------------------------------------------------------ widma
const GLSL = /* glsl */`
uniform float uK, uT, uA, uR, uS; uniform vec3 uC, uC2, uB; uniform vec4 uP, uQ; uniform vec4 uV[8];
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float h1(float x){ return fract(sin(x*91.345 + uS*47.13)*43758.5453); }
vec3 h3(float x){ return vec3(h1(x), h1(x+17.3), h1(x+41.7))*2.-1.; }
float smin(float a, float b, float k){ float h = max(k-abs(a-b), 0.)/k; return min(a,b) - h*h*k*.25; }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 d = b-a; return length(p-a - d*clamp(dot(p-a,d)/dot(d,d), 0., 1.)); }
float cap(vec3 p, vec3 a, vec3 b, float r1, float r2){ vec3 d = b-a; float h = clamp(dot(p-a,d)/dot(d,d), 0., 1.); return length(p-a - d*h) - mix(r1, r2, h); }
float egg(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0-1.)/max(k1, 1e-4); }
`;
const FRAG = /* glsl */`
/* 1 na powierzchni i przed nią, 0 głębiej niż s za nią (naklejki na ścianach i podłodze) */
#ifdef DECAL
float on(float s){ return 1.; }
float sof(float s){ return 1.; }
#else
float sof(float s){ return l_soft(s); }
float on(float s){ return smoothstep(s, s*.4, l_lin(gl_FragCoord.z) - l_scene()); }
#endif
float fill(float d){ float w = max(fwidth(d), 1e-4); return smoothstep(w, -w, d); }
`;
/**
 * Prześwit: wokół głowy i tułowia rzucającego demona widma rzedną, żeby było widać jego twarz i animację. uFace, po dwa na demona (dwa demony naraz): głowa i siła 0..1, biodra.
 * To, co jest za głową, traci tylko połowę: tam flux ma świecić.
 */
export const FACE: { value: Vector4[] } = { value: Array.from({ length: 4 }, () => new Vector4()) };
const VEIL_V = /* glsl */`uniform vec4 uFace[4]; varying vec4 vHd0, vHd1; varying vec2 vHp0, vHp1; vec4 hd(vec3 h){ vec4 c = projectionMatrix*viewMatrix*vec4(h, 1.); return vec4(c.xy/max(c.w, .01), c.w, projectionMatrix[1][1]); }`;
const VEIL_F = /* glsl */`uniform vec4 uFace[4]; varying vec4 vHd0, vHd1; varying vec2 vHp0, vHp1; float veil1(vec4 h, vec2 b, float k){ if (k < .01) return 1.; vec2 m = vec2(fRes.x/fRes.y, 1.)*h.z/h.w, p = (gl_FragCoord.xy/fRes*2. - 1. - h.xy)*m, a = (b - h.xy)*m; float d = length(p - a*clamp(dot(p, a)/max(dot(a, a), 1e-4), 0., 1.)), z = l_lin(gl_FragCoord.z) - h.z; return 1. - k*smoothstep(1.05, .45, d)*mix(1., .45, smoothstep(.25, .8, z)); } float veil(){ return veil1(vHd0, vHp0, uFace[0].w)*veil1(vHd1, vHp1, uFace[2].w); }`;
export const veiled = (vert: string, frag: string) => ({ vert: `${VEIL_V}\n${vert.replace('void main()', 'void body()')}\nvoid main(){ vHd0 = hd(uFace[0].xyz); vHp0 = hd(uFace[1].xyz).xy; vHd1 = hd(uFace[2].xyz); vHp1 = hd(uFace[3].xyz).xy; body(); }`, frag: `${VEIL_F}\n${frag.replace('void main()', 'void body()')}\nvoid main(){ body(); gl_FragColor *= veil(); }` });
const HEADS: (object | null)[] = [null, null]; let turn_ = 0;
/** Otwiera prześwit wokół głowy demona na dur sekund. */
export function reveal(c: FxCall, dur: number, k: number) {
  let i = HEADS.indexOf(c.demon); if (i < 0) { i = HEADS.indexOf(null); if (i < 0) i = turn_++ % 2; } const me = {}, h = bone(c, 'head'), g = bone(c, 'hips'), at = FACE.value[i * 2], low = FACE.value[i * 2 + 1]; HEADS[i] = c.demon; OWN[i] = me;
  c.flux.loop(dur, (_dt, _k, t) => { if (OWN[i] !== me) return; const p = h(), q = g(); low.set(q.x, q.y, q.z, 0); at.set(p.x, p.y, p.z, k * ease(0, 0.08, t) * ease(0, 0.5, dur - t)); }, () => { if (OWN[i] === me) { at.w = 0; HEADS[i] = OWN[i] = null; } });
}
const OWN: (object | null)[] = [null, null];
/** Gotowe wierzchołki. BILL: tabliczka zwrócona do kamery (obrót uR), FLAT: zwykła powierzchnia. vQ: -1..1. */
export const BILL = /* glsl */`varying vec2 vQ; void main(){ vQ = position.xy*2.; vec4 mv = modelViewMatrix * vec4(0.,0.,0.,1.); mv.xy += rot(uR) * (position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz))); gl_Position = projectionMatrix * mv; }`;
export const FLAT = /* glsl */`varying vec2 vQ; varying vec3 vW; void main(){ vQ = position.xy*2.; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

const BR = 9, SEG = 26, FLOCK = 320, LINKS = 56;
function boltGeo() { const p: number[] = [], ix: number[] = []; for (let b = 0; b < BR; b++) for (let i = 0; i <= SEG; i++) { const o = p.length / 3; p.push(b, i / SEG, -1, b, i / SEG, 1); if (i < SEG) ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); return g; }
function flockGeo() { const g = new InstancedBufferGeometry(), a = new Float32Array(FLOCK * 4); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (let i = 0; i < FLOCK; i++) { a[i * 4] = i / FLOCK; for (let k = 1; k < 4; k++) a[i * 4 + k] = Math.random(); } g.setAttribute('aI', new InstancedBufferAttribute(a, 4)); g.instanceCount = FLOCK; return g; }
function linkGeo() { const t = items.link(), g = new InstancedBufferGeometry(), a = new Float32Array(LINKS); g.setAttribute('position', t.attributes.position); g.setAttribute('normal', t.attributes.normal); g.setIndex(t.index); for (let i = 0; i < LINKS; i++) a[i] = i; g.setAttribute('aN', new InstancedBufferAttribute(a, 1)); g.instanceCount = LINKS; return g; }
const MAKE = { links: linkGeo, quad: () => new PlaneGeometry(1, 1), grid: () => new PlaneGeometry(1, 1, 96, 28), box: () => new BoxGeometry(1, 1, 1), bolt: boltGeo, flock: flockGeo } as const;
const GEO = new Map<string, BufferGeometry>();
const geo = (k: keyof typeof MAKE) => { let g = GEO.get(k); if (!g) GEO.set(k, (g = MAKE[k]())); return g; };


/** Przepis na widmo: kształt i shader. Fragment zwraca kolor przemnożony przez krycie. */
export interface Kind { id: string; geo: keyof typeof MAKE; vert: string; frag: string; side?: Side; /** Naklejka: rysuje się w zwykłej scenie w pełnej ostrości, bez smug echa. W takim shaderze nie wolno wołać l_soft ani l_scene (sof i on są bezpieczne). */ decal?: boolean; /** Naklejka, która zapisuje głębię (łańcuchy). */ thick?: boolean; /** Bez prześwitu wokół głowy demona (rzeczy, które i tak stoją za nim albo mają być przy twarzy). */ bare?: boolean }
const KINDS: Kind[] = [];
export const kind = (k: Kind): Kind => { KINDS.push(k); return k; };
export interface Uni { /** 0..1 życia, sekundy, siła, obrót, ziarno. */ uK: IUniform<number>; uT: IUniform<number>; uA: IUniform<number>; uR: IUniform<number>; uS: IUniform<number>; uC: IUniform<Color>; uC2: IUniform<Color>; /** Pudło marszu promienia. */ uB: IUniform<Vector3>; uP: IUniform<Vector4>; uQ: IUniform<Vector4>; uV: IUniform<Vector4[]> }
export interface Shade { kind: Kind; mesh: Mesh; u: Uni }
export interface ShowOpts {
  at?: At; rot?: [number, number, number]; size?: number | [number, number, number]; box?: [number, number, number];
  ttl: number; delay?: number; /** Wejście i zejście w sekundach. */ fade?: [number, number]; power?: number;
  color?: ColorRepresentation; color2?: ColorRepresentation; p?: number[]; q?: number[]; v?: Vector3[]; turn?: number; seed?: number; order?: number;
  each?(s: Shade, k: number, t: number, dt: number): void; end?(): void;
}
/** Siatki i materiały wracają do puli, więc drugi rzut tej samej mocy niczego nie tworzy ani nie kompiluje. */
const POOL = new Map<string, Shade[]>(), LIVE = new Set<Shade>(); let owner: Flux | null = null;
const KEEP = 24;
function give(s: Shade) { if (!LIVE.delete(s)) return; s.mesh.removeFromParent(); const p = POOL.get(s.kind.id) ?? []; POOL.set(s.kind.id, p); if (p.length < KEEP) p.push(s); else (s.mesh.material as Material).dispose(); }
function take(k: Kind): Shade {
  const s = POOL.get(k.id)?.pop(); if (s) { LIVE.add(s); return s; }
  const u: Uni = { uK: { value: 0 }, uT: { value: 0 }, uA: { value: 0 }, uR: { value: 0 }, uS: { value: 0 }, uC: { value: new Color() }, uC2: { value: new Color() }, uB: { value: V(1, 1, 1) }, uP: { value: new Vector4() }, uQ: { value: new Vector4() }, uV: { value: Array.from({ length: 8 }, () => new Vector4()) } };
  const open_ = k.decal || k.bare, src = open_ ? { vert: k.vert, frag: k.frag } : veiled(k.vert, k.frag), mt = fxMat({ side: k.side ?? DoubleSide, defines: k.decal ? { DECAL: '' } : {}, uniforms: { ...(u as unknown as Record<string, IUniform>), ...(open_ ? {} : { uFace: FACE }) }, vert: `${GLSL}\n${src.vert}`, frag: `${GLSL}\n${FRAG}\n${src.frag}` }), m = new Mesh(geo(k.geo), mt); if (k.decal) { mt.depthTest = true; mt.polygonOffset = true; mt.polygonOffsetFactor = mt.polygonOffsetUnits = -4; mt.depthWrite = !!k.thick; } else toFx(m); m.frustumCulled = false; const o: Shade = { kind: k, mesh: m, u }; LIVE.add(o); return o;
}
/** Pokazuje widmo na ttl sekund. at może być ruchome, each steruje resztą co klatkę. */
export function show(c: FxCall, k: Kind, o: ShowOpts): Shade {
  if (owner !== c.flux) { for (const s of [...LIVE]) give(s); owner = c.flux; }
  const s = take(k), { mesh: m, u } = s, z = o.size ?? 1, d = o.delay ?? 0, [fi, fo] = o.fade ?? [0.12, 0.4]; m.rotation.set(...(o.rot ?? [0, 0, 0])); typeof z === 'number' ? m.scale.setScalar(z) : m.scale.set(...z); m.position.set(0, 0, 0); if (o.at) m.position.copy(val(o.at)); m.renderOrder = o.order ?? 3;
  u.uC.value.set(o.color ?? c.color); u.uC2.value.set(o.color2 ?? c.color2); u.uB.value.set(...(o.box ?? [1, 1, 1])); u.uP.value.fromArray([0, 0, 0, 0].map((x, i) => o.p?.[i] ?? x)); u.uQ.value.fromArray([0, 0, 0, 0].map((x, i) => o.q?.[i] ?? x)); o.v?.forEach((p, i) => u.uV.value[i].set(p.x, p.y, p.z, 0)); u.uR.value = o.turn ?? 0; u.uS.value = o.seed ?? Math.random(); u.uK.value = u.uT.value = u.uA.value = 0; m.visible = false; c.flux.obj.add(m);
  c.flux.loop(o.ttl + d, (dt, _k, tt) => { const t = tt - d; if (t < 0 || !LIVE.has(s)) return; m.visible = true; u.uT.value = t; u.uK.value = clamp(t / o.ttl); u.uA.value = (o.power ?? 1) * ease(0, fi, t) * ease(0, fo, o.ttl - t); if (o.at) m.position.copy(val(o.at)); o.each?.(s, u.uK.value, t, dt); }, () => { give(s); o.end?.(); });
  return s;
}
/** Trzy odmiany materiału rzucanych drobiazgów. Zostają na zawsze: gdy zniknie ostatni użytkownik shadera, następny rzut kompilowałby go od nowa. */
let spare: Material[] | null = null;
function warmThings(f: Flux) {
  spare ??= [{}, { side: 2 as const }, { opacity: 0.8 }].map(o => mat(OUT, { rough: 0.9, vertexColors: true, ...o }));
  for (const m of spare) { const im = new InstancedMesh(items.rock(), m, 1); im.setMatrixAt(0, M0); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; f.obj.add(im); let n = 0; const go = () => { if (++n > 2) { im.removeFromParent(); im.dispose(); } else f.after(0, go); }; f.after(0, go); }
}
/** Buduje po jednej sztuce każdego widma na jedną klatkę: wywołane przy wczytywaniu nocy usuwa przycięcie przy pierwszym rzucie. */
export function warm(f: Flux) { warmThings(f); if (owner !== f) { for (const s of [...LIVE]) give(s); owner = f; } for (const k of KINDS) { const s = take(k); s.mesh.scale.setScalar(1e-4); s.u.uA.value = 0; f.obj.add(s.mesh); let n = 0; const go = () => { if (++n > 2) give(s); else f.after(0, go); }; f.after(0, go); } }

/**
 * Bryła z pola odległości, liczona w pudle (uB, metry) wokół siatki. map(p): odległość, look(p, n, v, e): kolor powierzchni przemnożony przez krycie,
 * v to kierunek do kamery, e pokrycie krawędzi. halo: poświata tuż obok bryły.
 */
export const solid = (id: string, map: string, look: string, o: { steps?: number; halo?: string } = {}): Kind => kind({ id, geo: 'box', side: BackSide,
  vert: /* glsl */`varying vec3 vW, vO, vP; varying float vF; void main(){ vF = 2./projectionMatrix[1][1]; vP = position*uB; vec4 w = modelMatrix * vec4(vP, 1.); vW = w.xyz; vO = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  frag: /* glsl */`varying vec3 vW, vO, vP; varying float vF; ${map}
    ${look}
    void main(){ vec3 rd = normalize(vP - vO), wd = normalize(vW - cameraPosition), fw = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); float sc = length(vW - cameraPosition) / length(vP - vO), lim = l_scene() / max(.2, dot(wd, fw)) / sc;
      vec3 m = 1./rd, n0 = m*vO, k0 = abs(m)*uB*.5; vec3 t1 = -n0-k0, t2 = -n0+k0; float t = max(max(max(t1.x,t1.y),t1.z), 0.), far = min(min(min(t2.x,t2.y),t2.z), lim); if (far <= t) discard;
      float px = max(length(vP - vO)*vF/fRes.y, .004), best = 1e3, tb = t; bool hit = false; for (int i = 0; i < ${o.steps ?? 34}; i++) { float d = map(vO + rd*t); if (d < best) { best = d; tb = t; } if (d < px*.35) { hit = true; break; } t += d*.86; if (t > far) break; }
      vec4 col = vec4(0.); float e = hit ? 1. : smoothstep(px*1.6, px*.35, best);
      if (e > .01) { vec3 p = vO + rd*tb; vec2 h = vec2(1., -1.)*px*.8; vec3 n = normalize(h.xyy*map(p+h.xyy) + h.yyx*map(p+h.yyx) + h.yxy*map(p+h.yxy) + h.xxx*map(p+h.xxx) + 1e-6); col = look(p, n, -rd, e) * e; }
      ${o.halo ? `if (!hit) col += ${o.halo} * (1.-e);` : ''} if (max(max(col.r, col.g), max(col.b, col.a)) * uA < .003) discard; gl_FragColor = col * uA; }` });

/** Szeroka wstęga po krzywej przez uV[0..3]. bend: dodatkowe wygięcie (zmienne u, v, off), frag dostaje vQ = (0..1 wzdłuż, -1..1 w poprzek). */
export const ribbon = (id: string, bend: string, frag: string, decal = false): Kind => kind({ id, geo: 'grid', side: DoubleSide, decal,
  vert: /* glsl */`varying vec2 vQ; vec3 bz(float u){ float w = 1.-u; return uV[0].xyz*w*w*w + uV[1].xyz*3.*w*w*u + uV[2].xyz*3.*w*u*u + uV[3].xyz*u*u*u; }
    void main(){ float u = position.x + .5, v = position.y*2.; vec3 off = vec3(0.); float wide = uP.x; vec3 p = bz(u), d = normalize(bz(min(1., u+.01)) - bz(max(0., u-.01)) + 1e-5); vec3 s = normalize(cross(d, normalize(cameraPosition - p)) + 1e-5); ${bend} vQ = vec2(u, v); gl_Position = projectionMatrix * viewMatrix * vec4(p + s*v*wide*.5 + off, 1.); }`, frag });

/** Rura po krzywej przez uV[0..3]. rad: promień (zmienne u 0..1, a kąt), frag dostaje vQ = (wzdłuż, dookoła 0..1), vN normalną w układzie kamery i vE kierunek do kamery. */
export const tube = (id: string, rad: string, frag: string): Kind => kind({ id, geo: 'grid', side: DoubleSide,
  vert: /* glsl */`varying vec2 vQ; varying vec3 vN, vE; vec3 bz(float u){ float w = 1.-u; return uV[0].xyz*w*w*w + uV[1].xyz*3.*w*w*u + uV[2].xyz*3.*w*u*u + uV[3].xyz*u*u*u; }
    float rad(float u, float a){ return ${rad}; }
    void main(){ float u = position.x + .5, a = (position.y+.5)*6.28319; vec3 p = bz(u), d = normalize(bz(min(1., u+.01)) - bz(max(0., u-.01)) + 1e-5), s = normalize(cross(d, vec3(.13,.21,1.))), t = cross(s, d), n = s*cos(a) + t*sin(a); vQ = vec2(u, position.y + .5); vec4 mv = viewMatrix*vec4(p + n*rad(u, a), 1.); vN = (viewMatrix*vec4(n, 0.)).xyz; vE = -mv.xyz; gl_Position = projectionMatrix*mv; }`, frag });
/** Ustawia cztery punkty krzywej. */
export const curve = (s: Shade, a: Vector3, b: Vector3, d: Vector3, e: Vector3) => { [a, b, d, e].forEach((p, i) => s.u.uV.value[i].set(p.x, p.y, p.z, 0)); };
/** Sylwetka człowieka z pola odległości: stopy w y = -1, czubek głowy w y = 1. Dół rozwiewa się w ogon, gdy uP.x rośnie do 1. */
export const MAN = /* glsl */`
  float map(vec3 q){ vec3 p = q; float loose = uP.x, low = smoothstep(.1, -1., p.y); p.xz += loose*low*.24*vec2(sin(p.y*5. + fClock*5. + uS*9.), cos(p.y*4.3 + fClock*4.1)); p.x = p.x; float ax = abs(p.x);
    float d = egg(p - vec3(0.,.78,.03), vec3(.15,.2,.17)); d = smin(d, cap(p, vec3(0.,.52,0.), vec3(0.,.62,.01), .075, .06), .06); d = smin(d, egg(p - vec3(0.,.28,0.), vec3(.25,.3,.15)), .1); d = smin(d, egg(p - vec3(0.,-.06,0.), vec3(.2,.2,.14)), .12);
    vec3 e = vec3(ax, p.yz), sh = vec3(.25,.44,0.), el = mix(vec3(.36,.1,.03), vec3(.52,.5,.12), uP.y), ha = mix(vec3(.36,-.2,.14), vec3(.6,.86,.24), uP.y); d = smin(d, cap(e, sh, el, .07, .055), .07); d = smin(d, cap(e, el, ha, .052, .04), .04); d = smin(d, egg(e - ha - vec3(0.,-.03+.08*uP.y,.01), vec3(.045,.075,.05)), .04);
    float leg = cap(e, vec3(.1,-.14,0.), vec3(.12,-.95,.02), .1, .055), tail = cap(p, vec3(0.,-.1,0.), vec3(.12*sin(fClock*3.),-1.05,-.05), .2, .015); return smin(d, mix(leg, tail, loose), .1) + (l_noise(q*6. + vec3(0.,-fClock*1.6,uS*20.))-.5)*.05*(1. + loose); }`;

// ------------------------------------------------------------------ błyskawica
/** uV[0..1]: końce, uP: poszarpanie, grubość, długość gałęzi, liczba gałęzi, uQ.x: jak daleko dobiegła. */
export const BOLT = kind({ id: 'piorun', geo: 'bolt',
  vert: /* glsl */`varying vec3 vQ; vec3 jag(float u, float id){ vec3 o = vec3(0.); float a = 1., f = 3.7; for (int i = 0; i < 4; i++) { float x = u*f, k = floor(x); o += mix(h3(k + id*31. + f*7.), h3(k+1. + id*31. + f*7.), fract(x))*a; a *= .52; f *= 2.13; } return o; }
    vec3 trunk(float u){ return mix(uV[0].xyz, uV[1].xyz, u) + jag(u, 0.)*uP.x*min(1., min(u, 1.-u)*7.); }
    vec3 pt(float b, float u){ if (b < .5) return trunk(u); float s = .08 + .74*h1(b*3.7); vec3 d = normalize(h3(b*5.1)*vec3(1.,.8,.55) + normalize(uV[1].xyz-uV[0].xyz)*.75) * uP.z*(.4 + .9*h1(b*9.3)); return trunk(s) + d*u + jag(u, b)*uP.x*.6*u; }
    void main(){ float b = position.x, u = position.y, s = b < .5 ? 0. : .08 + .74*h1(b*3.7), at = b < .5 ? u : s + u*.3; vec3 p = pt(b, u), q = pt(b, min(1., u+.02)) - pt(b, max(0., u-.02)); vec4 mv = viewMatrix * vec4(p, 1.); vec2 d = normalize((viewMatrix * vec4(q, 0.)).xy + 1e-5); float w = uP.y * (b < .5 ? 1. - u*.35 : .5*(1.-u*.85)) * step(b, uP.w) * step(at, uQ.x); mv.xy += vec2(-d.y, d.x)*position.z*w; vQ = vec3(position.z, u, b); gl_Position = projectionMatrix * mv; }`,
  frag: /* glsl */`varying vec3 vQ; void main(){ float v = abs(vQ.x), core = smoothstep(.3, .06, v), halo = pow(1.-v, 2.4); float a = (halo*.5 + core) * uA * l_soft(.25); if (a < .004) discard; gl_FragColor = vec4((mix(uC, uC2, core)*halo*1.1 + core*vec3(1.)*1.5) * uA * l_soft(.25), a*.12); }` });
export interface BoltOpts { ttl?: number; wide?: number; jag?: number; arms?: number; reach?: number; power?: number; color?: ColorRepresentation; color2?: ColorRepresentation; delay?: number; /** Ile razy wyładowanie się powtarza po tym samym torze z nowym kształtem. */ again?: number }
/** Rozgałęziona błyskawica od a do b. Błyska kilka razy, za każdym razem inaczej. */
export function bolt(c: FxCall, a: At, b: At, o: BoltOpts = {}) {
  const n = 1 + (o.again ?? 2), ttl = o.ttl ?? 0.45; let was = -1;
  return show(c, BOLT, { ttl, delay: o.delay, fade: [0.001, 0.08], color: o.color ?? c.color, color2: o.color2 ?? '#ffffff', p: [o.jag ?? 0.35, o.wide ?? 0.12, o.reach ?? 1, o.arms ?? 6], order: 6, each: (s, k, t) => { const A = val(a), B = val(b), i = Math.floor(k * n); s.u.uV.value[0].set(A.x, A.y, A.z, 0); s.u.uV.value[1].set(B.x, B.y, B.z, 0); s.u.uQ.value.x = clamp(t / 0.05); if (i !== was) { was = i; if (i) s.u.uS.value = Math.random(); } const q = (k * n) % 1; s.u.uA.value = (o.power ?? 1.6) * (c.calm ? 0.55 * (1 - k) : (1 - q) ** 1.5 * (1 - 0.45 * k)); } });
}

// ------------------------------------------------------------------ nastrój pokoju
interface Tint { frost: number; wet: number; gloom: number }
const TINTS = new WeakMap<Cell, Set<Tint>>();
/** Kilka mocy naraz: wygrywa najsilniejsza. Gdy skończy się ostatnia, wartości wracają do zera. */
function blend(cell: Cell) { const set = TINTS.get(cell); let f = 0, w = 0, g = 0; if (set) for (const q of set) { f = Math.max(f, q.frost); w = Math.max(w, q.wet); g = Math.max(g, q.gloom); } cell.u.lFrost.value = f; cell.u.lWet.value = w; cell.u.lGloom.value = g; }
/** Lampa: scena może czytać `room.dim` i przygaszać też klosz. Mnożymy tu światło komórki, bo scena ustawia je co klatkę na nowo. */
const LAMPS = new WeakMap<Room3, Set<{ k: number }>>();
export interface MoodOpts { frost?: number; wet?: number; gloom?: number; /** O ile przygasa lampa 0..1. */ lamp?: number; in?: number; hold?: number; out?: number; delay?: number; /** Falowanie siły w czasie. */ pulse?(t: number): number }
/** Szron, mokro, mrok i przygaszona lampa w pokoju. Zawsze wracają. */
export function mood(c: FxCall, r: Room3, o: MoodOpts) {
  const q: Tint = { frost: 0, wet: 0, gloom: 0 }, set = TINTS.get(r.cell) ?? new Set<Tint>(), d = o.delay ?? 0, a = o.in ?? 0.25, h = o.hold ?? 0.6, z = o.out ?? 1.2; TINTS.set(r.cell, set); set.add(q); const ls = LAMPS.get(r) ?? new Set<{ k: number }>(), l = { k: 0 }; if (o.lamp) { LAMPS.set(r, ls); ls.add(l); } const lamp = () => { r.dim = Math.max(0, ...[...ls].map(x => x.k)); };
  c.flux.loop(d + a + h + z, (_dt, _k, tt) => { const t = tt - d, e = t < 0 ? 0 : env(t, a, h, z) * (o.pulse?.(t) ?? 1); q.frost = e * (o.frost ?? 0); q.wet = e * (o.wet ?? 0); q.gloom = e * (o.gloom ?? 0); blend(r.cell); if (o.lamp) { l.k = clamp(e * o.lamp); lamp(); const m = 1 - l.k; r.cell.u.lLampA.value.w *= m; r.cell.u.lLampB.value.w *= m; } }, () => { set.delete(q); ls.delete(l); blend(r.cell); lamp(); });
}
interface VeinJob { slot: 0 | 1; t: number }
const VEINS = new WeakMap<Cell, [VeinJob | null, VeinJob | null]>();
/** Żyły fluxu rozchodzą się po ścianach i meblach. Gdy oba miejsca są zajęte, ustępują starsze. */
export function veins(c: FxCall, r: Room3, at: At, o: { r?: number; k?: number; color?: ColorRepresentation; in?: number; hold?: number; out?: number; delay?: number; /** Promień na starcie (ułamek końcowego). */ start?: number; pulse?(t: number): number } = {}) {
  const go = () => {
    const slots = VEINS.get(r.cell) ?? [null, null]; VEINS.set(r.cell, slots); const slot: 0 | 1 = !slots[1] ? 1 : !slots[0] ? 0 : slots[1].t > slots[0].t ? 1 : 0, job: VeinJob = { slot, t: 0 }, col = new Color(o.color ?? c.color), a = o.in ?? 0.35, h = o.hold ?? 0.4, z = o.out ?? 1.2, R = o.r ?? 4, k0 = o.k ?? 1, s0 = o.start ?? 0.1, p = V(); slots[slot] = job;
    c.flux.loop(a + h + z, (dt, _k, t) => { job.t += dt; if (slots[slot] !== job) return; const e = ease(0, a * 1.3 + h * 0.5, t); r.cell.veins(slot, p.copy(val(at)), R * (s0 + (1 - s0) * e), col, k0 * ease(0, a * 0.5, t) * (1 - ease(a + h, a + h + z, t)) * (o.pulse?.(t) ?? 1)); }, () => { if (slots[slot] === job) { slots[slot] = null; r.cell.veins(slot, p, 0, col, 0); } });
  };
  if (o.delay) c.flux.after(o.delay, go); else go();
}
/** Miganie lampy. W spokojnym trybie tylko łagodnie przygasa. */
export function flick(c: FxCall, r: Room3, s: number, delay = 0) { if (c.calm) mood(c, r, { lamp: 0.5, in: 0.3, hold: s * 0.4, out: 0.5, delay }); else if (delay) c.flux.after(delay, () => r.flicker(s)); else r.flicker(s); }
/** Szarpnięcie meblami: fala rozchodzi się od punktu. speed w m/s. */
export function shove(c: FxCall, r: Room3, k: number, from: Vector3 = c.from, delay = 0, speed = 14) { for (const p of r.props) { const d = p.at.distanceTo(from); c.flux.after(delay + d / speed, () => p.kick(k * clamp(1.15 - d * 0.05, 0.35, 1))); } }

// ------------------------------------------------------------------ miejsca
/** Mebel, w którym demon ma siedlisko. Demon stoi obok niego, więc to, co wychodzi z mebla, zaczyna się tutaj. */
export const seat = (c: FxCall) => [...c.room.props].sort((a, b) => Math.hypot(a.at.x - c.from.x, (a.at.y - c.from.y) * 0.4) - Math.hypot(b.at.x - c.from.x, (b.at.y - c.from.y) * 0.4)).find(p => Math.abs(p.at.x - c.from.x) < p.w / 2 + 1.3);
export const mid = (r: Room3) => middle(r.box);
export const wide = (r: Room3) => r.box.x1 - r.box.x0;
export const inside = (r: Room3, p: Vector3) => p.x >= r.box.x0 - 0.3 && p.x <= r.box.x1 + 0.3 && p.y >= r.box.y0 - 0.5 && p.y <= r.box.y1 + 0.3;
/** Ludzie, których dotyczy moc (cel albo wszyscy), opcjonalnie z jednego pokoju. */
export const folk = (c: FxCall, r?: Room3): Victim[] => { const a = c.target ? [c.target] : c.victims; return r ? a.filter(v => inside(r, v.feet())) : a; };
/** Najbliższa ofiara albo środek pokoju. */
export const prey = (c: FxCall): { feet(): Vector3; chest(): Vector3; head(): Vector3 } => { const a = [...folk(c)].sort((x, y) => x.feet().distanceTo(c.from) - y.feet().distanceTo(c.from))[0]; if (a) return a; const m = mid(c.room), f = V(m.x + (m.x > c.from.x ? 1 : -1), c.room.box.y0, -1.4); return { feet: () => f.clone(), chest: () => f.clone().setY(f.y + 1.25), head: () => f.clone().setY(f.y + 1.9) }; };
export const floorAt = (r: Room3, x: number, z: number, up = 0.02) => V(clamp(x, r.box.x0 + 0.3, r.box.x1 - 0.3), r.box.y0 + up, clamp(z, r.box.z0 + 0.2, -0.15));
export const spot = (r: Room3, z0 = -3.6, z1 = -0.6, y0 = 0.4, y1 = 2.6) => V(rnd(r.box.x0 + 0.5, r.box.x1 - 0.5), r.box.y0 + rnd(y0, y1), rnd(z0, z1));
/** Odsuwa punkt w bok, żeby widmo nie stanęło na demonie. */
export const away = (c: FxCall, p: Vector3, gap = 1.5) => { const d = p.x - c.from.x, b = c.room.box; if (Math.abs(d) < gap) { const s = d < 0 ? -1 : 1, x = c.from.x + s * gap; p.x = x > b.x0 + 0.4 && x < b.x1 - 0.4 ? x : c.from.x - s * gap; } return p; };
/** Kość demona, a gdy jej nie ma, środek siedliska. */
export const bone = (c: FxCall, name: string): (() => Vector3) => { const v = V(); return () => (c.demon.rig.bones[name] && c.demon.show > 0.05 ? c.demon.boneAt(name, v) : v.copy(c.from)); };
/** Pokoje po kolei od źródła: fn(pokój, opóźnienie, numer). */
export function spread(c: FxCall, speed: number, fn: (r: Room3, delay: number, i: number) => void) { const d = (r: Room3) => (r === c.room ? 0 : mid(r).distanceTo(c.from)); [...c.rooms].sort((a, b) => d(a) - d(b)).forEach((r, i) => fn(r, d(r) / speed, i)); }
/** Fala uderzeniowa od razu z promieniem: bez brzydkiego supła w punkcie startu. */
export function boom(c: FxCall, at: Vector3, size = 3, force = 0.5, dur = 0.7) { c.flux.wave(at, size, force, dur); const w = c.flux.waves[c.flux.waves.length - 1]; if (w) w.t = dur * 0.13; }
/** Zapowiedź: drobiny i smugi ściągane do punktu. */
export function gather(c: FxCall, at: Vector3, o: { n?: number; r?: number; t?: number; color?: ColorRepresentation; size?: number } = {}) { const r = o.r ?? 1.6, t = o.t ?? 0.3; c.flux.burst({ kind: 'spark', n: o.n ?? 22, at, spread: r, out: (-r / t) * 0.75, jit: 0.2, life: [t * 0.8, t * 1.25], size: [Math.min(0.036, o.size ?? 0.026), 0.01], color: o.color ?? c.color, color2: c.color2, power: 1.1, drag: 0.4, curl: 0.5 }); }

// ------------------------------------------------------------------ prawdziwe przedmioty
/** Ostatnie materiały czekają w kolejce, żeby program shadera nie znikał między rzutami. */
const LATE: Material[] = []; const later = (m: Material) => { LATE.push(m); if (LATE.length > 14) LATE.shift()!.dispose(); };
export interface Thing { pos: Vector3; vel: Vector3; rot: Vector3; spin: Vector3; size: number; /** Kiedy startuje (s). */ from: number; on: boolean; rest: boolean; tag: number }
const DUMMY = new Object3D(), M0 = new Matrix4().makeScale(0, 0, 0), Q0 = new Quaternion();
/**
 * Stado jednakowych przedmiotów oświetlonych jak reszta pokoju. each rusza każdym z nich, a przedmiot bez each spada, odbija się i zostaje na podłodze.
 * Znikają malejąc przez ostatnie 0.4 s.
 */
export function things(c: FxCall, cell: Cell, g: BufferGeometry, look: MatOpts, list: Thing[], ttl: number, o: { floor?: number; grav?: number; bounce?: number; shadow?: boolean; each?(q: Thing, t: number, dt: number, i: number): void; done?(): void } = {}) {
  const m = mat(cell, look), im = new InstancedMesh(g, m, list.length); im.castShadow = o.shadow ?? true; im.receiveShadow = true; im.frustumCulled = false; for (let i = 0; i < list.length; i++) im.setMatrixAt(i, M0); c.flux.obj.add(im);
  c.flux.loop(ttl, (dt, _k, t) => {
    const out = ease(0, 0.4, ttl - t); list.forEach((q, i) => {
      if (t < q.from || !q.on) { im.setMatrixAt(i, M0); return; }
      if (o.each) o.each(q, t - q.from, dt, i); else if (!q.rest) { q.vel.y -= (o.grav ?? 9) * dt; q.pos.addScaledVector(q.vel, dt); q.rot.addScaledVector(q.spin, dt); const y = (o.floor ?? -1e3) + q.size * 0.3; if (q.pos.y < y) { q.pos.y = y; q.vel.y *= -(o.bounce ?? 0.35); q.vel.x *= 0.6; q.vel.z *= 0.6; q.spin.multiplyScalar(0.55); if (q.vel.y < 0.35) { q.rest = true; } } }
      DUMMY.position.copy(q.pos); DUMMY.rotation.set(q.rot.x, q.rot.y, q.rot.z); DUMMY.scale.setScalar(q.size * out); DUMMY.updateMatrix(); im.setMatrixAt(i, DUMMY.matrix);
    }); im.instanceMatrix.needsUpdate = true;
  }, () => { im.removeFromParent(); im.dispose(); later(m); o.done?.(); });
  return im;
}
export const thing = (pos: Vector3, o: Partial<Thing> = {}): Thing => ({ pos, vel: V(), rot: V(rnd(0, 6), rnd(0, 6), rnd(0, 6)), spin: V(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)), size: 1, from: 0, on: true, rest: false, tag: 0, ...o });
/** Kierunek osi +Y na wektor. */
export const aim = (m: Object3D, d: Vector3) => m.quaternion.copy(Q0.setFromUnitVectors(UP, d));
const UP = V(0, 1, 0);

// ------------------------------------------------------------------ małe wspólne widma
/** Pierścień na podłodze albo ścianie: kręgi wody, fala, plama. uP: grubość 0..1, wypełnienie środka, liczba kręgów, falowanie brzegu. */
export const RING = kind({ id: 'krag', geo: 'quad', vert: FLAT, frag: /* glsl */`varying vec2 vQ; varying vec3 vW; void main(){ float r = length(vQ), an = atan(vQ.y, vQ.x); float w = l_noise(vec3(cos(an)*2.2, sin(an)*2.2, fClock*1.3 + uS*30.))-.5; r += w*uP.w; float R = 1.-(1.-uK)*(1.-uK), a = 0.; for (float i = 0.; i < 3.; i++) { if (i >= uP.z) break; float q = R*.94 - i*.17; if (q > 0.) a += smoothstep(uP.x, 0., abs(r-q)) * (1.-i*.28) * smoothstep(0., .12, q); } a += uP.y*smoothstep(R, R*.2, r)*(.5+.5*l_fbm(vec3(vW.xz*2.+vW.y, fClock*.8))); a *= uA * smoothstep(1., .93, r) * on(.3); /* krąg na podłodze nie wychodzi poza swój pokój */ if (uQ.y < uQ.z && (vW.x < uQ.y || vW.x > uQ.z || vW.z > -.02)) discard; if (a < .004) discard; gl_FragColor = vec4(mix(uC, uC2, a*.6)*a, a*uQ.x); }` });
export function ring(c: FxCall, at: At, size: number, o: { ttl?: number; delay?: number; thick?: number; fill?: number; n?: number; wob?: number; power?: number; color?: ColorRepresentation; color2?: ColorRepresentation; solid?: number; wall?: boolean } = {}) { const p = val(at), q = o.wall ? undefined : c.rooms.find(r => inside(r, p)); return show(c, RING, { at, size: size * 2, rot: o.wall ? [0, 0, 0] : [-Math.PI / 2, 0, 0], ttl: o.ttl ?? 0.8, delay: o.delay, fade: [0.03, (o.ttl ?? 0.8) * 0.75], power: o.power ?? 1.2, color: o.color, color2: o.color2, p: [o.thick ?? 0.07, o.fill ?? 0, o.n ?? 1, o.wob ?? 0.06], q: [o.solid ?? 0.1, q?.box.x0 ?? 1, q?.box.x1 ?? 0] }); }
/** Dusza: sylwetka człowieka z mgły, z pustymi oczami i otwartymi ustami. uP.x: rozwiany dół, uP.y: uniesione ręce, uP.z: rozwarcie ust. */
export const SOUL = solid('dusza', MAN, /* glsl */`vec4 look(vec3 p, vec3 n, vec3 v, float e){ float rim = pow(1.-max(0., dot(n, v)), 1.8), fl = l_fbm(p*3.6 + vec3(0.,-fClock*1.7,uS*9.)); vec2 f = vec2(abs(p.x), p.y); float fr = smoothstep(0., .06, p.z); float hole = max(smoothstep(.045, .025, length((f - vec2(.06,.82))*vec2(1.,.8))), smoothstep(.05, .03, length((f - vec2(0.,.69 - .02*uP.z))*vec2(1., .9/(.4 + uP.z)))))*fr; float tail = smoothstep(-1.05, -.2, p.y + (fl-.5)*.5); vec3 col = uC*(.07 + .16*smoothstep(.4,.7,fl)) + mix(uC, uC2, .5)*rim*.75; return vec4(col*(1.-hole), .2 + .3*rim + hole*.7)*tail; }`, { steps: 30, halo: 'vec4(uC*exp(-best*13.)*.12, 0.)' });
/** Miękka plama mroku albo światła przodem do kamery. uP.x: krycie, uP.y: postrzępienie. */
export const BLOB = kind({ id: 'plama', geo: 'quad', vert: BILL, frag: /* glsl */`varying vec2 vQ; void main(){ float r = length(vQ); float n = l_fbm(vec3(vQ*1.7, fClock*.5 + uS*20.)); float a = smoothstep(1., .05, r + (n-.5)*uP.y) * uA * l_soft(.7); if (a < .004) discard; gl_FragColor = vec4(mix(uC, uC2, n*(1.-r))*a*uP.z, a*uP.x); }` });

// ------------------------------------------------------------------ sobowtór
/** Powiększone widmo samego demona: ta sama siatka i te same kości, ale przeniesione i przeskalowane wokół stóp. */
export interface Twin { /** Gdzie stoją stopy. */ to: Vector3; scale: number; /** 0..1 obecność, 1 = gęste. */ show: number; /** Rozwiewanie 0..1. */ gone: number; yaw: number }
const TWIN_V = /* glsl */`#include <common>
#include <skinning_pars_vertex>
uniform vec4 uV[8]; uniform vec4 uP, uQ; varying vec3 vN, vE, vB; varying float vY;
void main(){ vB = position; vec3 objectNormal = normal;
#include <skinbase_vertex>
#include <skinnormal_vertex>
vec3 transformed = position + normal*.02;
#include <skinning_vertex>
vec4 w = modelMatrix * vec4(transformed, 1.); vec3 n = mat3(modelMatrix)*objectNormal; float c = cos(uP.w), s = sin(uP.w); mat3 r = mat3(c,0.,-s, 0.,1.,0., s,0.,c); vec3 q = r*(w.xyz - uV[1].xyz); vY = q.y; float g = uP.z; vec3 wob = l_curl(q*1.1 + vec3(0.,-fClock*.9,3.)) * (.05 + g*.9) * (.35 + .65*smoothstep(1.2, 0., q.y)); w.xyz = uV[0].xyz + (q + wob)*uP.x; vN = normalize((viewMatrix * vec4(r*n, 0.)).xyz); vec4 mv = viewMatrix * w; vE = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const TWIN_F = /* glsl */`uniform vec3 uC, uC2; uniform vec4 uP, uQ; varying vec3 vN, vE, vB; varying float vY;
void main(){ float d = abs(dot(normalize(vN), normalize(vE))), rim = pow(1.-d, 2.2), flow = l_fbm(vB*3.4 + vec3(0., -fClock*1.4, 2.)), eat = l_fbm(vB*2.6 + 9.) - uP.z*1.1 + .1; if (eat < 0.) discard; float edge = smoothstep(.12, 0., eat)*step(.01, uP.z); float vein = smoothstep(.52, .7, flow); float so = l_soft(.4)*uP.y; vec3 col = uC*(.03 + .1*vein) + uC*pow(1.-d, 2.)*.4 + mix(uC, uC2, .5)*pow(1.-d, 4.)*1.1 + uC2*edge*.9; gl_FragColor = vec4(col*so, clamp((.72 + rim*.2)*uQ.x*uP.y*l_soft(.3), 0., .96)); }`;
interface TwinSet { group: Object3D; u: Record<'uC' | 'uC2' | 'uP' | 'uQ' | 'uV', IUniform>; busy: boolean }
const TWINS = new WeakMap<object, TwinSet>();
export function twin(c: FxCall, ttl: number, o: { color?: ColorRepresentation; color2?: ColorRepresentation; /** Ile ciemnego dymu w środku 0..1. */ dark?: number; delay?: number; order?: number; /** Bez prześwitu: sobowtór stoi z dala od demona. */ bare?: boolean; each(q: Twin, k: number, t: number): void }) {
  const d = c.demon; let s = TWINS.get(d);
  if (!s) { const u = { uC: { value: new Color() }, uC2: { value: new Color() }, uP: { value: new Vector4() }, uQ: { value: new Vector4() }, uV: { value: Array.from({ length: 8 }, () => new Vector4()) } }, group = new Object3D(), w = veiled(TWIN_V, TWIN_F), m = fxMat({ uniforms: { ...u, uFace: c.tier === 3 && o.bare ? { value: Array.from({ length: 4 }, () => new Vector4()) } : FACE }, vert: w.vert, frag: w.frag, side: DoubleSide }); for (const a of d.built.auras) { const q = new SkinnedMesh(a.geometry, m); q.bind(a.skeleton, a.bindMatrix); q.frustumCulled = false; group.add(q); } toFx(group); s = { group, u, busy: false }; TWINS.set(d, s); }
  if (s.busy) return; s.busy = true; const { group, u } = s, wait = o.delay ?? 0, q: Twin = { to: d.obj.position.clone(), scale: 1, show: 0, gone: 0, yaw: 0 }; u.uC.value.set(o.color ?? c.color); u.uC2.value.set(o.color2 ?? c.color2); u.uQ.value.x = o.dark ?? 0.3; group.visible = false; group.traverse(x => { x.renderOrder = o.order ?? 3; }); c.flux.obj.add(group);
  c.flux.loop(ttl + wait, (_dt, _k, tt) => { const t = tt - wait; if (t < 0) return; group.visible = true; o.each(q, clamp(t / ttl), t); const f = d.obj.position; u.uV.value[0].set(q.to.x, q.to.y, q.to.z, 0); u.uV.value[1].set(f.x, f.y, f.z, 0); u.uP.value.set(q.scale, q.show, q.gone, q.yaw); }, () => { group.removeFromParent(); s.busy = false; });
  return { /** Punkt demona (np. oko) po przeniesieniu na sobowtóra. */ map: (v: Vector3) => { const f = d.obj.position, x = v.x - f.x, z = v.z - f.z, k = Math.cos(q.yaw), n = Math.sin(q.yaw); return v.set(q.to.x + (x * k + z * n) * q.scale, q.to.y + (v.y - f.y) * q.scale, q.to.z + (z * k - x * n) * q.scale); }, q };
}
/** Ustawia sobowtóra tak, żeby jego głowa wypadła w punkcie `to`. Demon w czasie rzutu sam rośnie i się pochyla, więc liczymy to co klatkę. */
export function pin(c: FxCall, q: Twin, head: Vector3, to: Vector3) { const f = c.demon.obj.position, x = head.x - f.x, z = head.z - f.z, k = Math.cos(q.yaw), n = Math.sin(q.yaw); q.to.set(to.x - (x * k + z * n) * q.scale, to.y - (head.y - f.y) * q.scale, to.z - (z * k - x * n) * q.scale); }
/** Gdzie wisi lampa pokoju (albo środek sufitu, gdy jej nie ma). */
export const lampAt = (r: Room3, i = 0) => { const l = (i ? r.cell.u.lLampB : r.cell.u.lLampA).value; return l.x || l.y ? V(l.x, l.y, l.z) : V((r.box.x0 + r.box.x1) / 2, r.box.y1 - 0.4, -1.9); };
/** Pudło obejmujące wszystkie pokoje w zasięgu. */
export const hull = (rs: Room3[]) => rs.map(r => r.box).reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1), z0: Math.min(a.z0, b.z0), z1: Math.max(a.z1, b.z1) }));
