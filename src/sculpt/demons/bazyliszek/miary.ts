/** Miary Bazyliszka wspólne dla rzeźby i ruchu. Wąż jest wyrzeźbiony prosto, wzdłuż -Z: zwoje układa dopiero ruch. */
import { smooth, type V3 } from '../../clay.ts';

/** Wąż: liczba kości, długość, nasada (przy biodrach). */
export const WAZ = { n: 40, L: 7.4, y: 0.74, z: -0.1 } as const;
/** Promień węża w odległości s od bioder. */
export const gruby = (s: number) => { const u = s / WAZ.L; return 0.018 + 0.212 * (0.9 + 0.1 * smooth(0, 0.16, u)) * (1 - 0.22 * smooth(0.34, 0.6, u)) * (1 - 0.62 * smooth(0.58, 0.87, u)) * (1 - 0.9 * smooth(0.84, 1, u)); };
export const HIPS: V3 = [0, 0.74, -0.1], CHEST: V3 = [0, 0.94, 0.04];
/** Szyja od karku do głowy. Ostatni punkt to zawias głowy. */
export const NECK: V3[] = [[0, 1.1, 0.12], [0, 1.25, 0.17], [0, 1.4, 0.185], [0, 1.55, 0.16], [0, 1.7, 0.12]];
/** Środek czaszki, oko (lewe), promień gałki. */
export const SKULL: V3 = [0, 1.8, 0.22], EYE: V3 = [0.112, 1.843, 0.335], EYE_R = 0.086;
/** Noga: biodro, kolano, pięta, stopa. */
export const LEG: V3[] = [[0.185, 0.73, 0.02], [0.255, 0.6, 0.24], [0.25, 0.3, 0.05], [0.255, 0.05, 0.13]];
/** Skrzydło: bark, łokieć, nadgarstek i trzy palce. */
export const WING: V3[] = [[0.19, 1.02, -0.02], [0.36, 1.13, -0.13], [0.5, 1.25, -0.11]];
export const PALCE: V3[] = [[0.86, 1.42, -0.17], [0.83, 1.05, -0.2], [0.64, 0.82, -0.18]];
/** Korona: siedem mięsistych zębów dookoła czubka głowy. Kąt od przodu, wysokość. */
export const ZEBY = 7;
export const zab = (i: number) => { const a = (i / ZEBY) * Math.PI * 2, x = Math.sin(a) * 0.118, z = Math.cos(a) * 0.122; return { a, at: [x, SKULL[1] + 0.105 - 0.012 * Math.abs(Math.sin(a)), SKULL[2] - 0.03 + z] as V3, h: [0.3, 0.22, 0.26, 0.18, 0.19, 0.27, 0.215][i], /** Wygięcie czubka w bok. */ bend: [0.012, 0.05, -0.028, 0.02, -0.03, 0.03, -0.055][i], out: [Math.sin(a), 0, Math.cos(a)] as V3 }; };
/** Sznur z drobiazgami: środek pętli, promienie, zawieszki (dzwonek, klucz, lusterko). */
export const SZNUR = { at: [0, 1.23, 0.17] as V3, rx: 0.138, rz: 0.15, dip: 0.06 };
export const naSznurze = (a: number): V3 => [Math.sin(a) * SZNUR.rx, SZNUR.at[1] - SZNUR.dip * Math.cos(a), SZNUR.at[2] + Math.cos(a) * SZNUR.rz];
export const ZAWIESZKI = { dzwonek: 0.52, klucz: 0.02, lustro: -0.5 } as const;
/** Powieki, w stopniach od poziomu oka: brzeg górnej i dolnej w rzeźbie (rozchylone, żeby się nie skleiły) i linia, na której się schodzą. */
export const POWIEKI = { gora: 14, dol: -40, styk: -20 } as const;
