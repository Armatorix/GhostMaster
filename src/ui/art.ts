import { AmbientLight, Color, DirectionalLight, FogExp2, Mesh, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, Scene, Vector2, Vector3, WebGLRenderTarget, type BufferGeometry, type Object3D, type Texture } from 'three';
import type { DemonId, LevelDef, PersonDef } from '../data/types.ts';
import { PROPS } from '../data/props.ts';
import { floorY } from '../sim/nav.ts';
import { Cell, mat } from '../world/cell.ts';
import { DemonRig } from '../world/demons/base.ts';
import { SPECS } from '../world/demons/index.ts';
import { Flux } from '../world/flux.ts';
import { FXU } from '../world/fxlayer.ts';
import { buildHouse } from '../world/house/index.ts';
import { buildPerson, loadPeople } from '../world/people/index.ts';
import { Post } from '../world/post.ts';
import { buildProp } from '../world/props/index.ts';
import { Z, hashStr, lampSpots, roomBox3, wx, wy } from '../world/units.ts';
import type { World } from '../world/world.ts';

export { eyeArt, featherArt, lidArt, roosterArt } from './ink.ts';
/** Kolor fluxu demona: jedyny nasycony kolor w interfejsie, zawsze przy swoim właścicielu. */
export const fluxOf = (id: DemonId) => SPECS[id].flux;

// ------------------------------------------------------------ ciemnia: portrety z prawdziwych modeli

type Scare = 0 | 1 | 2;
/** Poprawki kadru: obrót i wysokość kamery w radianach, przesunięcie w górę i skala względem wysokości głowy. */
const POSE: Partial<Record<DemonId, { yaw?: number; pitch?: number; dy?: number; zoom?: number }>> = { utopiec: { yaw: -0.27, pitch: 0.12, dy: -0.3, zoom: 0.92 }, planetnik: { yaw: 0.3, pitch: -0.3, dy: -0.12, zoom: 0.92 }, klobuk: { yaw: 0.35, dy: -0.3, zoom: 0.7 }, bebok: { dy: -0.2, zoom: 1.12 }, ognik: { zoom: 0.85 }, mamuna: { zoom: 0.86 }, marzanna: { yaw: 0.2, pitch: 0.02, dy: -0.4, zoom: 1 }, bazyliszek: { yaw: 0.34, pitch: 0.04, dy: -0.16, zoom: 0.7 }, boruta: { yaw: 0.26, pitch: -0.04, dy: -0.22, zoom: 1 }, leszy: { yaw: 0.26, pitch: -0.02, dy: -0.42, zoom: 0.84 } };
interface Lens { post: Post; depth: Texture | null; res: Vector2; out: WebGLRenderTarget; buf: Uint8Array; w: number; h: number }
/** Wspólny renderer gry, osobna scena i małe bufory. Ten sam zestaw świateł co w grze, więc shadery nie kompilują się drugi raz. */
class Darkroom {
  private w: World; private scene = new Scene(); private cam = new PerspectiveCamera(22, 1, 0.1, 260); private moon = new DirectionalLight('#86a8ff', 1); private amb = new AmbientLight('#22304a', 0.4); private lamps: PointLight[] = []; private cell = new Cell(); private wall: Mesh; private lenses = new Map<string, Lens>();
  constructor(w: World) {
    this.w = w; w.r.shadowMap.type = PCFShadowMap; this.scene.fog = new FogExp2('#0a1120', 0.0001); this.moon.castShadow = true; this.moon.shadow.mapSize.setScalar(1024); this.moon.shadow.bias = -0.0005; this.moon.shadow.normalBias = 0.03; this.scene.add(this.moon, this.moon.target, this.amb, new DirectionalLight('#7fa4e6', 0)); // ostatnie zastępuje światło zza domu: liczba świateł musi być ta sama co w grze
    const f = new Flux(true); f.obj.traverse(o => { if (o instanceof PointLight) this.lamps.push(o); }); this.scene.add(...this.lamps);
    this.wall = new Mesh(new PlaneGeometry(9, 9), mat(this.cell, { color: '#57503f', grime: 1 })); this.wall.position.z = -1.5; this.wall.receiveShadow = true;
  }
  private lens(w: number, h: number) {
    const k = `${w}x${h}`; let l = this.lenses.get(k); if (l) return l; const keep = [FXU.fDepth.value, (FXU.fRes.value as Vector2).clone()] as const, post = new Post(this.w.r); post.size(w, h, 1, 4); Object.assign(post.grade, { exposure: 1.3, bloom: 0.7, vignette: 0.25, grain: 0.02, sat: 0.95 }); Object.assign(post, { echo: 0 }); // bez pamięci fluxu: każdy portret to jedna klatka
    l = { post, depth: FXU.fDepth.value as Texture | null, res: (FXU.fRes.value as Vector2).clone(), out: new WebGLRenderTarget(w, h, { depthBuffer: false }), buf: new Uint8Array(w * h * 4), w, h }; FXU.fDepth.value = keep[0]; (FXU.fRes.value as Vector2).copy(keep[1]); this.lenses.set(k, l); return l;
  }
  private light(i: number, color: string | Color, power: number, x: number, y: number, z: number, reach = 7) { const l = this.lamps[i]; if (!l) return; l.color.set(color); l.intensity = power; l.distance = reach; l.position.set(x, y, z); }
  /** Czeka na shadery w tle, rysuje i odczytuje piksele. */
  private async shoot(o: Object3D[], w: number, h: number): Promise<HTMLCanvasElement> {
    const r = this.w.r, l = this.lens(w, h); this.scene.add(...o); this.scene.updateMatrixWorld(true); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(true);
    try {
      await this.w.prepare(this.scene, this.scene, this.cam); const keep = [FXU.fDepth.value, (FXU.fRes.value as Vector2).clone(), (FXU.fNearFar.value as Vector2).clone()] as const;
      FXU.fDepth.value = l.depth; (FXU.fRes.value as Vector2).copy(l.res); r.shadowMap.needsUpdate = true; l.post.render(this.scene, this.cam, null, l.out); FXU.fDepth.value = keep[0]; (FXU.fRes.value as Vector2).copy(keep[1]); (FXU.fNearFar.value as Vector2).copy(keep[2]);
    } finally { this.scene.remove(...o); for (const p of this.lamps) p.intensity = 0; }
    await r.readRenderTargetPixelsAsync(l.out, 0, 0, w, h, l.buf); const cv = document.createElement('canvas'), c = cv.getContext('2d')!; cv.width = w; cv.height = h; const im = c.createImageData(w, h), row = w * 4; for (let y = 0; y < h; y++) im.data.set(l.buf.subarray((h - 1 - y) * row, (h - y) * row), y * row); c.putImageData(im, 0, 0); return cv;
  }
  /** at: środek kadru, half: połowa wysokości kadru w metrach. */
  private aim(at: Vector3, half: number, yaw: number, pitch: number) { const d = half / Math.tan((this.cam.fov * Math.PI) / 360); this.cam.position.set(at.x + Math.sin(yaw) * Math.cos(pitch) * d, at.y + Math.sin(pitch) * d, at.z + Math.cos(yaw) * Math.cos(pitch) * d); this.cam.lookAt(at); }
  private key(y: number, warm: number) { this.cell.lamps([new Vector3(-1.5, y + 0.9, 1.9)], warm); this.moon.intensity = 1.1; this.moon.position.set(4, y + 3, 3); this.moon.target.position.set(0, y, 0); const c = this.moon.shadow.camera; c.left = c.bottom = -2.6; c.right = c.top = 2.6; c.near = 0.5; c.far = 14; c.updateProjectionMatrix(); this.moon.updateMatrixWorld(true); }

  async demon(id: DemonId): Promise<HTMLCanvasElement> {
    const spec = SPECS[id], rig = new DemonRig(id, spec, await DemonRig.load(spec), this.cell), look = new Vector3(0.7, 1.3, 5); rig.show = 1; for (let i = 0; i < 24; i++) rig.update(1 / 30, 3.1 + i / 30, { power: 0.22, cast: 0, tier: 1, since: 0.3, look, near: 0.9, chosen: true }, null);
    // kadr z wysokości głowy: od kości głowy do czubka modelu i trochę ramion
    const k = spec.scale ?? 1, head = rig.rig.bones.head ? rig.boneAt('head') : null; let top = 0, all = 0; // czubek liczony tylko nad głową, żeby skrzydła i rogi nie odsuwały kamery
    for (const m of rig.built.meshes) { const p = (m.geometry as BufferGeometry).attributes.position; for (let i = 0; i < p.count; i += 3) { const y = p.getY(i) * k + rig.lift.position.y; all = Math.max(all, y); if (head && Math.abs(p.getX(i) * k - head.x) < 0.22 && Math.abs(p.getZ(i) * k - head.z) < 0.4) top = Math.max(top, y); } }
    if (!top) top = all; const hd = head ?? new Vector3(0, all * 0.72, 0), up = Math.max(0.28, Math.min(0.95, top - hd.y)), k2 = POSE[id] ?? {}, half = (up * 0.78 + 0.26) * (k2.zoom ?? 1), at = new Vector3(hd.x * 0.8, hd.y + up * (0.2 + (k2.dy ?? 0)), hd.z * 0.5);
    this.key(at.y, 9); this.scene.background = new Color(spec.flux).multiplyScalar(0.02); this.light(0, spec.flux, 5.5, 0.3, at.y + 0.1, -1.1, 4); this.light(1, spec.flux2, 5, 1.7, at.y + 0.9, -0.5, 5); this.light(2, spec.flux, 2.5, -1.4, at.y - 0.7, 0.9, 4); this.aim(at, half, k2.yaw ?? 0.12, k2.pitch ?? 0.02);
    return this.shoot([rig.obj, this.wall], 256, 256);
  }
  async person(def: PersonDef, scare: Scare): Promise<HTMLCanvasElement> {
    await loadPeople(); const rig = buildPerson(def, this.cell), look = scare ? new Vector3(scare > 1 ? 0.1 : 2.6, 1.7, 4) : new Vector3(-1, 1.5, 5), pose = { speed: 0, run: false, scare: scare > 1 ? (3 as const) : scare, unease: scare ? 0.8 : 0.05, fear: scare > 1 ? 0.95 : scare * 0.25, act: 'stand' as const, since: scare > 1 ? 0.35 : 9, jolt: scare > 1 ? 0.7 : 0, look };
    rig.obj.position.set(0, 0, 0); rig.obj.rotation.y = [-0.3, 0.32, 0.05][scare]; for (let i = 0; i < 30; i++) rig.update(1 / 30, 1 + i / 30, pose); rig.obj.updateMatrixWorld(true);
    const top = rig.head(new Vector3()), hd = rig.height * 0.15, at = new Vector3(top.x, top.y - hd * 0.98, top.z); this.key(at.y, [11, 7, 3][scare]); this.scene.background = new Color(['#0d0a07', '#06090d', '#0c0304'][scare]);
    this.light(0, ['#c98b45', '#7fa3b0', '#c03040'][scare], [5, 5, 9][scare], 0.4, at.y + 0.1, -1.1, 5); this.light(1, scare > 1 ? '#ff6a5a' : '#9fc0d0', 3, 1.5, at.y - (scare > 1 ? 0.9 : -0.6), 0.5, 5); this.aim(at, hd * 1.62, 0, scare > 1 ? 0.14 : 0.02);
    const cv = await this.shoot([rig.obj, this.wall], 144, 144); rig.dispose(); return cv;
  }
  async house(lv: LevelDef): Promise<HTMLCanvasElement> {
    const cells = new Map<string, Cell>(), objs: Object3D[] = []; for (const r of lv.rooms) { const c = new Cell(roomBox3(lv, r)); c.lamps(r.unlit ? [] : lampSpots(lv, r), r.unlit ? 0 : 15); cells.set(r.id, c); }
    const hv = buildHouse(lv, cells); for (const r of lv.rooms) hv.lamp(r.id, r.unlit ? 0 : 1); objs.push(hv.obj); for (const r of lv.rooms) r.props.forEach((p, i) => { const g = buildProp(p.kind, cells.get(r.id)!, hashStr(`${lv.id}${r.id}${i}`)); g.obj.position.set(wx(r.x + p.x), wy(floorY(lv, r.floor) - PROPS[p.kind].lift), Z.back + 0.02); objs.push(g.obj); });
    const b = hv.bounds, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, m = this.moon, c = m.shadow.camera, asp = THUMB[0] / THUMB[1]; m.intensity = 1; m.target.position.set(cx, cy, -2); m.position.set(cx - 14, cy + 15, 24); c.left = (b.x0 - b.x1) / 2 - 4; c.right = -c.left; c.top = (b.y1 - b.y0) / 2 + 5; c.bottom = -c.top; c.near = 1; c.far = 80; c.updateProjectionMatrix(); m.updateMatrixWorld(true); m.target.updateMatrixWorld(true);
    this.scene.background = new Color('#070b14'); this.aim(new Vector3(cx, cy - 0.35, -1.4), Math.max((b.y1 - b.y0) / 2 + 0.5, (b.x1 - b.x0) / 2 / asp + 0.4) + 0.4, -0.16, 0.1); hv.update(0, 0, 1.5, new Vector3(cx, cy, 2)); const cv = await this.shoot(objs, THUMB[0], THUMB[1]); hv.dispose(); return cv;
  }
}
const THUMB = [640, 350] as const;

// ------------------------------------------------------------ pamięć podręczna i kolejka

interface Shot { cv: HTMLCanvasElement | null; dead: boolean; wait: Set<HTMLCanvasElement>; done: Promise<void>; end: () => void }
const shots = new Map<string, Shot>(), queue: { key: string; rank: number; run: (d: Darkroom) => Promise<HTMLCanvasElement> }[] = []; let dark: Darkroom | null = null, busy = false;
export function openDarkroom(w: World) { dark = new Darkroom(w); }
/** Wołać raz na klatkę: wywołuje najwyżej jeden portret. max: mniej pilne czekają, żeby w trakcie nocy nic nie zacinało gry. */
export function develop(max = 9) {
  if (busy || !dark || !queue.length) return; queue.sort((a, b) => a.rank - b.rank); if (queue[0].rank > max) return; const j = queue.shift()!, s = shots.get(j.key)!; busy = true;
  j.run(dark).then(cv => { s.cv = cv; for (const t of s.wait) paint(t, cv); }, e => { s.dead = true; console.warn(`Portret ${j.key} się nie udał:`, e); }).finally(() => { s.wait.clear(); s.end(); busy = false; });
}
function paint(t: HTMLCanvasElement, from: HTMLCanvasElement) { const c = t.getContext('2d')!; c.imageSmoothingQuality = 'high'; c.clearRect(0, 0, t.width, t.height); c.drawImage(from, 0, 0, t.width, t.height); t.classList.add('dev'); }
function shot(key: string, rank: number, run: (d: Darkroom) => Promise<HTMLCanvasElement>): Shot {
  let s = shots.get(key); if (s) { const q = queue.find(j => j.key === key); if (q) q.rank = Math.min(q.rank, rank); return s; }
  let end = () => {}; const done = new Promise<void>(r => { end = r; }); s = { cv: null, dead: false, wait: new Set(), done, end }; shots.set(key, s); queue.push({ key, rank, run }); return s;
}
/** Odbitka na ekran: najpierw ciemne kółko (CSS), a gdy portret się wywoła, sam wskakuje na miejsce. */
function print(s: Shot, w: number, h: number, cls: string) { const d = Math.min(2, devicePixelRatio || 1), t = document.createElement('canvas'); t.width = Math.round(w * d); t.height = Math.round(h * d); t.style.width = `${w}px`; t.style.height = `${h}px`; t.className = `art ${cls}`; t.setAttribute('aria-hidden', 'true'); if (s.cv) paint(t, s.cv); else if (!s.dead) s.wait.add(t); return t; }

const demonShot = (id: DemonId, rank: number) => shot(`demon:${id}`, rank, d => d.demon(id)), personShot = (p: PersonDef, sc: Scare, rank: number) => shot(`person:${p.id}:${sc}`, rank, d => d.person(p, sc)), houseShot = (lv: LevelDef, rank: number) => shot(`house:${lv.id}`, rank, d => d.house(lv));
export const demonArt = (id: DemonId, px: number) => print(demonShot(id, 0), px, px, 'spook');
export const personArt = (p: PersonDef, px: number, scare: Scare = 0) => print(personShot(p, scare, 1), px, px, 'bust');
export const houseArt = (lv: LevelDef) => { const t = print(houseShot(lv, 2), THUMB[0] / 2, THUMB[1] / 2, 'thumb'); t.style.width = t.style.height = ''; return t; };
/** Wywołuje zawczasu, w wolnych chwilach. */
export function warm(demons: DemonId[], levels: LevelDef[]) { demons.forEach(id => demonShot(id, 5)); levels.forEach(lv => houseShot(lv, 8)); }
/** Zamawia komplet twarzy na noc, a czeka tylko na demony i spokojne miny. Reszta wywołuje się w tle, zanim ktokolwiek zdąży się przestraszyć. */
export const facesReady = (people: PersonDef[], demons: DemonId[]) => { const now = [...demons.map(id => demonShot(id, 0)), ...people.map(p => personShot(p, 0, 1))]; for (const sc of [1, 2] as const) people.forEach(p => personShot(p, sc, 2)); return Promise.all(now.map(s => s.done)); };
