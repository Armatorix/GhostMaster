import { seeded } from '../world/units.ts';

type C = CanvasRenderingContext2D;
/** Płótno w gęstości ekranu; rysunek w polu 100×100. */
function plate(px: number, cls: string, draw: (c: C) => void) {
  const d = Math.min(3, devicePixelRatio || 1), cv = document.createElement('canvas'), c = cv.getContext('2d')!; cv.width = cv.height = Math.round(px * d); cv.style.width = cv.style.height = `${px}px`; cv.className = cls; cv.setAttribute('aria-hidden', 'true'); c.scale((px * d) / 100, (px * d) / 100); c.lineCap = c.lineJoin = 'round'; draw(c); return cv;
}
const path = (_: C, d: string) => new Path2D(d);

/** Oko Licha: jedno, mokre, w kłębie sadzy. */
export const eyeArt = (px: number) => plate(px, 'art eye', c => {
  const r = seeded(41), fine = px > 70, lids = 'M6 53C20 34 37 25 53 26c17 1 31 11 41 24-11 14-26 23-43 23C33 73 18 66 6 53Z';
  let g = c.createRadialGradient(50, 50, 12, 50, 50, 50); g.addColorStop(0, 'rgba(6,4,3,1)'); g.addColorStop(0.62, 'rgba(10,7,6,.92)'); g.addColorStop(1, 'rgba(10,7,6,0)'); c.fillStyle = g; c.fillRect(0, 0, 100, 100);
  c.strokeStyle = 'rgba(176,152,120,.30)'; c.lineWidth = fine ? 0.55 : 1.1; for (let i = 0; i < (fine ? 46 : 16); i++) { const a = r() * 6.28, q = 33 + r() * 6, l = 5 + r() * 10; c.beginPath(); c.moveTo(50 + Math.cos(a) * q * 1.22, 50 + Math.sin(a) * q * 0.92); c.quadraticCurveTo(50 + Math.cos(a + 0.12) * (q + l * 0.5) * 1.2, 50 + Math.sin(a + 0.12) * (q + l * 0.5) * 0.92, 50 + Math.cos(a + 0.3) * (q + l), 50 + Math.sin(a + 0.3) * (q + l) * 0.94); c.stroke(); }
  const eye = path(c, lids); c.save(); c.clip(eye); g = c.createRadialGradient(47, 46, 4, 50, 50, 46); g.addColorStop(0, '#d8cba6'); g.addColorStop(0.5, '#ab9a77'); g.addColorStop(0.85, '#57402f'); g.addColorStop(1, '#1c100c'); c.fillStyle = g; c.fillRect(0, 0, 100, 100);
  for (let i = 0; i < (fine ? 22 : 8); i++) { let a = (i % 2 ? 0 : Math.PI) + (r() - 0.5) * 1.5, x = 50 + Math.cos(a) * 46, y = 50 + Math.sin(a) * 26; c.strokeStyle = `rgba(122,24,26,${0.35 + r() * 0.4})`; c.lineWidth = (fine ? 0.7 : 1.2) * (0.5 + r()); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 5; k++) { a += (r() - 0.5) * 1.1; x -= Math.cos(a) * 4.6; y -= Math.sin(a) * 3 - (r() - 0.5) * 3; c.lineTo(x, y); } c.stroke(); }
  const ix = 51, iy = 48, R = 19.5; g = c.createRadialGradient(ix, iy + 3, 2, ix, iy, R); g.addColorStop(0, '#ffdf8e'); g.addColorStop(0.42, '#e0922e'); g.addColorStop(0.8, '#8a4212'); g.addColorStop(1, '#1d0c05'); c.fillStyle = g; c.beginPath(); c.arc(ix, iy, R, 0, 7); c.fill();
  for (let i = 0; i < (fine ? 70 : 22); i++) { const a = r() * 6.28, b = 0.34 + r() * 0.2, e = 0.7 + r() * 0.24; c.strokeStyle = r() > 0.5 ? 'rgba(255,222,140,.5)' : 'rgba(70,26,6,.6)'; c.lineWidth = fine ? 0.5 : 1; c.beginPath(); c.moveTo(ix + Math.cos(a) * R * b, iy + Math.sin(a) * R * b); c.lineTo(ix + Math.cos(a + 0.06) * R * e, iy + Math.sin(a + 0.06) * R * e); c.stroke(); }
  c.fillStyle = '#030202'; c.beginPath(); c.ellipse(ix, iy, 5.4, 14.5, 0.06, 0, 7); c.fill(); g = c.createLinearGradient(0, 24, 0, 48); g.addColorStop(0, 'rgba(4,2,2,.94)'); g.addColorStop(1, 'rgba(4,2,2,0)'); c.fillStyle = g; c.fillRect(0, 0, 100, 100);
  c.fillStyle = 'rgba(255,250,228,.92)'; c.beginPath(); c.ellipse(ix - 7.5, iy - 6, 2.9, 3.8, 0.5, 0, 7); c.fill(); c.fillStyle = 'rgba(255,240,200,.35)'; c.beginPath(); c.ellipse(ix + 7, iy + 9, 4, 1.5, -0.5, 0, 7); c.fill(); c.restore();
  c.strokeStyle = '#050302'; c.lineWidth = 5; c.stroke(path(c, 'M4 54C19 33 37 23 53 24c18 1 33 12 43 27')); c.lineWidth = 2.2; c.stroke(path(c, 'M6 53c12 13 27 20 45 20 17 0 32-9 43-23')); c.strokeStyle = 'rgba(190,160,118,.55)'; c.lineWidth = 1; c.stroke(path(c, 'M10 41C24 25 39 17 54 18c15 1 28 8 38 20')); if (fine) { c.lineWidth = 0.6; c.stroke(path(c, 'M17 28c12-9 24-14 37-13 13 0 24 5 33 13M16 67c11 9 23 13 36 12 13 0 24-5 34-14M28 76c8 4 16 5 25 5 8 0 16-2 24-6')); }
  c.strokeStyle = '#070403'; c.lineWidth = fine ? 1.1 : 1.8; for (let i = 0; i < 13; i++) { const u = i / 12, x = 9 + u * 84, y = 52 - Math.sin(u * 3.05 + 0.05) * 27; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (u - 0.5) * 7, y - 6 - r() * 4, x + (u - 0.5) * 17, y - 8 - r() * 6); c.stroke(); }
});

/** To samo oko zamknięte: ciężka powieka, fałdy i rzęsy. */
export const lidArt = (px: number) => plate(px, 'art lid', c => {
  const r = seeded(23); let g = c.createRadialGradient(50, 52, 10, 50, 52, 50); g.addColorStop(0, 'rgba(6,4,3,1)'); g.addColorStop(0.6, 'rgba(10,7,6,.9)'); g.addColorStop(1, 'rgba(10,7,6,0)'); c.fillStyle = g; c.fillRect(0, 0, 100, 100);
  g = c.createLinearGradient(0, 28, 0, 66); g.addColorStop(0, '#1a100c'); g.addColorStop(0.5, '#4d3a2b'); g.addColorStop(0.86, '#6b513b'); g.addColorStop(1, '#1c100b'); c.fillStyle = g; c.fill(path(c, 'M6 53C20 34 37 25 53 26c17 1 31 11 41 24-10 11-25 17-42 17C33 68 17 63 6 53Z'));
  c.strokeStyle = 'rgba(196,164,120,.34)'; c.lineWidth = 0.7; for (let i = 0; i < 5; i++) c.stroke(path(c, `M${13 + i * 3} ${49 - i * 2.4}C${26 + i} ${36 - i * 1.5} 40 ${30 - i} 54 ${30.5 - i * 0.6}c14 0 25 ${7 - i} 34 ${16 - i * 1.6}`)); c.strokeStyle = 'rgba(122,24,26,.4)'; for (let i = 0; i < 7; i++) { const x = 22 + r() * 54, y = 40 + r() * 12; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 4 - r() * 8, y + 5, x + 6 - r() * 12, y + 9); c.stroke(); }
  c.strokeStyle = '#050302'; c.lineWidth = 4.4; c.stroke(path(c, 'M5 52c12 11 28 16 46 16 18-1 33-7 44-18')); c.lineWidth = 1.2; for (let i = 0; i < 17; i++) { const u = i / 16, x = 8 + u * 85, y = 54 + Math.sin(u * 3.1 + 0.02) * 14; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (u - 0.5) * 8, y + 6 + r() * 3, x + (u - 0.5) * 20, y + 9 + r() * 6); c.stroke(); }
  c.strokeStyle = 'rgba(190,160,118,.5)'; c.lineWidth = 0.9; c.stroke(path(c, 'M12 65c11 9 25 13 39 13 15 0 28-5 38-15M10 40C24 24 39 17 54 18c15 1 28 8 38 20'));
});

/** Kogut przed bladym świtem: koniec nocy, koniec zabawy. */
export const roosterArt = (px: number) => plate(px, 'art rooster', c => {
  const r = seeded(7); let g = c.createRadialGradient(56, 50, 4, 56, 50, 44); g.addColorStop(0, '#d9c79b'); g.addColorStop(0.74, '#a58c60'); g.addColorStop(0.78, 'rgba(150,120,76,.35)'); g.addColorStop(1, 'rgba(120,90,60,0)'); c.fillStyle = g; c.fillRect(0, 0, 100, 100);
  c.strokeStyle = 'rgba(214,190,140,.4)'; c.lineWidth = 0.8; for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.28; c.beginPath(); c.moveTo(56 + Math.cos(a) * 36, 50 + Math.sin(a) * 36); c.lineTo(56 + Math.cos(a) * (40 + r() * 8), 50 + Math.sin(a) * (40 + r() * 8)); c.stroke(); }
  const tail = ['M60 58C70 46 74 30 90 20c-3 5-4 9-4 13 4-4 7-5 11-6-4 6-5 11-5 16 3-2 5-3 7-3-6 9-13 20-27 26Z', 'M61 56C66 40 66 24 80 9c-1 7 0 12 2 17-7 8-9 22-13 34Z'], body = 'M27 21c4-4 10-3 13 1 5 8 6 16 13 23 5 5 13 9 19 10 0 12-7 22-19 25-13 3-24-4-27-16-2-9 1-17 2-25 0-4-2-7-4-9l-9 2.5c4-3 7-6 12-11.5Zm-4 12.5-7 6 10-3Z';
  c.fillStyle = '#0a0706'; for (const t of tail) c.fill(path(c, t)); c.fill(path(c, body)); c.strokeStyle = '#0a0706'; c.lineWidth = 2.2; c.stroke(path(c, 'M44 78 43 93M53 78l2 15M36 95l7-2 6 3M48 95l7-2 7 3M43 93l-3-3M55 93l-3-3')); c.lineWidth = 3; c.stroke(path(c, 'M2 97.5c30-2 66-2 96 0'));
  c.fillStyle = '#7d1a24'; c.fill(path(c, 'M27 21c-2-4-1-7 1-9 1 2 2 3 3 3 0-4 1-7 4-9 0 4 1 6 2 7 1-3 3-4 5-5-1 4 0 6 0 8 2-1 3-1 5-1-3 3-4 6-6 8-4-4-9-5-14-2Zm-1 14c3 1 4 4 3 8-1 3-4 3-5 0-1-3 0-6 2-8Z'));
  c.strokeStyle = 'rgba(205,176,124,.75)'; c.lineWidth = 0.6; for (const d of ['M34 27c5 9 6 17 11 25M31 30c4 9 5 17 9 25M38 25c4 9 7 16 13 23M30 38c2 7 4 13 6 18M34 60c6 8 15 11 25 7M33 66c7 7 15 9 23 6M42 56c5 6 12 8 20 6M64 55C72 43 77 32 86 25M67 57C76 47 82 38 91 31M66 52C70 38 71 25 78 15']) c.stroke(path(c, d));
  c.fillStyle = '#f0b04a'; c.beginPath(); c.arc(31.5, 24.5, 1.7, 0, 7); c.fill(); c.fillStyle = '#000'; c.beginPath(); c.arc(31.2, 24.5, 0.7, 0, 7); c.fill();
});

/** Pióro: zdobyte jest rude i ciężkie, niezdobyte to sam obrys. */
export function featherArt(px: number, on: boolean) {
  const t = document.createElement('template'); t.innerHTML = `<svg class="feather${on ? ' won' : ''}" viewBox="0 0 40 40" width="${px}" height="${px}" aria-hidden="true"><path class="vane" d="M7.5 34.5C5 24 12 10 33 4.5c1.5 4-.5 8.5-2 11l-3.2.3 2 1.5c-2 3-4 5-6.3 6.7l-3.5-.4 1.8 1.7c-3.5 2.5-6.8 3.7-10 4.2Z"/><path class="barb" d="M12 28c1-3 1-6 0-9M16 23.5c1-3 1.5-6 .5-9.5M20.5 19c1-3 2-5 1.5-9M25 14.5c1.5-2 2-4 2-7M12.5 27.5c3 .5 5 0 8-1.5M17 22.5c3 .3 5 0 8-2M21.5 18c3 0 4-.5 7-2"/><path class="quill" d="M4 37.5C10 27 19 16 31 7"/></svg>`;
  return t.content.firstElementChild as SVGSVGElement;
}
