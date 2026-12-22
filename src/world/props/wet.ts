import type { PropKind } from '../../data/types.ts';
import type { Maker } from './index.ts';
import { umywalka, wanna, zlew } from './wet-lazienka.ts';
import { kominek, kuchenka, piec, swiece } from './wet-palenisko.ts';
import { akwarium, beczka, fontanna, kolo, studnia } from './wet-podworze.ts';
import { aparatura, bezpieczniki, gramofon, komputer, konsola, ksero, lodowka, telewizor } from './wet-prad.ts';

/** Woda, ogień i prąd. */
export const WET_FIRE_POWER: Partial<Record<PropKind, Maker>> = { wanna, umywalka, zlew, studnia, beczka, akwarium, fontanna, kolo, piec, kominek, kuchenka, swiece, telewizor, bezpieczniki, komputer, gramofon, ksero, lodowka, aparatura, konsola };
