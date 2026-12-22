import type { DemonId } from '../../data/types.ts';
import type { DemonSpec } from './base.ts';
import { spec as bebok } from './bebok.ts';
import { spec as utopiec } from './utopiec.ts';
import { spec as ognik } from './ognik.ts';
import { spec as klobuk } from './klobuk.ts';
import { spec as zmora } from './zmora.ts';
import { spec as mamuna } from './mamuna.ts';
import { spec as skarbnik } from './skarbnik.ts';
import { spec as planetnik } from './planetnik.ts';
import { spec as strzyga } from './strzyga.ts';
import { spec as marzanna } from './marzanna.ts';
import { spec as bazyliszek } from './bazyliszek.ts';
import { spec as boruta } from './boruta.ts';
import { spec as leszy } from './leszy.ts';

export const SPECS: Record<DemonId, DemonSpec> = { bebok, utopiec, ognik, klobuk, zmora, mamuna, skarbnik, planetnik, strzyga, marzanna, bazyliszek, boruta, leszy };
