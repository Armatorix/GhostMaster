import type { IUniform } from 'three';
import { OUT } from '../../cell.ts';
import { FLOOR } from '../../units.ts';
import { Mason, type P3, type Skin } from '../mason.ts';
import { BACK } from '../plan.ts';
import type { RoofCtx } from '../roof.ts';
import { BLACHA, PAPA, PLASTIK, ZELAZO, flaga, koza, zwis } from './wiejskie.ts';

const CEGLA: Skin = { t: 'cegla', c: '#8c6a5c', s: 1.4, vary: 0.05 }, TYNK: Skin = { t: 'tynk', c: '#9a8d76', s: 1.8, wear: 0.7 }, CZERW: Skin = { t: 'tynk', c: '#6e2a22', s: 1.2, gloss: 0.5 }, WAZ: Skin = { t: 'tynk', c: '#a69a7c', s: 0.5, wind: 0.018, vary: 0.06 };

/** Płaski dach remizy: attyka, litery na ruszcie, wieża do suszenia węży z syreną, taras po imprezie i maszt. */
export function remizaDach(c: RoofCtx): number {
  const { p, m, yb, obj, jobs, paps, smoke, beams } = c, t = p.tiers[2], lo = p.tiers[1], T = p.st.T, zb = BACK - 0.3, y1 = lo.y0 + FLOOR, XL = lo.x0 - T, XR = lo.x1 + T, xl = t.x0 - T, xr = t.x1 + T;
  // papa, attyka i blaszane czapki; jedna się odgięła
  m.plate(xl, xr, zb, 0.05, yb, true, PAPA); for (const [a, b] of [[XL, xl], [xr, XR]]) m.plate(a, b, zb, 0.05, y1 + 0.004, true, { ...PAPA, c: '#4a4a4c' });
  const mur = (x0: number, x1: number, z0: number, z1: number, y: number, h: number) => { m.box((x0 + x1) / 2, y + h / 2, (z0 + z1) / 2, x1 - x0, h, z1 - z0, TYNK, { bevel: 0.015 }); m.box((x0 + x1) / 2, y + h + 0.025, (z0 + z1) / 2, x1 - x0 + 0.12, 0.05, z1 - z0 + 0.12, BLACHA, { bevel: 0.01 }); };
  mur(xl, xl + 0.3, zb, 0.04, yb, 0.52); mur(xr - 0.3, xr, zb, 0.04, yb, 0.52); mur(xl + 0.3, xr - 0.3, zb, zb + 0.28, yb, 0.52); mur(XR - 0.24, XR, zb, 0.04, y1, 0.34); mur(xr, XR - 0.24, zb, zb + 0.24, y1, 0.34);
  m.box(xl + 0.9, yb + 0.7, zb + 0.1, 1.3, 0.03, 0.3, BLACHA, { rot: [0, 0, 16] }); for (let i = 0; i < 3; i++) m.plate(xl + 1.4 + i * 3.7, xl + 1.46 + i * 3.7, zb + 0.3, 0.03, yb + 0.006, true, { ...PAPA, c: '#222326' });
  // piłki, które tu wpadły i nikt po nie nie wszedł, bo drabina jest „do pożaru”
  for (const [x, z, q] of [[xl + 1.1, -0.5, '#8b8471'], [xl + 1.45, -0.9, '#6a3d32'], [xr - 2.3, -0.42, '#8b8471']] as const) m.blob(x, yb + 0.115, z, 0.115, 0.115, 0.115, { t: 'tynk', c: q, s: 0.3 }, 9, 0.01);
  litery(c, (xl + xr) / 2 + 0.1, yb);
  wieza(c, XL + 0.08, y1);
  taras(c, xr, XR, y1);
  // komin kuchni: blaszana rura z kolankiem, pachnie rosołem
  { const x = xr + 0.55, z = -3.7; m.box(x, y1 + 0.35, z, 0.7, 0.7, 0.7, CEGLA); m.lathe([[0.19, 0], [0.19, 2.5], [0.23, 2.52], [0.23, 2.62]], x, y1 + 0.7, z, BLACHA, 12); m.lathe([[0.36, 3.02], [0.2, 3.16], [0.001, 3.24]], x, y1 + 0.5, z, BLACHA, 12); for (const a of [0.4, 2.5, 4.6]) m.beam([x + Math.cos(a) * 0.2, y1 + 3.25, z + Math.sin(a) * 0.2], [x + Math.cos(a) * 0.3, y1 + 3.55, z + Math.sin(a) * 0.3], 0.02, 0.02, ZELAZO); m.tube([[x + 0.18, y1 + 2.2, z], [xr, y1 + 1.6, z - 0.1]], 0.012, ZELAZO, 4); smoke.push([x, y1 + 3.6, z]); }
  // maszt kratowy: łączność z gminą, w praktyce suszarka na skarpetę
  { const x = xr - 1.05, z = -3.5, H = 2.9, w = 0.17, at = (k: number, h: number): P3 => { const q = w * (1 - h * 0.12); return [x + Math.cos(k * 2.094 + 0.5) * q, yb + h, z + Math.sin(k * 2.094 + 0.5) * q]; }; for (let k = 0; k < 3; k++) { m.tube([at(k, 0), at(k, H)], 0.022, ZELAZO, 4); for (let i = 0; i < 7; i++) m.beam(at(k + (i % 2), (i * H) / 7), at(k + 1 - (i % 2), ((i + 1) * H) / 7), 0.014, 0.014, ZELAZO); m.tube([at(k, H * 0.8), [x + Math.cos(k * 2.094 + 0.5) * 1.5, yb + 0.05, z + Math.sin(k * 2.094 + 0.5) * 0.7]], 0.006, ZELAZO, 3, false); } m.tube([[x, yb + H, z], [x, yb + H + 0.75, z]], 0.014, ZELAZO, 4); for (let i = 0; i < 5; i++) m.tube([[x - 0.42 + i * 0.05, yb + H - 0.2 - i * 0.13, z + 0.12], [x + 0.42 - i * 0.05, yb + H - 0.2 - i * 0.13, z + 0.12]], 0.009, ZELAZO, 3); m.at(x + 0.36, yb + H - 0.26, z + 0.12, 0, 1, () => { m.tube([[0, 0, 0], [0.01, -0.22, 0], [0.09, -0.3, 0]], u => 0.045 - 0.008 * u, { t: 'pasiak', c: '#8f8a7c', s: 0.35, wind: 0.02 }, 7); });
    const g = new Mason(paps, 41), k: IUniform<number> = { value: 1 }; g.blob(x, yb + H + 0.79, z, 0.055, 0.075, 0.055, { t: 'tynk', c: '#d8402c', glow: 5 }, 7, 0); const q = g.mesh(OUT, { glow: k, grime: 0 }); q.castShadow = false; obj.add(q); jobs.push(s => { k.value = 0.05 + 0.95 * Math.max(0, Math.sin(s * 1.35)) ** 5; }); }
  // koza na attyce: weszła, bo mogła
  koza(m, xr - 0.62, yb + 0.55, zb + 0.16, Math.PI, 0.98, '#968f80');
  beams.push({ x: XL + 1.05, y: y1 + 5.5, z: -2.9, h: 4.6, r: 0.55, r0: 0.1, c: '#ffb870', k: 0.45, sx: 0, sz: 0 });
  return yb + 3.75;
}

/** „OSP KOZIE DOŁY”: każda litera to osobna blacha. Jedna wisi na ostatniej śrubie, jedna nie świeci. */
function litery({ m, obj, jobs, paps }: RoofCtx, cx: number, yb: number) {
  const s = 'OSP KOZIE DOŁY', st = 0.7, x0 = cx - ((s.length - 1) * st) / 2, y = yb + 0.98, z = -0.75, luz = 11, ciemna = 5;
  for (const h of [0.68, 1.3]) m.box(cx, yb + h, z - 0.07, s.length * st + 0.3, 0.05, 0.05, ZELAZO); for (let i = 0; i < 6; i++) { const x = x0 - 0.2 + (i * ((s.length - 1) * st + 0.4)) / 5; m.box(x, yb + 0.75, z - 0.11, 0.055, 1.5, 0.055, ZELAZO); m.beam([x, yb + 1.25, z - 0.14], [x, yb + 0.03, z - 1.15], 0.045, 0.045, ZELAZO); }
  [...s].forEach((q, i) => {
    if (q === ' ') return; const n = { w: 0.62, h: 0.84, txt: [`*${q}`], bg: '#7c2a20', fg: '#ddd0b2', rama: '#b9a67e', kroj: 'szablon' as const }, x = x0 + i * st;
    if (i === luz) { const g = new Mason(paps, 17); g.napis(n, 0.24, -0.36, 0, { glow: 0.3, gruba: 0.04, tyl: '#4a1f1a' }); const o = g.mesh(OUT, { grime: 0.7 }); o.position.set(x - 0.24, y + 0.36, z + 0.03); obj.add(o); jobs.push(t => { o.rotation.z = -0.34 + 0.08 * Math.sin(t * 1.3) + 0.05 * Math.sin(t * 3.1); }); return; }
    m.napis(n, x, y, z, { glow: i === ciemna ? 0 : 0.42, gruba: 0.04, tyl: '#4a1f1a', rot: [0, 0, m.R(-1.6, 1.6)] });
  });
  // lampy na gęsiej szyi nad literami, środkowa dawno zgasła
  for (const [i, on] of [[1, 1], [7, 0], [12.4, 1]]) { const x = x0 + i * st; m.tube([[x, yb + 1.35, z - 0.1], [x, yb + 1.78, z - 0.05], [x, yb + 1.86, z + 0.25], [x, yb + 1.76, z + 0.42]], 0.018, ZELAZO, 5); m.lathe([[0.15, -0.1], [0.12, -0.02], [0.04, 0.05], [0.001, 0.06]], x, yb + 1.72, z + 0.44, CZERW, 10, [-28, 0, 0]); if (on) m.blob(x, yb + 1.64, z + 0.41, 0.05, 0.05, 0.05, { t: 'tynk', c: '#ffd29a', glow: 5 }, 6, 0); }
}

/** Wieża do suszenia węży. Węże wiszą w ciemnym oknie jak coś, co kiedyś było żywe. */
function wieza({ m, yb }: RoofCtx, x0: number, y0: number) {
  const w = 2.1, x1 = x0 + w, cx = x0 + w / 2, z0 = -4.62, z1 = -2.5, cz = (z0 + z1) / 2, yt = yb + 2.55, H = yt - y0, h0 = y0 + 0.9, h1 = yt - 0.75;
  // cztery narożniki z cegły, tynk między nimi, wysokie okno od frontu
  for (const [x, z] of [[x0 + 0.2, z1 - 0.2], [x1 - 0.2, z1 - 0.2], [x0 + 0.2, z0 + 0.2], [x1 - 0.2, z0 + 0.2]]) m.box(x, y0 + H / 2, z, 0.44, H, 0.44, CEGLA, { bevel: 0.02, grain: 0 });
  m.box(cx, (h1 + yt) / 2, z1 - 0.22, w - 0.4, yt - h1, 0.36, CEGLA, { grain: 0 }); m.box(cx, (y0 + h0) / 2, z1 - 0.22, w - 0.4, h0 - y0, 0.36, CEGLA, { grain: 0 }); m.box(cx, h0 + 0.03, z1 - 0.12, w - 0.7, 0.08, 0.44, BLACHA, { bevel: 0.01 });
  for (const x of [x0 + 0.13, x1 - 0.13]) m.box(x, y0 + H / 2, cz, 0.2, H, z1 - z0 - 0.7, TYNK); m.quad([x0 + 0.3, y0, z0 + 0.45], [x1 - 0.3, y0, z0 + 0.45], [x1 - 0.3, yt, z0 + 0.45], [x0 + 0.3, yt, z0 + 0.45], { t: 'cegla', c: '#6b4838', s: 1.4, glow: 0.5 });
  for (const h of [y0 + 0.5, yt - 0.42]) m.box(cx, h, cz, w + 0.07, 0.1, z1 - z0 + 0.07, TYNK, { bevel: 0.02, skip: 'f' });
  // węże: każdy przewieszony przez hak, końcówki brzęczą o siebie
  m.tube([[x0 + 0.3, h1 + 0.12, cz + 0.35], [x1 - 0.3, h1 + 0.12, cz + 0.35]], 0.03, ZELAZO, 6); [[-0.42, 3.2, 0], [-0.13, 2.45, 1], [0.14, 3.5, 0], [0.42, 2.8, 2]].forEach(([dx, L, k]) => { const S: Skin = { ...WAZ, c: ['#aa9e80', '#7d3b2e', '#8b8a7c'][k], glow: 0.24 }, x = cx + dx, z = cz + 0.35; m.tube([[x - 0.055, h1 - L, z + 0.05], [x - 0.06, h1 - L * 0.4, z + 0.05], [x - 0.05, h1 + 0.1, z + 0.04], [x, h1 + 0.18, z], [x + 0.05, h1 + 0.08, z + 0.04], [x + 0.06, h1 - L * 0.5, z + 0.06], [x + 0.05, h1 - L * 0.92, z + 0.05]], 0.042, S, 7); for (const [e, q] of [[-0.055, L], [0.05, L * 0.92]]) m.lathe([[0.05, -0.12], [0.062, -0.1], [0.062, -0.04], [0.045, 0.02]], x + e, h1 - q, z + 0.05, { t: 'beton', c: '#a9aaa4', s: 0.4, gloss: 0.9, wind: 0.018 }, 8); });
  m.tube([[cx, yt - 0.3, cz], [cx, h1 + 0.4, cz]], 0.01, ZELAZO, 4); m.blob(cx, h1 + 0.36, cz + 0.12, 0.06, 0.08, 0.06, { t: 'tynk', c: '#ffc27c', glow: 6 }, 7, 0);
  // herb: hełm, dwa toporki i koza, która je je
  m.napis({ w: 0.92, h: 0.5, bg: '#5e221b', rama: '#b19a66', rysuj: (c, W, H) => { c.save(); c.translate(W / 2, H * 0.52); const k = H / 100; c.scale(k, k); c.strokeStyle = '#d6c89f'; c.lineWidth = 6; for (const e of [-1, 1]) { c.beginPath(); c.moveTo(-e * 34, 32); c.lineTo(e * 34, -26); c.stroke(); c.fillStyle = '#c9ba8e'; c.beginPath(); c.moveTo(e * 22, -34); c.lineTo(e * 44, -32); c.lineTo(e * 48, -8); c.lineTo(e * 34, -16); c.fill(); } c.fillStyle = '#e0d3ac'; c.beginPath(); c.arc(0, 4, 21, Math.PI, 0); c.lineTo(30, 12); c.lineTo(-30, 12); c.fill(); c.fillRect(-4, -26, 8, 14); c.restore(); } }, cx, h1 + 0.44, z1 + 0.0, { glow: 0.12 });
  // gzyms, namiotowy daszek i syrena: grzybek ze szczelinami
  m.box(cx, yt + 0.07, cz, w + 0.34, 0.15, z1 - z0 + 0.34, TYNK, { bevel: 0.03 }); m.box(cx, yt + 0.17, cz, w + 0.46, 0.06, z1 - z0 + 0.46, BLACHA, { bevel: 0.015 }); m.lathe([[1.76, 0], [1.1, 0.34], [0.42, 0.86], [0.2, 0.95], [0.001, 0.96]], cx, yt + 0.2, cz, { t: 'blacha', c: '#5d3a34', s: 1.2 }, 4, [0, 45, 0]);
  const sy = yt + 1.1; m.tube([[cx, sy - 0.1, cz], [cx, sy + 0.4, cz]], 0.05, ZELAZO, 6); m.lathe([[0.14, 0.32], [0.2, 0.35], [0.2, 0.56], [0.13, 0.6]], cx, sy, cz, CZERW, 12); for (let i = 0; i < 12; i++) { const q = (i / 12) * 6.283; m.box(cx + Math.cos(q) * 0.21, sy + 0.71, cz + Math.sin(q) * 0.21, 0.03, 0.2, 0.09, CZERW, { rot: [0, (-q * 180) / Math.PI, 0] }); } m.lathe([[0.12, 0.6], [0.12, 0.82]], cx, sy, cz, ZELAZO, 10); m.lathe([[0.46, 0.76], [0.43, 0.86], [0.24, 0.97], [0.05, 1.02], [0.001, 1.1]], cx, sy, cz, CZERW, 16); m.lathe([[0.05, 0.8], [0.45, 0.765]], cx, sy, cz, ZELAZO, 16);
  // drabina na wieżę, flaga na kiju
  for (const e of [-0.17, 0.17]) m.tube([[x0 - 0.12, y0 + 0.4, cz + e], [x0 - 0.12, yt + 0.5, cz + e]], 0.018, ZELAZO, 4); for (let i = 0; i < 15; i++) if (i !== 9) m.tube([[x0 - 0.12, y0 + 0.6 + i * 0.33, cz - 0.17], [x0 - 0.12, y0 + 0.6 + i * 0.33, cz + 0.17]], 0.013, ZELAZO, 4);
  m.tube([[x0 + 0.02, y0 + 3.35, z1 - 0.15], [x0 - 1.25, y0 + 4.5, z1 + 0.05]], 0.026, { t: 'drewno', c: '#8d7a5e', s: 0.8 }, 6); m.blob(x0 - 1.27, y0 + 4.53, z1 + 0.05, 0.05, 0.05, 0.05, { t: 'blacha', c: '#9a8246', s: 0.3 }, 6, 0); m.at(x0 - 1.2, y0 + 4.46, z1 + 0.05, 0, 1, () => { flaga(m, 0, 0, 0, 1, 0.95, 0.8, ['#b1aca0', '#7c2b27'], 0.9); });
  // przed wieżą: skrzynka po oranżadzie, krzesło, spodnie strażaka na lince
  m.box(x0 + 0.42, y0 + 0.15, -1.2, 0.46, 0.28, 0.34, { t: 'deski', c: '#6a4a30', s: 0.5 }); for (let i = 0; i < 6; i++) m.lathe([[0.034, 0], [0.034, 0.17], [0.013, 0.23], [0.014, 0.3]], x0 + 0.28 + (i % 3) * 0.14, y0 + 0.08, -1.12 - (i >> 1) * 0.09, { t: 'tynk', c: '#4b5a40', s: 0.4, gloss: 1 }, 7);
  const l0: P3 = [x0 + 0.1, y0 + 1.95, -0.7], l1: P3 = [x1 + 0.12, y0 + 2.05, -0.9]; m.tube([[l0[0], y0, l0[2]], l0], 0.022, ZELAZO, 5); m.tube(zwis(l0, l1, 0.08, 8), 0.007, ZELAZO, 3, false); for (const [u, c, len] of [[0.36, '#6d6540', 1.15], [0.72, '#40424a', 1.05]] as const) { const x = l0[0] + (l1[0] - l0[0]) * u, y = y0 + 1.9, z = -0.79; for (const e of [-1, 1]) for (const back of [false, true]) m.sheet(4, 7, (a, v) => { const q = a - 0.5; return [x + e * (0.1 + 0.05 * (1 - v)) + q * 0.2, y - (1 - v) * len, z + 0.05 * Math.cos(q * 3) + 0.02 * Math.sin(v * 7 + e)]; }, { t: 'tynk', c, s: 0.6, wind: 0.03 }, undefined, undefined, back); for (const e of [-1, 1]) m.box(x + e * 0.14, y - len * 0.82, z + 0.06, 0.2, 0.05, 0.02, { t: 'tynk', c: '#b7b48e', s: 0.3, glow: 0.25, wind: 0.03 }); }
}

/** Taras nad toaletą: tu kończą się osiemnastki. */
function taras({ m }: RoofCtx, xr: number, XR: number, y: number) {
  const zf = -0.35, zt = -4.2; for (let z = zf; z > zt; z -= 0.95) m.tube([[XR - 0.12, y + 0.36, z], [XR - 0.12, y + 1.05, z]], 0.018, ZELAZO, 5); for (const h of [0.72, 1.05]) m.tube([[XR - 0.12, y + h, zf], [XR - 0.12, y + h, zt]], 0.02, ZELAZO, 5);
  // girlanda: połowa żarówek już się poddała
  const a: P3 = [xr + 0.05, y + 2.6, -0.5], b: P3 = [XR - 0.12, y + 2.35, -0.45], d: P3 = [XR - 0.12, y + 2.3, -4]; m.tube([[b[0], y, b[2]], b], 0.026, ZELAZO, 5); m.tube([[d[0], y, d[2]], d], 0.026, ZELAZO, 5); for (const [p, q, s] of [[a, b, 0.12], [b, d, 0.1]] as const) { const z = zwis(p, q, s, 12); m.tube(z, 0.009, ZELAZO, 3, false); z.forEach((e, i) => { if (!i || i === 12) return; const on = (i * 7) % 5 > 1, k = ['#e8b468', '#b9603c', '#8fa07a'][i % 3]; m.lathe([[0.001, -0.13], [0.034, -0.09], [0.024, -0.03], [0.014, 0]], e[0], e[1], e[2], { t: 'tynk', c: on ? k : '#4a4844', s: 0.4, glow: on ? 2.6 : 0, gloss: 0.8, wind: 0.01 }, 7); }); }
  // plastikowy stół, krzesła i korona jubilatki
  const x = xr + 2.0, z = -1.7; m.lathe([[0.5, 0], [0.52, 0.03], [0.001, 0.035]], x, y + 0.7, z, PLASTIK, 16); m.lathe([[0.3, 0], [0.06, 0.06], [0.05, 0.7]], x, y, z, PLASTIK, 8);
  const krz = (cx: number, cz: number, ry: number, lezy = false) => m.at(cx, y + (lezy ? 0.25 : 0), cz, ry, 1, () => { const q: P3 = lezy ? [0, 0, 88] : [0, 0, 0]; if (lezy) { m.box(0, 0, 0, 0.44, 0.03, 0.42, PLASTIK, { rot: q }); m.box(-0.28, 0.23, 0, 0.6, 0.03, 0.42, PLASTIK, { rot: [0, 0, 4] }); for (const e of [-0.17, 0.17]) for (const k of [-0.18, 0.18]) m.tube([[0, k, e], [0.42, k * 1.2, e * 1.1]], 0.018, PLASTIK, 4); return; } m.box(0, 0.42, 0, 0.44, 0.03, 0.42, PLASTIK); for (const e of [-0.17, 0, 0.17]) m.box(e, 0.68, -0.22, 0.1, 0.5, 0.025, PLASTIK, { rot: [-9, 0, 0] }); m.box(0, 0.93, -0.255, 0.44, 0.07, 0.03, PLASTIK, { rot: [-9, 0, 0] }); for (const e of [-0.18, 0.18]) for (const k of [-0.18, 0.18]) m.tube([[e, 0.42, k], [e * 1.2, 0, k * 1.25]], 0.018, PLASTIK, 4); });
  krz(x - 0.85, z + 0.1, 1.2); krz(x + 0.72, z + 0.75, -0.6, true); for (const [dx, dz, h] of [[-0.2, 0.1, 0.12], [0.1, -0.2, 0.12], [0.24, 0.16, 0.1]]) m.lathe([[0.028, 0], [0.04, h], [0.034, h], [0.024, 0.01]], x + dx, y + 0.735, z + dz, PLASTIK, 7, dx > 0.2 ? [0, 0, 84] : undefined); m.lathe([[0.04, 0], [0.04, 0.2], [0.015, 0.27], [0.016, 0.34]], x - 0.02, y + 0.735, z + 0.12, { t: 'tynk', c: '#3f5a48', s: 0.4, gloss: 1 }, 8);
  for (let i = 0; i < 9; i++) { const q = (i / 9) * 6.283; m.quad([x - 0.85 + Math.cos(q) * 0.09, y + 0.45, z + 0.1 + Math.sin(q) * 0.09], [x - 0.85 + Math.cos(q + 0.7) * 0.09, y + 0.45, z + 0.1 + Math.sin(q + 0.7) * 0.09], [x - 0.85 + Math.cos(q + 0.4) * 0.1, y + 0.58, z + 0.1 + Math.sin(q + 0.4) * 0.1], [x - 0.85 + Math.cos(q + 0.3) * 0.1, y + 0.58, z + 0.1 + Math.sin(q + 0.3) * 0.1], { t: 'tynk', c: '#c7a95a', s: 0.3, gloss: 1, glow: 0.15 }); }
  // szpilki zostawione na murku
  for (const e of [0, 0.17]) m.at(XR - 0.13, y + 0.39, -1.1 - e, 1.9 + e, 0.9, () => { m.sheet(6, 3, (u, v) => { const w = 0.035 * Math.sin(Math.min(1, u + 0.12) * 2.9); return [-0.11 + u * 0.24, 0.1 * (1 - u) ** 2 + 0.012 + (Math.abs(v - 0.5) * 0.06) * (1 - u * 0.6), (v - 0.5) * 2 * w]; }, { t: 'tynk', c: '#8a3450', s: 0.3, gloss: 1 }); m.tube([[-0.1, 0.09, 0], [-0.11, 0, 0]], u => 0.014 - 0.009 * u, { t: 'tynk', c: '#8a3450', s: 0.3 }, 4); });
}
