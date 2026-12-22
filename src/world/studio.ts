import { AmbientLight, BackSide, BoxGeometry, Color, DirectionalLight, Fog, Mesh, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, Vector3, WebGLRenderer } from 'three';
import { Cell, TIME, mat } from './cell.ts';
import { Flux } from './flux.ts';
import { Post } from './post.ts';
import { DEPTH, FLOOR } from './units.ts';

/** Małe studio do podglądu pojedynczych modeli i efektów: jeden pokój, jedna lampa, księżyc. */
export class Studio {
  readonly r: WebGLRenderer; readonly scene = new Scene(); readonly cam = new PerspectiveCamera(32, 1, 0.1, 120); readonly post: Post; readonly flux = new Flux(false); readonly cell: Cell; readonly box; t = 0; yaw = 0; pitch = 0.08; dist = 6; aim = new Vector3(0, 1, -2);
  onFrame: (dt: number, t: number) => void = () => {};
  constructor(cv: HTMLCanvasElement, wide = 7, lamp = 16) {
    this.r = new WebGLRenderer({ canvas: cv, antialias: false }); this.r.shadowMap.enabled = true; this.r.shadowMap.type = PCFShadowMap; this.post = new Post(this.r); this.scene.background = new Color('#060a12'); this.scene.fog = new Fog('#0a1220', 18, 60);
    this.box = { x0: -wide / 2, x1: wide / 2, y0: 0, y1: FLOOR - 0.28, z0: -DEPTH, z1: 0 }; this.cell = new Cell(this.box); this.cell.lamps([new Vector3(0, 2.75, -1.9)], lamp);
    const room = new Mesh(new BoxGeometry(wide, FLOOR - 0.28, DEPTH), mat(this.cell, { color: '#5b5a4c', side: BackSide, grime: 1 })); room.position.set(0, (FLOOR - 0.28) / 2, -DEPTH / 2); room.receiveShadow = true; (room.geometry as BoxGeometry).clearGroups(); const idx = room.geometry.index!; idx.array.fill(0, 24, 30); this.scene.add(room);
    const fl = new Mesh(new PlaneGeometry(wide, DEPTH), mat(this.cell, { color: '#4a3524', grime: 0.9, rough: 0.6 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.004, -DEPTH / 2); fl.receiveShadow = true; this.scene.add(fl);
    const moon = new DirectionalLight('#8fb4ff', 0.9); moon.position.set(-5, 7, 9); moon.target.position.set(0, 1, -2); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.camera.left = -7; moon.shadow.camera.right = 7; moon.shadow.camera.top = 6; moon.shadow.camera.bottom = -5; moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.02; this.scene.add(moon, moon.target, new AmbientLight('#2a3a58', 0.35), this.flux.obj); this.fit();
  }
  fit() { const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio); this.r.setPixelRatio(1); this.r.setSize(w * d, h * d, false); this.post.size(w * d, h * d, 0.5, 4); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  frame(dt: number) { this.t += dt; TIME.value = this.t; this.onFrame(dt, this.t); this.flux.step(dt, dt); this.cam.position.set(this.aim.x + Math.sin(this.yaw) * Math.cos(this.pitch) * this.dist, this.aim.y + Math.sin(this.pitch) * this.dist, this.aim.z + Math.cos(this.yaw) * Math.cos(this.pitch) * this.dist); this.cam.lookAt(this.aim); this.post.render(this.scene, this.cam, this.flux); }
  /** Przewija czas w stałych krokach: zrzuty są wtedy powtarzalne. Ostatnie klatki rysuje w całości, bo flux ma pamięć (echo). */
  run(sec: number) { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { if (i >= n - 32) this.frame(1 / 60); else { this.t += 1 / 60; TIME.value = this.t; this.onFrame(1 / 60, this.t); this.flux.step(1 / 60, 1 / 60); } } }
}
