import type { FxId } from '../data/types.ts';
import { C, cut, disc, leaf, poly, rect, star, round, type Ctx } from './paper.ts';

type Bit = 'drop' | 'feather' | 'plate' | 'spark' | 'star' | 'note' | 'bat' | 'sock' | 'leaf' | 'foot' | 'dust' | 'flake' | 'heart' | 'chair' | 'eye' | 'moth' | 'bolt';

interface Particle { kind: Bit; x: number; y: number; vx: number; vy: number; g: number; rot: number; vr: number; life: number; max: number; size: number; color: string; floor: number; sway: number }

interface Recipe {
  bit: Bit; n: number; colors: string[]; size: number;
  mode: 'burst' | 'rain' | 'rise' | 'cross' | 'orbit' | 'walk';
  flash?: string; shake?: number; life?: number;
  special?: 'flood' | 'fog' | 'hand' | 'ring' | 'zzz' | 'face' | 'lines';
}

const R: Record<FxId, Recipe> = {
  giggle: { bit: 'note', n: 7, colors: [C.miod, C.roz], size: 9, mode: 'rise', special: 'ring' },
  grab: { bit: 'dust', n: 8, colors: [C.sliwka, C.roz], size: 5, mode: 'burst', special: 'hand' },
  sack: { bit: 'sock', n: 7, colors: [C.szafran, C.chaber, C.buraczek], size: 9, mode: 'burst' },
  boo: { bit: 'star', n: 16, colors: [C.miod, C.sliwka, C.buraczek], size: 10, mode: 'burst', flash: C.sliwka, shake: 7, special: 'ring' },
  drip: { bit: 'drop', n: 12, colors: [C.chaber, C.niebo], size: 6, mode: 'rain' },
  steps: { bit: 'foot', n: 9, colors: [C.niebo], size: 8, mode: 'walk', life: 3 },
  hand: { bit: 'drop', n: 14, colors: [C.chaber, C.mieta], size: 7, mode: 'burst', special: 'hand' },
  flood: { bit: 'drop', n: 30, colors: [C.chaber, C.niebo], size: 8, mode: 'rain', special: 'flood', shake: 4 },
  flicker: { bit: 'spark', n: 6, colors: [C.miod], size: 6, mode: 'burst', flash: C.miod },
  wisp: { bit: 'spark', n: 14, colors: [C.miod, C.szafran], size: 7, mode: 'cross', life: 2.6 },
  spark: { bit: 'bolt', n: 14, colors: [C.miod, '#ffffff'], size: 10, mode: 'burst', flash: '#ffffff', shake: 3 },
  blackout: { bit: 'spark', n: 20, colors: [C.miod], size: 7, mode: 'burst', flash: '#ffffff', shake: 5 },
  scratch: { bit: 'dust', n: 9, colors: [C.glina, C.szafran], size: 5, mode: 'burst', special: 'lines' },
  plates: { bit: 'plate', n: 13, colors: [C.mleko, C.niebo, C.miod], size: 11, mode: 'burst', shake: 3 },
  shift: { bit: 'chair', n: 6, colors: [C.drewno, C.buraczek], size: 15, mode: 'cross', shake: 5 },
  feathers: { bit: 'feather', n: 46, colors: [C.mleko, C.buraczek, C.szafran], size: 13, mode: 'orbit', shake: 3, life: 3.4 },
  heavy: { bit: 'dust', n: 14, colors: [C.sliwka, C.granat], size: 9, mode: 'rain', flash: C.granat, life: 2.4 },
  dream: { bit: 'eye', n: 8, colors: [C.niebo, C.mleko], size: 9, mode: 'rise', special: 'ring' },
  face: { bit: 'star', n: 6, colors: [C.niebo], size: 7, mode: 'burst', special: 'face' },
  nightmare: { bit: 'moth', n: 22, colors: [C.sliwka, '#9c8be0', C.noc], size: 13, mode: 'orbit', flash: C.sliwka, shake: 5, special: 'face' },
  voice: { bit: 'note', n: 9, colors: [C.buraczek, C.roz], size: 10, mode: 'rise', special: 'ring' },
  lullaby: { bit: 'note', n: 12, colors: [C.mieta, C.roz], size: 10, mode: 'rise', life: 3 },
  swap: { bit: 'leaf', n: 18, colors: [C.zielen, C.mieta], size: 11, mode: 'orbit', flash: C.zielen },
  shriek: { bit: 'star', n: 14, colors: [C.buraczek, C.roz], size: 9, mode: 'burst', flash: C.buraczek, shake: 8, special: 'ring' },
  knock: { bit: 'dust', n: 8, colors: [C.glina, C.mur], size: 6, mode: 'rain', special: 'ring', shake: 2 },
  slam: { bit: 'dust', n: 12, colors: [C.mur, C.glina], size: 7, mode: 'burst', shake: 6 },
  cold: { bit: 'flake', n: 22, colors: ['#ffffff', C.niebo], size: 8, mode: 'rain', flash: C.niebo, life: 3 },
  quake: { bit: 'dust', n: 34, colors: [C.glina, C.mur, C.drewno], size: 9, mode: 'rain', shake: 14 },
  draft: { bit: 'leaf', n: 16, colors: [C.mieta, C.szafran], size: 10, mode: 'cross' },
  thunder: { bit: 'bolt', n: 9, colors: [C.miod, '#ffffff'], size: 18, mode: 'burst', flash: '#ffffff', shake: 7 },
  fog: { bit: 'dust', n: 6, colors: [C.niebo], size: 8, mode: 'rise', special: 'fog', life: 3 },
  storm: { bit: 'drop', n: 36, colors: [C.niebo, C.chaber], size: 8, mode: 'rain', flash: '#ffffff', shake: 9 },
  wings: { bit: 'feather', n: 10, colors: [C.noc, C.mleko], size: 12, mode: 'cross' },
  screech: { bit: 'feather', n: 14, colors: [C.mleko, C.noc], size: 11, mode: 'burst', flash: C.mleko, shake: 5, special: 'ring' },
  shadow: { bit: 'bat', n: 9, colors: [C.noc, C.granat], size: 12, mode: 'orbit', flash: C.noc },
  soul: { bit: 'heart', n: 20, colors: [C.buraczek, C.wino, C.mleko], size: 12, mode: 'orbit', flash: C.wino, shake: 11, special: 'ring' },
};

interface Area { x: number; y: number; w: number; h: number; flash?: string; t: number; max: number; special?: Recipe['special']; sx: number; sy: number }

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function bit(c: Ctx, p: Particle) {
  const s = p.size, k = p.life / p.max;
  c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = Math.min(1, k * 2.4);
  cut(c, p.color, q => {
    switch (p.kind) {
      case 'drop': q.moveTo(0, -s); q.quadraticCurveTo(s * 0.7, s * 0.2, 0, s * 0.6); q.quadraticCurveTo(-s * 0.7, s * 0.2, 0, -s); break;
      case 'feather': leaf(q, -s, 0, s * 2, s * 0.6, 0); break;
      case 'plate': disc(q, 0, 0, s, s * 0.45); break;
      case 'spark': star(q, 0, 0, s, 4, 0.3); break;
      case 'star': star(q, 0, 0, s, 6, 0.5); break;
      case 'note': disc(q, -s * 0.3, s * 0.5, s * 0.42, s * 0.32); rect(q, s * 0.02, -s, s * 0.2, s * 1.5, 0); leaf(q, s * 0.1, -s, s * 0.9, s * 0.3, 0.7); break;
      case 'bat': q.moveTo(0, -s * 0.3); q.quadraticCurveTo(s * 0.6, -s, s * 1.3, -s * 0.2); q.quadraticCurveTo(s * 0.7, -s * 0.2, s * 0.4, s * 0.4); q.lineTo(0, s * 0.1); q.lineTo(-s * 0.4, s * 0.4); q.quadraticCurveTo(-s * 0.7, -s * 0.2, -s * 1.3, -s * 0.2); q.quadraticCurveTo(-s * 0.6, -s, 0, -s * 0.3); break;
      case 'sock': poly(q, [-s * 0.4, -s, s * 0.3, -s, s * 0.3, s * 0.2, s, s * 0.5, s * 0.8, s, -s * 0.3, s * 0.8]); break;
      case 'leaf': leaf(q, -s, 0, s * 2, s * 0.8, 0); break;
      case 'foot': disc(q, 0, 0, s * 0.8, s * 0.34); for (let i = 0; i < 4; i++) disc(q, s * 0.95, -s * 0.32 + i * s * 0.22, s * 0.13); break;
      case 'dust': disc(q, 0, 0, s * (1.4 - k * 0.6)); break;
      case 'flake': star(q, 0, 0, s, 6, 0.25); break;
      case 'heart': q.moveTo(0, s * 0.8); q.bezierCurveTo(-s * 1.3, -s * 0.1, -s * 0.6, -s * 1.1, 0, -s * 0.4); q.bezierCurveTo(s * 0.6, -s * 1.1, s * 1.3, -s * 0.1, 0, s * 0.8); break;
      case 'chair': rect(q, -s * 0.7, -s * 1.3, s * 0.28, s * 2, 0); rect(q, s * 0.4, -s * 0.2, s * 0.28, s * 0.9, 0); rect(q, -s * 0.7, -s * 0.3, s * 1.4, s * 0.3, 0); break;
      case 'eye': leaf(q, -s, 0, s * 2, s, 0); break;
      case 'moth': leaf(q, 0, 0, s * 1.2, s * 0.8, -0.6); leaf(q, 0, 0, s * 1.2, s * 0.8, -2.54); break;
      case 'bolt': poly(q, [s * 0.2, -s, -s * 0.5, s * 0.15, 0, s * 0.1, -s * 0.2, s, s * 0.6, -s * 0.15, s * 0.1, -s * 0.1]); break;
    }
  }, 1.5);
  if (p.kind === 'eye') cut(c, C.czern, q => disc(q, 0, 0, s * 0.35), 0);
  if (p.kind === 'plate') cut(c, C.chaber, q => disc(q, 0, 0, s * 0.55, s * 0.22), 0);
  c.restore();
}

export class Fx {
  parts: Particle[] = [];
  areas: Area[] = [];
  shake = 0;
  calm: boolean;
  constructor(calm: boolean) { this.calm = calm; }

  /** rooms: prostokąty pokoi (x, y górnej krawędzi, w, h). */
  spawn(id: FxId, sx: number, sy: number, rooms: { x: number; y: number; w: number; h: number }[]) {
    const r = R[id];
    if (r.shake && !this.calm) this.shake = Math.max(this.shake, r.shake);
    const per = Math.max(3, Math.round((r.n * (this.calm ? 0.4 : 1)) / Math.sqrt(rooms.length)));
    rooms.forEach((a, ri) => {
      this.areas.push({ ...a, flash: this.calm ? undefined : r.flash, t: 0, max: r.special === 'fog' ? 9 : r.special === 'flood' ? 3.6 : 1.3, special: ri && r.special !== 'flood' && r.special !== 'ring' ? undefined : r.special, sx: ri ? a.x + a.w / 2 : sx, sy: ri ? a.y + a.h / 2 : sy });
      const cx = ri ? a.x + a.w / 2 : sx, cy = ri ? a.y + a.h / 2 : sy;
      for (let i = 0; i < per; i++) {
        const life = (r.life ?? 1.8) * rnd(0.7, 1.15), size = r.size * rnd(0.7, 1.25), color = r.colors[i % r.colors.length];
        const p: Particle = { kind: r.bit, x: cx, y: cy, vx: 0, vy: 0, g: 0, rot: rnd(0, 6.3), vr: rnd(-4, 4), life, max: life, size, color, floor: a.y + a.h - 3, sway: rnd(0, 6.3) };
        if (r.mode === 'burst') { const an = rnd(0, 6.3), v = rnd(70, 230); p.vx = Math.cos(an) * v; p.vy = Math.sin(an) * v - 90; p.g = 330; }
        else if (r.mode === 'rain') { p.x = rnd(a.x + 14, a.x + a.w - 14); p.y = a.y + rnd(0, 26); p.vy = rnd(30, 130); p.g = r.bit === 'flake' || r.bit === 'dust' ? 20 : 240; if (r.bit === 'drop') { p.rot = 0; p.vr = 0; } }
        else if (r.mode === 'rise') { p.x = cx + rnd(-30, 30); p.vx = rnd(-46, 46); p.vy = rnd(-70, -28); p.rot = rnd(-0.3, 0.3); p.vr = 0; }
        else if (r.mode === 'cross') { const d = i % 2 ? 1 : -1; p.x = d > 0 ? a.x + 12 : a.x + a.w - 12; p.y = rnd(a.y + 30, a.y + a.h - 24); p.vx = d * rnd(140, 280); p.vy = rnd(-20, 20); }
        else if (r.mode === 'orbit') { p.x = rnd(a.x + 14, a.x + a.w - 14); p.y = rnd(a.y + 14, a.y + a.h - 14); p.vx = rnd(-190, 190); p.vy = rnd(-120, 60); p.g = -10; }
        else { p.x = a.x + 26 + ((i + 0.5) / per) * (a.w - 52); p.y = a.y + a.h - 7 + (i % 2) * 5; p.rot = 0; p.vr = 0; p.life = p.max = 1.2 + i * 0.28; }
        this.parts.push(p);
      }
    });
    if (this.parts.length > 420) this.parts.splice(0, this.parts.length - 420);
  }

  /** Papierowe konfetti, np. po uwolnieniu demona. */
  confetti(x: number, y: number) {
    const cols = [C.buraczek, C.szafran, C.zielen, C.chaber, C.mleko];
    for (let i = 0; i < (this.calm ? 14 : 60); i++) { const a = rnd(0, 6.3), v = rnd(80, 330), l = rnd(1.4, 2.8); this.parts.push({ kind: i % 3 ? 'leaf' : 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, g: 240, rot: a, vr: rnd(-8, 8), life: l, max: l, size: rnd(6, 13), color: cols[i % 5], floor: 1e9, sway: 0 }); }
    if (!this.calm) this.shake = Math.max(this.shake, 6);
  }

  step(dt: number) {
    this.shake = Math.max(0, this.shake - dt * 16);
    for (const p of this.parts) {
      p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.kind === 'feather' || p.kind === 'moth') { p.sway += dt * 5; p.x += Math.sin(p.sway) * 40 * dt; p.vx *= 1 - dt * 0.8; }
      if (p.y > p.floor && p.kind !== 'foot') { p.y = p.floor; p.vy *= -0.32; p.vx *= 0.6; p.vr *= 0.5; }
    }
    this.parts = this.parts.filter(p => p.life > 0);
    for (const a of this.areas) a.t += dt;
    this.areas = this.areas.filter(a => a.t < a.max);
  }

  draw(c: Ctx) {
    for (const a of this.areas) {
      const k = a.t / a.max;
      if (a.flash && a.t < 0.32) { c.save(); c.globalAlpha = (1 - a.t / 0.32) * 0.5; c.fillStyle = a.flash; c.fillRect(a.x, a.y, a.w, a.h); c.restore(); }
      if (a.special === 'ring') {
        c.save(); c.beginPath(); c.rect(a.x, a.y, a.w, a.h); c.clip();
        for (let i = 0; i < 3; i++) { const q = k * 1.5 - i * 0.18; if (q <= 0 || q >= 1) continue; c.globalAlpha = (1 - q) * 0.7; c.strokeStyle = C.miod; c.lineWidth = 4 * (1 - q) + 1; c.setLineDash([9, 7]); c.beginPath(); c.arc(a.sx, a.sy, 16 + q * 170, 0, 6.3); c.stroke(); }
        c.restore();
      } else if (a.special === 'flood') {
        const lvl = Math.sin(Math.min(1, k * 1.05) * Math.PI) * 54;
        c.save(); c.beginPath(); c.rect(a.x, a.y, a.w, a.h); c.clip(); c.globalAlpha = 0.8;
        for (const [o, col] of [[7, C.niebo], [0, C.chaber]] as const) { c.fillStyle = col; c.beginPath(); c.moveTo(a.x, a.y + a.h); for (let x = 0; x <= a.w; x += 9) c.lineTo(a.x + x, a.y + a.h - lvl - o + Math.sin(x * 0.07 + a.t * 7 + o) * 5); c.lineTo(a.x + a.w, a.y + a.h); c.fill(); }
        c.restore();
      } else if (a.special === 'fog') {
        c.save(); c.beginPath(); c.rect(a.x, a.y, a.w, a.h); c.clip(); c.globalAlpha = Math.sin(k * Math.PI) * 0.62; c.fillStyle = C.mleko;
        for (let i = 0; i < 9; i++) { const x = a.x + ((i * 97 + a.t * (18 + (i % 3) * 9)) % (a.w + 140)) - 70, y = a.y + a.h - 18 - (i % 4) * 30; c.beginPath(); c.ellipse(x, y, 72, 21, 0, 0, 6.3); c.fill(); }
        c.restore();
      } else if (a.special === 'lines' && a.t < 0.9) {
        c.save(); c.strokeStyle = C.miod; c.lineWidth = 3; c.lineCap = 'round';
        for (let i = 0; i < 4; i++) { const g = Math.max(0, Math.min(1, a.t * 5 - i * 0.6)); c.beginPath(); c.moveTo(a.sx - 18 + i * 11, a.sy - 20); c.lineTo(a.sx - 24 + i * 11, a.sy - 20 + g * 44); c.stroke(); }
        c.restore();
      } else if (a.special === 'face' && a.t < 1.2) {
        const s = Math.sin((a.t / 1.2) * Math.PI);
        c.save(); c.translate(a.sx, a.sy - 14); c.scale(0.7 + s * 0.7, 0.7 + s * 0.7); c.globalAlpha = s * 0.9;
        cut(c, C.mleko, q => { disc(q, 0, 0, 27, 34); }, 2);
        cut(c, C.czern, q => { disc(q, -10, -7, 6, 10); disc(q, 10, -7, 6, 10); disc(q, 0, 17, 7, 11); }, 0); c.restore();
      }
    }
    for (const p of this.parts) bit(c, p);
  }

  /** Łapa przy ofierze (Łap za kostkę, Ręka z odpływu). */
  static paw(c: Ctx, x: number, y: number, k: number, col: string) {
    const s = Math.sin(k * Math.PI);
    c.save(); c.translate(x, y + 40 * (1 - s));
    c.beginPath(); c.rect(-40, -100, 80, 100 - 40 * (1 - s) + 1); c.clip();
    cut(c, col, q => { round(q, -7, -44, 14, 60, 6); disc(q, 0, -46, 12, 10); for (let i = 0; i < 4; i++) leaf(q, -9 + i * 6, -50, 22, 4, -1.95 + i * 0.27); }, 2);
    c.restore();
  }
}
