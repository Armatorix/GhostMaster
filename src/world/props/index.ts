import { BoxGeometry, Group, Mesh } from 'three';
import type { PropKind } from '../../data/types.ts';
import { PROPS } from '../../data/props.ts';
import { mat, type Cell } from '../cell.ts';
import { S } from '../units.ts';
import { WET_FIRE_POWER } from './wet.ts';
import { HOME } from './home.ts';
import { odmiana } from './odmiany.ts';
import { PLYTA } from './plyta.ts';
import { WIES } from './wies.ts';
import { ZIEMIA } from './ziemia.ts';

/**
 * Mebel. Początek układu: środek szerokości, dolna krawędź, tył przy ścianie (z = 0, przód w +Z).
 * Szerokość i wysokość: PROPS[kind].w i .h razy S. Głębokość dowolna do 1.35 m (łóżko do 1.6).
 */
export interface PropRig {
  obj: Group; /** Głębokość w metrach. */ depth: number;
  /** Gdzie leży albo siedzi człowiek (względem obj): wysokość siedziska i z. */ rest?: { y: number; z: number };
  /** Opętanie: k 0..1 (demon w środku), cast 0..1 (właśnie rzuca moc). t to czas w sekundach. Szuflady, drzwi, wieka, woda, płomień, ekran. */
  haunt?(t: number, k: number, cast: number): void;
}
export type Maker = (cell: Cell, seed: number) => PropRig;
export function buildProp(kind: PropKind, cell: Cell, seed: number): PropRig {
  const make = odmiana(kind, seed) ?? WET_FIRE_POWER[kind] ?? HOME[kind] ?? WIES[kind] ?? PLYTA[kind] ?? ZIEMIA[kind]; if (make) return make(cell, seed);
  const i = PROPS[kind], d = i.lift ? 0.12 : 0.9, obj = new Group(), m = new Mesh(new BoxGeometry(i.w * S, i.h * S, d), mat(cell, { color: '#5a4030' })); m.position.set(0, (i.h * S) / 2, d / 2); m.castShadow = m.receiveShadow = true; obj.add(m);
  return { obj, depth: d, rest: i.rest ? { y: 0.55, z: 0.5 } : undefined, haunt: (t, k, c) => { m.rotation.z = Math.sin(t * 38) * 0.012 * (k * 0.2 + c); } };
}
