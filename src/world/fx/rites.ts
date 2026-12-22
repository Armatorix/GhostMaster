import type { Vector3 } from 'three';
import type { DemonRig } from '../demons/base.ts';
import type { Rig3 } from '../camera.ts';
import type { At, Flux } from '../flux.ts';
import type { Room3 } from './index.ts';
import { ambient } from './rites-ambient.ts';
import { gone, harvest, panic } from './rites-people.ts';
import { banish, ritual, seal } from './rites-ritual.ts';
import { arrive, travel } from './rites-travel.ts';

/** Efekty wspólne dla całej gry: podróże duchów, zbieranie grozy, opętanie, wypędzenie, talizman, dusza w panice. */
export const rites = {
  /** Demon przelatuje z miejsca na miejsce. arrive wołane po dotarciu (wtedy ciało się materializuje). */
  travel(f: Flux, d: DemonRig, a: Vector3, b: Vector3, done: () => void) { travel(f, d, a, b, done); },
  /** Demon wychodzi z mebla. */
  arrive(f: Flux, d: DemonRig, at: Vector3, room: Room3) { arrive(f, d, at, room); },
  /** Strach płynie od człowieka do demona. amount 0..1. */
  harvest(f: Flux, d: DemonRig, from: At, amount: number) { harvest(f, d, from, amount); },
  /** Człowiek wpada w panikę. */
  panic(f: Flux, cam: Rig3, head: At) { panic(f, cam, head); },
  /** Człowiek znika w mroku za domem. */
  gone(f: Flux, at: Vector3) { gone(f, at); },
  /** Okadzanie trwa (co klatkę): k 0..1. */
  ritual(f: Flux, hand: At, d: DemonRig, k: number, dt: number) { ritual(f, hand, d, k, dt); },
  /** Demon wypędzony. */
  banish(f: Flux, d: DemonRig, at: Vector3) { banish(f, d, at); },
  /** Talizman pęka i uwalnia demona. */
  seal(f: Flux, cam: Rig3, at: Vector3, color: string) { seal(f, cam, at, color); },
  /** Stałe życie domu: kurz w świetle lamp, ćmy, nitki przy opętanym meblu. Co klatkę. */
  ambient(f: Flux, rooms: Room3[], dt: number) { ambient(f, rooms, dt); },
};
