import { CanvasTexture, Mesh, PlaneGeometry, SRGBColorSpace, Vector4, type IUniform } from 'three';
import { mat, type Cell } from '../cell.ts';
import type { Dot, Warsztat } from './wet-kit.ts';
import { TWARZ } from './wet-ogien.ts';

/** Wspólne narzędzia odmian: świecące plansze i bryły z przekroju. Same odmiany są w plikach odmiany-*.ts, a spis miejsc w odmiany.ts. */

const obrazy = new Map<string, CanvasTexture>();
/** Świecący obraz z płótna: monitor, mapa pogody, podświetlony panel. Opętany skręca się w wir, a z wiru patrzy gęba. */
export class Plansza {
  readonly mesh: Mesh; readonly u = { uMapa: { value: null as CanvasTexture | null }, uStan: { value: new Vector4(0, 0, 1, 1) }, uOko: { value: new Vector4(0.5, 0.5, 1, 3) } };
  /** `oko`: środek wiru w 0..1 obrazu, `skala`: ile razy gęba jest mniejsza od wysokości obrazu, `linie`: prążki kineskopu. */
  constructor(cell: Cell, klucz: string, w: number, h: number, rysuj: (c: CanvasRenderingContext2D, W: number, H: number) => void, o: { oko?: [number, number]; skala?: number; linie?: boolean; px?: number } = {}) {
    let t = obrazy.get(klucz); if (!t) { const k = Math.min(o.px ?? 420, 1020 / Math.max(w, h)), e = document.createElement('canvas'); e.width = Math.round(w * k); e.height = Math.round(h * k); const c = e.getContext('2d')!; rysuj(c, e.width, e.height); t = new CanvasTexture(e); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; obrazy.set(klucz, t); }
    this.u.uMapa.value = t; this.u.uStan.value.w = o.linie === false ? 0 : 1; this.u.uOko.value.set(o.oko?.[0] ?? 0.5, o.oko?.[1] ?? 0.5, w / h, o.skala ?? 1.15); const uniforms: Record<string, IUniform> = this.u;
    this.mesh = new Mesh(new PlaneGeometry(w, h), mat(cell, { color: '#0a0d0f', rough: 0.2, grime: 0.2, extra: { key: 'odm:plansza', uniforms, vertPars: 'varying vec2 vPl;', vert: 'vPl = uv;', fragPars: `varying vec2 vPl; uniform sampler2D uMapa; uniform vec4 uStan, uOko; ${TWARZ}`, fragEmit: /* glsl */`{ float k = uStan.x, c = uStan.y, t = lTime; vec2 as = vec2(uOko.z, 1.), d = (vPl - uOko.xy)*as; float r = length(d), a = (k*.5*sin(t*.6) + c*6.5)*exp(-r*r*mix(16., 5., c)), ca = cos(a), sa = sin(a); vec2 q = mat2(ca, sa, -sa, ca)*d; q.x += (k*.006 + c*.03)*sin(vPl.y*40. + t*17.)*step(.55, l_noise(vec3(vPl.y*7., t*3., 1.)));
      vec3 b = texture2D(uMapa, clamp(uOko.xy + q/as, .002, .998)).rgb, fx = lPulBc.w > lPulAc.w ? lPulBc.rgb : lPulAc.rgb; float mx = max(fx.r, max(fx.g, fx.b)); fx = mx > .02 ? fx/mx : vec3(.62,.75,.85); float zy = smoothstep(.35, 1., k*(.55 + .5*sin(t*1.1)*sin(t*.37 + 1.)) + c), tw = l_twarz(d*uOko.w*2.*(1.1 - .3*c), .25 + .75*c, t); b = mix(b, b*.12 + mix(vec3(.8), fx, .75)*tw*1.25, zy*smoothstep(1.15, .5, r*uOko.w*2.));
      float br = smoothstep(0., .02, vPl.x)*smoothstep(1., .98, vPl.x)*smoothstep(0., .03, vPl.y)*smoothstep(1., .97, vPl.y), li = 1. - uStan.w*.22*(.5 + .5*sin(vPl.y*620.))*(1. - smoothstep(.002, .006, length(fwidth(vLw)))), mg = 1. - .5*step(.8, l_noise(vec3(t*8., 3., 7.)))*k; totalEmissiveRadiance += b*b*(1. + .6*b)*uStan.z*br*li*mg*(1. + .9*c)*(.82 + .3*l_noise(vLw*7.)); }` } })); this.mesh.receiveShadow = true;
  }
  na(x: number, y: number, z: number, rx = 0) { this.mesh.position.set(x, y, z); this.mesh.rotation.x = (rx * Math.PI) / 180; return this.mesh; }
  krok(k: number, c: number, moc = 1) { const s = this.u.uStan.value; s.x = k; s.y = c; s.z = moc; }
}

/** Profil boczny [z, y] wyciągnięty na szerokość L: pulpity, korpusy, lady. Środek w x. */
export const profil = (w: Warsztat, pts: [number, number][], L: number, x: number, col: string, o: Dot = {}) => w.slab(pts, L, x + L / 2, 0, 0, col, { ...o, rot: [0, -90, 0] });
/** Koło jako wielokąt do `slab` i `flat`. */
export const krag = (r: number, n = 14, x = 0, y = 0): [number, number][] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r]);
