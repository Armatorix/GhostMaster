import { BackSide, Color, IcosahedronGeometry, Mesh, Vector3, Vector4, type ColorRepresentation, type IUniform } from 'three';
import { fxMat, toFx } from '../../fxlayer.ts';
import type { Ghost } from '../../spectral.ts';

export interface BillowOpts { lit: ColorRepresentation; dark: ColorRepresentation; flash?: ColorRepresentation; /** Półosie w metrach. */ size: [number, number, number]; /** Gęstość (1 = zwykła chmura). */ density?: number; /** Wypełnienie: -0.2 strzępy, 0.3 zwarty kłąb. */ fill?: number; /** Wielkość kłębów. */ scale?: number; /** Unoszenie (ujemne: opada). */ rise?: number; /** Obroty na sekundę dookoła pionu (radiany); przesuwa je `turn(dt)`. */ swirl?: number; solid?: number; /** Własne światło kolorów. */ power?: number }
/** Kłąb: ruchoma objętość dymu w elipsoidzie, z oświetleniem od góry i błyskawicą w środku. Warstwa widmowa. */
export class Billow {
  readonly mesh: Mesh; readonly u; swirl: number;
  /** Kręci kłębem o swirl·dt. */
  turn(dt: number) { this.u.kB.value.y += this.swirl * dt; }
  constructor(g: Ghost, o: BillowOpts) {
    this.swirl = o.swirl ?? 0;
    this.u = { kLit: { value: new Color(o.lit) }, kDark: { value: new Color(o.dark) }, kGlow: { value: new Color(o.flash ?? '#bfe0ff') }, kHalf: { value: new Vector3(...o.size) }, kA: { value: new Vector4(o.density ?? 1, o.fill ?? 0.1, o.scale ?? 3, o.solid ?? 0.9) }, kB: { value: new Vector4(o.rise ?? 0.1, o.swirl ? 0.01 : 0, Math.random() * 40, o.power ?? 1) }, /** Błysk wnętrza 0..1+. */ kFlash: { value: 0 }, /** Widoczna nitka błyskawicy 0..1. */ kBolt: { value: 0 }, /** Zmiana kształtu nitki. */ kSeed: { value: 0 }, /** Obecność 0..1. */ kShow: { value: 1 }, sShow: g.sShow };
    this.mesh = toFx(new Mesh(new IcosahedronGeometry(1.12, 2), fxMat({ side: BackSide, uniforms: this.u as unknown as Record<string, IUniform>,
      vert: /* glsl */`varying vec3 vL, vO; varying float vD; uniform vec3 kHalf; void main(){ vL = position; vec4 w = modelMatrix * vec4(position*kHalf, 1.); vO = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz / kHalf; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
      frag: /* glsl */`varying vec3 vL, vO; varying float vD; uniform vec3 kLit, kDark, kGlow, kHalf; uniform vec4 kA, kB; uniform float kFlash, kBolt, kSeed, kShow, sShow;
        float k_jag(float x, float s){ return (l_noise(vec3(x*2.6, s*7.3, 1.))-.5)*1.1 + (l_noise(vec3(x*9., s*3.1, 4.))-.5)*.42 + (l_noise(vec3(x*27., s, 8.))-.5)*.13; }
        void main(){ float show = sShow * kShow; if (show < .01) discard; vec3 rd = vL - vO; float a = dot(rd,rd), b = dot(vO,rd), c = dot(vO,vO) - 1., D = b*b - a*c; if (D <= 0.) discard; D = sqrt(D); float t0 = max((-b-D)/a, 0.), t1 = min((-b+D)/a, l_scene()/vD); if (t1 <= t0) discard;
          float N = vD > 13. ? 7. : 11., st = (t1-t0)/N, j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))), wl = st*length(rd*kHalf), A = 0.; vec3 C = vec3(0.);
          for (int i = 0; i < 11; i++) { if (float(i) >= N) break; vec3 p = vO + rd*(t0 + (float(i)+j)*st); float r = length(p); vec3 q = p*kHalf; if (kB.y != 0.) { float an = kB.y + p.y*.7 + (1.-r)*1.3; q.xz = mat2(cos(an), -sin(an), sin(an), cos(an))*q.xz; }
            vec3 w = q*kA.z + vec3(kB.z, -fClock*kB.x*kA.z, fClock*.13); float n = l_noise(w)*.52 + l_noise(w*2.1+7.)*.3 + l_noise(w*4.3+3.)*.18; float d = clamp((n + kA.y - r*r*.95)*2.9, 0., 1.) * smoothstep(1., .72, r); if (d <= .003) continue; float lo = l_noise(w + vec3(-.22,.5,.34)*1.3); float li = clamp(.36 + (n*.9 - lo)*1.9 + p.y*.62, 0., 1.3);
            float al = (1. - exp(-d*wl*kA.x*9.)) * show; vec3 cc = mix(kDark, kLit, li)*kB.w + kGlow*kFlash*(1.5*exp(-dot(p,p)*3.2) + .3*(1.-d))*(.35 + 1.3*n*n); C += (1.-A)*al*cc; A += (1.-A)*al; if (A > .97) break; }
          if (kBolt > .01) { vec3 m = vO - rd*b/a; float jg = abs(m.y*1.25 - k_jag(m.x, kSeed)), j2 = abs(m.y*1.2 - k_jag(m.x + 3.7, kSeed + 2.) - .25*m.x) ; float win = smoothstep(.95, .55, length(m)); C += kGlow*kBolt*win*(.055/(jg+.012) + .022/(j2+.014))*(1.-A*.45); }
          gl_FragColor = vec4(C, A*kA.w); }` }))); this.mesh.renderOrder = 2; this.mesh.frustumCulled = false;
  }
}
