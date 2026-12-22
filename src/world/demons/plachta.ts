import { BufferAttribute, BufferGeometry, DoubleSide, SkinnedMesh, Vector3, type IUniform, type Material } from 'three';
import { mat, type Cell } from '../cell.ts';
import { toFx } from '../fxlayer.ts';
import type { Ghost } from '../spectral.ts';
import type { DemonRig } from './base.ts';

/** Płachta: cienka powierzchnia rozpięta na kościach (błona, szmata, pasmo włosów, skrzydło). u w poprzek, v od nasady (0) do wolnego końca (1). */
export interface Sheet {
  nu: number; nv: number; at: (u: number, v: number) => Vector3;
  /** Kości i wagi w danym miejscu (do 4). */ bones: (u: number, v: number) => [string, number][];
  /** Barwa liniowa. */ col?: (u: number, v: number) => [number, number, number];
  /** Zacienienie, żar, połysk, rozwiewanie 0..1. */ aux?: (u: number, v: number) => [number, number, number, number];
  flap?: (u: number, v: number) => number;
}
/** Skleja płachty w jedną siatkę (jedno wywołanie) i wiesza na szkielecie demona. Atrybut `piece` rozróżnia kawałki w shaderze. */
export function plachta(d: DemonRig, list: Sheet[], m: Material, fx = false): SkinnedMesh {
  const pos: number[] = [], uv: number[] = [], col: number[] = [], aux: number[] = [], flap: number[] = [], bi: number[] = [], bw: number[] = [], pc: number[] = [], ix: number[] = [], names = d.rig.skeleton.bones.map(b => b.name);
  list.forEach((s, q) => {
    const o = pos.length / 3; for (let j = 0; j <= s.nv; j++) for (let i = 0; i <= s.nu; i++) {
      const u = i / s.nu, v = j / s.nv, p = s.at(u, v), w = s.bones(u, v).filter(b => b[1] > 0.001).slice(0, 4), t = w.reduce((a, b) => a + b[1], 0) || 1; pos.push(p.x, p.y, p.z); uv.push(u, v); col.push(...(s.col?.(u, v) ?? [0.1, 0.1, 0.1])); aux.push(...(s.aux?.(u, v) ?? [1, 0, 0.2, 0])); flap.push(s.flap?.(u, v) ?? 0); pc.push(q);
      for (let k = 0; k < 4; k++) { bi.push(w[k] ? Math.max(0, names.indexOf(w[k][0])) : 0); bw.push(w[k] ? w[k][1] / t : 0); }
    }
    for (let j = 0; j < s.nv; j++) for (let i = 0; i < s.nu; i++) { const a = o + j * (s.nu + 1) + i, b = a + s.nu + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  });
  const g = new BufferGeometry(), put = (n: string, a: number[], k: number) => g.setAttribute(n, new BufferAttribute(new Float32Array(a), k)); put('position', pos, 3); put('uv', uv, 2); put('color', col, 3); put('aux', aux, 4); put('flap', flap, 1); put('piece', pc, 1); put('skinWeight', bw, 4); g.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(bi), 4)); g.setIndex(ix); g.computeVertexNormals();
  const mesh = new SkinnedMesh(g, m); mesh.bind(d.rig.skeleton, d.built.obj.matrixWorld); mesh.frustumCulled = false; if (fx) toFx(mesh); else { mesh.castShadow = true; mesh.receiveShadow = true; } d.built.obj.add(mesh); return mesh;
}

const PARS = 'uniform vec3 sFlux, sFlux2; uniform float sShow, sPower, sBody, sSeed; varying vec3 vBp; varying vec2 vSu; varying float vPc;';
export interface ClothOpts {
  /** Nazwa odmiany (klucz programu). */ key: string;
  /** GLSL: liczy `l_a` (krycie 0..1) z vSu (u, v), vPc (numer kawałka) i vBp. Może zmieniać `l_burn` (żar na krawędzi) i `diffuseColor`. */ alpha: string;
  /** GLSL w wierzchołkach: zmienia `transformed`. */ vert?: string; /** Obwódka fluxu. */ rim?: number; /** Siła żaru `l_burn`. */ burn?: number;
}
/** Materiał płachty w zwykłej scenie: to samo rozwiewanie i zanikanie co ciało demona, a kształt brzegu z GLSL. */
export function plachtaMat(cell: Cell, g: Ghost, o: ClothOpts) {
  const m = mat(cell, { sculpted: true, vertexColors: true, grime: 0.15, extra: { key: `plachta:${o.key}`, uniforms: { ...(g as unknown as Record<string, IUniform>), pRim: { value: o.rim ?? 0.35 }, pBurn: { value: o.burn ?? 0 } },
    vertPars: PARS + ' attribute float piece;', fragPars: PARS + ' uniform float pRim, pBurn;',
    vert: `vBp = position; vSu = uv; vPc = piece; { float l_w = aux.w * (.6 + sPower*.8); transformed += l_w * .13 * (l_curl(position*2.2 + vec3(0., -lTime*.8, sSeed)) * .35); } ${o.vert ?? ''}`,
    fragColor: /* glsl */`float l_cloud = l_fbm(vBp*3.6 + vec3(0., lTime*.55, sSeed)); float l_edge = 1., l_a = 1., l_burn = 0.; ${o.alpha}
      float l_keep = mix(1.05, l_cloud*1.55 - .1, clamp(vAux.w*1.05*(1.-sPower*.35), 0., 1.)); float l_gone = l_fbm(vBp*5.2 + sSeed)*.82 + .09 - (sShow*1.12 - .1); if (l_gone > 0.) discard; l_edge = smoothstep(-.11, 0., l_gone) * step(sShow, .995);
      diffuseColor.a = clamp(l_keep, 0., 1.) * mix(sBody, 1., sPower) * clamp(l_a, 0., 1.); if (diffuseColor.a < .06) discard;`,
    fragEmit: /* glsl */`{ float l_f = pow(1. - clamp(abs(dot(normalize(vViewPosition), normal)), 0., 1.), 2.4); totalEmissiveRadiance += mix(sFlux, sFlux2, l_cloud) * l_f * (.2 + .7*sPower) * pRim; totalEmissiveRadiance += sFlux * vAux.y * (1. + 2.2*sPower) * (.8 + .2*sin(lTime*5.3 + vBp.y*9. + sSeed));
      totalEmissiveRadiance += mix(sFlux, sFlux2, l_burn*.5) * l_burn * pBurn * (.55 + 1.6*sPower) * (.6 + .8*l_noise(vBp*9. + vec3(0., lTime*1.4, 0.))); totalEmissiveRadiance += sFlux2 * l_edge * 3.2 + sFlux * vAux.w * .1 * (1. + sPower); }` } });
  m.alphaToCoverage = true; m.side = DoubleSide; return m;
}

/** Zwężająca się rurka przez punkty jako płachta: druty, kły, gałązki. Grubość r(v), kości jak w płachcie. */
export function rurka(pts: Vector3[], r: (v: number) => number, bones: Sheet['bones'], o: { sides?: number; segs?: number; col?: Sheet['col']; aux?: Sheet['aux']; flap?: Sheet['flap'] } = {}): Sheet {
  const n = pts.length - 1, at = (v: number) => { const x = Math.min(n - 1e-6, v * n), i = Math.floor(x); return pts[i].clone().lerp(pts[i + 1], x - i); };
  return { nu: o.sides ?? 5, nv: o.segs ?? n, bones, col: o.col, aux: o.aux, flap: o.flap, at: (u, v) => { const t = at(Math.min(1, v + 0.02)).sub(at(Math.max(0, v - 0.02))).normalize(), a = new Vector3(0.31, 0.17, 0.93).cross(t).normalize(), b = t.clone().cross(a), g = -u * Math.PI * 2; return at(v).addScaledVector(a, Math.cos(g) * r(v)).addScaledVector(b, Math.sin(g) * r(v)); } };
}
/** Barwa z zapisu #rrggbb w postaci liniowej, jaką mają wierzchołki. */
export const lin = (hex: string): [number, number, number] => { const n = parseInt(hex.slice(1), 16); return [((n >> 16) / 255) ** 2.2, (((n >> 8) & 255) / 255) ** 2.2, ((n & 255) / 255) ** 2.2]; };
export const lin2 = (a: [number, number, number], b: [number, number, number], k: number): [number, number, number] => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ------------------------------------------------------------------ ruch
const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Obwiednia: rośnie między a i b, trwa do c, wraca do d. */
export const env = (x: number, a: number, b: number, c: number, d: number) => smooth(a, b, x) * (1 - smooth(c, d, x));
/** Szarpnięcie: natychmiastowe uderzenie w chwili a, wygasa drgając. */
export const snap = (x: number, a: number, freq = 22, fall = 6) => (x < a ? 0 : Math.exp(-(x - a) * fall) * Math.sin((x - a) * freq));
/** Wyskok z przestrzeleniem: 0 przed a, potem dochodzi sprężyście do 1. */
export const spring = (x: number, a: number, freq = 16, fall = 7) => (x < a ? 0 : 1 - Math.exp(-(x - a) * fall) * Math.cos((x - a) * freq));
const rnd = (n: number, s: number) => { const v = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** Skokowe zmiany -1..1 w nierównych odstępach: nerwowe zerknięcia z zastyganiem. */
export function skok(t: number, period: number, seed: number, quick = 0.08) { const x = t / period + 0.35 * Math.sin((t / period) * 1.7 + seed), n = Math.floor(x), k = clamp(((x - n) * period) / quick), e = 1 - (1 - k) ** 3; return mix(rnd(n - 1, seed), rnd(n, seed), e) * 2 - 1; }
/** Rzadkie zdarzenie: 0..1 przez dur sekund, mniej więcej co `period`. */
export function co(t: number, period: number, seed: number, dur: number) { const n = Math.floor(t / period), at = rnd(n, seed) * (period - dur), x = t - n * period - at; return x < 0 || x > dur ? 0 : x / dur; }
/** Pozycje spoczynkowe kości w układzie modelu. */
export function restAt(d: DemonRig) { const inv = new Map<string, Vector3>(); for (const b of d.rig.skeleton.bones) { const p = d.rig.rest[b.name].clone(), q = b.parent ? inv.get(b.parent.name) : undefined; inv.set(b.name, q ? p.add(q) : p); } return (n: string) => inv.get(n)!; }
/** Czy trwa moc: prawda od rzucenia do końca animacji. W podglądzie z power=0 nic nie rusza. */
export function castGate(d: DemonRig, since: number, power: number, dur: number) { const b = d.bag as { gOn?: boolean; gLast?: number }; if (since < (b.gLast ?? 0)) b.gOn = false; b.gLast = since; if (power > 0.02) b.gOn = true; return !!b.gOn && since < dur; }
