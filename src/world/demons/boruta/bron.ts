import { BufferAttribute, BufferGeometry, SkinnedMesh, Vector3 } from 'three';
import { BLADE, BLADE_LEN, EDGE, GRIP } from '../../../sculpt/demons/boruta/miary.ts';
import type { DemonRig } from '../base.ts';

/** Miejsce na głowni: t wzdłuż od rękojeści, e ku ostrzu (metry). Głownia karabeli gnie się ku grzbietowi. */
export const glowniaAt = (t: number, e: number, x = 0) => { const B = new Vector3(...BLADE), E = new Vector3(...EDGE); return new Vector3(...GRIP).addScaledVector(B, t).addScaledVector(E, e - 0.13 * (t / 0.9) ** 2).addScaledVector(B.cross(E), x); };
/** Głownia szabli: za cienka na siatkę z gliny, więc wykuta tutaj. Szlif, zbrocze i pióro na końcu mają ostre krawędzie. */
export function glownia(d: DemonRig): SkinnedMesh {
  const N = 18, pos: number[] = [], nor: number[] = [], ix: number[] = [], bone = d.rig.skeleton.bones.findIndex(b => b.name === 'szabla'), a = new Vector3(), b = new Vector3(), c = new Vector3();
  const prof = (v: number) => { const t = 0.055 + v * (BLADE_LEN + 0.03 - 0.055), kon = Math.sqrt(Math.max(0, Math.min(1, (1 - v) / 0.17))), w = (0.0225 + 0.005 * Math.max(0, Math.min(1, (v - 0.55) / 0.2))) * kon + 0.0004, g = 0.0062 * (1 - 0.45 * v) * Math.min(1, kon * 1.4) + 0.0003; return [[w, 0], [w * 0.25, g], [-w * 0.35, g * 0.72], [-w * 0.8, g], [-w, 0], [-w * 0.8, -g], [-w * 0.35, -g * 0.72], [w * 0.25, -g], [w, 0]].map(([e, x]) => glowniaAt(t, e, x)); };
  const rows = Array.from({ length: N + 1 }, (_, j) => prof(j / N));
  for (let i = 0; i < 8; i++) for (let j = 0; j <= N; j++) { const p = rows[j][i], q = rows[j][i + 1], up = rows[Math.min(N, j + 1)][i], dn = rows[Math.max(0, j - 1)][i]; a.subVectors(q, p); b.subVectors(up, dn); c.crossVectors(b, a).normalize(); const o = pos.length / 3; pos.push(p.x, p.y, p.z, q.x, q.y, q.z); nor.push(c.x, c.y, c.z, c.x, c.y, c.z); if (j < N) ix.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
  const n = pos.length / 3, g = new BufferGeometry(), put = (k: string, v: number[], s: number) => g.setAttribute(k, new BufferAttribute(new Float32Array(v), s)), pow = (v: number[]) => Array.from({ length: n }, () => v).flat(); put('position', pos, 3); put('normal', nor, 3); put('color', pow([0.3, 0.29, 0.27]), 3); put('aux', pow([1, 0, 0.95, 0]), 4); put('flap', pow([0]), 1); put('slot', pow([11]), 1); put('skinWeight', pow([1, 0, 0, 0]), 4); g.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(pow([bone, 0, 0, 0])), 4)); g.setIndex(ix);
  const m = new SkinnedMesh(g, d.built.meshes.find(q => q.name === 'glowa')!.material); m.name = 'głownia'; m.bind(d.rig.skeleton, d.built.obj.matrixWorld); m.frustumCulled = false; m.castShadow = true; d.built.obj.add(m); return m;
}
