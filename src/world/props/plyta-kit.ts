import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DataTexture, FloatType, Matrix4, Mesh, NearestFilter, PlaneGeometry, Quaternion, Euler, RGBAFormat, SkinnedMesh, Sphere, SRGBColorSpace, Vector3, LatheGeometry, Vector2, type Bone, type Group } from 'three';
import { LEVELS } from '../../data/levels.ts';
import { mat, type Cell } from '../cell.ts';
import { maluj, type Napis } from '../napis.ts';
import { hashStr, seeded } from '../units.ts';
import type { Mebel, Opt } from './home-kit.ts';
import type { PropRig } from './index.ts';

export type V3 = [number, number, number];

/** Skąd jest mebel. Ta sama bryła ma inne napisy w urzędzie i na dworcu, a ziarno mebla to skrót z mapy, pokoju i numeru. */
const SKAD = new Map<number, { mapa: string; pokoj: string; nr: number }>();
export function skad(seed: number) { if (!SKAD.size) for (const lv of LEVELS) for (const r of lv.rooms) r.props.forEach((_, i) => SKAD.set(hashStr(`${lv.id}${r.id}${i}`), { mapa: lv.id, pokoj: r.id, nr: i })); return SKAD.get(seed); }

const arkusze = new Map<string, CanvasTexture>();
interface Wpis { n: Napis; M: Matrix4; kosc: string; W: number; H: number; x: number; y: number }
/** Wszystkie napisy jednego mebla na jednym płótnie i w jednej siatce: drzwi, szuflady i kartki jeżdżą na kościach mebla, a koszt to jedno wywołanie. */
export class Arkusz {
  private l: Wpis[] = []; private klucz: string; constructor(klucz: string) { this.klucz = klucz; }
  /** Napis przodem do +Z, środek w x, y, z (współrzędne mebla). `kosc`: część, za którą jedzie. `px`: piksele na metr. */
  daj(n: Napis, x: number, y: number, z: number, o: { rot?: V3; kosc?: string; px?: number } = {}) {
    const r = o.rot ?? [0, 0, 0], q = Math.PI / 180, k = Math.min(o.px ?? 300, 508 / n.w, 508 / n.h), M = new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(r[0] * q, r[1] * q, r[2] * q)), new Vector3(1, 1, 1)); this.l.push({ n, M, kosc: o.kosc ?? '', W: Math.max(8, Math.round(n.w * k)), H: Math.max(8, Math.round(n.h * k)), x: 0, y: 0 }); return this;
  }
  /** Dokłada siatkę do zbudowanego mebla. */
  wstaw(cell: Cell, obj: Group, kosci: Record<string, Bone>, korpus = '') {
    // te same kartki (bilety, etykiety) malujemy raz
    const raz = new Map<string, Wpis>(), id = (w: Wpis) => `${w.n.w}|${w.n.h}|${w.n.bg}|${w.n.fg}|${w.n.rama}|${w.n.kroj}|${w.n.txt?.join('/')}|${w.n.rysuj?.name}`; for (const w of this.l) if (!raz.has(id(w))) raz.set(id(w), w);
    let x = 2, y = 2, wys = 0; for (const w of [...raz.values()].sort((a, b) => b.H - a.H)) { if (x + w.W + 2 > 1024) { x = 2; y += wys + 4; wys = 0; } w.x = x; w.y = y; x += w.W + 4; wys = Math.max(wys, w.H); } const S = y + wys + 2, klucz = `${this.klucz}|${[...raz.keys()].join('#')}`; let t = arkusze.get(klucz);
    if (!t) { const e = document.createElement('canvas'); e.width = 1024; e.height = S; const c = e.getContext('2d')!; c.fillStyle = '#4a4538'; c.fillRect(0, 0, 1024, S); for (const w of raz.values()) { c.save(); c.translate(w.x, w.y); maluj(c, w.W, w.H, w.n); c.restore(); } t = new CanvasTexture(e); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; arkusze.set(klucz, t); }
    const sk = obj.children.find((c): c is SkinnedMesh => c instanceof SkinnedMesh)!.skeleton, N = this.l.length, p = new Float32Array(N * 12), n = new Float32Array(N * 12), uv = new Float32Array(N * 8), si = new Uint8Array(N * 16), sw = new Uint8Array(N * 16), ix: number[] = [], v = new Vector3(), nn = new Vector3();
    this.l.forEach((w, i) => { const a = raz.get(id(w))!, b = Math.max(0, sk.bones.indexOf(kosci[w.kosc || korpus])); nn.set(0, 0, 1).transformDirection(w.M); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy], j) => { v.set(sx * w.n.w / 2, sy * w.n.h / 2, 0).applyMatrix4(w.M).toArray(p, (i * 4 + j) * 3); nn.toArray(n, (i * 4 + j) * 3); uv[(i * 4 + j) * 2] = (a.x + (sx > 0 ? a.W : 0)) / 1024; uv[(i * 4 + j) * 2 + 1] = 1 - (a.y + (sy > 0 ? 0 : a.H)) / S; si[(i * 4 + j) * 4] = b; sw[(i * 4 + j) * 4] = 255; }); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('normal', new BufferAttribute(n, 3)); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new BufferAttribute(si, 4)); g.setAttribute('skinWeight', new BufferAttribute(sw, 4, true)); g.setIndex(ix);
    const m = new SkinnedMesh(g, mat(cell, { map: t, rough: 0.72, grime: 0.6 })); m.bind(sk, new Matrix4()); m.boundingSphere = new Sphere(new Vector3(0, 1.2, 0.5), 4); m.receiveShadow = true; obj.add(m); return m;
  }
}

/** Kości o kolejnych numerach (s0, s1…), znalezione raz, żeby ruch nie składał nazw w każdej klatce. */
export const grupa = (b: Record<string, Bone>, n: string) => { const l: Bone[] = []; for (let i = 0; b[n + i]; i++) l.push(b[n + i]); return l; };
/** Lewo i prawo jako znak oraz jako numer. */
export const LP = [-1, 1] as const, PL = [0, 1] as const;

/** Poświata mebla ma łapać barwę demona od pierwszego uderzenia mocy: koszmar trwa ledwie sekundę. */
export function barwa(cell: Cell, k: Mebel, rig: PropRig): PropRig {
  const ruch = rig.haunt!, f = k.u.uFx.value, A = cell.u.lPulAc.value, B = cell.u.lPulBc.value; let t0 = 0; rig.haunt = (t, o, c) => { ruch(t, o, c); const pul = B.w > A.w ? B : A, e = 1 - Math.exp(-12 * Math.min(0.05, Math.max(0, t - t0))), m = Math.max(pul.x, pul.y, pul.z); t0 = t; if (pul.w > 0.02 && m > 0.01) { f.r += (pul.x / m - f.r) * e; f.g += (pul.y / m - f.g) * e; f.b += (pul.z / m - f.b) * e; } }; return rig;
}

/** Rżnięte szkło: płaskie fasetki przesunięte co rząd, żeby każda łapała lampę osobno. */
export function krysztal(k: Mebel, pts: [number, number][], x: number, y: number, z: number, o: Opt & { col?: string } = {}) {
  const n = o.sides ?? 8, g0 = new LatheGeometry(pts.map(p => new Vector2(Math.max(p[0], 0.001), p[1])), n), p = g0.attributes.position, W = pts.length; for (let i = 0; i <= n; i++) for (let j = 1; j < W; j += 2) { const q = i * W + j, a = Math.atan2(p.getZ(q), p.getX(q)) + Math.PI / n, r = Math.hypot(p.getX(q), p.getZ(q)); p.setXYZ(q, Math.cos(a) * r, p.getY(q), Math.sin(a) * r); }
  const g = g0.toNonIndexed(); g.deleteAttribute('uv'); g.computeVertexNormals(); g0.dispose(); return k.geo(g, x, y, z, o.col ?? '#93a3a8', { surf: 'gloss', rough: 0.07, two: true, ...o });
}

// ------------------------------------------------------------ klapki
/** Znaki na klapkach. Ostatni to pełna klapka: z niej powstają litery na całą tablicę. */
const ZNAKI = ' ABCDEFGHIJKLMNOPQRSTUVWXYZĄĆĘŁŃÓŚŻŹ0123456789:.,!?-/()„”█', SIATKA = 8;
let kroj: CanvasTexture | null = null;
function atlas() {
  if (kroj) return kroj; const e = document.createElement('canvas'), q = 64; e.width = e.height = q * SIATKA; const c = e.getContext('2d')!; c.fillStyle = '#000'; c.fillRect(0, 0, e.width, e.height); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `700 ${q * 0.74}px "Helvetica Neue", Arial, sans-serif`;
  [...ZNAKI].forEach((z, i) => { const x = (i % SIATKA) * q, y = Math.floor(i / SIATKA) * q; if (z === '█') { c.fillRect(x + 1, y + 1, q - 2, q - 2); return; } const w = c.measureText(z).width, k = Math.min(1.25, (q - 12) / Math.max(w, 1)); c.save(); c.translate(x + q / 2, y + q * 0.79); c.scale(k, 1); c.fillText(z, 0, 0); c.restore(); }); kroj = new CanvasTexture(e); kroj.anisotropy = 4; return kroj;
}
const KV = 'attribute vec4 aKl; attribute vec3 aO; uniform sampler2D uStan; varying vec2 vKu; varying vec4 vKz;';
/** aKl: kolumna, rząd, rola (0 góra nowego, 1 dół starego, 2 przód klapki, 3 jej plecy). Stan: stary znak, nowy znak, opad 0..1. */
const KW = /* glsl */`{ vec4 s = texelFetch(uStan, ivec2(aKl.xy + .5), 0); int r = int(aKl.z + .5); vKu = uv; vKz = vec4(r == 0 || r == 3 ? s.y : s.x, aKl.z, s.z, aKl.x*7. + aKl.y*31.); vec3 p = position, n = vec3(0., 0., 1.);
  if (r >= 2) { float th = 3.14159*s.z*s.z*(3. - 2.*s.z), c = cos(th), q = sin(th); p = vec3(p.x, p.y*c, p.y*q + .003); n = vec3(0., -q, c)*(r == 3 ? -1. : 1.); } transformed = aO + p; objectNormal = n; vNormal = normalize(normalMatrix * n); }`;
const KF = /* glsl */`float kz = floor(vKz.x + .5), kg = texture2D(uKroj, vec2((mod(kz, 8.) + vKu.x)/8., 1. - (floor(kz/8.) + 1. - vKu.y)/8.)).r; { float kl = abs(vKu.y - .5), kh = l_hash(vec3(vKz.w, 3., 7.)); diffuseColor.rgb = mix(vec3(.022,.021,.02)*(.7 + .7*kh), uPismo*(.75 + .4*kh), kg) * mix(.25, 1., smoothstep(.0, .035, kl)); if (vKz.y > .5 && vKz.y < 1.5) diffuseColor.rgb *= 1. - .55*vKz.z; kg *= smoothstep(.0, .03, kl); }`;
/** Pole klapek jak na starym dworcu: każda klapka naprawdę opada. Jedna siatka, a stan znaków siedzi w małej teksturze. */
export class Klapki {
  readonly mesh: Mesh; readonly kol: number; readonly rz: number; private st: Float32Array; private tex: DataTexture; private cel: Uint8Array; private op: Float32Array; private ile: Uint8Array; private rnd = seeded(77); private zywe = 0;
  readonly u = { uStan: { value: null as DataTexture | null }, uKroj: { value: atlas() }, uPismo: { value: new Color('#c9bd94') }, uGroza: { value: 0 } };
  constructor(cell: Cell, kol: number, rz: number, w: number, h: number, pismo = '#c9bd94', odstep = 0.93) {
    this.kol = kol; this.rz = rz; const n = kol * rz; this.st = new Float32Array(n * 4); this.cel = new Uint8Array(n); this.op = new Float32Array(n); this.ile = new Uint8Array(n); this.tex = new DataTexture(this.st, kol, rz, RGBAFormat, FloatType); this.tex.minFilter = this.tex.magFilter = NearestFilter; this.tex.needsUpdate = true; this.u.uStan.value = this.tex; this.u.uPismo.value.set(pismo);
    const p: number[] = [], uv: number[] = [], kl: number[] = [], o: number[] = [], ix: number[] = [], W = (w / kol) * odstep / 2, H = (h / rz) * 0.95 / 2;
    for (let r = 0; r < rz; r++) for (let c = 0; c < kol; c++) for (let q = 0; q < 4; q++) { const b = p.length / 3, dol = q === 1, v0 = 0.5, v1 = q === 1 || q === 3 ? 0 : 1; for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(x * W, y * H * (dol ? -1 : 1), 0); uv.push((x + 1) / 2, v0 + (v1 - v0) * y); kl.push(c, r, q, 0); o.push(-w / 2 + (c + 0.5) * (w / kol), h / 2 - (r + 0.5) * (h / rz), 0); } if (q === 1 || q === 3) ix.push(b, b + 2, b + 1, b, b + 3, b + 2); else ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(p.map((_, i) => (i % 3 === 2 ? 1 : 0))), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('aKl', new BufferAttribute(new Float32Array(kl), 4)); g.setAttribute('aO', new BufferAttribute(new Float32Array(o), 3)); g.setIndex(ix); g.boundingSphere = new Sphere(new Vector3(), Math.hypot(w, h) / 2 + 0.1);
    this.mesh = new Mesh(g, mat(cell, { rough: 0.55, grime: 0.35, extra: { key: 'plyta:klapki', uniforms: this.u, vertPars: KV, vert: KW, fragPars: 'uniform sampler2D uKroj; uniform vec3 uPismo; uniform float uGroza; varying vec2 vKu; varying vec4 vKz;', fragColor: KF, fragEmit: 'totalEmissiveRadiance += kg*(uPismo*.16*(1. - .6*uGroza) + (lPulAc.rgb*1.25 + uPismo*.25)*uGroza*(.8 + .35*l_noise(vLw*5. + vec3(0., 0., lTime*3.))));' } })); this.mesh.receiveShadow = true;
  }
  /** Zamienia wiersze na numery klapek. Raz, przy budowie. */
  kod(wiersze: string[]) { const e = new Uint8Array(this.kol * this.rz); wiersze.slice(0, this.rz).forEach((w, r) => [...w].slice(0, this.kol).forEach((z, c) => { e[r * this.kol + c] = Math.max(0, ZNAKI.indexOf(z)); })); return e; }
  /** Od razu, bez opadania. */
  ustaw(e: Uint8Array) { e.forEach((z, i) => { this.cel[i] = z; this.st[i * 4] = this.st[i * 4 + 1] = z; this.st[i * 4 + 2] = 0; }); this.tex.needsUpdate = true; }
  /** Nowy tekst: klapki ruszają falą (`op`: opóźnienie w sekundach dla kolumny i rzędu), po drodze pokazują przypadkowe znaki. */
  pisz(e: Uint8Array, op: (c: number, r: number) => number, krokow = 3, rzad = -1) { for (let i = 0; i < e.length; i++) { const r = Math.floor(i / this.kol); if (rzad >= 0 && r !== rzad) continue; if (this.cel[i] !== e[i] || this.ile[i]) { this.ile[i] = 1 + Math.floor(this.rnd() * krokow); this.op[i] = op(i % this.kol, r); } this.cel[i] = e[i]; } this.zywe = 1; }
  /** Jedna klapka trzepocze i wraca do swojego znaku. */
  tik(i: number, n = 2) { this.ile[i] = n; this.op[i] = 0; this.zywe = 1; }
  krok(dt: number, tempo: number, groza: number) {
    this.u.uGroza.value = groza; if (!this.zywe) return; let z = 0; for (let i = 0; i < this.cel.length; i++) { const q = i * 4, s = this.st; if (s[q + 2] > 0) { s[q + 2] += dt * tempo; z = 1; if (s[q + 2] >= 1) { s[q] = s[q + 1]; s[q + 2] = 0; } else continue; } if (s[q] === this.cel[i] && !this.ile[i]) continue; z = 1; this.op[i] -= dt; if (this.op[i] > 0) continue; if (this.ile[i] > 1) { this.ile[i]--; s[q + 1] = 1 + Math.floor(this.rnd() * 45); } else { this.ile[i] = 0; s[q + 1] = this.cel[i]; } if (s[q] !== s[q + 1]) s[q + 2] = 1e-3; } this.zywe = z; this.tex.needsUpdate = true;
  }
}
const DUZE: Record<string, string[]> = { W: ['█   █', '█   █', '█ █ █', '██ ██', '█   █'], O: [' ██ ', '█  █', '█  █', '█  █', ' ██ '], N: ['█   █', '██  █', '█ █ █', '█  ██', '█   █'], T: ['█████', '  █  ', '  █  ', '  █  ', '  █  '], Y: ['█   █', ' █ █ ', '  █  ', '  █  ', '  █  '], '!': ['█', '█', '█', ' ', '█'], ' ': ['  ', '  ', '  ', '  ', '  '] };
/** Napis na pięć rzędów klapek, czytelny z drugiego końca domu. */
export function wielkie(t: string, kol: number) { const w = [0, 1, 2, 3, 4].map(r => [...t].map(z => DUZE[z][r]).join(' ')), od = Math.floor((kol - w[0].length) / 2); return w.map(s => (' '.repeat(od) + s).padEnd(kol)); }

/** Kartka jako część siatki mebla: cienka, z dwóch stron. */
export function kartka(k: Mebel, w: number, h: number, x: number, y: number, z: number, col = '#b3aa92', o: Opt = {}) { return k.geo(new PlaneGeometry(w, h, 3, 1), x, y, z, col, { surf: 'paper', two: true, ...o }); }
