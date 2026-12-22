import { Color, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import type { Look, PersonDef } from '../../data/types.ts';
import { Krawiec, type Promien, type Punkt } from './galanteria.ts';
import { uszyty } from './modele.ts';
import type { Rola, Stroj, Sylwetka } from './obsada.ts';
import { SZYJA, stojka } from './kolnierz.ts';
import { rura, type Bryla, type Farby, type Kosci, type V } from './skladacz.ts';

/** Stroje z własnym dołem (spódnica, poły, gołe nogi) zamiast spodni. */
const KIECKI = new Set<Stroj>(['sukienka', 'dluga', 'slubna', 'habit', 'sutanna', 'kontusz', 'szlafrok', 'szata']);
export const wKiecce = (r: Rola) => KIECKI.has(r.stroj) || (r.stroj === 'fartuch' && (r.sylw === 'k' || r.sylw === 'gk'));
/** Jaki dół należy do stroju. */
export const DOLY: Partial<Record<Stroj, string>> = { plazowy: 'plazowy-dol', zbroja: 'zbroja-dol' };
/** Gdy stroju nie ma na tę sylwetkę, bierzemy najbliższy krój. */
const ZAMIAST: Record<Sylwetka, Stroj[]> = { m: ['koszula'], g: ['kurtka', 'koszula'], c: ['kamizelka', 'koszula'], k: ['bluzka'], gk: ['sukienka'] };
export const dobierz = (s: Sylwetka, stroj: Stroj): Stroj => (uszyty(s, stroj) ? stroj : ZAMIAST[s].find(q => uszyty(s, q)) ?? stroj);

/** Odmiany munduru: straż, kolej, ochrona, galowy górniczy. */
type Sluzba = 'straz' | 'kolej' | 'ochrona' | 'gala';
const SLUZBY: Record<string, Sluzba> = { naczelnik: 'straz', kierowcaosp: 'straz', kacper: 'straz', konduktor: 'kolej', dyzurny: 'kolej', soki: 'ochrona', stasiu: 'ochrona', ewald: 'gala' };
/** Nadruki na plecach. */
const NADRUKI: Record<string, string> = { soki: 'STRAŻ', stasiu: 'OCHRONA', kacper: 'OSP', kierowcaosp: 'OSP', ratownik: 'RATOWNIK', kurier: 'KURIER' };
const PATKI: Record<Sluzba, string> = { straz: '#6e2a2c', kolej: '#6b2d33', ochrona: '#2a2d35', gala: '#6b5528' };

/** Barwy gniazd zależne od stroju. */
export function farbuj(f: Farby, r: Rola, L: Look, id: string, przygas: (hex: string, nas?: number, jas?: number, brud?: number) => Color) {
  const k2 = (d: string) => (r.kol2 ? przygas(r.kol2, 0.7, 0.9, 0.06) : new Color(d)), kosz = (d: string) => (r.koszula ? przygas(r.koszula, 0.7, 0.92, 0.05) : new Color(d));
  switch (r.stroj) {
    case 'mundur': f[3].multiplyScalar(1.75); f[4].multiplyScalar(1.45); f[9] = k2(PATKI[SLUZBY[id] ?? 'kolej']); f[8] = kosz('#aaa595'); break;
    case 'kontusz': f[9] = k2('#8d7b4f'); f[8] = kosz('#a9a390'); f[5] = f[3].clone().lerp(new Color('#7a6233'), 0.6); if (!r.butyKol) f[6] = new Color('#6b5128'); break;
    case 'dres': f[9] = k2('#1d1f27'); f[8] = kosz('#b7b2a6'); break;
    case 'odblask': f[3] = przygas(L.top, 0.82, 1.08, 0.04); f[8] = r.koszula ? kosz('') : k2('#39424e'); f[9] = f[8].clone().multiplyScalar(0.6); break;
    case 'plazowy': f[8] = BOSO.has(id) ? f[1] : kosz('#b3ae9f'); f[9] = BOSO.has(id) ? f[1] : k2('#5b3a3a'); if (!r.butyKol) f[6] = new Color(BOSO.has(id) ? '#4a3a2a' : '#5a3d26'); break;
    case 'szlafrok': if (!r.butyKol) f[6] = new Color('#3a3f4a'); f[9] = r.kol2 ? k2('') : f[3].clone().multiplyScalar(0.62); f[8] = kosz('#b3ae9f'); break;
    case 'szata': f[9] = r.kol2 ? k2('') : f[3].clone().lerp(new Color('#3a1f3a'), 0.55); f[5] = new Color('#8d7440'); break;
    case 'zbroja': f[9] = k2('#5b5346'); f[8] = kosz('#8f8878'); break;
    case 'skora': f[9] = k2('#1d1815'); f[8] = kosz('#8a8577'); break;
  }
}
type But = NonNullable<Rola['buty']> | 'sandaly' | 'klapki';
const BUTY: Partial<Record<Stroj, But>> = { mundur: 'robocze', dres: 'trampki', odblask: 'robocze', zbroja: 'robocze' };
/** Jakie buty. Na plaży i w szlafroku zawsze sandały albo klapki, bo do gołej łydki inne nie pasują. */
export const obuj = (r: Rola, id: string): But => (r.stroj === 'szlafrok' || BOSO.has(id) ? 'klapki' : r.stroj === 'plazowy' ? 'sandaly' : r.buty ?? BUTY[r.stroj] ?? 'polbuty');
/** Do koszulki i spodenek chodzą bez skarpet. */
const BOSO = new Set(['ratownik']);

/** Litery 3×5 na nadruki: wiersze od góry, bity od lewej. */
const LITERY: Record<string, string> = { A: '010101111101101', C: '011100100100011', E: '111100110100111', H: '101101111101101', I: '111010010010111', K: '101101110101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', W: '101101101111101', Z: '111001010100111', Ż: '111001010100111' };
const MOSIADZ = '#a3873e', CYNA = '#96948b';
const sc = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** Szablon krawiecki jednej osoby: promienie wokół tułowia, rąk i nóg. */
class Szablon {
  readonly k: Krawiec; readonly q: (n: string) => V; readonly bark: V; readonly lok: V; readonly nad: V; readonly szy: number; readonly gruby: boolean; readonly R: number; readonly kl: number; readonly szyR: number;
  constructor(k: Krawiec, kosc: (n: string) => V, s: Sylwetka) { this.k = k; this.q = kosc; this.bark = kosc('ramieL'); this.lok = kosc('przedL'); this.nad = kosc('dlonL'); this.szy = kosc('szyja')[1]; this.gruby = s === 'g' || s === 'gk'; this.R = { m: 0.05, k: 0.041, g: 0.061, gk: 0.054, c: 0.038 }[s]; this.szyR = SZYJA[s]; this.kl = { m: 0.158, k: 0.126, g: 0.196, gk: 0.162, c: 0.128 }[s]; }
  przod(x: number, y: number) { return this.k.traf([x, y, -0.03], [0, 0, 1], 0.42, false); }
  tyl(x: number, y: number) { return this.k.traf([x, y, 0.03], [0, 0, -1], 0.42, false); }
  /** Pas dookoła tułowia. pochyl: o ile z przodu niżej. od, dok: wycinek w radianach (0 przód). */
  opaska(y: number, w: number, o: Partial<Bryla> & { pochyl?: number; n?: number; gr?: number; kol?: number[]; barwa?: (i: number, k: number) => string | null; od?: number; dok?: number; fala?: (t: number) => number } = {}) { const a0 = o.od ?? -Math.PI, a1 = o.dok ?? Math.PI; this.k.tasma((t, u) => { const a = a0 + (a1 - a0) * t, yy = y + u * w - (o.pochyl ?? 0) * Math.cos(a) + (o.fala?.(t) ?? 0); return [[0, yy, -0.004], [Math.sin(a), 0, Math.cos(a)]]; }, { n: o.n ?? 24, max: 0.4, rece: false, ...o }); return this; }
  /** Oś ręki w miejscu s (0 bark, 1 łokieć, 2 nadgarstek) i dwa kierunki w poprzek: na zewnątrz i w przód. */
  os(str: 1 | -1, s: number): { c: V; e: V; f: V } { const [a, b, t] = s < 1 ? [this.bark, this.lok, s] : [this.lok, this.nad, s - 1], c = sc(a, b, t), d: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), e: V = [-d[1] / l, d[0] / l, 0]; return { c: [c[0] * str, c[1], c[2]], e: [e[0] * str, e[1], 0], f: [0, 0, 1] }; }
  /** Obręcz na rękawie. */
  obrecz(str: 1 | -1, s: number, w: number, o: Partial<Bryla> & { n?: number; gr?: number; max?: number } = {}) { const l = s < 1 ? Math.hypot(this.lok[0] - this.bark[0], this.lok[1] - this.bark[1]) : Math.hypot(this.nad[0] - this.lok[0], this.nad[1] - this.lok[1]); this.k.tasma((t, u) => { const { c, e, f } = this.os(str, s + (u * w) / l), a = t * Math.PI * 2; return [c, [e[0] * Math.cos(a) + f[0] * Math.sin(a), e[1] * Math.cos(a), f[2] * Math.sin(a)]]; }, { n: o.n ?? 12, max: this.R * 2.4, ...o }); return this; }
  /** Lampas wzdłuż rękawa: bok to przesunięcie w przód (m). */
  lampasReki(str: 1 | -1, od: number, dok: number, bok: number, w: number, o: Partial<Bryla> & { n?: number; gr?: number } = {}) { this.k.tasma((t, u) => { const s = od + (dok - od) * t, { c, e } = this.os(str, s), z = bok + u * w; return [[c[0], c[1], c[2] + z], e]; }, { n: o.n ?? 12, max: this.R * 2.4, ...o }); return this; }
  /** Lampas na nogawce od biodra do kostki. */
  lampasNogi(str: 1 | -1, y0: number, y1: number, bok: number, w: number, o: Partial<Bryla> & { n?: number; gr?: number } = {}) { const X = this.q('udoL')[0]; this.k.tasma((t, u) => [[X * str, y0 + (y1 - y0) * t, bok + u * w], [str, 0, 0]] as Promien, { n: o.n ?? 12, max: 0.16, rece: false, strona: str, ...o }); return this; }
  /** Pas na nodze. */
  podwiazka(str: 1 | -1, y: number, w: number, o: Partial<Bryla> & { n?: number; gr?: number; kol?: number[]; od?: number; dok?: number } = {}) { const X = this.q('udoL')[0], a0 = o.od ?? -Math.PI, a1 = o.dok ?? Math.PI; this.k.tasma((t, u) => { const a = a0 + (a1 - a0) * t; return [[X * str, y + u * w, 0], [Math.sin(a), 0, Math.cos(a)]]; }, { n: o.n ?? 12, max: 0.14, rece: false, strona: str, ...o }); return this; }
  /** Klapka kieszeni: naszyty płatek z podwiniętym brzegiem. */
  klapka(x: number, y: number, w: number, h: number, o: Partial<Bryla> & { gr?: number; n?: number } = {}) { const jasny = o.col ?? '#e4e0d8', ciemny = '#4c4843'; this.k.tasma((t, u) => { const k = t < 0.5 ? t * 1.6 : 0.8 + (t - 0.5) * 0.4; return [[x + u * w, y + h - (k * 2 + 0.3 * (1 - Math.abs(u)) * k) * h, -0.03], [0, 0, 1]]; }, { n: 2, kol: [-0.9, 0, 0.9], max: 0.42, rece: false, gr: 0.0075, slot: 3, gloss: 0.15, barwa: i => (i ? ciemny : jasny), ...o }); return this; }
  /** Pasek po przodzie albo plecach przez podane punkty (x, y). */
  smuga(pts: [number, number][], w: number, o: Partial<Bryla> & { tyl?: boolean; n?: number; gr?: number; kol?: number[] } = {}) { const L = pts.length - 1, at = (t: number): [number, number, number, number] => { const x = t * L, i = Math.min(L - 1, Math.floor(x)), k = x - i, a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [a[0] + dx * k, a[1] + dy * k, dx / l, dy / l]; }; this.k.tasma((t, u) => { const [x, y, dx, dy] = at(t); return [[x - dy * u * w, y + dx * u * w, o.tyl ? 0.03 : -0.03], [0, 0, o.tyl ? -1 : 1]]; }, { n: o.n ?? L * 5, max: 0.42, rece: false, ...o }); return this; }
  /** Pas przez bark: z przodu w (x0, y0), po wierzchu ramienia, na plecy do (x1, y1). */
  przezBark(str: 1 | -1, x0: number, y0: number, xb: number, x1: number, y1: number, w: number, o: Partial<Bryla> & { n?: number; gr?: number } = {}) { const c: V = [0, this.szy - 0.1, -0.005]; this.k.tasma((t, u) => { const a = Math.PI * (1.18 * t - 0.09), prz = Math.cos(a), g = Math.max(0, Math.sin(a)); if (t < 0.36) { const k = t / 0.36; return [[str * (x0 + (xb - x0) * k + u * w), y0 + (c[1] + 0.03 - y0) * k, -0.02], [0, 0.0, 1]]; } if (t > 0.64) { const k = (t - 0.64) / 0.36; return [[str * (xb + (x1 - xb) * k + u * w), c[1] + 0.03 + (y1 - c[1] - 0.03) * k, 0.02], [0, 0, -1]]; } const k = (t - 0.36) / 0.28, b = Math.PI * k; void prz; void g; return [[str * (xb + u * w), c[1] + 0.03, c[2]], [0, Math.sin(b), Math.cos(b)]]; }, { n: o.n ?? 16, max: 0.4, rece: false, ...o }); return this; }
  /** Nadruk z liter na plecach albo piersi. */
  nadruk(txt: string, y: number, h: number, kol: string, o: { tyl?: boolean; tlo?: string; slot?: number; szer?: number; gloss?: number; odbl?: number } = {}) {
    const zn = [...txt], K = zn.length * 4 + 1, W = 8, w = o.szer ?? (h / 5) * K * 0.5 * 1.1, us = Array.from({ length: K + 1 }, (_, i) => -0.97 + (1.94 * i) / K), jest = (i: number, k: number) => { const z = Math.floor((k - 1) / 4), kk = (k - 1) % 4; if (i === 0 && kk === 1 && zn[z] === 'Ż') return true; if (k < 1 || kk === 3 || i < 2 || i > 6 || z >= zn.length) return false; return LITERY[zn[z]]?.[(i - 2) * 3 + kk] === '1'; };
    this.k.tasma((t, u) => [[(o.tyl ? -u : u) * w, y + h / 2 + (h / 5) * 2 - t * h * 1.6, o.tyl ? 0.03 : -0.03], [0, 0, o.tyl ? -1 : 1]], { n: W, kol: us, max: 0.42, rece: false, gr: 0.0045, slot: o.slot, gloss: o.gloss ?? 0.25, odbl: o.odbl, barwa: (i, k) => (jest(i, k - 1) ? kol : o.tlo ?? null) }); return this;
  }
}

/** Patka na rogu kołnierza i pagon na barku. */
function pagon(z: Szablon, s: 1 | -1, o: { kol?: string; slot?: number; belki: number; belkaKol: string; guzik: string }) {
  const y = z.bark[1] - 0.06, x0 = z.szy * 0 + z.R * 1.5, x1 = z.bark[0] + 0.012, zc = -0.004; z.k.tasma((t, u) => [[s * (x0 + (x1 - x0) * t), y, zc + u * 0.027 * (t < 0.06 ? 0.8 : 1)], [0, 1, 0]], { n: 5, max: 0.25, gr: 0.0095, slot: o.slot ?? 3, col: o.kol ?? '#d8d4cc', gloss: 0.3 });
  for (let i = 0; i < o.belki; i++) z.k.tasma((t, u) => [[s * (x1 - 0.022 - i * 0.017 + u * 0.004), y, zc + (t * 2 - 1) * 0.019], [0, 1, 0]], { n: 2, max: 0.25, gr: 0.0125, col: o.belkaKol, gloss: 0.7 }); z.k.guzik(z.k.traf([s * (x0 + 0.014), y, zc], [0, 1, 0], 0.25), 0.007, { col: o.guzik });
}
/** Zwisający koniec pasa: wstęga po spódnicy zakończona frędzlami. */
function koniec(z: Szablon, x: number, y0: number, dl: number, w: number, o: Partial<Bryla> & { gr?: number; barwa?: (i: number, k: number) => string | null; kol?: number[]; n?: number; fredzle?: string | null; fSlot?: number; skos?: number } = {}) {
  const xx = (t: number) => x + (o.skos ?? 0) * t; z.k.tasma((t, u) => [[xx(t) + u * w * (0.86 + 0.14 * t), y0 - dl * t, 0], [0, 0, 1]], { n: o.n ?? 8, max: 0.45, rece: false, gr: 0.013, ...o }); if (o.fredzle === null) return; const pts: (Punkt | null)[] = []; for (let i = 0; i < 7; i++) pts.push(z.k.traf([xx(1) + w * (-0.9 + (1.8 * i) / 6), y0 - dl + 0.004, 0], [0, 0, 1], 0.45, false)); z.k.fredzle(pts, 0.05, 0.0062, { col: o.fredzle ?? '#ffffff', slot: o.fSlot, odch: 0.012, falowanie: 0.12 });
}

type Robota = (z: Szablon, r: Rola, id: string) => void;
const mundur: Robota = (z, r, id) => {
  const sl = SLUZBY[id] ?? 'kolej', K = z.k, zl = sl === 'straz' ? CYNA : MOSIADZ, tl = z.gruby ? z.q('miednica')[1] + 0.045 : z.q('kreg1')[1], pochyl = z.gruby ? 0.032 : 0.004, dol = z.q('udoL')[1] - 0.05, ile = sl === 'gala' ? 0 : 5, y1 = z.szy - 0.07;
  // pas główny i klamra
  z.opaska(tl, sl === 'ochrona' ? 0.023 : 0.021, { col: sl === 'straz' ? '#3a2a1e' : '#17130f', gloss: 0.55, gr: 0.009, pochyl }); const P = z.przod(0.006, tl - pochyl); if (sl === 'ochrona') K.plytka(P, 0.052, 0.04, 0.012, { col: '#141416', gloss: 0.4, ponad: 0.01 }); else K.plytka(P, 0.056, 0.046, 0.007, { col: zl, gloss: 0.8, ponad: 0.011 }).plytka(P, 0.04, 0.03, 0.006, { col: sl === 'straz' ? '#6a6862' : '#6f5a28', gloss: 0.7, ponad: 0.014 });
  for (let i = 0; i < ile; i++) { const y = y1 - (i * (y1 - tl - 0.045)) / (ile - 1); K.guzik(z.przod(0.007, y), 0.0105, { col: zl, gloss: 0.85 }); } if (!z.gruby) K.guzik(z.przod(0.007, (tl + dol) / 2 + 0.01), 0.0105, { col: zl, gloss: 0.85 });
  for (const s of [1, -1] as const) { const x = s * z.kl * 0.52, y = z.q('kreg2')[1] + 0.055; if (sl !== 'gala') { z.klapka(x, y + 0.036, 0.043, 0.014, { col: '#ece8e0' }); const g = z.przod(x, y + 0.028); K.guzik(g ? { ...g, p: [g.p[0], g.p[1], g.p[2] + 0.007] } : g, 0.0072, { col: zl }); if (!z.gruby) z.klapka(s * z.q('udoL')[0] * 1.02, dol + 0.105, 0.05, 0.015, { col: '#ece8e0' }); } if (sl !== 'ochrona') pagon(z, s, { belki: sl === 'straz' ? 3 : sl === 'gala' ? 2 : 2, belkaKol: zl, guzik: zl, slot: 9, kol: '#ffffff' }); else pagon(z, s, { belki: 0, belkaKol: zl, guzik: '#1c1c1e' }); z.lampasNogi(s, tl - 0.1, 0.09, -0.002, sl === 'ochrona' ? 0.004 : 0.009, { slot: 9, col: sl === 'ochrona' ? '#b8b4ac' : '#ffffff', gr: 0.0035, gloss: 0.25 }); }
  if (sl === 'gala') { stojka(K.S, r.sylw, z.q('szyja'), z.q('kreg2'), { slot: 3, ton: '#d8d4cc', wys: 0.044 }); for (const s of [1, -1] as const) z.smuga([[s * 0.014, z.szy - 0.028], [s * 0.05, z.szy - 0.022]], 0.013, { slot: 9, gr: 0.012, gloss: 0.3, n: 3 }); // dwa rzędy guzików, złote wypustki, galony na mankietach i sznur z kutasem
    for (const s of [1, -1] as const) { for (let i = 0; i < 6; i++) { const t = i / 5, y = y1 + 0.004 - t * (y1 - tl - 0.05); K.guzik(z.przod(s * (0.078 - 0.03 * t), y), 0.0105, { col: zl, gloss: 0.88 }); } z.smuga([[s * 0.098, y1 + 0.022], [s * 0.088, y1 - 0.08], [s * 0.058, tl + 0.03]], 0.0032, { col: zl, gloss: 0.75, gr: 0.005 }); for (const q of [1.6, 1.68]) z.obrecz(s, q, 0.005, { col: zl, gloss: 0.7, gr: 0.0055 }); for (let i = 0; i < 3; i++) { const { c, e } = z.os(s, 1.76 + i * 0.05); K.guzik(K.traf([c[0], c[1], c[2] - 0.012], [e[0], e[1], -0.35], z.R * 2.4), 0.006, { col: zl }); } }
  } else if (sl === 'ochrona') { // krótkofalówka, naszywki, nadruk
    K.plytka(z.przod(-z.kl * 0.52, z.q('kreg2')[1] + 0.12), 0.066, 0.02, 0.004, { col: '#8d8a80', gloss: 0.3, ponad: 0.004 }); z.nadruk(NADRUKI[id] ?? 'OCHRONA', z.q('kreg2')[1] + 0.075, 0.05, '#8f8c80', { tyl: true, tlo: '#15161a', szer: z.kl * 0.78 }); const a = 1.25, Q = K.traf([0, tl, 0], [Math.sin(a), 0, Math.cos(a)], 0.4, false); K.plytka(Q, 0.044, 0.085, 0.03, { col: '#16171a', gloss: 0.35, ponad: 0.022 }).przyszyj(Q, new CylinderGeometry(0.004, 0.005, 0.07, 6).translate(0.012, 0.075, 0), { col: '#101012', ponad: 0.022 }).plytka(Q, 0.03, 0.026, 0.004, { col: '#46483f', gloss: 0.5, ponad: 0.039 }); K.plytka(K.traf([0, tl - 0.012, 0], [Math.sin(-1.2), 0, Math.cos(-1.2)], 0.4, false), 0.058, 0.055, 0.026, { col: '#1a1816', gloss: 0.4, ponad: 0.018 });
    for (const s of [1, -1] as const) { const { c, e } = z.os(s, 0.42); K.plytka(K.traf(c, e, z.R * 2.4), 0.05, 0.044, 0.004, { slot: 9, col: '#d0ccc4', gloss: 0.3, ponad: 0.004 }).plytka(K.traf(c, e, z.R * 2.4), 0.034, 0.008, 0.004, { col: '#8f8c80', ponad: 0.007 }); }
  } else { for (const s of [1, -1] as const) { z.obrecz(s, 1.67, 0.0055, { col: zl, gloss: 0.65, gr: 0.0055 }); if (sl === 'straz') z.obrecz(s, 1.6, 0.003, { slot: 9, gr: 0.005 }); }
    if (sl === 'kolej') { const a = z.przod(z.kl * 0.52, z.q('kreg2')[1] + 0.082), b = z.przod(0.012, z.q('kreg2')[1] + 0.03); if (a && b) K.S.bryla(rura([a.p.map((v, i) => v + (i === 2 ? 0.01 : 0)) as V, [(a.p[0] + b.p[0]) / 2, Math.min(a.p[1], b.p[1]) - 0.025, Math.max(a.p[2], b.p[2]) + 0.012], b.p.map((v, i) => v + (i === 2 ? 0.01 : 0)) as V], [0.0028], [0.0028], 5, 12), 'kreg2', { col: MOSIADZ, gloss: 0.8, at: z.q('kreg2').map(v => -v) as V }); }
    if (sl === 'straz' && NADRUKI[id]) z.nadruk(NADRUKI[id], z.q('kreg2')[1] + 0.075, 0.06, '#97948a', { tyl: true, odbl: 0.5 });
    if (id === 'naczelnik') { // srebrny sznur od barku do guzika
      const a = K.traf([z.bark[0] - 0.03, z.bark[1] - 0.06, 0.012], [0, 1, 0.12], 0.25), at = z.q('kreg2').map(v => -v) as V; for (const [dy, dx] of [[0, 0], [0.05, 0.02]]) { const b = z.przod(0.03, y1 - 0.03 - dy * 0.3), m = z.przod(z.kl * 0.72 - dx, z.q('kreg2')[1] + 0.03 - dy); if (a && b && m) K.S.bryla(rura([[a.p[0], a.p[1] + 0.004, a.p[2]], [a.p[0] + 0.004, a.p[1] - 0.055, (z.przod(a.p[0], a.p[1] - 0.055)?.p[2] ?? 0.1) + 0.012], [m.p[0], m.p[1], m.p[2] + 0.014], [(m.p[0] + b.p[0]) / 2, (m.p[1] + b.p[1]) / 2 - 0.02, Math.max(m.p[2], b.p[2]) + 0.012], [b.p[0], b.p[1], b.p[2] + 0.008]], [0.0052], [0.0052], 6, 22), 'kreg2', { col: '#8f8d84', gloss: 0.6, at }); } }
  }
  void r;
};
/** Pas kontuszowy: złote brzegi, poprzeczne prążki i rzucik na przygaszonym tle. */
const tkany = (tlo: string, rzut: string) => (i: number, k: number) => (k === 0 || k === 5 ? '#a5874a' : i % 5 === 0 ? '#93783f' : i % 5 === 1 || i % 5 === 4 ? tlo : (i % 5 === 2 || i % 5 === 3) && (k === 2 || k === 3) ? rzut : k === 1 || k === 4 ? '#8a6f3e' : tlo);
const kontusz: Robota = (z, r) => {
  const K = z.k, tl = z.gruby ? z.q('miednica')[1] + 0.045 : z.q('kreg1')[1] - 0.005, pochyl = z.gruby ? 0.03 : 0.004, w = 0.046, kol = [-0.84, -0.46, 0, 0.46, 0.84], cz = K.S.farby[3], w2 = cz.r > cz.g * 1.25 ? tkany('#37483f', '#7a3a30') : tkany('#6b2f2c', '#3d5046'), brz = (y: number) => (y > tl ? 0.034 + 0.3 * Math.min(1, Math.max(0, (y - tl) / (z.szy - tl))) * (y - tl) : 0.034 + 0.16 * (tl - y));
  for (let i = 0; i < 11; i++) { const y = z.szy - 0.03 - i * 0.034; if (y < tl + w + 0.012) break; K.guzik(z.przod(0, y), 0.0072, { col: MOSIADZ, gloss: 0.85 }); }
  for (const s of [1, -1] as const) { const pts: [number, number][] = []; for (let i = 0; i <= 5; i++) { const y = z.szy - 0.04 - (i * (z.szy - 0.04 - tl)) / 5; pts.push([s * (brz(y) + 0.008), y]); } z.smuga(pts, 0.0085, { col: '#8d7440', gloss: 0.5, gr: 0.005, n: 9 }); const d: [number, number][] = []; for (let i = 0; i <= 6; i++) { const y = tl - 0.02 - (i * (tl - 0.31)) / 6; d.push([s * (brz(y) + 0.008), y]); } z.smuga(d, 0.0085, { col: '#8d7440', gloss: 0.5, gr: 0.005, n: 9 }); }
  z.opaska(tl, w, { n: 35, kol, barwa: w2, gloss: 0.42, gr: 0.012, pochyl }); koniec(z, 0.085, tl - w * 0.6 - pochyl, 0.24, 0.034, { kol, barwa: w2, gloss: 0.42, n: 10, fredzle: '#a88a48', skos: 0.012, gr: 0.018 }); koniec(z, 0.05, tl - w * 0.6 - pochyl, 0.17, 0.032, { kol, barwa: w2, gloss: 0.42, n: 7, fredzle: '#a88a48', skos: -0.02, gr: 0.014 });
  const P = z.przod(0.068, tl - pochyl); K.przyszyj(P, new SphereGeometry(1, 10, 7).scale(0.026, 0.042, 0.016), { col: '#a5703c', gloss: 0.4, ponad: 0.016 });
  // spinka pod szyją
  const G = z.przod(0, z.szy - 0.042); K.przyszyj(G, new CylinderGeometry(0.019, 0.021, 0.008, 12).rotateX(Math.PI / 2), { col: MOSIADZ, gloss: 0.85, ponad: 0.008 }).guzik(G ? { ...G, p: [G.p[0], G.p[1], G.p[2] + 0.012] } : null, 0.0095, { col: '#5e1f28', gloss: 0.95 }); if (!r.koszula) stojka(K.S, r.sylw, z.q('szyja'), z.q('kreg2'), { slot: 9, wys: 0.034, gloss: 0.3 });
};
const dres: Robota = (z, r, id) => {
  const y0 = z.q('miednica')[1]; for (const s of [1, -1] as const) { for (const b of [-0.0115, 0.0115]) { z.lampasReki(s, 0.1, 1.74, b, 0.0058, { slot: 8, gloss: 0.3, gr: 0.0035, n: 18 }); z.lampasNogi(s, y0 - 0.06, 0.115, b, 0.0058, { slot: 8, gloss: 0.3, gr: 0.0035, n: 16 }); } z.podwiazka(s, 0.105, 0.016, { slot: 9, gloss: 0.12, gr: 0.003 }); }
  const yk = z.q('kreg2')[1] + 0.085, br = z.bark[0] - 0.012; for (const tyl of [false, true]) { const pts: [number, number][] = []; for (let i = 0; i <= 8; i++) { const x = br * (-1 + i / 4); pts.push([x, yk + 0.36 * Math.max(0, Math.abs(x) - 0.02) * (tyl ? 0.4 : 1)]); } z.smuga(pts, 0.0052, { slot: 8, gloss: 0.3, gr: 0.0042, tyl, n: 14 }); }
  z.smuga([[0, z.szy - 0.082], [0, y0 + 0.02]], 0.005, { col: '#8a867a', gloss: 0.8, gr: 0.006, n: 12 }); z.k.plytka(z.przod(0, z.szy - 0.095), 0.011, 0.026, 0.006, { col: '#a19c8e', gloss: 0.85, ponad: 0.009 }); void r; void id;
};
const odblask: Robota = (z, r, id) => {
  const y0 = z.q('miednica')[1], yk = z.q('kreg1')[1], o = { col: '#a9aca8', gloss: 0.72, odbl: 1, gr: 0.0048 }, pod = { slot: 3, col: '#5e4a34', gloss: 0.3, gr: 0.0034 };
  for (const y of [y0 - 0.012, yk + 0.06]) z.opaska(y, 0.026, { ...pod, n: 26, pochyl: z.gruby ? 0.012 : 0 }).opaska(y, 0.018, { ...o, n: 26, pochyl: z.gruby ? 0.012 : 0 }); for (const s of [1, -1] as const) z.przezBark(s, z.kl * 0.6, yk + 0.08, z.kl * 0.8, z.kl * 0.6, yk + 0.08, 0.026, pod).przezBark(s, z.kl * 0.6, yk + 0.08, z.kl * 0.8, z.kl * 0.6, yk + 0.08, 0.018, o);
  z.smuga([[0.004, z.q('kreg2')[1] + 0.02], [0.004, y0 - 0.055]], 0.0045, { slot: 3, col: '#5a5048', gr: 0.0055, n: 12 }); if (NADRUKI[id]) z.nadruk(NADRUKI[id], z.q('kreg2')[1] + 0.04, 0.05, '#2a2824', { tyl: true }); else z.k.plytka(z.przod(-z.kl * 0.5, z.q('kreg2')[1] + 0.02), 0.05, 0.034, 0.003, { col: '#8f8b7c', gloss: 0.5, ponad: 0.006 }); void r;
};
/** Ściągacz pod szyją koszulki: idzie dokładnie po brzegu dekoltu. */
function sciagacz(z: Szablon, o: Partial<Bryla>) {
  const Rs = z.szyR + 0.022, D = (p: V) => Math.hypot(p[0], (p[1] - z.szy - 0.016) * 1.05, (p[2] - 0.02) * 0.55) - Rs, n = 20, kat: number[] = [], c: V = [0, z.szy - 0.1, 0], kier = (a: number, e: number): V => [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; let lo = 0.12, hi = 1.25; for (let q = 0; q < 6; q++) { const e = (lo + hi) / 2, P = z.k.traf(c, kier(a, e), 0.3, false); if (P && D(P.p) > 0) lo = e; else hi = e; } kat.push((lo + hi) / 2); } for (let q = 0; q < 2; q++) for (let i = 0; i < n; i++) kat[i] = (kat[(i + n - 1) % n] + kat[i] * 2 + kat[(i + 1) % n]) / 4; kat[n] = kat[0];
  z.k.tasma((t, u) => { const i = Math.round(t * n); return [c, kier((i / n) * Math.PI * 2, kat[i] - 0.05 + u * 0.085)]; }, { n, max: 0.3, rece: false, gr: 0.0055, ...o });
}
const plazowy: Robota = (z, r, id) => {
  sciagacz(z, { slot: 3, col: '#bdb8b0', gloss: 0.1 }); if (!BOSO.has(id)) for (const s of [1, -1] as const) z.podwiazka(s, 0.148, 0.078, { slot: 8, gloss: 0.08, n: 11, kol: [-0.6, -0.2, 0.2, 0.5, 0.94], gr: 0.006 }).podwiazka(s, 0.205, 0.0165, { slot: 8, col: '#e8e4dc', gloss: 0.08, gr: 0.0105, n: 11 }).podwiazka(s, 0.206, 0.0045, { slot: 9, gr: 0.0125, n: 11 });
  if (NADRUKI[id]) { z.nadruk(NADRUKI[id], z.q('kreg2')[1] + 0.075, 0.05, '#c2bdb0', { tyl: true, szer: z.kl * 0.8 }); } void r;
};
/** Szalowy kołnierz: wstęga od pasa po brzegu rozcięcia, wokół karku i z powrotem. brz(y): odległość brzegu od środka. */
function szalowy(z: Szablon, yb: number, brz: (y: number, s: 1 | -1) => number, w: number, o: Partial<Bryla> & { gr?: number }) {
  const yg = z.szy - 0.045, R = z.R * 1.05 + 0.012; for (const s of [1, -1] as const) z.k.tasma((t, u) => { if (t < 0.62) { const k = t / 0.62, y = yb + (yg - yb) * k, ww = w * (0.35 + 0.65 * Math.min(1, k * 3)); return [[s * (brz(y, s) + ww + u * ww), y, -0.03], [0, 0, 1]]; } const k = (t - 0.62) / 0.38, a = Math.PI * (0.32 + 0.7 * k), r = R + w * (1 + u) * (0.95 - 0.1 * k); return [[s * Math.sin(a) * r, z.szy - 0.16, -0.008 + Math.cos(a) * r], [0, 1, 0]]; }, { n: 16, kol: [-0.86, 0, 0.86], max: 0.42, rece: false, gr: 0.012, gloss: 0.1, ...o });
}
const szlafrok: Robota = (z, r) => {
  const K = z.k, tl = z.gruby ? z.q('miednica')[1] + 0.05 : z.q('kreg1')[1] - 0.005, pochyl = z.gruby ? 0.03 : 0.004, b: Partial<Bryla> = { slot: 9, col: '#e8e4dc', gloss: 0.08 }, yb = tl + 0.05; szalowy(z, yb - 0.012, (y, s) => 0.31 * Math.max(0, y - yb) - 0.011 + s * (0.012 - 0.03 * (1 - Math.min(1, Math.max(0, (y - yb) / (z.szy - yb))))), 0.028, { slot: 9, col: '#f2eee6' }); z.opaska(tl, 0.021, { ...b, n: 26, gr: 0.012, kol: [-0.8, 0, 0.8], pochyl }); koniec(z, 0.05, tl - pochyl, 0.27, 0.017, { ...b, skos: 0.015, fSlot: 9, gr: 0.018 }); koniec(z, 0.02, tl - pochyl, 0.2, 0.017, { ...b, skos: -0.022, fSlot: 9, gr: 0.018 });
  const P = z.przod(0.036, tl - pochyl); K.przyszyj(P, new SphereGeometry(1, 10, 7).scale(0.03, 0.022, 0.016), { ...b, ponad: 0.02, kat: 0.3 }).przyszyj(P, new TorusGeometry(0.02, 0.009, 6, 12).scale(1.5, 0.8, 1).translate(-0.034, 0.004, 0), { ...b, ponad: 0.018, kat: -0.25 }).przyszyj(P, new TorusGeometry(0.02, 0.009, 6, 12).scale(1.5, 0.8, 1).translate(0.034, 0.004, 0), { ...b, ponad: 0.018, kat: 0.35 }); void r;
};
const szata: Robota = (z, r) => {
  const K = z.k, tl = z.q('kreg1')[1] + 0.01, szal = (a: number, prz: boolean) => z.szy - 0.03 - 0.34 * a - (prz ? 0.1 * Math.exp(-((a / 0.1) ** 2)) : 0.2 * Math.exp(-((a / 0.13) ** 2))) - 0.104, X = z.bark[0] + 0.03;
  for (const prz of [true, false]) { const pts: (Punkt | null)[] = [], n = 26; for (let i = 0; i <= n; i++) { const x = X * (-1 + (2 * i) / n), a = Math.abs(x), y = szal(a, prz) + 0.006; if (prz && a < 0.035) continue; pts.push(prz ? K.traf([x, y, -0.03], [0, 0, 1], 0.4) : K.traf([x, y, 0.03], [0, 0, -1], 0.4)); } K.fredzle(pts, 0.07, 0.0066, { slot: 5, col: '#e8dcc0', gloss: 0.4, odch: 0.004, falowanie: 0.18 }); }
  z.opaska(tl, 0.024, { slot: 5, col: '#c9b28a', n: 24, gr: 0.007, gloss: 0.45, kol: [-0.85, 0, 0.85] }); const P = z.przod(0, tl); K.przyszyj(P, new CylinderGeometry(0.03, 0.033, 0.01, 14).rotateX(Math.PI / 2), { col: '#8d7440', gloss: 0.85, ponad: 0.01 }).guzik(P ? { ...P, p: [P.p[0], P.p[1], P.p[2] + 0.014] } : null, 0.016, { col: '#3f2a5a', gloss: 0.98 }); koniec(z, 0.045, tl - 0.018, 0.34, 0.02, { slot: 5, col: '#b89a6a', gloss: 0.4, skos: 0.02, fSlot: 5 });
  for (const s of [1, -1] as const) { const pts: (Punkt | null)[] = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, { c, e } = z.os(s, 1.965); pts.push(K.traf(c, [e[0] * Math.cos(a), e[1] * Math.cos(a), Math.sin(a)], z.R * 4)); } z.obrecz(s, 1.93, 0.006, { slot: 5, col: '#c9b28a', gloss: 0.5, max: z.R * 4, gr: 0.005 }); K.fredzle(pts, 0.05, 0.0055, { slot: 5, col: '#e8dcc0', gloss: 0.4, falowanie: 0.2 }); } void r;
};
const zbroja: Robota = (z, r) => {
  const K = z.k, yk = z.q('kreg1')[1], y2 = z.q('kreg2')[1], t: Partial<Bryla> = { col: '#1d1b1a', gloss: 0.25 }, zatrzask = (P: Punkt | null, w = 0.034) => K.plytka(P, w, 0.03, 0.013, { col: '#3b3d40', gloss: 0.55, ponad: 0.01 }).plytka(P, w * 0.5, 0.032, 0.012, { col: '#55585c', gloss: 0.6, ponad: 0.014 });
  for (const y of [yk + 0.055, y2 + 0.045]) { z.opaska(y, 0.013, { ...t, od: 1.35, dok: Math.PI * 2 - 1.35, n: 22, gr: 0.005 }); } for (const s of [1, -1] as const) { z.smuga([[s * 0.1, z.szy - 0.055], [-s * 0.07, yk + 0.05]], 0.012, { ...t, tyl: true, gr: 0.007, n: 14 }); z.obrecz(s, 0.62, 0.011, { ...t, gr: 0.004 }); z.podwiazka(s, z.q('lydkaL')[1] - 0.14, 0.012, { ...t, od: 1.4, dok: Math.PI * 2 - 1.4, gr: 0.004, n: 10 }).podwiazka(s, z.q('lydkaL')[1] - 0.27, 0.012, { ...t, od: 1.4, dok: Math.PI * 2 - 1.4, gr: 0.004, n: 10 }).podwiazka(s, z.q('lydkaL')[1] + 0.15, 0.012, { ...t, od: 1.4, dok: Math.PI * 2 - 1.4, gr: 0.004, n: 10 }); const X = z.q('udoL')[0]; zatrzask(K.traf([X * s, z.q('lydkaL')[1] - 0.2, 0], [s, 0, -0.35], 0.14, false), 0.022); }
  for (const s of [1, -1] as const) { z.przezBark(s, 0.104, z.szy - 0.11, 0.104, 0.1, z.szy - 0.12, 0.0125, { ...t, gr: 0.007, n: 14 }); zatrzask(z.przod(s * 0.106, z.szy - 0.1), 0.032); zatrzask(K.traf([0, yk + 0.055, 0], [s * Math.sin(1.32), 0, Math.cos(1.32)], 0.4, false), 0.036); }
  // nity z tego samego tworzywa i metka, której nie oderwano
  for (const s of [1, -1] as const) { for (const [x, y] of [[0.115, y2 + 0.13], [0.135, y2 + 0.02], [0.105, yk + 0.055]]) K.guzik(z.przod(s * x, y), 0.0075, { slot: 3, col: '#e8e6e0', gloss: 0.6 }); for (let i = 0; i < 3; i++) K.guzik(z.przod(s * 0.125, yk + 0.012 - i * 0.042), 0.006, { slot: 3, col: '#e8e6e0', gloss: 0.6 }); }
  const P = K.traf([0, yk + 0.055, 0], [-Math.sin(1.55), 0, Math.cos(1.55)], 0.4, false); K.plytka(P, 0.032, 0.05, 0.002, { col: '#b9b4a4', gloss: 0.3, ponad: 0.02, kat: 0.25 }); void r;
};
const skora: Robota = (z, r) => {
  const K = z.k, y0 = z.q('miednica')[1], yk = z.q('kreg1')[1], y2 = z.q('kreg2')[1], otw = (y: number) => (z.gruby ? 0.055 + 0.05 * Math.exp(-(((y - yk - 0.02) / 0.14) ** 2)) + 0.1 * Math.max(0, y - y2 - 0.02) : 0.045 + 0.11 * Math.max(0, y - y2));
  for (const s of [1, -1] as const) { const pts: [number, number][] = []; const yg = z.szy - 0.085; for (let i = 0; i <= 7; i++) { const y = yg - (i * (yg - y0 + 0.045)) / 7; pts.push([s * (otw(y) + 0.005), y]); } z.smuga(pts, 0.028, { slot: 3, col: '#efe8dc', gloss: 0.6, gr: 0.011, n: 16, kol: [-0.9, 0, 0.9] }).smuga(pts.map(([x, y]) => [x - s * 0.021, y]), 0.0042, { col: '#8f8a7c', gloss: 0.85, gr: 0.0145, n: 16 }); z.smuga([[s * z.kl * 0.78, yk + 0.09], [s * z.kl * 0.6, yk - 0.035]], 0.0045, { col: '#7f7a6e', gloss: 0.8, gr: 0.007, n: 5 }); K.plytka(z.przod(s * z.kl * 0.785, yk + 0.098), 0.008, 0.024, 0.005, { col: '#8a8578', gloss: 0.85, ponad: 0.01 }); z.obrecz(s, 1.86, 0.005, { slot: 3, col: '#8f8a80', gloss: 0.5, gr: 0.005 }); z.lampasReki(s, 0.0, 0.92, -0.03, 0.003, { slot: 3, col: '#6f6a62', gloss: 0.4, gr: 0.002, n: 10 }); }
  // koszula pod spodem
  for (let i = 0; i < 4; i++) K.guzik(z.przod(0, y2 + 0.06 - i * 0.07), 0.0068, { col: '#6b6152' }); z.smuga([[0.011, y2 + 0.1], [0.011, y0 - 0.02]], 0.0022, { slot: 8, col: '#a8a49c', gr: 0.003, n: 10 });
  void r;
};
/** Podomka: kobiecy fartuch z zapaską na szelkach (męski to bluza kucharza i nic się do niej nie doszywa). */
const fartuch: Robota = (z, r) => {
  if (!wKiecce(r)) return; const K = z.k, y2 = z.q('kreg2')[1], tl = z.q('kreg1')[1] + (z.gruby ? 0.02 : -0.01), dol = z.q('lydkaL')[1] - 0.03, yg = y2 + 0.075, yd = dol + 0.05, brz = (y: number) => (y > tl ? z.kl * (0.74 - 0.2 * Math.min(1, (y - tl) / 0.2)) : z.kl * 0.92 + 0.12 * (tl - y)), b: Partial<Bryla> = { slot: 9, col: '#cfc8bc', gloss: 0.12 };
  for (const s of [1, -1] as const) { const g: [number, number][] = [], d: [number, number][] = []; for (let i = 0; i <= 4; i++) { const y = yg - ((yg - tl) * i) / 4; g.push([s * brz(y), y]); } for (let i = 0; i <= 5; i++) { const y = tl - ((tl - yd) * i) / 5; d.push([s * brz(y), y]); } z.smuga(g, 0.0062, { ...b, gr: 0.006, n: 8 }).smuga(d, 0.0062, { ...b, gr: 0.006, n: 10 }).przezBark(s, z.kl * 0.5, yg - 0.004, z.kl * 0.6, -z.kl * 0.3, tl, 0.0125, { ...b, gr: 0.006, n: 16 }); K.guzik(z.przod(s * z.kl * 0.5, yg - 0.012), 0.009, { col: '#6b6152' }); }
  z.smuga([[-brz(yg), yg], [0, yg], [brz(yg), yg]], 0.008, { ...b, gr: 0.0065, n: 6 }).smuga([-1, -0.5, 0, 0.5, 1].map(k => [k * brz(yd), yd]), 0.007, { ...b, gr: 0.006, n: 10 }).opaska(tl, 0.017, { ...b, n: 24, gr: 0.009 });
  z.smuga([[-0.062, tl - 0.1], [0.062, tl - 0.1]], 0.007, { ...b, gr: 0.008, n: 5 }); for (const s of [1, -1] as const) z.smuga([[s * 0.062, tl - 0.1], [s * 0.056, tl - 0.21]], 0.0026, { ...b, col: '#8f8a80', gr: 0.005, n: 5 }); z.smuga([[-0.056, tl - 0.21], [0.056, tl - 0.21]], 0.0026, { ...b, col: '#8f8a80', gr: 0.005, n: 5 });
  // kokarda na plecach
  const P = z.tyl(0, tl); for (const s of [1, -1]) { K.przyszyj(P, new TorusGeometry(0.026, 0.009, 4, 10).scale(1.45, 0.85, 1.2).translate(0.036 * s, 0.004, 0), { ...b, ponad: 0.014, kat: 0.22 * s }); z.smuga([[s * 0.008, tl - 0.008], [s * 0.03, tl - 0.12], [s * 0.04, tl - 0.19]], 0.0105, { ...b, tyl: true, gr: 0.012, n: 8 }); } K.przyszyj(P, new SphereGeometry(1, 8, 6).scale(0.015, 0.014, 0.012), { ...b, ponad: 0.017 });
};
/** Kamizelka z wieloma kieszeniami: tylko szeroka, nosi ją filmowiec, inwestor i sąsiad. */
const kamizelka: Robota = (z, r) => {
  if (r.sylw !== 'g') return; const y2 = z.q('kreg2')[1], y1 = z.q('kreg1')[1]; for (const s of [1, -1] as const) for (const [x, y, w, h] of [[0.52, y2 + 0.045, 0.04, 0.066], [0.62, y1 - 0.03, 0.052, 0.08]] as const) { const X = s * z.kl * x; z.k.tasma((t, u) => [[X + u * w, y - t * h, -0.03], [0, 0, 1]], { n: 3, max: 0.42, rece: false, gr: 0.0085, slot: 3, col: '#e2ddd4', gloss: 0.15 }); z.klapka(X, y - 0.006, w + 0.003, 0.0135, { gr: 0.0125 }); const g = z.przod(X, y - 0.014); z.k.guzik(g ? { ...g, p: [g.p[0], g.p[1], g.p[2] + 0.012] } : g, 0.006, { col: '#4c463a' }); }
};
const ROBOTY: Partial<Record<Stroj, Robota>> = { fartuch, kamizelka, mundur, kontusz, dres, odblask, plazowy, szlafrok, szata, zbroja, skora };

/** Przyszywa do gotowego stroju wszystko, co ma mieć ostrą krawędź. */
export function wykoncz(S: Krawiec['S'], bones: Kosci, geo: ConstructorParameters<typeof Krawiec>[2], def: PersonDef, r: Rola) { const f = ROBOTY[r.stroj]; if (f) f(new Szablon(new Krawiec(S, bones, geo), n => bones.find(b => b.name === n)!.at as V, r.sylw), r, def.id); }
