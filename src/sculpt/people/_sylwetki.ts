import type { Bone, V3 } from '../clay.ts';

/** Wymiary jednej sylwetki: wysokości stawów i grubości tułowia. */
export interface Sylwetka {
  id: 'm' | 'k' | 'g' | 'gk' | 'c'; kob: boolean; mied: number; kr1: number; kr2: number; szy: number; glo: number; gloZ: number;
  bark: V3; ram: number; prz: number; kat: number; biodro: V3; kol: number; kos: number;
  klatka: V3; talia: V3; biodra: V3; brzuch?: { c: V3; r: V3 }; biust?: number; szyjaR: number; rekaR: number; nogaR: number;
}
export const SYL: Record<Sylwetka['id'], Sylwetka> = {
  m: { id: 'm', kob: false, mied: 0.93, kr1: 1.04, kr2: 1.2, szy: 1.44, glo: 1.525, gloZ: 0.018, bark: [0.18, 1.385, -0.008], ram: 0.285, prz: 0.255, kat: 38, biodro: [0.088, 0.885, 0], kol: 0.485, kos: 0.088, klatka: [0.158, 0.175, 0.108], talia: [0.132, 0.16, 0.096], biodra: [0.14, 0.12, 0.104], szyjaR: 0.053, rekaR: 0.05, nogaR: 0.078 },
  k: { id: 'k', kob: true, mied: 0.92, kr1: 1.03, kr2: 1.175, szy: 1.4, glo: 1.485, gloZ: 0.018, bark: [0.142, 1.352, -0.006], ram: 0.268, prz: 0.24, kat: 36, biodro: [0.082, 0.885, 0], kol: 0.485, kos: 0.088, klatka: [0.126, 0.155, 0.094], talia: [0.1, 0.14, 0.08], biodra: [0.142, 0.125, 0.108], biust: 0.058, szyjaR: 0.042, rekaR: 0.041, nogaR: 0.074 },
  g: { id: 'g', kob: false, mied: 0.86, kr1: 0.98, kr2: 1.17, szy: 1.42, glo: 1.495, gloZ: 0.03, bark: [0.222, 1.36, -0.004], ram: 0.28, prz: 0.25, kat: 42, biodro: [0.112, 0.81, 0], kol: 0.45, kos: 0.088, klatka: [0.196, 0.19, 0.145], talia: [0.205, 0.18, 0.165], biodra: [0.186, 0.13, 0.148], brzuch: { c: [0, 1.015, 0.075], r: [0.205, 0.195, 0.178] }, szyjaR: 0.068, rekaR: 0.061, nogaR: 0.096 },
  gk: { id: 'gk', kob: true, mied: 0.84, kr1: 0.95, kr2: 1.11, szy: 1.35, glo: 1.425, gloZ: 0.026, bark: [0.176, 1.298, -0.004], ram: 0.258, prz: 0.232, kat: 42, biodro: [0.105, 0.795, 0], kol: 0.44, kos: 0.088, klatka: [0.162, 0.16, 0.128], talia: [0.162, 0.15, 0.135], biodra: [0.2, 0.15, 0.162], brzuch: { c: [0, 0.95, 0.055], r: [0.16, 0.14, 0.135] }, biust: 0.088, szyjaR: 0.053, rekaR: 0.054, nogaR: 0.09 },
  c: { id: 'c', kob: false, mied: 0.975, kr1: 1.09, kr2: 1.255, szy: 1.49, glo: 1.585, gloZ: 0.026, bark: [0.15, 1.438, -0.01], ram: 0.305, prz: 0.28, kat: 34, biodro: [0.074, 0.93, 0], kol: 0.51, kos: 0.088, klatka: [0.128, 0.175, 0.09], talia: [0.104, 0.165, 0.078], biodra: [0.112, 0.11, 0.088], szyjaR: 0.042, rekaR: 0.038, nogaR: 0.058 },
};
const RAD = Math.PI / 180;
export const lokiec = (F: Sylwetka): V3 => [F.bark[0] + F.ram * Math.sin(F.kat * RAD), F.bark[1] - F.ram * Math.cos(F.kat * RAD), F.bark[2] - 0.006];
export const nadgarstek = (F: Sylwetka): V3 => { const l = lokiec(F); return [l[0] + F.prz * Math.sin(F.kat * RAD), l[1] - F.prz * Math.cos(F.kat * RAD), l[2] + 0.022]; };
export const kosciCiala = (F: Sylwetka): Bone[] => [
  { name: 'korzen', at: [0, 0, 0] }, { name: 'miednica', at: [0, F.mied, 0], parent: 'korzen' }, { name: 'kreg1', at: [0, F.kr1, -0.01], parent: 'miednica' }, { name: 'kreg2', at: [0, F.kr2, -0.015], parent: 'kreg1' }, { name: 'szyja', at: [0, F.szy, -0.012], parent: 'kreg2' }, { name: 'glowa', at: [0, F.glo, F.gloZ], parent: 'szyja' },
  ...(['L', 'P'] as const).flatMap(s => { const k = s === 'L' ? 1 : -1, m = (p: V3): V3 => [p[0] * k, p[1], p[2]]; return [
    { name: `bark${s}`, at: m([0.035, F.bark[1] - 0.012, F.bark[2]]), parent: 'kreg2' }, { name: `ramie${s}`, at: m(F.bark), parent: `bark${s}` }, { name: `przed${s}`, at: m(lokiec(F)), parent: `ramie${s}` }, { name: `dlon${s}`, at: m(nadgarstek(F)), parent: `przed${s}` },
    { name: `udo${s}`, at: m(F.biodro), parent: 'miednica' }, { name: `lydka${s}`, at: m([F.biodro[0], F.kol, 0.006]), parent: `udo${s}` }, { name: `stopa${s}`, at: m([F.biodro[0], F.kos, -0.012]), parent: `lydka${s}` }]; }),
  // fałdy spódnicy i połów płaszcza: idą za nogami i kołyszą się
  { name: 'fPrzod', at: [0, F.biodro[1], 0.03], parent: 'miednica' }, { name: 'fPrzod2', at: [0, F.kol, 0.09], parent: 'fPrzod' }, { name: 'fTyl', at: [0, F.biodro[1], -0.03], parent: 'miednica' }, { name: 'fTyl2', at: [0, F.kol, -0.09], parent: 'fTyl' }, { name: 'fL', at: [0.06, F.biodro[1], 0], parent: 'miednica' }, { name: 'fP', at: [-0.06, F.biodro[1], 0], parent: 'miednica' },
];
