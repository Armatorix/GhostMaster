import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { damp } from '../units.ts';
import type { Lalka } from './budowa.ts';
import { gest, type Gest } from './gesty.ts';
import type { PersonPose } from './index.ts';
import type { Nawyk, Rzecz } from './obsada.ts';
import { dodaj, gl, kl, mie, naloz, nowa, szum, wygas, zeruj, type Poza } from './poza.ts';
import { CHWYT, W_REKU } from './rzeczy.ts';
import { biegnie, dlugosc, idzie, kamienieje, kuli, kurczowo, odskok, okadza, siedzi, spi, stoi, szuka, zaglada, type Ctx } from './stany.ts';
import { Szkielet } from './szkielet.ts';

const STANY = { stoi, idzie, biegnie, odskok, kuli, zaglada, szuka, spi, siedzi, okadza, kamienieje }, NAZWY = Object.keys(STANY) as (keyof typeof STANY)[];
/** Jak szybko (1/s) stan wchodzi. Przestrach ma być natychmiast, kładzenie się powoli. */
const TEMPO: Record<keyof typeof STANY, number> = { stoi: 7, idzie: 9, biegnie: 9, odskok: 45, kuli: 9, zaglada: 5, szuka: 5, spi: 4, siedzi: 5, okadza: 5, kamienieje: 14 };
const V = new Vector3(), W = new Vector3(), LK = new Vector3(), Q = new Quaternion(), /** Leżenie: czubek głowy w stronę -X, twarz do góry. */ QL = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(0, 0, -1), new Vector3(-1, 0, 0), new Vector3(0, 1, 0))), QI = new Quaternion(), EU = new Euler(), PIETRO = 3.6;
/** Nawyki, których nie da się robić na siedząco. */
const NA_STOJACO = new Set<Nawyk>(['taniec', 'biodra', 'plecy', 'kieszenie', 'uklon', 'napina', 'gra', 'spiew']);
/** Kamień: zastyganie, zrzucanie skorupy, dreszcze (s). */
const ZASTYGA = 0.42, LUSZCZY = 1.15, DRESZCZE = 3.4;

/** Ożywia jedną osobę: miesza stany, dokłada gesty, mimikę i drżenie, a potem ustawia szkielet. */
export class Ruch {
  private l: Lalka; private sz: Szkielet; private c: Ctx; private p = nowa(); private q = nowa(); private g = nowa(); private w = Object.fromEntries(NAZWY.map(n => [n, n === 'stoi' ? 1 : 0])) as Record<keyof typeof STANY, number>;
  private prev = new Vector3(); private hop = 0; private yaw = 0; private wzY = 0; private wzP = 0; private mrug = 1; private nastM = 0; private gestT = -1; private gestN: Gest | null = null; private gestW = 0; private nastG = 0; private nrG: number; private trzyma = 0; private wyjete = 0; private bagaz = 1; private deba = 0; private wahA = 0; private wahV = 0; private kX = 0; private kV = 0; private fz = { x: 0, v: 0, y: 0, u: 0 }; private hy = 0; private blysk = 0; private ap = 0; private krzyk = 0; private szept = 0; private pierwszy = true; /** Od kiedy jest kamieniem i od kiedy się z niego wykluwa (s, -1 = nie). */ private kamT = -1; private odp = -1; private pos0 = new Vector3(); private yaw0 = 0; private strzyg = 0; private wA = 0; private wV = 0; private uB = 0; private uV = 0; private obr = 0; private kat = 0; private uwaga = new Vector3(); private oko = new Vector3(); private nastU = 0;
  constructor(l: Lalka) {
    this.l = l; this.sz = new Szkielet(l); const r = l.rnd, m = l.m, A = this.sz.lin, B = m.bark; this.nrG = Math.floor(r() * 3);
    this.c = { t: r() * 40, f: r(), v: 0, kx: 0, kz: 1, nach: 0, nerw: 0, lek: 0, scare: 0, since: 99, jolt: 0, m, wiek: l.r.wiek, kob: m.sylw === 'k' || m.sylw === 'gk', c1: r() * 2 - 1, c2: r() * 2 - 1, c3: r() * 2 - 1, styl: Math.floor(r() * 4), rzecz: false, co: undefined, chwyt: 'przod', post: l.r.postawa, fryz: l.r.fryz, posag: 0, wis: [0, 0, 0], kiecka: l.kiecka, kadz: !!l.rzeczy.kadzielnica, siedz: 0.5, pkt: (x, y, z) => [(x - B[0]) / A, (y - B[1]) / A, (z - B[2]) / A], pal: (x, y, z, f, dl = 0.145) => { const n = dl / Math.hypot(f[0], f[1], f[2]); return [(x - f[0] * n - B[0]) / A, (y - f[1] * n - B[1]) / A, (z - f[2] * n - B[2]) / A]; }, czas: { kadz: 0, kam: 0, wiert: 0 } }; this.nastG = this.c.t + 1.5 + r() * 5; this.nastM = this.c.t + 1 + r() * 3;
    this.krok(0, 0, { speed: 0, run: false, scare: 0, unease: 0, fear: 0, act: 'stand', since: 99, jolt: 0, look: V.set(0, 1.5, 9).clone() }); this.pierwszy = true;
  }
  /** Punkt tuż nad głową, także gdy ktoś leży albo siedzi. */
  czubek(o: Vector3) { const k = this.l.m.skala; W.set(0, 0.2, 0).applyMatrix4(this.l.b.glowa.matrixWorld); return o.set(W.x, W.y + 0.22 * k, W.z); }

  krok(rdt: number, _t: number, s: PersonPose) {
    // ---- kamień: czas ciała staje, a po wszystkim rusza od nowa
    const kamien = !!s.stone, l = this.l, c = this.c; if (kamien) { if (this.kamT < 0) { this.kamT = 0; this.odp = -1; c.czas.kam = 0; c.posag = this.w.idzie + this.w.biegnie > 0.5 ? 1 : Math.floor(l.rnd() * 4); } this.kamT += rdt; } else if (this.kamT >= 0) { this.kamT = -1; this.odp = 0; } else if (this.odp >= 0) { this.odp += rdt; if (this.odp > DRESZCZE) this.odp = -1; }
    const zyw = kamien ? 1 - gl(0.16, ZASTYGA, this.kamT) : this.odp >= 0 ? gl(0.05, 0.5, this.odp) : 1, dt = rdt * zyw, dreszcz = this.odp < 0 ? 0 : gl(0.2, 0.5, this.odp) * gl(DRESZCZE, 1.7, this.odp); c.czas.kam += dt; l.u.pKam.value = kamien ? kl(this.kamT / ZASTYGA) : this.odp >= 0 && this.odp < LUSZCZY ? 1 + this.odp / LUSZCZY : 0;
    const m = l.m, b = l.b, p = this.p, k = m.skala, o = l.obj, d1 = Math.min(dt, 0.05); c.t += dt; if (this.pierwszy) { this.prev.copy(o.position); this.yaw = o.rotation.y; }
    // ---- droga przebyta od ostatniej klatki (faza kroku idzie z drogi, więc stopy nie jeżdżą)
    V.subVectors(o.position, this.prev); this.prev.copy(o.position); const dy = V.y, lezysko = s.act === 'sit' || s.act === 'sleep'; if (Math.abs(dy) > 0.12 && Math.abs(dy) < 1.4 && s.act !== 'stairs' && !this.pierwszy) { this.hop -= dy; V.y = 0; } this.hop = damp(this.hop, 0, 6, dt);
    const poz = Math.hypot(V.x, V.z), dr = Math.hypot(poz, V.y); let droga = dr < 0.8 ? dr : 0; const chodzi = s.speed > 0.1 || s.act === 'stairs'; if (droga < 1e-5 && chodzi) { droga = s.speed * dt; c.kx = damp(c.kx, 0, 8, dt); c.kz = damp(c.kz, 1, 8, dt); c.nach = damp(c.nach, 0, 8, dt); }
    else if (droga > 1e-5 && dt > 0) { const y = o.rotation.y, sy = Math.sin(y), cy = Math.cos(y), h = Math.max(poz, 1e-5), lx = (V.x * cy - V.z * sy) / h, lz = (V.x * sy + V.z * cy) / h, wz = Math.min(1, poz / droga * 1.6); c.kx = damp(c.kx, lx * wz, 12, dt); c.kz = damp(c.kz, mie(1, lz, wz), 12, dt); c.nach = damp(c.nach, s.act === 'stairs' ? kl(V.y / Math.max(poz, 0.25 * droga), -2.2, 2.2) : 0, 9, dt); }
    const obr = Math.atan2(Math.sin(o.rotation.y - this.yaw), Math.cos(o.rotation.y - this.yaw)); this.yaw = o.rotation.y; if (kamien) { if (this.kamT > ZASTYGA) { this.yaw0 -= obr; this.pos0.x -= V.x; this.pos0.z -= V.z; } droga = 0; } else if (this.yaw0 || this.pos0.x || this.pos0.z) { this.yaw0 = Math.abs(this.yaw0) < 0.002 ? 0 : damp(this.yaw0, 0, 4, dt); this.pos0.multiplyScalar(this.pos0.lengthSq() < 1e-6 ? 0 : Math.exp(-5 * dt)); } const vS = dt > 0 ? droga / dt / k : 0; if (dt > 0) c.v = damp(c.v, chodzi ? vS : 0, 10, dt);
    // ---- nastrój
    c.scare = s.scare; c.since = kamien ? c.since + dt : s.since; c.jolt = s.jolt; c.lek = damp(c.lek, Math.max(s.fear * 0.9, [0, 0.25, 0.65, 1][s.scare]), 5, dt); c.nerw = damp(c.nerw, kl(Math.max(s.unease * 0.75, s.fear * 1.05, [0, 0.42, 0.85, 1][s.scare])), 3.5, dt); const calm = s.scare === 0 && c.nerw < 0.45;
    if (lezysko) c.siedz = Math.max(0.3, Math.min(1.1, (((o.position.y + 0.02) % PIETRO) + PIETRO) % PIETRO - 0.02));
    // ---- wagi stanów
    const kuc = s.since < 1.7 && s.jolt > 0.02 && !chodzi && !lezysko, cel: keyof typeof STANY = kamien ? 'kamienieje' : chodzi ? (s.run && c.v > 1.55 ? 'biegnie' : 'idzie') : s.act === 'startled' || (kuc && s.since < 0.5) ? (s.since < 0.52 ? 'odskok' : 'kuli') : kuc && s.scare > 0 ? 'kuli' : s.act === 'sleep' ? 'spi' : s.act === 'sit' ? 'siedzi' : s.act === 'ritual' ? 'okadza' : s.act === 'search' ? 'szuka' : s.act === 'look' ? 'zaglada' : 'stoi';
    let suma = 0; const tempo = TEMPO[cel]; for (const n of NAZWY) { this.w[n] = this.pierwszy ? (n === cel ? 1 : 0) : damp(this.w[n], n === cel ? 1 : 0, tempo, dt); if (this.w[n] < 0.002) this.w[n] = 0; suma += this.w[n]; }
    const wK = this.w.idzie + this.w.biegnie; if (wK > 0 && dt > 0) c.f = (c.f + (droga / k) / dlugosc(c, this.w.biegnie > this.w.idzie)) % 1; else if (!kamien) c.f = (c.f + Math.abs(obr) * 0.2) % 1;
    c.czas.kadz += dt * 4.4; const w0: Rzecz | undefined = l.rzeczy.kadzielnica ? 'kadzielnica' : l.r.rzecz, stale = !!w0 && W_REKU.has(w0) && l.rzeczy[w0], chw = (w0 && CHWYT[w0]) ?? 'przod'; c.co = w0; c.chwyt = chw; c.wis[0] = c.wis[1] = c.wis[2] = c.czas.wiert = 0; const puszcza = !kamien && (c.lek > 0.6 || s.act === 'startled' || s.act === 'sleep' || s.act === 'search' || (s.act === 'sit' && chw !== 'przod' && chw !== 'uchwyt')); const pusta = !!this.gestN && !kamien && (this.gestN.pusta ?? (chw !== 'przod' && this.gestN !== gest('rzecz', w0) && this.gestN.kanaly.includes('Px'))) && this.gestT < this.gestN.ile; this.trzyma = damp(this.trzyma, stale && !puszcza && !pusta ? 1 : 0, puszcza ? 14 : pusta ? 9 : 2.5, dt); c.rzecz = this.trzyma > 0.5 && w0 !== 'kadzielnica';
    wygas(p); for (const n of NAZWY) if (this.w[n] > 0) { zeruj(this.q); STANY[n](this.q, c); dodaj(p, this.q, this.w[n] / suma); }
    if (dreszcz > 0) { // otrząsa się jak mokry pies, potem obejmuje się i dygocze
      if (!chodzi) kurczowo(p, c, 0.9 * dreszcz * gl(0.7, 1.1, this.odp)); const e = gl(0.15, 0.35, this.odp) * gl(1.15, 0.75, this.odp), a = this.odp * 33; p.gy += 0.42 * e * Math.sin(a); p.k2y += 0.2 * e * Math.sin(a - 1); p.gz += 0.12 * e * Math.sin(a * 0.5); p.Lbg += 0.5 * dreszcz; p.Pbg += 0.5 * dreszcz; p.sx += 0.1 * dreszcz; p.drg += 1.5 * dreszcz * (0.6 + 0.4 * Math.sin(this.odp * 5)); p.patrz *= 1 - 0.6 * e; }
    if (s.act === 'search' && chodzi) { p.k1x += 0.14; p.gy += 0.5 * Math.sin(c.t * 2.1); p.patrz *= 0.4; } if (s.act === 'look' && chodzi) { p.k1x += 0.08; p.sx += 0.12; p.gx -= 0.12; }
    this.gesty(dt, calm && !chodzi && !kamien && dreszcz <= 0 && (s.act === 'stand' || s.act === 'sit'), s, w0); this.twarz(dt, s, cel, dreszcz);
    const bag = this.l.b.bagaz ?? this.l.b.taca; if (bag) { this.bagaz = damp(this.bagaz, s.act === 'sleep' || (s.act === 'sit' && !!this.l.b.bagaz) ? 0 : 1, 9, dt); bag.scale.setScalar(Math.max(0.0005, this.bagaz)); }

    // ---- spojrzenie: głowa i szyja, reszta zostaje dla oczu
    if (c.t > this.nastU) { this.nastU = c.t + mie(1.6, 0.7, c.nerw) + l.rnd() * mie(3.4, 1, c.nerw); const a = (l.rnd() - 0.5) * 2; this.uwaga.set(a * mie(2.4, 1.6, c.nerw), (l.rnd() - 0.6) * 0.9, 0); }
    const zyj = (s.scare >= 2 ? 0.15 : 1 - 0.5 * c.nerw) * (this.w.odskok + this.w.kuli > 0.3 ? 0 : 1); W.copy(s.look); if (!kamien) { W.x += this.uwaga.x * zyj; W.y += this.uwaga.y * zyj; } LK.copy(W); if (kamien) LK.add(this.uwaga); V.subVectors(W, o.position); V.y -= (m.glo[1] + 0.17) * k * (1 - p.lez); const cy = Math.cos(o.rotation.y), sy = Math.sin(o.rotation.y), lx = V.x * cy - V.z * sy, lz = V.x * sy + V.z * cy; let ky = Math.atan2(lx, lz); if (Math.abs(ky) > 2.2) ky = Math.sign(ky) * 1.15 * gl(3.14, 2.2, Math.abs(ky)); ky = kl(ky, -1.2, 1.2); const kp = kl(-Math.atan2(V.y, Math.hypot(lx, lz)), -0.55, 0.6);
    const sp = mie(4, 13, Math.max(c.nerw * 0.6, s.since < 1 ? s.jolt : 0)); this.wzY = damp(this.wzY, ky * p.patrz, sp, dt); this.wzP = damp(this.wzP, kp * p.patrz, sp, dt); p.sy += this.wzY * 0.3; p.gy += this.wzY * 0.48; p.k2y += this.wzY * 0.1; p.gx += this.wzP * 0.6; p.gy = kl(p.gy, -1.05, 1.05); p.sy = kl(p.sy, -0.6, 0.6);
    // ---- drżenie i szczękanie zębami
    const D = p.drg * (rdt > 0 ? 1 : 0); if (D > 0.01) { const a = c.t * 61, e = 0.010 * D; p.k2z += e * Math.sin(a); p.gz += 1.7 * e * Math.sin(a * 1.21 + 1); p.gy += 1.3 * e * Math.sin(a * 0.87 + 2); p.mx += 0.25 * e * Math.sin(a * 0.93); p.Lx += 1.1 * e * Math.sin(a * 1.13); p.Ly += 1.3 * e * Math.sin(a * 0.97 + 1); p.Px += 1.1 * e * Math.sin(a * 1.07 + 2); p.Py += 1.3 * e * Math.sin(a * 1.17 + 3); }

    // ---- korzeń: stoi albo leży wzdłuż osi X głową w stronę -X
    const R = b.korzen, le = p.lez; R.scale.setScalar(k); QI.identity(); R.quaternion.copy(QI).slerp(QL, gl(0, 1, le)); if (le > 0.01 && p.bok) R.quaternion.multiply(Q.setFromAxisAngle(V.set(0, 1, 0), p.bok * 1.15 * le)); R.position.set(le * m.rosl * 0.5, this.hop + le * (m.brzuch * 0.8 + 0.045 + 0.05 * Math.abs(p.bok)) * k, 0);
    if (this.yaw0 || this.pos0.x || this.pos0.z) { V.copy(R.position).applyAxisAngle(W.set(0, 1, 0), this.yaw0); const a = -o.rotation.y, ca = Math.cos(a), sa = Math.sin(a); R.position.set(V.x + this.pos0.x * ca + this.pos0.z * sa, V.y, V.z - this.pos0.x * sa + this.pos0.z * ca); R.quaternion.premultiply(Q.setFromAxisAngle(W, this.yaw0)); }
    this.sz.ustaw(p, k); this.dodatki(d1, dt, p, w0, le); o.updateMatrixWorld(true);
    if (kamien) { // pod skorupą żyją tylko oczy: rzucają się na boki i wracają do tego, kto to zrobił
      this.strzyg -= rdt; if (this.strzyg < 0) { this.strzyg = 0.16 + l.rnd() * 0.75; const a = l.rnd() < 0.3 ? 0 : 1; this.uwaga.set(a * (l.rnd() - 0.5) * 7, a * (l.rnd() - 0.45) * 3, 0); } }
    const O = this.gestN?.oko; this.oko.copy(LK); if (O && this.gestW > 0.4 && this.gestT < this.gestN!.ile) b[`palce${O}`].getWorldPosition(this.oko);
    for (const e of l.oczy) { e.look(this.oko, kl(rdt * mie(9, 22, kamien ? 1 : c.nerw)), kamien ? 0.75 : 0.55); e.u.eWide.value = damp(e.u.eWide.value, kl(p.zr), 12, rdt); } this.pierwszy = false;
  }

  /** Drobne nawyki: co kilka sekund następny z listy tej osoby. */
  private gesty(dt: number, wolno: boolean, s: PersonPose, w0: Rzecz | undefined) {
    const c = this.c; if (this.gestN) { this.gestT += dt; if (this.gestT > this.gestN.ile || !wolno) { if (this.gestW < 0.02) { this.gestN = null; this.nastG = c.t + 1.5 + this.l.rnd() * 5.5; } this.gestW = damp(this.gestW, 0, wolno ? 5 : 11, dt); } else this.gestW = damp(this.gestW, 1, 5, dt); }
    else if (wolno && c.t > this.nastG) { const n = this.l.r.nawyki[this.nrG++ % this.l.r.nawyki.length]; this.gestN = gest(n, w0); this.gestT = 0; this.gestW = 0; if (!this.gestN || (s.act === 'sit' && NA_STOJACO.has(n)) || (n === 'rzecz' && w0 && W_REKU.has(w0) && this.trzyma < 0.9)) { this.gestN = null; this.nastG = c.t + 1; } }
    const G = this.gestN; if (!G) { this.wyjete = damp(this.wyjete, 0, 8, dt); this.ap = damp(this.ap, 0, 6, dt); return; }
    Object.assign(this.g, this.p); G.ruch(this.g, c, kl(this.gestT / G.ile), this.gestT); const wg = gl(0, 1, this.gestW); naloz(this.p, this.g, wg, G.kanaly); c.wis[0] *= wg; c.wis[1] *= wg; c.wis[2] *= wg; c.czas.wiert *= wg; this.wyjete = damp(this.wyjete, G.wyjmuje && this.gestT < G.ile && wolno ? 1 : 0, 9, dt);
    const foto = this.l.aparat && G.kanaly.includes('dol') && G.ile === 4.2; this.ap = damp(this.ap, foto && this.gestT < G.ile - 0.3 && wolno ? 1 : 0, 7, dt); if (foto && this.gestT > 2 && this.gestT - dt <= 2) this.blysk = 1; if (foto && this.gestT > 3 && this.gestT - dt <= 3) this.blysk = 1;
  }

  private twarz(dt: number, s: PersonPose, cel: string, dreszcz: number) {
    const p = this.p, c = this.c, L = Math.max(c.lek, 0.72 * dreszcz), n = Math.max(c.nerw, 0.7 * dreszcz), jest = 1 - this.gestW, spok = 1 - gl(0.15, 0.5, n), pan = s.scare >= 3 ? 1 : 0, cios = s.jolt > 0 ? s.jolt * gl(1.5, 0.25, s.since) * gl(0, 0.08, s.since) : 0; if (cel === 'spi') { p.szcz += 0.1 + 0.05 * Math.sin(c.t * 1.15); p.brg -= 0.1; p.usm += 0.1; p.pow = 0; }
    else {
      p.usm += spok * (0.42 + 0.3 * c.c1) * jest - 0.55 * gl(0.3, 0.8, n); p.brk += 0.95 * gl(0.2, 0.75, n) + spok * jest * (-0.12 + 0.2 * c.c3); p.brg += 0.7 * gl(0.35, 0.95, L) + 0.12 * szum(c.t * 0.8) * spok; p.pow = mie(p.pow, 1.02, gl(0.3, 0.9, n)) - (0.1 * c.wiek + 0.14 * kl(c.c3)) * spok; p.dol += 0.12 * c.wiek; p.usz += 0.35 * gl(0.3, 0.7, n) - 0.15 * gl(0.6, 1, L);
      this.krzyk = damp(this.krzyk, Math.max(cios, pan * (0.72 + 0.28 * Math.sin(c.t * 6.1 + c.c1 * 3)), this.w.biegnie * (s.scare >= 2 ? 0.38 : 0.12), this.w.kamienieje > 0.3 ? 0.62 + 0.2 * c.c1 : 0), 16, dt); const K = this.krzyk; p.szcz = Math.max(p.szcz, K); p.war += 0.8 * K; p.brg = Math.max(p.brg, 1.05 * K); p.brk = Math.max(p.brk, 0.85 * K); p.pow = mie(p.pow, 1.32, kl(K * 1.3)); p.dol = mie(p.dol, 0, K); p.zr = Math.max(p.zr, gl(0.5, 0.95, L), cios); p.usm -= 0.5 * K;
      if (L > 0.42 && K < 0.45) p.szcz += (0.07 + 0.07 * Math.sign(Math.sin(c.t * 58))) * gl(0.42, 0.75, L); if (this.w.okadza > 0.1) { this.szept = damp(this.szept, kl(0.22 + 0.3 * szum(c.t * 9) + 0.2 * Math.sin(c.t * 17)), 22, dt); p.szcz = Math.max(p.szcz, this.w.okadza * this.szept); p.brk -= 0.55 * this.w.okadza; p.usz += 0.2 * Math.sin(c.t * 7) * this.w.okadza; }
      if (this.w.kuli > 0.4) { const z = gl(0.1, 0.5, szum(c.t * 3.1 + c.c2)); p.pow = mie(p.pow, 0.12, z * 0.8 * this.w.kuli); p.dol = mie(p.dol, 0.8, z * 0.8); }
    }
    // mruganie
    if (c.t > this.nastM) { this.mrug = 0; this.nastM = c.t + mie(2.2, 1, n) + this.l.rnd() * mie(3.6, 1.6, n); } this.mrug += dt; const mr = cios > 0.2 || cel === 'spi' || cel === 'kamienieje' ? 0 : gl(0, 0.055, this.mrug) * gl(0.17, 0.075, this.mrug);
    const b = this.l.b, r = this.l.rig.rest, pion = this.wzP * 0.35; for (const [S, k] of [['L', 1], ['P', -1]] as const) {
      const pow = p.pow * (1 - mr), as = 1 + 0.05 * k * c.c3; b[`powiekaG${S}`].rotation.x = mie(0.5, -0.66, pow * as) + pion * kl(pow); b[`powiekaD${S}`].rotation.x = 0.62 - 0.36 * kl(p.dol) - 0.1 * mr + pion * 0.6 + 0.12 * kl(p.pow - 1, 0, 0.4) - (cel === 'spi' ? 0.1 : 0);
      const br = b[`brew${S}`], R = r[`brew${S}`], up = kl(p.brg, -0.5, 1.2), kk = kl(p.brk, -1, 1.1); br.position.set(R.x - k * 0.004 * kl(kk), R.y + 0.021 * up + 0.004 * kk + 0.004 * k * c.c3 * up, R.z - 0.004 * up); br.rotation.set(-0.1 * up, 0, -k * 0.55 * kk);
      const us = b[`usta${S}`], U = r[`usta${S}`]; us.position.set(U.x + k * (0.011 * p.usz - 0.003 * p.szcz), U.y + 0.0055 + 0.0135 * p.usm - 0.03 * p.szcz, U.z + 0.003 * p.usz - 0.004 * Math.abs(p.usm));
      const ok = this.l.r.oc ?? 1; b[`oko${S}`].scale.setScalar(ok * (1 + 0.05 * kl(p.pow - 1, 0, 0.4)));
    }
    b.szczeka.rotation.x = -0.178 + 0.62 * p.szcz; b.szczeka.position.set(r.szczeka.x + 0.004 * this.c.c1 * p.szcz, r.szczeka.y - 0.03 * p.szcz, r.szczeka.z + 0.008 * p.szcz); b.warga.position.set(r.warga.x, r.warga.y + 0.009 * p.war + 0.003 * p.usm - 0.002, r.warga.z);
  }

  /** To, co wisi i się kołysze: włosy, spódnica, kadzielnica, aparat; rzeczy w ręku. */
  private dodatki(d: number, dt: number, p: Poza, w0: Rzecz | undefined, le: number) {
    const l = this.l, b = l.b, c = this.c, u = l.u; this.deba = damp(this.deba, c.scare >= 2 ? 1 : 0, c.scare >= 2 ? 11 : 1.6, dt); u.pDeba.value = this.deba * (1 - 0.25 * (c.scare === 2 ? 1 : 0)); this.blysk = Math.max(0, this.blysk - dt * 5.5); u.pBlysk.value = this.blysk * this.blysk;
    for (const n of Object.keys(l.rzeczy) as (keyof typeof l.rzeczy)[]) { const on = n === w0 && W_REKU.has(n) ? (n === 'kadzielnica' ? Math.max(this.w.okadza, this.trzyma) : this.trzyma) : n === w0 ? this.wyjete : 0; b[l.rzeczy[n]!].scale.setScalar(Math.max(0.0005, on)); }
    // włosy: sprężyna na ruch głowy, a przy pochyleniu zwisają pionowo
    const poch = p.mrx + p.k1x + p.k2x + p.sx + p.gx, hv = dt > 0 ? kl((p.my - this.hy) / dt, -3, 3) : 0; this.hy = p.my; if (dt > 0) { const cx = kl(c.v * 0.13 * (this.w.idzie + this.w.biegnie) - 0.05 * hv, -0.7, 0.8); this.fz.v += ((cx - this.fz.x) * 46 - this.fz.v * 6.5) * d; this.fz.x += this.fz.v * d; const cz = kl(-(p.gz + p.k2z) * 0.6 + 0.12 * Math.sin(c.f * 6.283) * (this.w.idzie + this.w.biegnie), -0.5, 0.5); this.fz.u += ((cz - this.fz.y) * 40 - this.fz.u * 6) * d; this.fz.y += this.fz.u * d; }
    if (b.wlos1 && le < 0.5) { const z = kl(-poch * 0.62, -0.9, 0.15); b.wlos1.rotation.set(z + this.fz.x * 0.55, 0, this.fz.y * 0.5); b.wlos2.rotation.set(this.fz.x * 0.5, 0, this.fz.y * 0.55); b.wlos3.rotation.set(this.fz.x * 0.6 + 0.05 * Math.sin(c.t * 1.3), 0, this.fz.y * 0.7); } else if (b.wlos1) { b.wlos1.rotation.set(0.25, 0, 0); b.wlos2.rotation.set(0, 0, 0); b.wlos3.rotation.set(0, 0, 0); }
    if (l.kiecka || l.r.stroj === 'kitel' || l.r.stroj === 'fartuch') { const [L, P] = this.sz.str, mx = Math.max(L.kat, P.kat, 0), mn = Math.min(L.kat, P.kat, 0), q = -p.mrx; b.fPrzod.rotation.x = q * 0.8 - mx * 0.94 + this.fz.x * 0.12 + 0.26 * le; b.fPrzod2.rotation.x = mx * 0.55 * gl(0.5, 1.2, mx) * 1.5 + this.fz.x * 0.25; b.fTyl.rotation.x = q * 0.8 - mn * 0.9 + this.fz.x * 0.3 - 0.5 * gl(0.9, 1.4, mx); b.fTyl2.rotation.x = this.fz.x * 0.5 - mn * 0.2; const sz = 0.05 * (this.w.biegnie + 0.4 * this.w.idzie) + 0.09 * gl(0.8, 1.5, mx); const bok = q - (mx + mn) * mie(0.12, 0.35, gl(0.7, 1.3, mx)), kb = 0.42; b.fL.rotation.set(bok - L.kat * kb, 0, sz + this.fz.y * 0.35 - 0.2 * le); b.fP.rotation.set(bok - P.kat * kb, 0, -sz + this.fz.y * 0.35 + 0.2 * le); }
    if (l.rzeczy.kadzielnica && b.lanc1) { // wahadło: zawsze ciągnie w dół świata, a ręka je rozkołysuje
      const cel = this.w.okadza > 0.3 ? 0.85 * Math.sin(c.czas.kadz - 0.9) : kl(-c.v * 0.12 + 0.16 * Math.sin(c.f * 12.57) * this.w.idzie, -0.5, 0.5); this.wahV += ((cel - this.wahA) * 70 - this.wahV * 7) * d; this.wahA += this.wahV * d; this.kV += ((0.12 * Math.sin(c.czas.kadz * 0.5) * this.w.okadza - this.kX) * 40 - this.kV * 5) * d; this.kX += this.kV * d; this.sz.qDloni(Q).invert(); b.lanc1.quaternion.copy(Q).multiply(QI.setFromEuler(EU.set(-this.wahA, 0, this.kX))); b.lanc2.rotation.set(-this.wahV * 0.03, 0, 0);
    }
    if (b.wisi) { // torba, laska, lampa: ciąży pionowo, a krok nią kołysze
      const laska = c.chwyt === 'laska', id = this.w.idzie, bg = this.w.biegnie, S = Math.sin(c.f * 6.283 + 0.6), cel = laska ? -0.05 - 0.26 * S * id : kl(-c.v * 0.1, -0.35, 0.35) - 0.17 * S * id - 0.4 * S * bg - this.fz.x * 0.2, cb = laska ? 0.05 : 0.05 * Math.sin(c.t * 0.9) + 0.06 * Math.sin(c.f * 12.57) * id; this.wV += ((cel - this.wA) * (laska ? 160 : 60) - this.wV * (laska ? 22 : 5)) * d; this.wA += this.wV * d; this.uV += ((cb - this.uB) * 50 - this.uV * 5) * d; this.uB += this.uV * d;
      this.sz.qDloni(Q).invert(); b.wisi.quaternion.copy(Q).multiply(QI.setFromEuler(EU.set(this.wA + c.wis[0], c.wis[2], this.uB * (1 - Math.min(1, Math.abs(c.wis[1]) * 9)) + c.wis[1]))); }
    if (b.wiertlo) { this.obr = damp(this.obr, c.czas.wiert, 9, dt); this.kat = (this.kat + this.obr * 60 * dt) % 6.283; b.wiertlo.quaternion.setFromAxisAngle(V.set(-Math.sin(l.m.kat), -Math.cos(l.m.kat), 0), this.kat); }
    if (l.aparat) { const A = b.aparat, R = l.rig.rest.aparat, k = gl(0, 1, this.ap), g = l.m.glo, K = l.m.kr2; A.position.set(R.x, R.y + 0.004 * Math.sin(c.f * 12.57) * this.w.idzie, R.z + 0.02 * this.w.biegnie); A.rotation.set(0.1 - 0.35 * kl(p.k1x + p.k2x) + this.fz.x * 0.25, 0, this.fz.y * 0.3); if (k > 0.001) { V.set(0, g[1] + 0.15 - K[1], g[2] + 0.235 - K[2]); A.position.lerp(this.sz.wGlowie(V), k); A.quaternion.slerp(Q.copy(b.szyja.quaternion).multiply(b.glowa.quaternion), k); } }
      }
}
