import type { PropKind } from '../../data/types.ts';
import type { Maker } from './index.ts';
import { mebloscianka, pralka, sloiki, wersalka } from './plyta-dom.ts';
import { lawka, tablica } from './plyta-dworzec.ts';
import { lancuchy, szola, wozek } from './plyta-kopalnia.ts';
import { okienko } from './plyta-okienko.ts';
import { kartoteka, numerki } from './plyta-urzad.ts';

/** Rozdział „Wielka płyta”: mebloscianka, pralka, okienko, numerki, kartoteka, tablica, lawka, wozek, lancuchy, szola, sloiki, wersalka. */
export const PLYTA: Partial<Record<PropKind, Maker>> = { mebloscianka, pralka, okienko, numerki, kartoteka, tablica, lawka, wozek, lancuchy, szola, sloiki, wersalka };
