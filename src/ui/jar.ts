import { fbm, noise } from './tex.ts';

const W = 100, H = 138, FW = 40, FH = 46, BODY = 'M37 26C37 36 8 40 8 62V118C8 129 15 134 26 134H74C85 134 92 129 92 118V62C92 40 63 36 63 26Z';
/** Butla z grozą: w szkle kłębi się blady, widmowy płyn. Rozjaśnia się od cudzego strachu, chlupie, gdy za coś płacisz. */
export class Jar {
  readonly cv = document.createElement('canvas'); private c = this.cv.getContext('2d')!; private fluid = document.createElement('canvas'); private f = this.fluid.getContext('2d')!; private im: ImageData; private back: HTMLCanvasElement; private front: HTMLCanvasElement; private body = new Path2D(BODY); private lvl = 0; private was = -1; private glow = 0; private slosh = 0; private t = 0; private acc = 1; private calm: boolean;
  constructor(calm: boolean) {
    this.calm = calm; this.cv.className = 'jar'; this.cv.width = W * 2; this.cv.height = H * 2; this.cv.setAttribute('aria-hidden', 'true'); this.fluid.width = FW; this.fluid.height = FH; this.im = this.f.createImageData(FW, FH);
    const layer = (draw: (c: CanvasRenderingContext2D) => void) => { const v = document.createElement('canvas'), c = v.getContext('2d')!; v.width = W * 2; v.height = H * 2; c.scale(2, 2); c.lineJoin = c.lineCap = 'round'; draw(c); return v; };
    this.back = layer(c => { const g = c.createLinearGradient(0, 30, 0, 134); g.addColorStop(0, 'rgba(26,34,34,.72)'); g.addColorStop(1, 'rgba(5,8,9,.94)'); c.fillStyle = g; c.fill(this.body); });
    this.front = layer(c => {
      c.save(); c.clip(this.body); let g = c.createLinearGradient(8, 0, 92, 0); g.addColorStop(0, 'rgba(4,7,8,.86)'); g.addColorStop(0.16, 'rgba(4,7,8,.1)'); g.addColorStop(0.8, 'rgba(4,7,8,.05)'); g.addColorStop(1, 'rgba(4,7,8,.9)'); c.fillStyle = g; c.fillRect(0, 0, W, H); g = c.createLinearGradient(0, 104, 0, 134); g.addColorStop(0, 'rgba(4,6,6,0)'); g.addColorStop(1, 'rgba(4,6,6,.75)'); c.fillStyle = g; c.fillRect(0, 100, W, 40);
      c.strokeStyle = 'rgba(222,238,230,.42)'; c.lineWidth = 3; c.stroke(new Path2D('M16 66c-1-9 4-15 12-18M15.5 74v26')); c.strokeStyle = 'rgba(222,238,230,.16)'; c.lineWidth = 5; c.stroke(new Path2D('M84 62v50')); c.restore();
      c.strokeStyle = 'rgba(176,196,186,.62)'; c.lineWidth = 1.5; c.stroke(this.body); c.strokeStyle = 'rgba(8,10,10,.8)'; c.lineWidth = 1; c.stroke(new Path2D('M40 27C40 38 11 42 11 63V117'));
      // szyjka, lakowany korek i czerwona nitka od uroku
      c.fillStyle = 'rgba(120,138,130,.5)'; c.beginPath(); c.roundRect(33, 19, 34, 8, 3); c.fill(); c.strokeStyle = 'rgba(196,212,202,.6)'; c.lineWidth = 1; c.stroke(); g = c.createLinearGradient(36, 0, 66, 0); g.addColorStop(0, '#6d1822'); g.addColorStop(0.35, '#9c2e38'); g.addColorStop(1, '#3f0d14'); c.fillStyle = g; c.beginPath(); c.moveTo(36, 20); c.lineTo(38, 5); c.quadraticCurveTo(50, 0, 62, 5); c.lineTo(64, 20); c.bezierCurveTo(63, 29, 60, 25, 59, 22); c.bezierCurveTo(56, 23, 55, 33, 51.5, 32); c.bezierCurveTo(48, 31, 50, 22, 45, 22); c.bezierCurveTo(42, 23, 41, 28, 38.5, 27); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,190,180,.35)'; c.stroke(new Path2D('M40 7c5-2 12-3 18-1'));
    });
  }
  /** v: poziom 0..1. */
  draw(dt: number, v: number) {
    if (this.was < 0) { this.was = v; this.lvl = v; } const d = v - this.was; if (d > 0.012) this.glow = Math.min(1, this.glow + d * 9); if (d < -0.02) this.slosh = Math.min(1, this.slosh - d * 5); this.was = v; this.lvl += (v - this.lvl) * Math.min(1, dt * 7); this.glow *= Math.exp(-dt * 2.2); this.slosh *= Math.exp(-dt * 1.7);
    this.acc += dt; if (this.acc < (this.calm ? 0.4 : 0.032)) return; this.t += this.calm ? 0.02 : Math.min(0.1, this.acc); this.acc = 0; const t = this.t, o = this.im.data, k = 0.5 + 0.5 * this.lvl + this.glow * 0.9, top = 34 + (1 - this.lvl) * 97;
    for (let y = 0, i = 0; y < FH; y++) for (let x = 0; x < FW; x++, i += 4) {
      const X = (x / FW) * W, Y = 34 + (y / FH) * 102, s = top + Math.sin(X * 0.09 + t * 2.1) * (0.8 + this.slosh * 5) + Math.sin(X * 0.05 - t * 5.2) * this.slosh * 5, dep = Y - s; if (dep < -14) { o[i + 3] = 0; continue; }
      const u = X * 0.034, w = Y * 0.03, a = noise(u + t * 0.16, w - t * 0.3), b = noise(u - t * 0.12 + 9, w + t * 0.2 + 4), n = fbm(u + a * 2.3, w - t * 0.24 + b * 2.1), rib = (1 - Math.abs(2 * n - 1)) ** 5, rib2 = (1 - Math.abs(2 * a - 1)) ** 7, foam = Math.exp(-Math.max(0, dep) * 0.16);
      if (dep < 0) { const m = Math.max(0, 1 + dep / 14) * rib * 0.5 * (0.4 + this.glow); o[i] = 180; o[i + 1] = 214; o[i + 2] = 208; o[i + 3] = m * 255; continue; } // opar nad lustrem
      const lum = (0.1 + n * 0.34 + rib * 0.75 + rib2 * 0.4 + foam * 0.42) * k; o[i] = 9 + 172 * lum ** 1.25; o[i + 1] = 20 + 196 * lum ** 1.02; o[i + 2] = 24 + 184 * lum; o[i + 3] = 235 * Math.min(1, 0.72 + dep * 0.1);
    }
    this.f.putImageData(this.im, 0, 0); const c = this.c; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W * 2, H * 2); c.drawImage(this.back, 0, 0); c.setTransform(2, 0, 0, 2, 0, 0); c.save(); c.clip(this.body); c.imageSmoothingQuality = 'high'; c.drawImage(this.fluid, 0, 34, W, 102); c.restore(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.front, 0, 0);
  }
}
