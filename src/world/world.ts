import { AmbientLight, Color, DirectionalLight, FogExp2, LinearSRGBColorSpace, PCFShadowMap, Scene, WebGLRenderer, type Group, type Object3D, type PerspectiveCamera } from 'three';
import { TIME } from './cell.ts';
import type { Flux } from './flux.ts';
import { FX_LAYER } from './fxlayer.ts';
import { Post } from './post.ts';
import { Rig3 } from './camera.ts';

/** Jeden renderer na całą grę. Sam obniża jakość, gdy komputer nie nadąża. */
export class World {
  readonly r: WebGLRenderer; readonly post: Post; readonly cam = new Rig3(); readonly scene = new Scene(); readonly moon = new DirectionalLight('#8fb0ff', 2.1); private amb = new AmbientLight('#2c4470', 0.4);
  /** Zimne światło zza domu: nie sięga tylnych ścian, tylko rysuje krawędzie ludzi, mebli i demonów, żeby odcinały się od tła. */ private rim = new DirectionalLight('#7fa4e6', 1.1); private stageObj: Group | null = null;
  /** 0 niska, 1 średnia, 2 wysoka. */ tier = 2; private slow = 0; private n = 0; private w = 1; private h = 1; time = 0; onTier: (t: number) => void = () => {};
  constructor(cv: HTMLCanvasElement) {
    this.r = new WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
    // Gammę nakłada Post. Bez tego compileAsync przygotowuje wersje sRGB, a scena rysuje się do bufora liniowego, więc każdy shader kompilowałby się dwa razy.
    this.r.outputColorSpace = LinearSRGBColorSpace; this.r.debug.checkShaderErrors = !!(globalThis as { __shaderErrors?: boolean }).__shaderErrors; // sprawdzanie blokuje wątek przy każdym shaderze
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = PCFShadowMap; this.post = new Post(this.r); this.scene.background = new Color('#070b14'); this.scene.fog = new FogExp2('#0a1120', 0.012);
    const m = this.moon; m.castShadow = true; m.shadow.bias = -0.0005; m.shadow.normalBias = 0.03; this.scene.add(m, m.target, this.amb, this.rim, this.rim.target);
  }
  /** Księżyc świeci z przodu i z lewej, przez otwartą ścianę: cienie kładą się w głąb pokojów. */
  frameMoon(b: { x0: number; x1: number; y0: number; y1: number }) { const m = this.moon, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, hw = (b.x1 - b.x0) / 2 + 4, hh = (b.y1 - b.y0) / 2 + 5; m.target.position.set(cx, cy, -2); m.position.set(cx - 14, cy + 15, 24); this.rim.target.position.set(cx, cy, -2); this.rim.position.set(cx + 13, cy + 17, -22); const c = m.shadow.camera; c.left = -hw; c.right = hw; c.top = hh; c.bottom = -hh; c.near = 1; c.far = 80; c.updateProjectionMatrix(); this.shade(true); }
  /** Rozmiar i tempo odświeżania cieni zależą od poziomu jakości. */
  private shade(force = false) { const s = this.moon.shadow, n = this.tier > 1 ? 4096 : 2048; this.post.shadowEvery = [4, 3, 2][this.tier]; this.post.ao = this.tier ? 1 : 0; if (!force && s.mapSize.x === n) return; s.mapSize.setScalar(n); s.map?.dispose(); s.map = null; this.post.refresh(); }
  mount(g: Group | null) { if (this.stageObj) this.scene.remove(this.stageObj); this.stageObj = g; if (g) this.scene.add(g); }
  /**
   * Kompiluje shadery w tle, dokładnie w tych wersjach, których użyje obraz. Warstwa widmowa rysuje się bez świateł,
   * a liczba świateł należy do wersji shadera, więc każdą warstwę trzeba przygotować osobno. root: sama nowa część sceny.
   */
  async prepare(root: Object3D = this.scene, scene: Scene = this.scene, cam: PerspectiveCamera = this.cam.cam) {
    const parts: Object3D[][] = [[], []]; root.traverse(o => { parts[o.layers.isEnabled(FX_LAYER) ? 1 : 0].push(o); }); const jobs: Promise<unknown>[] = [this.post.prepare()];
    parts.forEach((list, i) => { if (!list.length) return; cam.layers.set(i ? FX_LAYER : 0); jobs.push(this.r.compileAsync({ traverse: (f: (o: Object3D) => void) => list.forEach(f), traverseVisible: () => {} } as unknown as Object3D, cam, scene)); }); cam.layers.set(0);
    await Promise.all(jobs).catch(e => console.warn('Shadery w tle:', e));
  }
  size(w: number, h: number) { this.w = w; this.h = h; const d = Math.min(devicePixelRatio || 1, [0.85, 1.3, 1.7][this.tier]), pw = Math.round(w * d), ph = Math.round(h * d); this.r.setPixelRatio(1); this.r.setSize(pw, ph, false); this.post.size(pw, ph, this.tier ? 0.5 : 0.4, this.tier ? 4 : 2); this.shade(); }
  render(dt: number, flux: Flux | null) {
    if (flux) flux.quality = [0.45, 0.75, 1][this.tier];
    this.time += dt; TIME.value = this.time; this.cam.step(dt, flux?.shake ?? 0, this.time); this.post.render(this.scene, this.cam.cam, flux);
    if (document.hidden) return; this.n++; this.slow = this.slow * 0.97 + (dt > 0.0245 ? 1 : 0) * 0.03; if (this.n > 150 && this.slow > 0.6 && this.tier > 0) { this.tier--; this.slow = 0; this.n = 0; this.size(this.w, this.h); this.onTier(this.tier); }
  }
}
