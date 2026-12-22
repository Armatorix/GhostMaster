import { BufferAttribute, BufferGeometry, Vector3 } from 'three';

/** Igła: nasada i kierunek w metrach rzeźby, długość, promień nasady, wygięcie w bok (0..1). */
export interface Igla { at: Vector3; dir: Vector3; len: number; r: number; hook?: Vector3 }
const S = 5, K = 3, A = new Vector3(), U = new Vector3(), W = new Vector3(), N = new Vector3();
/**
 * Zęby i kolce liczone w grze: ostrze ma kilka milimetrów, więc siatka z rzeźbiarni robi z niego okruch.
 * `mid` to spoczynkowe miejsce kości, do której siatkę się przypina. Atrybuty pasują do bodyMat.
 */
export function igly(list: readonly Igla[], mid: Vector3, base: readonly [number, number, number], tip: readonly [number, number, number]): BufferGeometry {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [];
  for (const g of list) {
    const o = pos.length / 3; A.copy(g.dir).normalize(); U.set(0.3, 0.2, 1).cross(A).normalize(); W.crossVectors(A, U);
    for (let k = 0; k <= K; k++) { const u = k / K, r = g.r * (1 - u) ** 0.8; for (let i = 0; i < S; i++) { const a = (i / S) * Math.PI * 2; N.copy(U).multiplyScalar(Math.cos(a)).addScaledVector(W, Math.sin(a)); const h = g.hook; pos.push(...[0, 1, 2].map(q => { const c = 'xyz'[q] as 'x' | 'y' | 'z'; return g.at[c] - mid[c] + A[c] * g.len * u + N[c] * r + (h ? h[c] * g.len * u * u : 0); })); nor.push(N.x, N.y, N.z); col.push(...[0, 1, 2].map(q => base[q] + (tip[q] - base[q]) * u)); } }
    for (let k = 0; k < K; k++) for (let i = 0; i < S; i++) { const a = o + k * S + i, b = o + k * S + ((i + 1) % S); idx.push(a, b, a + S, b, b + S, a + S); }
  }
  const n = pos.length / 3, g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3)); g.setAttribute('aux', new BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('flap', new BufferAttribute(new Float32Array(n), 1)); g.setIndex(idx); return g;
}
