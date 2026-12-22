import type { AnchorType, Tag } from '../data/types.ts';
import { C, cut, disc, leaf, poly, rect, round, canvas, type Ctx } from './paper.ts';

const I: Record<AnchorType | Tag, (c: Ctx) => void> = {
  woda: c => cut(c, C.chaber, q => { q.moveTo(0, -10); q.quadraticCurveTo(9, 2, 6, 6); q.quadraticCurveTo(0, 12, -6, 6); q.quadraticCurveTo(-9, 2, 0, -10); }, 1),
  ogien: c => { cut(c, C.buraczek, q => { q.moveTo(0, 9); q.bezierCurveTo(-11, 7, -6, -3, 0, -11); q.bezierCurveTo(4, -4, 11, 5, 0, 9); }, 1); cut(c, C.miod, q => { q.moveTo(0, 8); q.bezierCurveTo(-5, 6, -3, 1, 0, -3); q.bezierCurveTo(3, 1, 5, 6, 0, 8); }, 0); },
  szklo: c => { cut(c, C.szafran, q => disc(q, 0, 0, 7.5, 10.5), 1); cut(c, C.niebo, q => disc(q, 0, 0, 5, 8), 0); cut(c, '#ffffff', q => poly(q, [-3, 3, 2, -5, 3.4, -4, -1.6, 4]), 0); },
  prad: c => cut(c, C.miod, q => poly(q, [3, -11, -7, 2, -1, 1.5, -3, 11, 7, -2, 1, -1.5]), 1),
  graty: c => { cut(c, C.drewno, q => rect(q, -8, -10, 16, 19, 0.2), 1); cut(c, C.szafran, q => { rect(q, -6, -8, 5.2, 14, 0); rect(q, 0.8, -8, 5.2, 14, 0); }, 0); },
  sen: c => { cut(c, C.drewno, q => { rect(q, -11, -7, 3, 15, 0); rect(q, 8, -1, 3, 9, 0); }, 1); cut(c, C.buraczek, q => rect(q, -8, 0, 16, 5, 0), 1); cut(c, '#ffffff', q => round(q, -8, -4, 7, 5, 2), 0.5); },
  prog: c => { cut(c, C.szafran, q => rect(q, -6.5, -11, 13, 21, 0.2), 1); cut(c, C.glina, q => { rect(q, -4, -8.5, 8, 7, 0); rect(q, -4, 0.5, 8, 7, 0); }, 0); cut(c, C.czern, q => disc(q, 4, 0, 1.1), 0); },
  ziemia: c => { cut(c, C.zielen, q => { for (let i = 0; i < 5; i++) leaf(q, 0, 3, 14, 3, -1.57 + (i - 2) * 0.55); }, 0.8); cut(c, C.glina, q => poly(q, [-6, 2, 6, 2, 4, 11, -4, 11]), 1); },
  ciemnosc: c => { cut(c, C.miod, q => disc(q, 0, 0, 9), 1); cut(c, C.noc, q => disc(q, 4, -2, 8), 0); },
  halas: c => { cut(c, C.buraczek, q => poly(q, [-9, -3, -5, -3, 1, -9, 1, 9, -5, 3, -9, 3]), 1); c.strokeStyle = C.buraczek; c.lineWidth = 2; for (const r of [5, 9]) { c.beginPath(); c.arc(1, 0, r, -0.8, 0.8); c.stroke(); } },
  dotyk: c => cut(c, C.roz, q => { round(q, -6, -1, 12, 11, 4); for (let i = 0; i < 4; i++) round(q, -6 + i * 3.1, -10 + Math.abs(i - 1.5) * 1.5, 2.6, 12, 1.2); leaf(q, 5, 5, 8, 3, -0.7); }, 1),
  lustra: c => I.szklo(c),
  ciasnota: c => { cut(c, C.mur, q => { rect(q, -11, -10, 4, 20, 0); rect(q, 7, -10, 4, 20, 0); }, 1); cut(c, C.miod, q => { poly(q, [-6, 0, -1, -4, -1, 4]); poly(q, [6, 0, 1, -4, 1, 4]); }, 0); },
  burza: c => { cut(c, C.niebo, q => { disc(q, -4, -3, 6, 5); disc(q, 4, -4, 6, 5); rect(q, -9, -3, 18, 5, 0); }, 1); cut(c, C.miod, q => poly(q, [1, 1, -4, 7, 0, 6.5, -2, 12, 5, 4.5, 1, 5]), 0); },
  zwierzeta: c => cut(c, C.glina, q => { disc(q, 0, 4, 6, 5); disc(q, -7, -2, 2.6, 3.4); disc(q, -2.6, -6, 2.6, 3.4); disc(q, 2.6, -6, 2.6, 3.4); disc(q, 7, -2, 2.6, 3.4); }, 1),
};

export function drawIcon(c: Ctx, id: AnchorType | Tag, s = 1) { c.save(); c.scale(s, s); I[id](c); c.restore(); }

/** Rysunek jako element DOM w rozdzielczości ekranu. */
export function sprite(w: number, h: number, draw: (c: Ctx) => void, cls = ''): HTMLCanvasElement {
  const d = Math.min(3, window.devicePixelRatio || 1);
  const [cv, c] = canvas(w * d, h * d);
  cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.className = cls;
  cv.setAttribute('aria-hidden', 'true');
  c.scale(d, d); draw(c);
  return cv;
}
export const icon = (id: AnchorType | Tag, px = 22) => sprite(px, px, c => { c.translate(px / 2, px / 2); drawIcon(c, id, px / 26); }, 'ico');
