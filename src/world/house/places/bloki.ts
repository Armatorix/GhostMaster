import type { IUniform } from 'three';
import { OUT } from '../../cell.ts';
import type { Napis } from '../../napis.ts';
import { height } from '../ground.ts';
import { Mason, type Cut, type P2, type P3, type Skin } from '../mason.ts';
import { DARK, GHOST, LIT, gy, type Site } from '../site.ts';
import type { DressCtx } from './index.ts';

/** Wspólne klocki obu blokowisk: starego i nowego. */
export const RURA: Skin = { t: 'tynk', c: '#45464a', s: 0.5, gloss: 0.7 }, BETON: Skin = { t: 'beton', c: '#82858a', s: 2.2, vary: 0.05 }, CZARNE: Skin = { t: 'tynk', c: '#0b0c0e', s: 1 };
export const ciety = (s: Skin, cut: Cut): Skin => ({ ...s, cut });
/** Powtarzalny los 0..1 dla okna nr (a, b). */
export const los = (a: number, b: number, k: number) => { const q = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453; return q - Math.floor(q); };
export const luk = (n: number, r: number, a0 = 0, a1 = Math.PI * 2, x = 0, y = 0, z = 0): P3[] => Array.from({ length: n + 1 }, (_, i): P3 => { const a = a0 + ((a1 - a0) * i) / n; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; });
/** Przewód zwisający między dwoma punktami. */
export const zwis = (a: P3, b: P3, d: number, n = 8): P3[] => Array.from({ length: n + 1 }, (_, i): P3 => { const u = i / n; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - d * Math.sin(u * Math.PI), a[2] + (b[2] - a[2]) * u]; });

/** Miasto stoi na płaskim: wyrównuje pagórki terenu. */
export function plasko(s: Site, k = 0.85) { const { l } = s, old = l.dip; l.dip = (x, z) => (old?.(x, z) ?? 0) - k * Math.max(-0.2, height({ ...l, dip: undefined }, x, z)); }

/** Wiesza tabliczkę na tylnej ścianie: x w metrach świata, y nad podłogą. Rezerwuje miejsce. */
export function powies(c: DressCtx, n: Napis, x: number, y: number, o: { rot?: number; glow?: number; rama?: string; c?: string; tyl?: string; z?: number } = {}) {
  const r: P3 = [0, 0, o.rot ?? 0], z = o.z ?? -4.355; if (o.rama) c.m.box(x, c.y0 + y, z - 0.018, n.w + 0.1, n.h + 0.1, 0.03, { t: 'drewno', c: o.rama, s: 0.8 }, { rot: r, bevel: 0.012 });
  c.m.napis(n, x, c.y0 + y, z, { rot: r, glow: o.glow, c: o.c, tyl: o.tyl }); c.take(x - n.w / 2 - 0.12, x + n.w / 2 + 0.12);
}
/** Taśma klejąca, plamy i zagięcia: papier, który wisi od dawna. */
export const kartka = (c: CanvasRenderingContext2D, W: number, H: number, plam = 5, tasma = true) => {
  for (let i = 0; i < plam; i++) { const x = los(i, W, 1) * W, y = los(i, H, 2) * H, r = (0.1 + 0.25 * los(i, 3, W)) * H, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(96,70,34,.22)'); g.addColorStop(1, 'rgba(96,70,34,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  c.fillStyle = 'rgba(40,34,26,.12)'; c.fillRect(W * 0.5, 0, 1.5, H); c.fillRect(0, H * 0.5, W, 1.5); if (tasma) { c.fillStyle = 'rgba(190,170,110,.55)'; for (const [x, y, a] of [[0.06, 0.05, -0.7], [0.94, 0.05, 0.7]] as const) { c.save(); c.translate(x * W, y * H); c.rotate(a); c.fillRect(-W * 0.09, -H * 0.03, W * 0.18, H * 0.06); c.restore(); } }
};

// ------------------------------------------------------------------ bloki w głębi
export interface Tlo { x0: number; x1: number; z: number; /** Liczba kondygnacji. */ n: number; c: string; seed: number; /** Szerokość modułu okiennego. */ mod?: number; /** Jaka część okien się świeci. */ lit?: number; /** Pas farby pod oknami. */ pas?: string; /** Kolory balkonów co drugi moduł. */ balkony?: string[]; d?: number; spoiny?: boolean; /** Barwa szkła bez światła. */ szklo?: string; }
/** Zapalone okna całej okolicy w kilku siatkach. Każda ma własny rytm: ktoś idzie spać, ktoś wstaje, komuś mruga telewizor. */
export function zyweOkna(s: Site, n = 3) {
  const m = Array.from({ length: n }, (_, i) => new Mason(s.paps, 60 + i)), k = m.map((): IUniform<number> => ({ value: 1 }));
  return { m, gotowe() { m.forEach((q, i) => { if (!q.n) return; const o = q.mesh(OUT, { glow: k[i], grime: 0.3 }); o.castShadow = false; s.obj.push(o); }); s.jobs.push(t => { k.forEach((q, i) => { q.value = i === n - 1 ? 0.55 + 0.3 * Math.sin(t * 7.3) * Math.sin(t * 2.9) + 0.25 * Math.sin(t * 17 + 2) * Math.sin(t * 1.3) : Math.sin(t * (0.13 + i * 0.05) + i * 2.4) > -0.62 ? 1 : 0.02; }); }); } };
}
export function blokTla(s: Site, m: Mason, zywe: Mason[], o: Tlo) {
  const F = 2.8, mod = o.mod ?? 1.7, w = o.x1 - o.x0, n = Math.max(2, Math.round(w / mod)), st = w / n, y = gy(s, (o.x0 + o.x1) / 2, o.z) - 0.4, h = 0.9 + o.n * F, z = o.z, W: Skin = { t: 'beton', c: o.c, s: 2.8, vary: 0.04 }, dark = o.szklo ?? '#5e6874', ww = Math.min(1.25, st * 0.6);
  m.box((o.x0 + o.x1) / 2, y + h / 2, z - (o.d ?? 8) / 2, w, h, o.d ?? 8, W, { skip: 'bd' }); m.box((o.x0 + o.x1) / 2, y + h + 0.12, z - (o.d ?? 8) / 2, w + 0.14, 0.3, (o.d ?? 8) + 0.1, { ...W, c: '#4c5056' }, { skip: 'bd' });
  if (o.spoiny !== false) { const S: Skin = { t: 'tynk', c: '#2f3236', s: 1 }; for (let f = 0; f <= o.n; f++) m.quad([o.x0, y + 0.88 + f * F, z + 0.012], [o.x1, y + 0.88 + f * F, z + 0.012], [o.x1, y + 0.94 + f * F, z + 0.012], [o.x0, y + 0.94 + f * F, z + 0.012], S); for (let i = 1; i < n; i += 2) m.quad([o.x0 + i * st - 0.025, y, z + 0.012], [o.x0 + i * st + 0.025, y, z + 0.012], [o.x0 + i * st + 0.025, y + h, z + 0.012], [o.x0 + i * st - 0.025, y + h, z + 0.012], S); }
  for (let f = 0; f < o.n; f++) {
    const yy = y + 1.75 + f * F; if (o.pas) m.quad([o.x0, yy - 0.75, z + 0.008], [o.x1, yy - 0.75, z + 0.008], [o.x1, yy - 0.12, z + 0.008], [o.x0, yy - 0.12, z + 0.008], { t: 'tynk', c: o.pas, s: 2 });
    for (let i = 0; i < n; i++) { const x = o.x0 + (i + 0.5) * st, k = los(i + 1, f + 1, o.seed), lit = k > 1 - (o.lit ?? 0.08), tv = lit && zywe.length > 1 && los(f, i, o.seed + 5) > 0.72, q = lit ? (tv ? zywe[zywe.length - 1] : zywe[(i * 3 + f) % Math.max(1, zywe.length - 1)]) : m; q.quad([x - ww / 2, yy, z + 0.03], [x + ww / 2, yy, z + 0.03], [x + ww / 2, yy + 1.3, z + 0.03], [x - ww / 2, yy + 1.3, z + 0.03], { t: 'okna', c: lit ? (tv ? '#8fb0e0' : '#e0b070') : dark, glow: lit ? (tv ? 0.9 : 0.85) : 0, gloss: 0.5 }, lit ? (k > 1 - (o.lit ?? 0.08) * 0.35 ? GHOST : LIT) : DARK); }
    if (o.balkony) for (let i = 1; i < n; i += 3) { const x = o.x0 + (i + 0.5) * st, c = o.balkony[Math.floor(los(i, f, o.seed + 2) * o.balkony.length)]; m.box(x, yy - 0.42, z + 0.55, st * 1.1, 0.86, 1.1, { t: 'blacha', c, s: 1.1, vary: 0.12 }, { skip: 'b' }); if (los(f, i, 9) > 0.5) m.box(x + (los(i, f, 4) - 0.5) * st * 0.6, yy + 0.16, z + 0.8, 0.5, 0.36, 0.4, { t: 'deski', c: '#4d443b', s: 0.8 }, { rot: [0, los(i, f, 6) * 60, 0] }); }
  }
  return { y, h };
}

// ------------------------------------------------------------------ litery z rurek
export const LIT_K: Record<string, { w: number; l: P2[][] }> = {
  P: { w: 0.58, l: [[[0, 0], [0, 1], [0.4, 1], [0.56, 0.88], [0.56, 0.62], [0.4, 0.5], [0, 0.5]]] }, R: { w: 0.58, l: [[[0, 0], [0, 1], [0.4, 1], [0.56, 0.88], [0.56, 0.64], [0.4, 0.52], [0, 0.52]], [[0.28, 0.52], [0.58, 0]]] },
  Z: { w: 0.58, l: [[[0, 1], [0.57, 1]], [[0.56, 1], [0.01, 0]], [[0, 0], [0.58, 0]]] }, Y: { w: 0.6, l: [[[0, 1], [0.3, 0.5], [0.6, 1]], [[0.3, 0.5], [0.3, 0]]] },
  S: { w: 0.56, l: [[[0.54, 0.84], [0.4, 1], [0.15, 1], [0, 0.87], [0, 0.65], [0.15, 0.53], [0.41, 0.48], [0.56, 0.35], [0.56, 0.13], [0.41, 0], [0.14, 0], [0, 0.16]]] },
  O: { w: 0.6, l: [[[0.16, 0], [0, 0.16], [0, 0.84], [0.16, 1], [0.44, 1], [0.6, 0.84], [0.6, 0.16], [0.44, 0], [0.16, 0]]] }, C: { w: 0.56, l: [[[0.56, 0.84], [0.42, 1], [0.16, 1], [0, 0.84], [0, 0.16], [0.16, 0], [0.42, 0], [0.56, 0.16]]] },
};
for (const [k, w, l] of [['I', 0.06, [[[0.03, 0], [0.03, 1]]]], ['E', 0.5, [[[0.5, 1], [0, 1], [0, 0], [0.5, 0]], [[0, 0.52], [0.42, 0.52]]]], ['L', 0.48, [[[0, 1], [0, 0], [0.48, 0]]]], ['N', 0.58, [[[0, 0], [0, 1]], [[0, 1], [0.58, 0]], [[0.58, 0], [0.58, 1]]]], ['A', 0.62, [[[0, 0], [0.31, 1]], [[0.31, 1], [0.62, 0]], [[0.11, 0.34], [0.51, 0.34]]]], ['K', 0.56, [[[0, 0], [0, 1]], [[0.54, 1], [0, 0.44]], [[0.17, 0.6], [0.56, 0]]]], ['T', 0.56, [[[0, 1], [0.56, 1]], [[0.28, 1], [0.28, 0]]]]] as [string, number, P2[][]][]) LIT_K[k] = { w, l }; LIT_K['Ą'] = { w: 0.62, l: [...LIT_K.A.l, [[0.6, 0], [0.53, -0.13], [0.66, -0.2]]] };
LIT_K['Ł'] = { w: 0.6, l: [[[0.1, 1], [0.1, 0], [0.58, 0]], [[-0.04, 0.38], [0.36, 0.64]]] }; LIT_K['Ś'] = { w: LIT_K.S.w, l: [...LIT_K.S.l, [[0.24, 1.12], [0.42, 1.28]]] }; LIT_K['Ć'] = { w: LIT_K.C.w, l: [...LIT_K.C.l, [[0.26, 1.12], [0.44, 1.28]]] };
export const szerNapisu = (txt: string, H: number, odst = 0.26) => [...txt].reduce((a, c) => a + LIT_K[c].w * H + odst, -odst);
/** Neon: każda litera to rurka na blaszanej skrzynce. `gdzie` mówi, do której siatki trafia światło litery. */
export function neon(txt: string, x: number, y: number, z: number, H: number, m: Mason, gdzie: (i: number) => Mason, barwa: (i: number) => Skin, odst = 0.26) {
  [...txt].forEach((c, i) => { const L = LIT_K[c]; for (const l of L.l) { const q = l.map((a): P3 => [x + a[0] * H, y + a[1] * H, z]); gdzie(i).tube(q, 0.036, barwa(i), 6); for (let k = 0; k + 1 < q.length; k++) m.beam([q[k][0], q[k][1], z - 0.1], [q[k + 1][0], q[k + 1][1], z - 0.1], 0.1, 0.17, { t: 'blacha', c: '#5a4d48', s: 0.8, vary: 0.1 }); } x += L.w * H + odst; });
}
