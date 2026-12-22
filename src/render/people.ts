import type { Look } from '../data/types.ts';
import { C, cut, disc, poly, rect, round, star, leaf, scallop, dark, lite, type Ctx } from './paper.ts';

export interface Pose {
  /** Faza kroku w radianach. */
  walk: number;
  moving: boolean;
  running: boolean;
  dir: 1 | -1;
  /** 0 spokój, 1 niepokój, 2 strach, 3 panika. */
  scare: 0 | 1 | 2 | 3;
  sleep?: boolean;
  ritual?: boolean;
  search?: boolean;
  t: number;
}

function limb(c: Ctx, x: number, y: number, len: number, w: number, a: number, col: string, end?: string) {
  c.save(); c.translate(x, y); c.rotate(a);
  cut(c, col, q => round(q, -w / 2, -w / 2, w, len + w / 2, w / 2.4), 1);
  if (end) cut(c, end, q => disc(q, 0, len, w * 0.52), 0.5);
  c.restore();
}

/** Papierowy pajacyk na nitach. (0,0) to stopy, około 92 jednostek wzrostu. */
export function drawPerson(c: Ctx, L: Look, p: Pose) {
  const wide = L.build === 'gruby' ? 1.38 : L.build === 'chudy' ? 0.82 : 1;
  const tall = L.build === 'maly' ? 0.8 : L.build === 'chudy' ? 1.05 : L.build === 'gruby' ? 0.97 : 1;
  c.save();
  if (p.sleep) { c.translate(-34 * p.dir, -34); c.rotate((-Math.PI / 2) * p.dir); c.translate(0, 0); }
  c.scale(p.dir * tall, tall);
  const amp = p.moving ? (p.running ? 0.85 : 0.5) : 0;
  const s = Math.sin(p.walk) * amp;
  const bob = p.moving ? Math.abs(Math.cos(p.walk)) * (p.running ? 4 : 2) : Math.sin(p.t * 2) * 0.5;
  const shake = p.scare >= 2 && !p.moving ? Math.sin(p.t * 46) * 0.9 : 0;
  c.translate(shake, -bob);
  const lean = p.running ? 0.16 : 0;
  c.rotate(lean);

  const shoe = dark(L.bottom, 0.55);
  // nogi
  for (const [k, side] of [[-1, -1], [1, 1]] as const) {
    c.save(); c.translate(side * 5.5 * wide, -40); c.rotate(s * k);
    cut(c, L.dress ? L.skin : L.bottom, q => round(q, -4.6, -4, 9.2, 40, 4), 1);
    cut(c, shoe, q => { q.moveTo(-5, 40); q.lineTo(-5, 33); q.quadraticCurveTo(4, 32, 11, 38); q.lineTo(11, 40); q.closePath(); }, 1);
    c.restore();
  }
  // ręka z tyłu
  const up = p.scare === 3 ? 2.6 : p.scare === 2 ? 1.9 : p.ritual ? 1.9 : 0.12;
  const wave = p.scare === 3 ? Math.sin(p.t * 22) * 0.35 : p.ritual ? Math.sin(p.t * 7) * 0.4 : p.search ? Math.sin(p.t * 6) * 0.5 + 0.5 : 0;
  limb(c, -10 * wide, -70, 27, 7, up + wave + s * 0.9, dark(L.top, 0.18), L.skin);

  // tułów
  cut(c, L.top, q => {
    if (L.dress) { q.moveTo(-10 * wide, -76); q.lineTo(10 * wide, -76); q.lineTo(11 * wide, -52); q.quadraticCurveTo(16 * wide, -32, 19 * wide, -16); q.lineTo(-19 * wide, -16); q.quadraticCurveTo(-16 * wide, -32, -11 * wide, -52); q.closePath(); }
    else { q.moveTo(-11 * wide, -76); q.quadraticCurveTo(0, -79, 11 * wide, -76); q.lineTo(12.5 * wide, -38); q.lineTo(-12.5 * wide, -38); q.closePath(); }
  }, 1.6);
  if (L.dress) cut(c, lite(L.top, 0.35), q => scallop(q, -18.5 * wide, 18.5 * wide, -18, 7, -23), 0);
  else cut(c, L.bottom, q => rect(q, -12.5 * wide, -42, 25 * wide, 6, 0.3), 0);
  switch (L.extra) {
    case 'krawat': cut(c, '#ffffff', q => poly(q, [-5, -77, 5, -77, 0, -64]), 0); cut(c, C.buraczek, q => poly(q, [-2.5, -75, 2.5, -75, 3.5, -57, 0, -52, -3.5, -57]), 0.6); break;
    case 'kitel': cut(c, C.niebo, q => { rect(q, -1, -76, 2, 38, 0.2); rect(q, 5, -62, 6, 6, 0.2); }, 0); break;
    case 'stula': cut(c, C.sliwka, q => { poly(q, [-9, -77, -4, -77, -3, -36, -9, -36]); poly(q, [4, -77, 9, -77, 9, -36, 3, -36]); }, 0.8); cut(c, C.miod, q => { star(q, -6, -43, 3, 4); star(q, 6, -43, 3, 4); }, 0); break;
    case 'aparat': cut(c, C.czern, q => { round(q, -8, -62, 16, 11, 2); rect(q, -3, -65, 6, 4, 0.2); }, 1); cut(c, C.niebo, q => disc(q, 0, -56.5, 3.6), 0); break;
  }

  // głowa
  c.save(); c.translate(0, -80); c.rotate(p.scare >= 2 ? Math.sin(p.t * 18) * 0.06 : p.search ? 0.2 : 0);
  if (L.hairStyle === 'dlugie') cut(c, L.hair, q => { q.moveTo(-13, -14); q.quadraticCurveTo(-18, 14, -12, 22); q.lineTo(9, 20); q.quadraticCurveTo(10, 0, 12, -14); q.closePath(); }, 1);
  if (L.hairStyle === 'welon') cut(c, '#ffffffcc', q => { q.moveTo(-6, -26); q.quadraticCurveTo(-34, 6, -28, 46); q.lineTo(-4, 34); q.lineTo(6, -22); q.closePath(); }, 1);
  if (L.hairStyle === 'kucyk') cut(c, L.hair, q => leaf(q, -8, -20, 26, 7, 2.3), 1);
  if (L.hairStyle === 'afro') cut(c, L.hair, q => { for (let i = 0; i < 9; i++) { const a = Math.PI * 0.92 + (i / 8) * Math.PI * 1.16; disc(q, Math.cos(a) * 12, -12 + Math.sin(a) * 12, 7); } disc(q, 0, -14, 14); }, 1);
  cut(c, L.skin, q => { rect(q, -3.5, -4, 7, 8, 0); disc(q, 0, -11, 11, 12); disc(q, 11.5, -9, 2.6, 2); }, 1.4);
  switch (L.hairStyle) {
    case 'krotkie': cut(c, L.hair, q => { q.moveTo(-12, -8); q.quadraticCurveTo(-14, -27, 2, -26); q.quadraticCurveTo(13, -25, 11, -15); q.quadraticCurveTo(2, -20, -6, -15); q.lineTo(-8, -7); q.closePath(); }, 0.8); break;
    case 'bob': cut(c, L.hair, q => { q.moveTo(-13, 0); q.quadraticCurveTo(-17, -27, 0, -26); q.quadraticCurveTo(14, -26, 12, -14); q.quadraticCurveTo(2, -20, -5, -14); q.lineTo(-5, 1); q.closePath(); }, 0.8); break;
    case 'dlugie': cut(c, L.hair, q => { q.moveTo(-12, -4); q.quadraticCurveTo(-16, -27, 0, -26); q.quadraticCurveTo(14, -25, 12, -12); q.quadraticCurveTo(4, -21, -5, -16); q.closePath(); }, 0.8); break;
    case 'kok': cut(c, L.hair, q => { disc(q, -4, -28, 7); q.moveTo(-12, -6); q.quadraticCurveTo(-15, -26, 0, -25); q.quadraticCurveTo(13, -25, 11, -14); q.quadraticCurveTo(0, -20, -7, -10); q.closePath(); }, 0.8); break;
    case 'kucyk': case 'welon': cut(c, L.hair, q => { q.moveTo(-12, -8); q.quadraticCurveTo(-14, -27, 1, -26); q.quadraticCurveTo(14, -25, 11, -14); q.quadraticCurveTo(0, -21, -7, -12); q.closePath(); }, 0.8);
      if (L.hairStyle === 'welon') cut(c, C.szafran, q => { for (let i = 0; i < 4; i++) star(q, -7 + i * 5, -25 + Math.abs(i - 1.5), 3.4, 5); }, 0.5); break;
    case 'lysy': cut(c, L.hair, q => { q.moveTo(-12, -4); q.quadraticCurveTo(-14, -14, -9, -17); q.lineTo(-7, -6); q.closePath(); }, 0.5); break;
    case 'irokez': cut(c, L.hair, q => poly(q, [-11, -14, -14, -24, -7, -22, -6, -32, 0, -24, 5, -32, 7, -22, 12, -24, 9, -16, 0, -20]), 0.8); break;
    case 'czapka': cut(c, dark(L.top, 0.35), q => { q.moveTo(-12, -14); q.quadraticCurveTo(-12, -29, 1, -28); q.quadraticCurveTo(12, -27, 12, -16); q.lineTo(20, -13); q.lineTo(12, -12); q.closePath(); }, 0.8); break;
    case 'kapelusz': cut(c, L.hair === '#1f1a2b' ? C.czern : C.drewno, q => { disc(q, 0, -19, 19, 4); poly(q, [-10, -19, -8, -33, 8, -33, 10, -19]); }, 1); cut(c, C.buraczek, q => rect(q, -9.4, -24, 18.8, 4, 0.2), 0); break;
    case 'chustka': cut(c, L.hair, q => { q.moveTo(-13, 6); q.quadraticCurveTo(-18, -26, 0, -27); q.quadraticCurveTo(15, -26, 11, -12); q.quadraticCurveTo(0, -20, -5, -8); q.lineTo(-4, 4); q.closePath(); }, 0.8); cut(c, C.miod, q => { disc(q, -9, -12, 1.8); disc(q, -5, -20, 1.8); disc(q, 4, -23, 1.8); }, 0); break;
  }
  // twarz
  const ink = '#1d1838';
  if (p.sleep) {
    cut(c, ink, q => { rect(q, 0.5, -11, 4, 1.4, 0); rect(q, 6.5, -11, 3.6, 1.4, 0); disc(q, 5, -4, 1.4); }, 0);
  } else if (p.scare >= 2) {
    cut(c, '#ffffff', q => { disc(q, 2.6, -12, 3.6); disc(q, 9, -12, 3.2); }, 0);
    cut(c, ink, q => { disc(q, 3.2, -12, 1.3); disc(q, 9.2, -12, 1.3); disc(q, 6, -4, 2.6, p.scare === 3 ? 4.6 : 3.2); }, 0);
  } else {
    cut(c, ink, q => { disc(q, 3, -12, 1.6); disc(q, 9, -12, 1.5); if (p.scare === 1) disc(q, 6, -4.5, 1.7); else rect(q, 3.5, -5.5, 5, 1.4, 0); }, 0);
    if (p.scare === 1) cut(c, ink, q => { poly(q, [0, -16, 4.5, -18, 4.5, -17, 0, -15]); poly(q, [7.5, -18, 11, -16.4, 11, -15.4, 7.5, -17]); }, 0);
  }
  if (L.extra === 'broda') cut(c, L.hair, q => { q.moveTo(-6, -8); q.quadraticCurveTo(-6, 8, 5, 7); q.quadraticCurveTo(12, 4, 11, -7); q.quadraticCurveTo(6, -6, 4, -7.5); q.closePath(); if (p.scare < 2) return; }, 0.6);
  if (L.extra === 'wasy') cut(c, L.hair === '#c7cad6' || L.hair === '#dfe3ee' || L.hair === '#b9bcc9' ? '#f4f6ff' : L.hair, q => { leaf(q, 6, -7, 9, 3, 0.3); leaf(q, 6, -7, 9, 3, Math.PI - 0.3); }, 0.4);
  if (L.extra === 'okulary') { c.strokeStyle = ink; c.lineWidth = 1.3; c.beginPath(); disc(c, 2.6, -12, 4); disc(c, 10, -12, 3.6); c.moveTo(-1.4, -12); c.lineTo(-9, -13); c.stroke(); }
  if (L.extra === 'sluchawki') { c.strokeStyle = C.czern; c.lineWidth = 2.6; c.beginPath(); c.arc(0, -13, 13.5, Math.PI * 1.05, Math.PI * 1.9); c.stroke(); cut(c, C.buraczek, q => disc(q, -4, -10, 4.6, 6), 0.6); }
  c.restore();

  // ręka z przodu i nity
  limb(c, 10 * wide, -70, 27, 7.4, -(up + wave) - s * 0.9, L.top, L.skin);
  if (p.ritual) { // kadzidło
    c.save(); c.translate(10 * wide, -70); c.rotate(-(up + wave)); c.translate(0, 28); c.rotate(up + wave + Math.sin(p.t * 7) * 0.5);
    cut(c, C.miod, q => { rect(q, -0.8, 0, 1.6, 16, 0); disc(q, 0, 20, 6, 5); }, 0.8); c.restore();
  }
  cut(c, 'rgba(255,255,255,.75)', q => { disc(q, 10 * wide, -70, 1.5); if (!L.dress) { disc(q, -5.5 * wide, -40, 1.3); disc(q, 5.5 * wide, -40, 1.3); } }, 0);
  c.restore();
}

/** Popiersie do list i kart. */
export function drawBust(c: Ctx, L: Look, size: number, scare: 0 | 1 | 2 | 3) {
  c.save(); c.translate(size * 0.46, size * 1.02); const k = size / 48; c.scale(k, k); c.translate(0, 58);
  drawPerson(c, { ...L, build: L.build === 'maly' ? undefined : L.build }, { walk: 0, moving: false, running: false, dir: 1, scare: scare === 3 ? 2 : scare, t: 0 });
  c.restore();
}
