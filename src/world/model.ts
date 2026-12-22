import { Bone, BufferAttribute, BufferGeometry, Matrix4, Skeleton, Vector3 } from 'three';
import type { Eye, V3 } from '../sculpt/clay.ts';

export interface Piece { name: string; geo: BufferGeometry }
export interface Model { id: string; bones: { name: string; at: V3; parent?: string }[]; eyes: Eye[]; pieces: Piece[] }

export async function inflate(z: Uint8Array): Promise<ArrayBuffer> { return new Response(new Blob([z as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); }
/** Odczytuje model wypalony przez tools/bake.ts. Atrybuty: position, normal, color, slot, aux (ao, glow, gloss, wisp), flap, skinIndex, skinWeight. */
export async function loadModel(z: Uint8Array): Promise<Model> {
  const buf = await inflate(z), hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))); let o = 4 + hl;
  const take = <T,>(C: { new(b: ArrayBuffer, o: number, n: number): T; BYTES_PER_ELEMENT: number }, n: number) => { const a = new C(buf, o, n); o += Math.ceil((n * C.BYTES_PER_ELEMENT) / 4) * 4; return a; };
  const pieces = head.meshes.map((m: { name: string; nv: number; ni: number; lo: V3; size: number; wide: boolean }) => {
    const q = take(Uint16Array, m.nv * 3), n = take(Int8Array, m.nv * 4), c = take(Uint8Array, m.nv * 4), aux = take(Uint8Array, m.nv * 4), bi = take(Uint8Array, m.nv * 4), bw = take(Uint8Array, m.nv * 4), fl = take(Uint8Array, m.nv), ix = m.wide ? take(Uint32Array, m.ni) : take(Uint16Array, m.ni);
    const pos = new Float32Array(m.nv * 3), nor = new Float32Array(m.nv * 3), col = new Float32Array(m.nv * 3), slot = new Uint8Array(m.nv);
    for (let i = 0; i < m.nv; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = m.lo[k] + (q[i * 3 + k] / 65535) * m.size; nor[i * 3 + k] = n[i * 4 + k] / 127; col[i * 3 + k] = (c[i * 4 + k] / 255) ** 2.2; } slot[i] = c[i * 4 + 3]; }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 3)); g.setAttribute('color', new BufferAttribute(col, 3)); g.setAttribute('aux', new BufferAttribute(aux, 4, true)); g.setAttribute('flap', new BufferAttribute(fl, 1, true)); g.setAttribute('slot', new BufferAttribute(slot, 1)); g.setAttribute('skinIndex', new BufferAttribute(bi, 4)); g.setAttribute('skinWeight', new BufferAttribute(bw, 4, true)); g.setIndex(new BufferAttribute(ix, 1)); g.computeBoundingSphere();
    return { name: m.name, geo: g };
  });
  return { id: head.id, bones: head.bones, eyes: head.eyes, pieces };
}

/** Szkielet z opisów kości. `rest` to pozycje spoczynkowe względem rodzica: animacja dodaje do nich przesunięcia. */
export class Rig {
  readonly bones: Record<string, Bone> = {}; readonly rest: Record<string, Vector3> = {}; readonly skeleton: Skeleton; readonly root: Bone;
  constructor(defs: Model['bones']) {
    const list: Bone[] = []; for (const d of defs) { const b = new Bone(); b.name = d.name; this.bones[d.name] = b; list.push(b); const p = d.parent ? defs.find(q => q.name === d.parent)! : null; b.position.set(d.at[0] - (p?.at[0] ?? 0), d.at[1] - (p?.at[1] ?? 0), d.at[2] - (p?.at[2] ?? 0)); this.rest[d.name] = b.position.clone(); if (p) this.bones[p.name].add(b); }
    this.root = list[0]; this.skeleton = new Skeleton(list, defs.map(d => new Matrix4().makeTranslation(-d.at[0], -d.at[1], -d.at[2])));
  }
  /** Wraca do pozy spoczynkowej. Wołaj na początku każdej klatki, potem dodawaj ruch. */
  reset() { for (const n in this.bones) { const b = this.bones[n]; b.position.copy(this.rest[n]); b.rotation.set(0, 0, 0); b.scale.setScalar(1); } }
}
/** Łańcuch kości, który nadąża z opóźnieniem: ogony, włosy, łańcuchy, rękawy. */
export class Dangle {
  private a: { x: number; z: number; vx: number; vz: number }[]; private prev = new Vector3(); private now = new Vector3(); private started = false;
  readonly bones: Bone[]; readonly stiff: number; readonly loose: number;
  constructor(bones: Bone[], stiff = 26, loose = 0.9) { this.bones = bones; this.stiff = stiff; this.loose = loose; this.a = bones.map(() => ({ x: 0, z: 0, vx: 0, vz: 0 })); }
  /** Dokłada wychylenie do obrotu kości. wind: stały podmuch w radianach. */
  step(dt: number, wind = 0) {
    this.bones[0].parent!.getWorldPosition(this.now); if (!this.started) { this.prev.copy(this.now); this.started = true; } dt = Math.min(dt, 0.033); if (dt <= 0) return;
    const vx = (this.now.x - this.prev.x) / dt, vz = (this.now.z - this.prev.z) / dt; this.prev.copy(this.now);
    this.a.forEach((s, i) => { const k = this.stiff / (1 + i * 0.4), push = 0.9 * this.loose * (1 + i * 0.35); s.vx += (-s.x * k + vz * push * 4 - s.vx * 5) * dt; s.vz += (-s.z * k - vx * push * 4 - s.vz * 5) * dt; s.x = Math.max(-1, Math.min(1, s.x + s.vx * dt)); s.z = Math.max(-1, Math.min(1, s.z + s.vz * dt)); this.bones[i].rotation.x += s.x + wind * Math.sin(performance.now() * 0.0013 + i * 0.9) * 0.6; this.bones[i].rotation.z += s.z + wind * Math.sin(performance.now() * 0.0017 + i * 0.7); });
  }
}
