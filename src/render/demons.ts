import type { DemonId } from '../data/types.ts';
import { C, cut, disc, poly, rect, star, leaf, tulip, teeth, scallop, dark, lite, type Ctx } from './paper.ts';

/** Rysuje symetrycznie, jak wycinanka ze złożonego papieru. */
const sym = (c: Ctx, f: (c: Ctx) => void) => { f(c); c.save(); c.scale(-1, 1); f(c); c.restore(); };
const eyes = (c: Ctx, x: number, y: number, r: number, col: string, pupil: string = C.czern, look = 0, slit = false) => {
  for (const s of [-1, 1]) {
    cut(c, col, q => disc(q, s * x, y, r), 0.8);
    cut(c, pupil, q => slit ? disc(q, s * x + look, y, r * 0.24, r * 0.75) : disc(q, s * x + look, y, r * 0.42), 0);
  }
};
const fangs = (c: Ctx, w: number, y: number, h: number, n: number, col = '#ffffff') =>
  cut(c, col, q => { for (let i = 0; i < n; i++) { const x = -w + (i * 2 * w) / n, d = (2 * w) / n; poly(q, [x, y, x + d, y, x + d / 2, y + h]); } }, 0);

type Fig = (c: Ctx, t: number, power: number) => void;

const FIG: Record<DemonId, Fig> = {
  bebok(c, t, pw) {
    const col = '#8a4fa8';
    // worek
    cut(c, C.glina, q => { q.moveTo(18, -58); q.bezierCurveTo(56, -76, 58, -18, 30, -14); q.closePath(); }, 2);
    cut(c, C.miod, q => { star(q, 40, -42, 6, 5); disc(q, 34, -26, 2.5); }, 0);
    sym(c, q => cut(q, dark(col), r => { leaf(r, 12, -4, 17, 7, 0.2); }, 1));
    // kudłate ciało
    cut(c, col, q => {
      const n = 26;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i / n) * Math.PI * 2, r = i % 2 ? 29 : 39 + Math.sin(t * 5 + i) * 1.6 + pw * 6;
        const x = Math.cos(a) * r * 0.95, y = -40 + Math.sin(a) * r;
        if (i) q.lineTo(x, y); else q.moveTo(x, y);
      }
      q.closePath();
    }, 2.5);
    cut(c, lite(col, 0.28), q => { for (let i = 0; i < 5; i++) leaf(q, -20 + i * 10, -14, 11, 3, -1.57); }, 0);
    sym(c, q => cut(q, C.szafran, r => leaf(r, 10, -74, 22, 5, -1.05), 1));
    eyes(c, 12, -50, 11, C.miod, C.czern, Math.sin(t * 1.3) * 3);
    cut(c, C.czern, q => { q.moveTo(-17, -32); q.quadraticCurveTo(0, -28 + pw * 4, 17, -32); q.quadraticCurveTo(8, -16 + pw * 12, 0, -15 + pw * 14); q.quadraticCurveTo(-8, -16 + pw * 12, -17, -32); }, 0);
    fangs(c, 13, -31, 6, 5);
    sym(c, q => cut(q, col, r => { leaf(r, 30, -44, 24, 6, 0.9 - pw * 1.8); }, 1.5));
  },
  utopiec(c, t, pw) {
    const col = '#1f8f7a';
    // wodorosty z tyłu
    sym(c, q => cut(q, dark(col, 0.4), r => { for (let i = 0; i < 4; i++) leaf(r, 6 + i * 3, -92, 56 + i * 7, 5, 1.05 + i * 0.13 + Math.sin(t * 1.6 + i) * 0.05); }, 1.5));
    cut(c, col, q => { q.moveTo(-10, -66); q.quadraticCurveTo(-19, -40, -15, 0); teeth(q, -15, 15, -2, 5, 7, -20); q.moveTo(-15, -4); q.lineTo(15, -4); q.quadraticCurveTo(19, -40, 10, -66); q.closePath(); }, 2);
    cut(c, lite(col, 0.4), q => { for (let i = 0; i < 4; i++) { q.moveTo(-9, -54 + i * 11); q.quadraticCurveTo(0, -46 + i * 11, 9, -54 + i * 11); q.quadraticCurveTo(0, -50 + i * 11, -9, -54 + i * 11); } }, 0);
    // długie ramiona z błonami
    sym(c, q => { q.save(); q.translate(12, -62); q.rotate(-pw * 1.7 + Math.sin(t * 2) * 0.05); cut(q, col, r => { r.moveTo(-3, -4); r.quadraticCurveTo(22, 6, 20, 38); r.lineTo(14, 37); r.quadraticCurveTo(12, 14, -4, 6); r.closePath(); }, 1.5); cut(q, C.mieta, r => { for (let i = -1; i < 2; i++) leaf(r, 17, 34, 17, 4.5, 1.5 + i * 0.42); }, 1); q.restore(); });
    cut(c, col, q => { disc(q, 0, -84, 23, 20); }, 2);
    eyes(c, 13, -93, 10, C.mleko, C.czern, Math.sin(t) * 2.6);
    cut(c, C.czern, q => { q.moveTo(-18, -78); q.quadraticCurveTo(0, -73, 18, -78); q.quadraticCurveTo(0, -60 + pw * 10, -18, -78); }, 0);
    cut(c, C.mieta, q => { q.moveTo(-6, -71); q.quadraticCurveTo(0, -66 + pw * 8, 6, -71); q.closePath(); }, 0);
    cut(c, C.zielen, q => { for (let i = 0; i < 5; i++) leaf(q, -14 + i * 7, -101, 15, 4, -1.57 + (i - 2) * 0.35); }, 1);
    cut(c, C.roz, q => star(q, -9, -108, 7, 6), 1);
    cut(c, C.chaber, q => { for (let i = 0; i < 3; i++) { const y = ((t * 34 + i * 30) % 90); q.moveTo(-24 + i * 23, -80 + y - 5); q.quadraticCurveTo(-20 + i * 23, -80 + y + 3, -24 + i * 23, -80 + y + 4); q.quadraticCurveTo(-28 + i * 23, -80 + y + 3, -24 + i * 23, -80 + y - 5); } }, 0);
  },
  ognik(c, t, pw) {
    const w = Math.sin(t * 7) * 3, s = 1 + pw * 0.25;
    c.save(); c.translate(0, -8 + Math.sin(t * 2.4) * 4); c.scale(s, s);
    const drop = (r: number, h: number, k: number) => (q: Ctx) => { q.moveTo(0, -6); q.bezierCurveTo(-r * 1.3, -8, -r * 1.1, -h * 0.55, -r * 0.2 + k * 0.4, -h * 0.72); q.quadraticCurveTo(k * 0.3 - 4, -h * 0.86, k, -h); q.quadraticCurveTo(r * 0.35 + k * 0.5, -h * 0.82, r * 0.5, -h * 0.66); q.bezierCurveTo(r * 1.2, -h * 0.4, r * 1.25, -8, 0, -6); };
    cut(c, C.buraczek, drop(33, 104, w * 1.6), 2);
    cut(c, C.szafran, drop(25, 82, w * 1.2), 1);
    cut(c, C.miod, drop(17, 58, w), 0);
    sym(c, q => cut(q, C.szafran, r => leaf(r, 24, -30 + w, 20, 5, -0.9 - pw), 1));
    eyes(c, 8, -38, 5, C.czern, C.miod);
    cut(c, C.czern, q => { q.moveTo(-8, -27); q.quadraticCurveTo(0, -23, 8, -27); q.quadraticCurveTo(0, -15 - pw * -4, -8, -27); }, 0);
    c.restore();
    // drucik
    cut(c, C.zelazo, q => { rect(q, -9, -9, 18, 5, 0.3); rect(q, -6, -4, 12, 4, 0.3); }, 1);
  },
  klobuk(c, t, pw) {
    const col = C.buraczek;
    // ogon jak snop iskier
    cut(c, C.szafran, q => { for (let i = 0; i < 6; i++) leaf(q, 20, -38, 44 + (i % 2) * 8, 6, -1.35 + i * 0.27 + Math.sin(t * 3 + i) * 0.04); }, 1.5);
    cut(c, C.chaber, q => { for (let i = 0; i < 5; i++) leaf(q, 20, -38, 28, 4, -1.2 + i * 0.3); }, 1);
    cut(c, C.szafran, q => { for (const x of [-6, 8]) { rect(q, x, -16, 3, 14, 0.2); leaf(q, x + 1, -2, 13, 3, 3.3); leaf(q, x + 1, -2, 10, 3, -0.2); } }, 1);
    cut(c, col, q => { q.moveTo(-26, -76); q.quadraticCurveTo(-14, -64, -8, -58); q.quadraticCurveTo(14, -64, 28, -44); q.quadraticCurveTo(28, -12, 0, -12); q.quadraticCurveTo(-30, -14, -28, -48); q.closePath(); disc(q, -20, -74, 15); }, 2);
    cut(c, lite(col, 0.4), q => { for (let r = 0; r < 3; r++) scallop(q, -20 + r * 4, 8 + r * 3, -36 + r * 8, 8, -38 + r * 8, false); }, 0);
    c.save(); c.translate(6, -46); c.rotate(-pw * 1.5 + Math.sin(t * 9) * 0.05 * (1 + pw * 3)); cut(c, dark(col, 0.3), q => { for (let i = 0; i < 4; i++) leaf(q, 0, 0, 30 - i * 3, 6, 0.1 + i * 0.28); }, 1.5); c.restore();
    cut(c, C.szafran, q => poly(q, [-33, -78, -47 - pw * 3, -73 - pw * 4, -33, -71]), 1); cut(c, dark(C.szafran), q => poly(q, [-33, -71, -45, -69 + pw * 5, -32, -66]), 0.5);
    cut(c, C.miod, q => disc(q, -23, -77, 6), 0.6); cut(c, C.czern, q => disc(q, -24, -77, 2.6), 0);
    // przemoczony kapelusz z szerokim rondem
    cut(c, C.noc, q => { q.moveTo(-50, -84); q.quadraticCurveTo(-20, -95, 12, -82); q.quadraticCurveTo(8, -88, -4, -90); q.quadraticCurveTo(-6, -114, -20, -112); q.quadraticCurveTo(-34, -112, -34, -91); q.quadraticCurveTo(-46, -90, -50, -84); }, 2);
    cut(c, C.miod, q => { q.moveTo(-34, -91); q.quadraticCurveTo(-18, -96, -4, -90); q.lineTo(-4, -95); q.quadraticCurveTo(-18, -100, -34, -96); q.closePath(); }, 0);
  },
  zmora(c, t, pw) {
    const col = '#9c8be0', f = 1 + Math.sin(t * 3) * 0.05 + pw * 0.22;
    c.save(); c.translate(0, -8 + Math.sin(t * 1.7) * 3);
    sym(c, q => { q.save(); q.scale(f, 1);
      cut(q, C.sliwka, r => { r.moveTo(4, -64); r.bezierCurveTo(24, -112, 66, -104, 58, -72); r.bezierCurveTo(54, -52, 28, -46, 4, -50); r.closePath(); }, 2);
      cut(q, col, r => { r.moveTo(4, -50); r.bezierCurveTo(30, -48, 50, -36, 42, -16); r.bezierCurveTo(34, -2, 14, -22, 4, -40); r.closePath(); }, 1.5);
      cut(q, C.mleko, r => disc(r, 38, -78, 10), 0.6); cut(q, C.buraczek, r => disc(r, 38, -78, 6), 0); cut(q, C.czern, r => disc(r, 38, -78, 2, 5), 0);
      cut(q, C.miod, r => { disc(r, 28, -28, 4); leaf(r, 14, -62, 14, 2, -0.6); }, 0); q.restore(); });
    cut(c, C.mleko, q => { q.moveTo(-9, -70); q.lineTo(9, -70); q.quadraticCurveTo(13, -34, 4, 4); q.lineTo(0, -4); q.lineTo(-4, 4); q.quadraticCurveTo(-13, -34, -9, -70); }, 2);
    cut(c, C.niebo, q => { for (let i = 0; i < 4; i++) leaf(q, 0, -56 + i * 12, 9, 2.4, 1.57); }, 0);
    cut(c, C.mleko, q => disc(q, 0, -82, 13, 15), 2);
    cut(c, C.noc, q => { q.moveTo(-14, -74); q.bezierCurveTo(-20, -106, 20, -106, 14, -74); q.quadraticCurveTo(13, -92, 0, -96); q.quadraticCurveTo(-13, -92, -14, -74); }, 1);
    sym(c, q => cut(q, C.noc, r => { leaf(r, 5, -98, 24, 3, -1.05); disc(r, 17, -119, 3); }, 0.6));
    cut(c, C.czern, q => { disc(q, -5, -83, 3.2, 5); disc(q, 5, -83, 3.2, 5); disc(q, 0, -73, 2 + pw * 2, 2 + pw * 4); }, 0);
    c.restore();
  },
  mamuna(c, t, pw) {
    const col = C.buraczek;
    // warkocze
    sym(c, q => { q.save(); q.translate(13, -78); q.rotate(-0.12 + Math.sin(t * 2) * 0.05 - pw * 0.7); cut(q, C.drewnoC, r => { for (let i = 0; i < 5; i++) disc(r, 4 + i, 6 + i * 11, 6.5 - i * 0.6, 7); }, 1.5); cut(q, C.miod, r => { leaf(r, 9, 58, 10, 4, 0.8); leaf(r, 9, 58, 10, 4, 2.3); }, 0.6); q.restore(); });
    cut(c, col, q => { q.moveTo(-15, -64); q.lineTo(15, -64); q.quadraticCurveTo(22, -40, 32, 0); q.lineTo(-32, 0); q.quadraticCurveTo(-22, -40, -15, -64); }, 2.5);
    // pasiak
    for (const [i, k] of [C.miod, C.zielen, C.mleko, C.chaber].entries()) cut(c, k, q => { const y = -7 - i * 7, w = 29.5 - i * 2.4; poly(q, [-w, y, w, y, w - 1, y - 4, -w + 1, y - 4]); }, 0);
    cut(c, C.mleko, q => { q.moveTo(-15, -64); q.quadraticCurveTo(0, -48, 15, -64); q.lineTo(18, -52); q.quadraticCurveTo(0, -38, -18, -52); q.closePath(); }, 1);
    cut(c, C.mieta, q => disc(q, 0, -80, 16, 17), 2);
    eyes(c, 7, -82, 4.6, C.miod, C.czern, 0, true);
    cut(c, C.czern, q => { q.moveTo(-9, -72); q.quadraticCurveTo(0, -67, 9, -72); q.quadraticCurveTo(0, -62 + pw * 14, -9, -72); }, 0); fangs(c, 5, -70, 3.5, 3);
    // czapka z paprocią
    cut(c, col, q => { q.moveTo(-19, -88); q.quadraticCurveTo(-16, -114, 4, -112); q.quadraticCurveTo(22, -108, 19, -88); q.quadraticCurveTo(0, -95, -19, -88); }, 1.5);
    cut(c, C.zielen, q => { for (let i = 0; i < 5; i++) { leaf(q, 13 + i * 3, -103 - i * 6, 11, 2.6, -0.1); leaf(q, 13 + i * 3, -103 - i * 6, 11, 2.6, -2.2); } rect(q, 12, -106, 2, 6, 0); }, 1);
    // zawiniątko, które mruga
    c.save(); c.translate(0, -38); c.rotate(Math.sin(t * 1.4) * 0.12);
    cut(c, C.mleko, q => leaf(q, -23, 4, 46, 16, -0.12), 1.5); cut(c, C.zielen, q => disc(q, 12, -1, 7), 0.5); cut(c, C.miod, q => { if (t % 3 > 0.2) { disc(q, 10, -2, 1.8); disc(q, 15, -2, 1.8); } }, 0); c.restore();
    sym(c, q => cut(q, dark(col, 0.2), r => { r.moveTo(15, -62); r.quadraticCurveTo(30, -46, 20, -30); r.lineTo(14, -33); r.quadraticCurveTo(18, -44, 11, -54); r.closePath(); }, 1));
  },
  skarbnik(c, t, pw) {
    const col = '#5b5f86';
    sym(c, q => cut(q, C.czern, r => { r.moveTo(3, 0); r.lineTo(5, -18); r.lineTo(17, -18); r.lineTo(22, 0); r.closePath(); }, 1));
    cut(c, col, q => { q.moveTo(-18, -70); q.quadraticCurveTo(0, -78, 18, -70); q.lineTo(25, -14); q.lineTo(-25, -14); q.closePath(); }, 2.5);
    cut(c, C.miod, q => { for (let i = 0; i < 4; i++) { disc(q, -8, -30 - i * 0.1 - i * 8, 1.8); disc(q, 8, -30 - i * 8, 1.8); } rect(q, -24, -24, 48, 4, 0.2); }, 0);
    // kilof
    c.save(); c.translate(23, -58); c.rotate(0.35 - pw * 2.1 + Math.sin(t * 1.5) * 0.04); cut(c, C.drewno, q => rect(q, -2, -34, 4.5, 62, 0.4), 1.2); cut(c, C.niebo, q => { q.moveTo(-24, -24); q.quadraticCurveTo(0, -46, 24, -24); q.quadraticCurveTo(0, -34, -24, -24); }, 1.2); c.restore();
    cut(c, C.glina, q => disc(q, 0, -82, 15, 14), 1.5);
    // broda jak korzenie
    cut(c, C.mleko, q => { q.moveTo(-16, -84); q.quadraticCurveTo(-24, -56, -13, -42); q.lineTo(-9, -52); q.lineTo(-5, -34); q.lineTo(0, -48); q.lineTo(5, -34); q.lineTo(9, -52); q.lineTo(13, -42); q.quadraticCurveTo(24, -56, 16, -84); q.quadraticCurveTo(0, -70, -16, -84); }, 1.5);
    cut(c, C.czern, q => { q.moveTo(-6, -70); q.quadraticCurveTo(0, -66, 6, -70); q.quadraticCurveTo(0, -62 + pw * 8, -6, -70); }, 0);
    eyes(c, 6.5, -86, 4, C.miod, C.czern);
    cut(c, C.czern, q => { q.moveTo(-19, -91); q.quadraticCurveTo(-17, -112, 0, -112); q.quadraticCurveTo(17, -112, 19, -91); q.quadraticCurveTo(0, -97, -19, -91); }, 1.5);
    // lampa na czole
    cut(c, 'rgba(255,210,122,.28)', q => poly(q, [0, -104, -46, -138, 46, -138]), 0);
    cut(c, C.miod, q => star(q, 0, -103, 8 + Math.sin(t * 6) * 0.8 + pw * 4, 8, 0.6), 0.8);
    sym(c, q => cut(q, dark(col), r => { r.moveTo(17, -68); r.quadraticCurveTo(34, -52, 26, -32); r.lineTo(18, -34); r.quadraticCurveTo(22, -48, 13, -56); r.closePath(); }, 1));
  },
  planetnik(c, t, pw) {
    // chmura na sznurku
    c.save(); c.translate(Math.sin(t * 0.9) * 5, Math.sin(t * 1.3) * 2 - 6);
    cut(c, C.niebo, q => { disc(q, -20, -106, 17, 13); disc(q, 2, -114, 21, 16); disc(q, 24, -106, 17, 12); rect(q, -32, -106, 66, 12, 0); }, 2);
    cut(c, C.chaber, q => { for (let i = 0; i < 5; i++) { const y = (t * 60 + i * 23) % 34; leaf(q, -24 + i * 12, -92 + y, 8, 1.6, 1.4); } }, 0);
    if (pw > 0.05 || t % 4 < 0.12) cut(c, C.miod, q => poly(q, [6, -96, -8, -76, 1, -77, -5, -58, 14, -82, 4, -81, 12, -96]), 1);
    c.restore();
    cut(c, C.chaber, q => { q.moveTo(-12, -58); q.lineTo(12, -58); q.quadraticCurveTo(20, -30, 26, 0); teeth(q, -26, 26, -3, 6, 10, -8); q.moveTo(26, -6); q.lineTo(-26, -6); q.quadraticCurveTo(-20, -30, -12, -58); q.closePath(); }, 2.2);
    cut(c, C.mleko, q => { star(q, 0, -18, 9, 8); star(q, -14, -14, 5, 6); star(q, 14, -14, 5, 6); }, 0);
    c.strokeStyle = C.miod; c.lineWidth = 2; c.beginPath(); c.moveTo(20, -50 - pw * 18); c.quadraticCurveTo(34, -72, 20 + Math.sin(t * 0.9) * 5, -98); c.stroke();
    sym(c, q => { q.save(); q.translate(11, -54); q.rotate(-pw * 1.2); cut(q, dark(C.chaber, 0.25), r => { r.moveTo(0, -4); r.quadraticCurveTo(18, 0, 12, 16); r.lineTo(5, 14); r.quadraticCurveTo(8, 6, -2, 6); r.closePath(); }, 1); q.restore(); });
    cut(c, C.roz, q => disc(q, 0, -68, 11, 11), 1.4);
    // wąsy z wiatru
    sym(c, q => cut(q, C.mleko, r => { r.moveTo(0, -64); r.bezierCurveTo(12, -70, 26, -58, 30, -68 + Math.sin(t * 2.2) * 3); r.bezierCurveTo(28, -50, 8, -52, 0, -60); r.closePath(); }, 0.8));
    eyes(c, 5, -71, 3.4, C.mleko, C.noc);
    // słomkowy kapelusz
    cut(c, C.szafran, q => { disc(q, 0, -77, 30, 6); q.moveTo(-13, -78); q.quadraticCurveTo(0, -102, 13, -78); q.closePath(); }, 1.8); cut(c, C.buraczek, q => { q.moveTo(-12.5, -80); q.quadraticCurveTo(0, -76, 12.5, -80); q.lineTo(11, -84); q.quadraticCurveTo(0, -81, -11, -84); q.closePath(); }, 0);
  },
  strzyga(c, t, pw) {
    const f = pw * 0.5 + Math.sin(t * 1.8) * 0.04;
    sym(c, q => { q.save(); q.translate(13, -62); q.rotate(-f); 
      cut(q, C.noc, r => { r.moveTo(-4, -8); r.quadraticCurveTo(40, -26, 48, 10); for (let i = 0; i < 5; i++) { r.lineTo(44 - i * 9, 42 + (i % 2) * 6 - i * 2); r.lineTo(38 - i * 8, 28 - i * 3); } r.lineTo(-2, 22); r.closePath(); }, 2);
      cut(q, C.granat, r => { for (let i = 0; i < 4; i++) leaf(r, 6 + i * 9, -2 + i * 2, 26, 4, 1.35); }, 0.6); q.restore(); });
    cut(c, C.mleko, q => { q.moveTo(-16, -66); q.quadraticCurveTo(-24, -30, -12, -8); q.lineTo(12, -8); q.quadraticCurveTo(24, -30, 16, -66); q.closePath(); }, 2.2);
    // dwa serca
    const beat = 1 + Math.max(0, Math.sin(t * 5)) * 0.14 + pw * 0.2, beat2 = 1 + Math.max(0, Math.sin(t * 5 + 1.8)) * 0.14 + pw * 0.2;
    for (const [s, b, col] of [[-1, beat, C.buraczek], [1, beat2, C.wino]] as const) cut(c, col, q => { const x = s * 7.5, y = -42; q.moveTo(x, y + 8 * b); q.bezierCurveTo(x - 11 * b, y, x - 6 * b, y - 9 * b, x, y - 3 * b); q.bezierCurveTo(x + 6 * b, y - 9 * b, x + 11 * b, y, x, y + 8 * b); }, 0.6);
    cut(c, C.niebo, q => { for (let r = 0; r < 2; r++) scallop(q, -14 + r, 14 - r, -24 + r * 8, 7, -26 + r * 8, false); }, 0);
    cut(c, C.szafran, q => { for (const s of [-1, 1]) for (let i = -1; i < 2; i++) leaf(q, s * 8, -9, 13, 2.6, 1.57 + i * 0.5); }, 1);
    // sowia głowa
    cut(c, C.mleko, q => { q.moveTo(-26, -104); q.quadraticCurveTo(-12, -106, 0, -100); q.quadraticCurveTo(12, -106, 26, -104); q.quadraticCurveTo(28, -62, 0, -60); q.quadraticCurveTo(-28, -62, -26, -104); }, 2);
    cut(c, C.noc, q => { for (const s of [-1, 1]) for (let i = 0; i < 9; i++) leaf(q, s * 11, -85, 14, 2.6, (i / 9) * Math.PI * 2); }, 0);
    eyes(c, 11, -85, 8.4, C.miod, C.czern, 0, true);
    cut(c, C.wino, q => { q.moveTo(-14, -73); q.quadraticCurveTo(0, -70, 14, -73); q.quadraticCurveTo(0, -56 + pw * 16, -14, -73); }, 0);
    fangs(c, 11, -72, 4, 6); cut(c, '#ffffff', q => { for (let i = 0; i < 5; i++) poly(q, [-7 + i * 3, -63.5 + pw * 6, -4 + i * 3, -63.5 + pw * 6, -5.5 + i * 3, -67 + pw * 5]); }, 0);
  },
};

export function drawDemon(c: Ctx, id: DemonId, t: number, power = 0) { FIG[id](c, t, power); }

/** Oko Licha w kurpiowskiej gwieździe. Jest księżycem, zegarem i godłem gry. */
export function drawEye(c: Ctx, r: number, look: { x: number; y: number }, lid: number, t: number, tone: { ring: string; ray: string; ball: string } = { ring: C.buraczek, ray: C.miod, ball: C.mleko }) {
  const N = 16;
  c.save(); c.rotate(t * 0.02);
  cut(c, tone.ray, q => { for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; leaf(q, Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, r * (i % 2 ? 0.52 : 0.78), r * 0.17, a); } }, r * 0.03);
  cut(c, C.zielen, q => { for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * Math.PI * 2; leaf(q, Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, r * 0.36, r * 0.07, a); } }, r * 0.02);
  cut(c, tone.ring, q => { for (let i = 0; i < N * 2; i++) { const a = (i / N) * Math.PI; disc(q, Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97, r * 0.11); } disc(q, 0, 0, r * 0.98); }, r * 0.03);
  cut(c, tone.ray, q => { for (let i = 0; i < N * 2; i++) { const a = (i / N) * Math.PI; disc(q, Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96, r * 0.045); } }, 0);
  c.restore();
  cut(c, C.noc, q => disc(q, 0, 0, r * 0.84), 0);
  c.save(); c.beginPath(); disc(c, 0, 0, r * 0.84); c.clip();
  const open = Math.max(0.02, 1 - lid);
  c.beginPath(); c.moveTo(-r * 0.8, 0); c.quadraticCurveTo(0, -r * 1.12 * open, r * 0.8, 0); c.quadraticCurveTo(0, r * 1.0 * open, -r * 0.8, 0); c.closePath();
  c.fillStyle = tone.ball; c.fill(); c.clip();
  const d = Math.hypot(look.x, look.y) || 1, m = Math.min(1, d / 260) * r * 0.26, x = (look.x / d) * m, y = (look.y / d) * m * 0.8;
  cut(c, C.zielen, q => disc(q, x, y, r * 0.42), 0);
  cut(c, C.miod, q => star(q, x, y, r * 0.4, 14, 0.62), 0);
  cut(c, C.czern, q => { disc(q, x, y, r * 0.1, r * 0.33); disc(q, x, y, r * 0.17, r * 0.2); }, 0);
  cut(c, '#ffffff', q => disc(q, x - r * 0.13, y - r * 0.16, r * 0.06), 0);
  c.restore();
}

/** Kogut-wycinanka: zapowiada świt. */
export function drawRooster(c: Ctx, s: number, crow = 0) {
  c.save(); c.scale(s, s);
  const tail = [C.zielen, C.szafran, C.chaber, C.buraczek, C.mieta];
  tail.forEach((col, i) => cut(c, col, q => { const a = -2.75 + i * 0.27; q.moveTo(-14, -34); q.quadraticCurveTo(-14 + Math.cos(a) * 50, -46 + Math.sin(a) * 44, -14 + Math.cos(a - 0.35) * 62, -30 + Math.sin(a) * 34); q.quadraticCurveTo(-14 + Math.cos(a) * 36, -40 + Math.sin(a) * 26, -14, -26); q.closePath(); }, 1.5));
  cut(c, C.szafran, q => { for (const x of [-3, 8]) { rect(q, x, -14, 3, 13, 0); leaf(q, x + 1, -1, 11, 2.5, 0); leaf(q, x + 1, -1, 9, 2.5, 2.8); } }, 1);
  c.save(); c.translate(10, -40); c.rotate(-crow * 0.35); c.translate(-10, 40);
  cut(c, C.buraczek, q => { q.moveTo(-20, -40); q.quadraticCurveTo(2, -36, 8, -74); q.quadraticCurveTo(16, -86, 26, -76); q.quadraticCurveTo(30, -44, 22, -26); q.quadraticCurveTo(8, -8, -10, -16); q.quadraticCurveTo(-22, -24, -20, -40); }, 2);
  cut(c, C.miod, q => { for (let i = 0; i < 4; i++) leaf(q, 10 + i * 4, -62, 24, 4, 1.9 - i * 0.24); }, 0.8);
  cut(c, C.wino, q => { disc(q, 13, -84, 5); disc(q, 20, -86, 5.5); disc(q, 27, -82, 4.5); leaf(q, 28, -70, 12, 4, 1.4); }, 1);
  cut(c, C.szafran, q => { poly(q, [29, -76, 43, -75 - crow * 7, 29, -71]); if (crow) poly(q, [28, -71, 40, -66 + crow * 5, 27, -67]); }, 0.8); cut(c, C.czern, q => disc(q, 23, -75, 2.2), 0);
  c.restore();
  cut(c, C.chaber, q => { for (let i = 0; i < 4; i++) leaf(q, 8, -34, 26 - i * 2, 5, 2.75 + i * 0.25); }, 1.2);
  cut(c, C.miod, q => tulip(q, 14, -20, 6), 0);
  c.restore();
}
