import type { RoomDef } from '../../../data/types.ts';
import type { Napis } from '../../napis.ts';
import type { Mason, P3, Skin } from '../mason.ts';
import type { RoomLook } from '../plan.ts';
import { kartka, powies } from './bloki.ts';
import { czaszka, krzywa } from './drobiazgi.ts';
import type { DressCtx } from './index.ts';
import { kret } from './urzad-okolica.ts';

type C2 = CanvasRenderingContext2D;
const DREWNO: Skin = { t: 'drewno', c: '#6b4a32', s: 0.8, gloss: 0.4 }, DRUT: Skin = { t: 'tynk', c: '#3a3b3c', s: 0.5 }, MOS: Skin = { t: 'tynk', c: '#9a8048', s: 0.4, gloss: 0.8 }, PAPIER: Skin = { t: 'tynk', c: '#b5ab8e', s: 0.4, vary: 0.12 }, ARIAL = '"Arial Narrow", Arial, sans-serif';
const pisz = (c: C2, t: string, x: number, y: number, px: number, w: number, f: string, kroj = ARIAL, waga = 700) => { c.fillStyle = f; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${waga} ${px}px ${kroj}`; c.fillText(t, x, y, w); };
/** Tablica na łańcuszkach pod sufitem, przed ludźmi i nad ich głowami. */
export function wisi(c: DressCtx, n: Napis, x: number, y = 2.78, o: { glow?: number; rot?: number; z?: number } = {}) { const z = o.z ?? -0.72, { m, y0 } = c; m.napis(n, x, y0 + y, z, { glow: o.glow ?? 0.22, gruba: 0.05, rot: [0, 0, o.rot ?? 0] }); for (const e of [-1, 1]) m.tube([[x + e * n.w * 0.4, y0 + y + n.h / 2, z], [x + e * n.w * 0.4, y0 + 3.33, z]], 0.008, DRUT, 4, false); }
/** Tablica świetlna z kropek. */
const LED = (t: string, sub: string) => (c: C2, W: number, H: number) => { c.fillStyle = '#0b0a09'; c.fillRect(0, 0, W, H); pisz(c, t, W / 2, H * 0.4, H * 0.56, W * 0.92, '#e08a3c', '"Courier New", monospace', 700); pisz(c, sub, W / 2, H * 0.82, H * 0.2, W * 0.92, '#8f5a2c', '"Courier New", monospace', 700); c.fillStyle = 'rgba(6,5,4,.5)'; for (let i = 0; i < W; i += 4) c.fillRect(i, 0, 1.3, H); for (let i = 0; i < H; i += 4) c.fillRect(0, i, W, 1.3); };
/** Mapa gminy: wszystko jest w planach, oprócz bagna. */
const MAPA = (c: C2, W: number, H: number) => {
  kartka(c, W, H, 5, false); c.fillStyle = '#8f9a74'; c.beginPath(); c.moveTo(W * 0.12, H * 0.3); c.bezierCurveTo(W * 0.2, H * 0.1, W * 0.6, H * 0.12, W * 0.84, H * 0.24); c.bezierCurveTo(W * 0.96, H * 0.5, W * 0.86, H * 0.86, W * 0.6, H * 0.88); c.bezierCurveTo(W * 0.3, H * 0.94, W * 0.08, H * 0.72, W * 0.12, H * 0.3); c.fill(); c.strokeStyle = '#4a4636'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#5a7480'; c.beginPath(); c.ellipse(W * 0.64, H * 0.62, W * 0.13, H * 0.13, 0.2, 0, 7); c.fill();
  c.setLineDash([9, 6]); c.strokeStyle = '#8a3a2c'; c.lineWidth = 4; for (const l of [[0.14, 0.44, 0.4, 0.3, 0.86, 0.36], [0.4, 0.88, 0.34, 0.5, 0.5, 0.16]]) { c.beginPath(); c.moveTo(W * l[0], H * l[1]); c.quadraticCurveTo(W * l[2], H * l[3], W * l[4], H * l[5]); c.stroke(); } c.setLineDash([]); pisz(c, 'GMINA ZAPADŁE', W / 2, H * 0.07, H * 0.085, W * 0.8, '#2f2a20', 'Georgia, serif'); pisz(c, 'droga (w planach)', W * 0.36, H * 0.3, H * 0.055, W * 0.4, '#5e2418'); pisz(c, 'most (w planach)', W * 0.3, H * 0.62, H * 0.055, W * 0.36, '#5e2418'); pisz(c, 'bagno (gotowe)', W * 0.64, H * 0.62, H * 0.055, W * 0.26, '#d5d2bc'); pisz(c, 'TU JESTEŚ', W * 0.76, H * 0.8, H * 0.06, W * 0.3, '#8a1f18'); c.fillStyle = '#8a1f18'; c.beginPath(); c.arc(W * 0.66, H * 0.7, H * 0.018, 0, 7); c.fill();
};
/** Wynik głosowania: matematyka gminna. */
const GLOSY = (c: C2, W: number, H: number) => { c.fillStyle = '#101312'; c.fillRect(0, 0, W, H); pisz(c, 'WYNIK GŁOSOWANIA', W / 2, H * 0.14, H * 0.13, W * 0.86, '#9aa08e'); ([['ZA', '15', '#8fbf7c'], ['PRZECIW', '0', '#c96a50'], ['OBECNYCH', '4', '#d0a45a']] as const).forEach(([a, b, k], i) => { const y = H * (0.36 + i * 0.22); c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#a9ab9c'; c.font = `700 ${H * 0.14}px ${ARIAL}`; c.fillText(a, W * 0.08, y); c.textAlign = 'right'; c.fillStyle = k; c.font = `700 ${H * 0.22}px "Courier New", monospace`; c.fillText(b, W * 0.92, y); }); };
/** Ścianka do zdjęć: kret w garniturze, w dziurze na twarz ktoś już jest. */
const SCIANKA = (c: C2, W: number, H: number) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6f8a92'); g.addColorStop(0.6, '#a39a6a'); g.addColorStop(1, '#5c6a42'); c.fillStyle = g; c.fillRect(0, 0, W, H); kret(c, W / 2, H * 0.6, W * 0.0098, '#2a282c', '#b98d7c'); c.fillStyle = '#060507'; c.beginPath(); c.ellipse(W / 2, H * 0.42, W * 0.17, H * 0.1, 0, 0, 7); c.fill(); c.strokeStyle = '#8a7a58'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#d8e2c0'; for (const e of [-1, 1]) { c.beginPath(); c.ellipse(W * (0.5 + e * 0.055), H * 0.415, W * 0.018, H * 0.007, 0, 0, 7); c.fill(); } pisz(c, 'WŁÓŻ GŁOWĘ', W / 2, H * 0.08, H * 0.075, W * 0.9, '#2c2418'); pisz(c, 'dyrekcja nie oddaje', W / 2, H * 0.94, H * 0.055, W * 0.9, '#d8ceae'); };
/** Strzałka namalowana na podłodze: a w radianach, 0 = w prawo. */
function strzalka(m: Mason, x: number, y: number, z: number, a: number, L: number, s: Skin) { const c = Math.cos(a), q = Math.sin(a), at = (u: number, v: number): P3 => [x + c * u - q * v, y, z - q * u - c * v]; m.quad(at(-L / 2, -0.05), at(L * 0.1, -0.05), at(L * 0.1, 0.05), at(-L / 2, 0.05), s); m.quad(at(L * 0.1, -0.13), at(L / 2, 0), at(L / 2, 0), at(L * 0.1, 0.13), s); }
/** Płaszcz na wieszaku. Pod spodem stoją buty, w butach ktoś czeka na numerek. */
function plaszcz(m: Mason, x: number, y0: number, c: string) { const P: Skin = { t: 'tynk', c, s: 0.6 }, z = -4.16; m.tube([[x, y0 + 1.95, -4.38], [x, y0 + 1.93, -4.24], [x, y0 + 1.99, -4.2]], 0.014, MOS, 5); m.sheet(14, 8, (u, v) => { const a = u * 6.2832, r = v > 0.86 ? 0.21 - (v - 0.86) * 1.1 : 0.21 + 0.05 * (1 - v); return [x + Math.cos(a) * r, y0 + 0.4 + v * 1.5, z - Math.sin(a) * r * 0.5 + 0.014 * Math.sin(a * 6 + v * 3)]; }, P, undefined, u => 0.75 + 0.35 * Math.abs(Math.sin(u * 16))); for (const e of [-1, 1]) m.tube([[x + e * 0.17, y0 + 1.76, z], [x + e * 0.27, y0 + 1.35, z + 0.03], [x + e * 0.25, y0 + 0.98, z + 0.05]], 0.06, P, 7); for (let i = 0; i < 4; i++) m.blob(x + 0.01, y0 + 1.5 - i * 0.24, z + 0.125, 0.018, 0.018, 0.01, MOS, 6, 0); for (const e of [-0.09, 0.09]) { m.blob(x + e, y0 + 0.05, z + 0.12, 0.05, 0.05, 0.13, { t: 'tynk', c: '#2a2220', s: 0.3, gloss: 0.7 }, 7, 0.04); m.tube([[x + e, y0 + 0.08, z + 0.06], [x + e, y0 + 0.44, z + 0.03]], 0.04, { t: 'tynk', c: '#4c4a48', s: 0.4 }, 6); } m.lathe([[0.16, 0], [0.155, 0.015], [0.1, 0.02], [0.095, 0.11], [0.001, 0.12]], x, y0 + 1.94, z + 0.02, { ...P, c: '#3f3a34' }, 12, [-8, 0, 4]); }

const POKOJE: Record<string, (c: DressCtx) => void> = {
  hol(c) {
    powies(c, { w: 1.5, h: 0.5, rysuj: LED('NUMER 038', 'przed tobą: 375') }, 2.55, 2.06, { glow: 1.5, tyl: '#26262a' }); powies(c, { w: 0.62, h: 0.5, txt: ['SKARGI', 'PROSIMY', '*SKŁADAĆ', '-(na pół)'], bg: '#c6bfa2', fg: '#24323c', rama: '#24323c' }, 1.36, 1.68, { rot: -2 }); powies(c, { w: 0.7, h: 0.42, txt: ['*CISZA', 'urząd myśli'], bg: '#37503f', fg: '#c9c2a2', kroj: 'szeryf' }, 3.92, 1.98, { rot: 1.5 });
    wisi(c, { w: 1.7, h: 0.34, txt: ['*← WYJŚCIE EWAKUACYJNE →'], bg: '#2f5a42', fg: '#cfd6bc' }, 5.9, 2.86, { glow: 0.45 });
    const { m, y0 } = c; for (let i = 0; i < 9; i++) m.box(1.0 + m.R(-0.42, 0.75), y0 + 0.008, -1.2 + m.R(-0.8, 0.8), 0.1, 0.003, 0.14, PAPIER, { rot: [0, m.R(0, 180), 0] }); // zgniecione numerki
  },
  okienka(c) {
    wisi(c, { w: 2.1, h: 0.46, txt: ['*WNIOSEK O WYDANIE WNIOSKU', 'pokój 13 ↑   (pokoju 13 nie ma)'], bg: '#c9c2a6', fg: '#2a2c2e', rama: '#6e2420' }, 9.0, 2.76); wisi(c, { w: 1.55, h: 0.46, txt: ['*OKIENKO NIECZYNNE', 'przerwa w przerwie'], bg: '#6e2a24', fg: '#d8ceb0' }, 11.8, 2.78, { rot: -2 }); wisi(c, { w: 1.7, h: 0.46, txt: ['*← INFORMACJA →', 'informacji nie udzielamy'], bg: '#33485a', fg: '#cfccb8' }, 14.4, 2.76);
    // strzałki prowadzą w kółko: kto raz wszedł w obieg, wraca do okienka numer jeden
    const { m, y0 } = c, F: Skin = { t: 'tynk', c: '#a08a3e', s: 0.6 }, cx = 13.75, n = 11; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; strzalka(m, cx + Math.cos(a) * 1.7, y0 + 0.012, -1.28 + Math.sin(a) * 0.68, Math.atan2(-Math.cos(a) * 0.68, -Math.sin(a) * 1.7), 0.62, F); }
    m.quad([9.2, y0 + 0.012, -1.62], [11.3, y0 + 0.012, -1.62], [11.3, y0 + 0.012, -1.7], [9.2, y0 + 0.012, -1.7], { ...F, c: '#8a3028' });
  },
  szatnia(c) {
    wisi(c, { w: 1.75, h: 0.48, txt: ['*SZATNIA OBOWIĄZKOWA', 'także latem i pośmiertnie'], bg: '#c9c2a6', fg: '#5e221c', rama: '#5e221c' }, 18.45, 2.76); powies(c, { w: 0.74, h: 0.32, txt: ['*ODBICIE', 'wydaje szatniarz'], bg: '#4a5a58', fg: '#cdc8b0' }, 18.9, 0.7, { rot: 1.5 }); plaszcz(c.m, 18.12, c.y0, '#5d5648'); c.take(17.8, 18.42); const { m, y0 } = c; m.box(19.68, y0 + 1.72, -4.36, 0.42, 0.1, 0.04, DREWNO); for (let i = 0; i < 3; i++) { m.tube([[19.55 + i * 0.13, y0 + 1.71, -4.34], [19.55 + i * 0.13, y0 + 1.69, -4.25]], 0.01, MOS, 4); if (i !== 1) m.lathe([[0.035, -0.004], [0.035, 0.004]], 19.55 + i * 0.13, y0 + 1.62, -4.25, MOS, 9, [90, 0, 0]); } c.take(19.4, 19.95);
  },
  sekretariat(c) {
    powies(c, { w: 1.16, h: 0.76, rysuj: (q, W, H) => { kartka(q, W, H, 3, false); pisz(q, 'PAN BURMISTRZ', W / 2, H * 0.15, H * 0.17, W * 0.86, '#2a241c', 'Georgia, serif'); ['BYŁ', 'BĘDZIE', 'NIE MA'].forEach((t, i) => pisz(q, t, W * 0.6, H * (0.4 + i * 0.22), H * 0.17, W * 0.6, i === 2 ? '#7a221a' : '#33302a')); } }, 1.22, 2.02, { rama: '#6a4a30' }); const { m, y0 } = c; m.prism([[0.8, y0 + 1.86], [1.0, y0 + 1.93], [0.8, y0 + 2.0]], -4.32, -4.29, { t: 'tynk', c: '#8a2a22', s: 0.3 });
    powies(c, { w: 0.92, h: 0.52, txt: ['*KSERO', 'bierze, co mu się da', '-palców nie zwracamy'], bg: '#b9b39a', fg: '#28343c', rysuj: (q, W, H) => kartka(q, W, H) }, 2.56, 2.26, { rot: -2.5 }); powies(c, { w: 0.62, h: 0.24, txt: ['*POKÓJ 13'], bg: '#2c2c2c', fg: '#c9b888', kroj: 'szeryf' }, 5.3, 2.46);
    let y = y0 + 1.13; for (let i = 0; i < 24; i++) { m.box(0.42 + m.R(-0.02, 0.02) + i * 0.002, y + 0.011, -4.12, 0.26, 0.02, 0.34, PAPIER, { rot: [0, m.R(-8, 8), 0] }); y += 0.021; }
  },
  gabinet(c) {
    powies(c, { w: 1.4, h: 0.96, bg: '#c3b991', rysuj: MAPA }, 7.32, 2.0, { rama: '#7a5a30' }); const { m, y0 } = c;
    // jaśniejsza tarcza po herbie: gwóźdź został, kret wyszedł
    m.prism([[9.32, y0 + 2.5], [9.32, y0 + 2.12], [9.44, y0 + 1.94], [9.64, y0 + 1.82], [9.84, y0 + 1.94], [9.96, y0 + 2.12], [9.96, y0 + 2.5]], -4.4, -4.392, { t: 'tynk', c: '#a9a886', s: 1.1 }); m.tube([[9.64, y0 + 2.44, -4.4], [9.64, y0 + 2.45, -4.31]], 0.012, MOS, 5); powies(c, { w: 0.62, h: 0.26, txt: ['*HERB WYSZEDŁ', 'zaraz wraca'], bg: '#c6bfa2', fg: '#2f2a22', kroj: 'reka' }, 9.64, 1.62, { rot: -3 }); c.take(9.2, 10.1);
    powies(c, { w: 1.24, h: 0.34, txt: ['*PRZECIĘTE WSTĘGI: 100', 'otwarte obiekty: 0'], bg: '#3a2a1c', fg: '#cdb67a', kroj: 'szeryf' }, 11.7, 2.4); for (let i = 0; i < 5; i++) { const x = 11.2 + i * 0.25; for (const back of [false, true]) m.sheet(1, 5, (u, v) => [x + (u - 0.5) * 0.05 + 0.02 * Math.sin(v * 4 + i), y0 + 2.2 - v * (0.1 + 0.05 * (i % 3)), -4.0 + 0.015 * Math.sin(v * 6)], { t: 'tynk', c: ['#8a2f2a', '#b0a890'][i % 2], s: 0.3 }, undefined, undefined, !back); }
  },
  socjalny(c) {
    powies(c, { w: 1.06, h: 0.76, txt: ['KTO ZJADŁ', '*TWARÓG Z 2009?', 'Proszę o kontakt', 'z lekarzem.', '-Twaróg też pyta.'], bg: '#c9bf98', fg: '#2c2a40', kroj: 'reka', rysuj: (q, W, H) => kartka(q, W, H) }, 18.98, 2.1, { rot: 2 }); powies(c, { w: 0.86, h: 0.5, txt: ['*PRZERWA', '10:00–14:00', 'w przerwie przerwa', '12:00–13:00'], bg: '#5a6a5e', fg: '#d2ccb2' }, 13.6, 2.46, { rot: -1.5 }); powies(c, { w: 0.9, h: 0.28, txt: ['*KUBKI MYJE OSTATNI ŻYWY'], bg: '#b5b09a', fg: '#6e241c' }, 14.98, 2.5, { rot: 1 });
  },
  archiwum(c) {
    powies(c, { w: 1.5, h: 0.32, txt: ['*AKTA OD A DO B'], bg: '#2f3a34', fg: '#c6bd98' }, 1.1, 2.48); powies(c, { w: 1.16, h: 0.3, txt: ['*AKTA OD B DO A'], bg: '#2f3a34', fg: '#c6bd98' }, 6.24, 2.5); powies(c, { w: 1.02, h: 0.46, txt: ['*WIELKA PIECZĘĆ', 'nie dotykać bez pieczęci'], bg: '#c6bfa2', fg: '#6e1f18', rama: '#6e1f18' }, 4.98, 1.3);
    // wieża teczek: w środku jest archiwista, od środy
    const { m, y0 } = c; let y = y0; for (let i = 0; i < 40; i++) { const h = m.R(0.035, 0.085); m.box(4.12 + 0.035 * Math.sin(i * 0.6), y + h / 2, -4.12, 0.34, h * 0.96, 0.42, { t: 'tynk', c: ['#8a7a5a', '#6a7468', '#a59a7c', '#7a5a48', '#5d6672'][Math.floor(m.R(0, 4.99))], s: 0.4, vary: 0.1 }, { rot: [0, m.R(-9, 9), 0], bevel: 0.006 }); y += h; if (y > y0 + 3.2) break; } czaszka(m, 4.13, y0 + 1.72, -3.93, 0.01); m.tube([[4.2, y0 + 1.28, -3.92], [4.28, y0 + 1.3, -3.74], [4.24, y0 + 1.42, -3.7]], 0.014, { t: 'tynk', c: '#c2b79a', s: 0.4 }, 5); m.lathe([[0.016, 0], [0.018, 0.02], [0.007, 0.03], [0.012, 0.075], [0.001, 0.08]], 4.24, y0 + 1.4, -3.69, { t: 'drewno', c: '#7a3a2a', s: 0.2 }, 7); c.take(3.86, 4.36);
    for (let i = 0; i < 16; i++) m.box(m.R(3.7, 5.6), y0 + 0.006 + i * 0.0006, m.R(-3.9, -3.2), 0.21, 0.003, 0.29, PAPIER, { rot: [0, m.R(0, 180), 0] });
  },
  konferencyjna(c) {
    powies(c, { w: 1.7, h: 0.96, rysuj: GLOSY }, 9.32, 2.08, { glow: 1.1, tyl: '#26262a' }); powies(c, { w: 1.1, h: 0.52, txt: ['*SESJA NADZWYCZAJNA', 'temat: ustalenie tematu', '-obecność nieobowiązkowa, głosy tak'], bg: '#c4bb98', fg: '#2a2622', kroj: 'szeryf' }, 12.06, 2.26, { rama: '#5a3a28', rot: 1 });
  },
  usc(c) {
    powies(c, { w: 1.24, h: 0.84, txt: ['*ŚLUBY', 'wt. 8:00–8:15', '*ROZWODY', 'całą dobę'], bg: '#cdbfa2', fg: '#5e2430', kroj: 'szeryf', rysuj: (q, W, H) => { q.strokeStyle = '#a08a4c'; q.lineWidth = 3; q.strokeRect(W * 0.04, H * 0.06, W * 0.92, H * 0.88); } }, 16.8, 2.08, { rama: '#8a6e3a' }); powies(c, { w: 1.3, h: 0.36, txt: ['*MARSZ WESELNY W NAPRAWIE', 'gramy drugi, wolniejszy'], bg: '#4a2f38', fg: '#d3c3a4', kroj: 'szeryf' }, 18.9, 2.46);
    const { m, y0 } = c; for (let k = 0; k < 4; k++) { const a = 15.7 + k * 0.62; for (const back of [false, true]) m.sheet(8, 2, (u, v) => [a + u * 0.62, y0 + 2.98 - 0.16 * Math.sin(u * 3.1416) - v * (0.05 + 0.13 * Math.sin(u * 3.1416)), -4.28 + 0.03 * Math.sin(u * 9)], { t: 'tynk', c: k % 2 ? '#b3a89a' : '#8f6a70', s: 0.5 }, undefined, (_u, v) => 1 - 0.3 * v, !back); m.blob(a, y0 + 2.98, -4.26, 0.07, 0.07, 0.05, { t: 'tynk', c: '#a3868a', s: 0.3 }, 7, 0.2); }
  },
  dekoracje(c) {
    const { m, y0 } = c, q = m.paps.napis({ w: 1.96, h: 0.6, txt: ['*DNI KRETA 1994', 'zapraszamy pod ziemię'], bg: '#5f7d58', fg: '#d6cba4', rysuj: (r, W, H) => { kret(r, W * 0.08, H * 0.56, H * 0.0052); kret(r, W * 0.92, H * 0.56, H * 0.0052); } }), f = q.face; m.sheet(16, 4, (u, v) => [5.42 + u * 1.96, y0 + 2.72 + (v - 0.5) * 0.62 - 0.16 * Math.sin(u * 3.1416) + 0.05 * u, -4.3 + 0.045 * Math.sin(u * 13 + v * 2)], { t: q.t, c: '#8f8e8a', glow: 0.1 }, (u, v) => [f[0] + (f[2] - f[0]) * u, f[1] + (f[3] - f[1]) * v], u => 0.85 + 0.25 * Math.sin(u * 13)); c.take(5.3, 7.5);
    powies(c, { w: 0.62, h: 1.56, rysuj: SCIANKA }, 8.37, 0.86, { z: -4.3, rot: -2 }); powies(c, { w: 1.02, h: 0.52, txt: ['ŚWIĘTA 1994', '*NIE ROZPAKOWYWAĆ', 'same wyjdą'], bg: '#b09a6e', fg: '#3a2418', kroj: 'szablon' }, 9.3, 2.36, { rot: 2.5 });
    const L: P3[] = Array.from({ length: 25 }, (_, i): P3 => [5.3 + i * 0.2, y0 + 3.2 - 0.1 * Math.abs(Math.sin(i * 0.52)), -4.18]); m.tube(L, 0.008, { t: 'tynk', c: '#2c3a2c', s: 0.3 }, 4, false); L.forEach((p, i) => { if (i % 2) return; const on = [0, 6, 10, 16, 18].includes(i); m.blob(p[0], p[1] - 0.05, p[2], 0.025, 0.04, 0.025, { t: 'tynk', c: ['#c9a05a', '#7a8f6a', '#a8594a', '#6f86a0'][(i / 2) % 4], s: 0.2, glow: on ? 3 : 0 }, 6, 0); });
  },
  cyfryzacja(c) {
    powies(c, { w: 1.56, h: 0.84, txt: ['*E-URZĄD', 'wydrukuj, podpisz, przynieś.', 'Zeskanujemy, wydrukujemy', 'i wpniemy do segregatora.'], bg: '#33506a', fg: '#cfd2c4' }, 11.68, 2.44, { glow: 0.3 }); powies(c, { w: 0.4, h: 0.36, txt: ['*HASŁO:', 'hasło1', '-nikomu nie mówić'], bg: '#b8a95e', fg: '#26241c', kroj: 'reka' }, 12.68, 1.66, { rot: 5, glow: 0.12 }); powies(c, { w: 0.96, h: 0.38, txt: ['*NIE WYŁĄCZAĆ', 'na tym wisi cała gmina'], bg: '#a8923e', fg: '#1d1b16' }, 13.7, 2.62, { rot: -1.5 });
    const { m, y0 } = c; for (let i = 0; i < 6; i++) m.tube(krzywa([[12.5 + i * 0.05, y0 + 0.02, -4.3], [12.52 + i * 0.05, y0 + 0.6 + i * 0.05, -4.32], [12.85 + i * 0.06, y0 + 1.2 - i * 0.06, -4.33], [13.34, y0 + 1.5 + i * 0.05, -4.34]], 5), 0.013, { t: 'tynk', c: ['#2c3a4a', '#5a5a52', '#6a3a30', '#3f4a3a', '#2a2a2c', '#7a6a3a'][i], s: 0.3 }, 4, false);
  },
};
/** Ubiera pokoje urzędu. */
export function urzadWnetrza(c: DressCtx) { POKOJE[c.id]?.(c); }
/** Jarzeniówki w tej gminie mają trzy odcienie zmęczenia. */
export function urzadBarwy(r: RoomDef, l: RoomLook) { const k: Partial<Record<string, string>> = { hol: '#bfe0c4', okienka: '#cfdcae', szatnia: '#d6cfa0', socjalny: '#d8dcae', cyfryzacja: '#a9d2e0', gabinet: '#ffc88a', usc: '#ffbfa0', archiwum: '#ffb870' }; l.lampC = k[r.id] ?? l.lampC; if (r.id === 'gabinet' || r.id === 'usc') l.crown = 2; }
