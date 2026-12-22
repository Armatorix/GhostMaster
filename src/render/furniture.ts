import type { PropKind } from '../data/types.ts';
import { C, cut, rect, round, poly, disc, leaf, star, tulip, teeth, scallop, dark, lite, type Ctx } from './paper.ts';

/** Każdy mebel rysuje się względem środka dolnej krawędzi. y rośnie w dół. */
type Draw = (c: Ctx, w: number, h: number) => void;

const box = (c: Ctx, col: string, x: number, y: number, w: number, h: number, d = 2) => cut(c, col, q => rect(q, x, y, w, h), d);
const pill = (c: Ctx, col: string, x: number, y: number, w: number, h: number, r: number, d = 2) => cut(c, col, q => round(q, x, y, w, h, r), d);
const dot = (c: Ctx, col: string, x: number, y: number, r: number, d = 1) => cut(c, col, q => disc(q, x, y, r), d);

const flame = (c: Ctx, x: number, y: number, s: number) => {
  cut(c, C.buraczek, q => { q.moveTo(x, y); q.bezierCurveTo(x - s, y - s * 0.3, x - s * 0.4, y - s, x, y - s * 1.7); q.bezierCurveTo(x + s * 0.5, y - s, x + s, y - s * 0.3, x, y); }, 1);
  cut(c, C.miod, q => { q.moveTo(x, y); q.bezierCurveTo(x - s * 0.5, y - s * 0.2, x - s * 0.2, y - s * 0.6, x, y - s); q.bezierCurveTo(x + s * 0.3, y - s * 0.6, x + s * 0.5, y - s * 0.2, x, y); }, 0);
};
const tap = (c: Ctx, x: number, y: number) => cut(c, C.miod, q => { rect(q, x - 2, y - 14, 4, 14); rect(q, x - 2, y - 14, 14, 4); rect(q, x + 8, y - 12, 4, 6); }, 1);
const legs = (c: Ctx, col: string, w: number, h: number) => { box(c, col, -w / 2 + 5, -h, 6, h, 1); box(c, col, w / 2 - 11, -h, 6, h, 1); };

export const DRAW: Record<PropKind, Draw> = {
  wanna(c, w) {
    for (const s of [-1, 1]) dot(c, C.szafran, s * w * 0.32, -5, 6);
    cut(c, C.mleko, q => { q.moveTo(-w / 2, -44); q.lineTo(w / 2, -44); q.quadraticCurveTo(w / 2 - 4, -8, w / 2 - 22, -7); q.lineTo(-w / 2 + 22, -7); q.quadraticCurveTo(-w / 2 + 4, -8, -w / 2, -44); }, 3);
    pill(c, C.niebo, -w / 2 - 4, -50, w + 8, 9, 4, 2);
    cut(c, C.chaber, q => { for (let i = -1; i < 2; i++) tulip(q, i * 26, -14, 9); }, 0);
    tap(c, -w / 2 + 8, -49);
  },
  umywalka(c, w) {
    cut(c, C.niebo, q => poly(q, [-7, 0, 7, 0, 5, -40, -5, -40]), 2);
    cut(c, C.mleko, q => { q.moveTo(-w / 2, -54); q.lineTo(w / 2, -54); q.quadraticCurveTo(w / 2 - 4, -34, 0, -34); q.quadraticCurveTo(-w / 2 + 4, -34, -w / 2, -54); }, 3);
    tap(c, -6, -54);
  },
  zlew(c, w, h) {
    box(c, C.zielen, -w / 2, -h + 14, w, h - 14, 3);
    box(c, C.mleko, -w / 2 - 3, -h + 8, w + 6, 8, 2);
    cut(c, lite(C.zielen, 0.35), q => { rect(q, -w / 2 + 6, -h + 24, w / 2 - 9, h - 32); rect(q, 3, -h + 24, w / 2 - 9, h - 32); }, 1);
    cut(c, C.zielen, q => { star(q, -w / 4 + 1, -26, 9); star(q, w / 4 - 1, -26, 9); }, 0);
    tap(c, -4, -h + 8);
  },
  studnia(c, w, h) {
    box(c, C.mur, -w / 2, -42, w, 42, 3);
    cut(c, dark(C.mur), q => { for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) rect(q, -w / 2 + 4 + i * 19 + (r % 2) * 6, -38 + r * 13, 14, 9); }, 0);
    box(c, C.drewno, -w / 2 + 4, -h + 14, 5, h - 50); box(c, C.drewno, w / 2 - 9, -h + 14, 5, h - 50);
    cut(c, C.buraczek, q => poly(q, [-w / 2 - 6, -h + 18, 0, -h - 6, w / 2 + 6, -h + 18]), 3);
    box(c, C.szafran, -7, -64, 14, 14);
  },
  beczka(c, w, h) {
    cut(c, C.drewno, q => { q.moveTo(-w * 0.38, 0); q.quadraticCurveTo(-w * 0.62, -h / 2, -w * 0.38, -h); q.lineTo(w * 0.38, -h); q.quadraticCurveTo(w * 0.62, -h / 2, w * 0.38, 0); }, 3);
    cut(c, C.zelazo, q => { rect(q, -w * 0.48, -h * 0.76, w * 0.96, 5); rect(q, -w * 0.48, -h * 0.3, w * 0.96, 5); }, 1);
    cut(c, C.chaber, q => disc(q, 0, -h, w * 0.36, 5), 0);
  },
  akwarium(c, w) {
    box(c, C.drewnoC, -w / 2 + 3, -34, w - 6, 34, 3);
    box(c, C.chaber, -w / 2, -84, w, 50, 3);
    cut(c, C.zielen, q => { for (let i = 0; i < 5; i++) leaf(q, -28 + i * 13, -36, 18 + (i % 3) * 8, 4, -Math.PI / 2 + (i - 2) * 0.12); }, 0);
    cut(c, C.szafran, q => { disc(q, -10, -64, 8, 5); poly(q, [-2, -64, 6, -70, 6, -58]); disc(q, 18, -52, 6, 4); poly(q, [12, -52, 6, -56, 6, -48]); }, 1);
    box(c, C.zelazo, -w / 2 - 2, -88, w + 4, 6);
  },
  fontanna(c, w, h) {
    cut(c, C.mleko, q => { q.moveTo(-w / 2, -28); q.lineTo(w / 2, -28); q.quadraticCurveTo(w / 2 - 8, 0, w * 0.3, 0); q.lineTo(-w * 0.3, 0); q.quadraticCurveTo(-w / 2 + 8, 0, -w / 2, -28); }, 3);
    box(c, C.niebo, -5, -66, 10, 38);
    cut(c, C.mleko, q => { q.moveTo(-28, -62); q.lineTo(28, -62); q.quadraticCurveTo(20, -48, 0, -48); q.quadraticCurveTo(-20, -48, -28, -62); }, 2);
    cut(c, C.chaber, q => { for (const s of [-1, 1]) { leaf(q, 0, -h, 34, 5, s > 0 ? 0.9 : Math.PI - 0.9); leaf(q, s * 24, -60, 30, 4, s > 0 ? 1.1 : Math.PI - 1.1); } }, 1);
    cut(c, C.chaber, q => disc(q, 0, -28, w * 0.44, 5), 0);
  },
  kolo(c, _w, h) {
    const r = h / 2 - 2;
    c.save(); c.translate(0, -h / 2);
    cut(c, C.drewno, q => { disc(q, 0, 0, r); q.moveTo(r - 13, 0); q.arc(0, 0, r - 13, 0, Math.PI * 2, true); }, 3);
    cut(c, C.drewnoC, q => { for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; const x = Math.cos(a), y = Math.sin(a); poly(q, [y * 4, -x * 4, x * r + y * 4, y * r - x * 4, x * r - y * 4, y * r + x * 4, -y * 4, x * 4]); } }, 2);
    cut(c, C.glina, q => { for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8; disc(q, Math.cos(a) * r, Math.sin(a) * r, 7, 4, a + 1.57); } }, 1);
    dot(c, C.szafran, 0, 0, 10, 2);
    c.restore();
    cut(c, C.chaber, q => scallop(q, -70, 70, -14, 16, 0, false), 2);
  },
  piec(c, w, h) {
    box(c, C.zielen, -w / 2, -h + 8, w, h - 8, 4);
    cut(c, lite(C.zielen, 0.3), q => { for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) rect(q, -w / 2 + 5 + i * 18, -h + 18 + r * 16, 15, 13); }, 0);
    cut(c, C.miod, q => { for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) star(q, -w / 2 + 12.5 + i * 18, -h + 24.5 + r * 16, 4.5, 4); }, 0);
    cut(c, C.czern, q => { q.moveTo(-15, -10); q.lineTo(-15, -28); q.arc(0, -28, 15, Math.PI, 0); q.lineTo(15, -10); q.closePath(); }, 0);
    flame(c, -4, -10, 10); flame(c, 6, -10, 8);
    cut(c, dark(C.zielen), q => { rect(q, -w / 2 - 5, -h, w + 10, 11); }, 2);
  },
  kominek(c, w, h) {
    box(c, C.mur, -w / 2, -h + 10, w, h - 10, 4);
    cut(c, C.czern, q => { q.moveTo(-28, 0); q.lineTo(-28, -40); q.quadraticCurveTo(0, -66, 28, -40); q.lineTo(28, 0); q.closePath(); }, 0);
    flame(c, -10, -4, 13); flame(c, 9, -4, 15); flame(c, 0, -4, 18);
    box(c, C.drewnoC, -w / 2 - 7, -h, w + 14, 12, 3);
    cut(c, C.mleko, q => { rect(q, -34, -h - 20, 5, 20); rect(q, 30, -h - 16, 5, 16); }, 1);
    cut(c, C.miod, q => { star(q, 0, -h + 24, 9); star(q, -36, -h + 24, 6); star(q, 36, -h + 24, 6); }, 0);
  },
  kuchenka(c, w, h) {
    box(c, C.mleko, -w / 2, -h, w, h, 3);
    cut(c, C.czern, q => round(q, -w / 2 + 7, -h + 24, w - 14, 28, 3), 0);
    flame(c, 0, -h + 50, 9);
    cut(c, C.buraczek, q => { for (let i = 0; i < 3; i++) disc(q, -14 + i * 14, -h + 13, 4); }, 1);
    pill(c, C.zelazo, -18, -h - 17, 32, 17, 3); box(c, C.zelazo, 12, -h - 14, 14, 4, 1);
  },
  swiece(c, _w, h) {
    box(c, C.zelazo, -2.5, -h + 22, 5, h - 26); box(c, C.zelazo, -14, -5, 28, 5);
    cut(c, C.zelazo, q => { q.moveTo(-19, -h + 22); q.quadraticCurveTo(0, -h + 52, 19, -h + 22); q.lineTo(14, -h + 22); q.quadraticCurveTo(0, -h + 42, -14, -h + 22); q.closePath(); }, 1);
    for (const x of [-17, 0, 17]) { box(c, C.mleko, x - 3, -h + 8, 6, 15, 1); flame(c, x, -h + 8, 6); }
  },
  okno(c, w, h) {
    box(c, C.mleko, -w / 2, -h, w, h, 3);
    cut(c, C.noc, q => { rect(q, -w / 2 + 6, -h + 6, w / 2 - 9, h - 12); rect(q, 3, -h + 6, w / 2 - 9, h - 12); }, 0);
    cut(c, C.miod, q => { star(q, -14, -h + 24, 3, 4); star(q, 20, -h + 40, 3, 4); disc(q, 16, -h + 20, 6); }, 0);
    cut(c, C.noc, q => disc(q, 19, -h + 18, 5), 0);
    for (const s of [-1, 1]) cut(c, C.buraczek, q => { q.moveTo(s * (w / 2 + 7), -h - 4); q.lineTo(s * 8, -h - 4); q.quadraticCurveTo(s * 14, -h * 0.5, s * (w / 2 + 2), -h * 0.28); q.lineTo(s * (w / 2 + 7), -2); q.closePath(); }, 2);
    cut(c, C.miod, q => { for (const s of [-1, 1]) { disc(q, s * (w / 2), -h * 0.62, 3); disc(q, s * (w / 2 - 6), -h * 0.8, 3); } }, 0);
    box(c, C.drewno, -w / 2 - 11, -h - 9, w + 22, 6);
  },
  lustro(c, w, h) {
    cut(c, C.szafran, q => disc(q, 0, -h / 2, w / 2, h / 2), 3);
    cut(c, C.niebo, q => disc(q, 0, -h / 2, w / 2 - 6, h / 2 - 7), 0);
    cut(c, C.mleko, q => { poly(q, [-9, -h * 0.35, 5, -h * 0.75, 9, -h * 0.72, -5, -h * 0.32]); }, 0);
    cut(c, C.buraczek, q => tulip(q, 0, -h + 6, 8), 1);
  },
  gablota(c, w, h) {
    box(c, C.drewno, -w / 2, -h, w, h, 3);
    cut(c, C.niebo, q => rect(q, -w / 2 + 6, -h + 7, w - 12, h - 32), 0);
    box(c, C.drewno, -w / 2 + 6, -h + 40, w - 12, 3, 1);
    cut(c, C.szafran, q => { poly(q, [-20, -h + 39, -14, -h + 39, -10, -h + 20, -24, -h + 20]); star(q, 14, -h + 28, 10, 5); poly(q, [-6, -27, 6, -27, 12, -50, -12, -50]); }, 1);
  },
  telewizor(c, w) {
    box(c, C.drewnoC, -w / 2 + 6, -26, w - 12, 26, 3);
    cut(c, C.zelazo, q => { rect(q, -16, -100, 3, 20); poly(q, [-14, -80, 12, -102, 14, -100, -12, -78]); }, 1);
    pill(c, C.buraczek, -w / 2, -80, w, 54, 8, 3);
    pill(c, C.niebo, -w / 2 + 6, -74, w - 26, 42, 8, 0);
    cut(c, C.chaber, q => { teeth(q, -w / 2 + 10, w / 2 - 24, -52, -10, 12, -38); }, 0);
    dot(c, C.miod, w / 2 - 10, -66, 4); dot(c, C.miod, w / 2 - 10, -53, 4);
  },
  bezpieczniki(c, w, h) {
    box(c, C.mur, -w / 2, -h, w, h, 3);
    cut(c, C.czern, q => rect(q, -w / 2 + 5, -h + 14, w - 10, h - 20), 0);
    cut(c, C.miod, q => { for (let i = 0; i < 4; i++) rect(q, -13 + i * 7, -h + 19, 5, 13); }, 1);
    cut(c, C.miod, q => poly(q, [1, -h + 2, -5, -h + 9, -1, -h + 9, -3, -h + 14, 5, -h + 6, 1, -h + 6]), 0);
  },
  komputer(c, w, h) {
    legs(c, C.drewnoC, w, 46); box(c, C.drewno, -w / 2, -50, w, 8, 3);
    box(c, C.zelazo, -4, -60, 8, 10, 1);
    pill(c, C.zelazo, -30, -h, 52, 32, 3, 3); pill(c, C.niebo, -26, -h + 4, 44, 24, 2, 0);
    cut(c, C.chaber, q => { rect(q, -22, -h + 8, 22, 3); rect(q, -22, -h + 14, 32, 3); rect(q, -22, -h + 20, 16, 3); }, 0);
    box(c, C.buraczek, 26, -62, 8, 12, 1);
  },
  gramofon(c, w, h) {
    box(c, C.drewno, -w / 2, -52, w, 52, 3); box(c, C.szafran, -w / 2 - 2, -56, w + 4, 6);
    cut(c, C.szafran, q => { q.moveTo(-6, -56); q.quadraticCurveTo(-4, -78, 6, -80); q.lineTo(26, -h - 8); q.quadraticCurveTo(38, -70, 14, -70); q.quadraticCurveTo(4, -68, 2, -56); q.closePath(); }, 2);
    cut(c, lite(C.drewno), q => star(q, 0, -26, 14), 1);
  },
  ksero(c, w, h) {
    box(c, C.mleko, -w / 2, -h + 6, w, h - 6, 3); box(c, C.mur, -w / 2 - 2, -h, w + 4, 9);
    cut(c, C.niebo, q => { rect(q, -w / 2 + 6, -40, w - 12, 13); rect(q, -w / 2 + 6, -22, w - 12, 13); }, 1);
    box(c, C.zielen, w / 2 - 14, -h + 12, 8, 5, 0); box(c, '#ffffff', -w / 2 - 14, -34, 18, 3, 1);
  },
  lodowka(c, w, h) {
    pill(c, C.mleko, -w / 2, -h, w, h - 3, 7, 3);
    cut(c, C.niebo, q => { rect(q, -w / 2, -h + 38, w, 3); rect(q, -w / 2 + 6, -h + 18, 4, 14); rect(q, -w / 2 + 6, -h + 50, 4, 24); }, 0);
    cut(c, C.buraczek, q => star(q, 8, -h + 22, 6, 5), 1); cut(c, C.szafran, q => rect(q, 2, -h + 54, 12, 14), 1);
  },
  aparatura(c, w, h) {
    box(c, C.zelazo, -w / 2, -h, w, h, 3);
    cut(c, C.niebo, q => { disc(q, -15, -h + 22, 12); disc(q, 15, -h + 22, 12); }, 1);
    cut(c, C.buraczek, q => { poly(q, [-15, -h + 23, -8, -h + 14, -13, -h + 25]); poly(q, [15, -h + 23, 10, -h + 13, 17, -h + 22]); }, 0);
    cut(c, C.miod, q => { for (let i = 0; i < 5; i++) disc(q, -24 + i * 12, -h + 46, 3); }, 0);
    cut(c, C.czern, q => { for (let i = 0; i < 3; i++) rect(q, -w / 2 + 8, -34 + i * 9, w - 16, 4); }, 0);
  },
  konsola(c, w, h) {
    cut(c, C.sliwka, q => poly(q, [-w / 2, 0, -w / 2 + 8, -54, w / 2 - 8, -54, w / 2, 0]), 3);
    cut(c, C.miod, q => { for (let i = 0; i < 5; i++) star(q, -34 + i * 17, -26, 7, 5); }, 0);
    box(c, C.zelazo, -w / 2 + 2, -62, w - 4, 9);
    cut(c, C.czern, q => { disc(q, -24, -66, 18, 5); disc(q, 24, -66, 18, 5); }, 1); dot(c, C.buraczek, -24, -66, 4, 0); dot(c, C.buraczek, 24, -66, 4, 0);
    box(c, C.niebo, -9, -h - 6, 18, 14, 1);
  },
  szafa(c, w, h) {
    cut(c, C.drewno, q => { q.moveTo(-w / 2, -4); q.lineTo(-w / 2, -h + 14); q.quadraticCurveTo(0, -h - 12, w / 2, -h + 14); q.lineTo(w / 2, -4); q.closePath(); }, 4);
    cut(c, lite(C.drewno, 0.22), q => { rect(q, -w / 2 + 7, -h + 22, w / 2 - 10, h - 34); rect(q, 3, -h + 22, w / 2 - 10, h - 34); }, 1);
    cut(c, C.buraczek, q => { tulip(q, -w / 4 + 1, -42, 11); tulip(q, w / 4 - 1, -42, 11); }, 0);
    cut(c, C.zielen, q => { for (const s of [-1, 1]) for (const d of [-1, 1]) leaf(q, s * (w / 4 - 1), -24, 18, 4, -Math.PI / 2 + d * 0.8); }, 0);
    dot(c, C.miod, -4, -h / 2, 2.5); dot(c, C.miod, 4, -h / 2, 2.5);
    box(c, C.drewnoC, -w / 2 + 3, -5, 9, 5, 0); box(c, C.drewnoC, w / 2 - 12, -5, 9, 5, 0);
  },
  skrzynia(c, w, h) {
    box(c, C.chaber, -w / 2, -h + 12, w, h - 12, 3);
    cut(c, dark(C.chaber, 0.3), q => { q.moveTo(-w / 2 - 3, -h + 14); q.quadraticCurveTo(0, -h - 10, w / 2 + 3, -h + 14); q.closePath(); }, 2);
    cut(c, C.miod, q => { tulip(q, -20, -6, 10); tulip(q, 20, -6, 10); }, 0); cut(c, C.buraczek, q => star(q, 0, -15, 9), 0);
  },
  regal(c, w, h) {
    box(c, C.drewnoC, -w / 2, -h, w, h, 3);
    const cols = [C.buraczek, C.szafran, C.chaber, C.zielen, C.mleko, C.roz];
    for (let r = 0; r < 4; r++) {
      const y = -h + 32 + r * 28;
      cut(c, C.czern, q => rect(q, -w / 2 + 5, y - 25, w - 10, 25), 0);
      for (let i = 0, x = -w / 2 + 7; x < w / 2 - 14; i++) { const bw = 6 + ((i * 7 + r * 5) % 5), bh = 15 + ((i * 11 + r * 3) % 8); box(c, cols[(i + r * 2) % 6], x, y - bh, bw, bh, 0.8); x += bw + 1 + ((i + r) % 4 === 3 ? 8 : 0); }
    }
  },
  zegar(c, w, h) {
    cut(c, C.drewno, q => { rect(q, -w / 2 + 4, -h + 38, w - 8, h - 46); rect(q, -w / 2, -10, w, 10); q.moveTo(-w / 2, -h + 40); q.lineTo(-w / 2, -h + 12); q.quadraticCurveTo(0, -h - 12, w / 2, -h + 12); q.lineTo(w / 2, -h + 40); q.closePath(); }, 3);
    dot(c, C.mleko, 0, -h + 22, 13); cut(c, C.czern, q => { rect(q, -1, -h + 12, 2, 11); poly(q, [0, -h + 21, 8, -h + 26, 7, -h + 28, 0, -h + 23]); }, 0);
    cut(c, C.czern, q => rect(q, -8, -h + 46, 16, 52), 0); box(c, C.miod, -1, -h + 48, 2, 32, 0); dot(c, C.miod, 0, -h + 84, 6, 0);
  },
  manekin(c, _w, h) {
    box(c, C.zelazo, -2, -44, 4, 42, 1); cut(c, C.zelazo, q => poly(q, [-14, 0, 14, 0, 2, -8, -2, -8]), 1);
    cut(c, C.roz, q => { q.moveTo(-6, -h + 2); q.lineTo(6, -h + 2); q.lineTo(7, -h + 12); q.quadraticCurveTo(24, -h + 16, 17, -h + 32); q.quadraticCurveTo(8, -h + 42, 18, -40); q.lineTo(-18, -40); q.quadraticCurveTo(-8, -h + 42, -17, -h + 32); q.quadraticCurveTo(-24, -h + 16, -7, -h + 12); q.closePath(); }, 3);
    cut(c, C.miod, q => { rect(q, -17, -h + 20, 34, 3); }, 0); cut(c, C.buraczek, q => star(q, 6, -h + 32, 5, 5), 0);
  },
  biurko(c, w, h) {
    box(c, C.drewno, -w / 2 + 3, -h + 6, 28, h - 6, 2); box(c, C.drewnoC, w / 2 - 10, -h + 6, 7, h - 6); box(c, C.drewnoC, -w / 2, -h, w, 8, 3);
    cut(c, C.miod, q => { disc(q, -w / 2 + 17, -h + 18, 2.5); disc(q, -w / 2 + 17, -h + 34, 2.5); }, 0);
    cut(c, C.mleko, q => { poly(q, [-2, -h, 22, -h, 20, -h - 4, 0, -h - 4]); }, 1);
    cut(c, C.zielen, q => { poly(q, [26, -h - 18, 44, -h - 18, 40, -h - 28, 30, -h - 28]); rect(q, 34, -h - 18, 2.5, 18); }, 1);
  },
  stol(c, w, h) {
    legs(c, C.drewnoC, w - 12, h); box(c, C.drewno, -w / 2, -h, w, 8, 2);
    cut(c, C.mleko, q => scallop(q, -w / 2 + 4, w / 2 - 4, -h + 12, 13, -h - 2), 2);
    cut(c, C.buraczek, q => { for (let i = 0; i < 7; i++) star(q, -w / 2 + 15 + i * ((w - 30) / 6), -h + 7, 3.5, 4); }, 0);
    cut(c, C.szafran, q => { poly(q, [-20, -h - 2, -8, -h - 2, -6, -h - 16, -22, -h - 16]); disc(q, 22, -h - 5, 13, 4); }, 1); cut(c, C.buraczek, q => { disc(q, 18, -h - 10, 5); disc(q, 27, -h - 10, 5); }, 1);
  },
  bar(c, w, h) {
    box(c, C.drewnoC, -w / 2 + 6, -h, w - 12, h - 30, 2);
    const cols = [C.zielen, C.szafran, C.buraczek, C.niebo, C.sliwka];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { const x = -w / 2 + 16 + i * 12, y = -h + 28 + r * 28; cut(c, cols[(i * 2 + r) % 5], q => { rect(q, x - 3.5, y - 13, 7, 13); rect(q, x - 1.5, y - 20, 3, 8); }, 0.8); }
    box(c, C.sliwka, -w / 2, -46, w, 46, 3); box(c, C.szafran, -w / 2 - 4, -52, w + 8, 8, 3);
    cut(c, C.miod, q => { for (let i = 0; i < 5; i++) tulip(q, -44 + i * 22, -14, 10); }, 0);
  },
  lozko(c, w, h) {
    cut(c, C.drewno, q => { q.moveTo(-w / 2, 0); q.lineTo(-w / 2, -h); q.quadraticCurveTo(-w / 2 + 5, -h - 8, -w / 2 + 10, -h); q.lineTo(-w / 2 + 10, 0); rect(q, w / 2 - 9, -40, 9, 40); }, 3);
    box(c, C.mleko, -w / 2 + 10, -28, w - 19, 14, 1);
    pill(c, C.mleko, -w / 2 + 11, -39, 30, 14, 6, 2);
    cut(c, C.buraczek, q => { q.moveTo(-w / 2 + 38, -36); q.lineTo(w / 2 - 8, -34); q.lineTo(w / 2 - 8, -8); q.lineTo(-w / 2 + 34, -8); q.closePath(); }, 2);
    cut(c, C.miod, q => { for (let i = 0; i < 4; i++) star(q, -w / 2 + 52 + i * 16, -21, 6, 8); }, 0);
  },
  kanapa(c, w, h) {
    pill(c, C.chaber, -w / 2 + 8, -h, w - 16, h - 8, 12, 3); pill(c, lite(C.chaber, 0.2), -w / 2 + 10, -28, w - 20, 16, 5, 2);
    for (const s of [-1, 1]) pill(c, dark(C.chaber, 0.2), s > 0 ? w / 2 - 17 : -w / 2, -36, 17, 32, 8, 2);
    cut(c, C.miod, q => rect(q, -34, -44, 19, 18), 2); cut(c, C.buraczek, q => star(q, -24.5, -35, 7), 0);
    box(c, C.drewnoC, -w / 2 + 6, -5, 6, 5, 0); box(c, C.drewnoC, w / 2 - 12, -5, 6, 5, 0);
  },
  lezanka(c, w, h) {
    cut(c, C.zelazo, q => { rect(q, -w / 2, -h, 4, h); rect(q, w / 2 - 4, -32, 4, 32); rect(q, -w / 2, -20, w, 4); }, 2);
    pill(c, C.mleko, -w / 2 + 3, -32, w - 7, 13, 5, 2); pill(c, C.niebo, -w / 2 + 4, -42, 26, 13, 6, 2);
    cut(c, C.zielen, q => rect(q, -w / 2 + 36, -34, w - 44, 17), 2); cut(c, C.miod, q => { rect(q, -w / 2 + 44, -34, 4, 17); rect(q, w / 2 - 22, -34, 4, 17); }, 0);
  },
  drzwi(c, w, h) {
    box(c, C.drewnoC, -w / 2 - 5, -h - 5, w + 10, h + 5, 2); box(c, C.szafran, -w / 2 + 1, -h, w - 2, h, 2);
    cut(c, C.glina, q => { rect(q, -w / 2 + 8, -h + 9, w / 2 - 12, 38); rect(q, 4, -h + 9, w / 2 - 12, 38); rect(q, -w / 2 + 8, -h + 56, w - 16, h - 66); }, 0);
    cut(c, C.miod, q => star(q, 0, -30, 15), 0); dot(c, C.czern, w / 2 - 8, -h / 2 + 3, 3);
  },
  winda(c, w, h) {
    box(c, C.zelazo, -w / 2, -h, w, h, 3); cut(c, C.niebo, q => { rect(q, -w / 2 + 6, -h + 16, w / 2 - 7, h - 16); rect(q, 1, -h + 16, w / 2 - 7, h - 16); }, 1);
    cut(c, C.miod, q => { poly(q, [-6, -h + 11, 0, -h + 4, 6, -h + 11]); }, 0); dot(c, C.buraczek, w / 2 + 7, -h / 2, 4);
  },
  donica(c, _w, h) {
    cut(c, C.zielen, q => { for (let i = 0; i < 9; i++) leaf(q, 0, -26, h - 30 - Math.abs(i - 4) * 4, 6, -Math.PI / 2 + (i - 4) * 0.36); }, 2);
    cut(c, C.mieta, q => { for (let i = 0; i < 4; i++) leaf(q, 0, -26, h - 44, 3, -Math.PI / 2 + (i - 1.5) * 0.5); }, 0);
    cut(c, C.glina, q => poly(q, [-15, -28, 15, -28, 11, 0, -11, 0]), 3); cut(c, C.miod, q => teeth(q, -13, 13, -22, 8, 6, -24), 0);
  },
  klepisko(c, w) {
    cut(c, C.drewnoC, q => { q.moveTo(-w / 2, 0); q.quadraticCurveTo(-w * 0.3, -20, 0, -14); q.quadraticCurveTo(w * 0.25, -26, w / 2, 0); q.closePath(); }, 2);
    cut(c, C.mur, q => { disc(q, -22, -9, 5, 4); disc(q, 14, -12, 6, 4); disc(q, 30, -6, 4, 3); }, 1);
    cut(c, C.mleko, q => { rect(q, -8, -12, 14, 3); disc(q, -8, -12, 2.5); disc(q, -8, -9, 2.5); disc(q, 6, -12, 2.5); disc(q, 6, -9, 2.5); }, 1);
  },
  worki(c, w) {
    const sack = (x: number, y: number, s: number, col: string) => cut(c, col, q => { q.moveTo(x - 17 * s, y); q.quadraticCurveTo(x - 22 * s, y - 22 * s, x - 7 * s, y - 28 * s); q.lineTo(x - 10 * s, y - 36 * s); q.lineTo(x + 10 * s, y - 36 * s); q.lineTo(x + 7 * s, y - 28 * s); q.quadraticCurveTo(x + 22 * s, y - 22 * s, x + 17 * s, y); q.closePath(); }, 2);
    sack(0, -22, 0.95, lite(C.glina, 0.35)); sack(-w / 2 + 19, 0, 1, lite(C.glina, 0.5)); sack(w / 2 - 19, 0, 1, lite(C.glina, 0.42));
    cut(c, C.buraczek, q => { tulip(q, -w / 2 + 19, -6, 8); tulip(q, w / 2 - 19, -6, 8); }, 0);
  },
  obraz(c, w, h) { box(c, C.szafran, -w / 2, -h, w, h, 3); box(c, C.zielen, -w / 2 + 5, -h + 5, w - 10, h - 10, 0); },
  krzeslo(c, _w, h) { box(c, C.drewno, -14, -h, 5, h); box(c, C.drewno, 9, -26, 5, 26); box(c, C.buraczek, -15, -30, 30, 6); },
  tort(c, _w, h) {
    box(c, C.drewno, -3, -40, 6, 40); box(c, C.drewno, -26, -44, 52, 6);
    cut(c, C.mleko, q => { scallop(q, -22, 22, -48, 9, -62); }, 2); box(c, C.mleko, -22, -60, 44, 16, 1);
    box(c, C.roz, -15, -74, 30, 15, 2); box(c, C.mleko, -9, -h + 6, 18, 13, 2); cut(c, C.buraczek, q => tulip(q, 0, -h + 7, 6), 1);
  },
  makieta(c, w, h) {
    legs(c, C.drewnoC, w - 10, 40); box(c, C.zielen, -w / 2, -46, w, 9, 3);
    for (let i = 0; i < 4; i++) { const x = -w / 2 + 10 + i * 27, bh = 22 + (i % 2) * 12; box(c, C.mleko, x, -46 - bh, 20, bh, 2); cut(c, C.szafran, q => { for (let r = 0; r < bh / 9 - 1; r++) for (let j = 0; j < 2; j++) rect(q, x + 4 + j * 8, -42 - bh + r * 9, 4, 5, 0.2); }, 0); }
    cut(c, C.buraczek, q => { rect(q, w / 2 - 14, -h - 4, 2, 40); poly(q, [w / 2 - 12, -h - 4, w / 2 + 2, -h + 1, w / 2 - 12, -h + 6]); }, 1);
  },
};
