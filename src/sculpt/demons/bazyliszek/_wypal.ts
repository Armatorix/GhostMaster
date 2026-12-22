/**
 * Wypala Bazyliszka gęściej niż tools/bake.ts, a potem odchudza siatkę tam, gdzie jest gładka. Użycie: node src/sculpt/demons/bazyliszek/_wypal.ts [--draft]
 * Zwykłe `node tools/bake.ts bazyliszek` też daje poprawny model, tylko z grubszą twarzą.
 */
import { deflateRawSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { bake } from '../../mesh.ts';
import { redukuj, type Surowa } from '../../people/_redukcja.ts';
import { sculpt } from '../bazyliszek.ts';
import { EYE, SKULL } from './miary.ts';

/** Ile trójkątów zostaje w części. Kępy piór zostają całe. */
const CEL: Record<string, number> = { tors: 6400, waz: 4700, _nogi: 5000, glowa: 11200, _powieki: 4600, korona: 4600, skrzydla: 2600 };
/** Twarz jest ważniejsza od karku, okolice oczu najważniejsze. */
const gesto = (x: number, y: number, z: number) => (y < SKULL[1] - 0.35 || z < 0.05 ? 1 : 1.6 + 5 * Math.max(0, 1 - Math.hypot(Math.abs(x) - EYE[0], y - EYE[1], z - EYE[2]) / 0.2));

interface Czesc { name: string; nv: number; ni: number; lo: number[]; size: number; wide: boolean }
const raw = bake(sculpt, process.argv.includes('--draft') ? 1.3 : 0.7).bytes, buf = raw.buffer as ArrayBuffer, hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))) as { meshes: Czesc[] }; let at = 4 + hl;
const skok = (n: number) => { const a = at; at += Math.ceil(n / 4) * 4; return a; };
const list = head.meshes.map((m): Surowa => {
  const q = new Uint16Array(buf, skok(m.nv * 6), m.nv * 3), b = [0, 1, 2, 3, 4].map(() => skok(m.nv * 4)), fl = new Uint8Array(buf, skok(m.nv), m.nv), ix = m.wide ? new Uint32Array(buf, skok(m.ni * 4), m.ni) : new Uint16Array(buf, skok(m.ni * 2), m.ni), u8 = (i: number) => new Uint8Array(buf, b[i], m.nv * 4);
  return { name: m.name, nv: m.nv, pos: Float32Array.from(q, (x, i) => m.lo[i % 3] + (x / 65535) * m.size), nor: new Int8Array(buf, b[0], m.nv * 4), col: u8(1), aux: u8(2), bi: u8(3), bw: u8(4), fl, idx: Uint32Array.from(ix) };
}).map(m => redukuj(m, CEL[m.name] ?? 1e9, m.name === 'glowa' ? gesto : undefined));

const chunks: Uint8Array[] = [], put = (a: ArrayBufferView) => { const n = new Uint8Array(Math.ceil(a.byteLength / 4) * 4); n.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); chunks.push(n); };
const meshes = list.map((m): Czesc => {
  const lo = [1e9, 1e9, 1e9]; let size = 1e-6; m.pos.forEach((x, i) => { lo[i % 3] = Math.min(lo[i % 3], x); }); m.pos.forEach((x, i) => { size = Math.max(size, x - lo[i % 3]); }); const wide = m.nv > 65535;
  put(Uint16Array.from(m.pos, (x, i) => Math.round(((x - lo[i % 3]) / size) * 65535))); for (const a of [m.nor, m.col, m.aux, m.bi, m.bw, m.fl]) put(a); put(wide ? m.idx : Uint16Array.from(m.idx)); return { name: m.name, nv: m.nv, ni: m.idx.length, lo, size, wide };
});
const h = new TextEncoder().encode(JSON.stringify({ ...head, meshes })), len = Math.ceil(h.length / 4) * 4, all = new Uint8Array(4 + len + chunks.reduce((a, b) => a + b.length, 0)); new DataView(all.buffer).setUint32(0, len, true); all.fill(32, 4, 4 + len); all.set(h, 4); let o = 4 + len; for (const c of chunks) { all.set(c, o); o += c.length; }
const z = deflateRawSync(all, { level: 9 }); writeFileSync(join(import.meta.dirname, '../../../models/bazyliszek.bin'), z);
console.log(`bazyliszek: ${meshes.reduce((a, m) => a + m.nv, 0)} wierzchołków, ${meshes.reduce((a, m) => a + m.ni / 3, 0)} trójkątów, ${(z.length / 1024).toFixed(0)} KB | ${meshes.map(m => `${m.name} ${m.ni / 3}`).join(', ')}`);
