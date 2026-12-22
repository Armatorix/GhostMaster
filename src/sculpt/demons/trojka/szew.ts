import { noise, smooth, type V3 } from '../../clay.ts';

/** Pęknięcie maski Strzygi: ta sama łamana linia dla obu połówek w rzeźbie i dla igieł na ich brzegach w grze. */
export const seam = (p: V3) => (0.02 * (noise(p[1] * 21 + 3, 1, 1) - 0.5) + 0.012 * (noise(p[1] * 55, 4, 2) - 0.5)) * (1 - 0.75 * smooth(0.03, 0.012, Math.abs(p[1] - 2.137)));
