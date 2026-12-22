import type { PropKind } from '../../data/types.ts';
import type { Maker } from './index.ts';
import { regal, skrzynia, szafa, zegar } from './home-graty.ts';
import { bar, biurko, krzeslo, manekin, stol } from './home-salon.ts';
import { kanapa, lezanka, lozko } from './home-sen.ts';
import { gablota, lustro, obraz, okno } from './home-szklo.ts';
import { drzwi, winda } from './home-prog.ts';
import { donica, klepisko, worki } from './home-ziemia.ts';
import { makieta, tort } from './home-swieto.ts';

/** Szkło, graty, łóżka, drzwi, ziemia i ozdoby. */
export const HOME: Partial<Record<PropKind, Maker>> = { szafa, skrzynia, regal, zegar, manekin, biurko, stol, bar, krzeslo, lozko, kanapa, lezanka, okno, lustro, gablota, obraz, drzwi, winda, donica, klepisko, worki, tort, makieta };
