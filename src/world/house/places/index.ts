import type { RoomDef } from '../../../data/types.ts';
import type { Mason } from '../mason.ts';
import type { FloorKind, LampKind, Plan, RoomLook, RoomPlan, Style } from '../plan.ts';
import type { OwnRoof } from '../roof.ts';
import type { Site } from '../site.ts';
import { remiza } from './remiza.ts';
import { plebania } from './plebania.ts';
import { dwor } from './dwor.ts';
import { blok } from './blok.ts';
import { urzad } from './urzad.ts';
import { dworzec } from './dworzec.ts';
import { kopalnia } from './kopalnia.ts';
import { smazalnia } from './smazalnia.ts';
import { osiedle } from './osiedle.ts';
import { januszex } from './januszex.ts';
import { telewizja } from './telewizja.ts';
import { zamek } from './zamek.ts';

/** Ubieranie pokoju: tabliczki, plakaty, ozdoby na tylnej ścianie (z = -4.4) i pod sufitem. Wywoływane przed ogólnym wystrojem (obrazki, półki). */
export interface DressCtx {
  p: Plan; q: RoomPlan; m: Mason; id: string; y0: number; /** Zakres tylnej ściany w metrach świata. */ xl: number; xr: number;
  /** Wolne odcinki ściany powyżej `low` metrów: bez mebli, talizmanu i miejsc już zajętych. */ free(low?: number): [number, number][];
  /** Rezerwuje odcinek, żeby ogólny wystrój nic tam nie powiesił. */ take(x0: number, x1: number): void;
}
/** Wszystko, co odróżnia jedną lokację: materiały, wystrój, dach, okolica i serce talizmanu. */
export interface Place {
  style: Style; /** Domyślna lampa i wyjątki po id pokoju. */ lamp: LampKind; lamps?: Record<string, LampKind>; floors?: Record<string, FloorKind>;
  /** Poprawki po regułach ogólnych. */ look?(r: RoomDef, look: RoomLook): void;
  /** Nowoczesne wnętrze: stalowe schody i poręcze, bez ziół pod belkami. */ modern?: boolean; /** Czerwony chodnik na schodach. */ runner?: boolean;
  roof?: OwnRoof; site?(s: Site): void; dress?(c: DressCtx): void; /** Co wisi w środku talizmanu (układ jak w seal.ts). */ heart?(m: Mason): void;
}
/** Lokacje opisane we własnych plikach. Pierwsze sześć domów ma swoje dane w plan.ts, around.ts, roof.ts i seal.ts. */
export const PLACES: Record<string, Place | undefined> = { remiza, plebania, dwor, blok, urzad, dworzec, kopalnia, smazalnia, osiedle, januszex, telewizja, zamek };
