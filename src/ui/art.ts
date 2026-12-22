import type { DemonId, Look } from '../data/types.ts';
import { DEMONS } from '../data/demons.ts';
import { drawDemon, drawEye, drawRooster } from '../render/demons.ts';
import { drawBust } from '../render/people.ts';
import { sprite } from '../render/icons.ts';
import { C, cut, leaf, rect, star, dark, paperMode } from '../render/paper.ts';

export const demonArt = (id: DemonId, px: number) => sprite(px, px, c => {
  paperMode(false, 1); const k = px / 136; c.translate(px / 2, px * 0.96); c.scale(k, k);
  cut(c, dark(DEMONS[id].color, 0.35), q => star(q, 0, -62, 64, 20, 0.88), 0);
  if (id === 'planetnik') { c.translate(0, 2); c.scale(0.9, 0.9); }
  drawDemon(c, id, 0.9, 0);
}, 'art');
export const bustArt = (look: Look, px: number, scare: 0 | 1 | 2 | 3 = 0) => sprite(px, px, c => { paperMode(false, 1); drawBust(c, look, px, scare); }, 'bust');
export const eyeArt = (px: number) => sprite(px, px, c => { paperMode(false, 1); c.translate(px / 2, px / 2); drawEye(c, px * 0.29, { x: 40, y: 20 }, 0.06, 0); }, 'art');
export const roosterArt = (px: number) => sprite(px, px, c => { paperMode(false, 1); c.translate(px * 0.6, px * 0.95); drawRooster(c, px / 124, 1); }, 'art');
export const featherArt = (px: number, on: boolean) => sprite(px, px, c => {
  paperMode(false, 1); c.translate(px / 2, px / 2); c.rotate(-0.7); const k = px / 40; c.scale(k, k);
  if (on) { cut(c, C.buraczek, q => leaf(q, -16, 0, 32, 11, 0), 1.4); cut(c, C.miod, q => leaf(q, -6, 0, 21, 5.5, 0), 0); cut(c, C.zielen, q => leaf(q, 4, 0, 11, 3, 0), 0); cut(c, '#fff', q => rect(q, -20, -0.7, 32, 1.4, 0), 0); }
  else { c.strokeStyle = '#98a5d6'; c.lineWidth = 1.6; c.setLineDash([3, 3]); c.beginPath(); leaf(c, -16, 0, 32, 11, 0); c.stroke(); }
}, 'feather');
