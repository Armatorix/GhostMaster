import type { Napis } from '../../napis.ts';
import type { Skin } from '../mason.ts';
import { BACK } from '../plan.ts';
import type { DressCtx } from './index.ts';

type Plotno = CanvasRenderingContext2D;
const GWOZDZ: Skin = { t: 'blacha', c: '#6b6660', s: 0.4, gloss: 0.6 };
/** Wiesza tabliczkę na tylnej ścianie (x świata, y nad podłogą) i zajmuje pod nią miejsce, żeby nikt nie powiesił tam obrazka. */
export function wies(c: DressCtx, x: number, y: number, n: Napis, o: { glow?: number; rz?: number; gruba?: number; z?: number; tyl?: string; jasno?: string } = {}) { const z = o.z ?? BACK + 0.03, r = ((o.rz ?? 0) * Math.PI) / 180; c.m.napis(n, x, c.y0 + y, z, { glow: o.glow, rot: [0, 0, o.rz ?? 0], gruba: o.gruba, tyl: o.tyl, c: o.jasno }); for (const e of [-1, 1]) { const dx = e * (n.w / 2 - 0.05), dy = n.h / 2 - 0.045; c.m.box(x + dx * Math.cos(r) - dy * Math.sin(r), c.y0 + y + dx * Math.sin(r) + dy * Math.cos(r), z + 0.018, 0.022, 0.022, 0.014, GWOZDZ, { skip: 'b' }); } c.take(x - n.w / 2 - 0.08, x + n.w / 2 + 0.08); }
/** Tabliczka na bocznej ścianie pokoju. Zewnętrzna ściana cofa się razem z nią. */
export function boczna(c: DressCtx, lewa: boolean, y: number, z: number, n: Napis, o: { glow?: number; zewn?: boolean } = {}) { const q = c.m.paps.napis(n), e = lewa ? 1 : -1, x = lewa ? c.xl + 0.02 : c.xr - 0.02, h = n.h / 2, a = z + (e * n.w) / 2, b = z - (e * n.w) / 2; c.m.quad([x, c.y0 + y - h, a], [x, c.y0 + y - h, b], [x, c.y0 + y + h, b], [x, c.y0 + y + h, a], { t: q.t, c: '#8f8e8a', glow: o.glow, gloss: 0.3, cut: o.zewn === false ? 1 : lewa ? 2 : 3 }, q.face); }

// ---- pędzle do rysunków na tabliczkach (współrzędne w ułamkach płótna)
export const kreska = (c: Plotno, W: number, H: number, p: readonly number[], w = 0.01, st = '#26221c') => { c.strokeStyle = st; c.lineWidth = Math.max(1, w * W); c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i] * W, p[i + 1] * H) : c.moveTo(p[i] * W, p[i + 1] * H); c.stroke(); };
export const pismo = (c: Plotno, t: string, x: number, y: number, px: number, o: { f?: string; c?: string; a?: CanvasTextAlign; max?: number; r?: number } = {}) => { c.save(); c.translate(x, y); if (o.r) c.rotate(o.r); c.font = (o.f ?? '700 # "Arial Narrow", Arial, sans-serif').replace('#', `${px}px`); c.fillStyle = o.c ?? '#26221c'; c.textAlign = o.a ?? 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 0, o.max); c.restore(); };
export const kartka = (c: Plotno, x: number, y: number, w: number, h: number, r: number, bg = '#cfc5a4') => { c.save(); c.translate(x, y); c.rotate(r); c.fillStyle = 'rgba(20,14,8,.4)'; c.fillRect(-w / 2 + 3, -h / 2 + 4, w, h); c.fillStyle = bg; c.fillRect(-w / 2, -h / 2, w, h); c.restore(); };
/** Plama po kawie, herbacie albo czasie. */
export const plama = (c: Plotno, x: number, y: number, r: number, st = 'rgba(90,58,24,.35)') => { c.strokeStyle = st; c.lineWidth = r * 0.16; c.beginPath(); c.ellipse(x, y, r, r * 0.94, 0.3, 0.2, 6.1); c.stroke(); };
export const RECZNE = '700 # "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive', SZERYF = '700 # Georgia, "Times New Roman", serif';
