import type { Vector3 } from 'three';
import type { FxId, Tag } from '../../data/types.ts';
import type { Cell } from '../cell.ts';
import type { DemonRig } from '../demons/base.ts';
import type { Rig3 } from '../camera.ts';
import type { Flux } from '../flux.ts';
import type { Box } from '../units.ts';
import { reveal } from './powers/common.ts';
import { bebok } from './powers/bebok.ts';
import { utopiec } from './powers/utopiec.ts';
import { ognik } from './powers/ognik.ts';
import { klobuk } from './powers/klobuk.ts';
import { zmora } from './powers/zmora.ts';
import { mamuna } from './powers/mamuna.ts';
import { skarbnik } from './powers/skarbnik.ts';
import { planetnik } from './powers/planetnik.ts';
import { strzyga } from './powers/strzyga.ts';
import { marzanna } from './powers/marzanna.ts';
import { bazyliszek } from './powers/bazyliszek.ts';
import { boruta } from './powers/boruta.ts';
import { leszy } from './powers/leszy.ts';

/** Wszystko, czego efekt potrzebuje o świecie. Pozycje ludzi są żywe: `head()` i `feet()` śledzą ruch. */
export interface Victim { id: string; room: string; head(): Vector3; feet(): Vector3; chest(): Vector3; /** Fobie człowieka: pokazuje je „Podgląd snów”. Bez nich w bańkach widać sny bez znaczenia. */ phobias?: Tag[] }
export interface Room3 { id: string; box: Box; cell: Cell; lit: boolean; /** Miga lampą przez s sekund. */ flicker(s: number): void; /** 0..1: o ile moc przygasza lampę w tej klatce (klosz i smugę światła też). Ustawia to efekt, czyta scena. */ dim?: number; props: { at: Vector3; w: number; h: number; kind: string; /** Szarpnięcie meblem 0..1, wygasa samo. */ kick(k: number): void }[] }
export interface FxCall { flux: Flux; cam: Rig3; demon: DemonRig; /** Skąd: środek siedliska demona. */ from: Vector3; /** Pokój źródłowy i wszystkie w zasięgu (pierwszy = źródłowy). */ room: Room3; rooms: Room3[]; /** Ofiary, na które moc zadziałała. */ victims: Victim[]; /** Cel mocy na jedną osobę. */ target?: Victim; tier: 1 | 2 | 3; color: string; color2: string; calm: boolean }

const TODO = (c: FxCall) => { const vs = c.target ? [c.target] : c.victims; for (const v of vs) c.flux.fly(c.from, v.chest, { color: c.color, color2: c.color2, n: 2 + c.tier * 2, width: 0.08 + 0.05 * c.tier }); c.flux.wave(c.from, 1.5 + c.tier, 0.25 * c.tier); c.flux.light(c.from, c.color, 6 * c.tier, 7, 0.8); c.flux.burst({ kind: 'smoke', n: 14 * c.tier, at: c.from, spread: 0.5, out: 1.2, color: c.color, curl: 0.8 }); };
/** Efekt każdej mocy. */
export const POWERS: Partial<Record<FxId, (c: FxCall) => void>> = { ...bebok, ...utopiec, ...ognik, ...klobuk, ...zmora, ...mamuna, ...skarbnik, ...planetnik, ...strzyga, ...marzanna, ...bazyliszek, ...boruta, ...leszy };
export { warm as warmFx } from './powers/common.ts';
export function castFx(id: FxId, c: FxCall) { reveal(c, c.tier === 3 ? 3.3 : 2.2, [0.5, 0.72, 0.9][c.tier - 1]); (POWERS[id] ?? TODO)(c); }
