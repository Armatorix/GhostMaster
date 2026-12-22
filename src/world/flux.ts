import { BackSide, BoxGeometry, BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PointLight, Vector3, Vector4, type ColorRepresentation } from 'three';
import { FXU, fxMat, toFx } from './fxlayer.ts';
import type { Box } from './units.ts';

/** Punkt stały albo ruchomy (funkcja wołana co klatkę). */
export type At = Vector3 | (() => Vector3);
const get = (a: At) => (typeof a === 'function' ? a() : a);
const R = (a = -1, b = 1) => a + Math.random() * (b - a);
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);

// ------------------------------------------------------------------ cząstki
export const MOTE = { smoke: 0, spark: 1, dot: 2, drop: 3, feather: 4, moth: 5, flake: 6, ring: 7, shard: 8, leaf: 9, bubble: 10, flame: 11 } as const;
export type MoteKind = keyof typeof MOTE;
export interface Motes {
  kind: MoteKind; n: number; at: At;
  /** Rozrzut miejsca startu (promień kuli albo półwymiary pudełka). */ spread?: number | Vector3;
  /** Prędkość i jej losowość (m/s). out: dodatkowa prędkość od środka na zewnątrz. */ vel?: Vector3; jit?: number; out?: number;
  life?: [number, number]; /** Rozmiar na starcie i na końcu (m). */ size?: [number, number];
  color?: ColorRepresentation; color2?: ColorRepresentation; /** Jasność; >1 zapala bloom. */ power?: number;
  /** 0 = czyste światło, 1 = kryjący dym. Domyślnie dym 0.5, reszta 0.1. */ solid?: number;
  grav?: number; drag?: number; /** Siła wirowania w polu fluxu. */ curl?: number; spin?: number; /** Opóźnienie startu: losowo z zakresu 0..delay. */ delay?: number;
}
const CAP = 9000;
class MotePool {
  readonly mesh: Mesh; private a: InstancedBufferAttribute[]; private i = 0; private lo = CAP; private hi = -1; private wrap = false; quality = 1; /** Pokoje: iskry i odłamki zatrzymują się na podłodze zamiast lecieć przez strop. */ rooms: readonly Box[] = [];
  constructor() {
    const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = ['aPos', 'aVel', 'aCol', 'aCol2', 'aCfg', 'aPhy', 'aGnd'].map(n => { const b = new InstancedBufferAttribute(new Float32Array(CAP * 4), 4); b.setUsage(DynamicDrawUsage); g.setAttribute(n, b); return b; }); for (let k = 0; k < CAP; k++) this.a[0].array[k * 4 + 3] = -1e4; g.instanceCount = CAP;
    this.mesh = toFx(new Mesh(g, fxMat({ side: DoubleSide,
      vert: /* glsl */`uniform vec2 fRes; attribute vec4 aPos, aVel, aCol, aCol2, aCfg, aPhy, aGnd; varying vec2 vQ, vL; varying vec4 vC; varying vec4 vI;
        void main(){ float T = fClock - aPos.w, k = T / aVel.w; if (k < 0. || k > 1.) { gl_Position = vec4(0.,0.,-9.,1.); return; }
          float dr = max(aPhy.y, .001); vec3 v = aVel.xyz; vec3 p = aPos.xyz + v * (1.-exp(-dr*T))/dr; p.y -= .5*aPhy.x*T*T; vec3 sw = l_curl(p*.55 + aPhy.w*.01 + fClock*.12) * aPhy.z; p += sw * T * (.35 + .65*k);
          vec3 vn = v*exp(-dr*T) + vec3(0., -aPhy.x*T, 0.) + sw; if (p.y < aGnd.x) { p.y = aGnd.x + .02*aPhy.w; vn *= .08; } float kind = aCfg.z; float s = mix(aCfg.x, aCfg.y, 1.-(1.-k)*(1.-k)); vec4 mv = viewMatrix * vec4(p, 1.); vec2 q = position.xy; vQ = q; vL = vec2(0., 1.); float px = 2.2*max(.1, -mv.z)/(projectionMatrix[1][1]*fRes.y), dim = min(1., s/px); s = max(s, px); /* drobiny mniejsze od piksela gasną, zamiast migotać */
          if (kind == 1. || kind == 3.) { vec3 d = (viewMatrix * vec4(vn, 0.)).xyz; vec2 dir = length(d.xy) > .001 ? normalize(d.xy) : vec2(0.,1.); float L = 1. + min(9., length(vn)*(kind == 1. ? 1.5 : .8)); mv.xy += (dir*q.y*L + vec2(-dir.y, dir.x)*q.x) * s; }
          else { float a = aPhy.w*6.28 + aCfg.w*T; vec2 e = q; if (kind == 5.) e.x *= .25 + .75*abs(sin(fClock*21. + aPhy.w*40.)); if (kind == 4. || kind == 9.) e.x *= .35 + .65*abs(cos(T*3.1 + aPhy.w*20.)); mat2 M = mat2(cos(a), sin(a), -sin(a), cos(a)); mv.xy += M * e * s;
            /* dym jest jaśniejszy od strony, z której wyszedł: tam jest źródło fluxu */ if (kind == 0.) { vec2 l = (viewMatrix * vec4(aPos.xyz - p, 0.)).xy; vL = (l / (length(l) + .15)) * M; } }
          vC = mix(vec4(aCol.rgb, aCol.a), vec4(aCol2.rgb, aCol.a), k); vC.a *= dim; vI = vec4(k, kind, aPhy.w, aCol2.a*dim); gl_Position = projectionMatrix * mv; }`,
      frag: /* glsl */`varying vec2 vQ, vL; varying vec4 vC; varying vec4 vI;
        void main(){ float r = length(vQ), k = vI.x, kind = vI.y, sd = vI.z, a = 0., hot = 0., shade = 1.; float fade = smoothstep(0., .12, k) * (1. - smoothstep(.55, 1., k));
          if (kind == 0.) { /* kłąb: gęstość z powyginanego szumu, światło z różnicy gęstości w stronę źródła, z wiekiem rozłazi się na włókna */
            if (r > 1.) discard; vec3 p = vec3(vQ*1.7 + sd*37., fClock*.32 + sd*9.); p.xy += (l_noise(p*.9 + 13.) - .5)*1.5; float n = l_fbm(p*1.25), n2 = l_noise(p*1.25 + vec3(vL*.55, .2));
            float th = mix(.22, .5, k); a = smoothstep(1., .15, r + (n-.5)*.8) * smoothstep(1., .72, r) * smoothstep(th, th + .42, n) * 1.25; shade = .2 + 1.45*smoothstep(-.28, .4, (n - n2)*.9 + dot(vQ, vL)*.24 + .06); }
          else if (kind == 1.) { float y = vQ.y*.5+.5; a = smoothstep(mix(.12, 1., y), 0., abs(vQ.x)) * smoothstep(0., .85, y) * smoothstep(1., .86, y); hot = a*a*y; a *= a; }
          else if (kind == 2.) { a = pow(max(0., 1.-r), 2.2); hot = smoothstep(.35, 0., r); }
          else if (kind == 3.) { a = smoothstep(1., .5, length(vec2(vQ.x*1.4, vQ.y))) * .8; hot = smoothstep(.4, 0., length(vQ - vec2(-.2,.4))); }
          else if (kind == 4.) { float w = .42*(1.-pow(abs(vQ.y),1.6)) * (.82 + .18*sin(vQ.y*42.)); a = smoothstep(w, w-.1, abs(vQ.x)); a *= mix(1., .55, smoothstep(.06, .0, abs(vQ.x))); }
          else if (kind == 5.) { vec2 q = vec2(abs(vQ.x), vQ.y); float w = smoothstep(.62, .5, length((q - vec2(.42,.18))*vec2(1.,1.25))) + smoothstep(.36, .26, length(q - vec2(.3,-.42))); a = min(1., w) * (.7 + .3*l_noise(vec3(q*7., sd*9.))) + smoothstep(.1,.05,q.x)*step(abs(vQ.y),.5); a = min(a, 1.); }
          else if (kind == 6.) { float an = atan(vQ.y, vQ.x); float s6 = abs(cos(an*3.)); a = smoothstep(.09, .0, (1.-s6)*r*1.4) * smoothstep(1., .7, r); a += smoothstep(.06,.0,abs(r-.52))*.5; a = min(a,1.); }
          else if (kind == 7.) { a = smoothstep(.16, 0., abs(r-.8)) ; hot = a*.4; }
          else if (kind == 8.) { vec2 q = abs(vQ); a = smoothstep(.72, .66, q.x*(1.+sd) + q.y*.8); hot = step(.5, fract(sd*7. + vQ.x*.6 + vQ.y*.4))*.35*a; }
          else if (kind == 9.) { float w = .5*sin(3.1416*clamp(vQ.y*.5+.5,0.,1.)); a = smoothstep(w, w-.08, abs(vQ.x)) * mix(1., .6, smoothstep(.05,0.,abs(vQ.x))); }
          else if (kind == 10.) { a = smoothstep(.1, 0., abs(r-.86))*.8 + smoothstep(.2,0.,length(vQ-vec2(-.36,.4)))*.9 + .06*step(r,.86); }
          else { float n = l_fbm(vec3(vQ.x*1.8 + sd*20., vQ.y*1.4 - fClock*2.2, sd*30.)); float sh = r + max(0.,vQ.y)*.25; a = smoothstep(1., .2, sh + (n-.45)*1.1) * smoothstep(1., .8, r); hot = smoothstep(.62, .1, sh + (n-.5)); fade = smoothstep(0.,.1,k)*(1.-k); }
          a *= fade * l_soft(kind == 0. ? .7 : .12); if (a < .003) discard; vec3 c = vC.rgb*shade + hot*vC.rgb*1.6 + hot*.25; gl_FragColor = vec4(c * a * vC.a, a * vI.w); }` }))); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  add(o: Motes) {
    const sm = o.kind === 'smoke', n = Math.max(1, Math.round(o.n * this.quality)), c = new Color(o.color ?? '#9fd8e8'), c2 = new Color(o.color2 ?? o.color ?? '#9fd8e8'), life = o.life ?? [0.8, 1.6], size = o.size ?? (sm ? [0.15, 0.6] : [0.05, 0.02]), [P, U, C, D, F, H, G] = this.a, d = V();
    for (let q = 0; q < n; q++) {
      const i = this.i * 4, p = get(o.at); d.set(R(), R(), R()); if (typeof o.spread === 'number' || !o.spread) { while (d.lengthSq() > 1) d.set(R(), R(), R()); }
      const sp = o.spread ?? 0.1, dx = d.x * (typeof sp === 'number' ? sp : sp.x), dy = d.y * (typeof sp === 'number' ? sp : sp.y), dz = d.z * (typeof sp === 'number' ? sp : sp.z), j = o.jit ?? 0.4, u = d.lengthSq() > 0.001 ? d.normalize() : d.set(0, 1, 0), out = o.out ?? 0, k = R(0.7, 1.3);
      P.array[i] = p.x + dx; P.array[i + 1] = p.y + dy; P.array[i + 2] = p.z + dz; P.array[i + 3] = FXU.fClock.value + Math.random() * (o.delay ?? 0);
      U.array[i] = (o.vel?.x ?? 0) + R() * j + u.x * out * k; U.array[i + 1] = (o.vel?.y ?? 0) + R() * j + u.y * out * k; U.array[i + 2] = (o.vel?.z ?? 0) + R() * j + u.z * out * k; U.array[i + 3] = R(life[0], life[1]);
      C.array[i] = c.r; C.array[i + 1] = c.g; C.array[i + 2] = c.b; C.array[i + 3] = o.power ?? 1; D.array[i] = c2.r; D.array[i + 1] = c2.g; D.array[i + 2] = c2.b; D.array[i + 3] = o.solid ?? (sm ? 0.5 : 0.1);
      const z = R(0.7, 1.3); F.array[i] = size[0] * z; F.array[i + 1] = size[1] * z; F.array[i + 2] = MOTE[o.kind]; F.array[i + 3] = (o.spin ?? 0.6) * R(); H.array[i] = o.grav ?? 0; H.array[i + 1] = o.drag ?? 1.2; H.array[i + 2] = o.curl ?? 0; H.array[i + 3] = Math.random(); G.array[i] = (o.grav ?? 0) > 0.5 ? this.ground(P.array[i], P.array[i + 1]) : -1e4;
      this.lo = Math.min(this.lo, this.i); this.hi = Math.max(this.hi, this.i); if (++this.i >= CAP) { this.i = 0; this.wrap = true; }
    }
  }
  /** Najbliższa podłoga pod punktem: podłoga pokoju, strop pokoju niżej albo ziemia. */
  private ground(x: number, y: number) { let g = y >= 0 ? 0 : -1e4; if (!this.rooms.length) return -1e4; for (const r of this.rooms) { if (x < r.x0 || x > r.x1) continue; if (y > r.y0 && y < r.y1) return r.y0 + 0.03; if (r.y1 <= y && r.y1 > g) g = r.y1; } return g; }
  flush() { if (this.hi < 0) return; for (const b of this.a) { b.clearUpdateRanges(); if (this.wrap) b.addUpdateRange(0, CAP * 4); else b.addUpdateRange(this.lo * 4, (this.hi - this.lo + 1) * 4); b.needsUpdate = true; } this.lo = CAP; this.hi = -1; this.wrap = false; }
}

// ------------------------------------------------------------------ wstęgi
const PTS = 30, MAXS = 240;
export interface StrandLook { color?: ColorRepresentation; color2?: ColorRepresentation; width?: number; power?: number; /** 0..1 krycie (dymna wstęga). */ solid?: number; /** Długość ogona w sekundach (domyślnie 0.45). */ len?: number; /** Wygasanie po zakończeniu w sekundach (0.7). */ fade?: number }
/** Uchwyt wstęgi prowadzonej funkcją (`Flux.rope`). */
export interface Rope { /** Zaczyna gasnąć od razu. */ stop(): void; readonly alive: boolean }
interface Strand { p: Vector3[]; t: number; dur: number; fade: number; c: Color; c2: Color; w: number; pw: number; solid: number; seed: number; /** Odstęp zapisu punktów i czas od ostatniego. -1 = kształt w całości z funkcji. */ gap: number; acc: number; move: (s: Strand, dt: number, k: number) => void; end?: () => void; ended: boolean }
const OLD = V();
/** Dopisuje nową głowę wstęgi. Punkty odkładają się w stałych odstępach czasu, więc ogon ma tę samą długość przy 30, 60 i 120 klatkach. */
function lead(s: Strand, x: number, y: number, z: number, dt: number) {
  s.acc += dt; const n = Math.min(PTS, Math.floor(s.acc / s.gap)); s.acc -= n * s.gap; OLD.set(x, y, z);
  if (dt > 0 && s.p[0].distanceTo(OLD) > Math.max(1.6, 110 * dt)) { for (const p of s.p) p.copy(OLD); return; } // właściciel przeskoczył w inne miejsce: ogon nie rysuje kreski przez dom
  if (!n) { s.p[0].copy(OLD); return; }
  OLD.copy(s.p[0]); for (let j = 1; j <= n; j++) { const p = s.p.pop()!, u = j / n; p.set(OLD.x + (x - OLD.x) * u, OLD.y + (y - OLD.y) * u, OLD.z + (z - OLD.z) * u); s.p.unshift(p); }
}
class StrandPool {
  readonly mesh: Mesh; list: Strand[] = []; private a: BufferAttribute[]; private g = new BufferGeometry();
  constructor() {
    const n = MAXS * PTS * 2; this.a = [['position', 3], ['aDir', 4], ['aMeta', 4], ['aCol', 4], ['aCol2', 4], ['aOwn', 2]].map(([k, s]) => { const b = new BufferAttribute(new Float32Array(n * (s as number)), s as number); b.setUsage(DynamicDrawUsage); this.g.setAttribute(k as string, b); return b; });
    const ix: number[] = []; for (let s = 0; s < MAXS; s++) for (let i = 0; i < PTS - 1; i++) { const o = (s * PTS + i) * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } this.g.setIndex(new BufferAttribute(new Uint32Array(ix), 1)); this.g.setDrawRange(0, 0);
    this.mesh = toFx(new Mesh(this.g, fxMat({ side: DoubleSide,
      // Wstęga to skręcony jedwabny pas: tam, gdzie staje bokiem, robi się wąska i gęsta. aDir.w: metry od głowy, aMeta: brzeg, u, szerokość, ziarno, aOwn: szerokość własna, wygaszenie.
      vert: /* glsl */`uniform vec2 fRes; attribute vec4 aDir, aMeta, aCol, aCol2; attribute vec2 aOwn; varying vec4 vM, vA, vB; varying vec4 vS;
        void main(){ vec4 mv = viewMatrix * vec4(position, 1.); vec3 d = (viewMatrix * vec4(aDir.xyz, 0.)).xyz; vec3 s = cross(normalize(d + vec3(1e-5)), normalize(-mv.xyz)); float l = length(s); s = l > .001 ? s/l : vec3(1.,0.,0.);
          float q = aDir.w / (aOwn.x*7. + .22), tw = .3 + .7*abs(cos(q*.62 + aMeta.w*40. - fClock*1.3)), w = aMeta.z*tw, px = 2.*max(.1,-mv.z)/(projectionMatrix[1][1]*fRes.y)*1.15, wide = max(w, px);
          mv.xyz += s * aMeta.x * wide; vM = aMeta; vA = aCol; vA.a *= w/wide; vB = aCol2; vS = vec4(q, tw, aOwn.y, px/wide); gl_Position = projectionMatrix * mv; }`,
      frag: /* glsl */`varying vec4 vM, vA, vB, vS;
        void main(){ float v = vM.x, u = vM.y, q = vS.x, sd = vM.w*37.; float warp = l_noise(vec3(q*.8 - fClock*1.5, v*.7, sd)) - .5, x = v + warp*.8;
          float r1 = 1.-abs(l_noise(vec3(q*.42 - fClock*1.0, x*2.3 + sd, fClock*.45))*2.-1.), r2 = 1.-abs(l_noise(vec3(q*.95 - fClock*1.8, x*5.2 - sd, fClock*.6 + 9.))*2.-1.);
          float fib = r1*r1*r1*.7 + pow(r2, 5.)*.75; fib = mix(fib, .42, smoothstep(.22, .7, vS.w)); /* z daleka włókna są cieńsze od piksela: średnia zamiast migotania */
          float edge = smoothstep(1., .3, abs(v) + warp*.55), veil = edge*(.12 + .34*r1*r1); float core = exp(-pow(v + warp*.5, 2.)*22.)*pow(1.-u, 1.2);
          /* ogon i brzegi rwą się na nitki */ float fray = max(smoothstep(.22, 1., u), vS.z*.9), tear = smoothstep(fray*.8 - .12, fray*.8 + .2, fib + .1);
          float a = ((veil*.75 + fib*edge)*mix(1., tear, min(1., fray*1.6)) + core*.85) * mix(1.7, .85, vS.y) * smoothstep(0., .13, u) * smoothstep(1., .62, u) * vA.a * l_soft(.3); if (a < .003) discard;
          vec3 deep = vA.rgb*(vA.rgb*.75 + .3), c = mix(deep, vB.rgb, clamp(fib*fib*.55 + core*.8 - .1, 0., 1.)); gl_FragColor = vec4(c * a * (.8 + core*1.5), min(1., a*1.2) * vB.a); }` }))); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  add(start: Vector3, dur: number, look: StrandLook, move: Strand['move'], end?: () => void): Strand {
    if (this.list.length >= MAXS) { const old = this.list.shift()!; if (!old.ended) { old.ended = true; old.end?.(); } }
    const c = new Color(look.color ?? '#8fe0d8'), s: Strand = { p: Array.from({ length: PTS }, () => start.clone()), t: 0, dur, fade: look.fade ?? 0.7, c, c2: new Color(look.color2 ?? c.clone().lerp(new Color('#ffffff'), 0.45)), w: look.width ?? 0.12, pw: look.power ?? 1, solid: look.solid ?? 0.08, seed: Math.random(), gap: (look.len ?? 0.45) / (PTS - 2), acc: 0, move, end, ended: false }; this.list.push(s); return s;
  }
  step(dt: number) {
    if (dt > 0) { for (const s of [...this.list]) { s.t += dt; const k = Math.min(1, s.t / s.dur); s.move(s, dt, k); if (s.t >= s.dur && !s.ended) { s.ended = true; s.end?.(); } } this.list = this.list.filter(s => s.t < s.dur + s.fade); }
    const [P, D, M, C, E, O] = this.a.map(b => b.array as Float32Array); let v = 0; const d = V();
    for (const s of this.list) {
      const out = s.t > s.dur ? 1 - (s.t - s.dur) / s.fade : 1, al = s.pw * Math.min(1, s.t * 9) * out, fr = s.gap > 0 ? s.acc / s.gap : 0; let arc = 0;
      for (let i = 0; i < PTS; i++) {
        const p = s.p[i], b4 = s.p[Math.max(0, i - 1)]; if (i) arc += p.distanceTo(b4); d.subVectors(b4, s.p[Math.min(PTS - 1, i + 1)]);
        const u = s.gap > 0 ? (i ? Math.min(1, (i - 1 + fr) / (PTS - 2)) : 0) : i / (PTS - 1), w = s.w * (0.35 + 0.85 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.14))) * (1 + (1 - out) * 1.6);
        for (const e of SIDES) { const a = v * 3, b = v * 4; P[a] = p.x; P[a + 1] = p.y; P[a + 2] = p.z; D[b] = d.x; D[b + 1] = d.y; D[b + 2] = d.z; D[b + 3] = arc; M[b] = e; M[b + 1] = u; M[b + 2] = w; M[b + 3] = s.seed; C[b] = s.c.r; C[b + 1] = s.c.g; C[b + 2] = s.c.b; C[b + 3] = al; E[b] = s.c2.r; E[b + 1] = s.c2.g; E[b + 2] = s.c2.b; E[b + 3] = s.solid; O[v * 2] = s.w; O[v * 2 + 1] = 1 - out; v++; }
      }
    }
    this.g.setDrawRange(0, this.list.length * (PTS - 1) * 6); this.a.forEach(b => { b.clearUpdateRanges(); b.addUpdateRange(0, v * b.itemSize); b.needsUpdate = v > 0; });
  }
}
const SIDES = [-1, 1] as const;

// ------------------------------------------------------------------ objętość
export interface VolumeOpts { color: ColorRepresentation; color2?: ColorRepresentation; /** Gęstość 0..3. */ density?: number; dur?: number; in?: number; out?: number; /** Własne światło mgły. */ power?: number; solid?: number; /** Unoszenie (m/s) i skala kłębów. */ rise?: number; scale?: number; /** 0..1: jak wysoko sięga (0.3 = ściele się po podłodze). */ height?: number; /** Wir wokół środka. */ swirl?: number }
export class Volume {
  readonly mesh: Mesh; t = 0; k = 0; dur: number; fin: number; fout: number; private u;
  constructor(b: Box, o: VolumeOpts) {
    const c = V((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2), h = V((b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2, (b.z1 - b.z0) / 2); this.dur = o.dur ?? 3; this.fin = o.in ?? 0.6; this.fout = o.out ?? 1.2;
    this.u = { vC: { value: c }, vH: { value: h }, vA: { value: new Color(o.color) }, vB: { value: new Color(o.color2 ?? o.color) }, vP: { value: new Vector4(o.density ?? 1, o.power ?? 0.6, o.solid ?? 0.6, o.height ?? 1) }, vQ: { value: new Vector4(o.rise ?? 0.2, o.scale ?? 1, o.swirl ?? 0, Math.random() * 50) }, vK: { value: 0 } };
    this.mesh = toFx(new Mesh(new BoxGeometry(h.x * 2, h.y * 2, h.z * 2), fxMat({ side: BackSide, uniforms: this.u, vert: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      frag: /* glsl */`varying vec3 vW; uniform vec3 vC, vH, vA, vB; uniform vec4 vP, vQ; uniform float vK;
        void main(){ vec3 ro = cameraPosition, rd = normalize(vW - ro); vec3 m = 1./rd, n = m*(ro - vC), k = abs(m)*vH; vec3 t1 = -n - k, t2 = -n + k; float a = max(max(max(t1.x,t1.y),t1.z), 0.), b = min(min(t2.x,t2.y),t2.z); vec3 fw = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); b = min(b, l_scene() / max(.2, dot(rd, fw))); if (b <= a) discard;
          float st = (b-a)/14., j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))); float A = 0.; vec3 C = vec3(0.);
          for (int i = 0; i < 14; i++) { vec3 p = ro + rd*(a + (float(i)+j)*st); vec3 q = (p - vC)/vH; float e = smoothstep(1., .72, abs(q.x))*smoothstep(1., .6, abs(q.z))*smoothstep(1., .85, abs(q.y)); float top = vP.w*2.-1.; e *= smoothstep(top + .25, top - .35, q.y);
            vec3 w = p; if (vQ.z != 0.) { float an = vQ.z*(fClock*.9)/(1.+dot(q.xz,q.xz)*2.); vec2 z = p.xz - vC.xz; w.xz = mat2(cos(an),-sin(an),sin(an),cos(an))*z; } float d = l_fbm(w*1.25*vQ.y + vec3(vQ.w, -fClock*vQ.x, fClock*.09)); d = smoothstep(.34, .78, d) * e * vP.x * vK; float al = 1.-exp(-d*st*2.4); C += (1.-A)*al*mix(vA, vB, clamp(d*.7 + q.y*.25, 0., 1.)); A += (1.-A)*al; }
          gl_FragColor = vec4(C*vP.y, A*vP.z); }` }))); this.mesh.position.copy(c); this.mesh.renderOrder = 1;
  }
  step(dt: number) { this.t += dt; this.k = Math.min(1, this.t / this.fin) * Math.min(1, Math.max(0, (this.dur - this.t) / this.fout)); this.u.vK.value = this.k * this.k * (3 - 2 * this.k); return this.t < this.dur; }
  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as { dispose(): void }).dispose(); }
}

// ------------------------------------------------------------------ silnik
export interface Wave { at: Vector3; t: number; dur: number; size: number; force: number }
export interface Glow { at: At; color: Color; power: number; reach: number; ttl: number; age: number; pulse?: (k: number) => number }
const LIGHTS = 6;
export class Flux {
  readonly obj = new Group(); readonly waves: Wave[] = []; shake = 0; /** Błysk całego ekranu 0..1 i jego kolor. */ flash = 0; readonly flashColor = new Color('#cfe4ff'); /** Aberracja barw 0..1. */ tear = 0;
  private motes = new MotePool(); private strands = new StrandPool(); private vols: Volume[] = []; private glows: Glow[] = []; private pool: PointLight[] = []; private jobs: { t: number; f: () => void }[] = []; private loops: { t: number; f: (dt: number, k: number, t: number) => void; dur: number; end?: () => void }[] = [];
  readonly calm: boolean;
  constructor(calm: boolean) { this.calm = calm; this.obj.add(this.motes.mesh, this.strands.mesh); for (let i = 0; i < LIGHTS; i++) { const l = new PointLight('#ffffff', 0, 6, 1.7); this.pool.push(l); this.obj.add(l); } }
  set quality(q: number) { this.motes.quality = q; }
  /** Pokoje domu: na ich podłogach zatrzymuje się wszystko, co ma `grav`. */
  set floors(b: readonly Box[]) { this.motes.rooms = b; }

  /** Wyrzuca porcję cząstek. */
  burst(o: Motes) { this.motes.add(o); }
  /** Cząstki co klatkę przez dur sekund. rate = sztuk na sekundę. */
  stream(o: Omit<Motes, 'n'> & { rate: number; dur: number }) { let acc = 0; this.loop(o.dur, dt => { acc += dt * o.rate; const n = Math.floor(acc); if (n) { acc -= n; this.motes.add({ ...o, n }); } }); }
  /** Wstęgi lecą łukiem od a do b, wijąc się wokół siebie. Sygnatura gry: tak podróżuje każdy duch. */
  fly(a: At, b: At, o: StrandLook & { n?: number; dur?: number; arc?: number; swirl?: number; spread?: number; done?: () => void; /** Wspólny punkt łuku, np. przez środek domu. */ via?: Vector3 } = {}) {
    const n = o.n ?? 5, from = get(a).clone();
    for (let i = 0; i < n; i++) {
      const ph = (i / n) * 6.283 + R(0, 1), sw = (o.swirl ?? 0.35) * R(0.6, 1.3), turns = R(1.2, 2.4), lag = i * 0.035, up = V(R() * 0.5, (o.arc ?? 0.9) * R(0.6, 1.3), R(0.1, 1) * (o.arc ?? 0.9)), sp = V(R(), R(), R()).multiplyScalar(o.spread ?? 0.15), dur = (o.dur ?? 0.9) * R(0.88, 1.12) + lag, tmp = V();
      this.strands.add(from.clone().add(sp), dur, o, (s, dt, k) => {
        const h = Math.max(0, (k * dur - lag) / (dur - lag)), e = h * h * (3 - 2 * h), to = get(b), m = o.via ? tmp.copy(o.via) : tmp.addVectors(from, to).multiplyScalar(0.5); m.add(up); const u = 1 - e, x = u * u, y = 2 * u * e, z = e * e, w = Math.sin(Math.PI * e) * sw, g = ph + turns * 6.283 * e;
        if (k < 1) lead(s, from.x * x + m.x * y + to.x * z + Math.cos(g) * w + sp.x * u, from.y * x + m.y * y + to.y * z + Math.sin(g) * w * 0.8 + sp.y * u, from.z * x + m.z * y + to.z * z + Math.sin(g + 1.1) * w + sp.z * u, dt); else lead(s, s.p[0].x, s.p[0].y, s.p[0].z, dt); this.drift(s, dt, 0.35);
      }, i === n - 1 ? o.done : undefined);
    }
  }
  /** Wstęgi krążą wokół punktu: opętanie, zbieranie sił, osaczenie człowieka. */
  orbit(c: At, o: StrandLook & { n?: number; dur?: number; r?: number; h?: number; speed?: number; /** >0 rozkręca się na zewnątrz, <0 zaciska. */ grow?: number } = {}) {
    const n = o.n ?? 4; for (let i = 0; i < n; i++) { const ph = (i / n) * 6.283 + R(0, 0.5), sp = (o.speed ?? 5) * R(0.8, 1.25), hh = o.h ?? 1.6, off = Math.random(), tilt = R(-0.4, 0.4); this.strands.add(get(c).clone(), o.dur ?? 1.6, o, (s, dt, k) => { const q = get(c), r = (o.r ?? 0.5) * (1 + (o.grow ?? 0) * k), g = ph + sp * s.t, y = (0.5 - 0.5 * Math.cos((off * 2 + s.t * 0.35) * Math.PI)) * hh; const x = q.x + Math.cos(g) * r, yy = q.y + y + Math.cos(g) * tilt * r, z = q.z + Math.sin(g) * r; if (s.t <= dt * 1.5) for (const m of s.p) m.set(x, yy, z); lead(s, x, yy, z, dt); this.drift(s, dt, 0.12); }); }
  }
  /** Macka albo nić między dwoma ruchomymi punktami. */
  tether(a: At, b: At, o: StrandLook & { n?: number; dur?: number; sag?: number; wild?: number } = {}) {
    for (let i = 0; i < (o.n ?? 2); i++) { const sd = R(0, 90), wild = o.wild ?? 0.3; this.strands.add(get(a).clone(), o.dur ?? 1.2, o, (s, _dt, k) => { const A = get(a), B = get(b), reach = Math.min(1, k * 4); for (let j = 0; j < PTS; j++) { const u = (j / (PTS - 1)) * reach, e = Math.sin(Math.PI * u) * wild, t = s.t * 4 + sd; s.p[PTS - 1 - j].set(A.x + (B.x - A.x) * u + Math.sin(u * 9 + t) * e, A.y + (B.y - A.y) * u - Math.sin(Math.PI * u) * (o.sag ?? 0) + Math.sin(u * 7.3 + t * 1.3 + 2) * e, A.z + (B.z - A.z) * u + Math.cos(u * 8.1 + t * 0.9) * e); } }).gap = -1; }
  }
  /** Wstęga o kształcie z funkcji: at(u, t, out) ustawia punkt na długości u (0 głowa, 1 koniec ogona) w chwili t. Żyje dur sekund albo do stop(). */
  rope(dur: number, o: StrandLook, at: (u: number, t: number, out: Vector3) => void): Rope {
    const s = this.strands.add(V(), dur, o, s => { for (let i = 0; i < PTS; i++) at(i / (PTS - 1), s.t, s.p[i]); }); s.gap = -1; s.move(s, 0, 0); return { stop: () => { s.dur = Math.min(s.dur, s.t); }, get alive() { return s.t < s.dur; } };
  }
  /**
   * Warkocz: wstęgi pędzą jedna za drugą po torze path(e), e 0..1, i skręcają się wokół niego. r(e): promień skrętu w metrach.
   * pace(k) zamienia czas na drogę (domyślnie łagodny start i mocne wbicie), done wołane, gdy dotrze czoło.
   */
  braid(path: (e: number, out: Vector3) => void, o: StrandLook & { n?: number; dur?: number; r?: (e: number) => number; turns?: number; lag?: number; pace?: (k: number) => number; done?: () => void }) {
    const n = o.n ?? 6, dur = o.dur ?? 0.8, r = o.r ?? (e => 0.35 * Math.sin(Math.PI * e)), pace = o.pace ?? (k => k * k * (3 - 2 * k)), q = V(), T = V(), A = V(), B = V();
    for (let i = 0; i < n; i++) {
      const ph = (i / n) * 6.283, wide = i ? R(0.55, 1.25) : 0.12, lag = i * (o.lag ?? 0.018), turns = (o.turns ?? 1.8) * R(0.8, 1.25), len = dur;
      this.strands.add(V(), len + lag, { ...o, width: (o.width ?? 0.12) * (i ? R(0.6, 1.15) : 1.5) }, (s, dt, k) => {
        const e = pace(Math.max(0, Math.min(1, (k * (len + lag) - lag) / len))); path(e, q); path(Math.min(1, e + 0.02), T); if (e > 0.98) { path(e - 0.02, A); T.copy(q).sub(A); } else T.sub(q); T.normalize();
        A.set(0, 0, 1).cross(T); if (A.lengthSq() < 0.05) A.set(1, 0, 0).cross(T); A.normalize(); B.crossVectors(T, A); const g = ph + turns * 6.283 * e, w = r(e) * wide; q.addScaledVector(A, Math.cos(g) * w).addScaledVector(B, Math.sin(g) * w);
        if (s.t <= dt * 1.5) for (const p of s.p) p.copy(q); lead(s, q.x, q.y, q.z, dt); this.drift(s, dt, 0.5);
      }, i ? undefined : o.done);
    }
  }
  /** Smuga za ruchomym punktem (dłoń, ogon, uciekający człowiek). */
  trail(a: At, dur: number, o: StrandLook & { wild?: number } = {}) { this.strands.add(get(a).clone(), dur, o, (s, dt) => { const p = get(a); lead(s, p.x, p.y, p.z, dt); this.drift(s, dt, o.wild ?? 0.4); }); }
  private drift(s: Strand, dt: number, k: number) { const t = FXU.fClock.value; for (let i = 1; i < PTS; i++) { const p = s.p[i], u = (i / PTS) * k * dt; p.x += Math.sin(p.y * 2.1 + t * 1.7 + s.seed * 40) * u; p.y += (0.4 + Math.sin(p.x * 1.9 + t * 1.3 + s.seed * 20)) * u; p.z += Math.cos(p.y * 1.7 + p.x + t + s.seed * 60) * u; } }
  /** Mgła, chłód, dym wypełniające pudło (np. cały pokój). */
  volume(b: Box, o: VolumeOpts) { const v = new Volume(b, o); this.vols.push(v); this.obj.add(v.mesh); return v; }
  /** Fala uderzeniowa: załamuje obraz jak pierścień. size w metrach, force 0..1. */
  wave(at: Vector3, size = 3, force = 0.5, dur = 0.7) { if (this.calm) force *= 0.3; this.waves.push({ at: at.clone(), t: 0, dur, size, force }); if (this.waves.length > 6) this.waves.shift(); }
  /** Światło, które gaśnie po ttl sekundach. pulse(k) zmienia jasność w czasie życia. */
  light(at: At, color: ColorRepresentation, power = 6, reach = 6, ttl = 0.6, pulse?: (k: number) => number) { const g: Glow = { at, color: new Color(color), power, reach, ttl, age: 0, pulse }; this.glows.push(g); return g; }
  jolt(k: number) { if (!this.calm) this.shake = Math.min(1, Math.max(this.shake, k)); }
  bang(k: number, color?: ColorRepresentation) { this.flash = Math.max(this.flash, this.calm ? k * 0.25 : k); if (color) this.flashColor.set(color); }
  rip(k: number) { if (!this.calm) this.tear = Math.max(this.tear, k); }
  /** Wykona f za t sekund czasu gry. */
  after(t: number, f: () => void) { this.jobs.push({ t, f }); }
  /** f(dt, k 0..1, t) co klatkę przez dur sekund czasu gry. */
  loop(dur: number, f: (dt: number, k: number, t: number) => void, end?: () => void) { this.loops.push({ t: 0, f, dur, end }); }

  /** dt: czas gry (0 w pauzie), real: czas rzeczywisty. */
  step(dt: number, real: number) {
    FXU.fClock.value += dt;
    const j = this.jobs; this.jobs = []; for (const q of j) { q.t -= dt; if (q.t <= 0) q.f(); else this.jobs.push(q); }
    const l = this.loops; this.loops = []; const keep = l.filter(q => { q.t += dt; q.f(dt, Math.min(1, q.t / q.dur), q.t); if (q.t < q.dur) return true; q.end?.(); return false; }); this.loops = [...keep, ...this.loops];
    this.strands.step(dt); this.vols = this.vols.filter(v => { if (v.step(dt)) return true; this.obj.remove(v.mesh); v.dispose(); return false; }); this.motes.flush();
    for (const w of this.waves) w.t += dt; for (let i = this.waves.length - 1; i >= 0; i--) if (this.waves[i].t > this.waves[i].dur) this.waves.splice(i, 1);
    this.shake = Math.max(0, this.shake - real * 1.9); this.flash = Math.max(0, this.flash - real * 3.4); this.tear = Math.max(0, this.tear - real * 1.6);
    const on: { g: Glow; p: number }[] = []; this.glows = this.glows.filter(g => { g.age += dt; if (g.age >= g.ttl) return false; const k = g.age / g.ttl; on.push({ g, p: g.power * (g.pulse ? g.pulse(k) : (1 - k) ** 1.4) }); return true; }); on.sort((a, b) => b.p - a.p);
    this.pool.forEach((p, i) => { const o = on[i]; if (o) { p.position.copy(get(o.g.at)); p.color.copy(o.g.color); p.intensity = o.p; p.distance = o.g.reach; } else p.intensity = 0; });
  }
  clear() { for (const v of this.vols) { this.obj.remove(v.mesh); v.dispose(); } this.vols = []; this.jobs = []; this.loops = []; this.glows = []; this.strands.list = []; this.waves.length = 0; this.shake = this.flash = this.tear = 0; FXU.fClock.value += 60; }
}
