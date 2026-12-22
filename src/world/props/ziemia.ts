import type { PropKind } from '../../data/types.ts';
import type { Maker } from './index.ts';
import { flaming, frytownica, lada, parawan } from './ziemia-morze.ts';
import { grill, paleta, skrytki, widlak } from './ziemia-hala.ts';
import { kamera, kula, monitory, toaletka } from './ziemia-studio.ts';
import { krata, tron } from './ziemia-zamek.ts';

/** Rozdział „Ziemia obiecana”: smażalnia, osiedle, hala, telewizja, zamek. */
export const ZIEMIA: Partial<Record<PropKind, Maker>> = { frytownica, lada, parawan, flaming, paleta, widlak, skrytki, kamera, kula, toaletka, tron, krata, monitory, grill };
