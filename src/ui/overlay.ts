import { Vector3 } from 'three';
import type { DemonId } from '../data/types.ts';
import { lang, type Lang, type Say } from '../i18n.ts';
import type { Hover, Stage } from '../world/stage.ts';
import { fluxOf } from './art.ts';
import { glyph } from './icons.ts';
import { fbm, noise, stamps } from './tex.ts';

type C = CanvasRenderingContext2D;
interface Bubble { person: string; text: Say; t: number; im: HTMLCanvasElement | null; /** W jakim języku jest gotowy dymek. */ tongue: Lang; cry: boolean; w: number; tilt: number }
const LIFE = 2.9, BH = 32, INK = '#1c120c';

/** Nakładka 2D na obraz 3D: woskowe pieczęcie nad siedliskami, paski nad głowami, dymki z podartego papieru, zasięg mocy. */
export class Overlay {
  private c: C; private cv: HTMLCanvasElement; private w = 1; private h = 1; private d = 1; private bubbles: Bubble[] = []; private v = new Vector3(); private mists = new Map<string, HTMLCanvasElement>(); private seals = new Map<string, HTMLCanvasElement>(); private rise = 0; private last: DemonId | null = null;
  constructor(cv: HTMLCanvasElement) { this.cv = cv; this.c = cv.getContext('2d')!; }
  size(w: number, h: number) { const d = (this.d = Math.min(2, devicePixelRatio || 1)); this.w = w; this.h = h; this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d); this.c.setTransform(d, 0, 0, d, 0, 0); }
  say(person: string, text: Say) { this.bubbles = this.bubbles.filter(b => b.person !== person); this.bubbles.push({ person, text, t: 0, im: null, tongue: lang(), cry: false, w: 0, tilt: (Math.random() - 0.5) * 0.07 }); }
  clear() { this.bubbles = []; this.c.clearRect(0, 0, this.w, this.h); }

  draw(st: Stage, ui: { selected: DemonId | null; hover: Hover; preview: string[] | null; t: number; dt: number; calm: boolean }) {
    const c = this.c; c.clearRect(0, 0, this.w, this.h); if (ui.selected !== this.last) { this.last = ui.selected; this.rise = 0; } this.rise = Math.min(1, this.rise + 0.045);
    if (ui.preview && ui.selected) this.scope(st, ui.preview, fluxOf(ui.selected), ui.calm ? 0 : ui.t);
    if (ui.selected) this.marks(st, ui.selected, ui.hover, ui.calm ? 0 : ui.t); this.people(st, ui.calm ? 0.4 : ui.t); this.talk(st, ui.dt);
  }

  /** Zasięg mocy: kontur pokojów i mgła fluxu wpełzająca od krawędzi. */
  private scope(st: Stage, rooms: string[], color: string, t: number) {
    const c = this.c; c.save(); c.lineJoin = 'round';
    for (const id of rooms) {
      const b = st.rooms.get(id)!.box, p = new Path2D(); [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]].forEach(([x, y], i) => { const q = st.screen(this.v.set(x, y, 0)); i ? p.lineTo(q.x, q.y) : p.moveTo(q.x, q.y); }); p.closePath();
      c.save(); c.clip(p); c.strokeStyle = color; for (const [w, a] of [[64, 0.05], [42, 0.07], [24, 0.09], [10, 0.14]]) { c.lineWidth = w * (1 + 0.12 * Math.sin(t * 2.3)); c.globalAlpha = a; c.stroke(p); } c.restore();
      c.globalAlpha = 0.95; c.strokeStyle = '#e9e2cf'; c.lineWidth = 1.5; c.setLineDash([2, 5, 13, 5]); c.lineDashOffset = -t * 18; c.stroke(p); c.setLineDash([]);
    }
    c.restore();
  }

  /** Kłąb poświaty w kolorze demona: liczony raz, potem tylko obracany. */
  private mist(color: string) {
    let m = this.mists.get(color); if (m) return m; const N = 96, k = parseInt(color.slice(1), 16), im = new ImageData(N, N); m = document.createElement('canvas'); m.width = m.height = N;
    for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) { const dx = (x - 47.5) / 48, dy = (y - 47.5) / 48, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + r * 2.6, u = Math.cos(a) * 1.5 + 5, v = Math.sin(a) * 1.5 + 5, n = fbm(u + r * 1.2, v), rib = (1 - Math.abs(2 * n - 1)) ** 3, f = Math.max(0, 1 - r) ** 1.35 * (0.25 + 1.5 * rib) * (0.7 + 0.6 * noise(u * 3, v * 3)); im.data[i] = k >> 16; im.data[i + 1] = (k >> 8) & 255; im.data[i + 2] = k & 255; im.data[i + 3] = Math.min(255, f * 300); }
    m.getContext('2d')!.putImageData(im, 0, 0); this.mists.set(color, m); return m;
  }
  /** Pieczęć z wyciśniętym znakiem siedliska. */
  private seal(type: Parameters<typeof glyph>[0]) {
    let s = this.seals.get(type); if (s) return s; if (!stamps.seal) return null; const N = 112; s = document.createElement('canvas'); s.width = s.height = N; const c = s.getContext('2d')!, g = glyph(type); c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = 7; c.shadowOffsetY = 3; c.drawImage(stamps.seal, 6, 5, N - 12, N - 12); c.shadowColor = 'transparent'; const k = 2.15; c.translate(N / 2 - 12 * k, N / 2 - 12 * k - 1); c.scale(k, k); c.translate(0.4, 0.75); c.fillStyle = 'rgba(255,226,160,.75)'; c.fill(g, 'evenodd'); c.translate(-0.4, -0.75); c.fillStyle = '#341405'; c.fill(g, 'evenodd'); this.seals.set(type, s); return s;
  }
  private marks(st: Stage, sel: DemonId, hover: Hover, t: number) {
    const c = this.c, sim = st.sim, d = sim.demon(sel); if (sim.t < d.bannedUntil) return; const mist = this.mist(fluxOf(sel)), wait = d.moveCd > 0; let i = 0;
    const b0 = [...st.rooms.values()][0].box, big = Math.max(0.68, Math.min(1, Math.abs(st.screen(this.v.set(b0.x0, b0.y1, 0)).y - st.screen(this.v.set(b0.x0, b0.y0, 0)).y) / 105)); // z daleka pieczęcie maleją, żeby nie zasłoniły pokojów
    for (const a of sim.anchors) {
      if (!sim.canInhabit(sel, a) || d.anchor?.id === a.id) continue; const p = st.screen(st.markAt(a, this.v)), hot = hover.anchor?.id === a.id, up = Math.max(0, Math.min(1, this.rise * 1.8 - i * 0.07)), e = 1 - (1 - up) ** 3, r = (hot ? 25 : 20) * big * (0.5 + 0.5 * e), y = p.y + Math.sin(t * 1.7 + i * 1.3) * 1.5 + (1 - e) * 16; i++; if (e <= 0) continue;
      c.save(); c.translate(p.x, y); c.globalCompositeOperation = 'lighter'; c.globalAlpha = e * (wait ? 0.25 : hot ? 1 : 0.8); const R = r * (hot ? 2.5 : 2.05); c.rotate(t * 0.55 + i); c.drawImage(mist, -R, -R, R * 2, R * 2); c.rotate(-t * 1.35 - i * 2); c.scale(-0.82, 0.82); c.drawImage(mist, -R, -R, R * 2, R * 2); c.restore();
      c.globalAlpha = e * (wait ? 0.72 : 1); const s = this.seal(a.type); if (s) c.drawImage(s, p.x - r * 1.12, y - r * 1.12, r * 2.24, r * 2.24); if (hot) { c.strokeStyle = '#ffe6b0'; c.lineWidth = 2; c.beginPath(); c.arc(p.x, y, r + 3.5, 0, 6.29); c.stroke(); } c.globalAlpha = 1;
    }
  }

  private people(st: Stage, t: number) {
    const c = this.c, sim = st.sim;
    for (const p of sim.people) {
      if (p.mood === 'gone' || p.outside) continue; const focus = sim.focus === p.def.id, q = st.screen(st.headOf(p.def.id, this.v)); let y = q.y - 13;
      if (p.mood === 'sleep') { c.fillStyle = '#d5e2dd'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < 3; i++) { const u = (t * 0.28 + i / 3) % 1; c.globalAlpha = Math.sin(u * Math.PI) * 0.9; c.font = `700 ${13 + u * 11}px "Grenze Gotisch", serif`; c.fillText('z', q.x + 9 + Math.sin(u * 6 + i) * 4 + u * 12, y - 4 - u * 34); } c.globalAlpha = 1; }
      if (p.mood !== 'panic' && (p.fear >= 2 || p.unease >= 4 || focus)) {
        const w = 36, x = q.x - w / 2, f = Math.min(1, p.fear / 100), u = p.unease / 100; c.fillStyle = 'rgba(7,6,5,.86)'; c.beginPath(); c.roundRect(x - 2, y - 2, w + 4, 11, 2.5); c.fill(); c.fillStyle = 'rgba(214,205,184,.2)'; c.fillRect(x, y, w, 3); c.fillRect(x, y + 4.5, w, 3); c.fillStyle = '#b4cfd0'; c.fillRect(x, y, w * u, 3); c.fillStyle = '#e0424f'; c.fillRect(x, y + 4.5, w * f, 3); y -= 9;
      }
      if (p.mood === 'ritual') { // okadzanie: ile dymu brakuje do wypędzenia
        const k = Math.min(1, p.ritual / 6.5), R = 17, cy = y - R - 4; c.lineCap = 'butt'; c.fillStyle = 'rgba(9,7,6,.88)'; c.beginPath(); c.arc(q.x, cy, R + 3, 0, 6.29); c.fill(); c.strokeStyle = 'rgba(214,205,184,.25)'; c.lineWidth = 4; c.beginPath(); c.arc(q.x, cy, R - 1, 0, 6.29); c.stroke(); c.strokeStyle = k > 0.66 ? '#ff6a5a' : '#f0b04a'; c.beginPath(); c.arc(q.x, cy, R - 1, -1.571, -1.571 + k * 6.283); c.stroke(); c.save(); c.translate(q.x - 9, cy - 9.5 + Math.sin(t * 9) * 0.6); c.scale(0.75, 0.75); c.fillStyle = c.strokeStyle; c.fill(glyph('plomyk'), 'evenodd'); c.restore(); y = cy - R - 4;
      }
      if (focus && p.mood !== 'panic') { c.save(); c.translate(q.x - 10, y - 17); c.scale(20 / 24, 20 / 24); c.fillStyle = 'rgba(7,6,5,.8)'; c.beginPath(); c.ellipse(12, 12, 13, 8.5, 0, 0, 6.29); c.fill(); c.fillStyle = '#f0b04a'; c.fill(glyph('oko'), 'evenodd'); c.restore(); }
    }
  }

  /** Dymek: strzęp papieru z atramentem, a w panice nasiąknięty czerwienią. */
  private rip(b: Bubble) {
    const c = this.c, said = String(b.text); b.tongue = lang(); c.font = '500 16px "Alegreya Sans", sans-serif'; b.w = Math.ceil(c.measureText(said).width) + 30; const im = document.createElement('canvas'), q = im.getContext('2d')!, d = this.d; im.width = b.w * d; im.height = BH * d; q.scale(d, d); const src = b.cry ? stamps.cry : stamps.scrap;
    if (src) { const s = 26, e = 11, W = src.width, H = src.height, w = b.w, h = BH, sx = [0, s, W - s, W], sy = [0, s, H - s, H], dx = [0, e, w - e, w], dy = [0, e, h - e, h]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) q.drawImage(src, sx[i], sy[j], sx[i + 1] - sx[i], sy[j + 1] - sy[j], dx[i] - 0.2, dy[j] - 0.2, dx[i + 1] - dx[i] + 0.4, dy[j + 1] - dy[j] + 0.4); }
    else { q.fillStyle = b.cry ? '#6b1420' : '#b3a37d'; q.fillRect(2, 2, b.w - 4, BH - 4); }
    q.font = `${b.cry ? 800 : 500} 16px "Alegreya Sans", sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = b.cry ? '#fff1dc' : INK; q.fillText(said, b.w / 2, BH / 2 + 0.5); b.im = im;
  }
  private talk(st: Stage, dt: number) {
    const c = this.c, sim = st.sim, used: { x: number; y: number; w: number }[] = []; for (const b of this.bubbles) b.t += dt; this.bubbles = this.bubbles.filter(b => b.t < LIFE && sim.person(b.person).mood !== 'gone');
    for (const b of this.bubbles) {
      const cry = sim.person(b.person).mood === 'panic'; if (!b.im || cry !== b.cry || b.tongue !== lang()) { b.cry = cry; this.rip(b); } const p = st.screen(st.headOf(b.person, this.v)), x = Math.max(8 + b.w / 2, Math.min(this.w - 8 - b.w / 2, p.x)); let y = Math.max(BH + 12, p.y - 24);
      for (let i = 0; i < 4; i++) { const o = used.find(q => Math.abs(q.x - x) < (q.w + b.w) / 2 && Math.abs(q.y - y) < BH + 2); if (!o) break; y = o.y - BH - 3; } used.push({ x, y, w: b.w });
      const e = Math.min(1, b.t * 7), k = 0.7 + 0.3 * (1 - (1 - e) ** 3); c.save(); c.globalAlpha = Math.min(1, b.t * 9, (LIFE - b.t) * 4); c.translate(x, y - BH / 2); c.rotate(b.tilt * (cry ? 1.6 : 1) + (cry ? Math.sin(b.t * 40) * 0.012 : 0)); c.scale(k, k); c.drawImage(b.im!, -b.w / 2, -BH / 2, b.w, BH); c.restore();
    }
  }
}
