import type { Sculpt } from '../clay.ts';
import { CIALO } from './boruta/cialo.ts';
import { GLOWA } from './boruta/glowa.ts';
import { KONNICA } from './boruta/kon.ts';
import { EYE, EYE_R, KOSCI } from './boruta/miary.ts';

/** Diabeł herbowy: pan w kontuszu i delii, rogi przebiły mu czapkę. Poły, wyloty, podszewka delii i końce pasa to płachty (src/world/demons/boruta/szata.ts). */
export const sculpt: Sculpt = {
  id: 'boruta', bones: KOSCI,
  eyes: [1, -1].map(s => ({ bone: 'head', at: [EYE[0] * s, EYE[1], EYE[2]] as [number, number, number], r: EYE_R, iris: '#ffd23a', white: '#2a1408', pupil: 'goat' as const, glow: 0.75, irisSize: 0.86 })),
  parts: [...CIALO, ...GLOWA, ...KONNICA],
};
