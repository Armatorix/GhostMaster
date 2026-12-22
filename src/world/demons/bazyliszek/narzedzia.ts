import type { MeshStandardMaterial } from 'three';
import type { DemonRig } from '../base.ts';

export { Pendulum, hang } from '../trojka/ruch.ts';
/** Podmienia materiały wyrzeźbionych części według nazwy (kępy mają w nazwie dwukropek). */
export function dress(d: DemonRig, pick: (name: string) => MeshStandardMaterial) { for (const m of d.built.meshes) m.material = pick(m.name); }
