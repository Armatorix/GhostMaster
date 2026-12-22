import type { Maker } from './index.ts';
import { butelka } from './home-salon.ts';
import { Mebel, clamp, sm, type Opt } from './home-kit.ts';
import { Arkusz, barwa, grupa, kartka, Klapki, skad, type V3 } from './plyta-kit.ts';
import { Warsztat, drga, dygot, gladko, trzask } from './wet-kit.ts';

const PAP = '#b5ab8e', TUSZ = '#2a2620';

// ------------------------------------------------------------ automat z numerkami
/** Automat na słupku. Bilet to język: w szmerze oblizuje się po cichu, w koszmarze chlasta po całej poczekalni. */
export const numerki: Maker = (cell, seed) => {
  const w = new Warsztat(cell, seed), a = new Arkusz('numerki'), BL = '#6d6a58', CI = '#2b2a28', n = 14, d = 0.1, Z0 = 0.4, Y0 = 1.13;
  // podstawa i słupek
  w.lathe([[0, 0], [0.3, 0], [0.3, 0.025], [0.12, 0.05], [0.1, 0.07], [0, 0.07]], 0, 0, 0.26, CI, { tw: 'zelazo', sides: 22 }).box(0.13, 1.02, 0.1, 0, 0.56, 0.22, BL, { tw: 'lakier', round: 0.012 }).kabel([0, 0.14, 0.17], [0.3, 0.02, 0.04], 0.0).box(0.03, 0.06, 0.012, 0.0, 0.4, 0.276, CI, { tw: 'plastik', round: 0 }); a.daj({ w: 0.12, h: 0.2, txt: ['nie', 'kopać,', '-i tak nie', '-pomaga'], bg: PAP, fg: TUSZ, kroj: 'reka' }, 0, 0.86, 0.272, { rot: [0, 0, -3], px: 420 });
  // głowica: profil z pochyłym pulpitem
  w.part('g', [0, 1.04, 0.22]).slab([[0.05, 1.02], [0.34, 1.02], [0.38, 1.06], [0.38, 1.24], [0.2, 1.5], [0.05, 1.5]], 0.5, 0.25, 0, -0.012, BL, { tw: 'lakier', rot: [0, -90, 0], round: 0.012 }).box(0.52, 0.03, 0.02, 0, 1.03, 0.37, CI, { tw: 'plastik' }).box(0.2, 0.05, 0.03, 0, Y0, 0.385, CI, { tw: 'plastik', round: 0.008 }).box(0.14, 0.012, 0.01, 0, Y0 + 0.004, 0.4, '#050404', { round: 0 });
  // przycisk na pulpicie (pochył 55 stopni)
  const ax = -35.3, ny = 0.578, nz = 0.816, P: V3 = [0.13, 1.35, 0.305]; w.cyl(0.075, 0.07, 0.014, P[0], P[1], P[2], CI, { tw: 'plastik', rot: [90 + ax, 0, 0], sides: 18 }).part('gu', P, 'g').cyl(0.056, 0.05, 0.03, P[0], P[1] + ny * 0.016, P[2] + nz * 0.016, '#7a3226', { tw: 'plastik', rot: [90 + ax, 0, 0], sides: 18, rough: 0.3 }).part('g'); a.daj({ w: 0.2, h: 0.17, txt: ['*WEŹ', '*NUMEREK', '-i nadzieję'], bg: '#575543', fg: '#d2c9a4' }, -0.1, 1.352 + ny * 0.016, 0.304 + nz * 0.016, { kosc: 'g', rot: [ax, 0, 0], px: 500 });
  for (const x of [-0.225, 0.225]) for (const [y, z] of [[1.27, 0.365], [1.46, 0.232]]) w.ball(0.009, x, y, z, '#8d8d87', { tw: 'chrom', gladko: 5 }); a.daj({ w: 0.42, h: 0.05, txt: ['numerek nie uprawnia do niczego'], bg: '#575543', fg: '#a8a07e' }, 0, 1.2, 0.394, { kosc: 'g', px: 500 });
  // wyświetlacz na sztycy
  w.cyl(0.02, 0.02, 0.12, -0.12, 1.54, 0.14, CI, { tw: 'zelazo', sides: 8 }).cyl(0.02, 0.02, 0.12, 0.12, 1.54, 0.14, CI, { tw: 'zelazo', sides: 8 }).part('e', [0, 1.56, 0.14], 'g').box(0.78, 0.42, 0.15, 0, 1.78, 0.14, BL, { tw: 'lakier', round: 0.018 }).box(0.62, 0.24, 0.01, 0, 1.73, 0.216, '#0b0a09', { round: 0 }); for (const s of [-1, 1]) w.box(0.66, 0.02, 0.025, 0, 1.73 + s * 0.13, 0.22, CI, { tw: 'plastik', round: 0 }).box(0.02, 0.28, 0.025, s * 0.32, 1.73, 0.22, CI, { tw: 'plastik', round: 0 }); a.daj({ w: 0.62, h: 0.075, txt: ['OBSŁUGUJEMY NUMER'], bg: '#575543', fg: '#d2c9a4' }, 0, 1.925, 0.2165, { kosc: 'e', px: 420 });
  // język z biletów
  for (let i = 0; i < n; i++) { w.part(`j${i}`, [0, Y0, Z0]).box(0.096, 0.0012, d, 0, Y0 - 0.001, Z0 + d / 2, i % 5 === 4 ? '#a5583e' : '#a39a80', { tw: 'papier', round: 0 }); a.daj({ w: 0.096, h: d, txt: i === n - 1 ? ['-NUMER', '*TY'] : ['-NUMER', `*${412 + (i ? n - i : 0)}`, '-osób przed tobą: 374'], bg: PAP, fg: TUSZ }, 0, Y0 + 0.0008, Z0 + d / 2, { kosc: `j${i}`, rot: [-90, 0, 0], px: 620 }); } w.part();
  // numerki tych, którzy nie doczekali
  for (let i = 0; i < 7; i++) { const x = w.los(-0.36, 0.36), z = w.los(0.42, 0.78), r = w.los(0, 360); if (i < 3) w.ball(0.026, x, 0.02, z, PAP, { tw: 'papier', gladko: 5, scale: [1, 0.7, 0.8], rot: [r, r, 0] }); else a.daj({ w: 0.08, h: 0.09, txt: ['-NUMER', `*${[38, 112, 207, 399][i - 3]}`], bg: '#a39a80', fg: TUSZ }, x, 0.006 + i * 0.001, z, { rot: [-90, 0, r], px: 420 }); }
  w.build(); a.wstaw(cell, w.obj, w.kosc, 'korpus'); const f = new Klapki(cell, 3, 1, 0.58, 0.22), LICZ = ['038', '037', '036', '029', '013', '007', '002', '001', '000', '-01', '-02', '-13'].map(s => f.kod([s])), TY = f.kod(['TY!']); f.ustaw(LICZ[0]); f.mesh.position.set(0, 1.73, 0.2235).sub(w.dom.g).sub(w.dom.e); w.kosc.e.add(f.mesh);
  let L = 0.055, vL = 0, zegar = 1, nr = 0, wiszi = 0, sx = 0;
  const gJ = grupa(w.kosc, 'j');
  return w.rig(0.78, z => {
    const { t, dt, k, c } = z, o = w.kosc, h = Math.min(dt, 0.033); zegar -= dt; wiszi -= dt;
    if (c > 0.12 && wiszi < 1) { if (wiszi <= 0) f.pisz(TY, q => q * 0.05, 3); wiszi = 1.6; } else if (wiszi <= 0 && zegar <= 0) { const cel = k > 0.2 ? (nr + 1) % LICZ.length : 0; if (cel !== nr || zegar < -5) f.pisz(LICZ[cel], q => (2 - q) * 0.07, 2); nr = cel; zegar = k > 0.2 ? 0.55 + 0.7 * Math.abs(drga(t, 2)) : 0.8; }
    if (wiszi > 0 && wiszi < 0.1) { nr = -1; zegar = 0; } f.krok(dt, 8, clamp(k * 0.6 + (wiszi > 0 ? 0.5 : 0) + c));
    // długość języka ma bezwładność; każdy odcinek liczy się od szczeliny, więc papier naprawdę z niej wychodzi
    const cel = 0.055 + k * 0.42 * gladko(drga(t * 0.55, 4) * 1.4 + 0.35) + 1.32 * gladko(c * 1.7); vL += ((cel - L) * 90 - vL * 13) * h; L = clamp(L + vL * h, 0.03, n * d); sx += (drga(t * 0.9, 7) * k * 0.5 + c * 0.9 * Math.sin(t * 9) - sx) * Math.min(1, dt * 9);
    const ile = Math.min(n, Math.ceil(L / d)); let s = L - ile * d, x = 0, y = Y0, zz = Z0 + s; for (let i = ile - 1; i >= 0; i--) {
      const m = s + d / 2, u = m / Math.max(L, 0.2), th = -0.15 - 0.9 * u * (1 - c * 0.75) - clamp(L - 0.1, 0, 0.5) * 0.9 * (1 - c) * u + 1.9 * u ** 4 * gladko((L - 0.16) * 4) * (0.6 + 0.4 * Math.sin(t * 3)) + (0.12 * k + 0.62 * c) * Math.sin(m * 7 - t * (5 + 9 * c)) * u, ya = sx * u; const b = gJ[i];
      b.position.set(x, y, zz); b.rotation.set(-th, ya, 0, 'YXZ'); b.scale.setScalar(1); if (m > 0) { x += Math.sin(ya) * Math.cos(th) * d; } y += (s < 0 ? (s + d) / d : 1) * Math.sin(th) * d; zz += Math.cos(ya) * Math.cos(th) * d; s += d;
    } for (let i = ile; i < n; i++) { gJ[i].position.set(0, Y0, 0.24); gJ[i].rotation.set(0, 0, 0); }
    const nac = k * gladko((drga(t * 1.3, 1) - 0.35) * 4) + trzask(c, 5); w.ustaw('gu', 0, -ny * 0.016 * Math.min(1, nac), -nz * 0.016 * Math.min(1, nac));
    o.g.rotation.set(0.05 * k * drga(t * 0.6, 3) - 0.16 * trzask(c, 2), 0.12 * k * drga(t * 0.45, 5) + 0.3 * c * Math.sin(t * 7), 0.02 * c * dygot(t)); o.e.rotation.set(-0.1 * k * gladko(drga(t * 0.5, 8)) + 0.14 * c * dygot(t * 0.5, 2), 0, 0.03 * k * drga(t * 0.8, 9) + 0.08 * c * Math.sin(t * 13)); o.korpus.rotation.z = 0.05 * c * Math.sin(t * 11); o.korpus.position.y = 0.05 * trzask(c, 4);
  });
};

// ------------------------------------------------------------ kartoteka
const SZUFLADY: Record<string, string[]> = {
  urzad: ['A–Ć', 'D–G', 'H–K', 'L–Ł', 'M–Ó', 'P–Ś', 'T–Ż', 'PILNE (1997)', 'DO WYJAŚNIENIA', 'ODMOWY', 'ODMOWY ODMÓW', 'ZAGINIONE', 'PETENCI ŻYWI', 'PETENCI INNI', 'NIE OTWIERAĆ'],
  blok: ['CZYNSZE', 'ZALEGŁOŚCI', 'LOKATORZY', 'BYLI LOKATORZY', 'HAŁAS', 'CISZA (PODEJRZANA)', 'DONOSY PARZYSTE', 'DONOSY NIEPARZ.', 'KTO TRZEPAŁ PO 22', 'WINDA', 'WINDA (SKARGI)', 'GOŁĘBIE', 'KLUCZE', 'PIWNICA', 'CO JEST W PIWNICY'],
  plebania: ['CHRZTY', 'ŚLUBY', 'POGRZEBY', 'GRZECHY LEKKIE', 'GRZECHY CIĘŻKIE', 'GRZECHY SĄSIADÓW', 'OFIARY (MAŁE)', 'OFIARY (DUŻE)', 'DACH', 'DACH (ZNOWU)', 'CUDA ZGŁOSZONE', 'CUDA ODRZUCONE', 'KOLĘDA', 'KTO NIE OTWORZYŁ', 'WINO, FAKTURY'],
  januszex: ['ZLECENIA', 'DZIEŁA', 'O NIC', 'URLOPY (PUSTE)', 'PREMIE (PUSTE)', 'NADGODZINY', 'ZWOLNIENI', 'ZWOLNIENI SAMI', 'BHP (FIKUS)', 'WYPŁATY: WKRÓTCE', 'SZWAGIER', 'SZWAGIER 2', 'KSIĘGA PIERWSZA', 'KSIĘGA DRUGA', 'DUCHY, UMOWY'],
  zamek: ['POZWOLENIA', 'POZWOL. INNE', 'POZWOL. NA PUSZCZĘ', 'BUDYNEK GOSP.', 'WIEŻA GOSP.', 'FOSA GOSP.', 'ŻUBRY, SKARGI', 'NADZÓR', 'NADZÓR (KAWA)', 'MIENIE LUZEM', 'DRZEWA PRZED', 'DRZEWA PO', 'KTO PODPISAŁ', 'KTO NIE PAMIĘTA', 'BIAŁA DAMA, L4'],
};
/** Kartoteka: piętnaście szuflad, każda na osobnej prowadnicy. Fala przez nie idzie jak przez brzuch, a ze środkowej ktoś wygląda. */
export const kartoteka: Maker = (cell, seed) => {
  const k = new Mebel(cell, seed), a = new Arkusz('kartoteka'), mapa = skad(seed)?.mapa ?? 'urzad', N = SZUFLADY[mapa] ?? SZUFLADY.urzad, c1 = k.pick('#585c4a', '#5f5b4b', '#4b5654'), o: Opt = { surf: 'metal' }, H = 1.98, D = 0.6, ZF = 0.6, px = (i: number) => (i - 1) * 0.6, py = (j: number) => 0.29 + (4 - j) * 0.372;
  // korpus z ramek: w szparach widać ciemność
  for (const x of [-0.905, -0.3, 0.3, 0.905]) k.box(Math.abs(x) > 0.5 ? 0.03 : 0.022, H - 0.08, D - 0.03, x, H / 2 + 0.03, D / 2 - 0.01, c1, o); k.box(1.84, 0.035, D, 0, H, D / 2, c1, o).box(1.84, 0.08, D - 0.05, 0, 0.05, D / 2 - 0.02, '#2a2a26', o).box(1.8, H - 0.1, 0.01, 0, H / 2 + 0.03, 0.02, '#1c1b18', { round: 0 }).box(1.78, H - 0.12, 0.004, 0, H / 2 + 0.03, 0.06, '#000', { surf: 'void', round: 0 }); for (let j = 0; j < 4; j++) k.box(1.78, 0.018, D - 0.05, 0, py(j) - 0.186, D / 2, c1, { ...o, round: 0 });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) {
    const x = px(i), y = py(j), q = j * 3 + i; k.part(`s${q}`, [x, y, 0.3]).box(0.566, 0.342, 0.024, x, y, ZF, c1, { ...o, round: 0.007, vary: 0.13 }).box(0.3, 0.096, 0.008, x, y + 0.075, ZF + 0.013, '#8a8262', { surf: 'metal', round: 0 }).box(0.17, 0.018, 0.03, x, y - 0.045, ZF + 0.026, '#8f8a78', { surf: 'metal', round: 0.007 }).box(0.17, 0.03, 0.008, x, y - 0.062, ZF + 0.036, '#8f8a78', { surf: 'metal', round: 0 });
    k.box(0.53, 0.008, 0.5, x, y - 0.155, 0.335, '#33322c', { round: 0 }); for (const s of [-1, 1]) k.box(0.008, 0.2, 0.5, x + s * 0.262, y - 0.06, 0.335, '#33322c', { round: 0 }); for (let u = 0; u < 4; u++) { const hh = k.r(0.2, 0.245), zz = 0.53 - u * 0.105; k.box(0.5, hh, 0.034, x, y - 0.15 + hh / 2, zz, k.pick('#8a7650', '#7a6a4c', '#6a3a30', '#4a5a5c', '#93876a'), { surf: 'paper', round: 0, rot: [k.r(-7, 2), 0, 0], vary: 0.2 }); if (u % 2 === 0) k.box(0.1, 0.03, 0.004, x + k.r(-0.17, 0.17), y - 0.14 + hh, zz + 0.016, '#b5ab8e', { surf: 'paper', round: 0 }); }
    a.daj({ w: 0.28, h: 0.078, txt: [`*${N[q]}`], bg: q === 14 ? '#a8836a' : PAP, fg: TUSZ, kroj: q % 5 === 3 ? 'reka' : 'blok' }, x, y + 0.075, ZF + 0.0178, { kosc: `s${q}`, px: 420 });
  }
  // z jedenastej szuflady wystają palce i oczy
  const OC = 10, ox = px(1), oy = py(3); k.part('oc', [ox, oy + 0.02, 0.5], `s${OC}`).blob(0.24, 0.2, 0.16, ox, oy + 0.02, 0.5, '#0c0b0c', { surf: 'cloth', e: 0.9, nu: 9, nv: 6 }); for (const x of [-0.05, 0.05]) k.ball(0.023, ox + x, oy + 0.05, 0.572, '#050404', { surf: 'duch', p: 3, sides: 7, scale: [1.2, 0.85, 0.5] }); k.part('pa', [ox, oy + 0.08, 0.6], `s${OC}`); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.blob(0.021, 0.09, 0.034, ox + s * (0.15 + i * 0.027), oy + 0.125 - 0.006 * Math.abs(i - 1.4), 0.618, '#151216', { surf: 'gloss', rough: 0.5, e: 0.8, nu: 6, nv: 5 });
  // na wierzchu to, co już się nie zmieściło
  k.part('p', [-0.5, H + 0.02, 0.3]).box(0.5, 0.19, 0.34, -0.5, H + 0.115, 0.3, '#7a6a4c', { surf: 'paper', rot: [0, 4, 0] }).box(0.52, 0.035, 0.36, -0.5, H + 0.215, 0.3, '#6e5f43', { surf: 'paper', rot: [0, 4, 0] }); a.daj({ w: 0.36, h: 0.1, txt: mapa === 'plebania' ? ['CZYŚCIEC', '-w toku'] : ['DO ZNISZCZENIA', '-(zachować na zawsze)'], bg: PAP, fg: '#7a2f24', kroj: 'szablon' }, -0.487, H + 0.115, 0.474, { rot: [0, 4, -2], kosc: 'p' });
  k.part('st', [0.45, H + 0.02, 0.3]); for (let i = 0; i < 6; i++) k.box(0.42 + k.r(-0.015, 0.015), 0.032, 0.31, 0.45 + k.r(-0.02, 0.02), H + 0.036 + i * 0.034, 0.3, k.pick('#8a7650', '#5a3a30', '#4a5a5c', '#93876a', '#6a5a40'), { surf: 'paper', round: 0, rot: [0, k.r(-6, 6), 0] }); k.box(0.012, 0.21, 0.325, 0.42, H + 0.122, 0.3, '#a59a7a', { surf: 'cloth', round: 0 }); butelka(k, 0.8, H + 0.018, 0.34, 0.22, 0.034, '#26302a', undefined, 7);
  // akta, które wylatują
  const LA = 9; for (let i = 0; i < LA; i++) { const x = px(i % 3), y = py(1 + (i % 4)); k.part(`l${i}`, [x, y, 0.3]); kartka(k, 0.2, 0.28, x, y - 0.02, 0.3, i % 3 ? '#b0a78e' : '#a5905c'); for (let q = 0; q < 3; q++) k.box(0.13 - q * 0.02, 0.006, 0.001, x - 0.01, y + 0.05 - q * 0.035, 0.302, '#38332a', { round: 0 }); }
  const gS = grupa(k.b, 's'), gL = grupa(k.b, 'l');
  k.part(); const r = k.rig(0.68, m => {
    const b = k.b, S = Array.from({ length: 15 }, () => m.spr(210, 13, true)), P = m.spr(90, 9); return () => {
      const { c, t, dt } = m, q = m.k, cc = sm(0.03, 0.3, c); for (let i = 0; i < 15; i++) {
        const x = i % 3, y = Math.floor(i / 3), faza = Math.hypot(x - 1, y - 3) * 1.15, fala = Math.max(0, Math.sin(t * 1.5 - faza + m.o)) ** 3, cel = q * (0.16 * fala + (i === OC ? 0.13 * sm(-0.35, 0.3, m.n(0.42, 3)) : 0.02 * sm(0.3, 0.8, m.n(1.6, i)))) + cc * (0.1 + 0.36 * (0.5 + 0.5 * Math.sin(t * 9.5 - faza * 1.5)) ** 1.4);
        const s = gS[i], zz = S[i].to(cel, dt); s.position.z = 0.3 + zz; s.rotation.x = 0.16 * zz; s.rotation.y = 0.05 * zz * m.n(3, i + 20); }
      const wy = S[OC].x; b.oc.position.y = clamp((wy - 0.06) * 1.9, 0, 0.17) + 0.02 + 0.012 * q * m.n(1.1, 5); b.oc.position.x = 0.05 * q * m.n(0.5, 6); b.oc.scale.y = m.n(0.9, 8) > 0.72 ? 0.8 : 1; b.oc.position.z = 0.2 + 0.05 * cc; const pal = sm(0.05, 0.12, wy); b.pa.scale.set(pal > 0.02 ? 1 : 0.001, Math.max(0.001, pal), pal > 0.02 ? 1 : 0.001);
      // wir akt: rusza ze szuflad, krąży przed szafą i wraca
      for (let i = 0; i < LA; i++) { const l = gL[i], x0 = px(i % 3), y0 = py(1 + (i % 4)), lot = sm(0.03 + i * 0.03, 0.5, c), an = t * (3.1 + 0.17 * i) + i * 2.4, R = 0.35 + 0.07 * i; l.position.set(x0 * (1 - lot) + lot * Math.cos(an) * R * 1.25, y0 + lot * (1.35 - y0 + 0.16 * i - 0.55 + 0.12 * Math.sin(t * 2.3 + i)), 0.3 + lot * (0.72 + 0.32 * Math.sin(an))); l.rotation.set(lot * (0.5 + Math.sin(t * 4 + i)), lot * (1.57 - an), lot * 0.9 * Math.sin(t * 3.1 + i * 2)); l.scale.setScalar(lot > 0.001 ? 1 : 0.6); }
      b.p.position.y = H + 0.02 + 0.13 * c * Math.abs(m.w(9)); b.p.rotation.set(0, 0.06 * q * m.n(0.9, 9), 0.1 * c * m.w(13)); b.st.rotation.z = 0.02 * q * m.n(1.4, 10) + P.to(0.16 * cc * m.w(6, 3), dt); b.st.position.y = H + 0.02 + 0.07 * c * Math.abs(m.w(12, 2)); const r = b['']; r.rotation.x = 0.045 * cc * (0.5 + 0.5 * m.w(9)); r.rotation.z = 0.0025 * q * m.n(12, 11) + 0.012 * c * m.w(23); r.scale.x = 1 + 0.006 * q * m.w(1.5) + 0.012 * cc * m.w(9.5);
    };
  }); a.wstaw(cell, k.obj, k.b); return barwa(cell, k, r);
};
