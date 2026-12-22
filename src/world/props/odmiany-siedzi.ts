import type { Maker } from './index.ts';
import { Mebel, sm, type Opt } from './home-kit.ts';
import { Arkusz, barwa, skad } from './plyta-kit.ts';

/** Sofa z nowych wnętrz i skrzynia transportowa: jedno i drugie ma w środku więcej miejsca, niż pokazują wymiary. */
type V3 = [number, number, number];
const AL = '#83898b', CZ = '#17191a', A: Opt = { surf: 'gloss', rough: 0.26, round: 0 }, M: Opt = { surf: 'metal' }, V: Opt = { surf: 'cloth' };
const miejsce = (seed: number) => { const g = skad(seed); return g ? `${g.mapa}/${g.pokoj}` : ''; };

const KARTKI: Record<string, string[]> = { 'osiedle/inwest': ['*SOFA PREMIUM', 'siedzenie: 5 zł', '-oparcie wyceniamy osobno'], 'osiedle/salon': ['*DO ZDJĘĆ', 'zwrot do sklepu rano'], 'telewizja/hol': ['*DLA GWIAZD', 'reszta stoi'], 'telewizja/green': ['*PROSZĘ CZEKAĆ', 'poprzedni gość czeka', 'od 2009 r.'], 'deweloper/relaks': ['*STREFA RELAKSU', 'maks. 4 minuty', '-potem prosimy o entuzjazm'] };
const OBICIA: Record<string, [string, string]> = { osiedle: ['#74787a', '#54585b'], telewizja: ['#5c5266', '#3f3848'], deweloper: ['#5f7076', '#434f55'] };

/** Sofa rozkładana: szara, kanciasta, na metalowych płozach. Szuflada do spania wysuwa się sama, a w niej ktoś już śpi. */
export const kanapa: Maker = (cell, seed) => {
  const k = new Mebel(cell, seed), a = new Arkusz('nkanapa'), tu = miejsce(seed), [c, cd] = OBICIA[tu.split('/')[0]] ?? OBICIA.osiedle, Z = 0.52;
  k.box(2.3, 0.004, 1.02, 0, 0.012, 0.5, '#000', { surf: 'cien', round: 0 }); for (const x of [-0.94, 0.94]) k.box(0.03, 0.03, 0.74, x, 0.018, Z, CZ, A).box(0.03, 0.12, 0.03, x, 0.08, Z - 0.34, CZ, A).box(0.03, 0.12, 0.03, x, 0.08, Z + 0.34, CZ, A);
  // rama bez przodu, czarne wnętrze i oczy tego, kto w niej śpi
  k.box(2.14, 0.06, 0.8, 0, 0.16, Z, cd, { ...V, round: 0.012 }).box(2.14, 0.14, 0.05, 0, 0.26, 0.15, cd, V).box(1.76, 0.17, 0.012, 0, 0.27, 0.62, '#000', { surf: 'void', round: 0 }).box(2.02, 0.56, 0.17, 0, 0.6, 0.15, cd, { ...V, round: 0.035 }).box(1.98, 0.004, 0.012, 0, 0.88, 0.15, '#2f3335', { ...V, round: 0 });
  for (const s of [-1, 1]) k.box(0.17, 0.5, 0.86, s * 1.0, 0.42, Z - 0.01, c, { ...V, round: 0.035 }).box(0.006, 0.42, 0.006, s * 0.918, 0.42, Z + 0.42, cd, { ...V, round: 0 }); k.part('oczy', [0.2, 0.26, 0.64]); for (const s of [-1, 1]) k.ball(0.021, 0.2 + s * 0.055, 0.26, 0.645, '#050404', { surf: 'duch', p: 5, sides: 6, scale: [1.3, 0.8, 0.5] });
  // siedzisko z dwóch płyt pianki, lewa wysiedziana
  k.part('si', [0, 0.36, 0.2]).box(1.8, 0.03, 0.7, 0, 0.362, 0.56, cd, { ...V, round: 0 }); for (const s of [-1, 1]) k.blob(0.905, 0.17, 0.74, s * 0.455, 0.44, 0.565, c, { ...V, e: 0.2, lump: s < 0 ? 0.03 : 0.012, nu: 20, nv: 10, wave: (_x, y) => [0, sm(0.42, 0.5, y)] }).box(0.86, 0.006, 0.008, s * 0.455, 0.44, 0.935, cd, { ...V, round: 0 }); k.flat([[-0.12, -0.02], [-0.05, -0.1], [0.07, -0.08], [0.13, 0.01], [0.06, 0.09], [-0.07, 0.07]], 0.34, 0.527, 0.62, '#40382f', { surf: 'decal', p: 0.45, rot: [-90, 0, 0] });
  // poduchy oparcia i jasiek z napisem, który nic nie znaczy
  const po: V3[] = [[-0.6, 0.72, 0.31], [0.0, 0.72, 0.31], [0.6, 0.71, 0.31]]; po.forEach(([x, y, z], i) => k.part(`p${i}`, [x, y, z], 'si').blob(0.6, 0.42, 0.2, x, y, z, c, { ...V, e: 0.3, lump: 0.035, rot: [-12, 0, i === 2 ? -4 : 0], nu: 14, nv: 9, wave: [0, 0.6] })); k.part('ja', [0.72, 0.66, 0.47], 'si').blob(0.4, 0.4, 0.14, 0.72, 0.68, 0.47, '#8c8a80', { ...V, e: 0.4, rot: [-20, -16, -12], nu: 12, nv: 8 }).part('ko', [-0.98, 0.68, Z]).sheet(8, 10, (u, v) => { const s = v * 0.86, f = 0.006 * Math.sin(u * 17 + v * 6); return s < 0.3 ? [-1.112 + f, 0.68 - (0.3 - s), 0.4 + u * 0.36] : s < 0.5 ? [-1.1 + (s - 0.3), 0.688 + f, 0.4 + u * 0.36] : [-0.9 + f, 0.688 - (s - 0.5), 0.4 + u * 0.36]; }, '#8a6a4e', { surf: 'krata', two: true, uv: [0.4, 0.9], wave: (_x, y) => [0.02 * Math.max(0, 0.68 - y), 0] });
  // szuflada z materacem: front, prześcieradło, wystająca stopa poduszki
  k.part('sz', [0, 0.27, 0.9]).box(1.78, 0.17, 0.04, 0, 0.27, 0.915, c, { ...V, round: 0.012 }).box(1.7, 0.09, 0.5, 0, 0.25, 0.65, '#8d8f89', { ...V, round: 0.02 }).box(1.7, 0.02, 0.5, 0, 0.19, 0.65, CZ, A).box(0.16, 0.035, 0.012, 0, 0.3, 0.942, '#26282a', { surf: 'cloth', round: 0.004 }).blob(0.4, 0.09, 0.3, -0.55, 0.31, 0.68, '#93958f', { ...V, e: 0.4, nu: 10, nv: 6 });
  const kart = KARTKI[tu]; if (kart) a.daj({ w: 0.36, h: 0.2, bg: '#a6a894', fg: '#22282c', rama: '#22282c', txt: kart }, 0.6, 0.27, 0.942, { kosc: 'sz', rot: [0, 0, 2], px: 640 });
  const rig = k.rig(0.96, m => {
    const b = k.b, S = m.spr(90, 9), Q = [0, 1, 2, 3].map(() => m.spr(70, 6)); return () => {
      // szuflada podjeżdża i chowa się jak język, poduchy oddychają, a przy mocy wstają bez siedzących
      const { c, dt } = m, q = m.k, cc = sm(0.03, 0.35, c), w = Math.max(0, S.to(q * 0.13 * sm(0, 0.7, m.n(0.45)) + cc * (0.3 + 0.12 * m.w(9)), dt)); m.breath = q * 0.03 * (1 + m.w(1.4)) + 0.08 * cc; m.wind = q * 0.5 + c * 1.6; b.sz.position.z = 0.9 + w; b.sz.rotation.x = 0.12 * w; k.u.uLump.value.set(0.7 * m.n(0.45, 2), 0.52, 0.6, 0.1 * q * sm(0, 0.6, m.n(1.1, 3)) * (1 - cc)); b.si.rotation.x = -0.05 * q * sm(0.2, 0.8, m.n(0.6, 4)) - 0.2 * cc * Math.abs(m.w(8)); b.oczy.position.x = 0.2 + 0.4 * q * m.n(0.3, 7); b.oczy.position.y = 0.26 + 0.1 * w; b.oczy.scale.set(1, m.n(0.9, 8) > 0.7 ? 0.1 : 1, 1);
      for (let i = 0; i < 4; i++) { const p = i < 3 ? b[`p${i}`] : b.ja, o = i < 3 ? po[i] : [0.72, 0.66, 0.47], h = Math.max(0, Q[i].to(cc * (0.22 + 0.14 * ((i * 2) % 3)), dt)); p.position.set(o[0], o[1] - 0.36 + h, o[2] - 0.2 + h * 0.35); p.rotation.set(h * 1.4 * m.w(2.3, i), h * m.w(1.7, i + 2), 0.07 * q * m.n(0.5, 11 + i) + h * 1.6 * m.w(2.6, i + 4)); } b[''].position.y = 0.03 * cc * Math.abs(m.w(6.5)); b[''].rotation.z = 0.015 * cc * m.w(13, 2);
    };
  }, { rest: { y: 0.52, z: 0.6 } }); a.wstaw(cell, k.obj, k.b); return barwa(cell, k, rig);
};

const SKRZYNIE: Record<string, { c: string; t: string[]; k: string[] }> = {
  'telewizja/nadajnik': { c: '#25282b', t: ['*TAŚMY', 'nie odtwarzać od tyłu'], k: ['*ODCINEK ZERO', 'widziały 3 osoby', '-żadna nie skarży się'] },
  'osiedle/garaz': { c: '#7d6a34', t: ['*SÓL I PIASEK', 'własność wspólna'], k: ['*NA LÓD, NIE NA DUCHY', 'zarząd już próbował'] },
  'dworzec/schowki': { c: '#4a574c', t: ['*RZECZY ZNALEZIONE', 'Kłopotów Główny'], k: ['*NIKT NIE ZGUBIŁ', 'a jednak jest', '-od 1987'] },
  'januszex/umowy': { c: '#4a5a68', t: ['*REKLAMACJE', 'załatwione odmownie'], k: ['*NIE OTWIERAĆ', 'klient w środku', 'ma rację'] },
};

/** Skrzynia transportowa: sklejka, aluminiowe kanty, kulki na narożach i kółka z hamulcem, który nic nie hamuje. */
export const skrzynia: Maker = (cell, seed) => {
  const k = new Mebel(cell, seed), a = new Arkusz('nskrzynia'), d = SKRZYNIE[miejsce(seed)] ?? SKRZYNIE['telewizja/nadajnik'], W = 1.4, Y0 = 0.13, Y1 = 0.62, Y2 = 0.84, D = 0.64, Z = 0.37, P: Opt = { surf: 'paint', p: 0.32 }; k.box(1.56, 0.004, 0.8, 0, 0.006, Z, '#000', { surf: 'cien', round: 0 });
  for (const x of [-0.56, 0.56]) for (const z of [0.15, 0.6]) k.cyl(0.05, 0.05, 0.034, x, 0.052, z, CZ, { surf: 'matte', rot: [0, 0, 90], sides: 11 }).cyl(0.02, 0.02, 0.04, x, 0.052, z, AL, { ...M, rot: [0, 0, 90], sides: 7 }).box(0.06, 0.06, 0.01, x, 0.098, z - 0.01, AL, M).box(0.1, 0.012, 0.1, x, 0.124, z, AL, M);
  // pudło: cztery ściany, dno i czerń
  const yc = (Y0 + Y1) / 2, h = Y1 - Y0; k.box(W, h, 0.022, 0, yc, Z + D / 2, d.c, { ...P, grain: 0 }).box(W, h, 0.022, 0, yc, Z - D / 2, d.c, P).box(W, 0.03, D, 0, Y0 + 0.01, Z, d.c, P).box(W - 0.06, 0.02, D - 0.05, 0, Y0 + 0.04, Z, '#000', { surf: 'void', round: 0 }).box(W - 0.05, h - 0.06, 0.01, 0, yc, Z - D / 2 + 0.02, '#000', { surf: 'void', round: 0 }); for (const s of [-1, 1]) k.box(0.022, h, D, (s * W) / 2, yc, Z, d.c, { ...P, grain: 2 });
  const kant = (y: number) => { for (const z of [-1, 1]) k.box(W + 0.035, 0.036, 0.036, 0, y, Z + (z * D) / 2, AL, A); for (const x of [-1, 1]) k.box(0.036, 0.036, D, (x * W) / 2, y, Z, AL, A); }, kule = (y: number) => { for (const x of [-1, 1]) for (const z of [-1, 1]) k.ball(0.036, (x * W) / 2, y, Z + (z * D) / 2, '#8f9496', { surf: 'gloss', sides: 7 }); };
  kant(Y0 + 0.012); kant(Y1 - 0.016); kule(Y0 + 0.012); for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.036, h, 0.036, (x * W) / 2, yc, Z + (z * D) / 2, AL, A); for (const s of [-1, 1]) { k.box(0.012, 0.13, 0.2, s * (W / 2 + 0.014), 0.42, Z, AL, M).tube([[s * (W / 2 + 0.02), 0.45, Z - 0.07], [s * (W / 2 + 0.045), 0.4, Z - 0.06], [s * (W / 2 + 0.045), 0.4, Z + 0.06], [s * (W / 2 + 0.02), 0.45, Z + 0.07]], 0.009, CZ, { surf: 'gloss', sides: 5, segs: 9 }); }
  // zawartość: kasety, teczki, worki, wszystko tej samej wielkości co głowa
  for (let i = 0; i < 5; i++) { const x = -0.48 + i * 0.24; k.part(`p${i}`, [x, 0.46, Z]).box(0.2, 0.26, 0.34, x, 0.45, Z, ['#6a6250', '#4a4e52', '#7a6e54', '#3c4448', '#6d5a4a'][i], { surf: i % 2 ? 'gloss' : 'paper', rough: 0.5, round: 0.006 }).box(0.13, 0.004, 0.2, x, 0.583, Z, '#a29f88', { surf: 'paper', round: 0 }); if (i % 2) for (const z of [-0.05, 0.05]) k.cyl(0.028, 0.028, 0.006, x, 0.586, Z + z, CZ, { sides: 8 }); }
  k.part('oczy', [0, 0.56, Z + 0.24]); for (const s of [-1, 1]) k.ball(0.021, s * 0.05, 0.56, Z + 0.24, '#050404', { surf: 'duch', p: 5, sides: 6, scale: [1.3, 0.8, 0.8] });
  // palce z wnętrza, wieko i zamki motylkowe
  k.part('pa', [-0.36, 0.6, Z + 0.28]); for (let i = 0; i < 4; i++) { const x = -0.42 + i * 0.042, l = [0.075, 0.095, 0.09, 0.07][i]; k.tube([[x, 0.6, Z + 0.25], [x, 0.655, Z + 0.33], [x, 0.63, Z + 0.35], [x, 0.63 - l, Z + 0.355]], 0.013, '#5d6a62', { surf: 'cloth', sides: 5, segs: 7 }); }
  k.part('w', [0, Y1, Z - D / 2]); const yw = (Y1 + Y2) / 2 + 0.01, hw = Y2 - Y1 - 0.02; k.box(W, 0.024, D, 0, Y2, Z, d.c, { ...P, grain: 0 }).box(W, hw, 0.022, 0, yw, Z + D / 2, d.c, { ...P, grain: 0 }).box(W, hw, 0.022, 0, yw, Z - D / 2, d.c, P).box(W - 0.05, 0.01, D - 0.05, 0, Y2 - 0.02, Z, '#0d0e0f', { surf: 'cloth', round: 0 }); for (const s of [-1, 1]) k.box(0.022, hw, D, (s * W) / 2, yw, Z, d.c, { ...P, grain: 2 }); kant(Y2 + 0.002); kant(Y1 + 0.022); kule(Y2 + 0.002); for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.036, hw, 0.036, (x * W) / 2, yw, Z + (z * D) / 2, AL, A);
  a.daj({ w: 0.78, h: 0.2, bg: d.c, fg: '#a5a390', txt: d.t }, 0, 0.36, Z + D / 2 + 0.0125, { px: 520 }).daj({ w: 0.27, h: 0.15, bg: '#a29f88', fg: '#5a1f18', rama: '#5a1f18', txt: d.k }, 0.34, 0.73, Z + D / 2 + 0.0125, { kosc: 'w', rot: [0, 0, -4], px: 760 });
  for (const [i, x] of [[0, -0.46], [1, 0.53]] as const) { k.part().box(0.11, 0.1, 0.008, x, Y1 - 0.075, Z + D / 2 + 0.018, AL, M); k.part(`z${i}`, [x, Y1 - 0.05, Z + D / 2 + 0.026]).cyl(0.03, 0.03, 0.008, x, Y1 - 0.05, Z + D / 2 + 0.027, '#8f9496', { ...M, rot: [90, 0, 0], sides: 10 }).box(0.062, 0.018, 0.007, x, Y1 - 0.05, Z + D / 2 + 0.036, '#9a9fa0', { ...M, round: 0.002 }).box(0.022, 0.07, 0.007, x, Y1 - 0.012, Z + D / 2 + 0.024, AL, M); }
  const rig = k.rig(0.76, m => {
    const b = k.b, L = m.spr(300, 14, true), F = m.spr(80, 8), Q = [0, 1].map(() => m.spr(200, 10)); return () => {
      // zamki odkręcają się po kolei, wieko uchyla się na szerokość dłoni, a przy mocy odskakuje
      const { c, dt, t } = m, q = m.k, op = sm(0.05, 0.35, c), g = L.to(q * (0.2 * sm(-0.1, 0.7, m.n(0.6)) + 0.03 * Math.abs(m.n(11, 1))) + op * (1.35 + 0.5 * Math.sin(t * 12)), dt); b.w.rotation.x = -g; for (let i = 0; i < 2; i++) b[`z${i}`].rotation.z = Q[i].to(Math.round(q * 2 * sm(-0.3, 0.6, m.n(0.7, 3 + i * 4))) * 1.5708 + op * 6.28, dt); const f = Math.max(0.001, F.to(q * sm(0.06, 0.13, g) * (1 - op * 0.2), dt)); b.pa.scale.setScalar(Math.min(1.15, f)); b.pa.position.x = -0.36 + 0.1 * q * m.n(0.4, 6); b.pa.rotation.x = 0.12 * q * m.w(6); b.oczy.position.set(0.12 + 0.3 * q * m.n(0.4, 5), 0.56 + 0.09 * sm(0.05, 0.2, g), Z + 0.24); b.oczy.scale.set(1, m.n(1, 4) > 0.7 ? 0.1 : 1, 1);
      for (let i = 0; i < 5; i++) { const p = b[`p${i}`], u = op * (0.6 + 0.4 * m.w(4.5, i * 1.7)); p.position.y = 0.46 + 0.01 * q * m.n(1.6, 9 + i) + u * (0.45 + 0.13 * ((i * 2) % 5)); p.rotation.set(u * 0.9 * m.w(3, i), u * m.w(2.2, i + 3), u * 0.8 * m.w(2.7, i + 5)); } const r = b[''], hop = c * Math.abs(m.w(11)); r.position.y = 0.07 * hop; r.position.x = 0.03 * q * m.n(0.3, 14); r.rotation.z = 0.04 * c * m.w(11, 1); r.rotation.y = 0.02 * q * m.n(0.35, 15) + 0.05 * c * m.w(5.5, 2);
    };
  }); a.wstaw(cell, k.obj, k.b); return barwa(cell, k, rig);
};
