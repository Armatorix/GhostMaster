import { PerspectiveCamera, Vector3 } from 'three';
import { damp } from './units.ts';

export interface Pads { l: number; r: number; t: number; b: number }
/** Kamera na uwięzi: krąży wokół domu, przybliża się i sama dojeżdża do ważnych wydarzeń. */
export class Rig3 {
  readonly cam = new PerspectiveCamera(30, 1, 0.5, 260);
  yaw = 0; pitch = 0.1; dist = 30; readonly aim = new Vector3(); w = 1; h = 1;
  private yawTo = 0; private pitchTo = 0.1; private distTo = 30; private aimTo = new Vector3(); private home = { yaw: 0, pitch: 0.1, dist: 30, aim: new Vector3() }; private box = { x0: 0, x1: 1, y0: 0, y1: 1 }; private pad: Pads = { l: 0, r: 0, t: 0, b: 0 }; private push: { at: Vector3; t: number; dur: number; k: number } | null = null; private ease = 0; private off = new Vector3();
  sway = { x: 0, y: 0 }; calm = false;
  /** Ustawia widok tak, żeby pudełko (przednia ściana domu) zmieściło się między panelami. */
  fit(w: number, h: number, pad: Pads, b: { x0: number; x1: number; y0: number; y1: number }, snap = false) {
    this.w = w; this.h = h; this.pad = pad; this.box = b; this.cam.aspect = w / h; const tan = Math.tan((this.cam.fov * Math.PI) / 360), aw = Math.max(0.1, (w - pad.l - pad.r) / w), ah = Math.max(0.1, (h - pad.t - pad.b) / h);
    const dist = Math.max((b.x1 - b.x0) / (2 * tan * this.cam.aspect * aw), (b.y1 - b.y0) / (2 * tan * ah)) + 1.2; this.home = { yaw: 0, pitch: 0.1, dist, aim: new Vector3((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, -1.2) }; this.reset(snap);
  }
  reset(snap = false) { this.yawTo = this.home.yaw; this.pitchTo = this.home.pitch; this.distTo = this.home.dist; this.aimTo.copy(this.home.aim); if (snap) { this.yaw = this.yawTo; this.pitch = this.pitchTo; this.dist = this.distTo; this.aim.copy(this.aimTo); } }
  /** Wjazd na początku nocy: z daleka i z boku. */
  intro() { this.yaw = -0.55; this.pitch = 0.34; this.dist = this.home.dist * 1.75; this.aim.copy(this.home.aim).add(new Vector3(0, 3, 0)); this.ease = 2.6; }
  orbit(dx: number, dy: number) { this.yawTo = Math.max(-0.95, Math.min(0.95, this.yawTo - dx * 0.0042)); this.pitchTo = Math.max(-0.12, Math.min(0.75, this.pitchTo + dy * 0.0035)); }
  pan(dx: number, dy: number) { const k = (2 * this.dist * Math.tan((this.cam.fov * Math.PI) / 360)) / this.h; this.aimTo.x = Math.max(this.box.x0, Math.min(this.box.x1, this.aimTo.x - dx * k * Math.cos(this.yaw))); this.aimTo.y = Math.max(this.box.y0, Math.min(this.box.y1, this.aimTo.y + dy * k)); this.aim.x += (this.aimTo.x - this.aim.x) * 0.6; this.aim.y += (this.aimTo.y - this.aim.y) * 0.6; }
  zoom(px: number, py: number, k: number) { const d = Math.max(6, Math.min(this.home.dist * 1.8, this.distTo * k)), f = 1 - d / this.distTo, u = (2 * this.distTo * Math.tan((this.cam.fov * Math.PI) / 360)) / this.h, cx = this.w / 2 + (this.pad.l - this.pad.r) / 2, cy = this.h / 2 + (this.pad.t - this.pad.b) / 2; this.distTo = d; this.aimTo.x = Math.max(this.box.x0, Math.min(this.box.x1, this.aimTo.x + (px - cx) * u * f)); this.aimTo.y = Math.max(this.box.y0, Math.min(this.box.y1, this.aimTo.y - (py - cy) * u * f)); }
  /** Krótki najazd na wydarzenie (koszmar, pęknięcie talizmanu). k = o ile bliżej (0..1). */
  lunge(at: Vector3, dur = 1.4, k = 0.3) { if (!this.calm) this.push = { at: at.clone(), t: 0, dur, k }; }
  get moved() { return Math.abs(this.distTo - this.home.dist) > 0.4 || this.aimTo.distanceTo(this.home.aim) > 0.4 || Math.abs(this.yawTo) > 0.05 || Math.abs(this.pitchTo - this.home.pitch) > 0.05; }
  step(dt: number, shake: number, t: number) {
    this.ease = Math.max(0, this.ease - dt); const k = this.ease > 0 ? 1.5 : 7; this.yaw = damp(this.yaw, this.yawTo + this.sway.x * 0.045, k, dt); this.pitch = damp(this.pitch, this.pitchTo + this.sway.y * 0.02, k, dt); this.dist = damp(this.dist, this.distTo, k, dt); this.aim.x = damp(this.aim.x, this.aimTo.x, k, dt); this.aim.y = damp(this.aim.y, this.aimTo.y, k, dt); this.aim.z = this.aimTo.z;
    let d = this.dist; const a = this.off.copy(this.aim); if (this.push) { const q = this.push; q.t += dt; const u = q.t / q.dur; if (u >= 1) this.push = null; else { const e = Math.min(1, u * 5) * (1 - Math.max(0, (u - 0.45) / 0.55) ** 2) * q.k; a.lerp(q.at, e * 0.55); d *= 1 - e * 0.55; } }
    const c = this.cam, cp = Math.cos(this.pitch); c.position.set(a.x + Math.sin(this.yaw) * cp * d, a.y + Math.sin(this.pitch) * d, a.z + Math.cos(this.yaw) * cp * d); c.lookAt(a);
    if (shake > 0) { const s = shake * shake * d * 0.012; c.position.x += Math.sin(t * 71) * s; c.position.y += Math.sin(t * 83 + 1) * s; c.rotation.z += Math.sin(t * 59) * shake * shake * 0.012; }
    const p = this.pad; c.setViewOffset(this.w, this.h, -(p.l - p.r) / 2, -(p.t - p.b) / 2, this.w, this.h); c.updateMatrixWorld();
  }
}
