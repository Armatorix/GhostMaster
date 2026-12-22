import type { PropKind } from '../../data/types.ts';
import type { Maker } from './index.ts';
import { kredens, wieniec } from './wies-izba.ts';
import { fisharmonia } from './wies-fisharmonia.ts';
import { husaria } from './wies-husaria.ts';
import { bimbrownia } from './wies-bimbrownia.ts';
import { dzwon, syrena } from './wies-dzwon.ts';
import { woz } from './wies-woz.ts';
import { konfesjonal } from './wies-konfesjonal.ts';
import { oltarzyk } from './wies-oltarzyk.ts';
import { portret } from './wies-portret.ts';
import { trumna } from './wies-trumna.ts';

/** Rozdział „Wieś”: oltarzyk, konfesjonal, dzwon, bimbrownia, syrena, woz, portret, husaria, wieniec, kredens, trumna, fisharmonia. */
export const WIES: Partial<Record<PropKind, Maker>> = { oltarzyk, konfesjonal, dzwon, bimbrownia, syrena, woz, portret, husaria, wieniec, kredens, trumna, fisharmonia };
