import { Color, Group, Vector3, type Bone } from 'three';
import type { DemonId } from '../../data/types.ts';
import type { Cell } from '../cell.ts';
import type { Flux, Glow } from '../flux.ts';
import { Rig, loadModel, type Model } from '../model.ts';
import { buildGhost, ghost, type Built, type Ghost } from '../spectral.ts';
import { damp } from '../units.ts';

/** Co demon robi w tej klatce. */
export interface DemonPose {
  /** 0..1: impuls po rzuceniu mocy, rośnie w ok. 0.15 s i opada przez ok. 1.2 s. */ power: number;
  /** Która moc (0..3), jej waga (1 szmer, 2 zjawa, 3 koszmar) i sekundy od rzucenia. */ cast: number; tier: number; since: number;
  /** Punkt świata, na który patrzy (najbliższy człowiek). */ look: Vector3;
  /** 0..1: jak blisko są ludzie. Demon ożywia się, gdy ktoś podchodzi. */ near: number;
  /** Demon wybrany przez gracza. */ chosen: boolean;
  /** Gracz prosił system o ograniczony ruch: bez drżenia i gwałtownych skoków. */ calm?: boolean;
}
export interface Anim extends DemonPose { t: number; dt: number; b: Record<string, Bone>; rig: Rig; d: DemonRig; s: number; c: number }
export interface DemonSpec {
  model: Uint8Array;
  /** Dwa kolory fluxu: główny i jaśniejszy. To podpis demona: wstęgi, aura, światło, żyły na ścianach. */ flux: string; flux2: string;
  /** Skala modelu w świecie i wysokość unoszenia się nad podłogą (m). */ scale?: number; float?: number;
  /** Zasięg aury w metrach i gęstość ciała w spoczynku 0..1. */ aura?: number; body?: number;
  /** Raz po zbudowaniu: łańcuchy Dangle, dodatkowe siatki, stałe emitery. */ setup?(d: DemonRig): void;
  /** Co klatkę, po rig.reset(). Obracaj i przesuwaj kości a.b. */ animate(a: Anim): void;
  /** Co klatkę: ciągły flux wokół demona (krople, iskry, pióra). Czas dt gry; użyj d.every(). */ ambient?(d: DemonRig, flux: Flux, a: Anim): void;
}

const cache = new Map<DemonSpec, Promise<Model>>();
export class DemonRig {
  readonly id: DemonId; readonly spec: DemonSpec; readonly obj = new Group(); readonly lift = new Group(); readonly rig: Rig; readonly g: Ghost; readonly built: Built; readonly flux: Color; readonly flux2: Color; readonly cell: Cell; readonly glow: Glow;
  /** Miejsce na rzeczy z setup(). */ readonly bag: Record<string, unknown> = {};
  show = 0; showGoal = 1; yaw = 0; private acc: Record<string, number> = {}; private at = new Vector3();
  static load(spec: DemonSpec) { let p = cache.get(spec); if (!p) cache.set(spec, (p = loadModel(spec.model))); return p; }
  constructor(id: DemonId, spec: DemonSpec, model: Model, cell: Cell) {
    this.id = id; this.spec = spec; this.cell = cell; this.rig = new Rig(model.bones); this.g = ghost(spec.flux, spec.flux2, spec.body ?? 1); this.flux = this.g.sFlux.value; this.flux2 = this.g.sFlux2.value; this.built = buildGhost(model, this.rig, cell, this.g, spec.aura ?? 0.16);
    this.obj.visible = false; this.lift.add(this.built.obj); this.lift.scale.setScalar(spec.scale ?? 1); this.obj.add(this.lift); this.glow = { at: () => this.at, color: this.flux, power: 0, reach: 5.5, ttl: 1e9, age: 0, pulse: () => 1 }; spec.setup?.(this);
  }
  /** Prawda średnio `rate` razy na sekundę: `if (d.every('kropla', 6, dt)) flux.burst(…)`. */
  every(key: string, rate: number, dt: number) { const v = (this.acc[key] ?? Math.random()) + rate * dt; this.acc[key] = v % 1; return v >= 1; }
  /** Pozycja kości w świecie, np. do przyczepienia wstęgi. */
  boneAt(name: string, out = new Vector3()) { return this.rig.bones[name].getWorldPosition(out); }
  /** Znika (0) albo pojawia się (1), rozwiewając ciało. */
  fade(goal: number) { this.showGoal = goal; }
  update(dt: number, t: number, p: DemonPose, flux: Flux | null) {
    this.show = damp(this.show, this.showGoal, 5, dt); if (Math.abs(this.show - this.showGoal) < 0.01) this.show = this.showGoal; this.g.sShow.value = this.show; this.g.sPower.value = p.power; this.obj.visible = this.show > 0.02;
    const want = Math.atan2(p.look.x - this.obj.position.x, p.look.z - this.obj.position.z), lim = Math.max(-1.15, Math.min(1.15, want > 1.9 || want < -1.9 ? Math.sign(want) * 1.15 : want)); this.yaw = damp(this.yaw, lim * (0.45 + 0.4 * p.near), 3.2, dt); this.obj.rotation.y = this.yaw;
    this.lift.position.y = (this.spec.float ?? 0) + (this.spec.float ? Math.sin(t * 1.5 + this.g.sSeed.value) * 0.05 : 0); this.rig.reset(); const a: Anim = { ...p, t, dt, b: this.rig.bones, rig: this.rig, d: this, s: Math.sin(t), c: Math.cos(t) }; this.spec.animate(a); this.obj.updateMatrixWorld(true);
    for (const e of this.built.eyes) { e.look(p.look, 0.18); e.u.eWide.value = damp(e.u.eWide.value, p.power, 9, dt); const bl = (t * 0.23 + this.g.sSeed.value) % 1; e.u.eLid.value = bl < 0.03 && p.power < 0.1 ? 1 : 0; }
    this.at.copy(this.obj.position); this.at.y += 0.9; this.at.z -= 0.75; this.glow.power = this.show * (0.8 + 0.25 * Math.sin(t * 2.7) + p.power * 7); if (flux && dt > 0 && this.show > 0.3) this.spec.ambient?.(this, flux, a);
  }
}
