import { CanvasTexture, Mesh, PlaneGeometry, SRGBColorSpace } from 'three';
import { mat, type Cell } from './cell.ts';

/** Krój: urzędowy blok, szeryf z szyldu, gotyk, odręczny marker, gruby szablon. */
export type Kroj = 'blok' | 'szeryf' | 'gotyk' | 'reka' | 'szablon';
export interface Napis {
  /** Wymiary w metrach. */ w: number; h: number;
  /** Wiersze od góry. `*` na początku wiersza robi z niego nagłówek (większy), `-` drobny druk. */ txt?: string[];
  bg?: string; fg?: string; /** Ramka w kolorze. */ rama?: string; kroj?: Kroj; /** Wyrównanie wierszy. */ na?: 'srodek' | 'lewo';
  /** Własny rysunek pod tekstem albo zamiast niego. Płótno ma W×H pikseli, (0, 0) to lewy górny róg. */ rysuj?: (c: CanvasRenderingContext2D, W: number, H: number) => void;
}
const FONT: Record<Kroj, (px: number, big: boolean) => string> = {
  blok: (px, b) => `${b ? 800 : 700} ${px}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`, szeryf: (px, b) => `${b ? 700 : 400} ${px}px Georgia, "Times New Roman", serif`,
  gotyk: (px, b) => `${b ? 800 : 500} ${px}px "Grenze Gotisch", Georgia, serif`, reka: (px, b) => `${b ? 700 : 500} ${px}px "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive`, szablon: (px, b) => `${b ? 900 : 800} ${px}px Impact, "Arial Black", sans-serif`,
};
/** Piksele na metr: tyle, żeby napis dało się przeczytać po przybliżeniu. */
export const GESTOSC = 256;
export const rozmiar = (n: Napis): [number, number] => { const k = Math.min(GESTOSC, 508 / n.w, 508 / n.h); return [Math.max(8, Math.round(n.w * k)), Math.max(8, Math.round(n.h * k))]; };

/** Maluje tabliczkę: tło, ramka, rysunek i wiersze dopasowane do szerokości. */
export function maluj(c: CanvasRenderingContext2D, W: number, H: number, n: Napis) {
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.fillStyle = n.bg ?? '#d9d4c4'; c.fillRect(0, 0, W, H);
  if (n.rama) { const q = Math.max(2, Math.min(W, H) * 0.035); c.strokeStyle = n.rama; c.lineWidth = q; c.strokeRect(q * 1.2, q * 1.2, W - q * 2.4, H - q * 2.4); }
  n.rysuj?.(c, W, H);
  if (n.txt?.length) {
    const waga = n.txt.map(t => (t.startsWith('*') ? 1.7 : t.startsWith('-') ? 0.62 : 1)), suma = waga.reduce((a, b) => a + b, 0), pad = Math.min(W, H) * (n.rama ? 0.12 : 0.08), u = (H - pad * 2) / suma; let y = pad; c.fillStyle = n.fg ?? '#26221c'; c.textBaseline = 'middle'; c.textAlign = n.na === 'lewo' ? 'left' : 'center';
    n.txt.forEach((t, i) => { const s = t.replace(/^[*-]/, ''), h = waga[i] * u; let px = h * 0.8; c.font = FONT[n.kroj ?? 'blok'](px, t.startsWith('*')); const w = c.measureText(s).width, max = W - pad * 2; if (w > max) { px *= max / w; c.font = FONT[n.kroj ?? 'blok'](px, t.startsWith('*')); } c.fillText(s, n.na === 'lewo' ? pad : W / 2, y + h / 2); y += h; });
  }
  c.restore();
}

const gotowe = new Map<string, CanvasTexture>();
/** Tabliczka na mebel: płaska, przodem do +Z, środek w (0, 0). Tekstura jest wspólna dla tych samych napisów (`klucz` rozróżnia rysunki). */
export function tabliczka(cell: Cell, n: Napis, o: { klucz?: string; glow?: number; grime?: number } = {}): Mesh {
  const k = `${o.klucz ?? ''}|${n.w}|${n.h}|${n.bg}|${n.fg}|${n.kroj}|${n.txt?.join('/')}`; let t = gotowe.get(k);
  if (!t) { const [W, H] = rozmiar(n), e = document.createElement('canvas'); e.width = W; e.height = H; maluj(e.getContext('2d')!, W, H, n); t = new CanvasTexture(e); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; gotowe.set(k, t); }
  const m = new Mesh(new PlaneGeometry(n.w, n.h), mat(cell, { map: t, rough: 0.7, grime: o.grime ?? 0.6, ...(o.glow ? { glow: '#ffffff', glowPower: o.glow, emissiveMap: t } : {}) })); m.receiveShadow = true; return m;
}
