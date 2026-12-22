/** Boruta: miejsca wspólne dla rzeźby i ruchu. Metry, postać patrzy w +Z, lewa ręka jest po +X. */
import type { Bone, V3 } from '../../clay.ts';

export const SHOULDER: V3 = [0.39, 1.8, -0.02], ELBOW: V3 = [0.64, 1.47, -0.05], WRIST: V3 = [0.7, 1.17, 0.13];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Osie lewej dłoni w rzeźbie: ku kciukowi, wzdłuż palców, grzbiet. Prawa jest odbiciem. */
export const PALCE: V3 = norm([0.1, -0.85, 0.52]), KCIUK: V3 = norm(cross(PALCE, [1, 0, 0])), GRZBIET: V3 = cross(KCIUK, PALCE);
/** Punkt lewej dłoni: x ku kciukowi, y wzdłuż palców, z na grzbiet (metry). */
export const dlon = (x: number, y: number, z: number): V3 => [0, 1, 2].map(i => WRIST[i] + KCIUK[i] * x + PALCE[i] * y + GRZBIET[i] * z) as V3;
/** Skala dłoni i palce: miejsce nasady w poprzek, długość. */
export const DLON = 1.42, PALEC = [[0.0375, 0.1], [0.0125, 0.114], [-0.0125, 0.105], [-0.036, 0.083]] as const;

/** Szabla w pochwie: środek rękojeści, kierunek głowni, kierunek ostrza. */
export const GRIP: V3 = [0.43, 1.2, 0.21], BLADE: V3 = norm([0.16, -0.93, -0.3]), EDGE: V3 = norm(cross(cross(BLADE, [0, 0.2, 1]), BLADE)), BLADE_LEN = 0.86;
/** Czapka: środek otoku. */
export const CAP: V3 = [0, 2.345, 0.055];
/** Oczy, wąs i usta. */
export const EYE: V3 = [0.0615, 2.168, 0.213], EYE_R = 0.037;
export const WAS: V3[] = [[0.004, 2.074, 0.308], [0.05, 2.073, 0.312], [0.115, 2.064, 0.272], [0.185, 2.078, 0.226], [0.25, 2.115, 0.2], [0.285, 2.19, 0.19], [0.262, 2.262, 0.185], [0.205, 2.27, 0.19], [0.182, 2.222, 0.198], [0.212, 2.196, 0.204]];
/** Uśmiech: środek szczeliny nad x i połowa jej szerokości. */
export const smile = (x: number) => 1.979 + 4.4 * x * x, SMILE = 0.122;

/** Poły kontusza: łańcuchy dookoła, kąt od przodu. */
export const POLY = 10, POLA_A = (i: number) => 0.42 + (i / (POLY - 1)) * (Math.PI * 2 - 0.84), POLA_Y = [1.12, 0.84, 0.56] as const;
export const pola = (a: number, y: number, out = 0): V3 => { const h = Math.max(0, Math.min(1, (1.16 - y) / 0.9)), r = 0.285 + 0.25 * h ** 0.85 + out; return [Math.sin(a) * r, y, -0.01 + Math.cos(a) * r * 0.82]; };
/** Delia: łańcuchy od barków, kąt od pleców (-Z). */
export const DELIA = 7, DELIA_A = (i: number) => (i / (DELIA - 1) - 0.5) * 3.5, DELIA_Y = [1.82, 1.4, 0.95, 0.5] as const;
export const delia = (a: number, y: number, out = 0): V3 => { const h = Math.max(0, Math.min(1, (1.9 - y) / 1.8)), side = Math.abs(Math.sin(a)), rx = 0.44 + 0.36 * h + out, rz = 0.2 + 0.26 * h + out; return [Math.sin(a) * rx, y - 0.03 * side * (1 - h), -0.03 - Math.cos(a) * rz]; };
/** Ogon: od krzyża w prawo i w górę. */
export const TAIL: V3[] = [[-0.02, 1.0, -0.22], [-0.16, 0.74, -0.42], [-0.42, 0.52, -0.42], [-0.72, 0.5, -0.26], [-0.93, 0.68, -0.12], [-0.98, 0.93, -0.06], [-0.9, 1.12, -0.02]];
/** Noga: biodro, kolano, pęcina skokowa, kopyto. */
export const LEG: V3[] = [[0.15, 1.02, 0], [0.2, 0.66, 0.13], [0.2, 0.33, -0.1], [0.215, 0.1, 0.05]];

const m = (p: V3, s: number): V3 => [p[0] * s, p[1], p[2]];
/** Kości konia i jeźdźca z Zajazdu. Mają osobny szkielet, więc stoją na końcu listy. */
export const KON: Bone[] = [
  { name: 'kon', at: [0, 1.22, -0.1] }, { name: 'kzad', at: [0, 1.24, -0.42], parent: 'kon' }, { name: 'kprzod', at: [0, 1.22, 0.34], parent: 'kon' }, { name: 'kszyja', at: [0, 1.38, 0.52], parent: 'kprzod' }, { name: 'kkark', at: [0, 1.74, 0.8], parent: 'kszyja' }, { name: 'kleb', at: [0, 1.93, 0.92], parent: 'kkark' },
  { name: 'kogon1', at: [0, 1.36, -0.72], parent: 'kzad' }, { name: 'kogon2', at: [0, 1.22, -1.02], parent: 'kogon1' }, { name: 'kogon3', at: [0, 1.02, -1.3], parent: 'kogon2' },
  ...([1, -1] as const).flatMap((s): Bone[] => { const n = s > 0 ? 'L' : 'P'; return [
    { name: `kf1${n}`, at: m([0.13, 1.14, 0.42], s), parent: 'kprzod' }, { name: `kf2${n}`, at: m([0.13, 0.72, 0.42], s), parent: `kf1${n}` }, { name: `kf3${n}`, at: m([0.13, 0.3, 0.42], s), parent: `kf2${n}` },
    { name: `kz1${n}`, at: m([0.14, 1.16, -0.52], s), parent: 'kzad' }, { name: `kz2${n}`, at: m([0.14, 0.76, -0.42], s), parent: `kz1${n}` }, { name: `kz3${n}`, at: m([0.14, 0.44, -0.66], s), parent: `kz2${n}` }]; }),
  { name: 'jazda', at: [0, 1.5, -0.08], parent: 'kon' }, { name: 'jtulow', at: [0, 1.72, -0.08], parent: 'jazda' }, { name: 'jglowa', at: [0, 2.08, -0.04], parent: 'jtulow' }, { name: 'jplaszcz', at: [0, 1.95, -0.2], parent: 'jtulow' }, { name: 'jplaszcz2', at: [0, 1.6, -0.52], parent: 'jplaszcz' },
  { name: 'jramie', at: [-0.2, 1.96, -0.08], parent: 'jtulow' }, { name: 'jlokiec', at: [-0.36, 2.16, -0.02], parent: 'jramie' }, { name: 'jszabla', at: [-0.36, 2.42, 0.06], parent: 'jlokiec' }, { name: 'jpochodnia', at: [-0.36, 2.42, 0.06], parent: 'jlokiec' },
];

export const KOSCI: Bone[] = [
  { name: 'root', at: [0, 0, 0] }, { name: 'hips', at: [0, 1.1, 0], parent: 'root' }, { name: 'spine', at: [0, 1.3, 0], parent: 'hips' }, { name: 'chest', at: [0, 1.56, -0.02], parent: 'spine' }, { name: 'neck', at: [0, 1.92, 0], parent: 'chest' }, { name: 'head', at: [0, 2.03, 0.05], parent: 'neck' }, { name: 'jaw', at: [0, 2.05, 0.08], parent: 'head' },
  { name: 'broda1', at: [0, 1.95, 0.22], parent: 'jaw' }, { name: 'broda2', at: [0, 1.82, 0.26], parent: 'broda1' }, { name: 'broda3', at: [0, 1.69, 0.27], parent: 'broda2' },
  { name: 'czapka', at: CAP, parent: 'head' }, { name: 'pioro1', at: [0.075, 2.42, 0.215], parent: 'czapka' }, { name: 'pioro2', at: [0.12, 2.66, 0.19], parent: 'pioro1' }, { name: 'pioro3', at: [0.21, 2.86, 0.1], parent: 'pioro2' },
  ...TAIL.map((at, i): Bone => ({ name: `ogon${i}`, at, parent: i ? `ogon${i - 1}` : 'hips' })), { name: 'kutas', at: [-0.88, 1.17, -0.015], parent: `ogon${TAIL.length - 1}` },
  ...([1, -1] as const).flatMap((s): Bone[] => { const n = s > 0 ? 'L' : 'P', S = DLON, q = (x: number, y: number, z: number) => m(dlon(x * S, y * S, z * S), s), i2 = (a: number, b: number) => (a + b) / 2; return [
    { name: `bark${n}`, at: m([0.2, 1.8, -0.02], s), parent: 'chest' }, { name: `arm${n}`, at: m(SHOULDER, s), parent: `bark${n}` }, { name: `fore${n}`, at: m(ELBOW, s), parent: `arm${n}` }, { name: `hand${n}`, at: m(WRIST, s), parent: `fore${n}` },
    { name: `wsk1${n}`, at: q(PALEC[0][0], 0.092, 0), parent: `hand${n}` }, { name: `wsk2${n}`, at: q(PALEC[0][0], 0.092 + PALEC[0][1] * 0.45, 0), parent: `wsk1${n}` }, { name: `sro1${n}`, at: q(PALEC[1][0], 0.096, 0), parent: `hand${n}` }, { name: `sro2${n}`, at: q(PALEC[1][0], 0.096 + PALEC[1][1] * 0.45, 0), parent: `sro1${n}` },
    { name: `mal1${n}`, at: q(i2(PALEC[2][0], PALEC[3][0]), 0.09, 0), parent: `hand${n}` }, { name: `mal2${n}`, at: q(i2(PALEC[2][0], PALEC[3][0]), 0.09 + 0.043, 0), parent: `mal1${n}` }, { name: `kciuk${n}`, at: q(0.03, 0.03, -0.008), parent: `hand${n}` },
    { name: `udo${n}`, at: m(LEG[0], s), parent: 'hips' }, { name: `golen${n}`, at: m(LEG[1], s), parent: `udo${n}` }, { name: `skok${n}`, at: m(LEG[2], s), parent: `golen${n}` }, { name: `kopyto${n}`, at: m(LEG[3], s), parent: `skok${n}` },
    { name: `was1${n}`, at: m(WAS[1], s), parent: 'head' }, { name: `was2${n}`, at: m(WAS[3], s), parent: `was1${n}` }, { name: `was3${n}`, at: m(WAS[5], s), parent: `was2${n}` }, { name: `powG${n}`, at: m(EYE, s), parent: 'head' }, { name: `powD${n}`, at: m(EYE, s), parent: 'head' }, { name: `brew${n}`, at: m([0.03, 2.228, 0.24], s), parent: 'head' },
    ...[1.78, 1.5, 1.2, 0.92].map((y, i): Bone => ({ name: `wylot${i + 1}${n}`, at: m([0.5 + 0.03 * i, y, -0.1 - 0.015 * i], s), parent: i ? `wylot${i}${n}` : `bark${n}` })),
    { name: `pas1${n}`, at: [s > 0 ? 0.13 : 0.2, 1.16, 0.3], parent: 'hips' }, { name: `pas2${n}`, at: [s > 0 ? 0.13 : 0.21, 0.93, 0.36], parent: `pas1${n}` }, { name: `pas3${n}`, at: [s > 0 ? 0.13 : 0.22, 0.7, 0.4], parent: `pas2${n}` }]; }),
  ...Array.from({ length: POLY }, (_, i) => POLA_Y.map((y, k): Bone => ({ name: `pola${i}${k + 1}`, at: pola(POLA_A(i), y), parent: k ? `pola${i}${k}` : 'hips' }))).flat(), ...POLA_Y.map((y, k): Bone => ({ name: `zupan${k + 1}`, at: pola(0, y, -0.03), parent: k ? `zupan${k}` : 'hips' })),
  ...Array.from({ length: DELIA }, (_, i) => DELIA_Y.map((y, k): Bone => ({ name: `delia${i}${k + 1}`, at: delia(DELIA_A(i), y), parent: k ? `delia${i}${k}` : 'chest' }))).flat(),
  { name: 'pochwa', at: [0.36, 1.18, 0.17], parent: 'hips' }, { name: 'szabla', at: GRIP, parent: 'pochwa' },
  ...KON,
];
