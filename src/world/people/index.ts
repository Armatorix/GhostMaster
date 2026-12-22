import { Group, Vector3 } from 'three';
import type { PersonDef } from '../../data/types.ts';
import type { Cell } from '../cell.ts';
import { zbuduj } from './budowa.ts';
import { wczytaj } from './modele.ts';
import { Ruch } from './ruch.ts';

/** Stan człowieka w tej klatce. Pozycję i obrót `obj` ustawia scena. */
export interface PersonPose {
  /** Prędkość w m/s (0 = stoi) i czy biegnie. */ speed: number; run: boolean;
  /** 0 spokój, 1 niepokój, 2 strach, 3 panika. */ scare: 0 | 1 | 2 | 3;
  /** 0..1 dokładnie: niepokój i strach z pasków. */ unease: number; fear: number;
  /** sleep leży na meblu, sit siedzi, search grzebie po kątach, ritual okadza, startled odskakuje, stairs wchodzi po schodach. */
  act: 'stand' | 'look' | 'startled' | 'search' | 'sleep' | 'sit' | 'ritual' | 'stairs';
  /** Sekundy od ostatniego przestraszenia i jego siła 0..1. */ since: number; jolt: number;
  /** Na co patrzy (demon, źródło hałasu, drzwi). */ look: Vector3;
  /** Zamieniony w kamień: zastyga w ostatniej pozie i szarzeje. */ stone?: boolean;
}
export interface PersonRig { obj: Group; /** Wysokość głowy nad stopami w m. */ height: number; /** Czubek głowy w świecie (dymek, paski). */ head(out: Vector3): Vector3; update(dt: number, t: number, p: PersonPose): void; dispose(): void }

/** Czeka na modele, zanim zacznie się noc. */
export async function loadPeople(): Promise<void> { await wczytaj(); }
export function buildPerson(def: PersonDef, cell: Cell): PersonRig {
  const l = zbuduj(def, cell), ruch = new Ruch(l);
  return { obj: l.obj, height: l.m.rosl, head: o => ruch.czubek(o), update: (dt, t, p) => ruch.krok(dt, t, p), dispose: () => { l.mesh.geometry.dispose(); l.mesh.skeleton.dispose(); (l.mesh.material as { dispose(): void }).dispose(); for (const o of l.oczy) (o.mesh.material as { dispose(): void }).dispose(); } };
}
