/** Stroje nowych map. Każdy to osobny plik `lud-u-<sylwetka>-<strój>.bin`, więc można go wypalać bez ruszania reszty. */
import { clamp, egg, fbm, limb, noise, plane, ridge, smooth, type Clay, type Mix, type Part, type V3 } from '../clay.ts';
import { N, n } from './_glowy.ts';
import { KB, T, faldy, gauss, kamizelka, kitel, kurtka, mix, naUda, nogi, pas, plamy, rabek, reka, rekawy, spodnica, sutanna, szyja, tulow, type Czesc, type F } from './_ubrania.ts';
import { SYL, kosciCiala, lokiec, nadgarstek } from './_sylwetki.ts';
import type { Lud } from './_wypal.ts';

const gruby = (f: F) => f.id === 'g' || f.id === 'gk', SK: Mix = { slot: 1, col: N, gloss: 0.4 };
/** Zmarszczki grubszej tkaniny ściągniętej w pasie: idą promieniście od miejsca nacisku. */
const marsz = (c: Clay, y0: number, sila: number, zas = 0.09) => c.push(p => { const a = Math.atan2(p[0], p[2]); return Math.hypot(p[0], p[2]) < 0.34 ? sila * gauss(p[1] - y0, zas) * (ridge([Math.cos(a) * 0.5, p[1] * 0.45, Math.sin(a) * 0.5 + 3], 13, 2) - 0.6) : 0; }, 0.012);
/** Przetarcia na wypukłościach: jaśniejsze łokcie, brzegi i barki. */
const przetarte = (c: Clay, f: F, sila = 0.4, jasno = 1.25) => { const rk = reka(f); c.paint(p => { const a = rk(p); return sila * clamp(gauss(a.s - 1, 0.13) * (p[2] < 0 && a.r < 0.12 ? 1 : 0.15) + 0.6 * gauss(p[1] - f.bark[1] - 0.05, 0.025)) * smooth(0.3, 0.62, noise(p[0] * 31, p[1] * 31, p[2] * 31)); }, { col: n(jasno, jasno * 0.98, jasno * 0.94) }); };
/** Kieszeń z patką: wypukły prostokąt i klapka. */
const kieszen = (c: Clay, x0: number, y0: number, w: number, h: number, o: { patka?: number; mieszek?: number } = {}) => c.push(p => { if (p[2] < 0) return 0; const x = p[0] - x0; return (o.mieszek ?? 0.006) * pas(x, -w, w, 0.004) * pas(p[1], y0 - h, y0 + h, 0.004) + 0.005 * pas(x, -w - 0.004, w + 0.004, 0.003) * pas(p[1], y0 + h - (o.patka ?? 0.03) - 0.008 * gauss(x, w * 0.5), y0 + h + 0.004, 0.003); }, 0.014);
const poduszki = (c: Clay, f: F) => c.both((s, x) => c.egg(x([f.bark[0] - 0.012, f.bark[1] + 0.02, -0.006]), [0.062, 0.034, 0.062], { ...T, bone: s > 0 ? 'barkL' : 'barkP', k: 0.03 }));

/** Kurtka mundurowa: zapięta pod szyję, ściągnięta pasem, z kieszeniami na piersi. Pas, guziki, patki i pagony przyszywa gra. */
const mundur = (f: F): Czesc => ({ nazwa: 'mundur', cel: 1900, rob: c => {
  const R = f.rekaR, rk = reka(f), dl = f.biodro[1] - 0.05, tl = gruby(f) ? f.mied + 0.04 : f.kr1; szyja(c, f, 0); tulow(c, f, 0.022, T); poduszki(c, f);
  c.egg([0, dl + 0.055, -0.004], [f.biodra[0] + 0.036, 0.12, f.biodra[2] + 0.036], { ...T, bone: 'miednica', k: 0.05 }); rekawy(c, f, R * 1.42, R * 1.28, R * 1.2, 1.9, T);
  c.push(p => (rk(p).r > 0.08 || rk(p).s < 0.6 ? -0.008 * gauss(p[1] - tl - (gruby(f) ? 0.03 * (1 - p[2] / 0.15) : 0), 0.03) : 0), 0.012); rabek(c, f, dl, 0.003); faldy(c, f, 1.5); marsz(c, tl, 0.017);
  // plisa, mankiety, kieszenie
  c.push(p => (p[2] > 0 ? 0.004 * pas(p[0], -0.012, 0.026, 0.003) : 0), 0.007).push(p => { const a = rk(p); return a.r < 0.11 ? 0.006 * pas(a.s, 1.66, 1.92, 0.012) : 0; }, 0.009);
  for (const s of [1, -1]) kieszen(c, s * f.klatka[0] * 0.52, f.kr2 + 0.055, 0.042, 0.048, { patka: 0.03 }); if (!gruby(f)) for (const s of [1, -1]) kieszen(c, s * f.biodra[0] * 0.62, dl + 0.075, 0.05, 0.045, { patka: 0.03, mieszek: 0.007 });
  przetarte(c, f, 0.35); plamy(c, 0.35); naUda(c, f);
} });

/** Bluza dresowa: śliski ortalion, stójka, karczek w drugim kolorze, zamek niedopięty. */
const dres = (f: F): Czesc => ({ nazwa: 'dres', cel: 2150, rob: c => {
  const R = f.rekaR, rk = reka(f), dl = f.mied - 0.045, M: Mix = { ...T, gloss: 0.38 }; szyja(c, f, 0); tulow(c, f, 0.031, M); rekawy(c, f, R * 1.62, R * 1.56, R * 1.42, 1.93, M); rabek(c, f, dl, 0); faldy(c, f, 1.5);
  c.torus([0, f.szy + 0.002, -0.012], f.szyjaR + 0.022, 0.017, { ...M, bone: 'kreg2', k: 0.02 }, [14, 0, 0]).torus([0, f.szy + 0.024, -0.008], f.szyjaR + 0.017, 0.014, { ...M, bone: 'kreg2', k: 0.012 }, [12, 0, 0]);
  // ortalion marszczy się drobno i ostro
  c.push(p => 0.007 * (ridge([p[0] * 0.8 + p[1] * 0.5, p[1] * 1.3, p[2] * 0.8], 17, 2) - 0.6) * (0.4 + 0.6 * smooth(f.kr2 + 0.1, f.kr1, p[1])), 0.01);
  const V = (p: V3) => smooth(0.004, -0.004, Math.abs(p[0]) - 0.5 * (p[1] - f.szy + 0.085)) * smooth(0, 0.02, p[2]); c.push(p => -0.014 * V(p), 0.016).paint(V, { slot: 8, col: N, gloss: 0.1 });
  const kar = (p: V3) => { const a = Math.abs(p[0]), y = f.kr2 + 0.085 + 0.36 * Math.max(0, a - 0.02) * (p[2] > 0 ? 1 : 0.4); return rk(p).s < 0.1 || rk(p).r > 0.12 ? smooth(y - 0.003, y + 0.003, p[1]) * (a < f.bark[0] - 0.005 ? 1 : 0) * (1 - V(p)) : 0; }; c.push(p => 0.002 * kar(p), 0.004).paint(kar, { slot: 9, col: N, gloss: 0.35 });
  const rib = (p: V3) => 0.0025 * Math.sin(Math.atan2(p[0], p[2]) * 42), S = (p: V3) => { const a = rk(p); return Math.max(a.r < 0.12 ? pas(a.s, 1.8, 2.05, 0.02) : 0, a.r > 0.08 || a.s < 0.7 ? smooth(dl + 0.05, dl + 0.042, p[1]) : 0); }; c.push(p => S(p) * (-0.009 + rib(p)), 0.013).paint(S, { slot: 9, col: n(0.92), gloss: 0.12 });
  c.push(p => (p[2] > 0 && p[1] < f.szy - 0.08 ? 0.004 * pas(p[0], -0.012, 0.012, 0.003) : 0), 0.006); for (const s of [1, -1]) c.push(p => (p[2] > 0 ? -0.006 * gauss((p[0] * s - f.klatka[0] * 0.62) + 0.35 * (p[1] - f.mied - 0.09), 0.005) * pas(p[1], f.mied + 0.03, f.mied + 0.15, 0.01) : 0), 0.008);
  plamy(c, 0.3); naUda(c, f);
} });

/** Kamizelka odblaskowa narzucona na roboczą bluzę: sztywna, odstaje od ciała. */
const odblask = (f: F): Czesc => ({ nazwa: 'odblask', cel: 2100, rob: c => {
  const R = f.rekaR, rk = reka(f), dl = f.mied - 0.075, yb = f.kr2 + 0.03; szyja(c, f, 0); tulow(c, f, 0.02, KB); rekawy(c, f, R * 1.5, R * 1.42, R * 1.3, 1.92, KB); faldy(c, f, 1.25);
  c.torus([0, f.szy + 0.004, -0.012], f.szyjaR + 0.02, 0.02, { ...KB, bone: 'kreg2', k: 0.018 }, [16, 0, 0]);
  const V = (p: V3) => (p[2] > -0.005 ? smooth(0.004, -0.004, Math.abs(p[0]) - 0.52 * (p[1] - yb)) : 0), W = (p: V3) => { const a = rk(p), otw = Math.hypot((Math.abs(p[0]) - f.bark[0] - 0.03) / 0.062, (p[1] - f.bark[1] + 0.03) / 0.115); return smooth(1, 1.07, otw) * (Math.abs(p[0]) < f.bark[0] + 0.004 || p[1] < f.bark[1] - 0.12 ? 1 : 0) * (1 - V(p)) * smooth(f.szy - 0.004, f.szy - 0.014, p[1] - 0.12 * Math.abs(p[0])) * (a.s > 0.35 && a.r < 0.1 && Math.abs(p[0]) > f.klatka[0] + 0.035 ? 0 : 1); };
  c.push(p => (0.013 + 0.012 * smooth(f.kr1 + 0.06, dl, p[1])) * W(p), 0.028).paint(W, { slot: 3, col: N, gloss: 0.3 }); c.cut(p => (rk(p).r < 0.075 && rk(p).s > 0.75 ? 0.05 : p[1] - dl - 0.008 * Math.sin(Math.atan2(p[0], p[2]) * 4)), { ...T, col: n(0.25), k: 0.005 });
  c.push(p => W(p) * 0.006 * (ridge([p[0] * 0.7, p[1] * 0.5, p[2] * 0.7], 11, 2) - 0.6), 0.008).push(p => (p[2] > 0 && p[1] < yb ? -0.005 * gauss(p[0] - 0.006, 0.0045) : 0), 0.007);
  c.push(p => { const a = rk(p); return a.r < 0.11 ? -0.006 * pas(a.s, 1.8, 2.05, 0.015) : 0; }, 0.009).paint(p => (rk(p).r < 0.11 ? pas(rk(p).s, 1.8, 2.05, 0.015) : 0), { col: n(0.72) });
  plamy(c, 0.6); c.paint(p => 0.55 * smooth(0.52, 0.72, fbm(p, 9, 3) * 0.5 + 0.5) * W(p), { col: n(0.62, 0.55, 0.46) }); naUda(c, f, f.mied);
} });

/** Rozciągnięta koszulka z krótkim rękawem. */
const plazowy = (f: F): Czesc => ({ nazwa: 'plazowy', cel: 1950, rob: c => {
  const R = f.rekaR, rk = reka(f), dl = f.mied - 0.095; szyja(c, f, 0.02); tulow(c, f, 0.016, T); rekawy(c, f, R * 1.62, R * 1.7, R, 0.66, T); c.both((s, x) => { const B = lokiec(f), C = nadgarstek(f); c.limb(x(mix(B, C, 0.86)), x(mix(B, C, 1.05)), R * 0.64, 0.028, { ...SK, bone: s > 0 ? 'przedL' : 'przedP', k: 0.02 }); }); rabek(c, f, dl, 0.009); faldy(c, f, 1.15);
  c.push(p => (p[1] < f.kr1 && (rk(p).r > 0.08 || rk(p).s < 0.7) ? 0.016 * smooth(f.kr1, dl, p[1]) * (0.75 + 0.5 * Math.sin(Math.atan2(p[0], p[2]) * 6 + 1)) : 0), 0.022);
  const D = (p: V3) => smooth(0.004, -0.004, Math.hypot(p[0], (p[1] - f.szy - 0.016) * 1.05, (p[2] - 0.02) * 0.55) - f.szyjaR - 0.022) * smooth(-0.06, -0.02, p[2]); c.push(p => -0.008 * D(p), 0.01).paint(D, SK);
  const kol = (p: V3) => pas(Math.hypot(p[0], (p[1] - f.szy - 0.016) * 1.05, (p[2] - 0.02) * 0.55) - f.szyjaR - 0.022, 0, 0.016, 0.003) * smooth(f.szy - 0.12, f.szy - 0.1, p[1]); c.push(p => 0.005 * kol(p), 0.007).paint(kol, { col: n(0.8) });
  c.push(p => { const a = rk(p); return a.r < 0.13 ? 0.003 * pas(a.s, 0.6, 0.68, 0.01) : 0; }, 0.005); c.paint(p => 0.35 * smooth(0.45, 0.65, noise(p[0] * 9, p[1] * 9, p[2] * 9)) * gauss(p[1] - f.kr2 - 0.06, 0.09) * (p[2] < 0 ? 1 : 0.6), { col: n(0.72, 0.7, 0.68) }); plamy(c, 0.35); naUda(c, f);
} });
/** Gołe nogi z kolanami i łydkami. Skarpety naciąga gra. */
function goleNogi(c: Clay, f: F, od: number) { c.both((s, x) => { const q = s > 0 ? 'L' : 'P', X = f.biodro[0], r = f.nogaR * 0.84; c.limb(x([X, od, 0]), x([X, f.kol, 0.008]), r, r * 0.68, { ...SK, bone: [`udo${q}`, `lydka${q}`], k: 0.01 }).limb(x([X, f.kol, 0.008]), x([X, f.kos, -0.012]), r * 0.66, Math.max(r * 0.42, 0.031), { ...SK, bone: `lydka${q}`, k: 0.02 }).egg(x([X * 1.02, f.kol - 0.115, -0.016]), [r * 0.62, 0.105, r * 0.72], { ...SK, bone: `lydka${q}`, k: 0.03 }).egg(x([X, f.kol + 0.008, 0.03]), [r * 0.42, 0.032, r * 0.36], { ...SK, col: n(1.02, 0.93, 0.9), bone: `lydka${q}`, k: 0.02 }); }); c.paint(p => 0.25 * smooth(0.5, 0.7, noise(p[0] * 40, p[1] * 40, p[2] * 40)), { col: n(0.88, 0.76, 0.7) }); }
/** Spodenki do kolan, gołe łydki i skarpety podciągnięte do połowy łydki. */
const spodenki = (f: F): Czesc => ({ nazwa: 'plazowy-dol', cel: 1300, res: 0.0125, rab: f.kol + 0.045, rob: c => {
  const m: Mix = { slot: 4, col: N, gloss: 0.16 }, X = f.biodro[0], r = f.nogaR, B = f.biodra, dl = f.kol + 0.045; c.egg([0, f.mied - 0.012, -0.006], [B[0] - 0.002, 0.105, B[2] - 0.001], { ...m, bone: 'miednica' });
  c.both((s, x) => { const q = s > 0 ? 'L' : 'P'; c.egg(x([B[0] * 0.48, f.mied - 0.045, -B[2] * 0.5]), [B[0] * 0.5, 0.095, B[2] * 0.6], { ...m, bone: 'miednica', k: 0.05 }).limb(x([X, f.biodro[1] - 0.03, 0]), x([X * 1.06, dl - 0.02, 0.006]), r * 1.08, r * 1.2, { ...m, bone: `udo${q}`, k: 0.05 }); });
  c.cut(p => (p[1] - dl - 0.007 * Math.sin(p[2] * 30 + p[0] * 26)), { ...m, col: n(0.25), k: 0.005 }); c.push(p => 0.008 * (ridge([p[0], p[1] * 0.6, p[2]], 11, 2) - 0.6), 0.01).push(p => (p[1] < dl + 0.03 ? 0.004 : 0), 0.006).paint(p => pas(p[1], dl + 0.022, dl + 0.028, 0.002), { col: n(0.7) }); plamy(c, 0.35);
  goleNogi(c, f, dl + 0.05);
} });

/** Długa suknia wierzchnia z otwartym przodem: maska materiału na wierzchu i brzeg rozcięcia. */
const kontusz = (f: F): Czesc => ({ nazwa: 'kontusz', cel: 2700, rab: 0.27, rob: c => {
  const R = f.rekaR, rk = reka(f), tl = gruby(f) ? f.mied + 0.045 : f.kr1 - 0.005, dol = 0.27, Z: Mix = { slot: 9, col: N, gloss: 0.32 }; szyja(c, f, 0); tulow(c, f, 0.012, Z); spodnica(c, f, { dol, gora: tl + 0.03, r0: f.biodra[0] + 0.026, r1: f.biodra[0] + (gruby(f) ? 0.09 : 0.105), sp: gruby(f) ? 0.98 : 0.88, fala: 0.016, ile: 8, gr: 0.04 }, Z); rekawy(c, f, R * 1.24, R * 1.16, R * 1.02, 1.93, Z);
  // żupan: rękaw zwężony z klinem na dłoń, drobne fałdki na łokciu
  faldy(c, f, 0.9); c.paint(p => { const q = rk(p); return q.r < R * 1.9 && q.s > 0.3 ? smooth(1.93, 1.9, q.s) : 0; }, Z); const brz = (y: number) => (y > tl ? 0.034 + 0.3 * smooth(tl, f.szy, y) * (y - tl) : 0.034 + 0.16 * (tl - y));
  const W = (p: V3) => { const a = rk(p), x = Math.abs(p[0]), wr = a.r < R * 1.62 && a.s > 0.24 && x > f.klatka[0] + 0.012 && p[1] > f.kr1; return (p[2] > 0.02 ? smooth(-0.004, 0.004, x - brz(p[1])) : 1) * (wr ? smooth(0.34, 0.31, a.s) : 1) * (a.s > 0.75 && a.r < 0.09 ? 0 : 1) * smooth(f.szy + 0.012, f.szy + 0.002, p[1] - 0.1 * Math.max(0, -p[2])); };
  c.push(p => 0.014 * W(p), 0.018).paint(W, { slot: 3, col: N, gloss: 0.16 }); marsz(c, tl, 0.012, 0.1);
  // wyloty: rozcięte rękawy odrzucone na plecy, wsunięte za pas
  c.both((s, x) => { const b = s > 0 ? 'barkL' : 'barkP', z1 = -f.klatka[2] - 0.045; const pts: V3[] = [[f.bark[0] + 0.0, f.bark[1] + 0.01, -0.05], [f.bark[0] - 0.03, f.bark[1] - 0.075, z1 - 0.012], [f.klatka[0] * 0.55, f.kr2 - 0.02, z1 - 0.012], [f.klatka[0] * 0.4, tl + 0.02, -f.talia[2] - 0.05], [f.klatka[0] * 0.5, tl - 0.13, -f.biodra[2] - 0.09], [f.klatka[0] * 0.56, tl - 0.31, -f.biodra[2] - 0.135]]; const bn = [b, 'kreg2', 'kreg2', 'kreg1', 'fTyl', 'fTyl'], rr = [0.052, 0.054, 0.048, 0.034, 0.06, 0.074]; for (let i = 0; i < 5; i++) c.form(p => { const a = x(pts[i]), e = x(pts[i + 1]), d: V3 = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], t = clamp(((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)), r = rr[i] + (rr[i + 1] - rr[i]) * t; return (Math.hypot((p[0] - a[0] - d[0] * t) / 1, (p[1] - a[1] - d[1] * t), (p[2] - a[2] - d[2] * t) / 0.3) - r) * 0.34; }, x(mix(pts[i], pts[i + 1], 0.5)), 0.17, { slot: 3, col: N, gloss: 0.16, bone: [bn[i], bn[i + 1]], k: 0.014 }); });
  // podszewka w rozcięciu wylotów i zmarszczki pod pasem
  const osW = (y: number) => (y > f.kr2 ? f.klatka[0] * 0.55 + (f.bark[0] - f.klatka[0] * 0.55) * clamp((y - f.kr2 + 0.02) / 0.2) : y > tl ? f.klatka[0] * (0.4 + 0.15 * clamp((y - tl) / (f.kr2 - tl))) : f.klatka[0] * (0.42 + 0.14 * clamp((tl - y) / 0.31))); c.paint(p => (p[2] < -f.talia[2] - 0.03 && p[1] > tl - 0.3 && p[1] < f.kr2 + 0.09 ? smooth(0.017, 0.011, Math.abs(Math.abs(p[0]) - osW(p[1]))) : 0), { slot: 9, col: n(0.8), gloss: 0.3 });
  c.push(p => (p[2] < -0.06 ? 0.006 * (ridge([p[0] * 1.6, p[1] * 0.35, 1], 13, 2) - 0.6) - 0.006 * gauss(Math.abs(p[0]) - osW(p[1]), 0.01) * (p[1] > tl - 0.3 && p[1] < f.kr2 + 0.09 && p[2] < -f.talia[2] - 0.03 ? 1 : 0) : 0), 0.009);
  nogi(c, f, 0.42); c.push(p => (p[1] < 0.36 && Math.hypot(Math.abs(p[0]) - f.biodro[0], p[2]) < 0.075 ? 0.012 * smooth(0.36, 0.34, p[1]) + 0.004 * smooth(0.2, 0.12, p[1]) * (ridge([p[0], p[1] * 3, p[2]], 10, 2) - 0.4) : 0), 0.016).paint(p => (Math.hypot(Math.abs(p[0]) - f.biodro[0], p[2]) < 0.075 ? smooth(0.36, 0.352, p[1]) : 0), { slot: 6, col: N, gloss: 0.5 }); plamy(c, 0.35);
} });

/** Frotowy szlafrok do kolan z szalowym kołnierzem; pod nim gołe łydki. */
const szlafrok = (f: F): Czesc => ({ nazwa: 'szlafrok', cel: 2700, rab: f.kol - 0.045, rob: c => {
  const R = f.rekaR, rk = reka(f), tl = gruby(f) ? f.mied + 0.05 : f.kr1 - 0.005, dol = f.kol - 0.045; szyja(c, f, 0.02); tulow(c, f, 0.028, T); spodnica(c, f, { dol, gora: tl + 0.03, r0: f.biodra[0] + 0.036, r1: f.biodra[0] + (gruby(f) ? 0.075 : 0.095), sp: gruby(f) ? 1 : 0.92, fala: 0.012, ile: 6, gr: 0.042 }, T); rekawy(c, f, R * 1.62, R * 1.72, R * 1.78, 1.78, T); faldy(c, f, 1.25); marsz(c, tl, 0.013, 0.1);
  // głębokie rozcięcie: prawa poła pod lewą
  const yb = tl + 0.05, srod = (y: number) => 0.012 - 0.03 * smooth(f.szy, yb, y), V = (p: V3) => smooth(0.004, -0.004, Math.abs(p[0] - srod(p[1])) - 0.31 * (p[1] - yb)) * smooth(-0.01, 0.015, p[2]) * (p[1] > yb ? 1 : 0); c.push(p => -0.02 * V(p), 0.024).paint(V, { ...SK, gloss: 0.42 });
  const kl = (p: V3) => { const y = p[1], a = p[2] > -0.01 ? Math.abs(p[0] - srod(y)) - 0.31 * (y - yb) : Math.hypot(p[0], p[2] + 0.012) - f.szyjaR - 0.012, w = p[2] > -0.01 ? 0.05 * smooth(yb - 0.05, yb + 0.1, y) + 0.006 : 0.05; return pas(a, 0, w, 0.004) * smooth(yb - 0.06, yb - 0.02, y) * (p[2] > -0.01 ? 1 : smooth(f.szy - 0.09, f.szy - 0.07, y)) * (rk(p).s < 0.12 || rk(p).r > 0.12 ? 1 : 0); }; c.push(p => 0.012 * kl(p), 0.016).paint(kl, { slot: 9, col: N, gloss: 0.08 });
  c.push(p => { const a = rk(p); return a.r < 0.14 ? 0.011 * pas(a.s, 1.56, 1.78, 0.015) : 0; }, 0.014).paint(p => { const a = rk(p); return a.r < 0.14 ? pas(a.s, 1.56, 1.78, 0.008) : 0; }, { slot: 9, col: N, gloss: 0.08 });
  c.push(p => (p[2] > 0 && p[1] < yb ? 0.007 * smooth(-0.004, 0.004, p[0] + 0.055 - 0.04 * smooth(tl, dol, p[1])) * smooth(0.12, 0.05, p[0]) : 0), 0.01); for (const s of [1, -1]) kieszen(c, s * (f.biodra[0] * 0.66), tl - 0.17, 0.052, 0.058, { patka: 0.018, mieszek: 0.008 });
  // frota: drobne pętelki i zbite kosmyki
  c.push(p => (V(p) > 0.5 || p[1] < dol + 0.002 ? 0 : 0.0032 * (noise(p[0] * 95, p[1] * 95, p[2] * 95) - 0.5) + 0.003 * (noise(p[0] * 40, p[1] * 40, p[2] * 40) - 0.5)), 0.005); c.paint(p => (V(p) > 0.5 ? 0 : 0.5 * smooth(0.5, 0.75, noise(p[0] * 60, p[1] * 60, p[2] * 60))), { col: n(0.82) }); plamy(c, 0.45); goleNogi(c, f, dol + 0.12);
} });

/** Szata wróżki: rękawy jak dzwony, szal z frędzlami, dół zamiatający podłogę. */
const szata = (f: F): Czesc => ({ nazwa: 'szata', cel: 2550, rab: 0.045, rob: c => {
  const R = f.rekaR, tl = f.kr1 + 0.01; szyja(c, f); tulow(c, f, 0.014, T); spodnica(c, f, { dol: 0.045, gora: tl + 0.01, r0: f.biodra[0] + 0.02, r1: f.biodra[0] + 0.17, sp: 0.92, fala: 0.024, ile: 8, wyp: 1.2, gr: 0.05 }, T); rekawy(c, f, R * 1.42, R * 1.75, R * 2.9, 1.86, T); faldy(c, f, 1.1);
  c.both((s, x) => { const C = nadgarstek(f), B = lokiec(f); const d: V3 = [(C[0] - B[0]) * s, C[1] - B[1], C[2] - B[2]], kon = x(mix(B, C, 0.98)), pl = plane(kon, d); c.cut(p => Math.max(-pl(p), Math.hypot(p[0] - kon[0], p[1] - kon[1], p[2] - kon[2]) - 0.17), { slot: 9, col: n(0.7), gloss: 0.2, k: 0.004 }).cut(limb(x(mix(B, C, 0.5)), x(mix(B, C, 1.05)), 0.02, R * 2.55), { slot: 9, col: n(0.7), gloss: 0.2, k: 0.004 }); c.limb(x(mix(B, C, 0.2)), x(C), R * 0.84, R * 0.66, { ...SK, bone: s > 0 ? 'przedL' : 'przedP', k: 0.003 }); });
  const D = (p: V3) => smooth(0.004, -0.004, Math.abs(p[0]) - 0.4 * (p[1] - f.kr2 - 0.05)) * smooth(-0.01, 0.015, p[2]); c.push(p => -0.012 * D(p), 0.014).paint(D, { ...SK, gloss: 0.42 });
  const sz = (p: V3) => { const a = Math.abs(p[0]), y = f.szy - 0.03 - 0.34 * a - (p[2] > 0 ? 0.1 * gauss(a, 0.1) : 0.2 * gauss(a, 0.13)); return smooth(y - 0.112, y - 0.104, p[1]) * smooth(f.szy + 0.004, f.szy - 0.018, p[1] - 0.004) * (a < f.bark[0] + 0.075 ? 1 : 0) * (1 - D(p)); };
  c.push(p => sz(p) * (0.014 + 0.007 * (ridge([p[0] * 2, p[1] * 0.8 + Math.abs(p[0]), p[2]], 15, 2) - 0.5)), 0.02).paint(sz, { slot: 9, col: N, gloss: 0.3 }); c.paint(p => (p[1] < 0.2 ? 0.6 * smooth(0.2, 0.03, p[1]) : 0), { col: n(0.62, 0.57, 0.5) }); nogi(c, f, 0.4); plamy(c, 0.3);
} });

const STAL: Mix = { slot: 3, col: N, gloss: 0.74 }, STALE = 0.006;
/** Zbroja z wtryskarki: napierśnik, naramienniki, naręczaki i fartuch na przeszywanicy. Każda blacha trzyma się jednej kości. */
const zbroja = (f: F): Czesc => ({ nazwa: 'zbroja', cel: 2100, res: 0.0125, rob: c => {
  const R = f.rekaR, rk = reka(f), dl = f.mied - 0.1, B = lokiec(f), C = nadgarstek(f), P: Mix = { slot: 9, col: N, gloss: 0.12 }; szyja(c, f, 0); tulow(c, f, 0.016, P); rekawy(c, f, R * 1.36, R * 1.24, R * 1.1, 1.93, P); rabek(c, f, dl, 0.004);
  // przeszywanica: pionowe pikowanie
  c.push(p => { const a = rk(p), t = Math.atan2(p[0], p[2]); return a.r < 0.09 && a.s > 0.2 ? -0.004 * Math.exp(-((((a.s * 7) % 1) - 0.5) ** 2) * 60) : -0.004 * Math.exp(-((((t * 5.1 + 40) % 1) - 0.5) ** 2) * 60); }, 0.006); plamy(c, 0.55); naUda(c, f);
  c.torus([0, f.szy + 0.012, -0.006], f.szyjaR + 0.02, 0.022, { ...STAL, bone: 'kreg2', k: STALE }, [12, 0, 0]);
  // napierśnik z ością, plecy odkryte: tylko pasy
  const srP: V3 = [0, f.kr2 + 0.055, 0.004], kula = egg(srP, [f.klatka[0] + 0.04, f.klatka[1] + 0.02, f.klatka[2] + 0.066]); c.form(p => { const x = Math.abs(p[0]), y = p[1]; return Math.max(kula(p) - 0.014 * gauss(x, 0.022), -p[2] - 0.014, y - (f.szy - 0.058 + 0.16 * x), f.kr1 + 0.022 - y, 0.074 - Math.hypot(x - f.bark[0] - 0.028, (y - f.bark[1] + 0.03) * 0.8)); }, [0, f.kr2 + 0.03, 0.05], 0.27, { ...STAL, bone: 'kreg2', k: 0.002 });
  c.push(p => (p[2] > 0.03 ? 0.005 * (pas(p[1], f.szy - 0.082 + 0.16 * Math.abs(p[0]), f.szy - 0.056 + 0.16 * Math.abs(p[0]), 0.004) + pas(p[1], f.kr1 + 0.02, f.kr1 + 0.036, 0.004)) : 0), 0.008);
  // fartuch z trzech folg
  for (let i = 0; i < 3; i++) { const y = f.kr1 - 0.004 - i * 0.04, r = 0.006 * i; c.form(p => Math.max((Math.hypot(p[0] / (f.biodra[0] + 0.034 + r), (p[2] - 0.004) / (f.biodra[2] + 0.044 + r)) - 1) * 0.13 - 0.004 * smooth(y + 0.02, y - 0.02, p[1]), Math.abs(p[1] - y) - 0.024, -p[2] - 0.02), [0, y, 0.05], 0.24, { ...STAL, bone: i < 1 ? 'kreg1' : 'miednica', k: 0.002 }); }
  c.both((s, x) => {
    const q = s > 0 ? 'L' : 'P', bk = f.bark, d: V3 = [(B[0] - bk[0]) * s / f.ram, (B[1] - bk[1]) / f.ram, 0]; for (let i = 2; i >= 0; i--) { const o = x([bk[0] + 0.006 + i * 0.021, bk[1] + 0.01 - i * 0.03, -0.004]), e = egg(o, [0.08 - i * 0.008, 0.064 - i * 0.004, 0.09 - i * 0.007], [0, 0, 38 * s]); c.form(p => Math.max(e(p), (p[0] - o[0]) * d[0] + (p[1] - o[1]) * d[1] - 0.03), o, 0.1, { ...STAL, bone: i ? `ramie${q}` : `bark${q}`, k: 0.002 }); }
    c.egg(x([B[0] + 0.006, B[1] + 0.002, B[2] - 0.018]), [0.058, 0.05, 0.052], { ...STAL, bone: `przed${q}`, k: 0.003 }).egg(x([B[0] + 0.034, B[1] + 0.02, B[2] - 0.008]), [0.013, 0.05, 0.05], { ...STAL, bone: `przed${q}`, k: 0.012 }, [0, 0, 38 * s]);
    c.limb(x(mix(B, C, 0.26)), x(mix(B, C, 0.8)), R * 1.36, R * 1.2, { ...STAL, bone: `przed${q}`, k: 0.002 }).limb(x(mix(B, C, 0.8)), x(mix(B, C, 0.84)), R * 1.38, R * 1.44, { ...STAL, bone: `przed${q}`, k: 0.004 });
    // nabiodrki na paskach
    const X = f.biodro[0] + 0.03, y0 = f.mied - 0.135; c.form(p => { const w = x(p), z0 = f.biodra[2] + 0.03 - 2.6 * (w[0] - X) ** 2 + 0.05 * (y0 - w[1]); return Math.max(w[2] - z0, z0 - 0.04 - w[2], Math.abs(w[0] - X) - 0.06 + 0.02 * smooth(y0, y0 - 0.07, w[1]), Math.abs(w[1] - y0) - 0.072) * 0.85; }, x([X, y0, f.biodra[2] + 0.01]), 0.12, { ...STAL, bone: `udo${q}`, k: 0.002 });
  });
  // tam, gdzie farba odprysła, widać mleczny plastik; na brzegach zostały nadlewki z formy
  c.paint(p => smooth(0.7, 0.76, noise(p[0] * 38, p[1] * 38, p[2] * 38)) * (rk(p).s > 0.6 || p[2] > 0.06 ? 1 : 0) * smooth(0.45, 0.6, noise(p[0] * 9 + 4, p[1] * 9, p[2] * 9)) * 0.85, { col: n(1.28, 1.26, 1.2), gloss: 0.3 });
  const M = (p: V3) => smooth(0.35, 0.6, noise(p[0] * 24, p[1] * 24, p[2] * 24)); c.paint(p => 0.3 * M(p), { col: n(0.74) });
} });
/** Nogawice ze zbroi: nakolanniki i nagolennice z tyłu otwarte. */
const zbrojaDol = (f: F): Czesc => ({ nazwa: 'zbroja-dol', cel: 1150, res: 0.0125, rob: c => {
  const m: Mix = { slot: 4, col: N, gloss: 0.12 }, X = f.biodro[0], r = f.nogaR, B = f.biodra; c.egg([0, f.mied - 0.012, -0.006], [B[0] - 0.004, 0.105, B[2] - 0.003], { ...m, bone: 'miednica' });
  c.both((s, x) => { const q = s > 0 ? 'L' : 'P'; c.egg(x([B[0] * 0.48, f.mied - 0.045, -B[2] * 0.5]), [B[0] * 0.5, 0.095, B[2] * 0.6], { ...m, bone: 'miednica', k: 0.05 }).limb(x([X, f.biodro[1] - 0.03, 0]), x([X, f.kol, 0.006]), r * 1.0, r * 0.76, { ...m, bone: [`udo${q}`, `lydka${q}`], k: 0.05 }).limb(x([X, f.kol, 0.006]), x([X, 0.075, -0.008]), r * 0.76, r * 0.62, { ...m, bone: `lydka${q}`, k: 0.03 }); });
  c.push(p => 0.005 * (ridge([p[0], p[1] * 1.4, p[2]], 12, 2) - 0.6), 0.008); plamy(c, 0.5); c.cut(plane([0, 0.05, 0], [0, 1, 0]), { ...m, col: n(0.3), k: 0.004 });
  c.both((s, x) => { const q = s > 0 ? 'L' : 'P', lus = (a: V3, b: V3, ra: number, rb: number) => (p: V3) => { const d = limb(a, b, ra, rb)(p); return Math.max(d, -(p[2] + 0.008), p[1] - Math.max(a[1], b[1]), Math.min(a[1], b[1]) - p[1]); };
    c.form(lus(x([X, f.kol + 0.24, 0.004]), x([X, f.kol + 0.075, 0.008]), r * 1.2, r * 1.02), x([X, f.kol + 0.16, 0]), 0.16, { ...STAL, bone: `udo${q}`, k: 0.002 }).form(lus(x([X, f.kol - 0.075, 0.006]), x([X, 0.11, -0.004]), r * 0.96, r * 0.84), x([X, 0.28, 0]), 0.22, { ...STAL, bone: `lydka${q}`, k: 0.002 });
    c.egg(x([X, f.kol + 0.004, 0.026]), [r * 0.82, 0.062, r * 0.78], { ...STAL, bone: `lydka${q}`, k: 0.003 }).egg(x([X + r * 0.72, f.kol + 0.002, 0.012]), [0.011, 0.045, 0.045], { ...STAL, bone: `lydka${q}`, k: 0.01 }); });
  c.push(p => (p[2] > 0.03 ? 0.006 * gauss(Math.abs(p[0]) - X, 0.012) * smooth(f.kol + 0.26, f.kol + 0.2, p[1]) : 0), 0.008);
} });

/** Skórzana kurtka, która już się nie dopina: pogięta w łokciach, wytarta na brzegach. */
const skora = (f: F): Czesc => ({ nazwa: 'skora', cel: 2100, rob: c => {
  const R = f.rekaR, rk = reka(f), dl = f.mied - 0.055, L: Mix = { ...T, gloss: 0.62 }; szyja(c, f, 0); tulow(c, f, 0.012, KB); rekawy(c, f, R * 1.46, R * 1.4, R * 1.26, 1.92, L); poduszki(c, f); faldy(c, f, 0.9);
  const otw = (y: number) => (gruby(f) ? 0.055 + 0.05 * gauss(y - f.kr1 - 0.02, 0.14) + 0.1 * Math.max(0, y - f.kr2 - 0.02) : 0.045 + 0.11 * Math.max(0, y - f.kr2)), W = (p: V3) => { const a = rk(p); return a.r < R * 2.1 && a.s > 0.2 ? 1 : (p[2] > 0.0 ? smooth(-0.004, 0.004, Math.abs(p[0]) - otw(p[1])) : 1) * smooth(f.szy + 0.012, f.szy, p[1]); }, tors = (p: V3) => { const a = rk(p); return Math.max(smooth(R * 1.76, R * 2.1, a.r), smooth(0.34, 0.12, a.s)); };
  c.push(p => (0.018 + 0.006 * (p[2] > 0 ? gauss(Math.abs(p[0]) - otw(p[1]) - 0.012, 0.014) : 0)) * W(p) * tors(p), 0.026).paint(W, { slot: 3, col: N, gloss: 0.62 });
  c.cut(p => (rk(p).r < R * 2 && rk(p).s > 0.75 ? 0.05 : p[1] - dl + (W(p) > 0.5 ? 0 : 0.045)), { ...T, col: n(0.25), k: 0.005 });
  // skóra łamie się w kilka grubych, ostrych fałd
  c.push(p => { const a = rk(p), lok = a.r < 0.12 ? gauss(a.s - 1.02, 0.24) + 0.5 * gauss(a.s - 1.75, 0.16) : 0; return (gruby(f) ? 0.012 : 0.0085) * lok * (ridge([p[0] * 0.5 + p[1] * 1.2, p[1] * 1.1 - p[0] * 0.6, p[2] * 0.6], 15, 2) - 0.62) + W(p) * 0.007 * (ridge([p[0] * 0.9, p[1] * 1.1, p[2] * 0.9], 7, 3) - 0.6); }, 0.014);
  c.push(p => W(p) * tors(p) * (-0.012 * smooth(dl + 0.06, dl + 0.048, p[1]) + 0.0022 * Math.sin(Math.atan2(p[0], p[2]) * 44) * smooth(dl + 0.056, dl + 0.046, p[1])), 0.016).paint(p => W(p) * tors(p) * smooth(dl + 0.056, dl + 0.05, p[1]), { slot: 9, col: N, gloss: 0.1 });
  c.push(p => (tors(p) > 0.5 ? -0.006 * gauss(p[1] - f.kr2 - 0.1 - 0.25 * Math.abs(p[0]) * (p[2] > 0 ? 1 : 0), 0.004) * W(p) : 0), 0.008); for (const s of [1, -1]) c.push(p => (p[2] > 0 ? 0.007 * pas((p[0] * s - f.klatka[0] * 0.66) + 0.45 * (p[1] - f.kr1 - 0.02), -0.012, 0.012, 0.004) * pas(p[1], f.kr1 - 0.05, f.kr1 + 0.08, 0.006) : 0), 0.009);
  c.paint(p => W(p) * 0.75 * clamp(gauss(rk(p).s - 1, 0.12) * (rk(p).r < 0.12 && p[2] < 0.01 ? 1 : 0) + 0.4 * gauss(p[1] - f.bark[1] - 0.055, 0.02) + (p[2] > 0 ? gauss(Math.abs(p[0]) - otw(p[1]) - 0.004, 0.008) : 0) * 0.8 + 0.5 * smooth(0.66, 0.8, ridge(p, 13, 3))) * smooth(0.28, 0.6, noise(p[0] * 34, p[1] * 34, p[2] * 34)), { col: n(1.27, 1.2, 1.08), gloss: 0.4 }); plamy(c, 0.35); naUda(c, f);
} });

/** Podomka z zapaską na szelkach. Brzegi zapaski, szelki, pasek i kieszeń doszywa gra. */
const fartuch = (f: F): Czesc => ({ nazwa: 'fartuch', cel: 2350, rab: f.kol - 0.03, rob: c => {
  const R = f.rekaR, rk = reka(f), tl = f.kr1 + (gruby(f) ? 0.02 : -0.01), dol = f.kol - 0.03, yb = f.kr2 + 0.1; szyja(c, f); tulow(c, f, 0.012, T); spodnica(c, f, { dol, gora: tl + 0.01, r0: f.biodra[0] + 0.014, r1: f.biodra[0] + (gruby(f) ? 0.1 : 0.128), sp: 0.92, fala: 0.015, ile: 8, gr: 0.038 }, T); rekawy(c, f, R * 1.44, R * 1.34, R * 1.36, 1.28, T); faldy(c, f, 0.9);
  c.push(p => { const a = rk(p); return a.r < 0.11 ? 0.007 * pas(a.s, 1.15, 1.28, 0.02) : 0; }, 0.01);
  const V = (p: V3) => smooth(0.004, -0.004, Math.abs(p[0]) - 0.36 * (p[1] - yb)) * smooth(-0.01, 0.015, p[2]); c.push(p => -0.012 * V(p), 0.014).paint(V, { ...SK, gloss: 0.42 });
  const A = (p: V3) => (p[2] > 0.01 && !(rk(p).r < 0.09 && rk(p).s > 0.55) ? smooth(0.003, -0.003, Math.abs(p[0]) - (p[1] > tl ? f.klatka[0] * (0.74 - 0.2 * clamp((p[1] - tl) / 0.2)) : f.klatka[0] * 0.92 + 0.12 * (tl - p[1]))) * pas(p[1], dol + 0.05, f.kr2 + 0.075, 0.003) : 0);
  c.push(p => A(p) * (0.007 + 0.004 * smooth(tl, dol, p[1]) * Math.sin(p[0] * 46 + p[1] * 4)), 0.012).paint(A, { slot: 9, col: N, gloss: 0.12 }); marsz(c, tl, 0.01, 0.07);
  c.paint(p => A(p) * 0.75 * smooth(0.5, 0.72, noise(p[0] * 14 + 3, p[1] * 14, 3)) * smooth(f.kr2 + 0.06, f.kr1, p[1]), { col: n(0.7, 0.58, 0.44) }); nogi(c, f); plamy(c, 0.4);
} });

const osobno = (f: F, list: Czesc[]): Lud[] => { const m = new Map<string, Czesc[]>(); for (const q of list) { const k = q.nazwa.split('-')[0]; m.set(k, [...(m.get(k) ?? []), q]); } return [...m].map(([id, cz]) => ({ s: { id: `lud-u-${f.id}-${id}`, bones: kosciCiala(f), parts: cz.map((q): Part => ({ name: q.nazwa, res: q.res ?? 0.0135, clay: q.rob })) }, cel: Object.fromEntries(cz.map(q => [q.nazwa, q.cel])), gesto: (_x, y, z) => (cz.some(q => q.rab && Math.abs(y - q.rab) < 0.03) ? 2.6 : y > f.kr2 + 0.05 && z > 0 ? 1.5 : 1) })); };

/** Lewe obuwie na gołą stopę albo skarpetę. Kostka w zerze, podeszwa w y = -0.088. */
const letnie = (id: 'sandaly' | 'klapki'): Lud => ({ cel: { [id]: 380 }, s: { id: `lud-b-${id}`, bones: [{ name: 'stopaL', at: [0, 0, 0] }, { name: 'nosekL', at: [0, -0.06, 0.098], parent: 'stopaL' }], parts: [{ name: id, res: 0.0085, skin: { slot: id === 'sandaly' ? 8 : 1, col: N, gloss: id === 'sandaly' ? 0.08 : 0.4, bone: 'stopaL' }, clay: c => {
  const y0 = -0.088, S: Mix = { slot: 6, col: N, gloss: 0.35, k: 0.003 }; c.egg([0, -0.05, 0.088], [0.037, 0.024, 0.074]).egg([0, -0.036, 0.0], [0.034, 0.04, 0.046], { k: 0.05 }).limb([0, 0.03, -0.006], [0, -0.03, 0.004], 0.032, 0.036, { k: 0.02 });
  if (id === 'klapki') { for (const [x, z, r] of [[-0.022, 0.158, 0.0125], [-0.004, 0.163, 0.0095], [0.011, 0.159, 0.0088], [0.023, 0.151, 0.0082]]) c.egg([x, -0.058, z], [r * 0.9, r * 0.85, r * 1.5], { k: 0.005 }).egg([x, -0.051, z + r * 0.9], [r * 0.6, 0.002, r * 0.5], { col: n(1.15, 1.02, 0.96), gloss: 0.7, k: 0.001 }); } else c.push(p => 0.0025 * Math.sin(p[2] * 90 + p[1] * 70), 0.004).paint(p => smooth(0.135, 0.145, p[2]) * 0.6, { col: n(0.78) });
  c.form(p => { const z = p[2] - 0.05, w = z > 0 ? 0.045 : 0.039, d = Math.hypot(p[0] / w, z / 0.124) - 1; return Math.max(d * 0.04, p[1] - y0 - 0.02, y0 - p[1]); }, [0, y0 + 0.01, 0.05], 0.15, { slot: 0, col: '#3a2c22', gloss: 0.2, k: 0.002 });
  const tas = (z0: number, sk: number, w: number, y1: number) => c.push(p => 0.007 * pas(p[2] + sk * (p[1] + 0.05), z0 - w, z0 + w, 0.002) * (p[1] > y0 + 0.018 && p[1] < y1 ? 1 : 0), 0.009).paint(p => pas(p[2] + sk * (p[1] + 0.05), z0 - w, z0 + w, 0.002) * (p[1] > y0 + 0.018 && p[1] < y1 ? 1 : 0), S); if (id === 'klapki') tas(0.088, 0.25, 0.026, 1); else { tas(0.118, 0.2, 0.011, 1); tas(0.07, 0.35, 0.011, 1); c.push(p => 0.006 * pas(p[1] - 0.25 * p[2], -0.026, -0.008, 0.002) * (p[2] < 0.045 ? 1 : 0), 0.008).paint(p => pas(p[1] - 0.25 * p[2], -0.026, -0.008, 0.002) * (p[2] < 0.045 ? 1 : 0), S); }
  c.cut(plane([0, y0, 0], [0, 1, 0]), { col: '#17110f', slot: 0 }).paint(p => smooth(0.075, 0.12, p[2]), { bone: 'nosekL' });
} }] } });
export const STROJE: Lud[] = [
  letnie('sandaly'), letnie('klapki'),
  ...osobno(SYL.m, [mundur(SYL.m), kontusz(SYL.m), dres(SYL.m), odblask(SYL.m), plazowy(SYL.m), spodenki(SYL.m), zbroja(SYL.m), zbrojaDol(SYL.m), skora(SYL.m), kurtka(SYL.m, 2150), kamizelka(SYL.m, { cel: 2100 })]),
  ...osobno(SYL.g, [mundur(SYL.g), kontusz(SYL.g), odblask(SYL.g), plazowy(SYL.g), spodenki(SYL.g), szlafrok(SYL.g), skora(SYL.g), kamizelka(SYL.g, { krawat: false, cel: 2100 }), sutanna(SYL.g, 2800)]),
  ...osobno(SYL.c, [mundur(SYL.c), odblask(SYL.c), plazowy(SYL.c), spodenki(SYL.c)]),
  ...osobno(SYL.k, [szata(SYL.k), kurtka(SYL.k, 2150), kitel(SYL.k, { krawat: false, cel: 2500 }), fartuch(SYL.k)]), ...osobno(SYL.gk, [fartuch(SYL.gk)]),
];
