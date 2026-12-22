import { Group } from 'three';
import { OUT } from '../../cell.ts';
import { Mason, type P2, type P3, type Skin } from '../mason.ts';
import type { RoofCtx } from '../roof.ts';
import { shade } from '../shade.ts';
import { GONT, STYRO, WAPNO, ZLOTO, okolica } from './dwor-okolica.ts';
import { portretTrumienny } from './dwor-napisy.ts';
import { wnetrza } from './dwor-wnetrza.ts';
import type { Place } from './index.ts';

const IRON: Skin = { t: 'tynk', c: '#363438', s: 0.7 };
/** Popiersie przodka z gipsu: seryjne, każde ma inny dodatek. */
const popiersie = (a: Mason, x: number, y: number, z: number, i: number) => { const G: Skin = { t: 'tynk', c: '#c4c2b8', s: 0.6 }; a.lathe([[0.12, 0], [0.13, 0.05], [0.07, 0.09], [0.07, 0.13]], x, y, z, G, 10); a.blob(x, y + 0.24, z, 0.21, 0.14, 0.12, G, 9, 0.03); a.blob(x, y + 0.5, z + 0.01, 0.105, 0.14, 0.11, G, 10, 0.02); a.box(x, y + 0.49, z + 0.12, 0.03, 0.07, 0.04, G, { bevel: 0.01 }); for (const e of [-1, 1]) a.tube([[x, y + 0.435, z + 0.12], [x + e * 0.07, y + 0.43, z + 0.115], [x + e * 0.12, y + 0.46, z + 0.09]], u => 0.02 * (1.1 - 0.8 * u), G, 5); if (i === 1) { a.tube(Array.from({ length: 9 }, (_, k): P3 => { const q = (k / 8) * 3.14; return [x + Math.cos(q) * 0.125, y + 0.52 + Math.sin(q) * 0.14, z]; }), 0.012, IRON, 5); for (const e of [-1, 1]) a.lathe([[0.045, -0.02], [0.045, 0.02]], x + e * 0.12, y + 0.5, z, { t: 'tynk', c: '#7a2622', s: 0.3 }, 9, [0, 0, 90]); } else if (i === 3) { a.lathe([[0.17, 0], [0.12, 0.02], [0.1, 0.12], [0.001, 0.14]], x, y + 0.6, z, { t: 'tynk', c: '#8d7c32', s: 0.4 }, 12, [6, 0, -7]); } else if (i === 4) a.box(x, y + 0.5, z + 0.1, 0.26, 0.05, 0.03, IRON); };

/** Łamany dach polski: stroma połać dolna, uskok, druga połać i dwa bielone kominy. */
function dach({ m, attic: a, yb, cx, peak, smoke, obj, jobs, paps }: RoofCtx) {
  const komin = (x: number, z: number, y: number, h: number, w: number) => { m.box(x, y + h / 2, z, w, h, w * 0.72, WAPNO, { grain: 1, jit: 0.015 }); m.box(x, y + h - 0.3, z, w + 0.14, 0.1, w * 0.72 + 0.14, WAPNO, { bevel: 0.02 }); m.box(x, y + h + 0.02, z, w + 0.22, 0.1, w * 0.72 + 0.22, { t: 'cegla', c: '#8a6a5c', s: 1 }, { bevel: 0.02 }); for (const e of [-0.26, 0, 0.26]) m.box(x + e * w, y + h + 0.17, z, 0.09, 0.24, w * 0.6, { t: 'cegla', c: '#8a6a5c', s: 0.9 }); m.prism([[x - w * 0.62, y + h + 0.28], [x + w * 0.62, y + h + 0.28], [x, y + h + 0.66]], z - w * 0.5, z + w * 0.5, GONT); smoke.push([x, y + h + 0.55, z + 0.3]); };
  komin(cx - 3.7, -2.6, yb + 1.9, 2.5, 1.15); komin(cx + 4.1, -3.0, yb + 1.7, 2.55, 1.05);
  // antena satelitarna z herbem na kominie
  { const x = cx - 3.0, y = yb + 3.7, z = -2.05; m.tube([[x - 0.2, y - 0.2, z - 0.2], [x, y, z]], 0.025, IRON, 5); m.sheet(16, 4, (u, v) => { const q = u * 6.283, r = v * 0.46; return [x + Math.cos(q) * r * 0.93 + 0.12 * (v * v) * 0.4, y + 0.06 + Math.sin(q) * r, z + 0.05 + 0.13 * v * v]; }, { t: 'tynk', c: '#a9aaa4', s: 0.8 }); m.box(x, y + 0.08, z + 0.085, 0.2, 0.24, 0.02, { t: 'tynk', c: '#7a2622', s: 0.4 }); m.tube([[x, y - 0.36, z + 0.15], [x + 0.03, y + 0.02, z + 0.5]], 0.012, IRON, 4); m.box(x + 0.03, y + 0.05, z + 0.5, 0.06, 0.08, 0.1, IRON); }
  // wiatrówka na przednim szczycie i pazdury na uskokach
  m.tube([[cx, peak - 0.1, 0.2], [cx, peak + 1.05, 0.2]], 0.03, IRON, 6); m.blob(cx, peak + 0.22, 0.2, 0.12, 0.13, 0.12, ZLOTO, 9, 0); const w = new Group(), g = new Mason(paps, 9), F: Skin = { ...IRON, c: '#26241f' }, sk = (q: P2[]) => { g.poly(q, 0.012, F); g.poly(q, -0.012, F, true); };
  sk([[-0.62, 0.1], [-0.42, 0.34], [-0.06, 0.36], [0.2, 0.32], [0.34, 0.56], [0.52, 0.52], [0.62, 0.36], [0.44, 0.34], [0.36, 0.06], [0.4, -0.2], [0.28, -0.2], [0.16, 0.06], [-0.28, 0.06], [-0.34, -0.2], [-0.46, -0.2], [-0.42, 0.14]]); sk([[-0.02, 0.34], [0.12, 0.34], [0.16, 0.74], [0.08, 0.86], [-0.02, 0.76]]); sk([[-0.04, 0.4], [-0.1, 0.72], [-0.3, 1.02], [-0.12, 1.16], [-0.02, 0.8]]); g.tube([[0.1, 0.62, 0], [0.86, 0.7, 0]], 0.014, IRON, 4); w.add(g.mesh(OUT, { grime: 0.4 })); w.position.set(cx, peak + 1.05, 0.2); obj.add(w); jobs.push(t => { w.rotation.y = 0.5 + 0.7 * Math.sin(t * 0.21) + 0.16 * Math.sin(t * 1.3); });
  // strych: skład przodków
  for (let i = 0; i < 5; i++) { const x = cx - 3.1 + i * 0.62; a.box(x, yb + 0.2, -1.55, 0.5, 0.38, 0.44, { t: 'deski', c: '#7a6146', s: 0.8, vary: 0.1 }, { bevel: 0.01 }); popiersie(a, x, yb + 0.39, -1.5, i); } a.napis({ w: 1.15, h: 0.3, txt: ['PRZODKOWIE, gips, 12 szt.'], bg: '#b39f70', fg: '#3a2414', kroj: 'szablon' }, cx - 1.86, yb + 0.2, -1.31, { glow: 0.1, rot: [0, 0, -1] });
  for (let i = 0; i < 3; i++) a.lathe([[0.2, 0], [0.18, 1.1], [0.16, 1.7]], cx + 2.2 + i * 0.42, yb + 0.02 + (i === 1 ? 0.06 : 0), -2.0 - i * 0.1, i === 1 ? STYRO : WAPNO, 12, [i * 3, 0, 4 - i * 5]); a.napis({ w: 0.62, h: 0.26, txt: ['KOLUMNY', '-nie opierać się'], bg: '#c4b890', fg: '#5e1a18', kroj: 'szablon' }, cx + 2.62, yb + 0.95, -1.72, { glow: 0.1, rot: [0, 0, 3] });
  return peak + 1.5;
}

export const dwor: Place = {
  style: { T: 0.5, outer: { t: 'tynk', c: '#c6c1b0', s: 2.4, wear: 0.62 }, core: 'deski', coreTint: '#8f7354', slab: 'belki', wood: '#5a3e2a', base: { t: 'kamien', c: '#8f8b82', s: 1.4 }, wear: 0.55 },
  lamp: 'zyrandol', lamps: { kuchnia: 'latarnia', alkowa: 'abazur', biblioteka: 'abazur' }, runner: true,
  look(r, k) { k.lampC = ({ salon: '#ffb468', galeria: '#ffae70', alkowa: '#ff9f6c', biblioteka: '#f5b060', kuchnia: '#ffa858', sien: '#ffbf80' } as Record<string, string>)[r.id] ?? k.lampC; if (r.floor > 0) { k.core = 'deski'; k.coreTint = '#8a6c4c'; k.plaster = '#a79f8a'; } if (r.id === 'sien' || r.id === 'galeria') { k.ceil = 'tynk'; k.crown = 2; } if (r.id === 'loch') k.ceil = 'tynk'; if (r.id === 'kuchnia' && k.over) k.over.skin = { ...k.over.skin, c: '#a79f8c' }; if (r.id === 'salon' || r.id === 'galeria') k.ceilC = shade(k.ceilC, 0.8); },
  roof: {
    shape: p => { const t = p.tiers[2], g = p.tiers[1], T = p.st.T, y = t.y0 + 3.6, yl = g.y0 + 3.6, L = t.x0 - T, a = g.x0 - T, b = g.x1 + T, cx = (t.x0 + t.x1) / 2, pol: P2[] = [[a - 0.72, yl - 0.36], [a - 0.34, yl + 0.04], [L - 0.5, y - 0.42], [L - 0.42, y + 0.16], [L - 1.0, y + 0.06], [L - 0.2, y + 0.5]]; return { line: [...pol, [cx, y + 4.05], ...pol.map((q): P2 => [a + b - q[0], q[1]]).reverse()], th: 0.2, skin: GONT, edge: 'deski', edgeC: '#7d6650', round: 0, over: 0.36, rag: 0.05 }; },
    build: dach,
  },
  site: okolica, dress: wnetrza,
  // portret trumienny: blacha, na niej ktoś, kogo nikt nie zna, u dołu gwóźdź i pęk zeschłych kwiatów
  heart(m) { portretTrumienny(m, 0, 0.015, 0.078, 0.43, 0, 1.96, 0.22); for (let i = 0; i < 9; i++) { const q = (i - 4) * 0.2; m.tube([[0, -0.225, 0.1], [Math.sin(q) * 0.08, -0.2 + 0.01 * (i % 2), 0.118], [Math.sin(q) * 0.17, -0.17 - 0.05 * Math.abs(q), 0.108]], 0.0035, { t: 'sciolka', c: '#6d7046', s: 0.3 }, 3); m.blob(Math.sin(q) * 0.172, -0.17 - 0.05 * Math.abs(q), 0.112, 0.016, 0.014, 0.012, { t: 'tynk', c: ['#6e2a2c', '#a08a52', '#5b4a5c'][i % 3], s: 0.3 }, 5, 0.2); } m.tube([[-0.024, -0.225, 0.105], [0.024, -0.22, 0.112]], 0.014, { t: 'tynk', c: '#7a1f20', s: 0.3 }, 5); },
};
