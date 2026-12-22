import { PROPS } from '../../data/props.ts';
import { DOOR, FLOOR, S, SLAB3, Z } from '../units.ts';
import type { Cut, Mason, Skin } from './mason.ts';
import { BACK, shade, type Part, type Plan, type RoomPlan, type Shaft, type Tier } from './plan.ts';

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
  if (!wet && r.pattern !== 'cegla') strip(y0 + 0.07, 0.14, 0.03, trim, true); if (look.dado) strip(y0 + look.dado.h, 0.06, 0.05, look.dado.boards ? trim : { ...trim, c: shade(look.trim, 0.7) }, true); if (look.over) strip(y0 + look.over.y, 0.05, 0.03, { t: 'kafelki', c: shade(look.wall.c, 0.45), s: 1.2, gloss: 0.6 }, true);
  if (look.crown) { strip(y1 - 0.05, 0.1, 0.07, plast, false); if (look.crown > 1) { strip(y1 - 0.13, 0.06, 0.12, plast, false); for (let x = xl + 0.14; x < xr - 0.1; x += 0.2) m.box(x, y1 - 0.2, BACK + 0.05, 0.09, 0.09, 0.08, plast, { skip: 'b' }); } }
  if (look.dado?.boards) for (let x = xl + 0.5; x < xr - 0.3; x += 0.62) m.box(x, y0 + 0.56, BACK + 0.014, 0.4, 0.66, 0.028, { ...look.dado.skin, t: 'drewno', vary: 0.14 }, { bevel: 0.012, skip: 'b', grain: 1 });
  floor(q, m, xl, xr, down); ceiling(p, q, m, xl, xr, up);
  // ościeżnice: stoją zawsze, także gdy ściana się cofa
  for (const [k, x, own] of [[L, b.x0, L.kind !== 1], [R, b.x1, true]] as const) if (k.door && own) { const w = k.kind === 1 ? 0.27 : p.st.T + 0.1, cx = k.kind === 1 ? x : x + (k.kind === 2 ? -p.st.T / 2 : p.st.T / 2), f: Skin = { t: 'drewno', c: shade(look.trim, 1.1), s: 1.3 }; for (const z of [-D0 + 0.05, -D1 - 0.05]) m.box(cx, y0 + DOOR.h / 2, z, w, DOOR.h, 0.1, f, { bevel: 0.015 }); m.box(cx, y0 + DOOR.h + 0.05, Z.door, w + 0.03, 0.12, DOOR.w + 0.24, f, { bevel: 0.02, grain: 2 }); m.box(cx, y0 + 0.012, Z.door, w, 0.03, DOOR.w, { ...f, c: shade(look.trim, 0.8) }, { grain: 2 }); }
  dress(p, q, m, xl, xr);
}

function floor(q: RoomPlan, m: Mason, xl: number, xr: number, shafts: Shaft[]) {
  const { b, look } = q, y = b.y0, k = look.floor, c = look.floorC, holes = shafts.map((s): Hole => [s.x0, s.z0, s.x1, s.z1]), R = (a: number, e: number) => m.R(a, e);
  const S1: Skin = { deski: { t: 'deski', c, s: 1.6, gloss: 0.35 }, parkiet: { t: 'parkiet', c, s: 1.5, gloss: 0.6 }, posadzka: { t: 'posadzka', c, s: 1.5, gloss: 0.7 }, kafelki: { t: 'kafelki', c, s: 1.6, gloss: 0.6 }, klepisko: { t: 'klepisko', c, s: 1.8 }, lino: { t: 'lino', c, s: 1.8, gloss: 0.6 }, beton: { t: 'beton', c, s: 2.4, gloss: 0.4 } }[k] as Skin;
  const z1 = k === 'deski' ? -0.6 : k === 'parkiet' ? -0.27 : k === 'klepisko' || k === 'beton' ? 0.02 : -0.32; m.plate(xl, xr, BACK, z1, y, true, S1, holes);
  if (z1 < 0) m.plate(xl, xr, z1 - 0.02, 0, y - 0.05, true, { t: 'sloma', c: '#5d4e38', s: 1.1 });
  if (k === 'deski') for (let i = 0; i < 3; i++) { const z = -0.5 + i * 0.2; for (let x = xl; x < xr - 0.05; ) { const w = Math.min(xr - x, R(1.1, 2.7)), brk = i === 2 && m.rnd() < 0.26; if (!brk) { const w2 = i === 2 && m.rnd() < 0.3 ? w * R(0.5, 0.85) : w; m.box(x + w2 / 2, y - 0.022 + R(-0.004, 0.006), z + (i === 2 ? R(-0.02, 0.05) : 0), w2 - 0.012, 0.045, 0.192, { t: 'drewno', c, s: 1.5, vary: 0.2, gloss: 0.3 }, { grain: 0, rot: i === 2 ? [R(-2, 2), R(-1.6, 1.6), R(-0.6, 0.6)] : undefined, jit: i === 2 ? 0.012 : 0 }); } x += w; } }
  else if (k === 'parkiet') for (let i = 0; i < 2; i++) for (let x = xl; x < xr - 0.05; x += 0.33) { if (m.rnd() < (i ? 0.24 : 0.04)) continue; m.box(Math.min(xr - 0.16, x + 0.16) + R(-0.01, 0.01), y - 0.018, -0.205 + i * 0.135 + (i ? R(-0.02, 0.04) : 0), 0.318, 0.035, 0.128, { t: 'drewno', c, s: 1.3, vary: 0.22, gloss: 0.5 }, { grain: 0, rot: i ? [0, R(-5, 5), 0] : undefined }); }
  else if (z1 < 0) for (let x = xl; x < xr - 0.05; x += 0.3) { const w = Math.min(0.29, xr - x), d = R(0.2, 0.36); if (m.rnd() < 0.12) continue; m.box(x + w / 2, y - 0.018, -0.33 + d / 2, w, 0.036, d, { ...S1, vary: 0.2 }, { rot: [R(-1, 2), R(-3, 3), 0], jit: 0.015 }); }
}
/** Belki stropu: te same x co w przekroju. */
export const joists = (t: { x0: number; x1: number }) => { const n = Math.max(2, Math.round((t.x1 - t.x0) / 0.86)), out: number[] = []; for (let i = 0; i <= n; i++) out.push(t.x0 + 0.12 + ((t.x1 - t.x0 - 0.24) * i) / n); return out; };
function ceiling(p: Plan, q: RoomPlan, m: Mason, xl: number, xr: number, shafts: Shaft[]) {
  const { b, look } = q, y = b.y1, holes = shafts.map((s): Hole => [s.x0, s.z0, s.x1, s.z1]), tier = p.tiers.find(t => t.rooms.includes(q))!, wood = shade(p.st.wood, 0.8); const s: Skin = look.ceil === 'beton' ? { t: 'beton', c: look.ceilC, s: 2.6 } : look.ceil === 'tynk' ? { t: 'tynk', c: look.ceilC, s: 2.1, wear: p.st.wear * 0.95 } : { t: 'deski', c: shade(p.st.wood, 0.95), s: 1.7 }; m.plate(xl, xr, BACK, 0, y, false, s, holes);
  if (look.ceil === 'belki' || look.ceil === 'deski') for (const x of joists(tier)) { if (x < xl + 0.05 || x > xr - 0.05) continue; const h = holes.find(o => x > o[0] - 0.08 && x < o[2] + 0.08), seg: [number, number][] = h ? [[BACK, h[1] - 0.04], [h[3] + 0.04, m.R(0, 0.14)]] : [[BACK, m.R(0, 0.14)]]; for (const [a, e] of seg) m.box(x, y - 0.065, (a + e) / 2, 0.15, 0.15, e - a, { t: 'drewno', c: wood, s: 1.5, vary: 0.14 }, { grain: 2, bevel: 0.018, skip: 'bu' }); if (h) for (const zz of [h[1] - 0.05, h[3] + 0.05]) m.box((h[0] + h[2]) / 2, y - 0.065, zz, h[2] - h[0] + 0.2, 0.15, 0.12, { t: 'drewno', c: wood, s: 1.5 }, { grain: 0, bevel: 0.015 }); }
  if (look.crown > 1) for (const l of q.lamps.length ? q.lamps : []) { m.lathe([[0.02, -0.07], [0.12, -0.06], [0.16, -0.035], [0.3, -0.03], [0.34, 0]].map(a => [a[0], a[1]] as const).reverse().map(a => a), l.x, y, l.z, { t: 'tynk', c: '#aaa189', s: 1 }, 20); }
}

/** Wolne kawałki tylnej ściany między meblami, talizmanem i schodami. */
function gaps(p: Plan, q: RoomPlan, xl: number, xr: number, low: number): [number, number][] {
  const used: [number, number][] = q.r.props.filter(o => PROPS[o.kind].lift * S + PROPS[o.kind].h * S > low).map(o => { const x = q.b.x0 + o.x * S, w = (PROPS[o.kind].w * S) / 2 + 0.12; return [x - w, x + w]; }); if (p.lv.seal.room === q.r.id) { const x = q.b.x0 + p.lv.seal.x * S; used.push([x - 0.62, x + 0.62]); }
  used.sort((a, b) => a[0] - b[0]); const out: [number, number][] = []; let x = xl + 0.2; for (const u of [...used, [xr - 0.2, xr]] as [number, number][]) { if (u[0] - x > 0.45) out.push([x, u[0]]); x = Math.max(x, u[1]); } return out;
}
/** Ślady po obrazach, krzywe portrety bez twarzy, półki, zioła pod belkami, wieszaki. */
function dress(p: Plan, q: RoomPlan, m: Mason, xl: number, xr: number) {
  const { b, look, r } = q, y0 = b.y0, wall = look.over?.skin ?? look.wall, modern = p.lv.id === 'deweloper', cellar = r.floor < p.lv.ground, R = (a: number, e: number) => m.R(a, e), used = new Set<number>(), beds = r.props.filter(o => o.kind === 'lozko').map(o => b.x0 + o.x * S); // nad łóżkiem wisi makatka do 1.6 m
  for (const [a, e] of gaps(p, q, xl, xr, 1.75)) for (let x = a + 0.35; x < e - 0.25; x += R(1.15, 1.9)) { const bed = beds.some(q => Math.abs(q - x) < 1.1), clear = (h: number) => (bed ? Math.max(y, y0 + 1.7 + h / 2) : y);
    let k = Math.floor(R(0, 5.99)); if (used.has(k)) k = (k + 1) % 6; used.add(k); if (used.size > 4) used.clear(); const y = y0 + R(1.85, 2.15); if (cellar || r.id === 'serwery' || r.id === 'garaz') k = k % 2 ? 5 : 3; if (bed && k === 5) k = 2;
    if (k < 2 && wall.t !== 'tynk' && !look.over) { // ślad po obrazie: tapeta pod nim nie wyblakła
      const w = R(0.42, 0.62), h = R(0.5, 0.74), z = BACK + 0.004, kk = 1 / (wall.s ?? 1.6), yy = clear(h + 0.04); const u = (q.seed + x - w / 2) * kk; m.quad([x - w / 2 - 0.02, yy - h / 2 - 0.02, z], [x + w / 2 + 0.02, yy - h / 2 - 0.02, z], [x + w / 2 + 0.02, yy + h / 2 + 0.02, z], [x - w / 2 - 0.02, yy + h / 2 + 0.02, z], { t: 'tynk', c: shade(wall.c, 0.62, 0.7), s: 1 }); m.quad([x - w / 2, yy - h / 2, z + 0.002], [x + w / 2, yy - h / 2, z + 0.002], [x + w / 2, yy + h / 2, z + 0.002], [x - w / 2, yy + h / 2, z + 0.002], { ...wall, wear: 0, c: shade(wall.c, 1.14, 1.12) }, [u, (yy - h / 2) * kk, u + w * kk, (yy + h / 2) * kk]); m.box(x, yy + h / 2 + 0.05, z + 0.03, 0.02, 0.02, 0.06, { t: 'blacha', c: '#6a625a' });
    } else if (k < 4 && !cellar) { // krzywy obrazek
      const i = Math.floor(R(0, 3.99)), w = R(0.34, 0.48), h = w * R(1.15, 1.3), rz = R(-9, 9), u = (i % 2) * 0.5, v = i < 2 ? 0 : 0.5, yy = clear(h + 0.18); m.box(x, yy, BACK + 0.035, w + 0.1, h + 0.1, 0.05, { t: 'drewno', c: modern ? '#2c2e33' : shade(look.trim, i % 2 ? 1.2 : 0.8), s: 0.8 }, { rot: [2, 0, rz], bevel: 0.016, skip: 'b' }); m.box(x, yy, BACK + 0.045, w, h, 0.04, { t: 'obrazki', c: '#b5ada0', s: 1, gloss: 0.5 }, { rot: [2, 0, rz], skip: 'blrud', face: [u + 0.02, v + 0.48, u + 0.48, v + 0.02] });
    } else if (k === 4 || cellar) { // półka z gratami
      const w = Math.min(0.9, e - a), yy = y0 + 1.75; m.box(x, yy, BACK + 0.13, w, 0.035, 0.24, { t: 'drewno', c: look.trim, s: 1.2 }, { rot: [0, 0, R(-3, 3)], bevel: 0.006 }); for (let i = 0; i < 5; i++) { const xx = x - w / 2 + 0.1 + (i * (w - 0.2)) / 4, h = R(0.1, 0.26), rr = R(0.03, 0.055), c = ['#5b6b58', '#6e4b36', '#7a7565', '#39424a', '#7d6a48'][Math.floor(R(0, 4.99))]; if (m.rnd() < 0.75) m.lathe([[0.001, 0], [rr, 0.004], [rr, h * 0.65], [rr * 0.45, h * 0.82], [rr * 0.5, h], [0.001, h]], xx, yy + 0.018, BACK + R(0.08, 0.18), { t: 'tynk', c, s: 0.6, gloss: 0.8 }, 9); }
    } else { // wieszak z czymś, co wygląda jak ktoś
      m.box(x, y0 + 1.95, BACK + 0.02, 0.6, 0.09, 0.03, { t: 'drewno', c: look.trim, s: 1 }, { bevel: 0.006 }); for (const dx of [-0.2, 0, 0.2]) m.box(x + dx, y0 + 1.93, BACK + 0.07, 0.02, 0.02, 0.09, { t: 'blacha', c: '#544c46' }); if (m.rnd() < 0.6 && !modern) m.sheet(8, 6, (u, v) => { const an = (u - 0.5) * 2.6, w = 0.1 + 0.14 * (1 - v) + 0.02 * Math.sin(u * 19); return [x + Math.sin(an) * w, y0 + 0.75 + v * 1.17, BACK + 0.03 + Math.cos(an) * w * 0.8]; }, { t: 'tynk', c: '#3d3a38', s: 0.7, wind: 0.004 }, undefined, u => 0.7 + 0.5 * Math.abs(Math.sin(u * 14)));
    }
  }
  // suszone zioła i czosnek pod belkami
  if (!modern && (look.ceil === 'belki' || look.ceil === 'deski')) for (let i = 0; i < Math.round((xr - xl) * 0.55); i++) { const x = R(xl + 0.4, xr - 0.4), z = R(-4, -2.9), L = R(0.28, 0.55), y = b.y1 - 0.12, c = ['#6b6a40', '#7d6a3c', '#5b4a52', '#8a7a58'][i % 4]; m.tube([[x, y, z], [x, y - 0.12, z]], 0.006, { t: 'sloma', c: '#8a7a58', s: 0.4 }, 4, false); for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.28, dx = Math.cos(a) * 0.07, dz = Math.sin(a) * 0.07; m.tube([[x, y - 0.1, z], [x + dx * 0.5, y - 0.1 - L * 0.5, z + dz * 0.5], [x + dx, y - 0.1 - L, z + dz]], u => 0.012 + 0.022 * u, { t: 'sloma', c, s: 0.35, wind: 0.008, vary: 0.2 }, 4, false); } }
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
