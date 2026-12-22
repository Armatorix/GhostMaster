import type { Miary } from './budowa.ts';
import type { Fryz, Postawa, Rzecz } from './obsada.ts';
import { KIJ, type Chwyt } from './rzeczy.ts';
import { gl, kl, mie, noga, reka, szum, nowa, REKA_P, type Kanal, type Poza } from './poza.ts';

/** Wszystko, od czego zależy ruch jednej osoby w tej klatce. */
export interface Ctx {
  /** Własny zegar osoby (stoi w pauzie) i faza kroku 0..1. */ t: number; f: number;
  /** Prędkość w układzie postaci (m/s) i kierunek ruchu względem przodu, nachylenie schodów (m w górę na m drogi). */ v: number; kx: number; kz: number; nach: number;
  /** Zdenerwowanie 0..1 (z pasków i nastroju) i strach 0..1. */ nerw: number; lek: number; scare: number;
  since: number; jolt: number; m: Miary; wiek: number; kob: boolean;
  /** Stałe cechy osoby -1..1. */ c1: number; c2: number; c3: number; styl: number; /** Trzyma coś w prawej ręce, jak to niesie i jak się nosi. */ rzecz: boolean; co: Rzecz | undefined; chwyt: Chwyt; post: Postawa | undefined; fryz: Fryz; /** Odmiana posągu 0..3. */ posag: number; /** Dodatkowe wychylenie rzeczy na uchwycie: w przód, w bok, skręt. */ wis: [number, number, number]; kiecka: boolean; kadz: boolean; /** Wysokość siedziska nad podłogą. */ siedz: number;
  /** Punkt modelu (poza wypalona) przeliczony na współrzędne dłoni; x na zewnątrz. */ pkt(x: number, y: number, z: number): readonly [number, number, number]; /** Tak samo, ale (x, y, z) to opuszki palców skierowanych w f. */ pal(x: number, y: number, z: number, f: readonly number[], dl?: number): readonly [number, number, number]; czas: Record<string, number>;
}
type Stan = (p: Poza, c: Ctx) => void;
const PI2 = Math.PI * 2, LOK = [0.35, -0.1, -1] as const;
/** Obszerni trzymają ręce dalej od ciała. */
const luz = (c: Ctx) => (c.m.sylw === 'g' ? 0.2 : c.m.sylw === 'gk' ? 0.17 : c.m.sylw === 'k' ? 0.09 : 0.11);

/** Ręka zwisa prawie wyprostowana: wysokość dłoni wynika z wychylenia. */
const zwis = (x: number, z: number, r = 0.978) => [x, -Math.sqrt(Math.max(0.05, r * r - x * x - z * z)), z] as const;
/** Noszenie się: odchyłki kręgosłupa i barków oraz ile osoba buja się w staniu. Nerwy je zacierają. */
const POSTAWY: Record<Postawa, { o: [Kanal, number][]; buja: number; biodra: number }> = {
  garb: { o: [['k1x', 0.09], ['k2x', 0.16], ['sx', 0.14], ['gx', -0.26], ['Lbp', 0.4], ['Pbp', 0.4], ['my', -0.012]], buja: 0.7, biodra: 0.8 },
  dumna: { o: [['k1x', -0.03], ['k2x', -0.1], ['sx', -0.05], ['gx', 0.01], ['Lbp', -0.4], ['Pbp', -0.4], ['Lbg', 0.06], ['Pbg', 0.06]], buja: 0.6, biodra: 0.7 },
  luz: { o: [['k2x', 0.05], ['mz', 0.012], ['k1x', -0.05], ['gx', -0.03], ['gz', 0.05], ['Lbg', -0.12], ['Pbg', -0.12]], buja: 1.35, biodra: 1.3 },
  skulona: { o: [['k2x', 0.12], ['sx', 0.12], ['gx', -0.13], ['Lbg', 0.5], ['Pbg', 0.5], ['Lbp', 0.6], ['Pbp', 0.6], ['my', -0.01]], buja: 0.5, biodra: 0.6 },
  zmeczona: { o: [['k1x', 0.03], ['k2x', 0.14], ['sx', 0.17], ['gx', -0.03], ['gz', 0.04], ['Lbg', -0.4], ['Pbg', -0.4], ['Lbp', 0.25], ['Pbp', 0.25], ['my', -0.012]], buja: 1.15, biodra: 1 },
  sztywna: { o: [['k1x', -0.02], ['k2x', -0.05], ['sx', -0.04], ['gx', 0.04], ['Lbp', -0.2], ['Pbp', -0.2]], buja: 0.3, biodra: 0.4 },
  zalotna: { o: [['k1x', -0.03], ['k2x', -0.05], ['gx', 0.03], ['gz', 0.07], ['gy', 0.1], ['Lbp', -0.25], ['Pbp', -0.25]], buja: 1.5, biodra: 1.9 },
};
/** Postawa wspólna: wiek, brzuch, oddech, a przy zdenerwowaniu skulone barki i ręce przy piersi. */
function postawa(p: Poza, c: Ctx) {
  const od = Math.sin(c.t * mie(1.55, 3.6, c.nerw)), n = c.nerw; p.k1x = 0.015 + 0.1 * c.wiek * c.wiek + (c.m.sylw === 'g' ? -0.07 : 0) + 0.06 * n; p.k2x = 0.03 + 0.13 * c.wiek * c.wiek + 0.02 * od + 0.12 * n; p.sx = 0.04 + 0.16 * c.wiek * c.wiek + 0.1 * n; p.gx = -0.05 - 0.2 * c.wiek * c.wiek - 0.12 * n; p.Lbg = p.Pbg = 0.05 * od + 0.55 * n - 0.1; p.Lbp = p.Pbp = 0.1 + 0.5 * n; p.my = -0.004 - 0.035 * n - 0.012 * c.wiek; p.drg = 0.9 * gl(0.45, 1, c.lek);
  if (c.post) { const P = POSTAWY[c.post], w = 1 - 0.75 * n; for (const [k, v] of P.o) p[k] += v * w; if (c.post === 'zmeczona') { p.pow -= 0.13 * w; p.brg -= 0.12 * w; } }
}
/** Ręce skrzyżowane kurczowo przy piersi albo ściskające siebie nawzajem. */
export function kurczowo(p: Poza, c: Ctx, w: number) {
  if (w <= 0) return; const z = c.m.brzuch * 1.15 + 0.12, L = c.pkt(-0.015, c.m.kr2[1] + 0.03 + 0.012 * Math.sin(c.t * 2.3), z + 0.02), P = c.pkt(-0.02, c.m.kr2[1] - 0.02 + 0.012 * Math.sin(c.t * 2.3 + 1), z);
  for (const [k, v] of [['Lx', L[0]], ['Ly', L[1]], ['Lz', L[2]], ['Px', P[0]], ['Py', P[1]], ['Pz', P[2]], ['Lfx', -0.75], ['Lfy', 0.7], ['Lfz', 0.1], ['Pfx', -0.8], ['Pfy', 0.55], ['Pfz', 0.2], ['Ldx', -0.3], ['Ldy', -0.2], ['Ldz', -0.9], ['Pdx', -0.3], ['Pdy', -0.2], ['Pdz', -0.9], ['Lzw', 0.75], ['Pzw', 0.8], ['Lex', 0.55], ['Ley', -0.8], ['Lez', -0.3], ['Pex', 0.55], ['Pey', -0.8], ['Pez', -0.3]] as const) p[k] += (v - p[k]) * w;
}
/** Wynik `chwyc`: dłoń względem barku, palce, wnętrze. Tablice są wspólne, więc od razu trzeba je przepisać do pozy. */
const CH = { q: [0, 0, 0], f: [0, 0, 0], w: [0, 0, 0] };
/**
 * Pięść zaciśnięta na trzonku: kciuk (oś +Z rzeczy) celuje w B, palce mniej więcej w F, a punkt T rzeczy (układ dłoni) trafia w punkt M ciała.
 */
export function chwyc(p: Poza, s: 'L' | 'P', c: Ctx, M: readonly number[], B: readonly number[], F: readonly number[], lok: readonly number[] | null, zw: number, T: readonly number[] = NIC) {
  const lb = Math.hypot(B[0], B[1], B[2]), b0 = B[0] / lb, b1 = B[1] / lb, b2 = B[2] / lb, d = F[0] * b0 + F[1] * b1 + F[2] * b2; let f0 = F[0] - d * b0, f1 = F[1] - d * b1, f2 = F[2] - d * b2; const lf = Math.hypot(f0, f1, f2) || 1; f0 /= lf; f1 /= lf; f2 /= lf;
  const w0 = f1 * b2 - f2 * b1, w1 = f2 * b0 - f0 * b2, w2 = f0 * b1 - f1 * b0, x = 0.026 + T[0], y = 0.085 - T[1], z = 0.004 + T[2], q = c.pkt(M[0] - w0 * x - f0 * y - b0 * z, M[1] - w1 * x - f1 * y - b1 * z, M[2] - w2 * x - f2 * y - b2 * z);
  CH.q[0] = q[0]; CH.q[1] = q[1]; CH.q[2] = q[2]; CH.f[0] = f0; CH.f[1] = f1; CH.f[2] = f2; CH.w[0] = w0; CH.w[1] = w1; CH.w[2] = w2; reka(p, s, CH.q, lok, CH.f, CH.w, zw);
}
const NIC = [0, 0, 0] as const, TR = nowa(), LP = [0.6, -0.8, -0.5] as const;
/** Prawa ręka niesie rzecz: każdą tak, jak się ją naprawdę nosi. */
export function trzymaj(p: Poza, c: Ctx, w: number) {
  if (w <= 0) return; const m = c.m, od = 0.01 * Math.sin(c.t * 1.6), x = m.bark[0];
  switch (c.chwyt) {
    case 'przod': { const q = c.pkt(x * 0.9, m.kr2[1] - 0.09 + od, m.brzuch + 0.2); TR.Px = q[0]; TR.Py = q[1]; TR.Pz = q[2]; TR.Pex = 0.5; TR.Pey = -0.8; TR.Pez = -0.6; TR.Pfx = -0.45; TR.Pfy = 0.2; TR.Pfz = 0.9; TR.Pdx = -0.55; TR.Pdy = 0.75; TR.Pdz = -0.2; TR.Pzw = 0.62; break; }
    case 'uchwyt': chwyc(TR, 'P', c, [x * 0.86, m.kr2[1] - 0.06 + od, m.brzuch + 0.2], [0.06, 1, 0.3], [-0.75, 0, 0.6], LP, 0.92); break;
    case 'bok': { const l = luz(c) + 0.05, k = 0.02 * Math.sin(c.t * 1.1 + c.c2); TR.Px = l; TR.Pz = 0.08 + p.Pz * 0.35 + k; TR.Py = -Math.sqrt(Math.max(0.05, 0.955 - l * l - TR.Pz * TR.Pz)); TR.Pex = 0.35; TR.Pey = -0.1; TR.Pez = -1; TR.Pfx = 0.02; TR.Pfy = -1; TR.Pfz = -0.12; TR.Pdx = -1; TR.Pdy = 0; TR.Pdz = -0.05; TR.Pzw = 0.95; break; }
    case 'ramie': if (c.co === 'kamera') chwyc(TR, 'P', c, [x * 0.92, m.szy[1] + 0.02, -0.02], [0, 1, 0.06], [-0.12, 0.05, 1], [0.8, -0.9, 0.1], 0.6, [0.03, 0.2, 0.05]); else if (c.co === 'parawan') chwyc(TR, 'P', c, [x * 1.02, m.szy[1] + 0.045, -0.03], [0.1, 0.42, -0.9], [-0.35, 0.6, 0.3], LP, 0.75, [0.03, 0.03, 0.14]); else chwyc(TR, 'P', c, [x * 0.95, m.szy[1] + 0.035, -0.02], [0.1, 0.74, -0.72], [-0.7, 0.1, 0.5], LP, 0.95, [0.024, -0.01, 0.27]); break;
    case 'laska': chwyc(TR, 'P', c, [x + 0.09, KIJ + 0.012, 0.17], [0.05, 1, 0.12], [-0.45, -0.25, 0.85], [0.5, -0.5, -0.9], 0.85); break;
  }
  for (const k of REKA_P) if (k !== 'Pbg' && k !== 'Pbp' && k !== 'Pgl') p[k] += (TR[k] - p[k]) * w;
}

export const stoi: Stan = (p, c) => {
  postawa(p, c); const n = c.nerw, B = c.post ? POSTAWY[c.post] : null, ws = (B ? mie(B.buja, 1, n) : 1) * Math.tanh(2.6 * Math.sin(c.t * (0.33 + 0.06 * c.c1) + c.c2 * 3)) * (1 - 0.55 * n), dr = Math.sin(c.t * 0.9 + c.c3 * 4), l = luz(c);
  p.mx = 0.036 * ws; p.my -= 0.012 * Math.abs(ws); p.mrz = 0.05 * ws * (c.kob ? 1.35 : 1) * (B ? mie(B.biodra, 1, n) / Math.max(0.6, B.buja) : 1); p.k1z = -0.036 * ws; p.k2z = -0.028 * ws + 0.01 * dr; p.mry = -0.07 * ws; p.k2y = 0.05 * ws + 0.03 * dr; p.gz += 0.04 * c.c1 + 0.03 * dr;
  const w = 0.012 + 0.02 * (c.kob ? 0 : 1); p.Lsx = p.Psx = w; const wl = gl(0.1, 1, -ws), wp = gl(0.1, 1, ws); p.Lsz = 0.055 * wl; p.Psz = 0.055 * wp; p.Lsk = 0.18 + 0.2 * wl; p.Psk = 0.18 + 0.2 * wp; p.Lko = 0.15 + 0.2 * wl; p.Pko = 0.15 + 0.2 * wp;
  reka(p, 'L', zwis(l + 0.012 * dr, 0.1 + 0.02 * dr), LOK, [-0.04, -1, 0.16], [-0.92, 0, -0.3], 0.26 + 0.05 * dr); reka(p, 'P', zwis(l - 0.012 * dr, 0.09 - 0.02 * dr), LOK, [-0.04, -1, 0.16], [-0.92, 0, -0.3], 0.3 - 0.05 * dr);
  if (c.rzecz) trzymaj(p, c, 0.96 * (1 - n)); kurczowo(p, c, gl(0.28, 0.8, n)); if (n > 0.3) { p.gy = 0.4 * gl(0.3, 0.8, n) * Math.tanh(3 * szum(c.t * 1.1 + c.c1 * 9)); p.Lsk = p.Psk = mie(p.Lsk, -0.02, gl(0.4, 0.9, n)); p.Lsx = p.Psx = mie(w, -0.025, gl(0.4, 0.9, n)); p.Lko = p.Pko = mie(0.15, -0.15, gl(0.4, 0.9, n)); }
};

/** Jedna noga w kroku. faza 0 = pięta dotyka ziemi, potem stopa jedzie w tył dokładnie z prędkością podłogi. */
function krok(p: Poza, s: 'L' | 'P', c: Ctx, f0: number, duty: number, dl: number, unies: number, bieg: number, szer: number) {
  const f = f0 - Math.floor(f0), a = 0.5 * duty * dl; let u: number, y = 0, th: number, pl = 1;
  if (f < duty) { const q = f / duty; u = a - f * dl; th = -0.3 * (1 - gl(0, 0.16, q)) * (1 - bieg) + (0.62 + 0.25 * bieg) * gl(0.58, 1, q); pl = 1 - gl(0.8, 1, q); }
  else { const q = (f - duty) / (1 - duty), m = -dl * (1 - duty) * 0.55, q2 = q * q, q3 = q2 * q; u = (2 * q3 - 3 * q2 + 1) * -a + (q3 - 2 * q2 + q) * m + (-2 * q3 + 3 * q2) * a + (q3 - q2) * m; const luk = Math.sin(Math.PI * q ** mie(0.8, 0.72, bieg)); y = unies * luk; th = mie(mie(0.62 + 0.25 * bieg, 0.45 + 0.75 * bieg, gl(0, 0.3, q)), -0.3 * (1 - bieg), gl(0.3, 0.95, q)); pl = gl(0.9, 1, q); }
  const k = c.m.kos; if (th > 0) { y += k * (Math.cos(th) - 1) + 0.105 * Math.sin(th); u += k * Math.sin(th) + 0.105 * (1 - Math.cos(th)); } else y += 0.05 * Math.sin(-th);
  const h = Math.hypot(1, c.nach), dh = u / h, st = Math.abs(c.nach) > 0.12 && f >= duty ? 0.1 * Math.sin((Math.PI * (f - duty)) / (1 - duty)) : 0;
  noga(p, s, (dh * c.kx) * (s === 'L' ? 1 : -1) - szer, y + dh * c.nach + st, dh * c.kz, th, th > 0 ? th : 0, pl);
}

export const idzie: Stan = (p, c) => {
  postawa(p, c); const n = c.nerw, fi = c.f * PI2, co = Math.cos(fi), si = Math.sin(fi), pod = Math.cos(2 * fi - 0.7), dl = dlugosc(c, false), am = (0.8 + 0.25 * c.c1) * (1 - 0.55 * n) * kl(c.v / 1.1, 0.35, 1.15) * (1 - 0.35 * c.wiek), l = luz(c);
  krok(p, 'L', c, c.f, 0.6, dl, 0.075 - 0.03 * c.wiek + 0.03 * n, 0, 0.018 + (c.kob ? 0.014 : 0)); krok(p, 'P', c, c.f + 0.5, 0.6, dl, 0.075 - 0.03 * c.wiek + 0.03 * n, 0, 0.018 + (c.kob ? 0.014 : 0));
  p.my += 0.002 - 0.02 * pod * am; p.mx = 0.024 * si; p.mrz = 0.05 * si * (c.kob ? 1.5 : 1) * (c.post ? mie(POSTAWY[c.post].biodra, 1, n) : 1); p.mry = -0.13 * co * am; p.mrx = 0.02; p.k1z = -0.035 * si; p.k1x += 0.035 + 0.02 * c.v; p.k2y = 0.21 * co * am; p.k2z = -0.02 * si; p.k2x += 0.02 * pod; p.sy = -0.07 * co * am; p.gx += 0.015 * pod; p.gz += 0.02 * si + 0.03 * c.c1;
  const rl = -Math.cos(fi - 0.25), rp = -rl, w = (r: number) => 0.1 + (r > 0 ? 0.44 : 0.36) * r * am, dz = (r: number) => 0.98 - 0.05 * kl(r) * am; reka(p, 'L', zwis(l, w(rl), dz(rl)), [0.4, -0.15, -1], [-0.06, -1, 0.15 + 0.5 * rl * am], [-0.95, 0, -0.2], 0.34); reka(p, 'P', zwis(l, w(rp), dz(rp)), [0.4, -0.15, -1], [-0.06, -1, 0.15 + 0.5 * rp * am], [-0.95, 0, -0.2], 0.34);
  if (c.rzecz) { trzymaj(p, c, 0.92 * (1 - n)); p.Py += 0.012 * pod; }
  // chód nerwowy: skulony, na ugiętych nogach, co chwilę ogląda się za siebie
  if (n > 0.25) { kurczowo(p, c, 0.85 * gl(0.3, 0.8, n)); p.my -= 0.05 * n; p.k1x += 0.12 * n; const o = szum(c.t * 0.9 + c.c2 * 7), za = gl(0.42, 0.62, Math.abs(o)) * gl(0.3, 0.6, n) * Math.sign(o); p.gy = 0.75 * za; p.sy += 0.45 * za; p.k2y += 0.3 * za; p.patrz = 1 - 0.8 * Math.abs(za); }
};
/** Droga na pełny cykl (dwa kroki). */
export function dlugosc(c: Ctx, bieg: boolean) { const L = (c.m.udo + c.m.lyd) / 0.8; return bieg ? L * (0.95 + 0.27 * c.v) * (c.scare >= 3 ? 0.88 : 1) : L * mie(0.42 + 0.68 * c.v, 0.4 + 0.5 * c.v, c.nerw) * (1 - 0.16 * c.wiek); }

export const biegnie: Stan = (p, c) => {
  const fi = c.f * PI2, co = Math.cos(fi), si = Math.sin(fi), pod = Math.cos(2 * fi - 1.1), dl = dlugosc(c, true), pan = c.scare >= 3 ? 1 : 0, t = c.t, k = c.styl;
  krok(p, 'L', c, c.f, 0.37, dl, 0.36, 1, 0.03); krok(p, 'P', c, c.f + 0.5, 0.37, dl, 0.36, 1, 0.03); p.Lko = p.Pko = 0.22;
  p.my = -0.055 - 0.052 * pod; p.mx = 0.016 * si; p.mrz = 0.06 * si; p.mry = -0.22 * co; p.mrx = 0.12; p.k1x = 0.16; p.k2y = 0.34 * co; p.k1z = -0.05 * si; p.k2x = 0.1; p.sx = 0.12; p.gx = -0.22 + 0.05 * pod; p.Lbg = p.Pbg = 0.35; p.sy = -0.12 * co; p.patrz = 0.55; p.drg = 0.25; p.gz = 0.05 * si;
  if (!pan) { // ucieczka: łokcie pracują, głowa co chwilę do tyłu
    for (const s of ['L', 'P'] as const) { const r = (s === 'L' ? -1 : 1) * Math.cos(fi - 0.2); reka(p, s, [0.16 - 0.1 * kl(r), -0.42 + 0.2 * r, 0.16 + 0.42 * r], [0.5, -0.5, -1], [-0.25, 0.15 + 0.5 * r, 1], [-0.95, 0, 0.1], 0.85); }
    const o = szum(t * 1.3 + c.c2 * 7), za = gl(0.3, 0.5, Math.abs(o)) * Math.sign(o); p.gy = 0.7 * za; p.sy += 0.45 * za; p.k2y += 0.25 * za; p.patrz = 0.5 - 0.5 * Math.abs(za); return;
  }
  const q = t * 11 + c.c1 * 5, mach = (o: number) => Math.sin(q + o);
  if (k === 0) { // ręce w górze, tułów odchylony, wrzask w sufit
    p.k1x = -0.1; p.k2x = -0.14; p.sx = -0.05; p.gx = -0.26; for (const s of ['L', 'P'] as const) { const o = s === 'L' ? 0 : 2.4; reka(p, s, [0.34 + 0.2 * mach(o), 0.72 + 0.1 * mach(o + 1.3), 0.1 + 0.22 * mach(o + 0.8)], [1, -0.3, -0.35], [0.3 * mach(o + 0.5), 1, 0.2 * mach(o + 1)], [-0.2, 0.1, 1], 0.05); }
  } else if (k === 1) { // ręce wyciągnięte przed siebie, jakby dom był za długi
    p.k1x = 0.24; p.k2x = 0.16; p.gx = -0.42; for (const s of ['L', 'P'] as const) { const o = s === 'L' ? 0 : 2.8; reka(p, s, [-0.02 + 0.08 * mach(o), 0.12 + 0.17 * mach(o), 0.86 + 0.08 * mach(o + 1.6)], [0.8, -0.7, -0.2], [0, 0.35 + 0.35 * mach(o), 1], [-0.1, -0.9, 0.35], 0.04); }
  } else if (k === 2) { // wiatraki
    p.k1x = 0.03; p.k2x = -0.08; p.gx = -0.2; for (const s of ['L', 'P'] as const) { const g = q * 0.92 * (s === 'L' ? 1 : -1) + (s === 'L' ? 0 : 1.6); reka(p, s, [0.42 + 0.12 * Math.sin(g * 0.5), 0.62 * Math.sin(g), 0.6 * Math.cos(g)], [0.8, -0.4, -0.7], [0.3, Math.sin(g), Math.cos(g)], [-0.7, 0.2, 0.4], 0.08); }
  } else { // dłonie na głowie, łokcie szeroko
    p.k1x = 0.2; p.k2x = 0.1; p.sx = 0.1; p.gx = -0.3; const g = c.pkt(0.16, c.m.glo[1] + 0.27, c.m.glo[2] + 0.02 + 0.015 * mach(0)); for (const s of ['L', 'P'] as const) reka(p, s, g, [1, 0.15, 0.1], [-0.75, 0.6, -0.1], [-0.6, -0.7, 0], 0.35); p.Lgl = p.Pgl = 1;
  }
};

/** Kulenie się: dłonie przed twarzą, spojrzenie spomiędzy palców. */
export const kuli: Stan = (p, c) => {
  const t = c.t, dy = Math.sin(t * 5.2) * 0.008, g = c.m.glo; p.my = -0.23 + dy; p.mz = -0.1; p.mrx = 0.2; p.k1x = 0.36; p.k2x = 0.3; p.sx = 0.12; p.gx = -0.34; p.gz = 0.1 * c.c1; p.Lbg = p.Pbg = 0.95; p.Lbp = p.Pbp = 0.6; p.drg = 1; p.patrz = 0.7; p.k2y = 0.12 * c.c2;
  p.Lsz = -0.05; p.Psz = -0.17; p.Lsx = p.Psx = -0.015; p.Lko = p.Pko = -0.3; p.Lsk = p.Psk = -0.12; p.Psp = 0.35; p.Psn = 0.35; p.Psy = 0.03;
  const L = c.pkt(0.045, g[1] + 0.075, g[2] + 0.3), P = c.pkt(0.075, g[1] + 0.03, g[2] + 0.33); reka(p, 'L', L, [0.7, -0.9, 0.1], [-0.2, 1, 0], [-0.1, 0.1, 1], 0.2); reka(p, 'P', P, [0.7, -0.9, 0.1], [-0.25, 1, 0.1], [-0.1, 0.1, 1], 0.14); p.Lgl = p.Pgl = 0.85;
};
/** Odskok: zapowiedź, wyrzut rąk, lądowanie na szeroko rozstawionych nogach. */
export const odskok: Stan = (p, c) => {
  const s = c.since, J = 0.45 + 0.55 * c.jolt, zap = gl(0, 0.05, s) * gl(0.12, 0.06, s), lot = s < 0.07 || s > 0.44 ? 0 : Math.sin((Math.PI * (s - 0.07)) / 0.37), lad = gl(0.4, 0.5, s) * gl(0.85, 0.55, s), wyr = gl(0.05, 0.17, s), w = c.t * 26;
  p.my = -0.09 * zap + 0.2 * J * lot - 0.15 * lad - 0.03; p.mz = -0.3 * J * gl(0.08, 0.42, s); p.mrx = -0.08 * wyr; p.k1x = -0.16 * wyr * J + 0.2 * lad; p.k2x = -0.2 * wyr * J; p.sx = -0.08; p.gx = 0.12 * wyr; p.Lbg = p.Pbg = 1; p.drg = 0.5 + 0.4 * gl(0.4, 0.9, s); p.patrz = 1; p.gz = 0.12 * c.c1 * wyr;
  const x = 0.11 * wyr * J, y = 0.24 * J * lot; noga(p, 'L', x, y * 1.05, p.mz + 0.09 * wyr, 0.5 * lot, 0.2 * lot, 1 - lot); noga(p, 'P', x * 0.8, y * 0.7, p.mz - 0.1 * wyr, 0.7 * lot, 0.3 * lot, 1 - lot); p.Lko = p.Pko = 0.65; p.Lsk = p.Psk = 0.35;
  const a = 1 - 0.35 * gl(0.45, 0.9, s); for (const q of ['L', 'P'] as const) { const o = q === 'L' ? 0 : 2; reka(p, q, [mie(0.2, 0.5 * a, wyr) + 0.03 * Math.sin(w + o), mie(-0.8, 0.42 * a + (q === 'L' ? 0.12 : 0), wyr * J), mie(0.1, 0.38, wyr)], [0.9, -0.7, -0.3], [mie(0, 0.35, wyr), mie(-1, 1, wyr), 0.1], [mie(-0.9, -0.1, wyr), 0, mie(0, 1, wyr)], 0.3 * (1 - wyr)); }
};

/** Ostrożne zaglądanie: wychylony, na palcach, ręka szuka oparcia. */
export const zaglada: Stan = (p, c) => {
  postawa(p, c); const t = c.t, wy = 0.6 + 0.4 * Math.sin(t * 0.8 + c.c1 * 3), b = Math.sin(t * 0.55 + c.c2 * 4); p.mz = 0.05 + 0.05 * wy; p.mrx = 0.08; p.k1x = 0.1 + 0.1 * wy; p.k2x = 0.1 + 0.06 * wy; p.k1z = 0.13 * b; p.k2z = 0.09 * b; p.sx = 0.24 + 0.12 * wy; p.gx = -0.3 - 0.1 * wy; p.gz = 0.16 * b; p.my = -0.04; p.mry = 0.16; p.Lbg = p.Pbg = 0.4;
  noga(p, 'L', 0, 0, 0.17, 0, 0, 1); noga(p, 'P', 0.01, 0.035 + 0.02 * wy, -0.12, 0.42 + 0.12 * wy, 0.42 + 0.12 * wy, 0.9); const q = c.pkt(0.02, c.m.kr2[1] + 0.06, c.m.brzuch + 0.12); reka(p, 'P', q, [0.6, -0.8, -0.3], [-0.85, 0.5, 0.1], [-0.2, -0.1, -0.95], 0.35); reka(p, 'L', [0.2, -0.36 + 0.06 * wy, 0.62 + 0.08 * wy], [0.7, -0.7, -0.4], [-0.05, 0.7, 0.75], [0, -0.5, 0.85], 0.1); p.drg = 0.25 + c.lek * 0.6;
};

/** Szukanie: nachyla się, przerzuca rzeczy, co jakiś czas kuca i zagląda pod spód. */
export const szuka: Stan = (p, c) => {
  postawa(p, c); const t = c.t + c.c1 * 5, cykl = (t * 0.17 + c.c2) % 1, nisko = gl(0.42, 0.52, cykl) * gl(0.86, 0.76, cykl), wst = gl(0.9, 0.95, cykl) * gl(1, 0.96, cykl) + gl(0.06, 0.02, cykl), g = 1 - wst, r = t * 6.2, b = Math.sin(t * 1.1);
  p.my = -0.07 * g - 0.33 * nisko; p.mz = -0.05 * g - 0.03 * nisko; p.mrx = 0.22 * g; p.k1x = 0.34 * g - 0.05 * nisko; p.k2x = 0.26 * g; p.k2y = 0.22 * b * g; p.k1y = 0.12 * b * g; p.sx = 0.1; p.gx = -0.16 - 0.1 * nisko; p.gy = 0.3 * Math.sin(t * 1.9) * g; p.gz = 0.22 * nisko * Math.sign(c.c2 || 1); p.patrz = 0.25; p.Lbg = p.Pbg = 0.2;
  noga(p, 'L', 0.02, 0, 0.1, 0, 0, 1); noga(p, 'P', 0.02, 0.04 * nisko, -0.08 - 0.1 * nisko, 0.6 * nisko, 0.6 * nisko, 1); p.Lko = 0.4; p.Pko = 0.35;
  const L = Math.sin(r), P = Math.sin(r + 2.3), y0 = mie(-0.52, -0.35, nisko); reka(p, 'L', [-0.02 + 0.2 * L * g, y0 - 0.08 * Math.max(0, Math.cos(r)), 0.62 + 0.1 * Math.cos(r)], [0.8, -0.3, -0.5], [-0.3, -0.75, 0.6], [-0.5, -0.4, -0.6], 0.35 + 0.35 * L); reka(p, 'P', [-0.02 + 0.2 * P * g, y0 - 0.08 * Math.max(0, Math.cos(r + 2.3)), 0.6 + 0.1 * Math.cos(r + 2.3)], [0.8, -0.3, -0.5], [-0.3, -0.75, 0.6], [-0.5, -0.4, -0.6], 0.35 + 0.35 * P);
};

/** Sen na plecach; co kilkanaście sekund przewraca się na bok. */
export const spi: Stan = (p, c) => {
  const t = c.t, od = Math.sin(t * 1.15), cy = (t * 0.045 + c.c1 * 0.5 + 1) % 1, b = (gl(0.45, 0.5, cy) * gl(0.92, 0.87, cy)) * (c.c2 > 0 ? 1 : -1), a = Math.abs(b); p.lez = 1; p.bok = b; p.patrz = 0; p.pow = 0; p.k2x = 0.05 + 0.035 * od + 0.16 * a; p.k1x = 0.1 * a; p.sx = 0.12; p.gx = 0.02 + 0.03 * od; p.gz = 0.14 * c.c3 * (1 - a); p.gy = 0.22 * c.c3 * (1 - a); p.Lbg = p.Pbg = 0.12 + 0.12 * od;
  const zg = (c.kiecka ? 0.07 : 0.2) * a; noga(p, 'L', 0.01, 0.02 + zg, 0.02 + 0.6 * zg, 0.5, 0, 0); noga(p, 'P', 0.03, 0.05 + zg * 1.5, 0.03 + 0.9 * zg, 0.45, 0, 0); p.Lko = p.Pko = 0.2;
  const br = c.pkt(-0.02, c.m.mied + 0.13, c.m.brzuch + 0.045 + 0.012 * od); reka(p, 'L', a > 0.5 ? [-0.05, -0.55, 0.45] : br, [0.9, -0.3, -0.2], [-0.95, -0.2, 0], [0, -0.1, -1], 0.35); reka(p, 'P', [0.24 - 0.2 * a, -0.86 + 0.3 * a, 0.08 + 0.2 * a], [0.5, 0, -0.6], [0.1, -1, 0.05], [-0.2, 0, -1], 0.4);
};

/** Siedzi: biodra na meblu, stopy na podłodze. */
export const siedzi: Stan = (p, c) => {
  postawa(p, c); const t = c.t, H = c.siedz / c.m.skala, d = Math.sin(t * 0.5 + c.c1 * 4), noz = Math.max(0, szum(t * 0.8 + c.c3 * 5)) * (c.c3 > 0 ? 1 : 0), z = Math.min(0.42, 0.3 + 0.1 * c.m.udo); p.my = -c.m.mied + 0.115; p.mz = -0.1; p.mrx = -0.1; p.k1x = 0.1 + 0.05 * d; p.k2x = 0.08; p.k2y = 0.06 * d; p.mry = 0.03 * d; p.gx = -0.04;
  noga(p, 'L', 0.02 + 0.02 * c.c1, -H, z, 0, 0, 0); noga(p, 'P', 0.03, -H + 0.02 * noz, z - 0.03, 0.12 * noz, 0, 0); if (noz > 0) p.Psp = -0.25 * noz * Math.abs(Math.sin(t * 7)); p.Lko = p.Pko = c.kob ? -0.06 : 0.3; p.Lsk = p.Psk = c.kob ? 0 : 0.22;
  const u = [0.02, -0.68, 0.46] as const; reka(p, 'L', [u[0], u[1] + 0.01 * d, u[2]], [0.9, 0, -0.6], [-0.25, -0.3, 1], [0, -1, -0.2], 0.25); reka(p, 'P', [u[0], u[1] - 0.01 * d, u[2] - 0.02], [0.9, 0, -0.6], [-0.3, -0.35, 1], [0, -1, -0.2], 0.3); if (c.rzecz) trzymaj(p, c, 0.9); kurczowo(p, c, gl(0.35, 0.85, c.nerw));
};

/** Okadzanie: kadzielnica chodzi jak wahadło, druga ręka błogosławi, usta recytują. */
export const okadza: Stan = (p, c) => {
  postawa(p, c); const w = c.czas.kadz ?? 0, co = Math.cos(w), t = c.t; p.k1x = 0.03; p.k2x = -0.03 + 0.03 * co; p.k2y = 0.16 + 0.12 * Math.sin(w * 0.5); p.sx = 0; p.gx = -0.06; p.Lbg = 0.4; p.Pbg = 0.25; p.mz = 0.03 * Math.sin(w); p.my = -0.02; p.drg = 0.1 + 0.3 * c.lek; p.mry = -0.1;
  noga(p, 'L', 0.03, 0, 0.17, 0, 0, 1); noga(p, 'P', 0.03, 0, -0.12, 0, 0, 1); p.Psk = 0.4; reka(p, 'P', [0.02 + 0.03 * co, -0.12 + 0.05 * co, 0.74 + 0.12 * Math.sin(w)], [0.7, -0.8, -0.2], [-0.3, -0.35, 0.9], [-0.35, -0.9, -0.2], 0.85); reka(p, 'L', [0.34, 0.12 + 0.04 * Math.sin(t * 1.7), 0.62 + 0.03 * Math.sin(t * 2.3)], [0.8, -0.8, -0.2], [-0.12, 1, 0.12], [-0.1, 0, 1], 0.12);
};

/** Zamiana w kamień: ostatni odruch, w którym ciało już zostaje. Cztery odmiany, żeby posągi się nie powtarzały. */
export const kamienieje: Stan = (p, c) => {
  postawa(p, c); const w = gl(0, 0.24, c.czas.kam), k = c.posag, z = c.c2 > 0 ? 1 : -1; p.patrz = 0.5; p.Lbg = p.Pbg = 0.7 * w; p.gz = 0.08 * c.c1; p.pow = 1.25; p.brg = 1; p.brk = 0.9; p.zr = 1;
  if (k === 0) { // zasłania się ramieniem, druga ręka odpycha
    p.my = -0.09 * w; p.mz = -0.07 * w; p.k1x = -0.12 * w; p.k2x = -0.14 * w; p.k2y = -0.24 * w; p.gx = 0.14 * w; p.gy = 0.24 * w; noga(p, 'L', 0.03, 0, 0.15 * w, 0, 0, 1); noga(p, 'P', 0.07, 0, -0.2 * w, 0.15 * w, 0.15 * w, 1); p.Lko = p.Pko = 0.45; p.Psk = 0.5;
    reka(p, 'P', [0.1, 0.62 * w - 0.6 * (1 - w), 0.42], [1, 0.3, 0.1], [-0.88, 0.45, 0.05], [-0.1, 0.05, 1], 0.12); reka(p, 'L', [0.3, -0.2 * w - 0.6 * (1 - w), 0.8], [0.8, -0.7, -0.2], [0.12, 0.85, 0.45], [0, -0.4, 0.9], 0.02);
  } else if (k === 1) { // już ucieka: wykrok, dłonie jeszcze w pędzie, głowa za siebie
    p.my = -0.1 * w; p.mz = 0.05 * w; p.mrx = 0.12 * w; p.k1x = 0.14 * w; p.k2y = 0.38 * z * w; p.gy = -0.6 * z * w; p.sy = -0.35 * z * w; p.gx = -0.08; noga(p, 'L', 0.02, 0, 0.3 * w * z, z < 0 ? 0.75 * w : 0, z < 0 ? 0.7 * w : 0, 1); noga(p, 'P', 0.02, 0, -0.3 * w * z, z > 0 ? 0.75 * w : 0, z > 0 ? 0.7 * w : 0, 1); if (z > 0) p.Psy = 0.05 * w; else p.Lsy = 0.05 * w;
    for (const q of ['L', 'P'] as const) { const r = (q === 'L' ? -1 : 1) * z * w; reka(p, q, [0.2, -0.36 + 0.24 * r, 0.16 + 0.52 * r], [0.6, -0.5, -1], [-0.1, 0.35 + 0.4 * r, 0.9], [-0.9, -0.1, 0.3], 0.15); }
  } else if (k === 2) { // odchylony, obie dłonie przed twarzą
    p.my = -0.13 * w; p.mz = -0.1 * w; p.mrx = -0.06 * w; p.k1x = -0.14 * w; p.k2x = -0.12 * w; p.gx = 0.2 * w; noga(p, 'L', 0.08 * w, 0, 0.1 * w, 0, 0, 1); noga(p, 'P', 0.08 * w, 0, -0.12 * w, 0.2 * w, 0.2 * w, 1); p.Lko = p.Pko = 0.6; p.Lsk = p.Psk = 0.4;
    reka(p, 'L', [0.36, 0.2 * w - 0.5 * (1 - w), 0.6], [1, -0.4, -0.1], [0.12, 0.95, 0.15], [-0.15, -0.1, 1], 0.03); reka(p, 'P', [0.3, -0.12 * w - 0.5 * (1 - w), 0.72], [1, -0.5, -0.1], [0.15, 0.9, 0.35], [-0.05, -0.3, 1], 0.03);
  } else { // dłonie na policzkach, kolana do środka
    p.my = -0.08 * w; p.k1x = 0.1 * w; p.k2x = 0.08 * w; p.sx = 0.05; p.gx = -0.12 * w; const g = c.m.glo, q = c.pkt(0.135, g[1] + 0.02, g[2] + 0.075); p.Lgl = p.Pgl = w; for (const h of ['L', 'P'] as const) reka(p, h, [q[0], mie(-0.6, q[1], w), q[2]], [0.9, -0.8, 0.1], [-0.12, 0.98, 0.1], [-0.95, 0, -0.2], 0.12); noga(p, 'L', -0.01, 0, 0.05 * w, 0, 0, 1); noga(p, 'P', 0, 0, -0.07 * w, 0.12 * w, 0.1 * w, 1); p.Lko = p.Pko = -0.35 * w; p.Lsk = p.Psk = -0.1;
  }
};
