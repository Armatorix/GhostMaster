import type { Mason, P2, P3, Skin } from '../mason.ts';
import { kret } from './urzad-okolica.ts';

const MOS: Skin = { t: 'beton', c: '#a67a24', s: 0.4, gloss: 0.9, glow: 0.3 }, DR: Skin = { t: 'drewno', c: '#7a3f26', s: 0.22, gloss: 0.9, glow: 0.05 }, GUM: Skin = { t: 'tynk', c: '#8e2f2a', s: 0.3, gloss: 0.5 }, SZNUR: Skin = { t: 'kora', c: '#8a2a26', s: 0.2 };
/** Czerwony odcisk na podaniu: napis dookoła, kret w środku, podpis ważniejszy od treści. */
const podanie = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = 'rgba(110,84,40,.16)'; for (let i = 0; i < 6; i++) c.fillRect(0, H * (0.15 + i * 0.15), W, H * 0.06); c.fillStyle = '#332c24'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${H * 0.075}px "Arial Narrow", Arial, sans-serif`; c.fillText('ZEZWALA SIĘ', W * 0.5, H * 0.09); c.fillStyle = 'rgba(51,44,36,.6)'; for (let i = 0; i < 4; i++) c.fillRect(W * 0.12, H * (0.155 + i * 0.038), W * (0.76 - (i % 3) * 0.12), H * 0.009);
  const x = W * 0.42, y = H * 0.44, r = W * 0.36, red = 'rgba(158,30,26,.92)'; c.strokeStyle = red; c.lineWidth = W * 0.024; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.lineWidth = W * 0.01; c.beginPath(); c.arc(x, y, r * 0.66, 0, 7); c.stroke(); c.fillStyle = red; c.font = `800 ${r * 0.24}px "Arial Narrow", Arial, sans-serif`; [...'GMINA ZAPADŁE • ISTNIEJE • '].forEach((q, i, a) => { c.save(); c.translate(x, y); c.rotate((i / a.length) * 6.2832 - 1.9); c.fillText(q, 0, -r * 0.83); c.restore(); }); kret(c, x, y - r * 0.03, r * 0.0094, red, '#cdbf9c');
  c.strokeStyle = '#3a3f78'; c.lineWidth = W * 0.012; c.beginPath(); c.moveTo(W * 0.5, H * 0.93); for (let i = 0; i <= 26; i++) c.lineTo(W * (0.5 + i * 0.016), H * (0.92 - 0.035 * Math.sin(i * 1.15) * (1 - i / 34))); c.stroke();
};
/** Wielka Okrągła Pieczęć na wstędze, wciśnięta w podanie. Bez niej nic nie istnieje. */
export function serce(m: Mason) {
  m.at(-0.028, 0.03, 0.056, 0, 0.1, () => m.napis({ w: 2.6, h: 3, bg: '#cdbf9c', rysuj: podanie }, 0, 0, 0, { rot: [0, 0, 7], gruba: 0.06, glow: 0.22, tyl: '#8f8366' }));
  // toczona rączka wychyla się do patrzącego, pod nią mosiężna stopa i szeroka czerwona guma
  const T: P3 = [20, 0, -24], x = 0.028, y = -0.115, z = 0.098, L = (p: P2[], s: Skin) => m.lathe(p, x, y, z, s, 26, T); L([[0.001, -0.004], [0.084, -0.002], [0.09, 0.006], [0.088, 0.022]], GUM); L([[0.094, 0.02], [0.1, 0.026], [0.1, 0.044], [0.092, 0.052], [0.062, 0.064], [0.036, 0.078], [0.031, 0.088]], MOS); for (const h of [0.03, 0.04]) L([[0.1, h - 0.003], [0.104, h], [0.1, h + 0.003]], MOS); L([[0.038, 0.086], [0.043, 0.094], [0.038, 0.102], [0.028, 0.104]], MOS);
  L([[0.03, 0.1], [0.036, 0.112], [0.033, 0.128], [0.022, 0.148], [0.02, 0.17], [0.027, 0.19], [0.044, 0.208], [0.052, 0.23], [0.048, 0.252], [0.03, 0.268], [0.001, 0.274]], DR); L([[0.022, 0.155], [0.028, 0.16], [0.022, 0.165]], MOS);
  m.tube([[0.045, 0.02, 0.15], [0.09, -0.02, 0.15], [0.13, -0.09, 0.13], [0.15, -0.16, 0.1]], 0.0045, SZNUR, 5, false); // sznur, żeby nikt nie wyniósł istnienia do domu
}
