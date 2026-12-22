import { Color } from 'three';

const c0 = new Color(), hsl = { h: 0, s: 0, l: 0 };
/** Ta sama barwa jaśniejsza albo ciemniejsza (l) i bardziej albo mniej nasycona (s). */
export const shade = (c: string, l: number, s = 1) => { c0.set(c).getHSL(hsl); return `#${c0.setHSL(hsl.h, Math.min(1, hsl.s * s), Math.min(1, hsl.l * l)).getHexString()}`; };
const c1 = new Color();
/** Barwa pomiędzy a i b (k = 0..1). */
export const miks = (a: string, b: string, k: number) => `#${c1.set(a).lerp(c0.set(b), k).getHexString()}`;
