export type Ctx = CanvasRenderingContext2D;

/** Papiery, z których wycięty jest cały teatrzyk. */
export const C = {
  noc: '#1b2154', granat: '#2c3780', chaber: '#4a78d6', niebo: '#98a5d6',
  mleko: '#e6ecfa', szafran: '#f2a93b', miod: '#ffd27a', buraczek: '#c4234b', wino: '#7a2048',
  zielen: '#1f8a5b', mieta: '#7cc6a4', sliwka: '#6b3f8f', roz: '#e88aa4', glina: '#a8623a',
  drewno: '#8a5232', drewnoC: '#653a2a', mur: '#6f749e', zelazo: '#3b4272', czern: '#15183f',
} as const;

let soft = true;
let k = 1;
/** Tryb miękkich cieni (tła statyczne) albo szybkich, przesuniętych (animacja). */
export function paperMode(softShadows: boolean, scale: number) { soft = softShadows; k = scale; }

export function cut(ctx: Ctx, fill: string | CanvasGradient, path: (c: Ctx) => void, depth = 3, rule: CanvasFillRule = 'nonzero') {
  if (depth > 0 && soft) {
    ctx.save();
    ctx.shadowColor = 'rgba(12,10,44,.5)';
    ctx.shadowBlur = depth * 2 * k;
    ctx.shadowOffsetX = depth * 0.5 * k;
    ctx.shadowOffsetY = depth * k;
    ctx.beginPath(); path(ctx); ctx.fillStyle = fill; ctx.fill(rule);
    ctx.restore();
  } else {
    if (depth > 0) {
      ctx.save(); ctx.translate(depth * 0.4, depth * 0.7);
      ctx.beginPath(); path(ctx); ctx.fillStyle = 'rgba(12,10,44,.32)'; ctx.fill(rule);
      ctx.restore();
    }
    ctx.beginPath(); path(ctx); ctx.fillStyle = fill; ctx.fill(rule);
  }
}

/** Deterministyczne drżenie nożyczek. */
export function jit(seed: number, amp = 1) {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return (s - Math.floor(s) - 0.5) * 2 * amp;
}

export function rect(c: Ctx, x: number, y: number, w: number, h: number, wob = 0.8) {
  const s = x * 0.31 + y * 0.17 + w;
  c.moveTo(x + jit(s, wob), y + jit(s + 1, wob));
  c.lineTo(x + w + jit(s + 2, wob), y + jit(s + 3, wob));
  c.lineTo(x + w + jit(s + 4, wob), y + h + jit(s + 5, wob));
  c.lineTo(x + jit(s + 6, wob), y + h + jit(s + 7, wob));
  c.closePath();
}
export function round(c: Ctx, x: number, y: number, w: number, h: number, r: number) { c.roundRect(x, y, w, h, r); }
export function poly(c: Ctx, pts: number[]) {
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
}
export function disc(c: Ctx, x: number, y: number, r: number, ry = r, rot = 0) {
  c.moveTo(x + r * Math.cos(rot), y + r * Math.sin(rot));
  c.ellipse(x, y, r, ry, rot, 0, Math.PI * 2);
}
/** Listek: dwa łuki spięte na końcach. */
export function leaf(c: Ctx, x: number, y: number, len: number, wid: number, rot: number) {
  const cx = Math.cos(rot), sx = Math.sin(rot);
  const p = (u: number, v: number): [number, number] => [x + u * cx - v * sx, y + u * sx + v * cx];
  c.moveTo(x, y);
  c.quadraticCurveTo(...p(len * 0.45, -wid), ...p(len, 0));
  c.quadraticCurveTo(...p(len * 0.45, wid), x, y);
  c.closePath();
}
export function star(c: Ctx, x: number, y: number, r: number, n = 8, inner = 0.45, rot = 0) {
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n - Math.PI / 2, q = i % 2 ? r * inner : r;
    if (i) c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); else c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.closePath();
}
export function tulip(c: Ctx, x: number, y: number, s: number) {
  c.moveTo(x, y);
  c.bezierCurveTo(x - s * 0.9, y - s * 0.1, x - s * 0.8, y - s, x - s * 0.6, y - s * 1.3);
  c.lineTo(x - s * 0.25, y - s * 0.85);
  c.lineTo(x, y - s * 1.45);
  c.lineTo(x + s * 0.25, y - s * 0.85);
  c.lineTo(x + s * 0.6, y - s * 1.3);
  c.bezierCurveTo(x + s * 0.8, y - s, x + s * 0.9, y - s * 0.1, x, y);
  c.closePath();
}
/** Ząbkowana krawędź od (x0,y) do (x1,y). */
export function teeth(c: Ctx, x0: number, x1: number, y: number, h: number, size: number, base: number) {
  const n = Math.max(1, Math.round((x1 - x0) / size)), w = (x1 - x0) / n;
  c.moveTo(x0, base);
  c.lineTo(x0, y);
  for (let i = 0; i < n; i++) { c.lineTo(x0 + (i + 0.5) * w, y + h); c.lineTo(x0 + (i + 1) * w, y); }
  c.lineTo(x1, base);
  c.closePath();
}
/** Falbanka z półkoli. */
export function scallop(c: Ctx, x0: number, x1: number, y: number, size: number, base: number, down = true) {
  const n = Math.max(1, Math.round((x1 - x0) / size)), w = (x1 - x0) / n;
  c.moveTo(x0, base);
  c.lineTo(x0, y);
  for (let i = 0; i < n; i++) c.arc(x0 + (i + 0.5) * w, y, w / 2, Math.PI, 0, down);
  c.lineTo(x1, base);
  c.closePath();
}

const parse = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export function mix(a: string, b: string, t: number): string {
  const p = parse(a), q = parse(b);
  return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
export const dark = (c: string, t = 0.25) => mix(c, '#15123c', t);
export const lite = (c: string, t = 0.25) => mix(c, '#fff4dc', t);

/** Włókna papieru: delikatny szum nakładany na warstwy statyczne. */
let grainTile: HTMLCanvasElement | null = null;
export function grain(ctx: Ctx, x: number, y: number, w: number, h: number, alpha = 0.5) {
  if (!grainTile) {
    grainTile = document.createElement('canvas'); grainTile.width = grainTile.height = 220;
    const g = grainTile.getContext('2d')!;
    const d = g.createImageData(220, 220);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = Math.random();
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0.5 ? 255 : 10;
      d.data[i + 3] = Math.random() * 16;
    }
    g.putImageData(d, 0, 0);
    g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 0.7;
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * 220, b = Math.random() * 220, r = Math.random() * 6.3;
      g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + Math.cos(r) * 9, b + Math.sin(r) * 9, a + Math.cos(r + 0.7) * 18, b + Math.sin(r + 0.7) * 18); g.stroke();
    }
  }
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = ctx.createPattern(grainTile, 'repeat')!; ctx.fillRect(x, y, w, h); ctx.restore();
}

export function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return [c, c.getContext('2d')!];
}
