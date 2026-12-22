import { Quaternion, Vector3, Euler, type Bone } from 'three';
import model from '../../models/bazyliszek.bin';
import { CHEST, HIPS, LEG, NECK, PALCE, POWIEKI, WAZ, WING, ZEBY, zab } from '../../sculpt/demons/bazyliszek/miary.ts';
import { Dangle } from '../model.ts';
import type { DemonSpec } from './base.ts';
import { castGate, co, env, mix, skok, smooth, snap, spring } from './plachta.ts';
import { drobiazgi, lypie, type Lypnij } from './bazyliszek/drobiazgi.ts';
import { kafle } from './bazyliszek/kafle.ts';
import { skoraMat } from './bazyliszek/skora.ts';
import { Zwoje, rama, type Uklad } from './bazyliszek/zwoje.ts';
import { Pendulum, dress, hang } from './bazyliszek/narzedzia.ts';

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), SIDES = [['L', 1], ['P', -1]] as const, UP = V(0, 1, 0), RX = V(1, 0, 0), FLUX = '#ff4fe0', FLUX2 = '#ffd0f4';
interface Bag {
  zw: Zwoje; u: Uklad; dang: [Dangle, number][]; wahadla: [string, Pendulum, Vector3][]; lyp: Record<'L' | 'P', Lypnij>;
  /** Moc przygaszona dla ciała: ma świecić spojrzenie, a nie skóra. */ ciche: { value: number };
  /** Ile ciała wyszło z mebla: -1 jeszcze nie wiadomo, 0 schowany, 1 na miejscu. */ q: number;
  /** Stopy (cel w układzie modelu), powieki i głowa pamiętają poprzednią klatkę. */ foot: Record<'L' | 'P', Vector3>; lid: Record<'L' | 'P', number>; J: Vector3; open: number; /** Kierunek jazdy, wygładzony. */ kier: number;
}
const Q = V(), A = V(), B = V(), C = V(), D = V(), H = V(), J = V(), N0 = V(), T0 = V(), T1 = V(), F0 = V(), F1 = V(), KN = V(), HK = V(), qH = new Quaternion(), qC = new Quaternion(), qG = new Quaternion(), q1 = new Quaternion(), q2 = new Quaternion(), qY = new Quaternion(), E = new Euler(0, 0, 0, 'YXZ');
const rel = (a: readonly number[], b: readonly number[]) => V(a[0] - b[0], a[1] - b[1], a[2] - b[2]), rChest = rel(CHEST, HIPS), rNeck = rel(NECK[0], CHEST), rLeg = { L: rel(LEG[0], HIPS), P: rel([-LEG[0][0], LEG[0][1], LEG[0][2]], HIPS) };
/** Odwrotności ram spoczynkowych szyi: obrót kości to rama bieżąca razy odwrotność spoczynkowej. */
const REST = NECK.map((_p, i) => rama(rel(NECK[Math.min(4, i + 1)], NECK[Math.max(0, i - 1)]), V(1, 0, 0), new Quaternion()).invert());
const mirr = (p: readonly number[], s: number) => V(p[0] * s, p[1], p[2]), noga = (s: number) => { const [h, k, a, f] = LEG.map(p => mirr(p, s)); return { hk: k.clone().sub(h), ka: a.clone().sub(k), af: f.clone().sub(a) }; }, NOGI = { L: noga(1), P: noga(-1) };
const ANG = PALCE.map(p => Math.atan2(p[1] - WING[2][1], p[0] - WING[2][0])), OS = { L: V(0.95, 0, -0.3).normalize(), P: V(0.95, 0, 0.3).normalize() }, KOR = Array.from({ length: ZEBY }, (_, i) => { const o = zab(i).out; return V(o[2], 0, -o[0]); });

/** Obrót powiek od rzeźby do zamkniętego oka. */
const ZAMK = { gora: ((POWIEKI.gora - POWIEKI.styk) * Math.PI) / 180, dol: ((POWIEKI.dol - POWIEKI.styk - 3) * Math.PI) / 180 };

/** Noga: stopa stoi w celu, kolano idzie głównie na zewnątrz (pięta bywa wyżej niż biodro i kolano do przodu przeskakiwałoby na drugą stronę). */
function krok(b: Record<string, Bone>, n: 'L' | 'P', s: number, hip: Vector3, foot: Vector3, yaw: number, tilt: number, pitch: number, curl: number) {
  const g = NOGI[n], l1 = g.hk.length(), l2 = g.ka.length(), l3 = g.af.length(); qY.setFromAxisAngle(UP, yaw); HK.set(0, Math.cos(tilt) * l3, -Math.sin(tilt) * l3).applyQuaternion(qY).add(foot); A.subVectors(HK, hip); A.addScaledVector(D.set(s * 0.45, -0.85, 0.3), 0.3 * smooth(0.34, 0.12, A.length())); const L = Math.min(l1 + l2 - 0.004, Math.max(Math.abs(l1 - l2) + 0.02, A.length())); A.normalize(); HK.copy(hip).addScaledVector(A, L);
  const c = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), h = Math.sqrt(Math.max(0, 1 - c * c)); B.set(s * 0.85, 0.4, 0.5).applyQuaternion(qY); B.addScaledVector(A, -B.dot(A)).normalize(); KN.copy(hip).addScaledVector(A, l1 * c).addScaledVector(B, l1 * h);
  const put = (name: string, at: Vector3, to: Vector3, rest: Vector3) => { const q = b[name]; q.position.copy(at); q.quaternion.setFromUnitVectors(C.copy(rest).normalize(), D.subVectors(to, at).normalize()); };
  put(`leg${n}`, hip, KN, g.hk); put(`knee${n}`, KN, HK, g.ka); put(`hock${n}`, HK, foot, g.af); const f = b[`foot${n}`]; f.position.copy(foot); f.quaternion.setFromAxisAngle(RX, pitch).premultiply(qY); b[`toe${n}`].rotation.x = curl; b[`tip${n}`].rotation.x = curl * 0.9;
}

export const spec: DemonSpec = {
  model, flux: FLUX, flux2: FLUX2, aura: 0.05, body: 1,
  setup(d) {
    const ciche = { value: 0 }, g = { ...d.g, sPower: ciche }, cialo = skoraMat(d.cell, g, 0.42), pioro = skoraMat(d.cell, g, 0.08), kafel = skoraMat(d.cell, g, 0.26); dress(d, m => (m.includes(':') ? pioro : m === 'waz' ? kafel : cialo)); kafle(d, kafel); drobiazgi(d, pioro);
    const b = d.rig.bones, bag: Bag = {
      zw: new Zwoje(d), u: { obrot: 0, r0: 0.4, r1: 0.7, fala: 0.02, faza: 0, garb: 0, faza2: 0, stos: 1, ogon: 0, bat: 0, dir: V(0, -0.5, -0.85), proste: 0.45, cofka: 0, mebel: V(-1.25, 0.45, -0.35) },
      dang: [...Array.from({ length: ZEBY }, (_, i): [Dangle, number] => [new Dangle([b[`kor${i}`]], 46 + (i % 3) * 7, 0.8), 0.03]), [new Dangle([b.wattleL], 26, 1.1), 0.03], [new Dangle([b.wattleP], 22, 1.1), 0.03], [new Dangle([b.gular], 30, 0.9), 0]],
      wahadla: [['dzwonek', new Pendulum(0.1, 1.1), V(0.12, 0, 0.5)], ['klucz', new Pendulum(0.17, 0.8), V(0, 0, 0.5)], ['lustro', new Pendulum(0.13, 0.9), V(-0.12, 0, 0.5)]], lyp: { L: lypie(d, 1), P: lypie(d, -1) }, q: -1, foot: { L: V(), P: V() }, lid: { L: 0, P: 0 }, J: V(0, 0.6, 0.5), open: 0, kier: 0, ciche,
    }; Object.assign(d.bag, bag);
  },
  animate(a) {
    const { d, b, t, dt, near, power, cast, since: x, look } = a, g = d.bag as unknown as Bag, u = g.u, seed = d.g.sSeed.value, tt = t + seed, busy = castGate(d, x, power, 3.9), c = busy ? cast : -1, slow = a.calm ? 0.5 : 1;
    g.ciche.value = power * 0.3;
    // --- wejście i zniknięcie: wąż wysuwa się z mebla i zwija po własnym śladzie, znika tą samą drogą
    if (g.q < 0) g.q = d.show > 0.9 ? 1 : 0; g.q = Math.max(0, Math.min(1, g.q + dt * (d.showGoal > 0.5 ? 0.66 : -2.2))); const pull = d.g.sPull.value; if (d.showGoal > 0.5 && pull.w > 0.05) u.mebel.set(pull.x, pull.y * 0.5 + 0.5, pull.z).clampLength(0.7, 1.7);
    const wy = 1 - (1 - g.q) ** 1.6, cofka = (1 - wy) * (WAZ.L + g.zw.dojscie), jazda = smooth(0, 1.2, cofka);
    // --- spoczynek: ciało płynie wolno, głowa skacze jak u ptaka
    const oddech = Math.sin(tt * 1.35), pl = Math.sin(tt * 0.31), quiet = 1 - (busy ? env(x, 0, 0.12, 2, 3) : 0); let hx = 0.03 * Math.sin(tt * 0.43), hy = 0.84 + 0.012 * oddech, hz = 0.08 + 0.025 * Math.sin(tt * 0.37 + 1), pitch = 0.42 - 0.12 * near + 0.03 * oddech, roll = 0.05 * Math.sin(tt * 0.43 + 0.6), twist = 0.1 * pl;
    A.copy(look); d.built.obj.worldToLocal(Q.copy(look)); let jx = 0.07 * skok(tt, 1.7, 3, 0.09) * quiet, jy = 1.36 + 0.13 * near + 0.05 * skok(tt, 2.3, 5, 0.1) * quiet, jz = 0.6 + 0.05 * skok(tt, 1.7, 4, 0.09) * quiet; const ay = Math.max(-1.05, Math.min(1.05, Math.atan2(Q.x, Q.z - 0.5))), ap = Math.max(-0.5, Math.min(0.6, -Math.atan2(Q.y - jy - 0.12, Math.hypot(Q.x, Q.z - 0.5))));
    let yaw = ay * (0.45 + 0.5 * near) + skok(tt, 1.15, 1, 0.07) * (0.5 - 0.3 * near) * quiet, nod = ap * near + 0.12 * skok(tt, 1.15, 2, 0.07) * quiet + 0.06, tip = skok(tt, 1.9, 7, 0.08) * (0.2 + 0.2 * near) * quiet;
    let lidL = 0.36 + 0.08 * near + 0.05 * skok(tt, 2.1, 12, 0.2), lidP = 0.28 + 0.1 * near + 0.06 * skok(tt, 2.7, 13, 0.2), jaw = 0.03 + 0.02 * oddech, brow = 0, gul = 0.5 + 0.5 * Math.sin(tt * 0.9), gulA = Math.max(0, Math.sin(tt * 0.7)) ** 2 * 0.8, tongue = 0, tw = 0, crown = 0.12 * near, wingL = 0.04, wingP = 0.04, wing = 0, rise = 0, speed = 0.9, fala = 0.022, garb = 0.35, ogon = 0.12 + 0.05 * Math.sin(tt * 0.9), bat = tt * 1.1, obrot = 0.34 * pl + 0.1 * Math.sin(tt * 0.83), ciasno = 0.03 * Math.sin(tt * 0.5), tapL = 0, grip = 0, shake = 0;
    const lick = co(tt, 2.9, 5, 0.62); tongue = Math.sin(lick * Math.PI) * (lick > 0 ? 1 : 0) * quiet; tw = Math.sin(tt * 44);
    if (quiet > 0.01) {
      const nap = co(tt, 19, 3, 5.5) * (near < 0.25 ? 1 : 0), n = env(nap, 0.08, 0.5, 0.84, 0.86) * quiet, jerk = snap(nap, 0.86, 60, 26) * quiet; jy -= 0.2 * n; jz += 0.07 * n; nod += 0.5 * n - 0.35 * jerk; yaw *= 1 - 0.8 * n; tip = mix(tip, 0.25, n); lidL *= 1 - n; lidP *= 1 - n; crown -= 0.15 * n;
      // lusterko obraca się na sznurku, łapie blask i patrzy na niego
      const m = nap > 0 ? 0 : co(tt, 14.5, 6, 2.6), se = env(m, 0.04, 0.12, 0.34, 0.37) * quiet, fl = spring(m, 0.35, 40, 20) * (1 - smooth(0.78, 0.95, m)) * (m > 0.35 ? quiet : 0); yaw = mix(yaw, -0.35, se) ; nod = mix(nod, 0.75, se); jy -= 0.06 * se; lidL += 0.2 * se; lidP += 0.35 * se; yaw = mix(yaw, 1.05, fl); nod = mix(nod, -0.3, fl); tip = mix(tip, -0.35, fl); jy += 0.16 * fl; jz -= 0.17 * fl; lidL *= 1 - fl; lidP *= 1 - fl; wingP += 0.75 * fl; crown += 0.5 * fl; twist += 0.2 * fl; shake += 0.4 * fl;
      const ya = nap > 0 || m > 0 ? 0 : co(tt, 23, 11, 3), z = env(ya, 0.1, 0.4, 0.62, 0.85) * quiet; jaw += 0.95 * z; nod -= 0.45 * z; jy += 0.05 * z; lidL *= 1 - z; lidP *= 1 - z; tongue = Math.max(tongue * (1 - z), 0.55 * smooth(0.3, 0.5, ya) * z); tw *= 1 - z; wingL += 0.3 * z; wingP += 0.3 * z; crown += 0.35 * z;
      const tap = co(tt, 6.3, 8, 1.3); if (tap > 0) tapL = Math.max(0, Math.sin(tap * Math.PI * 6)) ** 0.7 * 0.8 * quiet;
    }
    if (c === 0) { // Syk: głowa tuż nad zwojami, język, całe ciało rusza z miejsca
      const w = env(x, 0, 0.16, 1.15, 1.7), go = smooth(0.1, 1.2, x) - smooth(1.4, 3.8, x); jy = mix(jy, 1.12, w); jz = mix(jz, 0.72, w); jx = mix(jx, 0.16 * Math.sin(x * 4.2), w); yaw = mix(yaw, ay + 0.45 * Math.sin(x * 4.2 - 0.6), w); nod = mix(nod, 0.1, w); tip = mix(tip, 0.22 * Math.sin(x * 4.2), w); pitch += 0.2 * w; jaw = mix(jaw, 0.42 + 0.05 * tw, w); tongue = mix(tongue, 0.75 + 0.25 * Math.sin(x * 13), w); lidL = mix(lidL, 0.36, w); lidP = mix(lidP, 0.3, w); gulA += 1.2 * w; fala += 0.055 * w; speed += 6.5 * w; obrot += 1.5 * go; garb += 0.6 * w; ogon += 0.28 * w; bat += Math.PI * 4 * smooth(0, 1.6, x); crown += 0.3 * w; wing += 0.12 * w; brow -= 0.4 * w;
    } else if (c === 1) { // Oczy: zamiera, zaciska powieki i nagle otwiera obie
      const hold = env(x, 0, 0.1, 1.75, 2.3), sq = env(x, 0, 0.08, 0.17, 0.2), o = smooth(0.18, 0.25, x) * (1 - smooth(1.6, 1.95, x)), oP = smooth(0.24, 0.31, x) * (1 - smooth(1.9, 2.25, x)); jy = mix(jy, 1.5, hold) + 0.03 * sq; jz = mix(jz, 0.72, hold) - 0.12 * sq; jx = mix(jx, 0, hold); yaw = mix(yaw, ay * 0.9, hold); nod = mix(nod, 0.04, hold) + 0.2 * sq; tip = mix(tip, 0.42 * smooth(0.3, 1.5, x), hold); lidL = mix(lidL * (1 - sq), 0.92, o); lidP = mix(lidP * (1 - sq), 0.92, oP); speed *= 1 - 0.95 * hold; gulA += 0.9 * hold; tongue *= 1 - hold; crown += 0.5 * o; brow += 0.7 * o; jaw = mix(jaw, 0.1, hold); wing += 0.1 * hold;
    } else if (c === 2) { // Kamień: odchyla się jak kobra i dziobie spojrzeniem
      const bk = env(x, 0, 0.17, 0.2, 0.27), st = spring(x, 0.22, 19, 8) * (1 - smooth(1.5, 2.3, x)), tr = Math.sin(x * 61) * env(x, 0.24, 0.3, 0.7, 1.5); hy += 0.12 * bk + 0.1 * st; hz += -0.1 * bk + 0.1 * st; pitch += -0.35 * bk + 0.16 * st; jy = mix(mix(jy, 1.82, bk), 1.45, st); jz = mix(mix(jz, 0.22, bk), 0.98, st); jx = mix(jx, 0, Math.max(bk, st)); yaw = mix(yaw, ay, Math.max(bk, st)); nod = mix(nod, 0.28 * bk + (ap * 0.8 + 0.03 * tr) * st, Math.max(bk, st)); tip = mix(tip, 0.04 * tr, Math.max(bk, st)); lidL = mix(lidL * (1 - bk), 1, smooth(0.2, 0.27, x) * (1 - smooth(1.5, 2.0, x))); lidP = mix(lidP * (1 - bk), 1, smooth(0.2, 0.27, x) * (1 - smooth(1.6, 2.1, x))); jaw = mix(jaw, 0.62, st); wing += 0.85 * st + 0.2 * bk; crown += 0.9 * Math.max(bk, st); brow -= 0.7 * st; speed += 3 * st; fala += 0.02 * st; ogon += 0.3 * st; bat += Math.PI * 4 * smooth(0.2, 2.4, x); grip = st; gulA += 0.8 * st; tongue *= 1 - bk; shake += 0.25 * st;
    } else if (c === 3) { // Śmiertelny wzrok: kłąb się zaciska, wyrasta pod sufit, unosi powieki i powoli przesuwa wzrok po pokoju
      const dn = env(x, 0, 0.12, 0.14, 0.26), up = spring(x, 0.13, 9.5, 6.5) * (1 - smooth(2.75, 3.5, x)), op = smooth(0.3, 0.36, x) * 0.3 + smooth(0.4, 0.5, x) * 0.7, sw = smooth(0.7, 2.35, x), end = smooth(2.45, 2.6, x), w = Math.min(1, up), tr = Math.sin(x * 47) * env(x, 0.4, 0.5, 1.2, 2.4); rise = up; hy += -0.14 * dn + 0.74 * up; hz += -0.14 * up; hx = mix(hx, 0.13 * Math.sin(x * 2.4 - 0.4), w); pitch += 0.25 * dn - 0.62 * up; jy = mix(jy - 0.22 * dn, 2.24 + 0.03 * Math.sin(x * 5), w); jz = mix(jz, 0.36 - 0.1 * end, w); jx = mix(jx, 0.24 * Math.sin((sw - 0.5) * 2.6), w); yaw = mix(yaw, mix(-0.85, 0.85, sw), w); nod = mix(nod + 0.4 * dn, 0.3 - 0.06 * Math.sin(x * 5) + 0.02 * tr, w); tip = mix(tip, 0.14 * Math.sin((sw - 0.5) * 5) + 0.02 * tr, w); lidL = mix(lidL * (1 - dn), 1.08 * op, smooth(0.05, 0.3, x)) * (1 - end); lidP = mix(lidP * (1 - dn), 1.08 * op, smooth(0.05, 0.3, x)) * (1 - end); jaw = mix(jaw, 0.95 + 0.06 * tr, w * op * (1 - end)); wing += up * 1.05 + 0.05 * tr; crown += 1.15 * up - 0.4 * dn; brow += op * (1 - end); speed += 5 * w + 4 * dn; fala += 0.05 * w; garb += 0.65 * w; obrot += 2.2 * smooth(0.1, 2.8, x) - 2.2 * smooth(2.8, 3.9, x); ciasno -= 0.09 * w; ogon += 0.55 * w; bat += (Math.PI * 10 * x) / 3.9; gulA += 1 * w; tongue = mix(tongue, 0.8 * env(x, 0.5, 0.62, 2.1, 2.4), w); shake += 0.3 * w;
      // na końcu lusterko podskakuje na sznurku: pierwszy raz od lat widzi, na co wszyscy patrzyli
      yaw = mix(yaw, 1.1, end * w); nod = mix(nod, -0.15, end * w); tip = mix(tip, -0.4, end * w);
    }
    for (const k of ['L', 'P'] as const) { const goal = Math.max(0, k === 'L' ? lidL : lidP); g.lid[k] += (goal - g.lid[k]) * (1 - Math.exp(-dt * (busy ? 60 : 24))); } g.open = Math.max(g.lid.L, g.lid.P);
    // --- jazda z mebla: biodra idą po torze, głowa wystaje do przodu
    u.faza += dt * speed * 2.1 * slow; u.faza2 += dt * (0.7 + 0.45 * speed) * slow; u.obrot = obrot; u.r0 = 0.36 + ciasno - 0.03 * Math.min(1, rise); u.r1 = 0.64 + ciasno * 1.5; u.fala = fala; u.garb = garb; u.stos = 1 - 0.12 * Math.min(1, rise); u.ogon = ogon; u.bat = bat; u.cofka = cofka;
    H.set(hx, hy, hz); E.set(pitch, twist, roll); qH.setFromEuler(E); u.dir.set(0, -0.42, -0.9).applyQuaternion(q1.setFromAxisAngle(RX, pitch * 0.25)); if (rise > 0) u.dir.lerp(A.set(0, -1, -0.12), Math.min(1, rise)).normalize(); u.proste = 0.4 + 0.12 * Math.min(1, rise); g.zw.uloz(H, u);
    if (jazda > 0) { A.copy(b.w0.position); T0.copy(A).sub(b.w1.position); if (Math.hypot(T0.x, T0.z) > 0.35 * T0.length()) { const k = Math.atan2(T0.x, T0.z) - g.kier; g.kier += Math.atan2(Math.sin(k), Math.cos(k)) * (1 - Math.exp(-dt * 11)); } if (jazda > 0.999) g.kier = Math.atan2(Math.sin(g.kier), Math.cos(g.kier)); const kier = g.kier; H.lerp(A.setY(A.y + 0.12), jazda); E.set(mix(pitch, 1.0, jazda), mix(twist, kier, jazda), roll); qH.setFromEuler(E); A.set(0, 0.5 + 0.1 * Math.sin(t * 9), 0.62).applyAxisAngle(UP, kier).add(H); jx = mix(jx, A.x, jazda); jy = mix(jy, Math.max(0.35, A.y - 0.32), jazda); jz = mix(jz, A.z, jazda); yaw = mix(yaw, kier, jazda); nod = mix(nod, 0.15, jazda); lidL = lidP = 0.5; jaw = mix(jaw, 0.4, jazda); }
    // --- tułów
    b.hips.position.copy(H); b.hips.quaternion.copy(qH); const br = 1 + 0.018 * oddech; b.hips.scale.setScalar(1 + 0.008 * oddech); A.copy(rChest).applyQuaternion(qH).add(H); E.set(pitch * 0.3 - 0.15 * Math.min(1, rise), twist * 0.6 + yaw * 0.12, -roll * 0.6 + shake * 0.012 * Math.sin(t * 53)); qC.setFromEuler(E).premultiply(qH); b.chest.position.copy(A); b.chest.quaternion.copy(qC); b.chest.scale.set(br, br, 1 + 0.03 * oddech); N0.copy(rNeck).applyQuaternion(qC).add(A);
    // --- szyja: krzywa między karkiem a głową. Gdy głowa jest blisko, wygina się w S
    J.set(jx, jy, jz).sub(H); g.J.lerp(J, 1 - Math.exp(-dt * (busy ? 40 : 26))); if (dt === 0) g.J.copy(J); J.copy(g.J).add(H); const dist = J.distanceTo(N0), max = 0.8; if (dist > max) { J.sub(N0).multiplyScalar(max / dist).add(N0); } E.set(nod, yaw, tip); qG.setFromEuler(E); const arc = Math.min(0.5 + 1.4 * Math.max(0, 0.66 - Math.min(dist, max)), 1.75 * dist);
    T0.set(0, 0.93, 0.36).applyQuaternion(qC).multiplyScalar(arc); T1.set(0, 0.9, 0.12).applyQuaternion(qG).multiplyScalar(arc * 0.95); F0.set(1, 0, 0).applyQuaternion(qC); F1.set(1, 0, 0).applyQuaternion(qG);
    for (let i = 0; i < 4; i++) { const s = i / 4, s2 = s * s, s3 = s2 * s, bn = b[`neck${i + 1}`]; bn.position.set(0, 0, 0).addScaledVector(N0, 2 * s3 - 3 * s2 + 1).addScaledVector(T0, s3 - 2 * s2 + s).addScaledVector(J, -2 * s3 + 3 * s2).addScaledVector(T1, s3 - s2); B.set(0, 0, 0).addScaledVector(N0, 6 * s2 - 6 * s).addScaledVector(T0, 3 * s2 - 4 * s + 1).addScaledVector(J, -6 * s2 + 6 * s).addScaledVector(T1, 3 * s2 - 2 * s); rama(B, C.copy(F0).lerp(F1, s), q1); bn.quaternion.copy(q1).multiply(REST[i]); const ob = 1 + 0.05 * gul * (i === 1 ? 1 : 0.4); bn.scale.set(ob, 1, ob); }
    b.head.position.copy(J); b.head.quaternion.copy(qG); b.jaw.rotation.x = Math.min(1.05, Math.max(0, jaw)) * 0.62; const flut = gulA * 0.075 * Math.sin(t * 57); b.gular.scale.set(1 + 0.07 * gul + flut, 1 + 0.05 * gul + flut * 0.7, 1 + 0.12 * gul + flut * 1.2); b.gular.position.y -= 0.02 * jaw;
    { const k = Math.max(0, Math.min(1, tongue)); b.tongue1.position.z += -0.16 + 0.2 * k; b.tongue2.position.z += -0.06 * (1 - k); b.tongue3.position.z += -0.06 * (1 - k); b.tongue1.rotation.x = 0.1 * k; b.tongue2.rotation.x = (0.24 + 0.22 * tw) * k; b.tongue3.rotation.x = (0.2 + 0.5 * Math.sin(tt * 44 - 1.1)) * k; b.tongue2.rotation.y = 0.2 * Math.sin(tt * 17) * k; }
    for (const [n, s] of SIDES) {
      const o = g.lid[n], op = Math.min(1.1, o); b[`lid${n}`].quaternion.setFromAxisAngle(OS[n], ZAMK.gora - 1.35 * op); b[`low${n}`].quaternion.setFromAxisAngle(OS[n], ZAMK.dol + 0.55 * op); const br2 = b[`brow${n}`]; br2.position.y += 0.016 * op + 0.012 * brow; br2.rotation.z = s * (0.28 * Math.min(0, brow) + 0.1 * Math.max(0, brow)); g.lyp[n].oK.value = smooth(0.06, 0.95, o) * (0.55 + 0.45 * smooth(0.5, 1, o)); g.lyp[n].oB.value = busy ? power * smooth(0.5, 1, o) * (0.5 + 0.17 * a.tier) : 0;
      // --- skrzydła: złożone jak zepsuty parasol, przy mocy rozpięte
      const k = Math.max(0, Math.min(1.12, (n === 'L' ? wingL : wingP) + wing)), z = 1 - Math.min(1, k), tik = 0.05 * Math.sin(co(tt, 4.1, 20 + s, 0.5) * Math.PI * 4); b[`wing1${n}`].rotation.set(0.15 * z, s * (1.0 * z - 0.1 * k), s * (-0.55 * z + 0.3 * (k - 0.6) + tik + 0.02 * oddech)); b[`wing2${n}`].rotation.set(0, s * -0.5 * z, s * (0.95 * z + 0.12 * k)); PALCE.forEach((_p, i) => { b[`pal${n}${i}`].rotation.z = s * ((-1.75 - 0.1 * i - ANG[i]) * z + (i === 0 ? 0.22 : i === 1 ? 0.08 : -0.06) * k + tik * (1 + i * 0.5) + 0.05 * k * Math.sin(t * 21 + i * 2)); b[`pal${n}${i}`].rotation.y = s * 0.15 * i * z; });
      // --- nogi: lewa wyżej, na pierwszym zwoju, prawa niżej. Szpony trzymają własne ciało jak grzędę
      const f = g.foot[n], fx = s > 0 ? 0.2 : -0.23, fz = s > 0 ? 0.36 : 0.42, fly = Math.min(1, Math.max(smooth(0.02, 0.6, rise), jazda)); A.set(fx, g.zw.wierzch(fx, fz) + 0.035, fz); f.lerp(A, f.lengthSq() ? 1 - Math.exp(-dt * 14) : 1); C.copy(f); if (fly > 0) C.lerp(B.set(s * 0.33, -0.55 + 0.04 * Math.sin(t * 7 + s), 0.3 + 0.05 * Math.sin(t * 5 + s * 2)).applyQuaternion(q2.setFromAxisAngle(UP, g.kier * jazda)).add(H), fly);
      Q.copy(rLeg[n]).applyQuaternion(qH).add(H); D.copy(C); krok(b, n, s, Q, KF.copy(D), s * 0.3, 0.35 + 0.35 * fly, 0.12 - 0.4 * fly, (s > 0 ? 0.34 - tapL * 0.75 : 0.3) + 0.3 * grip + 0.35 * fly);
    }
    for (let i = 0; i < ZEBY; i++) b[`kor${i}`].quaternion.setFromAxisAngle(KOR[i], 0.2 - 0.12 * crown * (i % 2) + 0.42 * crown + 0.03 * Math.sin(t * 31 + i * 2) * Math.min(1, power + shake)); if (crown > 0) for (let i = 0; i < ZEBY; i++) b[`kor${i}`].scale.set(1, 1 + 0.22 * Math.min(1.2, crown), 1);
    for (const [q, wind] of g.dang) { q.bones[0].rotation.order = 'XYZ'; q.step(dt, wind); }
    for (const [name, p, off] of g.wahadla) { b[name].getWorldPosition(A); p.step(A, dt); B.copy(p.dir).add(C.copy(off).multiplyScalar(0.85).applyQuaternion(qC).applyQuaternion(d.obj.quaternion)).normalize(); hang(d, name, B); }
  },
  ambient(d, flux, a) {
    const g = d.bag as unknown as Bag, hot = a.power, eye = (n: 'L' | 'P') => d.boneAt(`lid${n}`, A);
    // jad: ciężki dym wylewa się spod powiek, ścieka po piersi i ściele się po podłodze
    if (d.every('jad', 0.7 + 11 * g.open * g.open * g.open, a.dt)) flux.burst({ kind: 'smoke', n: 1, at: eye(Math.random() < 0.5 ? 'L' : 'P'), spread: 0.04, vel: B.set(Math.sin(d.yaw) * 0.25, -0.12, Math.cos(d.yaw) * 0.25), jit: 0.07, life: [1.1, 2.1], size: [0.04, 0.2], color: FLUX, color2: '#5a1550', power: 0.3 + 0.12 * hot, solid: 0.4, grav: 0.4, drag: 1.5, curl: 0.25 });
    if (d.every('opar', 3.4, a.dt)) flux.burst({ kind: 'smoke', n: 1, at: d.boneAt(`w${6 + Math.floor(Math.random() * 30)}`, A), spread: 0.16, vel: B.set(0, -0.05, 0), jit: 0.12, life: [1.8, 3.2], size: [0.14, 0.5], color: '#7a2a78', color2: '#1d1024', power: 0.32, solid: 0.42, curl: 0.18, drag: 1.4 });
    if (d.every('pylek', 2.2 + 6 * hot, a.dt)) flux.burst({ kind: 'dot', n: 1, at: d.boneAt(`w${4 + Math.floor(Math.random() * 32)}`, A), spread: 0.25, vel: B.set(0, 0.1, 0), jit: 0.08, life: [1.4, 2.8], size: [0.016, 0.006], color: FLUX2, color2: FLUX, power: 0.9, curl: 0.35 });
    if (d.every('pioro', 0.22 + 3 * hot, a.dt)) flux.burst({ kind: 'feather', n: 1, at: d.boneAt('chest', A), spread: 0.22, vel: B.set(0, -0.1, 0.12), jit: 0.18, out: hot, life: [1.8, 3], size: [0.05, 0.045], color: '#565a52', color2: '#23282a', power: 0.7, solid: 0.95, grav: 0.35, drag: 2.3, spin: 1.5, curl: 0.2 });
  },
};
const KF = V();
