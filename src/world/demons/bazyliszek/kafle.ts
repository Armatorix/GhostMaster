import { BufferAttribute, BufferGeometry, SkinnedMesh, Vector3, type Material } from 'three';
import { WAZ, gruby } from '../../../sculpt/demons/bazyliszek/miary.ts';
import { seeded } from '../../units.ts';
import type { DemonRig } from '../base.ts';
import { lin } from '../plachta.ts';
import { F } from './skora.ts';

/** Szkliwo z rozbiórki łazienek: seledyn, krem, zgaszony kobalt, cegła, i ciemne na zygzak. */
const BOK = ['#86aca0', '#a3bfb2', '#d2c9b2', '#bcb49e', '#8ea9b6', '#6c988c'].map(lin), RZADKO = ['#93503c', '#a4823f', '#e2dccb'].map(lin), GRZBIET = ['#171d2c', '#22314d', '#191e22', '#2f4668'].map(lin);
const fala = (x: number) => Math.abs(((x % 1) + 1) % 1 - 0.5) * 4 - 1;

/** Łuski: każda to osobny, sztywny odłamek kafelka przyklejony do kości, więc przy zginaniu ciała rozchodzą się między nimi szpary. */
export function kafle(d: DemonRig, m: Material): SkinnedMesh {
  const r = seeded(1313), R = (a: number, b: number) => a + r() * (b - a), pos: number[] = [], nor: number[] = [], col: number[] = [], aux: number[] = [], bi: number[] = [], bw: number[] = [], ix: number[] = [], names = d.rig.skeleton.bones.map(b => b.name), krok = WAZ.L / (WAZ.n - 1), n = new Vector3(), a = new Vector3(), b = new Vector3(), C = new Vector3(), q = new Vector3(), e = new Vector3();
  const plytka = (s: number, phi: number, pts: [number, number][], th: number, c: [number, number, number], shade: number) => {
    const g = gruby(s), o = pos.length / 3, N = pts.length, u = s / krok, i = Math.min(WAZ.n - 2, Math.floor(u)), t = Math.max(0, Math.min(1, (u - i - 0.12) / 0.76)), k = t * t * (3 - 2 * t), ia = names.indexOf(`w${i}`), kant = 1 + 0.055 * Math.max(0, 1 - Math.abs(phi) * 4);
    n.set(Math.sin(phi), Math.cos(phi), 0); a.set(0, 0, -1); b.crossVectors(a, n); C.set(0, WAZ.y, WAZ.z - s).addScaledVector(n, g * kant - 0.004); const ta = R(-0.09, 0.09) - 0.1, tb = R(-0.1, 0.1);
    for (const top of [1, 0]) pts.forEach(([x, y]) => { const h = top ? th - x * ta - y * tb : -0.012, w = top ? 1 : 1.04; q.copy(C).addScaledVector(a, x * w).addScaledVector(b, y * w).addScaledVector(n, h - (y * y) / (g * 2.2)); pos.push(q.x, q.y, q.z); e.copy(n).addScaledVector(a, ta + x * (top ? 2.2 : 9)).addScaledVector(b, tb + y * (top ? 2.2 : 9)).normalize(); nor.push(e.x, e.y, e.z); col.push(...c.map(v => v * shade * (top ? 1 : 0.35))); aux.push(top ? 1 : 0.3, 0, top ? 0.86 : 0.2, 0); bi.push(ia, ia + 1, 0, 0); bw.push(1 - k, k, 0, 0); });
    for (let j = 1; j < N - 1; j++) ix.push(o, o + j + 1, o + j); for (let j = 0; j < N; j++) { const j2 = (j + 1) % N; ix.push(o + j, o + N + j2, o + N + j, o + j, o + j2, o + N + j2); }
  };
  let s = 0.1, row = 0; while (s < WAZ.L - 0.3) {
    const g = gruby(s), len = 0.05 + 0.2 * g, arc = 2.1, cnt = Math.max(3, Math.round((2 * arc * g) / (0.04 + 0.2 * g))), w = (2 * arc * g) / cnt;
    for (let i = 0; i < cnt; i++) {
      const phi = ((i + 0.5 + (row % 2 ? 0.5 : 0)) / cnt - 0.5) * 2 * arc; if (Math.abs(phi) > arc || r() < 0.055) continue; const x = len * 0.47, y = w * 0.455, j = () => R(-0.1, 0.1) * len, dark = Math.abs(phi - 0.52 * fala(s / 0.74)) < 0.5, pal = dark ? GRZBIET : r() < 0.09 ? RZADKO : BOK, c = pal[Math.floor(r() * pal.length)], kw: [number, number][] = [[-x + j(), -y + j()], [x + j(), -y * 0.92 + j()], [x + j(), y * 0.92 + j()], [-x + j(), y + j()]], sh = R(0.78, 1.15), th = R(0.009, 0.017), los = r();
      if (los < 0.16) { const k = R(0.3, 0.7), p: [number, number] = [kw[0][0] + (kw[1][0] - kw[0][0]) * k, kw[0][1]], z: [number, number] = [kw[3][0] + (kw[2][0] - kw[3][0]) * (1 - k), kw[3][1]], v = 0.004; plytka(s, phi, [kw[0], [p[0] - v, p[1]], [z[0] - v, z[1]], kw[3]], th, c, sh); plytka(s, phi, [[p[0] + v, p[1]], kw[1], kw[2], [z[0] + v, z[1]]], th * R(0.6, 1.1), c, sh * 0.93); }
      else if (los < 0.4) { const f = Math.floor(r() * 4), o1 = kw[(f + 3) % 4], o2 = kw[(f + 1) % 4], k = kw[f], u = R(0.35, 0.65), cut = kw.flatMap((p, z): [number, number][] => (z === f ? [[k[0] + (o1[0] - k[0]) * u, k[1] + (o1[1] - k[1]) * u], [k[0] + (o2[0] - k[0]) * u, k[1] + (o2[1] - k[1]) * u]] : [p])); plytka(s, phi, cut, th, c, sh); }
      else plytka(s, phi, kw, th, c, sh);
    }
    s += len; row++;
  }
  const geo = new BufferGeometry(), put = (k: string, v: number[], c: number) => geo.setAttribute(k, new BufferAttribute(new Float32Array(v), c)), nv = pos.length / 3; put('position', pos, 3); put('normal', nor, 3); put('color', col, 3); put('aux', aux, 4); put('skinWeight', bw, 4); put('flap', new Array<number>(nv).fill(0), 1); put('slot', new Array<number>(nv).fill(F.kafel), 1); put('uv', new Array<number>(nv * 2).fill(0), 2); geo.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(bi), 4)); geo.setIndex(ix);
  const mesh = new SkinnedMesh(geo, m); mesh.name = 'kafle'; mesh.bind(d.rig.skeleton, d.built.obj.matrixWorld); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; d.built.obj.add(mesh); return mesh;
}
