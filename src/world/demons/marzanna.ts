import { Vector3, type IUniform } from 'three';
import model from '../../models/marzanna.bin';
import { SK } from '../../sculpt/demons/zima/miara.ts';
import type { DemonSpec } from './base.ts';
import { Moce, cios, faktura, faza, gladko, spojrz, wyskok } from './buo/ruch.ts';
import { env, mix, skok, smooth, snap } from './plachta.ts';
import { once } from './trojka/ruch.ts';
import { FAKTURA, zima, type Zima } from './zima/faktura.ts';
import { Dzwon, Spr, Zwis } from './zima/ruch.ts';
import { ubierz } from './zima/stroj.ts';
import { mgla, odNiej, plomyki, zywiol, type Zywiol } from './zima/zywiol.ts';

const FLUX = '#35e4ff', FLUX2 = '#dffbff', LOD = '#cfefff', SLOMA = '#8d7746';
interface Kukla {
  z: Zima; w: Zywiol; moce: Moce;
  /** Własny czas ciała: stoi, gdy kukła zamarzła. */ T: number; krokF: number; mroz: number; stop: number; doMrozu: number; trzyma: number; trzask: boolean; wej: number; ostatni: number;
  zwisy: Zwis[]; dzwon: Dzwon; glowaX: Spr; glowaZ: Spr; dlonL: Spr; dlonP: Spr; guzik: Spr; lokL: Spr; lokP: Spr; kip: Spr; wyk: Spr; pX: number; pZ: number;
}
const P = new Vector3(), Q = new Vector3(), K = new Vector3(), los = (a: number, b: number) => a + Math.random() * (b - a);

export const spec: DemonSpec = {
  model, flux: FLUX, flux2: FLUX2, scale: 1, aura: 0.05,
  setup(d) {
    const z = zima(), w = zywiol(); faktura(d, FAKTURA, z as unknown as Record<string, IUniform>); ubierz(d, z); plomyki(d, w); mgla(d, w);
    const lan = (n: string, k: number) => Array.from({ length: k }, (_, i) => `${n}${i + 1}`);
    const g: Kukla = { z, w, moce: new Moce(), T: Math.random() * 20, krokF: 0, mroz: 0, stop: 0, doMrozu: 5, trzyma: 0, trzask: false, wej: 0, ostatni: 0,
      zwisy: [new Zwis(lan('warL', 4), 6.5, 0.8, 0.18), new Zwis(lan('warP', 2), 8, 0.9, 0.2), new Zwis(lan('wstL', 3), 4.6, 1.2, 0.16), new Zwis(lan('wstP', 3), 4.9, 1.2, 0.16), new Zwis(lan('zwisL', 2), 5.4, 1, 0.2), new Zwis(lan('zwisP', 2), 6, 1.1, 0.18)], dzwon: new Dzwon(SK),
      glowaX: new Spr(9, 0.24), glowaZ: new Spr(7.5, 0.2), dlonL: new Spr(11, 0.16), dlonP: new Spr(10, 0.16), guzik: new Spr(10, 0.2), lokL: new Spr(14, 0.22), lokP: new Spr(13, 0.2), kip: new Spr(5.5, 0.26), wyk: new Spr(5, 0.3), pX: 0, pZ: 0 }; Object.assign(d.bag, { k: g });
  },
  animate(a) {
    const { d, b, dt, near, calm } = a, g = d.bag.k as Kukla, s = g.moce.krok(a), [s0, s1, s2, s3] = s, cisza = calm ? 0.45 : 1, wolny = Math.min(...s) > 3.4, przed = Math.max(...s.map(x => env(x, 0, 0.05, 0.13, 0.26)));
    // --- mróz: co kilka sekund kukła zamiera w pół ruchu, a szron przechodzi przez nią falą. Każda moc zaczyna się tak samo.
    if (dt > 0) { if (g.trzyma > 0) { g.trzyma -= dt; if (g.trzyma <= 0) { g.trzask = true; g.doMrozu = los(5.5, 9.5) - 2.5 * near; } } else if (wolny && (g.doMrozu -= dt) <= 0) g.trzyma = los(1.3, 2.2); if (!wolny) { g.trzyma = 0; g.doMrozu = Math.max(g.doMrozu, 4); } }
    const zimno = g.trzyma > 0 ? 1 : 0; g.stop += (Math.max(zimno, przed) - g.stop) * Math.min(1, dt * (zimno || przed > g.stop ? 26 : 9)); if (g.stop < 0.004) g.stop = 0; const wstal = d.show > 0.9, stoi = g.stop > 0.93, D = dt * (1 - g.stop); g.T += D; const T = g.T;
    g.mroz += (Math.max(zimno, przed * 0.6, 0.85 * faza(s2, 0.4, 0.65, 1.3, 2.7), faza(s3, 2.36, 2.55, 2.8, 3.3)) - g.mroz) * Math.min(1, dt * (zimno || przed > g.mroz ? 4.2 : 1.5)); g.z.zMroz.value = Math.max(g.mroz * 0.85, 1 - gladko(0, 0.9, g.wej)) ;
    // --- wejście: ktoś podnosi ją z wody. Zejście: przewraca się i tonie.
    if (d.show < 0.04) g.wej = 0; else if (d.showGoal > 0.5) g.wej = Math.min(1.6, g.wej + dt * 0.85); const wst = wyskok(0.12, 0.95, g.wej, 1.5), znik = d.showGoal < 0.5 ? Math.min(1, -Math.log(Math.max(d.show, 0.02)) / 3.9) : 0, lez = 1 - wst; // log prostuje wygaszanie: znik biegnie równo przez ok. 0.8 s
    if (znik > 0 && d.g.sPull.value.w < 0.01) d.g.sShow.value = 1 - smooth(0.45, 1, znik); // najpierw się przewraca, dopiero tonąc rozwiewa
    // --- krok pochodu: niosący stąpa, kij kolebie się na boki i podskakuje, a na każdym kroku jest krótkie uderzenie
    g.krokF += D * mix(2.05, 2.5, near) * (calm ? 0.8 : 1); const f = g.krokF, bok = Math.sin(f), stuk = Math.max(0, 1 - (((f / Math.PI + 0.5) % 1) * 3.4)) ** 2, spok = 1 - 0.75 * Math.max(faza(s3, 0, 0.2, 2.5, 3.3), faza(s2, 0, 0.2, 1.4, 2.2), faza(s1, 0, 0.2, 1.3, 2), faza(s0, 0, 0.15, 1.2, 1.9));
    let kx = 0.03 + 0.03 * Math.sin(f * 2 + 0.7) + 0.07 * near, kz = 0.078 * bok * cisza, ky = 0.13 * Math.sin(f - 0.7) + 0.06 * Math.sin(T * 0.31), y = 0.05 * Math.abs(Math.cos(f)) ** 0.7 * cisza - 0.018 * stuk, rozloz = 0.03; kx *= spok; kz *= spok; ky *= spok;
    // --- głowa: bezwładna jak worek, tylko spojrzenie jest żywe i skacze
    spojrz(a, 2.05, Q); const zerk = skok(T, 2.3 - 0.8 * near, 3.1, 0.11), patrzy = Math.max(zimno, 0.35 + 0.65 * near); let gx = Q.x * 0.35 * patrzy + 0.05, gy = mix(0.35 * zerk, Q.y * 0.85, patrzy), gz = 0.16 * skok(T, 3.1, 8.2, 0.14), usta = 0.05 + 0.05 * near, szczeka = 0;
    // --- ramiona: sztywny krzyż. [łopatka góra, łopatka przód, łokieć góra, łokieć przód] na stronę
    let alz = 0.03 * Math.sin(T * 0.8), aly = 0.05, flz = 0.02, fly = 0.06, apz = 0.04 * Math.sin(T * 0.9 + 1), apy = 0.05, fpz = 0.05, fpy = 0.05, palce = 0.12 + 0.06 * Math.sin(T * 1.3), rozcz = 0, zar = 1, ogien = 0.34 + 0.1 * Math.sin(T * 2.1) + 0.2 * near, spal = 0, klatka = 0.012 * Math.sin(T * 1.7), dlug = 1, wegiel = 1, gz0 = 0;
    // 0: szron. Wdech, a potem szew ust puszcza i leci mróz.
    { const wd = faza(s0, 0.05, 0.2, 0.26, 0.4), wy = cios(s0, 0.27, 0.44, 1.15, 2, 1.3); kx += -0.17 * wd + 0.27 * wy; gx += -0.4 * wd + 0.12 * wy; klatka += 0.09 * wd - 0.04 * wy; usta = mix(usta, 1, faza(s0, 0.24, 0.34, 1.1, 1.7)); szczeka += 0.62 * faza(s0, 0.24, 0.36, 1.1, 1.75); aly += -0.35 * wd + 0.55 * wy; apy += -0.35 * wd + 0.55 * wy; alz += 0.14 * wd - 0.1 * wy; apz += 0.14 * wd - 0.1 * wy; gy = mix(gy, Q.y * 0.9, wy); rozcz += wy; }
    // 1: słoma. Krzyżak łamie się w łokciach, ręce spadają w podłogę i wyrywają coś w górę.
    { const zl = faza(s1, 0.02, 0.1, 0.16, 0.3), dol = faza(s1, 0.14, 0.3, 0.44, 0.56), wyr = cios(s1, 0.45, 0.6, 1.25, 2.1, 2.2); flz += -1.5 * zl; fpz += -1.5 * zl; alz += -1.02 * dol + 0.12 * wyr; apz += -1.02 * dol + 0.12 * wyr; aly += 0.75 * dol + 0.45 * wyr; apy += 0.75 * dol + 0.45 * wyr; flz += 0.12 * dol + 1.35 * wyr; fpz += 0.12 * dol + 1.35 * wyr; fly += 0.35 * dol + 0.3 * wyr; fpy += 0.35 * dol + 0.3 * wyr; kx += 0.4 * dol - 0.16 * wyr; y += -0.1 * dol + 0.1 * wyr; dlug += 0.75 * dol + 0.35 * wyr; rozcz += dol; palce += 0.95 * wyr - 0.1 * dol; gx += 0.35 * dol - 0.2 * wyr; gz += 0.35 * wyr; gz0 += (0.03 * Math.sin(a.t * 41) * faza(s1, 0.55, 0.65, 0.9, 1.3)) * cisza; }
    // 2: przerębel. Unosi się i wbija kij w podłogę, potem zagląda pod lód.
    { const gora = faza(s2, 0.02, 0.28, 0.34, 0.425), bum = snap(s2, 0.42, 17, 5), zag = faza(s2, 0.6, 1.05, 1.8, 2.6); y += 0.42 * gora - 0.055 * faza(s2, 0.41, 0.43, 1.8, 2.5) + 0.03 * bum * cisza; alz += 0.5 * gora - 0.12 * bum; apz += 0.5 * gora - 0.12 * bum; flz += 0.35 * gora - 0.3 * bum; fpz += 0.35 * gora - 0.3 * bum; kx += -0.06 * gora + 0.23 * zag; gx += -0.15 * gora + 0.62 * zag; gz += 0.42 * zag; gy *= 1 - 0.6 * zag; rozloz += 0.3 * gora + 0.12 * Math.abs(bum); szczeka += 0.12 * zag; }
    // 3: stos. Gaśnie i wisi jak pusta; zapala się od środka, płótno odchodzi, wstaje prosta i spokojna.
    { const zg = faza(s3, 0, 0.18, 0.33, 0.43), pl = cios(s3, 0.37, 0.58, 2.6, 3.4, 1.5), pel = faza(s3, 0.37, 0.55, 2.6, 3.4); kx = mix(kx, 0.02, pel) + 0.14 * zg; alz += -0.85 * zg + 0.62 * pl; apz += -0.85 * zg + 0.62 * pl; flz += -0.5 * zg + 0.42 * pl; fpz += -0.5 * zg + 0.42 * pl; fly += 0.2 * pl; fpy += 0.2 * pl; gx = mix(gx, -0.1, pel) + 0.75 * zg; gy = mix(gy, Q.y * 0.7, pel); gz *= 1 - pel; y += -0.06 * zg + 0.3 * pl + 0.03 * Math.sin(a.t * 2.2) * pel; ky += 0.22 * Math.sin((s3 - 0.3) * 1.5) * pel; zar = zar * (1 - zg) + 1.9 * pel; ogien = ogien * (1 - zg) + 1.55 * pel; spal = gladko(0.46, 1.05, s3) * (1 - gladko(2.7, 3.5, s3)); palce += -0.2 * pel; rozcz += pel; rozloz += 0.34 * pel; klatka += 0.03 * pel; wegiel = 1 - 0.96 * faza(s3, 0.42, 0.62, 2.8, 3.3); usta = Math.max(usta, 0.3 * pel); }
    // --- zastosuj
    const pX = g.kip.krok(dt * (1 - g.stop), kx), pZ = g.wyk.krok(dt * (1 - g.stop), kz); g.pX = pX; g.pZ = pZ; const wal = smooth(0, 0.72, znik), ton = smooth(0.3, 1, znik);
    b.kij.position.y += y - 0.34 * lez - 1.5 * ton; b.kij.position.z += -0.55 * lez; b.kij.rotation.set(pX - 1.3 * lez + 0.95 * wal, ky + 0.5 * lez, pZ + 0.12 * lez + 0.5 * wal + gz0, 'YXZ');
    b.spine.rotation.set(-pX * 0.2, ky * 0.25, -pZ * 0.35); b.chest.rotation.set(klatka * 0.5, ky * 0.25, -pZ * 0.3); b.chest.scale.setScalar(1 + klatka * 0.5);
    const wx = g.glowaX.krok(D, -pX * 0.9 + gx * 0.6, stuk * 26 * cisza * (calm ? 0.3 : 1)), wz = g.glowaZ.krok(D, -pZ * 1.1 + gz, 0); b.neck.rotation.set(wx * 0.45, gy * 0.4, wz * 0.4); b.head.rotation.set(wx * 0.55 + gx * 0.4, gy * 0.6, wz * 0.6); b.head.position.y += 0.008 * szczeka;
    b.jaw.rotation.x = szczeka * 0.85; b.jaw.position.y -= 0.022 * szczeka; b.jaw.position.z -= 0.01 * szczeka; b.wian.rotation.set(-wx * 0.12, 0.05 * Math.sin(T * 0.7), -wz * 0.16);
    // guzik wisi na nitce: odchyla się, gdy ona zamarza albo ktoś podejdzie, i widać prawdziwe oko
    const oko = Math.max(zimno, 0.8 * gladko(0.55, 0.9, near) * gladko(-0.1, 0.4, Math.sin(T * 0.9)), faza(s2, 0.7, 1, 1.8, 2.4), faza(s0, 0.3, 0.45, 1.2, 1.8) * 0.6, faza(s3, 0.35, 0.5, 2.6, 3.2) * 1.25); g.guzik.krok(dt, oko * 1.35 + 0.05 * bok, stuk * 60 * (1 - g.stop) * cisza); b.guzik.rotation.set(0.12 * oko, 0.55 * oko, g.guzik.x); b.guzik.position.z += 0.006 * oko; b.wegiel.scale.setScalar(Math.max(0.04, wegiel)); b.guzik.scale.setScalar(Math.max(0.04, 1 - gladko(0.35, 0.7, spal)));
    // ramiona dostają opóźnienie od kołysania, dłonie i palce od ramion
    const lL = g.lokL.krok(D, 0, -pZ * 9 - stuk * 9 * cisza), lP = g.lokP.krok(D, 0, pZ * 9 - stuk * 9 * cisza), dl = g.dlonL.krok(D, -0.1 - 0.35 * lL, -stuk * 20 * cisza), dp = g.dlonP.krok(D, -0.14 - 0.35 * lP, -stuk * 22 * cisza);
    b.armL.rotation.set(0, -aly, alz + lL * 0.35); b.armP.rotation.set(0, apy, -(apz + lP * 0.35)); b.foreL.rotation.set(0, -fly, flz + lL); b.foreP.rotation.set(0, fpy, -(fpz + lP));
    b.handL.rotation.set(0.1 * Math.sin(T * 0.6), -0.1 - 0.3 * palce, dl + 0.12 * rozcz); b.handP.rotation.set(0.1 * Math.sin(T * 0.7 + 2), 0.1 + 0.3 * palce, -(dp + 0.12 * rozcz));
    for (const [n, q] of [['L', 1], ['P', -1]] as const) { const dr = 0.1 * Math.sin(T * 2.6 + q) * near; for (const [k, r, o] of [['A', 0.24, 0], ['B', -0.2, 0.7], ['T', -0.5, 1.4]] as const) { const zg = palce * (k === 'T' ? 0.6 : 1) + dr * Math.sin(T * 5 + o) * 0.5, p1 = b[`f${k}1${n}`], p2 = b[`f${k}2${n}`]; p1.rotation.set(0, -q * zg * 0.9, q * (r * rozcz * 0.8 - 0.05 * Math.sin(T * 1.1 + o))); p2.rotation.set(0, -q * zg * 1.25, q * (0.04 * Math.sin(T * 1.4 + o) - 0.1 * rozcz)); p1.scale.set(dlug, 1, 1); } }
    g.dzwon.krok(d, dt, stoi, T, pX, pZ, rozloz + 0.06 * stuk); const wiatr = 0.05 * Math.sin(T * 0.9) + 0.03 * Math.sin(T * 2.3); for (let i = 0; i < 6; i++) g.zwisy[i].krok(d, dt, stoi, i > 1 ? 0.06 + 0.35 * faza(s3, 0.4, 0.7, 2.4, 3.2) : 0, wiatr * (i > 1 ? 1 : 0.4) + (i > 1 ? (i % 2 ? -1 : 1) * 0.3 * faza(s3, 0.4, 0.8, 2.4, 3.3) : 0));
    g.z.zUsta.value = usta; g.z.zSpal.value = spal; g.z.zZar.value = zar * (1 - 0.85 * g.mroz); g.w.zPlom.value += (ogien * (1 - 0.9 * g.mroz) * (wstal ? 1 : 0.3) - g.w.zPlom.value) * Math.min(1, dt * 9); g.w.zMgla.value = (0.72 + 0.5 * faza(s3, 0.3, 0.6, 2.4, 3.4) ) * (1 - 0.85 * faza(s2, 0.38, 0.5, 7.4, 8.8)) * gladko(0.2, 1.1, g.wej); g.ostatni = stuk;
  },
  ambient(d, flux, { dt, since, cast, tier, near }) {
    const g = d.bag.k as Kukla, v = (x: number, y: number, z: number) => odNiej(d, x, y, z, K), stoi = g.mroz > 0.5;
    // kapie z sopli na lewym ramieniu i z rąbka
    if (!stoi && d.every('kap', 3.2 + 3 * near, dt)) { d.boneAt(Math.random() < 0.6 ? 'armL' : 'foreL', P).add(v(los(0.02, 0.3), -0.2, 0)); flux.burst({ kind: 'drop', n: 1, at: P, spread: 0.02, vel: v(0, -0.2, 0), jit: 0.02, life: [0.5, 0.65], size: [0.011, 0.009], color: LOD, power: 0.6, solid: 0.3, grav: 9.8, drag: 0.1 }); }
    if (!stoi && d.every('kap2', 2.2, dt)) flux.burst({ kind: 'drop', n: 1, at: d.boneAt(`sk${1 + Math.floor(Math.random() * 3)}2`, P).add(v(0, -0.32, 0)), spread: 0.05, vel: v(0, -0.1, 0), jit: 0.02, life: [0.28, 0.36], size: [0.01, 0.008], color: LOD, power: 0.6, solid: 0.3, grav: 9.8, drag: 0.1 });
    // zimne powietrze leje się z rękawa i spod wianka w dół
    if (d.every('para', 3.4, dt)) flux.burst({ kind: 'smoke', n: 1, at: d.boneAt(Math.random() < 0.7 ? 'foreL' : 'armL', P), spread: 0.12, vel: v(0.06, -0.42, 0.08), jit: 0.05, life: [1.3, 2.1], size: [0.07, 0.3], color: '#a8dcec', color2: '#3d6a7c', solid: 0.3, power: 0.32, curl: 0.18, grav: 0.12 });
    if (d.every('oddech', 1.4, dt) && !stoi) flux.burst({ kind: 'smoke', n: 1, at: d.boneAt('jaw', P).add(v(0, -0.02, 0.13)), spread: 0.02, vel: v(0, -0.22, 0.3), jit: 0.04, life: [0.8, 1.3], size: [0.03, 0.17], color: '#c4ecf6', color2: '#4d7888', solid: 0.25, power: 0.35, curl: 0.2 });
    if (d.every('platek', 5, dt)) flux.burst({ kind: 'flake', n: 1, at: d.boneAt('chest', P).add(v(los(0, 0.9), los(-0.6, 0.6), 0.1)), spread: 0.25, vel: v(0, -0.16, 0), jit: 0.07, life: [1.4, 2.6], size: [0.011, 0.02], color: LOD, power: 0.8, solid: 0.1, curl: 0.3, spin: 1 });
    if (!stoi && d.every('iskra', 6 + 9 * g.w.zPlom.value, dt)) flux.burst({ kind: 'spark', n: 1, at: d.boneAt(['foreP', 'handP', 'fA2P', 'sk72'][Math.floor(Math.random() * 4)], P), spread: 0.08, vel: v(-0.05, 0.42, 0), jit: 0.22, life: [0.7, 1.5], size: [0.0085, 0.003], color: FLUX2, color2: FLUX, power: 1.5, solid: 0, curl: 0.6, grav: -0.1 });
    if (d.every('dym', 1.6, dt)) flux.burst({ kind: 'smoke', n: 1, at: d.boneAt(Math.random() < 0.5 ? 'foreP' : 'wian', P), spread: 0.07, vel: v(-0.04, 0.34, -0.05), jit: 0.05, life: [1.5, 2.4], size: [0.06, 0.34], color: '#23303a', color2: '#0c1014', solid: 0.75, power: 0.5, curl: 0.35 });
    // odtajanie: trzask, lód odpryskuje, sypie się słoma
    if (g.trzask) { g.trzask = false; flux.burst({ kind: 'shard', n: 9, at: d.boneAt('chest', P), spread: new Vector3(0.6, 0.35, 0.12), out: 0.5, jit: 0.4, life: [0.5, 0.9], size: [0.022, 0.012], color: LOD, color2: FLUX, power: 0.7, solid: 0.35, grav: 7, spin: 6 }); flux.burst({ kind: 'drop', n: 10, at: P, spread: new Vector3(0.7, 0.2, 0.1), jit: 0.2, life: [0.5, 0.7], size: [0.012, 0.009], color: LOD, power: 0.6, solid: 0.3, grav: 9.8, drag: 0.1 }); zdzbla(P, 5, 0.5); }
    function zdzbla(at: Vector3, n: number, sila: number) { flux.burst({ kind: 'feather', n, at, spread: 0.35, out: sila, jit: sila, vel: v(0, 0.4 * sila, 0.15), life: [1.1, 2], size: [0.035, 0.03], color: SLOMA, color2: '#3b3220', solid: 0.95, grav: 2.2, drag: 2.2, spin: 5, power: 0.55 }); }
    // ciężkie, opuszczone powieki: patrzy spokojnie, nie wytrzeszcza
    for (const e of d.built.eyes) e.u.eLid.value = 0.2;
    if (!tier) return;
    if (cast === 0) { if (since > 0.3 && since < 1.15 && d.every('dmuch', 26, dt)) { d.boneAt('jaw', P).add(v(0, -0.03, 0.13)); flux.burst({ kind: 'smoke', n: 1, at: P, spread: 0.03, vel: v(0, -1.5, 1.25), jit: 0.24, life: [0.7, 1.4], size: [0.035, 0.5], color: '#a9dce8', color2: '#2f6474', solid: 0.2, power: 0.26, curl: 0.45, drag: 1.3, grav: 0.9 }); flux.burst({ kind: 'flake', n: 2, at: P, spread: 0.05, vel: v(0, -0.9, 1.6), jit: 0.6, life: [0.7, 1.4], size: [0.012, 0.03], color: LOD, power: 1.1, solid: 0, curl: 0.7, spin: 3, drag: 1.4 }); } }
    if (cast === 1) { if (once(d, 'zlam', since, 0.05)) for (const n of ['foreL', 'foreP']) zdzbla(d.boneAt(n, P), 8, 0.9); if (once(d, 'wyrw', since, 0.5)) for (const n of ['handL', 'handP']) zdzbla(d.boneAt(n, P), 9, 1.4); }
    if (cast === 2 && once(d, 'bum', since, 0.42)) { P.copy(d.obj.position).setY(d.obj.position.y + 0.08); flux.burst({ kind: 'shard', n: 22, at: P, spread: 0.15, out: 1.9, jit: 0.6, vel: v(0, 1.5, 0), life: [0.5, 1], size: [0.035, 0.015], color: LOD, color2: FLUX, power: 0.8, solid: 0.35, grav: 8, spin: 7 }); flux.burst({ kind: 'smoke', n: 8, at: P, spread: 0.2, out: 1.3, vel: v(0, 0.1, 0), jit: 0.2, life: [0.8, 1.5], size: [0.15, 0.7], color: '#b9e6f2', color2: '#2c5a68', solid: 0.3, power: 0.4, drag: 2.4 }); }
    if (cast === 3 && once(d, 'zaplon', since, 0.38)) { d.boneAt('chest', P); flux.burst({ kind: 'spark', n: 46, at: P, spread: 0.4, out: 2.4, jit: 0.9, vel: v(0, 1.1, 0), life: [0.6, 1.5], size: [0.014, 0.004], color: FLUX2, color2: FLUX, power: 2, solid: 0, curl: 1, drag: 1.7 }); zdzbla(P, 14, 1.8); }
    if (cast === 3 && since > 0.45 && since < 2.6 && d.every('popiol', 16, dt)) flux.burst({ kind: 'leaf', n: 1, at: d.boneAt('head', P).add(v(0, -0.02, 0.1)), spread: 0.16, vel: v(-0.1, 0.8, 0.1), jit: 0.3, life: [0.9, 1.7], size: [0.014, 0.006], color: '#0e0c0b', color2: FLUX, power: 0.8, solid: 0.9, curl: 0.9, spin: 4 });
  },
};
