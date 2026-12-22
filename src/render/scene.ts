import type { DemonId, LevelDef, Pattern, RoomDef, Wall } from '../data/types.ts';
import { DEMONS } from '../data/demons.ts';
import { PROPS } from '../data/props.ts';
import { FLOOR_H, SLAB, floorY } from '../sim/nav.ts';
import type { Anchor, Person, Sim } from '../sim/sim.ts';
import { C, canvas, cut, dark, disc, grain, jit, leaf, lite, mix, paperMode, poly, rect, round, scallop, star, teeth, tulip, type Ctx } from './paper.ts';
import { DRAW } from './furniture.ts';
import { drawPerson } from './people.ts';
import { drawDemon, drawEye } from './demons.ts';
import { drawIcon } from './icons.ts';
import { Fx } from './fx.ts';

const WALL: Record<Wall, string> = {
  buraczek: '#b8395f', szafran: '#e2a049', chaber: '#5a82d4', zielen: '#389a6c', sliwka: '#7c54a6',
  mleko: '#cfd8ee', glina: '#ad7256', mur: '#7c82ac', mieta: '#74bda1', roz: '#e294ac',
};

export interface View { scale: number; x: number; y: number; w: number; h: number }

export const roomRect = (lv: LevelDef, r: RoomDef) => ({ x: r.x + 5, y: floorY(lv, r.floor) - FLOOR_H + SLAB, w: r.w - 10, h: FLOOR_H - SLAB });

function pattern(c: Ctx, p: Pattern, x: number, y: number, w: number, h: number, base: string) {
  const a = lite(base, 0.24), b = dark(base, 0.16), step = 36;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  const grid = (f: (gx: number, gy: number, i: number) => void, sx = step, sy = step) => { let i = 0; for (let gy = 0; gy * sy < h + sy; gy++) for (let gx = 0; gx * sx < w + sx; gx++) f(x + gx * sx + (gy % 2 ? sx / 2 : 0), y + 16 + gy * sy, i++); };
  switch (p) {
    case 'tulipan': grid((gx, gy) => { cut(c, a, q => tulip(q, gx, gy, 7), 0); cut(c, b, q => { leaf(q, gx, gy + 1, 11, 2.5, 0.8); leaf(q, gx, gy + 1, 11, 2.5, 2.34); }, 0); }); break;
    case 'gwiazda': grid((gx, gy, i) => cut(c, i % 2 ? a : b, q => star(q, gx, gy, i % 2 ? 9 : 5, 8), 0)); break;
    case 'zygzak': for (let gy = 0; gy * 26 < h; gy++) cut(c, gy % 2 ? a : b, q => { const yy = y + 12 + gy * 26; q.moveTo(x, yy); for (let i = 0; i * 12 <= w; i++) q.lineTo(x + i * 12, yy + (i % 2 ? 8 : 0)); for (let i = Math.floor(w / 12); i >= 0; i--) q.lineTo(x + i * 12, yy + 4 + (i % 2 ? 8 : 0)); q.closePath(); }, 0); break;
    case 'kropki': grid((gx, gy, i) => cut(c, i % 3 ? a : b, q => disc(q, gx, gy, i % 3 ? 3 : 4.6), 0), 26, 24); break;
    case 'pasiak': { const cols = [a, base, b, base, lite(base, 0.4), base, dark(base, 0.3), base]; for (let i = 0; i * 9 < w; i++) cut(c, cols[i % 8], q => rect(q, x + i * 9, y, 9.4, h, 0.2), 0); break; }
    case 'cegla': grid((gx, gy, i) => cut(c, i % 3 ? b : a, q => rect(q, gx - 16, gy - 14, 31, 12, 1), 0), 35, 16); break;
    case 'deski': for (let i = 0; i * 24 < w; i++) cut(c, i % 2 ? b : mix(base, a, 0.3), q => rect(q, x + i * 24, y, 22.6, h, 0.6), 0); break;
    case 'listek': grid((gx, gy, i) => cut(c, i % 2 ? a : b, q => { leaf(q, gx, gy, 15, 4, -0.7); leaf(q, gx, gy, 15, 4, -2.4); }, 0), 32, 28); break;
    case 'kafle': grid((gx, gy, i) => cut(c, i % 5 === 0 ? a : i % 2 ? b : mix(base, a, 0.35), q => rect(q, gx - 9.4, gy - 14, 18.6, 18.6, 0.3), 0), 20, 20); break;
    case 'brak': break;
  }
  c.restore();
}

function drawRoom(c: Ctx, lv: LevelDef, r: RoomDef) {
  const b = roomRect(lv, r), base = WALL[r.wall];
  c.fillStyle = base; c.fillRect(b.x - 6, b.y - 2, b.w + 12, b.h + 4);
  pattern(c, r.pattern, b.x - 6, b.y - 2, b.w + 12, b.h - 38, base);
  // lamperia i podłoga
  cut(c, dark(base, 0.3), q => teeth(q, b.x - 6, b.x + b.w + 6, b.y + b.h - 40, -6, 13, b.y + b.h + 2), 2);
  cut(c, dark(base, 0.52), q => rect(q, b.x - 6, b.y + b.h - 7, b.w + 12, 10, 0.4), 1.5);
  if (!r.unlit) for (const lx of lamps(r)) {
    cut(c, C.czern, q => rect(q, lx - 1, b.y, 2, 16, 0), 0);
    cut(c, C.szafran, q => { q.moveTo(lx - 17, b.y + 28); q.quadraticCurveTo(lx - 10, b.y + 12, lx, b.y + 12); q.quadraticCurveTo(lx + 10, b.y + 12, lx + 17, b.y + 28); scallop(q, lx - 17, lx + 17, b.y + 28, 7, b.y + 25); }, 2);
  }
}
const lamps = (r: RoomDef) => (r.w > 400 ? [r.x + r.w * 0.28, r.x + r.w * 0.72] : [r.x + r.w / 2]);

function drawStairs(c: Ctx, lv: LevelDef, s: LevelDef['stairs'][number]) {
  const from = lv.rooms.find(r => r.id === s.from)!;
  const y0 = floorY(lv, from.floor), y1 = y0 - FLOOR_H, n = 11, dx = (s.x1 - s.x0) / n, dy = (y1 - y0) / n;
  cut(c, C.drewnoC, q => poly(q, [s.x0 - 9, y0, s.x0 + 9, y0, s.x1 + 9, y1, s.x1 - 9, y1]), 3);
  for (let i = 1; i <= n; i++) cut(c, i % 2 ? C.szafran : lite(C.drewno, 0.3), q => rect(q, s.x0 + dx * i - 17, y0 + dy * i, 34, 5, 0.5), 2);
}

/** Budynek narysowany raz, na osobnym płótnie. */
export class Building {
  readonly lv: LevelDef;
  readonly x0: number; readonly x1: number; readonly top: number; readonly bottom: number;
  readonly roofBase: number;
  private img: HTMLCanvasElement | null = null;
  private res = 0;

  constructor(lv: LevelDef) {
    this.lv = lv;
    this.x0 = Math.min(...lv.rooms.map(r => r.x)) - 60;
    this.x1 = Math.max(...lv.rooms.map(r => r.x + r.w)) + 60;
    this.roofBase = floorY(lv, lv.floors - 1) - FLOOR_H;
    this.top = this.roofBase - (lv.roof === 'plaski' ? 74 : lv.roof === 'mlyn' ? 150 : lv.roof === 'strzecha' ? 172 : 132);
    this.bottom = floorY(lv, 0) + 34;
  }
  get w() { return this.x1 - this.x0; }
  get h() { return this.bottom - this.top; }

  span(floor: number): [number, number] {
    const rs = this.lv.rooms.filter(r => r.floor === floor);
    return [Math.min(...rs.map(r => r.x)) - 15, Math.max(...rs.map(r => r.x + r.w)) + 15];
  }

  image(res: number): HTMLCanvasElement {
    if (this.img && Math.abs(res - this.res) < 0.01) return this.img;
    res = Math.min(res, 4096 / this.w, 4096 / this.h);
    this.res = res;
    const [cv, c] = canvas(this.w * res, this.h * res);
    const at = (q: Ctx) => { q.scale(res, res); q.translate(-this.x0, -this.top); };
    at(c); paperMode(true, res);
    this.roof(c);
    for (const r of this.lv.rooms) drawRoom(c, this.lv, r);
    for (const s of this.lv.stairs) drawStairs(c, this.lv, s);
    for (const r of this.lv.rooms) for (const p of r.props) {
      const i = PROPS[p.kind];
      c.save(); c.translate(r.x + p.x, floorY(this.lv, r.floor) - i.lift - (i.lift ? 0 : 4)); DRAW[p.kind](c, i.w, i.h); c.restore();
    }
    // przednia rama z wyciętymi oknami pokoi: rzuca cień do środka jak w pudełku
    const [fr, f] = canvas(cv.width, cv.height);
    at(f); paperMode(true, res);
    const fc = this.lv.facade;
    for (let i = 0; i < this.lv.floors; i++) {
      const [a, b] = this.span(i), y = floorY(this.lv, i), under = i < this.lv.ground;
      const col = under ? '#4d3a5e' : fc;
      f.fillStyle = col; f.fillRect(a, y - FLOOR_H, b - a, FLOOR_H + SLAB);
      grain(f, a, y - FLOOR_H, b - a, FLOOR_H + SLAB, 0.8);
    }
    for (let i = 0; i < this.lv.floors; i++) {
      const [a, b] = this.span(i), y = floorY(this.lv, i);
      // gzyms: rząd wyciętych rombów na stropie
      f.fillStyle = i < this.lv.ground ? '#6b5480' : lite(fc, 0.42);
      for (let x = a + 14; x < b - 8; x += 17) { f.beginPath(); star(f, x, y - FLOOR_H + SLAB / 2, 3.8, 4, 0.5); f.fill(); }
    }
    f.globalCompositeOperation = 'destination-out'; f.fillStyle = '#000';
    for (const r of this.lv.rooms) { const q = roomRect(this.lv, r); f.beginPath(); rect(f, q.x, q.y, q.w, q.h, 0.9); f.fill(); }
    for (const r of this.lv.rooms) {
      const y = floorY(this.lv, r.floor), nx = r.x + r.w;
      if (this.lv.rooms.some(o => o.floor === r.floor && o.x === nx)) this.arch(f, nx, y, 13);
    }
    const g = this.span(this.lv.ground);
    for (const e of this.lv.exits) this.arch(f, e === 'L' ? g[0] + 7 : g[1] - 7, 0, 28);
    for (const s of this.lv.stairs) { const y = floorY(this.lv, this.lv.rooms.find(r => r.id === s.from)!.floor) - FLOOR_H; const k = s.x1 > s.x0 ? -1 : 1; f.fillRect(s.x1 - 21 + k * 7, y - 1, 42, SLAB + 2); }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.shadowColor = 'rgba(12,10,44,.7)'; c.shadowBlur = 13 * res; c.shadowOffsetY = 6 * res; c.shadowOffsetX = 2 * res; c.drawImage(fr, 0, 0); c.restore();
    // tarasy tam, gdzie wyższe piętro jest węższe
    for (let i = 0; i < this.lv.floors - 1; i++) {
      const [a, b] = this.span(i), [a2, b2] = this.span(i + 1), y = floorY(this.lv, i) - FLOOR_H;
      if (i < this.lv.ground) continue;
      if (a2 - a > 6) cut(c, dark(fc, 0.3), q => scallop(q, a - 5, a2, y + 4, 11, y - 7), 2);
      if (b - b2 > 6) cut(c, dark(fc, 0.3), q => scallop(q, b2, b + 5, y + 4, 11, y - 7), 2);
    }
    for (const e of this.lv.exits) { // daszek nad wyjściem
      const x = e === 'L' ? g[0] : g[1], d = e === 'L' ? -1 : 1;
      cut(c, C.buraczek, q => poly(q, [x - d * 4, -142, x + d * 34, -122, x + d * 34, -115, x - d * 4, -126]), 3);
    }
    paperMode(false, 1);
    this.img = cv;
    return cv;
  }

  private arch(f: Ctx, x: number, y: number, w: number) { f.beginPath(); f.moveTo(x - w / 2, y); f.lineTo(x - w / 2, y - 106); f.quadraticCurveTo(x, y - 122, x + w / 2, y - 106); f.lineTo(x + w / 2, y); f.fill(); }

  private roof(c: Ctx) {
    const [a, b] = this.span(this.lv.floors - 1), y = this.roofBase, m = (a + b) / 2, w = b - a, fc = this.lv.facade;
    const chimney = (x: number, h: number) => { cut(c, dark(fc, 0.35), q => rect(q, x - 11, y - h, 22, h, 0.6), 3); cut(c, C.mleko, q => rect(q, x - 14, y - h - 6, 28, 8, 0.4), 2); };
    switch (this.lv.roof) {
      case 'strzecha': {
        chimney(b - 90, 118);
        for (const [i, col] of [C.szafran, '#d98c35', '#c47a30'].entries()) cut(c, col, q => { const o = 30 - i * 13, h = 104 - i * 6; q.moveTo(a - o, y + 16 - i * 20); q.quadraticCurveTo(a + 34, y - h * 0.72, a + 92, y - h); q.lineTo(b - 92, y - h); q.quadraticCurveTo(b - 34, y - h * 0.72, b + o, y + 16 - i * 20); for (let k = Math.floor(w / 15); k >= 0; k--) { const x = a - o + ((w + o * 2) * k) / Math.floor(w / 15); q.lineTo(x + 7, y + 24 - i * 20); q.lineTo(x, y + 15 - i * 20); } q.closePath(); }, 4);
        cut(c, C.drewnoC, q => { for (let i = 0; i < 9; i++) { const x = a + 104 + (i * (w - 208)) / 8; poly(q, [x - 11, y - 114, x - 7, y - 116, x + 11, y - 88, x + 7, y - 86]); poly(q, [x + 11, y - 114, x + 7, y - 116, x - 11, y - 88, x - 7, y - 86]); } }, 2);
        // bocian
        c.save(); c.translate(m - 60, y - 98); cut(c, C.drewnoC, q => { for (let i = 0; i < 11; i++) leaf(q, jit(i, 22), -4, 26, 2.4, jit(i + 9, 0.5) + (i % 2 ? 0 : Math.PI)); }, 2);
        cut(c, C.buraczek, q => rect(q, -1, -26, 2.4, 20, 0), 1); cut(c, '#ffffff', q => { disc(q, 0, -32, 14, 8, -0.2); q.moveTo(8, -34); q.quadraticCurveTo(15, -44, 12, -54); q.lineTo(17, -54); q.quadraticCurveTo(20, -42, 11, -28); q.closePath(); disc(q, 15, -55, 5); }, 1.5); cut(c, C.czern, q => leaf(q, -2, -34, 20, 5, 2.9), 0); cut(c, C.buraczek, q => poly(q, [19, -57, 35, -51, 19, -53]), 1); c.restore();
        break;
      }
      case 'mansarda': case 'dachowka': {
        chimney(a + 60, 116); chimney(b - 60, 104);
        const steep = this.lv.roof === 'mansarda' ? 34 : 96, h = this.lv.roof === 'mansarda' ? 82 : 92, col = this.lv.roof === 'mansarda' ? '#3d4a94' : '#c2543a';
        cut(c, col, q => poly(q, [a - 18, y + 5, a + steep, y - h, b - steep, y - h, b + 18, y + 5]), 4);
        c.save(); c.beginPath(); poly(c, [a - 18, y + 5, a + steep, y - h, b - steep, y - h, b + 18, y + 5]); c.clip();
        for (let r = 0; r < 7; r++) cut(c, r % 2 ? lite(col, 0.14) : dark(col, 0.12), q => scallop(q, a - 40 + (r % 2) * 8, b + 40, y - h + 10 + r * 14, 16, y - h - 4 + r * 14, false), 1.2);
        c.restore();
        for (const x of w > 600 ? [m - w * 0.24, m, m + w * 0.24] : [m - w * 0.2, m + w * 0.2]) { cut(c, C.mleko, q => { q.moveTo(x - 21, y - 4); q.lineTo(x - 21, y - 40); q.lineTo(x, y - 64); q.lineTo(x + 21, y - 40); q.lineTo(x + 21, y - 4); q.closePath(); }, 3); cut(c, C.noc, q => { q.moveTo(x - 11, y - 8); q.lineTo(x - 11, y - 32); q.arc(x, y - 32, 11, Math.PI, 0); q.lineTo(x + 11, y - 8); q.closePath(); }, 0); cut(c, C.miod, q => star(q, x, y - 24, 5, 8), 0); }
        cut(c, C.szafran, q => scallop(q, a + steep - 6, b - steep + 6, y - h - 5, 13, y - h + 3, true), 2);
        break;
      }
      case 'willa': {
        cut(c, '#5b3f8c', q => poly(q, [a - 26, y + 6, a + 66, y - 62, b - 66, y - 62, b + 26, y + 6]), 4);
        cut(c, lite('#5b3f8c', 0.2), q => { for (let i = 0; i < 26; i++) poly(q, [a + 10 + i * (w - 20) / 26, y - 2, a + 18 + i * (w - 20) / 26, y - 12, a + 26 + i * (w - 20) / 26, y - 2]); }, 1);
        cut(c, C.buraczek, q => round(q, m - 150, y - 112, 300, 62, 12), 4); cut(c, C.miod, q => { for (let i = 0; i < 24; i++) { disc(q, m - 140 + i * 12.2, y - 105, 2.6); disc(q, m - 140 + i * 12.2, y - 57, 2.6); } }, 1);
        this.sign(c, 'Arkadia', m, y - 68, 48); break;
      }
      case 'mlyn': {
        cut(c, '#4a3a7a', q => { q.moveTo(a - 20, y + 5); q.quadraticCurveTo(a + 60, y - 72, m, y - 118); q.quadraticCurveTo(b - 60, y - 72, b + 20, y + 5); q.closePath(); }, 4);
        cut(c, '#6a58a0', q => { for (let r = 0; r < 5; r++) for (let i = -r - 1; i <= r + 1; i++) star(q, m + i * 34, y - 88 + r * 19, 5, 4); }, 1); break;
      }
      case 'plaski': {
        cut(c, dark(fc, 0.3), q => rect(q, a - 9, y - 16, w + 18, 22, 0.5), 3);
        cut(c, C.mur, q => { rect(q, a + 34, y - 46, 48, 30, 0.5); rect(q, a + 96, y - 38, 34, 22, 0.5); }, 3); cut(c, C.czern, q => { star(q, a + 58, y - 31, 11, 6, 0.4); star(q, a + 113, y - 27, 8, 6, 0.4); }, 0);
        cut(c, C.zielen, q => { for (let i = 0; i < 3; i++) poly(q, [b - 54 + i * 7 - 22 + i * 4, y - 20 - i * 17, b - 47, y - 48 - i * 13, b - 40 + 22 - i * 7 - i * 4, y - 20 - i * 17]); }, 2);
        this.sign(c, 'Nowy Las', m + 20, y - 20, 50); break;
      }
    }
  }
  private sign(c: Ctx, s: string, x: number, y: number, px: number) { c.save(); c.font = `800 ${px}px "Grenze Gotisch", serif`; c.textAlign = 'center'; c.shadowColor = 'rgba(12,10,44,.6)'; c.shadowBlur = 5; c.shadowOffsetY = 4; c.fillStyle = C.mleko; c.fillText(s, x, y); c.restore(); }
}

// ------------------------------------------------------------------ niebo

const SKY: [number, string, string][] = [[0, '#33348a', '#b0628f'], [1.4, '#20276a', '#4c4a9a'], [4, '#191e52', '#33408c'], [6.4, '#262f78', '#7d5b9f'], [7.4, '#5a5fae', '#ef8f86'], [8, '#8fa3dc', '#ffc67d']];

export class Sky {
  private hills: HTMLCanvasElement | null = null;
  private key = '';
  private stars = Array.from({ length: 90 }, (_, i) => ({ x: Math.abs(jit(i + 1, 1)), y: Math.abs(jit(i + 200, 1)), s: 1.4 + Math.abs(jit(i + 400, 2.4)), p: jit(i, 3) }));
  lid = 0; private blink = 4;

  step(dt: number) { this.blink -= dt; if (this.blink < 0) this.blink = 4 + Math.random() * 6; const goal = this.blink < 0.16 ? 1 : 0.06; this.lid += (goal - this.lid) * Math.min(1, dt * 22); }

  eyeAt(w: number, h: number, clock: number) { const p = Math.min(1, clock / 8); return { x: w * (0.07 + 0.86 * p), y: Math.max(86, h * 0.12) + (p - 0.5) ** 2 * h * 0.5 }; }

  draw(c: Ctx, w: number, h: number, clock: number, horizon: number, t: number, ptr: { x: number; y: number }, eye: { x: number; y: number; r: number } | null) {
    let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] < clock) i++;
    const [t0, a0, b0] = SKY[i], [t1, a1, b1] = SKY[i + 1], k = Math.max(0, Math.min(1, (clock - t0) / (t1 - t0)));
    const g = c.createLinearGradient(0, 0, 0, Math.max(120, horizon)); g.addColorStop(0, mix(a0, a1, k)); g.addColorStop(1, mix(b0, b1, k));
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const vis = Math.max(0, Math.min(1, clock * 0.8 + 0.35, (7.6 - clock) * 0.9));
    if (vis > 0) { c.fillStyle = C.miod; for (const s of this.stars) { c.globalAlpha = vis * (0.55 + 0.4 * Math.sin(t * 1.3 + s.p * 3)); c.beginPath(); star(c, s.x * w, s.y * horizon * 0.85, s.s * 1.7, 4, 0.35); c.fill(); } c.globalAlpha = 1; }
    if (eye) { c.save(); c.translate(eye.x, eye.y); drawEye(c, eye.r, { x: ptr.x - eye.x, y: ptr.y - eye.y }, this.lid, t); c.restore(); }
    const key = `${w | 0}:${h | 0}:${Math.round(horizon / 8)}`;
    if (key !== this.key) { this.key = key; this.hills = this.makeHills(w, h, Math.round(horizon / 8) * 8); }
    c.drawImage(this.hills!, 0, 0, w, h);
    if (clock > 6.6) { c.save(); c.globalCompositeOperation = 'soft-light'; c.globalAlpha = Math.min(0.7, (clock - 6.6) * 0.5); c.fillStyle = '#ffb27a'; c.fillRect(0, 0, w, h); c.restore(); }
  }

  private makeHills(w: number, h: number, hz: number) {
    const d = Math.min(2, window.devicePixelRatio || 1); const [cv, c] = canvas(w * d, h * d); c.scale(d, d); paperMode(true, d);
    const u = Math.max(0.6, Math.min(1.3, h / 850));
    const layers: [string, number, number, number][] = [['#3f4797', 190, 52, 1], ['#2f5a86', 122, 40, 2], ['#1f5f62', 62, 28, 3]];
    for (const [col, up, amp, s] of layers) {
      const y = (x: number) => hz - up * u - Math.sin(x * 0.0042 * s + s * 2) * amp * u - Math.sin(x * 0.011 + s * 5) * amp * 0.35 * u;
      if (s > 1) for (let i = 0, x = 10; x < w; i++, x += (38 + Math.abs(jit(i + s * 50, 60))) * u) { if (Math.abs(jit(i * 3 + s, 1)) < 0.35) continue; const th = (46 + Math.abs(jit(i + s * 9, 44))) * u; const ty = y(x) + 8; const pine = (i + s) % 3 !== 0;
        cut(c, dark(col, 0.18 + (i % 3) * 0.05), q => { if (pine) for (let r = 0; r < 3; r++) poly(q, [x - th * (0.17 + r * 0.06), ty - th * (0.66 - r * 0.27), x, ty - th * (1.1 - r * 0.24), x + th * (0.17 + r * 0.06), ty - th * (0.66 - r * 0.27)]); else { for (let l = 0; l < 7; l++) leaf(q, x, ty - th * 0.36, th * 0.6, th * 0.13, -1.57 + (l - 3) * 0.48); } rect(q, x - 1.8 * u, ty - th * 0.4, 3.6 * u, th * 0.4, 0); }, 2); }
      cut(c, col, q => { q.moveTo(-20, h); for (let x = -20; x <= w + 20; x += 14) q.lineTo(x, y(x)); q.lineTo(w + 20, h); q.closePath(); }, 7);
    }
    grain(c, 0, hz - 260 * u, w, h, 0.45); paperMode(false, 1); return cv;
  }
}

// ------------------------------------------------------------------ scena

export interface Hover { seal?: boolean; anchor?: Anchor; person?: string; room?: string; demon?: DemonId }
export interface SceneUi { selected: DemonId | null; hover: Hover; preview: { rooms: string[] } | null; time: number; ptr: { x: number; y: number }; calm: boolean }
interface Bubble { person: string; text: string; t: number }

export class Scene {
  readonly b: Building; readonly fx: Fx; readonly sky: Sky; readonly sim: Sim;
  view: View = { scale: 1, x: 0, y: 0, w: 1, h: 1 };
  private light = new Map<string, number>();
  private flick = new Map<string, number>();
  private walk = new Map<string, number>();
  private power = new Map<DemonId, number>();
  private pops = new Map<DemonId, number>();
  private bubbles: Bubble[] = [];
  private taken: { x: number; y: number; w: number }[] = [];
  private paws: { person: string; t: number; col: string }[] = [];
  private freed = 0;
  private glow: HTMLCanvasElement;
  private dpr = 1;

  constructor(sim: Sim, sky: Sky, calm: boolean) {
    this.sim = sim; this.sky = sky; this.b = new Building(sim.level); this.fx = new Fx(calm);
    for (const r of sim.rooms.values()) this.light.set(r.def.id, r.light ? 1 : 0);
    const [g, c] = canvas(256, 256); const gr = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,214,130,.95)'); gr.addColorStop(0.35, 'rgba(255,186,92,.42)'); gr.addColorStop(1, 'rgba(255,160,70,0)'); c.fillStyle = gr; c.fillRect(0, 0, 256, 256); this.glow = g;
  }

  /** Dopasowuje budynek do wolnego miejsca między panelami. */
  fit(w: number, h: number, dpr: number, pad: { l: number; r: number; t: number; b: number }) {
    this.dpr = dpr;
    const aw = w - pad.l - pad.r, ah = h - pad.t - pad.b;
    const s = Math.max(0.12, Math.min(aw / this.b.w, ah / this.b.h));
    this.view = { scale: s, w, h, x: pad.l + (aw - this.b.w * s) / 2 - this.b.x0 * s, y: pad.t + (ah - this.b.h * s) / 2 - this.b.top * s };
  }
  /** Nie pozwala wywieźć domu poza ekran. */
  keep(top: number, bottom: number) {
    const v = this.view, s = v.scale, m = 130, cl = (x: number, a: number, b: number) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), x));
    v.x = cl(v.x, m - this.b.x1 * s, v.w - m - this.b.x0 * s); v.y = cl(v.y, top + m - this.b.bottom * s, bottom - m - this.b.top * s);
  }
  toWorld(px: number, py: number) { return { x: (px - this.view.x) / this.view.scale, y: (py - this.view.y) / this.view.scale }; }
  toScreen(x: number, y: number) { return { x: x * this.view.scale + this.view.x, y: y * this.view.scale + this.view.y }; }

  say(person: string, text: string) { this.bubbles = this.bubbles.filter(b => b.person !== person); this.bubbles.push({ person, text, t: 0 }); }
  surge(id: DemonId) { this.power.set(id, 1); }
  pop(id: DemonId) { this.pops.set(id, 0); }
  flicker(room: string, sec = 1.4) { this.flick.set(room, sec); }
  paw(person: string, col: string) { this.paws.push({ person, t: 0, col }); }
  sealFreed() { this.freed = 0.001; const s = this.sealPos(); this.fx.confetti(s.x, s.y); }
  sealPos() { const s = this.sim.level.seal, r = this.sim.nav.rooms.get(s.room)!; return { x: r.x + s.x, y: floorY(this.sim.level, r.floor) - 118 }; }
  roomBox(id: string) { return roomRect(this.sim.level, this.sim.nav.rooms.get(id)!); }

  pick(px: number, py: number, selected: DemonId | null): Hover {
    const p = this.toWorld(px, py), out: Hover = {};
    const tol = Math.max(0, 14 / this.view.scale - 12);
    for (const r of this.sim.level.rooms) { const b = this.roomBox(r.id); if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y - SLAB && p.y <= b.y + b.h) out.room = r.id; }
    let best = 1e9;
    for (const m of this.sim.people) if (m.mood !== 'gone') { const d = Math.abs(p.x - m.x); if (d < 20 + tol && p.y > m.y - 104 && p.y < m.y + 6 && d < best) { best = d; out.person = m.def.id; } }
    const seal = this.sealPos(); if (!this.sim.sealBroken && Math.hypot(p.x - seal.x, p.y - seal.y) < 26 + tol) out.seal = true;
    // znaczek siedliska wygrywa z człowiekiem, a człowiek z meblem za jego plecami
    const mark = Math.max(1, 0.72 / this.view.scale) * 22;
    const onMark = !!selected && this.sim.anchors.some(a => this.sim.canInhabit(selected, a) && Math.hypot(p.x - a.x, p.y - (a.y - a.h - 20)) < mark);
    if (selected && (onMark || !out.person)) { let bd = 1e9; for (const a of this.sim.anchors) if (this.sim.canInhabit(selected, a)) { const m = Math.hypot(p.x - a.x, p.y - (a.y - a.h - 20)), d = m < mark ? m - 1000 : onMark ? 1e9 : Math.hypot(p.x - a.x, (p.y - (a.y - a.h / 2)) * 0.8); if (d < Math.max(a.w / 2 + 14, 40) + tol && d < bd) { bd = d; out.anchor = a; } } }
    if (!out.anchor) for (const d of this.sim.demons) if (d.anchor && Math.abs(p.x - d.anchor.x) < 34 && p.y < d.anchor.y + 6 && p.y > d.anchor.y - 118 && !out.person) out.demon = d.id;
    return out;
  }

  step(dt: number, gameDt: number) {
    this.sky.step(dt); this.fx.step(gameDt);
    for (const r of this.sim.rooms.values()) { const v = this.light.get(r.def.id)!, goal = r.light ? 1 : 0; this.light.set(r.def.id, v + (goal - v) * Math.min(1, dt * 9)); }
    for (const [k, v] of this.flick) v - gameDt <= 0 ? this.flick.delete(k) : this.flick.set(k, v - gameDt);
    for (const p of this.sim.people) this.walk.set(p.def.id, (this.walk.get(p.def.id) ?? 0) + (p.moving ? gameDt * (p.mood === 'panic' || p.running ? 15 : 8) : 0));
    for (const [k, v] of this.power) this.power.set(k, Math.max(0, v - gameDt * 0.85));
    for (const [k, v] of this.pops) this.pops.set(k, Math.min(1, v + dt * 3.4));
    for (const b of this.bubbles) b.t += gameDt; this.bubbles = this.bubbles.filter(b => b.t < 2.7);
    for (const b of this.paws) b.t += gameDt * 1.1; this.paws = this.paws.filter(b => b.t < 1);
    if (this.freed) this.freed += dt;
  }

  draw(c: Ctx, ui: SceneUi) {
    const v = this.view, sim = this.sim, lv = sim.level, t = ui.time, gy = v.y;
    paperMode(false, 1);
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const e = this.sky.eyeAt(v.w, v.h, sim.clock);
    this.sky.draw(c, v.w, v.h, sim.clock, Math.max(200, Math.min(v.h, gy)), t, ui.ptr, { ...e, r: Math.max(24, Math.min(40, v.h * 0.047)) });
    c.save();
    if (this.fx.shake > 0) c.translate((Math.random() - 0.5) * this.fx.shake, (Math.random() - 0.5) * this.fx.shake * 0.7);
    c.translate(v.x, v.y); c.scale(v.scale, v.scale);
    // ziemia
    const far = 4000;
    cut(c, '#3b2c52', q => { q.moveTo(-far, 2); q.lineTo(far, 2); q.lineTo(far, far); q.lineTo(-far, far); q.closePath(); }, 0);
    for (let i = 0; i < 4; i++) cut(c, ['#4a3562', '#42305a', '#3a2a50', '#322447'][i], q => { const y = 26 + i * 58; q.moveTo(-1400, far); for (let x = -1400; x <= 2600; x += 50) q.lineTo(x, y + Math.sin(x * 0.009 + i * 2) * 9); q.lineTo(2600, far); q.closePath(); }, 0);
    if (lv.roof === 'mlyn') this.sails(c, t);
    c.drawImage(this.b.image(this.imageRes()), this.b.x0, this.b.top, this.b.w, this.b.h);

    // ludzie w środku, a na nich światło
    const inside = sim.people.filter(p => p.mood !== 'gone' && !p.outside);
    this.demons(c, t, ui, false);
    for (const p of inside.sort((a, b) => a.y - b.y || (a.def.id < b.def.id ? -1 : 1))) this.person(c, p, t);
    for (const p of this.paws) { const m = sim.person(p.person); if (m.mood !== 'gone') Fx.paw(c, m.x + 6 * m.dir, m.y, p.t, p.col); }
    for (const r of lv.rooms) {
      const b = this.roomBox(r.id), f = this.flick.get(r.id);
      let l = this.light.get(r.id)!; if (f) l *= Math.sin(t * 34) > 0 || Math.sin(t * 13) > 0.6 ? 1 : 0.1;
      c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = mix('#48509c', '#ffeed4', l); c.fillRect(b.x - 5, b.y, b.w + 10, b.h); c.restore();
      if (l > 0.03) { c.save(); c.beginPath(); c.rect(b.x - 5, b.y, b.w + 10, b.h); c.clip(); c.globalCompositeOperation = 'screen'; c.globalAlpha = l * 0.5; for (const x of lamps(r)) if (!r.unlit) c.drawImage(this.glow, x - 160, b.y - 118, 320, 300); c.restore(); }
    }
    this.seal(c, t);
    this.demons(c, t, ui, true);
    this.fx.draw(c);
    for (const r of sim.rooms.values()) if (sim.t < r.lockUntil) this.bars(c, r.def, t);
    for (const p of sim.people) if (p.outside && p.mood !== 'gone') this.person(c, p, t);
    // trawa przed domem
    cut(c, '#1c6b52', q => { q.moveTo(-1400, 12); for (let i = 0; i < 270; i++) { const x = -1400 + i * 15; if (lv.ground > 0 && x > this.b.x0 + 44 && x < this.b.x1 - 58) { q.lineTo(x, 12); continue; } q.lineTo(x + 4, -7 - Math.abs(jit(i, 9))); q.lineTo(x + 9, 1); } q.lineTo(2650, 14); q.closePath(); }, 1.5);
    if (ui.preview) for (const r of ui.preview.rooms) { const b = this.roomBox(r); c.save(); c.strokeStyle = C.miod; c.lineWidth = 4; c.setLineDash([12, 8]); c.lineDashOffset = -t * 26; c.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4); c.fillStyle = 'rgba(255,210,122,.1)'; c.fillRect(b.x, b.y, b.w, b.h); c.restore(); }
    this.anchors(c, t, ui);
    for (const p of sim.people) if (p.mood !== 'gone') this.meters(c, p, t);
    c.restore();
    this.taken = [];
    for (const b of this.bubbles) this.bubble(c, b);
  }

  private imageRes() { return Math.round(Math.min(2.6, this.view.scale * this.dpr * 1.05) * 8) / 8; }

  private person(c: Ctx, p: Person, t: number) {
    const scare = p.mood === 'panic' ? 3 : p.fear > 55 || p.mood === 'startled' || p.mood === 'flee' ? 2 : p.unease > 45 || p.fear > 22 ? 1 : 0;
    c.save(); c.translate(p.x, p.y);
    if (p.def.id === this.sim.focus) { c.save(); c.scale(1, 0.32); c.strokeStyle = C.miod; c.lineWidth = 5; c.setLineDash([11, 7]); c.lineDashOffset = -t * 24; c.beginPath(); c.arc(0, 0, 27, 0, 6.3); c.stroke(); c.restore(); }
    drawPerson(c, p.def.look, { walk: this.walk.get(p.def.id) ?? 0, moving: p.moving, running: p.running || p.mood === 'panic', dir: p.dir, scare, sleep: p.mood === 'sleep' && !p.moving, ritual: p.mood === 'ritual', search: p.mood === 'search', t: t + p.def.id.length });
    c.restore();
  }

  private meters(c: Ctx, p: Person, t: number) {
    if (p.outside) return;
    const y = p.y - (p.mood === 'sleep' && !p.moving ? 72 : 118), w = 34;
    if (p.mood === 'sleep' && !p.moving) { c.save(); c.fillStyle = C.mleko; c.font = '800 17px "Grenze Gotisch", serif'; for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; c.globalAlpha = Math.sin(k * 3.14); c.fillText('z', p.x + 8 + i * 5 + k * 8, y - k * 26); } c.restore(); }
    if (p.fear < 2 && p.unease < 4 && p.def.id !== this.sim.focus) return;
    if (p.mood === 'panic') return;
    cut(c, 'rgba(21,24,63,.88)', q => round(q, p.x - w / 2 - 3, y - 3, w + 6, 14, 4), 0);
    cut(c, '#a998ee', q => rect(q, p.x - w / 2, y, w * (p.unease / 100), 3, 0), 0);
    cut(c, p.fear > 70 && Math.sin(t * 12) > 0 ? '#ff7d8f' : '#ee4562', q => rect(q, p.x - w / 2, y + 4.4, w * Math.min(1, p.fear / 100), 4.4, 0), 0);
    if (p.mood === 'ritual') { const k = p.ritual / 6.5; c.save(); c.strokeStyle = C.miod; c.lineWidth = 5; c.beginPath(); c.arc(p.x, y - 20, 12, -1.57, -1.57 + k * 6.28); c.stroke(); c.restore(); }
  }

  /** Bezczynne demony stoją za ludźmi, straszące wychodzą przed nich. */
  private demons(c: Ctx, t: number, ui: SceneUi, front: boolean) {
    for (const d of this.sim.demons) {
      if (!d.anchor) continue;
      const pw = this.power.get(d.id) ?? 0, pop = this.pops.get(d.id) ?? 1, a = d.anchor;
      if (pw > 0.02 !== front) continue;
      const back = 1 + 2.2 * (pop - 1) ** 3 + 1.2 * (pop - 1) ** 2;
      const s = 0.82 * back * (1 + Math.sin(Math.min(1, pw) * 3.14) * 0.32);
      c.save(); c.translate(a.x + (a.w > 60 ? a.w * 0.24 : 0), Math.min(a.y, floorY(this.sim.level, this.sim.nav.rooms.get(a.room)!.floor)) - 3); c.globalAlpha = front ? Math.min(1, 0.8 + pw * 0.4) : 0.9;
      if (ui.selected === d.id) { c.save(); c.globalAlpha = 0.85; c.scale(1, 0.3); cut(c, DEMONS[d.id].color, q => star(q, 0, 0, 46, 16, 0.78, t * 0.5), 0); c.restore(); }
      c.scale(s, s); drawDemon(c, d.id, t, Math.sin(Math.min(1, pw) * 3.14)); c.restore();
    }
  }

  private anchors(c: Ctx, t: number, ui: SceneUi) {
    if (!ui.selected) return;
    const d = this.sim.demon(ui.selected); if (this.sim.t < d.bannedUntil) return;
    for (const a of this.sim.anchors) {
      if (!this.sim.canInhabit(ui.selected, a) || d.anchor?.id === a.id) continue;
      const hot = ui.hover.anchor?.id === a.id, y = a.y - a.h - 20 - Math.sin(t * 3 + a.x) * 3, k = (hot ? 1.3 : 1) * Math.max(1, 0.72 / this.view.scale), wait = d.moveCd > 0;
      c.save(); c.globalAlpha = wait ? 0.45 : 1; c.translate(a.x, y); c.scale(k, k);
      cut(c, hot ? C.miod : C.mleko, q => star(q, 0, 0, 20, 12, 0.84, t * 0.4), 2.5); drawIcon(c, a.type, 0.92); c.restore();
    }
  }

  private seal(c: Ctx, t: number) {
    const s = this.sim.level.seal, p = this.sealPos(), k = this.sim.seal / s.need;
    if (this.sim.sealBroken) {
      if (this.freed && this.freed < 3.2) { const q = this.freed / 3.2; c.save(); c.translate(p.x + Math.sin(q * 9) * 24, p.y + 60 - q * 420); c.globalAlpha = Math.min(1, (1 - q) * 2.4); c.scale(0.9 + q * 0.5, 0.9 + q * 0.5); if (s.demon !== 'bebok') drawDemon(c, s.demon, t, 0.7); c.restore(); }
      return;
    }
    const jolt = k > 0 ? Math.sin(t * 30) * k * 1.3 : 0;
    c.save(); c.translate(p.x + jolt, p.y); c.rotate(Math.sin(t * 1.6) * (0.04 + k * 0.08));
    c.save(); c.globalAlpha = 0.24 + Math.sin(t * 2.4) * 0.1 + k * 0.3; c.globalCompositeOperation = 'screen'; c.drawImage(this.glow, -62, -62, 124, 124); c.restore();
    cut(c, C.buraczek, q => { poly(q, [-9, 10, -2, 10, -5, 44, -10, 37, -14, 43]); poly(q, [9, 10, 2, 10, 5, 44, 10, 37, 14, 43]); }, 1.6);
    cut(c, C.miod, q => star(q, 0, 0, 23, 16, 0.76), 2); cut(c, C.buraczek, q => star(q, 0, 0, 16, 8, 0.55), 0.8); cut(c, C.mleko, q => star(q, 0, 0, 8, 8, 0.5), 0);
    c.strokeStyle = C.czern; c.lineWidth = 2.2; c.lineCap = 'round';
    const cr = [[-2, 0, -17, -11], [2, 1, 16, -13], [0, 3, 4, 20], [-1, 0, -13, 14], [2, -1, 4, -20], [2, 2, 18, 8]];
    c.beginPath(); cr.forEach((q, i) => { const g = Math.max(0, Math.min(1, k * 6 - i)); if (g > 0) { c.moveTo(q[0], q[1]); c.lineTo(q[0] + (q[2] - q[0]) * g * 0.5 + 2, q[1] + (q[3] - q[1]) * g * 0.5 - 2); c.lineTo(q[0] + (q[2] - q[0]) * g, q[1] + (q[3] - q[1]) * g); } }); c.stroke();
    c.restore();
  }

  private bars(c: Ctx, r: RoomDef, t: number) { const b = roomRect(this.sim.level, r); for (const x of [b.x + 1, b.x + b.w - 1]) { c.save(); c.translate(x + Math.sin(t * 24) * 0.7, b.y + b.h - 56); cut(c, C.zelazo, q => { rect(q, -13, -9, 26, 21, 0.4); q.moveTo(-9, -8); q.arc(0, -10, 9, Math.PI, 0); q.lineTo(5, -8); q.arc(0, -10, 5, 0, Math.PI, true); q.closePath(); }, 2); cut(c, C.miod, q => { disc(q, 0, -1, 3); rect(q, -1.3, -1, 2.6, 8, 0); }, 0); c.restore(); } }

  private sails(c: Ctx, t: number) { const [a, b] = this.b.span(this.sim.level.floors - 1); c.save(); c.translate((a + b) / 2, this.b.roofBase - 66); c.rotate(t * 0.16); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); cut(c, C.drewnoC, q => rect(q, -3, -190, 6, 190, 0), 2); cut(c, C.mleko, q => { for (let r = 0; r < 6; r++) rect(q, 3, -186 + r * 25, 36, 20, 0.5); }, 2); } c.restore(); }

  private bubble(c: Ctx, b: Bubble) {
    const p = this.sim.person(b.person); if (p.mood === 'gone') return;
    const s = this.toScreen(p.x, p.y - (p.outside ? 104 : 124)), k = Math.min(1, b.t * 9) * Math.min(1, (2.7 - b.t) * 5);
    c.save(); c.font = '500 16px "Alegreya Sans", sans-serif'; const w = c.measureText(b.text).width + 22, h = 28;
    const x = Math.max(8 + w / 2, Math.min(this.view.w - 8 - w / 2, s.x)), hi = Math.max(h + 12, s.y); let y = hi;
    for (let i = 0; i < 4; i++) { const o = this.taken.find(q => Math.abs(q.x - x) < (q.w + w) / 2 && Math.abs(q.y - y) < h + 4); if (!o) break; y = o.y - h - 6; }
    this.taken.push({ x, y, w });
    c.translate(x, y); c.scale(k, k); const tip = Math.max(-w / 2 + 12, Math.min(w / 2 - 12, s.x - x));
    cut(c, p.mood === 'panic' ? C.buraczek : '#f7f9ff', q => { rect(q, -w / 2, -h - 7, w, h, 1.4); poly(q, [tip - 6, -8.5, tip + 6, -8.5, tip, 2]); }, 2.4);
    c.fillStyle = p.mood === 'panic' ? '#ffffff' : C.czern; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(b.text, 0, -h / 2 - 6.5); c.restore();
  }
}
