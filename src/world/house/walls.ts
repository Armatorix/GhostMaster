import { PROPS } from '../../data/props.ts';
import { DOOR, FLOOR, S, SLAB3, Z } from '../units.ts';
import type { Cut, Mason, Skin } from './mason.ts';
import type { Layer } from './tex.ts';
import { BACK, shade, type FloorKind, type Part, type Plan, type RoomPlan, type Shaft, type Tier } from './plan.ts';
import { ozdoby, wolne } from './ozdoby.ts';
import { PLACES } from './places/index.ts';

const HP = 0.1; // pół grubości ściany działowej
const D0 = -Z.door - DOOR.w / 2, D1 = -Z.door + DOOR.w / 2; // drzwi: odległość od przodu
type Hole = readonly [number, number, number, number];
const cutSkin = (s: Skin, cut: Cut): Skin => (cut ? { ...s, cut } : s);

/** Wnętrze jednego pokoju: ściany, podłoga, sufit, listwy, belki i ozdoby. Wszystko w siatce tego pokoju. */
export function roomInside(p: Plan, q: RoomPlan, m: Mason) {
  const { b, look, r } = q, y0 = b.y0, y1 = b.y1, L = p.parts.find(k => k.right === q)!, R = p.parts.find(k => k.left === q)!, xl = b.x0 + (L.kind === 1 ? HP : 0), xr = b.x1 - (R.kind === 1 ? HP : 0), up = p.shafts.filter(s => s.from === q), down = p.shafts.filter(s => s.to === q);
  // ściany: pasy od dołu (lamperia albo kafelki, potem tapeta)
  const band = (ax: number, az: number, bx: number, bz: number, cut: Cut, holes: Hole[]) => { const at = (ya: number, yb: number, s: Skin) => m.wall(ax, az, bx, bz, ya, yb, cutSkin(s, cut), holes, q.seed); let y = y0; if (look.dado) { at(y, (y = y0 + look.dado.h), look.dado.boards ? { ...look.dado.skin, turn: true } : look.dado.skin); } if (look.over) { at(y, y0 + look.over.y, look.wall); at(y0 + look.over.y, y1, look.over.skin); } else at(y, y1, look.wall); };
  band(xl, BACK, xr, BACK, 0, []); band(xl, 0, xl, BACK, L.kind, L.door ? [[D0, y0, D1, y0 + DOOR.h]] : []); band(xr, BACK, xr, 0, R.kind, R.door ? [[-BACK - D1, y0, -BACK - D0, y0 + DOOR.h]] : []);
  // listwy przy podłodze, nad lamperią i pod sufitem
  const trim: Skin = { t: 'drewno', c: look.trim, s: 1.2, vary: 0.1 }, plast: Skin = { t: 'tynk', c: '#a39a84', s: 1.5 }, wet = look.wall.t === 'kafelki';
  const strip = (y: number, h: number, d: number, s: Skin, door: boolean) => { m.box((xl + xr) / 2, y, BACK + d / 2, xr - xl, h, d, s, { grain: 0, skip: 'lrb' }); for (const [x, k, sg] of [[xl, L, 1], [xr, R, -1]] as const) { const z = (a: number, e: number) => m.box(x + (sg * d) / 2, y, -(a + e) / 2, d, h, e - a, cutSkin(s, k.kind), { grain: 2, skip: 'b' }); if (door && k.door) { z(0.05, D0 - 0.09); z(D1 + 0.09, -BACK); } else z(0.05, -BACK); } };
  const goly = wet || r.pattern === 'cegla' || r.pattern === 'kamien' || r.pattern === 'wegiel', dado = look.dado, over = look.over; if (!goly) strip(y0 + 0.07, 0.14, 0.03, r.pattern === 'blacha' ? { ...trim, t: 'blacha' } : trim, true);
  if (dado) dado.linia ? strip(y0 + dado.h, 0.03, 0.008, { t: 'tynk', c: dado.linia, s: 1.2, gloss: 0.6 }, true) : strip(y0 + dado.h, 0.06, 0.05, dado.boards ? trim : { ...trim, c: shade(look.trim, 0.7) }, true); if (over) over.listwa ? strip(y0 + over.y, 0.075, 0.055, over.listwa, over.y < DOOR.h) : strip(y0 + over.y, 0.05, 0.03, { t: 'kafelki', c: shade(look.wall.c, 0.45), s: 1.2, gloss: 0.6 }, true);
  if (look.pas) pas(look.pas, m, xl, xr, y0, L.kind, R.kind); if (look.obudowa) obudowa(p, q, m, xl, xr, [...up, ...down]);
  if (r.pattern === 'blacha') for (const h of [1.18, 2.36]) strip(y0 + h, 0.09, 0.05, { t: 'blacha', c: '#5c4a40', s: 0.9 }, h < DOOR.h);
  if (look.crown) { strip(y1 - 0.05, 0.1, 0.07, plast, false); if (look.crown > 1) { strip(y1 - 0.13, 0.06, 0.12, plast, false); for (let x = xl + 0.14; x < xr - 0.1; x += 0.2) m.box(x, y1 - 0.2, BACK + 0.05, 0.09, 0.09, 0.08, plast, { skip: 'b' }); } }
  if (look.dado?.boards) for (let x = xl + 0.5; x < xr - 0.3; x += 0.62) m.box(x, y0 + 0.56, BACK + 0.014, 0.4, 0.66, 0.028, { ...look.dado.skin, t: 'drewno', vary: 0.14 }, { bevel: 0.012, skip: 'b', grain: 1 });
  floor(q, m, xl, xr, down); ceiling(p, q, m, xl, xr, up);
  // ościeżnice: stoją zawsze, także gdy ściana się cofa
  for (const [k, x, own] of [[L, b.x0, L.kind !== 1], [R, b.x1, true]] as const) if (k.door && own) { const w = k.kind === 1 ? 0.27 : p.st.T + 0.1, cx = k.kind === 1 ? x : x + (k.kind === 2 ? -p.st.T / 2 : p.st.T / 2), f: Skin = { t: 'drewno', c: shade(look.trim, 1.1), s: 1.3 }; for (const z of [-D0 + 0.05, -D1 - 0.05]) m.box(cx, y0 + DOOR.h / 2, z, w, DOOR.h, 0.1, f, { bevel: 0.015 }); m.box(cx, y0 + DOOR.h + 0.05, Z.door, w + 0.03, 0.12, DOOR.w + 0.24, f, { bevel: 0.02, grain: 2 }); m.box(cx, y0 + 0.012, Z.door, w, 0.03, DOOR.w, { ...f, c: shade(look.trim, 0.8) }, { grain: 2 }); }
  const taken: [number, number][] = []; PLACES[p.lv.id]?.dress?.({ p, q, m, id: r.id, y0, xl, xr, free: (low = 1.75) => wolne(p, q, xl, xr, low, taken), take: (a, e) => { taken.push([a, e]); } });
  ozdoby(p, q, m, xl, xr, taken);
}

/** Malowany pas z wycinanek na trzech ścianach: na przemian koguty i rozety. */
function pas(o: { y: number; h: number; skin: Skin }, m: Mason, xl: number, xr: number, y0: number, cl: Cut, cr: Cut) {
  const ya = y0 + o.y, yb = ya + o.h, d = 0.006, run = (len: number, cut: Cut, at: (u: number) => readonly [number, number], k0: number) => { const n = Math.max(1, Math.round(len / (o.h * 2))); for (let i = 0; i < n; i++) { const a = at((i / n) * len), b = at(((i + 1) / n) * len), v = (i + k0) % 2 ? 0.004 : 0.504; m.quad([a[0], ya, a[1]], [b[0], ya, b[1]], [b[0], yb, b[1]], [a[0], yb, a[1]], cutSkin(o.skin, cut), [0, v, 1, v + 0.492]); } };
  run(xr - xl, 0, u => [xl + u, BACK + d], 0); run(-BACK, cl, u => [xl + d, -u], 1); run(-BACK, cr, u => [xr - d, BACK + u], 1);
}
/** Obudowa chodnika: stalowe łuki od spągu po strop, między nimi okorowane stemple. Za meblem łuk zaczyna się nad jego wierzchem. */
function obudowa(p: Plan, q: RoomPlan, m: Mason, xl: number, xr: number, dziury: Shaft[]) {
  const { y0, y1 } = q.b, st: Skin = { t: 'tynk', c: '#6a564c', s: 0.7, gloss: 0.55, vary: 0.12 }, dr: Skin = { t: 'kora', c: '#8a725a', s: 0.8, vary: 0.2 }, wierzch = (x: number) => Math.max(0, ...q.r.props.map(o => { const i = PROPS[o.kind]; return Math.abs(q.b.x0 + o.x * S - x) < (i.w * S) / 2 + 0.1 ? (i.lift + i.h) * S : 0; })), n = Math.max(2, Math.round((xr - xl) / 1.55)), X: number[] = [];
  for (let i = 0; i < n; i++) { const x = xl + ((i + 0.5) * (xr - xl)) / n; if (!dziury.some(h => x > h.x0 - 0.2 && x < h.x1 + 0.2)) X.push(x); }
  for (const x of X) { const h = wierzch(x), P: [number, number][] = []; if (h < 2.1) P.push([y0 + h, BACK + 0.07], [y0 + Math.max(1.5, h + 0.1), BACK + 0.09]); for (let k = 0; k <= 6; k++) { const a = (k / 6) * 1.5708; P.push([y1 - 1.05 + 0.98 * Math.sin(a), BACK + 0.1 + 1.15 * (1 - Math.cos(a))]); } P.push([y1 - 0.055, m.R(-0.25, -0.05)]);
    for (let k = 0; k + 1 < P.length; k++) for (const e of [-1, 1]) m.beam([x + e * 0.045, P[k][0], P[k][1]], [x + e * 0.045, P[k + 1][0], P[k + 1][1]], 0.034, 0.11, st, {}); const yk = y1 - 0.62; for (const dy of [0, 0.24]) m.box(x, yk - dy, BACK + 0.17, 0.2, 0.05, 0.15, { ...st, c: '#4c4340' }, { bevel: 0.01 }); }
  for (let i = 0; i + 1 < X.length; i++) for (let k = 0; k < 4; k++) if (m.rnd() < 0.72) { const z = -3.1 + k * 0.78 + m.R(-0.1, 0.1); m.tube([[X[i], y1 - 0.03, z], [(X[i] + X[i + 1]) / 2, y1 - 0.05 - m.R(0, 0.05), z + m.R(-0.04, 0.04)], [X[i + 1], y1 - 0.03, z]], m.R(0.04, 0.065), dr, 6, false); }
}

/** Faktura podłogi, jej połysk i miejsce, w którym zaczyna się wyłamany brzeg. */
const PODLOGI: Record<FloorKind, { t: Layer; s: number; gloss: number; z: number }> = {
  deski: { t: 'deski', s: 1.6, gloss: 0.35, z: -0.6 }, parkiet: { t: 'parkiet', s: 1.5, gloss: 0.6, z: -0.27 }, jodelka: { t: 'jodelka', s: 1.5, gloss: 0.62, z: -0.27 }, panele: { t: 'panele', s: 1.3, gloss: 0.55, z: -0.4 }, posadzka: { t: 'posadzka', s: 1.5, gloss: 0.7, z: -0.32 }, kafelki: { t: 'kafelki', s: 1.6, gloss: 0.6, z: -0.32 },
  lastryko: { t: 'lastryko', s: 2, gloss: 0.72, z: 0.02 }, gumolit: { t: 'gumolit', s: 1.7, gloss: 0.6, z: -0.3 }, lino: { t: 'lino', s: 1.8, gloss: 0.6, z: -0.32 }, plyty: { t: 'plyty', s: 2.1, gloss: 0.4, z: -0.32 }, hala: { t: 'hala', s: 3, gloss: 0.5, z: 0.02 }, beton: { t: 'beton', s: 2.4, gloss: 0.4, z: 0.02 }, klepisko: { t: 'klepisko', s: 1.8, gloss: 0, z: 0.02 },
};
function floor(q: RoomPlan, m: Mason, xl: number, xr: number, shafts: Shaft[]) {
  const { b, look } = q, y = b.y0, k = look.floor, c = look.floorC, holes = shafts.map((s): Hole => [s.x0, s.z0, s.x1, s.z1]), R = (a: number, e: number) => m.R(a, e), { z: z1, ...o } = PODLOGI[k], S1: Skin = { ...o, c }; m.plate(xl, xr, BACK, z1, y, true, S1, holes);
  if (z1 < 0) m.plate(xl, xr, z1 - 0.02, 0, y - 0.05, true, { t: 'sloma', c: '#5d4e38', s: 1.1 });
  if (k === 'deski') for (let i = 0; i < 3; i++) { const z = -0.5 + i * 0.2; for (let x = xl; x < xr - 0.05; ) { const w = Math.min(xr - x, R(1.1, 2.7)), brk = i === 2 && m.rnd() < 0.26; if (!brk) { const w2 = i === 2 && m.rnd() < 0.3 ? w * R(0.5, 0.85) : w; m.box(x + w2 / 2, y - 0.022 + R(-0.004, 0.006), z + (i === 2 ? R(-0.02, 0.05) : 0), w2 - 0.012, 0.045, 0.192, { t: 'drewno', c, s: 1.5, vary: 0.2, gloss: 0.3 }, { grain: 0, rot: i === 2 ? [R(-2, 2), R(-1.6, 1.6), R(-0.6, 0.6)] : undefined, jit: i === 2 ? 0.012 : 0 }); } x += w; } }
  else if (k === 'parkiet' || k === 'jodelka') for (let i = 0; i < 2; i++) for (let x = xl; x < xr - 0.05; x += 0.33) { if (m.rnd() < (i ? 0.24 : 0.04)) continue; m.box(Math.min(xr - 0.16, x + 0.16) + R(-0.01, 0.01), y - 0.018, -0.205 + i * 0.135 + (i ? R(-0.02, 0.04) : 0), 0.318, 0.035, 0.128, { t: 'drewno', c, s: 1.3, vary: 0.22, gloss: 0.5 }, { grain: 0, rot: i ? [0, R(-5, 5), 0] : undefined }); }
  else if (k === 'panele') for (let i = 0; i < 2; i++) for (let x = xl - R(0, 0.8); x < xr - 0.05; ) { const x1 = Math.max(xl, x), w = Math.min(xr, x + 1.28) - x1; x += 1.29; if (w < 0.06 || (i && m.rnd() < 0.22)) continue; m.box(x1 + w / 2, y - 0.008 + (i ? R(0, 0.012) : 0), -0.31 + i * 0.165 + (i ? R(0, 0.05) : 0), w - 0.006, 0.018, 0.158, { t: 'panele', c, s: 1.3, vary: 0.1, gloss: 0.5 }, { grain: 0, rot: i ? [R(-3, 1), R(-1.5, 1.5), R(-0.5, 0.5)] : undefined }); } // zamki puściły, deska przy brzegu stoi dęba
  else if (k === 'gumolit') m.sheet(Math.round((xr - xl) / 0.16), 3, (u, v) => { const x = xl + u * (xr - xl), l = 0.16 + 0.12 * Math.sin(x * 2.1 + q.seed) * Math.sin(x * 0.7 + 1) + 0.03 * Math.sin(x * 9), up = v * v * (0.035 + 0.045 * Math.max(0, Math.sin(x * 1.3 + q.seed * 2))); return [x, y + up, z1 + v * l]; }, S1, (_u, _v, e) => [e[0] / o.s, -e[2] / o.s], (_u, v) => 1 - 0.3 * v, true); // brzeg wykładziny zadarty i popękany
  else if (z1 < 0) for (let x = xl; x < xr - 0.05; x += 0.3) { const w = Math.min(0.29, xr - x), d = R(0.2, 0.36); if (m.rnd() < 0.12) continue; m.box(x + w / 2, y - 0.018, -0.33 + d / 2, w, 0.036, d, { ...S1, vary: 0.2 }, { rot: [R(-1, 2), R(-3, 3), 0], jit: 0.015 }); }
}
/** Belki stropu: te same x co w przekroju. */
export const joists = (t: { x0: number; x1: number }) => { const n = Math.max(2, Math.round((t.x1 - t.x0) / 0.86)), out: number[] = []; for (let i = 0; i <= n; i++) out.push(t.x0 + 0.12 + ((t.x1 - t.x0 - 0.24) * i) / n); return out; };
function ceiling(p: Plan, q: RoomPlan, m: Mason, xl: number, xr: number, shafts: Shaft[]) {
  const { b, look } = q, y = b.y1, holes = shafts.map((s): Hole => [s.x0, s.z0, s.x1, s.z1]), tier = p.tiers.find(t => t.rooms.includes(q))!, wood = shade(p.st.wood, 0.8); const s: Skin = look.ceil === 'skala' ? { t: 'skala', c: look.wall.c, s: 2.2, gloss: 0.5 } : look.ceil === 'beton' ? { t: 'beton', c: look.ceilC, s: 2.6 } : look.ceil === 'tynk' ? { t: 'tynk', c: look.ceilC, s: 2.1, wear: p.st.wear * 0.95 } : { t: 'deski', c: shade(p.st.wood, 0.95), s: 1.7 }; m.plate(xl, xr, BACK, 0, y, false, s, holes);
  if (look.ceil === 'belki' || look.ceil === 'deski') for (const x of joists(tier)) { if (x < xl + 0.05 || x > xr - 0.05) continue; const h = holes.find(o => x > o[0] - 0.08 && x < o[2] + 0.08), seg: [number, number][] = h ? [[BACK, h[1] - 0.04], [h[3] + 0.04, m.R(0, 0.14)]] : [[BACK, m.R(0, 0.14)]]; for (const [a, e] of seg) m.box(x, y - 0.065, (a + e) / 2, 0.15, 0.15, e - a, { t: 'drewno', c: wood, s: 1.5, vary: 0.14 }, { grain: 2, bevel: 0.018, skip: 'bu' }); if (h) for (const zz of [h[1] - 0.05, h[3] + 0.05]) m.box((h[0] + h[2]) / 2, y - 0.065, zz, h[2] - h[0] + 0.2, 0.15, 0.12, { t: 'drewno', c: wood, s: 1.5 }, { grain: 0, bevel: 0.015 }); }
  if (look.crown > 1) for (const l of q.lamps.length ? q.lamps : []) { m.lathe([[0.02, -0.07], [0.12, -0.06], [0.16, -0.035], [0.3, -0.03], [0.34, 0]].map(a => [a[0], a[1]] as const).reverse().map(a => a), l.x, y, l.z, { t: 'tynk', c: '#aaa189', s: 1 }, 20); }
}

// ------------------------------------------------------------------ przekrój i elewacja
const rag = (m: Mason, a = -0.03, b = 0.15) => m.R(a, b);
/** Przednia krawędź pionowej ściany: cegły, bale albo pustaki, każdy ułamany inaczej, i tynk po bokach. */
function edge(p: Plan, m: Mason, x: number, w: number, y0: number, y1: number, cut: Cut, cellar: boolean, faces: [string | null, string | null]) {
  const st = p.st, logs = st.outer.t === 'deski' && !cellar, core = cellar ? 'kamien' : st.core, h = logs ? 0.28 : core === 'cegla' ? 0.12 : core === 'beton' ? 0.55 : 0.24, tint = logs ? shade(st.wood, 1.15) : cellar ? '#8d8983' : st.coreTint;
  if (logs && w < 0.3) { for (const [yy, hh] of [[y0 + 0.08, 0.16], [y1 - 0.08, 0.16]]) m.box(x, yy, -0.1, w * 0.8, hh, 0.36, { t: 'czolo', c: tint, s: 0.5, cut, vary: 0.1 }, { jit: 0.01 }); for (let y = y0 + 0.16; y < y1 - 0.17; y += 0.24) m.box(x + m.R(-0.01, 0.01), y + 0.12, -0.12 + rag(m) / 2, w * 0.62, 0.23, 0.3 + rag(m), { t: 'sloma', c: '#a18a5e', s: 0.7, cut, vary: 0.16 }, { jit: 0.02 }); }
  else { const cols = w > 0.3 ? 2 : 1; let i = 0; for (let y = y0; y < y1 - 0.02; y += h, i++) { const hh = Math.min(h, y1 - y); if (logs || core === 'beton') { const f = rag(m, 0, 0.12); m.box(x, y + hh / 2, -0.2 + f / 2, w * 0.96, hh - 0.012, 0.4 + f, { t: logs ? 'czolo' : 'beton', c: tint, s: logs ? 0.34 : 1.4, cut, vary: 0.12 }, { bevel: logs ? 0.03 : 0.01, jit: 0.008 }); continue; } const off = i % 2 ? 0.5 : 0; for (let k = -1; k < cols * 1.5; k++) { const cw = w / 1.5, xa = Math.max(-w / 2, -w / 2 + (k + off) * cw), xb = Math.min(w / 2, -w / 2 + (k + 1 + off) * cw); if (xb - xa < 0.03) continue; const f = rag(m, -0.05, 0.17); m.box(x + (xa + xb) / 2, y + hh / 2, -0.2 + f / 2, xb - xa - 0.012, hh - 0.012, 0.4 + f, { t: core, c: tint, s: 1.1, cut, vary: 0.24 }, { jit: 0.008 }); } } if (core !== 'beton') m.wall(x - w / 2, -0.09, x + w / 2, -0.09, y0, y1, { t: 'tynk', c: '#7c7568', s: 1.2, cut }); }
  faces.forEach((c, i) => { if (!c) return; const sx = x + (i ? 1 : -1) * (w / 2 + 0.005); for (let y = y0; y < y1 - 0.02; ) { const hh = Math.min(y1 - y, m.R(0.18, 0.5)); m.box(sx, y + hh / 2, -0.15 + rag(m, -0.04, 0.09) / 2, 0.03, hh + 0.004, 0.3 + rag(m, -0.04, 0.09), { t: 'tynk', c, s: 1.2, cut, vary: 0.1 }); y += hh; } });
}
/** Strop w przekroju: belki i polepa ze słomą albo beton z prętami. */
function slabEdge(p: Plan, m: Mason, x0: number, x1: number, y: number, cellar: boolean) {
  const st = p.st, base = y - SLAB3;
  if (st.slab === 'belki') {
    m.sheet(Math.round((x1 - x0) / 0.16), 3, (u, v) => [x0 + u * (x1 - x0), base + v * SLAB3, -0.05 + 0.05 * Math.sin(u * 91 + v * 7) * Math.sin(u * 37 + v * 3)], { t: 'sloma', c: '#8e7a55', s: 0.95 }, undefined, (_u, v) => 0.62 + 0.4 * v);
    for (const x of joists({ x0: x0 + 0.1, x1: x1 - 0.1 })) { const f = m.R(0.06, 0.24); m.box(x, y - 0.145, -0.3 + f / 2, 0.17, 0.19, 0.6 + f, { t: 'czolo', c: shade(st.wood, 1.35), s: 0.3, vary: 0.16 }, { bevel: 0.018, jit: 0.008, rot: [0, m.R(-2, 2), 0] }); }
    for (let x = x0; x < x1 - 0.05; ) { const w = Math.min(x1 - x, m.R(0.12, 0.6)); if (m.rnd() < 0.82) m.box(x + w / 2, base + 0.012, -0.15 + m.R(-0.05, 0.1) / 2, w, 0.035, 0.3 + m.R(-0.05, 0.1), { t: 'tynk', c: cellar ? '#7c7466' : '#a49b88', s: 1, vary: 0.14 }); else for (let k = 0; k < w / 0.03; k++) m.tube([[x + k * 0.03, base + 0.015, -0.1], [x + k * 0.03 + m.R(-0.02, 0.02), base + m.R(-0.06, 0.01), m.R(0.02, 0.2)]], 0.007, { t: 'sloma', c: '#b09a68', s: 0.4, vary: 0.2 }, 3, false); x += w; }
  } else {
    for (let x = x0; x < x1 - 0.05; ) { const w = Math.min(x1 - x, m.R(0.35, 1.2)), f = m.R(-0.02, 0.13); m.box(x + w / 2, y - SLAB3 / 2 - 0.01, -0.25 + f / 2, w + 0.004, SLAB3 - 0.02, 0.5 + f, { t: 'beton', c: '#73736f', s: 1.3, vary: 0.14 }, { jit: 0.014 }); x += w; }
    for (let x = x0 + 0.2; x < x1; x += m.R(0.28, 0.6)) { const yy = y - (m.rnd() < 0.5 ? 0.07 : 0.22), l = m.R(0.16, 0.5), a = m.R(-0.3, 0.3); m.tube([[x, yy, 0], [x + a * 0.3, yy + m.R(-0.02, 0.02), l * 0.6], [x + a * l, yy - m.R(0, 0.16), l]], 0.014, { t: 'blacha', c: '#a2603c', s: 0.5 }, 5); }
    if (!cellar) m.box((x0 + x1) / 2, y - 0.035, -0.12, x1 - x0, 0.05, 0.3, { t: 'tynk', c: '#c9c4a8', s: 0.6 }, { grain: 0 });
  }
}
/** Cała konstrukcja od zewnątrz: grube ściany, przekroje, okna w bocznych ścianach, tył domu. */
export function structure(p: Plan, m: Mason) {
  const T = p.st.T; for (const k of p.parts) { const cellar = k.floor < p.lv.ground, y0 = k.y0, y1 = y0 + FLOOR - SLAB3, lp = k.left?.look.plaster ?? null, rp = k.right?.look.plaster ?? null; if (k.kind === 1) edge(p, m, k.x, HP * 2 - 0.03, y0, y1, 1, cellar, [lp && shade(lp, 1.2), rp && shade(rp, 1.2)]); else { const left = k.kind === 2, x = k.x + (left ? -T / 2 : T / 2); edge(p, m, x, T, y0, y1, k.kind, cellar, left ? [cellar ? null : shade(p.st.outer.c, 1.1), rp && shade(rp, 1.2)] : [lp && shade(lp, 1.2), cellar ? null : shade(p.st.outer.c, 1.1)]); if (!cellar) outerWall(p, m, k, left, y0 - (k.floor > p.lv.ground ? SLAB3 : 0), y1 + 0.02); } }
  p.tiers.forEach((t, i) => { const lo = p.tiers[i - 1] as Tier | undefined, x0 = Math.min(t.x0, lo?.x0 ?? 99) - T, x1 = Math.max(t.x1, lo?.x1 ?? -99) + T; slabEdge(p, m, lo ? x0 : t.x0 - T, lo ? x1 : t.x1 + T, t.y0, t.floor <= p.lv.ground); }); const top = p.tiers[p.tiers.length - 1]; slabEdge(p, m, top.x0 - T, top.x1 + T, top.y0 + FLOOR, false);
  // tył domu: ciemna ściana z zabitymi oknami, blokuje światło z tyłu
  for (const t of p.tiers) if (t.floor >= p.lv.ground) { m.wall(t.x1 + T, BACK - 0.3, t.x0 - T, BACK - 0.3, t.y0 - SLAB3, t.y0 + FLOOR, p.st.outer); for (let x = t.x0 + 1.4; x < t.x1 - 1; x += 3) m.quad([x + 0.5, t.y0 + 1.1, BACK - 0.33], [x - 0.5, t.y0 + 1.1, BACK - 0.33], [x - 0.5, t.y0 + 2.4, BACK - 0.33], [x + 0.5, t.y0 + 2.4, BACK - 0.33], { t: 'okna', c: '#9aa0a8' }, [0, 1, 0.5, 0.5]); m.plate(t.x0 - T, t.x1 + T, BACK - 0.3, BACK, t.y0 + FLOOR, true, p.st.outer); }
}
function outerWall(p: Plan, m: Mason, k: Part, left: boolean, y0: number, y1: number) {
  const T = p.st.T, x = k.x + (left ? -T : T), base = k.floor === p.lv.ground, s: Skin = { ...p.st.outer, cut: k.kind }, zb = BACK - 0.3, hole: Hole[] = k.exit ? [left ? [zb * -1 - D1, y0, zb * -1 - D0, y0 + DOOR.h] : [D0, y0, D1, y0 + DOOR.h]] : [];
  if (left) m.wall(x, zb, x, 0.02, y0, y1, s, hole); else m.wall(x, 0.02, x, zb, y0, y1, s, hole.map(h => [h[0] + 0.02, h[1], h[2] + 0.02, h[3]] as const)); const sg = left ? -1 : 1, z = -3.35, w = 0.86, h = 1.25, yc = k.y0 + 1.75, fr: Skin = { t: 'drewno', c: shade(p.st.wood, 1.2), s: 1.2 };
  if (base) { m.box(x + sg * 0.05, k.y0 + 0.3, (zb + (k.exit ? -D1 - 0.15 : 0)) / 2, 0.14, 0.62, (k.exit ? -D1 - 0.15 : 0) - zb, { ...p.st.base, cut: k.kind }, { bevel: 0.03, grain: 2 }); if (k.exit) m.box(x + sg * 0.05, k.y0 + 0.3, -(D0 - 0.15) / 2, 0.14, 0.62, D0 - 0.15, { ...p.st.base, cut: k.kind }, { bevel: 0.03, grain: 2 }); }
  if (base && k.exit) { m.box(x + sg * 0.35, k.y0 - 0.05, Z.door, 0.8, 0.12, DOOR.w + 0.7, { t: 'kamien', c: '#8a8782', s: 1.4 }, { bevel: 0.025 }); m.box(x + sg * 0.5, k.y0 + DOOR.h + 0.36, Z.door, 1.05, 0.07, DOOR.w + 0.8, { t: 'blacha', c: '#5c5a58', s: 1.1 }, { rot: [0, 0, sg * -13] }); for (const zz of [Z.door - 0.75, Z.door + 0.75]) m.beam([x + sg * 0.05, k.y0 + DOOR.h - 0.12, zz], [x + sg * 0.85, k.y0 + DOOR.h + 0.28, zz], 0.06, 0.06, fr); }
  const i = (k.floor + (left ? 0 : 1)) % 3, uv = [[0, 0.5, 0.5, 0], [0.5, 0.5, 1, 0], [0, 1, 0.5, 0.5]][i] as [number, number, number, number], X = x + sg * 0.035, q: Skin = { t: 'okna', c: i ? '#8f97a2' : '#c8b9a0', glow: i ? 0 : 0.9, gloss: 0.6 };
  if (left) m.quad([X, yc - h / 2, z - w / 2], [X, yc - h / 2, z + w / 2], [X, yc + h / 2, z + w / 2], [X, yc + h / 2, z - w / 2], q, uv); else m.quad([X, yc - h / 2, z + w / 2], [X, yc - h / 2, z - w / 2], [X, yc + h / 2, z - w / 2], [X, yc + h / 2, z + w / 2], q, uv);
  for (const zz of [z - w / 2 - 0.05, z + w / 2 + 0.05]) m.box(X, yc, zz, 0.09, h + 0.2, 0.11, fr, { bevel: 0.012 }); for (const [yy, d] of [[yc - h / 2 - 0.05, 0.2], [yc + h / 2 + 0.05, 0.12]]) m.box(X + sg * 0.03, yy, z, d, 0.09, w + 0.32, fr, { bevel: 0.012, grain: 2 });
}
