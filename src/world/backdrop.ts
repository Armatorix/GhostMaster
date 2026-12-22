import { Group, InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry, type IUniform, type Mesh, type Object3D } from 'three';
import { DEMON_ORDER } from '../data/demons.ts';
import type { DemonId } from '../data/types.ts';
import { Cell } from './cell.ts';
import { DemonRig } from './demons/base.ts';
import { SPECS } from './demons/index.ts';
import { Flux } from './flux.ts';
import { grass, height, snagGeo, treeGeo, type Land } from './house/ground.ts';
import { fogMesh, halosMesh, plumes, type Sheet } from './house/haze.ts';
import { Mason, masonMat, type P3, type Skin } from './house/mason.ts';
import { flock } from './house/roof.ts';
import { Sky } from './house/sky.ts';
import { Papers } from './house/tex.ts';
import { damp, seeded } from './units.ts';
import type { World } from './world.ts';

/** Kryjówka: pień (x, z), strona, w którą demon się wychyla, i jak daleko. */
interface Den { x: number; z: number; side: -1 | 1; out: number; /** Grubość pnia. */ w: number; /** Ułamany pień tej wysokości zamiast drzewa z koroną. */ snag?: number; y?: number; /** Zawsze na widoku (nie ma się za czym schować). */ free?: boolean }
const DENS: Partial<Record<DemonId, Den>> = {
  bebok: { x: 3.1, z: 2.4, side: 1, out: 0.95, w: 0.95 }, utopiec: { x: 8.7, z: 1.2, side: -1, out: 1.05, w: 1.05 }, klobuk: { x: 8, z: -3, side: 1, out: 0.95, w: 0.5, snag: 2.3 }, zmora: { x: 2.7, z: -4.6, side: -1, out: 1.15, w: 0.55, snag: 4.4 }, mamuna: { x: 10.7, z: -2.4, side: -1, out: 1.05, w: 1.1 },
  skarbnik: { x: 0.2, z: -1.4, side: 1, out: 1.15, w: 1.15 }, planetnik: { x: 8.8, z: -8.4, side: 1, out: 1.3, w: 0.6, snag: 3.4, y: 0.7 }, strzyga: { x: 12.6, z: -6.6, side: -1, out: 1.3, w: 1.1 }, ognik: { x: 4.9, z: -9.4, side: 1, out: 0, w: 0, free: true },
  marzanna: { x: 6.2, z: -6.6, side: 1, out: 0.75, w: 0.5, snag: 1.1 },
};
interface Lurker { rig: DemonRig; den: Den; /** 0 za pniem, 1 wychylony. */ k: number; goal: number; wait: number; near: number; power: number; since: number; cast: number; at: Vector3 }
const HX = 5.5, HZ = -20;

/** Żywe tło ekranu tytułowego i menu: polana we mgle, samotny dom, oko nad nim i demony za pniami. */
export class Backdrop {
  private w: World; private obj = new Group(); private flux = new Flux(false); private night = new Cell(); private lurk: Lurker[] = []; private look = new Vector3(); private sky: Sky; private fw = 0; private fh = 0; private t = 0; private ghost: Mesh; private lamp: IUniform<number> = { value: 1 }; private mouse = new Vector3(); private v = new Vector3(); private rnd = seeded(4711);
  /** Shadery lasu gotowe: dopiero wtedy jest co rysować. */ private ready = false; private frames = 0; private drawn!: () => void; /** Las narysowany po raz pierwszy. */ private seen = new Promise<void>(r => { this.drawn = r; }); private first: Promise<void> | null = null;
  constructor(w: World) {
    this.w = w; const c = this.night, paps = new Papers(), m = new Mason(paps, 17), o = this.obj, l: Land = { xl: HX, xr: HX, bl: HX, br: HX, low: -2, deep: -2, yb: 0, cell: c, paps, seed: 23, bare: [], back: 50, reach: 60 }; c.u.lAmb.value.set('#31425f'); c.u.lLampC.value.set('#ffa04c');
    const path = (z: number) => HX - 0.6 + 1.5 * Math.sin(z * 0.19 + 0.6) * Math.min(1, (z + 17) / 10), gy = (x: number, z: number) => height(l, x, Math.min(z, 0)) * (z > -14 || Math.abs(x - HX) > 9 ? 1 : 0.55);
    // ziemia i ścieżka do domu
    const S: Skin = { t: 'sciolka', c: '#565b45', s: 2.2 }; m.sheet(70, 54, (u, v) => { const x = -38 + u * 88, z = 14 - v ** 1.35 * 70; return [x, gy(x, z), z]; }, S, (_u, _v, q) => [q[0] / 2.2, -q[2] / 2.2], (_u, _v, q) => { const d = Math.abs(q[0] - path(q[2])); return d < 0.9 && q[2] > -17 ? 0.55 : 0.95; }); m.sheet(4, 46, (u, v) => { const z = 12 - v * 28.5, x = path(z) + (u - 0.5) * (1.7 - 0.5 * v); return [x, gy(x, z) + 0.035 - 0.05 * Math.abs(u * 2 - 1) ** 3, z]; }, { t: 'klepisko', c: '#6f604e', s: 1.9 }, (_u, _v, q) => [q[0] / 1.9, -q[2] / 1.9]);
    this.house(m, gy(HX, HZ)); this.litter(m, gy, path); const body = m.mesh(c, { grime: 0.8, core: 'sloma', plaster: '#6f675a' }); o.add(body);
    // w oknie czasem ktoś staje
    const y0 = gy(HX, HZ); const win = (uv: [number, number, number, number]) => { const q = new Mason(paps, 3); q.quad([HX - 0.52, y0 + 1.55, HZ + 2.29], [HX + 0.42, y0 + 1.55, HZ + 2.29], [HX + 0.42, y0 + 2.75, HZ + 2.29], [HX - 0.52, y0 + 2.75, HZ + 2.29], { t: 'okna', c: '#b08c6c', glow: 1.5 }, uv); return q.mesh(c, { glow: this.lamp, grime: 0.1 }); }; const lit = win([0, 0.5, 0.5, 0]); this.ghost = win([0.5, 1, 1, 0.5]); this.ghost.visible = false; this.ghost.position.z = 0.012; o.add(lit, this.ghost); c.u.lLampA.value.set(HX - 0.1, y0 + 1.9, HZ + 3.9, 8);
    // drzewa: grube z kryjówkami, zwykłe dookoła, ściana lasu w głębi, dwa czarne pnie tuż przed kamerą
    const mt = masonMat(c, paps, { bump: 1.7 }), M = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0), r = seeded(99), plant = (geo: BufferGeometry, list: readonly (readonly [number, number, number, number, number])[], shadow = true) => { const im = new InstancedMesh(geo, mt, list.length); list.forEach(([x, z, s, thick, ry], i) => { M.compose(new Vector3(x, gy(x, z) - 0.06, z), q.setFromAxisAngle(up, ry), new Vector3(s * thick, s, s * thick)); im.setMatrixAt(i, M); }); im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = false; o.add(im); };
    const dens = Object.values(DENS).filter(d => !d.free), tall = dens.filter(d => !d.snag).map((d, i) => [d.x, d.z, 1 + (i % 3) * 0.08, d.w, i * 2.1] as const); plant(treeGeo(paps, 61, 13, 3, 0.8, 0.52), [...tall.filter((_, i) => i % 2 === 0), [-1.5, 5.6, 1.05, 1.3, 0.7]]); plant(treeGeo(paps, 74, 12.4, 3, 0.9, 0.5), [...tall.filter((_, i) => i % 2 === 1), [9.7, 6.4, 1, 1.05, 2.6], [-5, -4.4, 1.1, 1.1, 2.7]]); dens.filter(d => d.snag).forEach((d, i) => plant(snagGeo(paps, 7 + i * 5, d.snag!, d.w), [[d.x, d.z, 1, 1, 0]]));
    const mid: [number, number, number, number, number][] = [], far: [number, number, number, number, number][] = [], clear = (x: number, z: number) => Math.abs(x - HX) < 5 + Math.max(0, -z - 7) * 0.12 || Object.values(DENS).some(d => Math.hypot(d.x - x, d.z - z) < 2.4); for (let i = 0; i < 300 && mid.length < 15; i++) { const x = -20 + r() * 48, z = -7 - r() * 13; if (!clear(x, z) && !mid.some(a => Math.hypot(a[0] - x, a[1] - z) < 2.6)) mid.push([x, z, 0.8 + r() * 0.5, 1 + r() * 0.3, r() * 6.28]); } for (let i = 0; i < 500 && far.length < 54; i++) { const x = -34 + r() * 78, z = -23 - r() * 24; if ((Math.abs(x - HX) > 5 || z < -28) && !far.some(a => Math.hypot(a[0] - x, a[1] - z) < 1.9)) far.push([x, z, 0.8 + r() * 0.7, 1, r() * 6.28]); } plant(treeGeo(paps, 83, 7.4, 3, 0.5), mid); plant(treeGeo(paps, 95, 5.2, 2, 0.3), far, false);
    o.add(grass(l, 4600, 0.42, k => { const near = k() < 0.62, x = near ? -7 + k() * 21 : -20 + k() * 50, z = near ? 7 - k() ** 0.8 * 12 : -4 - k() * 16; return Math.abs(x - path(z)) < 0.95 ? [HX, -1] : [x, z]; })); l.bare.push([HX - 0.05, -1.05, HX + 0.05, -0.95]); o.add(flock(HX + 1, 9.5, 7, 5, 8, c));
    // mgła między planami, dym z komina i łuna okna
    const F: Sheet[] = []; for (const [z, y, h, a, s] of [[3.4, 0.1, 1.3, 0.36, 1.3], [-2, 0.2, 1.7, 0.42, 1.1], [-7.4, 0.5, 2.6, 0.6, 0.9], [-13.5, 1.2, 4.2, 0.8, 0.8], [-24, 2.2, 7, 0.95, 0.6], [-34, 3.4, 10, 1, 0.5]] as const) F.push({ x: HX, y: y + h * 0.18, z, w: 78 - z, h, a, s }); F.push({ x: HX, y: 0.34, z: -1, w: 60, h: 15, flat: true, a: 0.5 }, { x: HX, y: 0.6, z: -13, w: 70, h: 16, flat: true, a: 0.6 }); const mist: IUniform<number> = { value: 1.15 }; o.add(fogMesh(F, '#23304a', mist, -1).mesh, plumes([[HX - 1.3, y0 + 8.3, HZ - 0.6]], mist).mesh, halosMesh([{ x: HX, y: y0 + 2.1, z: HZ + 2.8, r: 4.6, c: '#ff9640', k: 0.42 }, { x: HX - 0.05, y: y0 + 2.1, z: HZ + 2.7, r: 1.7, c: '#ffb25c', k: 0.5 }], this.lamp).mesh);
    this.sky = new Sky({ box: { x0: -3, x1: 14, y0: -1, y1: 9 }, fix: { x: 0.15, y: 0.6, tallX: 0.3, tallY: 0.5, pitch: 0.016 }, size: 0.31, follow: 0 }); o.add(this.sky.mesh, this.flux.obj); paps.bake();
    // demony dochodzą po jednym, dopiero gdy las już widać: shader cieni kompiluje się w chwili użycia i utknąłby w kolejce za nimi, a z nim cały ekran
    let kolejka: Promise<unknown> = this.seen;
    DEMON_ORDER.forEach((id, i) => { const den = DENS[id]; if (!den) return; const mesh = DemonRig.load(SPECS[id]); kolejka = kolejka.then(async () => { const rig = new DemonRig(id, SPECS[id], await mesh, c); await w.prepare(rig.obj); const y = gy(den.x, den.z) + (den.y ?? 0); const u: Lurker = { rig, den, k: 0, goal: i % 2 ? 1 : 0, wait: 0.8 + i * 0.9, near: 0.3, power: 0, since: 99, cast: 0, at: new Vector3(den.x, y, den.z - 0.75 * den.w) }; rig.obj.position.copy(u.at); this.obj.add(rig.obj); this.lurk.push(u); await new Promise(r => setTimeout(r, 60)); }).catch(e => console.error(id, e)); });
  }
  /** Samotny dom: za wysoki, krzywy, z jednym oknem, w którym się świeci. */
  private house(m: Mason, y: number) {
    const W: Skin = { t: 'deski', c: '#5d5248', s: 1.9 }, D: Skin = { t: 'drewno', c: '#4a4038', s: 1.3, vary: 0.14 }, T: Skin = { t: 'strzecha', c: '#5a5240', s: 1.6 }, w = 2.7, d = 2.2, h = 3.5, pk = 7.7, lean = 0.28, at = (x: number, yy: number, z: number): P3 => [HX + x + lean * (yy / pk) ** 2, y + yy, HZ + z];
    for (const [a, b] of [[[-w, d], [w, d]], [[w, d], [w, -d]], [[w, -d], [-w, -d]], [[-w, -d], [-w, d]]] as const) m.quad(at(a[0], -0.4, a[1]), at(b[0], -0.4, b[1]), at(b[0], h, b[1]), at(a[0], h, a[1]), W); m.quad(at(-w, h, d), at(w, h, d), at(0.1, pk, d), at(-0.1, pk, d), W, [0, 1.8, 2.8, 4]);
    for (const e of [-1, 1]) m.sheet(8, 8, (u, v) => { const q = at(e * (w + 0.55) * (1 - v) + e * 0.05, h - 0.75 + (pk - h + 0.85) * v - 0.34 * Math.sin(v * 3.14), d + 0.6 - u * (d * 2 + 1.2)); return [q[0], q[1] - 0.12 * Math.sin(u * 3.14), q[2]]; }, T, (u, v) => [u * 3.4, v * 3.2], (_u, v) => 0.8 + 0.3 * v, e < 0); for (const e of [-1, 1]) m.beam(at(e * (w + 0.5), h - 0.72, d + 0.58), at(0, pk + 0.02, d + 0.58), 0.09, 0.26, D); m.beam(at(-0.42, pk - 0.35, d + 0.62), at(0.5, pk + 0.75, d + 0.62), 0.07, 0.16, D); m.beam(at(0.42, pk - 0.35, d + 0.62), at(-0.5, pk + 0.75, d + 0.62), 0.07, 0.16, D);
    for (const x of [-w, -0.95, 0.85, w]) m.beam(at(x, -0.3, d + 0.03), at(x, h, d + 0.03), 0.15, 0.15, D); for (const q of [0.05, h - 0.05]) m.beam(at(-w - 0.1, q, d + 0.04), at(w + 0.1, q, d + 0.04), 0.15, 0.18, D); const frame = (x: number, q: number, a: number, b: number) => { for (const e of [-1, 1]) { m.beam(at(x + e * a, q - b, d + 0.08), at(x + e * a, q + b, d + 0.08), 0.1, 0.1, D); m.beam(at(x - a, q + e * b, d + 0.08), at(x + a, q + e * b, d + 0.08), 0.1, 0.1, D); } }; frame(-0.05, 2.15, 0.52, 0.66); m.box(HX - 0.05, y + 1.44, HZ + d + 0.16, 1.4, 0.07, 0.24, D);
    const dark: Skin = { t: 'okna', c: '#4e5863', gloss: 0.7 }; m.quad(at(-2.3, 1.55, d + 0.05), at(-1.5, 1.55, d + 0.05), at(-1.5, 2.6, d + 0.05), at(-2.3, 2.6, d + 0.05), dark, [0, 1, 0.5, 0.5]); m.quad(at(-0.42, 4.5, d + 0.05), at(0.42, 4.5, d + 0.05), at(0.42, 5.5, d + 0.05), at(-0.42, 5.5, d + 0.05), dark, [0.5, 0.5, 1, 0]); frame(0, 5, 0.45, 0.54); m.quad(at(1.3, 0, d + 0.05), at(2.2, 0, d + 0.05), at(2.2, 2.1, d + 0.05), at(1.3, 2.1, d + 0.05), { t: 'deski', c: '#2c2622', s: 1.2, turn: true }); for (const x of [1.05, 2.5]) m.beam(at(x, -0.2, d + 1.15), at(x, 2.35, d + 1.1), 0.12, 0.12, D); m.quad(at(0.8, 2.3, d + 1.35), at(2.75, 2.2, d + 1.35), at(2.7, 2.85, d), at(0.9, 2.9, d), T); for (let i = 0; i < 3; i++) m.box(HX + 1.75, y + 0.06 + i * 0.13, HZ + d + 1.25 - i * 0.3, 1.5, 0.13, 0.4, D); m.box(HX - 1.25, y + 7, HZ - 0.6, 0.72, 2.6, 0.66, { t: 'cegla', c: '#6a5650', s: 1.3 }, { rot: [0, 0, 4], jit: 0.03 });
  }
  /** Płot, stary krzyż przy drodze, głazy, pniaki, grzyby. */
  private litter(m: Mason, gy: (x: number, z: number) => number, path: (z: number) => number) {
    const D: Skin = { t: 'drewno', c: '#5f5447', s: 1.2, vary: 0.2 }, R = (a: number, b: number) => m.R(a, b); for (const e of [-1, 1]) for (let i = 0; i < 24; i++) { if (m.rnd() < 0.2) continue; const x = path(-15) + e * (1.25 + i * 0.34), z = -14.6 - 0.03 * i * i * 0.4, h = R(0.95, 1.35); m.box(x, gy(x, z) + h / 2 - 0.05, z, 0.12, h, 0.035, D, { rot: [R(-6, 6), 0, R(-9, 9)], grain: 1 }); if (i % 6 === 0) m.box(x + 0.17, gy(x, z) + 0.75, z - 0.05, 0.14, 1.6, 0.14, D, { rot: [0, 0, R(-6, 6)] }); }
    { const x = path(-6) - 1.75, z = -6.6, y = gy(x, z); m.beam([x, y - 0.3, z], [x + 0.16, y + 2.5, z], 0.14, 0.14, D); m.beam([x - 0.5, y + 1.8, z + 0.02], [x + 0.75, y + 1.95, z + 0.02], 0.11, 0.12, D); m.beam([x + 0.12, y + 2.5, z + 0.1], [x - 0.45, y + 2.16, z + 0.1], 0.34, 0.03, D); m.beam([x + 0.14, y + 2.5, z + 0.1], [x + 0.72, y + 2.2, z + 0.1], 0.34, 0.03, D); }
    const ST: Skin = { t: 'kamien', c: '#7a7a78', s: 1.4 }; for (let i = 0; i < 26; i++) { const x = R(-10, 18), z = R(-9, 6), k = 0.12 + m.rnd() ** 3 * 0.55; if (Math.abs(x - path(z)) < 1.1) continue; m.blob(x, gy(x, z) + k * 0.15, z, k * 1.35, k * 0.8, k, ST, k > 0.3 ? 10 : 7, 0.13); } for (const [x, z, r] of [[7.2, 3.6, 0.42], [-3.4, 3.4, 0.5]] as const) { const y = gy(x, z); m.lathe([[r * 1.5, -0.12], [r * 1.1, 0.08], [r, 0.4], [r * 0.96, 0.52]], x, y, z, { t: 'kora', c: '#5f5245', s: 0.9 }, 13); m.lathe([[r * 0.96, 0], [0.001, 0.02]], x, y + 0.52, z, { t: 'czolo', c: '#96805f', s: 0.8 }, 13); }
    for (let i = 0; i < 17; i++) { const a = i * 0.37 + R(-0.1, 0.1), x = 4.9 + Math.cos(a) * 1.7 + (i % 3) * 0.05 + 1.6, z = 4.2 + Math.sin(a) * 1.1, h = R(0.09, 0.2), y = gy(x, z); if (Math.abs(x - path(z)) < 0.9) continue; m.tube([[x, y - 0.02, z], [x + 0.01, y + h, z]], 0.018, { t: 'tynk', c: '#a39a84', s: 0.4 }, 5); m.lathe([[0.001, -0.005], [0.07, 0], [0.055, 0.035], [0.001, 0.055]], x + 0.01, y + h, z, { t: 'tynk', c: i % 4 ? '#6e5a46' : '#7c3a30', s: 0.3, gloss: 0.4 }, 9); }
  }
  private fit() {
    const W = innerWidth, H = innerHeight, tall = W < H * 0.9, c = this.w.cam; this.fw = W; this.fh = H; if (tall) c.fit(W, H, { l: 0, r: 0, t: 0, b: H * 0.2 }, { x0: 1.3, x1: 9.7, y0: -0.2, y1: 6 }, true); else c.fit(W, H, { l: W * 0.36, r: 0, t: 0, b: 0 }, { x0: 1, x1: 10, y0: -0.4, y1: 5.6 }, true); c.orbit(0, -24); // kamera nisko, prawie na wysokości oczu
  }
  private enter() { const w = this.w; w.mount(this.obj); this.fit(); w.frameMoon({ x0: -8, x1: 19, y0: -3, y1: 13 }); w.moon.position.set(HX + 9, 21, -34); w.moon.target.position.set(HX, 1, -5); }
  /** Kompiluje shadery lasu w tle, żeby menu działało od pierwszej chwili. */
  prepare() { return this.first ??= (async () => { this.enter(); await this.w.prepare(); this.ready = true; })(); }
  frame(dt: number, mx: number, my: number, calm: boolean) {
    if (!this.ready) { void this.prepare(); return; }
    const w = this.w; if (!w.scene.children.includes(this.obj as Object3D)) this.enter(); else if (innerWidth !== this.fw || innerHeight !== this.fh) this.fit();
    if (!Number.isFinite(mx) || !Number.isFinite(my)) mx = my = 0; this.t += dt; const t = this.t, cam = w.cam; cam.sway.x = calm ? 0 : mx * 1.1; cam.sway.y = calm ? 0 : my * 0.8;
    // punkt pod kursorem na głębokości demonów
    this.mouse.set(mx, -my, 0.5).unproject(cam.cam).sub(cam.cam.position).normalize(); const far = (cam.cam.position.z + 1) / Math.max(0.2, -this.mouse.z); this.mouse.multiplyScalar(far).add(cam.cam.position); this.look.lerp(this.v.set(this.mouse.x, Math.max(0.4, this.mouse.y), 7), 1 - Math.exp(-5 * dt));
    for (const u of this.lurk) this.lurkStep(u, dt, calm);
    const f = calm ? 1 : 0.93 + 0.05 * Math.sin(t * 9) * Math.sin(t * 2.3) + (Math.sin(t * 0.43) + Math.sin(t * 1.7) > 1.86 ? -0.55 * Math.abs(Math.sin(t * 31)) : 0); this.lamp.value = f; this.night.u.lLampA.value.w = 8 * f; this.ghost.visible = (t * 0.043) % 1 > 0.74;
    this.sky.step(dt, 2, this.look); this.flux.step(dt, dt); w.render(dt, this.flux); if (++this.frames === 3) this.drawn(); w.r.domElement.classList.add('up');
  }
  /** Demon czeka za pniem, wychyla się, a gdy kursor podejdzie blisko, prostuje się i pokazuje, co umie. */
  private lurkStep(u: Lurker, dt: number, calm: boolean) {
    const { rig, den, at } = u, r = this.rnd, d = Math.hypot(this.mouse.x - rig.obj.position.x, this.mouse.y - rig.obj.position.y - 1), close = d < 1.7; u.near = damp(u.near, close ? 1 : 0.25, 3, dt); u.since += dt; u.power = Math.max(0, u.power - dt * 0.85);
    if ((u.wait -= dt) < 0) { u.goal = calm || den.free ? 1 : u.goal > 0.5 && this.lurk.filter(q => q.goal > 0.5).length > 4 ? 0 : 1; u.wait = u.goal ? 6 + r() * 9 : 2.5 + r() * 4; } if (close && !calm && u.k > 0.5 && u.since > 7) { u.since = 0; u.cast = Math.floor(r() * 3); u.power = 1; u.goal = 1; u.wait = 5; }
    u.k = damp(u.k, calm ? 1 : u.goal, u.goal ? 1.5 : 3.2, dt); const k = u.k * u.k * (3 - 2 * u.k), o = rig.obj.position; rig.fade(k > 0.06 ? 1 : 0); if (den.free) { const t = calm ? 3 : this.t * 0.23; o.set(at.x + 1.5 * Math.sin(t) + 0.4 * Math.sin(t * 2.7), at.y + 0.25 * Math.sin(t * 1.9), at.z + 1.8 * Math.cos(t * 0.8)); } else o.set(at.x + den.side * den.out * (0.1 + 0.9 * k), at.y, at.z);
    rig.update(dt, this.w.time, { power: u.power, cast: u.cast, tier: u.power > 0 ? 1 : 0, since: u.since, look: this.look, near: u.near, chosen: false }, this.flux); rig.obj.rotation.z = -den.side * 0.12 * (1 - Math.abs(k * 2 - 1)) * (calm ? 0 : 1);
  }
}
