import type { Skin } from '../mason.ts';
import { CZARNE, los, powies } from './bloki.ts';
import { BIEL, GRAFIT, LED, STAL } from './osiedle-okolica.ts';
import type { DressCtx } from './index.ts';

type C = CanvasRenderingContext2D;
/** Tabliczki zarządu: jeden szablon, dwa kolory, zero uczuć. */
const JASNA = { bg: '#b6bdc1', fg: '#232c35' }, CIEMNA = { bg: '#232b34', fg: '#d6dee3' }, NOTA = { bg: '#c2bfae', fg: '#2a3040', kroj: 'reka' as const };
const pisz = (c: C, t: string, x: number, y: number, px: number, w: number, f = '#232c35', kroj = '"Arial Narrow", Arial, sans-serif', waga = 800) => { c.fillStyle = f; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${waga} ${px}px ${kroj}`; c.fillText(t, x, y, w); };
/** Fototapeta z lasem: jedno drzewo za dużo i ono patrzy w obiektyw. */
const FOTOTAPETA = (c: C, W: number, H: number) => {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#a9b8ae'); g.addColorStop(0.7, '#74897a'); g.addColorStop(1, '#4a5a48'); c.fillStyle = g; c.fillRect(0, 0, W, H); for (let k = 0; k < 3; k++) for (let i = 0; i < 13 - k * 3; i++) { const x = (los(i, k, 4) * 1.1 - 0.05) * W, w = W * (0.008 + k * 0.009) * (0.8 + los(i, k, 5) * 0.6); c.fillStyle = ['#7f9186', '#55665a', '#2c3830'][k]; c.fillRect(x, 0, w, H * (0.86 + k * 0.07)); if (k) for (let q = 0; q < 5; q++) { const y = H * (0.05 + 0.13 * q + 0.05 * los(i, q, 6)); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (q % 2 ? 1 : -1) * W * 0.05, y - H * 0.05); c.lineTo(x + w, y + H * 0.012); c.fill(); } }
  c.fillStyle = '#1c251f'; c.fillRect(W * 0.7, 0, W * 0.05, H); for (const e of [-1, 1]) { c.beginPath(); c.moveTo(W * 0.725, H * 0.36); c.quadraticCurveTo(W * (0.725 + e * 0.07), H * 0.32, W * (0.725 + e * 0.1), H * 0.06); c.lineTo(W * (0.725 + e * 0.088), H * 0.06); c.quadraticCurveTo(W * (0.725 + e * 0.05), H * 0.26, W * 0.725, H * 0.26); c.fill(); } c.fillStyle = '#9fd69a'; for (const e of [-0.011, 0.011]) { c.beginPath(); c.ellipse(W * (0.725 + e), H * 0.4, W * 0.0045, H * 0.008, 0, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(230,236,232,.14)'; for (const u of [0.25, 0.5, 0.75]) c.fillRect(W * u, 0, 2, H);
};
const WYKRES = (c: C, W: number, H: number) => { c.fillStyle = '#c3c8ca'; c.fillRect(0, 0, W, H); pisz(c, 'PASYWNY DOCHÓD', W / 2, H * 0.12, H * 0.13, W * 0.9); pisz(c, 'AKTYWNY KREDYT', W / 2, H * 0.89, H * 0.13, W * 0.9, '#8a241c'); c.strokeStyle = '#6a737a'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(W * 0.1, H * (0.24 + i * 0.135)); c.lineTo(W * 0.92, H * (0.24 + i * 0.135)); c.stroke(); } c.lineWidth = H * 0.024; c.strokeStyle = '#3f6a58'; c.beginPath(); c.moveTo(W * 0.1, H * 0.74); c.lineTo(W * 0.9, H * 0.7); c.stroke(); c.strokeStyle = '#a5281c'; c.beginPath(); [[0.1, 0.72], [0.28, 0.62], [0.4, 0.66], [0.58, 0.42], [0.7, 0.46], [0.9, 0.23]].forEach(([x, y]) => c.lineTo(W * x, H * y)); c.stroke(); };
const PLAN = (c: C, W: number, H: number) => { c.fillStyle = '#b9c2c8'; c.fillRect(0, 0, W, H); c.strokeStyle = '#25303a'; c.lineWidth = 5; c.strokeRect(W * 0.12, H * 0.2, W * 0.76, H * 0.52); c.lineWidth = 2; c.strokeRect(W * 0.14, H * 0.24, W * 0.46, H * 0.44); pisz(c, 'ŁÓŻKO', W * 0.37, H * 0.46, H * 0.1, W * 0.4); pisz(c, 'reszta', W * 0.74, H * 0.46, H * 0.07, W * 0.22, '#5d6a74', undefined, 600); pisz(c, '11 M²', W / 2, H * 0.1, H * 0.13, W * 0.8); pisz(c, '= 14 M² Z OPTYMIZMEM', W / 2, H * 0.86, H * 0.11, W * 0.92, '#7a2a20'); };
/** Otwory po wiertarce. Z daleka widać, co Grzegorz wierci od czterech lat. */
const TWARZ: [number, number][] = (() => { const q: [number, number][] = []; for (let i = 0; i < 26; i++) { const u = i / 25, a = Math.PI * u; q.push([-0.36 * Math.sin(a) ** 0.8, 0.52 - u * 1.04], [0.36 * Math.sin(a) ** 0.8, 0.52 - u * 1.04]); } for (let i = 0; i < 9; i++) q.push([0, 0.46 - i * 0.045]); for (const e of [-1, 1]) for (let i = 0; i < 6; i++) q.push([e * (0.08 + i * 0.03), 0.14 + 0.035 * Math.sin((i / 5) * 3.14)], [e * (0.08 + i * 0.03), 0.12 - 0.03 * Math.sin((i / 5) * 3.14)]); for (let i = 0; i < 9; i++) q.push([-0.16 + i * 0.04, -0.2 - 0.06 * Math.sin((i / 8) * 3.14)]); return q; })();

const POKOJE: Record<string, (c: DressCtx) => void> = {
  garaz(c) {
    const { m, y0 } = c; powies(c, { w: 1.5, h: 1.24, bg: '#4f625c', rysuj: (q, W, H) => { q.fillStyle = '#4f625c'; q.fillRect(0, 0, W, H); pisz(q, '−1', W / 2, H * 0.52, H * 1.05, W * 0.95, '#c2c7b4'); } }, 8.2, 2.02, { glow: 0.2 }); powies(c, { w: 1.5, h: 0.72, txt: ['*MIEJSCE 47', 'sprzedane oddzielnie', 'od auta'], ...JASNA }, 6.4, 2.2, { glow: 0.16 });
    // kanał wentylacyjny i miejsca parkingowe wymierzone na rower
    m.box((c.xl + c.xr) / 2 + 1.2, y0 + 3.06, -4.12, c.xr - c.xl - 2.6, 0.34, 0.42, { t: 'blacha', c: '#868d92', s: 1.4 }); for (let i = 0; i < 6; i++) m.box(3.1 + i * 1.12, y0 + 3.06, -4.12, 0.05, 0.38, 0.46, STAL); for (let i = 0; i < 6; i++) m.plate(5.3 + i * 0.68, 5.36 + i * 0.68, -3.2, -0.5, y0 + 0.012, true, { t: 'tynk', c: '#a9adaa', s: 1 }); m.napis({ w: 0.5, h: 0.24, txt: ['*47'], bg: '#74787b', fg: '#c3c6c0' }, 7.0, y0 + 0.02, -0.9, { rot: [-90, 0, 0], gruba: 0.006 });
    // korzeń wrócił przez ścianę
    const K: Skin = { t: 'kora', c: '#5f4e40', s: 0.5 }; for (const [y, l, d] of [[1.5, 0.9, 0.3], [0.9, 1.3, -0.2], [2.1, 0.6, 0.2]]) m.tube([[c.xl + 0.02, y0 + y, -2.8 + d], [c.xl + l * 0.4, y0 + y - 0.1, -2.7 + d], [c.xl + l * 0.8, y0 + y - 0.32, -2.8 + d], [c.xl + l, y0 + y - 0.3, -2.66 + d]], u => 0.06 * (1.1 - u), K, 6);
  },
  komorka(c) { powies(c, { w: 1.62, h: 0.44, txt: ['*KOMÓRKA 2 M²: 39 000 ZŁ', 'światło za dopłatą'], ...JASNA }, 12.1, 2.86, { glow: 0.3 }); powies(c, { w: 0.62, h: 0.5, txt: ['*NIE', '*GŁASKAĆ', '-korzeni'], ...NOTA }, 15.52, 1.9, { rot: 3, glow: 0.3 }); },
  ochrona(c) {
    const { m, y0 } = c; powies(c, { w: 1.24, h: 0.8, txt: ['KAMER: 12', 'OCHRONIARZY: 1', '*SNU: 8 GODZIN'], ...JASNA }, 3.64, 1.98, {}); powies(c, { w: 1.7, h: 0.4, txt: ['*WIDZIMY WSZYSTKO', '-oprócz tego, co za nami'], ...CIEMNA }, 1.32, 2.5, { glow: 0.2 });
    for (let i = 0; i < 6; i++) { m.box(2.92 + i * 0.27, y0 + 2.78, -4.3, 0.2, 0.2, 0.05, GRAFIT); m.lathe([[0.085, 0], [0.085, 0.01], [0.001, 0.012]], 2.92 + i * 0.27, y0 + 2.78, -4.27, { t: 'tynk', c: '#aeb5b8', s: 0.6 }, 12, [90, 0, 0]); m.beam([2.92 + i * 0.27, y0 + 2.78, -4.25], [2.92 + i * 0.27, y0 + 2.845, -4.25], 0.008, 0.012, CZARNE); m.beam([2.92 + i * 0.27, y0 + 2.78, -4.25], [2.965 + i * 0.27, y0 + 2.78, -4.25], 0.008, 0.012, CZARNE); } // sześć stref czasowych, wszędzie trzecia w nocy
  },
  mikro(c) {
    const { m, y0 } = c; powies(c, { w: 0.92, h: 0.72, rysuj: PLAN }, 7.92, 2.3, {}); for (const [x, t] of [[5.12, 'SALON'], [6.6, 'SYPIALNIA']] as const) powies(c, { w: 0.68, h: 0.2, txt: ['*' + t], ...CIEMNA }, x, 1.52, { glow: 0.14 }); m.box(5.9, y0 + 2.5, -4.18, 2, 0.04, 0.36, BIEL); for (let i = 0; i < 9; i++) m.box(5.05 + i * 0.21, y0 + 2.67, -4.18, 0.17, 0.2 + 0.1 * los(i, 1, 2), 0.28, { t: 'tynk', c: ['#8a6a58', '#5d6b7a', '#8d8468', '#6d5a6a'][i % 4], s: 0.6 }, { rot: [0, 0, los(i, 2, 2) * 6 - 3] }); // jedyna półka na osiedlu, na której coś stoi
    m.tube(Array.from({ length: 22 }, (_, i) => [5 + i * 0.09, y0 + 2.42 - 0.05 * Math.abs(Math.sin(i * 0.72)), -4.02] as const), 0.006, CZARNE, 3, false); for (let i = 0; i < 9; i++) m.blob(5.06 + i * 0.22, y0 + 2.38 - 0.02 * (i % 2), -4.0, 0.02, 0.026, 0.02, { t: 'tynk', c: '#ffc880', glow: 3.2 }, 5, 0);
  },
  inwest(c) {
    const { m, y0 } = c; powies(c, { w: 1.36, h: 0.94, rysuj: WYKRES }, 9.7, 2.02, {}); powies(c, { w: 1.12, h: 0.56, txt: ['*7 MIESZKAŃ', '0 DOMÓW'], ...CIEMNA }, 11.4, 2.36, {}); powies(c, { w: 0.62, h: 0.62, txt: ['NIE', '*SIADAĆ', '-stan deweloperski'], ...JASNA }, 15.66, 2.1, { rot: -2 });
    for (let i = 0; i < 5; i++) { const x = c.xl + 0.5 + i * 1.45; m.tube([[x, y0 + 3.3, -4.34], [x + 0.03, y0 + 2.9, -4.3], [x - 0.02, y0 + 2.72, -4.24]], 0.012, { t: 'tynk', c: ['#8a4a3a', '#4a5a7a', '#8a7a3a'][i % 3], s: 0.3 }, 4); } for (let i = 0; i < 3; i++) m.lathe([[0.05, -0.01], [0.055, 0.01], [0.04, 0.012], [0.038, -0.004], [0.001, -0.004]], 11 + i * 0.13, y0 + 1.62, -4.36, CZARNE, 10, [90, 0, 0]); // puszki po kontaktach
  },
  salon(c) {
    const { m, y0 } = c; powies(c, { w: 1.98, h: 1.5, rysuj: FOTOTAPETA }, 1.28, 2.14, {}); powies(c, { w: 1.04, h: 0.6, txt: ['*TU SIĘ ŻYJE', 'do 17:00'], ...JASNA, kroj: 'szeryf' }, 6.72, 2.36, {}); // lampa pierścieniowa: jedyne słońce Wiktorii
    const x = 2.32, y = y0 + 1.62, z = -3.3; m.tube([[x + 0.2, y0, z], [x + 0.2, y + 0.35, z]], 0.016, GRAFIT, 5); for (const e of [-0.22, 0.22]) m.beam([x + 0.2, y0 + 0.3, z], [x + 0.2 + e, y0 + 0.01, z + 0.1], 0.02, 0.02, GRAFIT); m.lathe([[0.27, -0.02], [0.33, -0.02], [0.33, 0.02], [0.27, 0.02], [0.27, -0.02]], x + 0.2, y + 0.62, z, { ...LED, c: '#ffe9ee', glow: 2.6 }, 26, [82, 0, 0]);
    powies(c, { w: 0.62, h: 0.17, txt: ['*LAS (rekwizyt)'], ...CIEMNA }, 0.62, 1.3, { glow: 0.2 });
  },
  lazienka(c) {
    const { m, y0 } = c; powies(c, { w: 1.08, h: 0.44, txt: ['*SĄSIEDZIE,', '*MACHAJ PIERWSZY'], ...JASNA }, 8.34, 2.79, {}); // okno na sąsiada: ściana jest wspólna, wstyd też
    m.box(8.8, y0 + 1.98, -4.33, 1.44, 0.94, 0.06, GRAFIT); m.quad([8.12, y0 + 1.55, -4.29], [9.48, y0 + 1.55, -4.29], [9.48, y0 + 2.41, -4.29], [8.12, y0 + 2.41, -4.29], { t: 'tynk', c: '#c9b48c', s: 1.4, glow: 0.7 }); const S: Skin = { t: 'tynk', c: '#1a1714', s: 1 }; m.blob(8.98, y0 + 2.12, -4.27, 0.115, 0.14, 0.012, S, 10, 0.02); m.box(8.98, y0 + 1.76, -4.275, 0.4, 0.42, 0.01, S, { bevel: 0.004 }); m.beam([9.16, y0 + 1.86, -4.27], [9.36, y0 + 2.14, -4.27], 0.01, 0.07, S); m.blob(9.375, y0 + 2.2, -4.27, 0.055, 0.075, 0.012, S, 7, 0.05); m.box(8.8, y0 + 1.98, -4.26, 0.03, 0.9, 0.03, GRAFIT); m.box(8.8, y0 + 1.98, -4.26, 1.4, 0.03, 0.03, GRAFIT); c.take(8, 9.7);
  },
  wiertarka(c) {
    const { m, y0 } = c; TWARZ.forEach(([a, b], i) => m.lathe([[0.019, 0.004], [0.017, 0.008], [0.001, 0.003]], 13.36 + a * 0.98, y0 + 1.96 + b * 0.98, -4.385, CZARNE, 6, [90, 0, i * 20])); for (let i = 0; i < 40; i++) m.blob(11.7 + los(i, 1, 9) * 1.5, y0 + 0.02, -4 + los(i, 2, 9) * 0.5, 0.05, 0.012, 0.04, { t: 'tynk', c: '#a39b88', s: 0.3 }, 5, 0.2); c.take(12.9, 13.85);
    powies(c, { w: 0.9, h: 0.52, txt: ['SĄSIEDZIE, KTÓRY', '*WIERCISZ: ŚNISZ', 'mi się'], ...NOTA }, 14.6, 2.88, { rot: -2 }); powies(c, { w: 0.9, h: 0.52, txt: ['DO SĄSIADA,', '*KTÓRY ODDYCHA', 'proszę przestać'], ...NOTA }, 15.55, 2.86, { rot: 2 });
  },
  taras(c) {
    const { m, y0 } = c; powies(c, { w: 1.5, h: 0.8, txt: ['REZERWACJA TARASU', '*WOLNE OD 2031', 'godzina po godzinie'], ...JASNA }, 3.1, 2.3, {}); powies(c, { w: 1.16, h: 0.72, txt: ['*Z TUJĄ', '*NIE ROZMAWIAĆ', 'odpowiada'], ...CIEMNA }, 7.42, 2.26, { rot: -1 }); for (let i = 0; i < 9; i++) m.box(2.2 + i * 0.7, y0 + 3.1, -2.4, 0.05, 0.12, 3.6, GRAFIT, { grain: 2 });
    for (const [x, y] of [[4.72, 1.38], [5.2, 1.02], [6.6, 1.2], [6.42, 0.62]]) m.tube([[x, y0 + y, -4.34], [x + (5.9 - x) * 0.4, y0 + y + 0.32, -4.3], [5.9 + (x - 5.9) * 0.18, y0 + 2.1, -4.3]], u => 0.02 * (1.2 - u), { t: 'kora', c: '#54483a', s: 0.4 }, 5, false); // korzenie idą do blaszki
  },
  antresola(c) {
    const { m, y0 } = c; powies(c, { w: 1.44, h: 0.56, txt: ['*UWAGA NA GŁOWĘ', 'antresola 1,4 m'], bg: '#a08a42', fg: '#17181a' }, 9.72, 2.36, {}); powies(c, { w: 1.06, h: 0.6, txt: ['*CISZA', 'od 22 do 22'], ...JASNA }, 13.2, 2.42, {}); powies(c, { w: 0.5, h: 0.36, txt: ['zgłoszenia:', '*1 204'], ...NOTA }, 12.0, 2.88, { rot: 2 }); // ogranicznik wysokości jak w garażu, tylko że nad łóżkiem; mech odpisuje na kartki
    m.napis({ w: 2, h: 0.17, rysuj: (q, W, H) => { q.fillStyle = '#a08a42'; q.fillRect(0, 0, W, H); q.fillStyle = '#17181a'; for (let i = -1; i < 12; i++) { q.beginPath(); q.moveTo(i * 44, H); q.lineTo(i * 44 + 22, H); q.lineTo(i * 44 + 44, 0); q.lineTo(i * 44 + 22, 0); q.fill(); } } }, 9.72, y0 + 1.62, -3.1, { rot: [0, 0, -1.5], gruba: 0.05, glow: 0.12 }); for (const e of [-0.85, 0.85]) m.tube([[9.72 + e, y0 + 3.32, -3.1], [9.72 + e, y0 + 1.7, -3.1]], 0.012, STAL, 4, false);
    for (let i = 0; i < 26; i++) m.blob(12.3 + 0.5 * Math.sin(i * 0.8) * los(i, 3, 3), y0 + 2.62 + los(i, 4, 3) * 0.16, -4.34, 0.04, 0.03, 0.02, { t: 'sciolka', c: '#64834c', s: 0.3 }, 6, 0.2);
  },
};
export const wystroj = (c: DressCtx) => POKOJE[c.id]?.(c);
