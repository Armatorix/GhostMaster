/** Wypala ludzi do src/models/lud-*.bin (rzeźba, potem odchudzenie siatki). Użycie: node src/sculpt/people/_wypal.ts [id …] [--draft] */
import { deflateRawSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Sculpt } from '../clay.ts';
import { bake } from '../mesh.ts';
import { redukuj, type Surowa } from './_redukcja.ts';
import { GLOWY } from './_glowy.ts';
import { WLOSY } from './_wlosy.ts';
import { DLONIE } from './_dlonie.ts';
import { UBRANIA } from './_ubrania.ts';
import { STROJE } from './_stroje.ts';

/** Rzeźba z limitem trójkątów na część. */
export interface Lud { s: Sculpt; cel: Record<string, number>; gesto?: (x: number, y: number, z: number) => number }
interface Glowka { id: string; bones: Sculpt['bones']; eyes: Sculpt['eyes']; meshes: { name: string; nv: number; ni: number; lo: number[]; size: number; wide: boolean }[] }

function czytaj(b: Uint8Array): { head: Glowka; list: Surowa[] } {
  const buf = b.buffer as ArrayBuffer, hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))) as Glowka; let o = 4 + hl; const skok = (n: number) => { const a = o; o += Math.ceil(n / 4) * 4; return a; };
  return { head, list: head.meshes.map(m => {
    const q = new Uint16Array(buf, skok(m.nv * 6), m.nv * 3), nor = new Int8Array(buf, skok(m.nv * 4), m.nv * 4), col = new Uint8Array(buf, skok(m.nv * 4), m.nv * 4), aux = new Uint8Array(buf, skok(m.nv * 4), m.nv * 4), bi = new Uint8Array(buf, skok(m.nv * 4), m.nv * 4), bw = new Uint8Array(buf, skok(m.nv * 4), m.nv * 4), fl = new Uint8Array(buf, skok(m.nv), m.nv), ix = m.wide ? new Uint32Array(buf, skok(m.ni * 4), m.ni) : new Uint16Array(buf, skok(m.ni * 2), m.ni);
    return { name: m.name, nv: m.nv, pos: Float32Array.from(q, (x, i) => m.lo[i % 3] + (x / 65535) * m.size), nor, col, aux, bi, bw, fl, idx: Uint32Array.from(ix) };
  }) };
}
function pisz(head: Glowka, list: Surowa[]): Uint8Array {
  const chunks: Uint8Array[] = [], put = (a: ArrayBufferView) => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), n = new Uint8Array(Math.ceil(b.length / 4) * 4); n.set(b); chunks.push(n); };
  const meshes = list.map(m => { const lo = [1e9, 1e9, 1e9]; let size = 1e-6; for (let i = 0; i < m.pos.length; i++) lo[i % 3] = Math.min(lo[i % 3], m.pos[i]); for (let i = 0; i < m.pos.length; i++) size = Math.max(size, m.pos[i] - lo[i % 3]); const wide = m.nv > 65535; put(Uint16Array.from(m.pos, (x, i) => Math.round(((x - lo[i % 3]) / size) * 65535))); put(m.nor); put(m.col); put(m.aux); put(m.bi); put(m.bw); put(m.fl); put(wide ? m.idx : Uint16Array.from(m.idx)); return { name: m.name, nv: m.nv, ni: m.idx.length, lo, size, wide }; });
  const h = new TextEncoder().encode(JSON.stringify({ ...head, meshes })), hl = Math.ceil(h.length / 4) * 4, all = new Uint8Array(4 + hl + chunks.reduce((a, b) => a + b.length, 0)); new DataView(all.buffer).setUint32(0, hl, true); all.fill(32, 4, 4 + hl); all.set(h, 4); let o = 4 + hl; for (const c of chunks) { all.set(c, o); o += c.length; } return all;
}

const args = process.argv.slice(2), draft = args.includes('--draft'), want = args.filter(a => !a.startsWith('--')), out = join(import.meta.dirname, '../../models'); let suma = 0;
for (const l of [...GLOWY, ...WLOSY, ...DLONIE, ...UBRANIA, ...STROJE]) {
  if (want.length && !want.some(w => l.s.id.startsWith(w))) continue;
  const t = performance.now(), { head, list } = czytaj(bake(l.s, draft ? 1.5 : 1).bytes), maly = list.map(m => redukuj(m, l.cel[m.name] ?? 1e9, l.gesto)), z = deflateRawSync(pisz(head, maly), { level: 9 }); writeFileSync(join(out, `${l.s.id}.bin`), z); suma += z.length;
  console.log(`${l.s.id}: ${(z.length / 1024).toFixed(0)} KB, ${((performance.now() - t) / 1000).toFixed(1)} s | ${maly.map((m, i) => `${m.name} ${list[i].idx.length / 3}→${m.idx.length / 3}`).join(', ')}`);
}
console.log(`razem ${(suma / 1024).toFixed(0)} KB`);
