/** Podgląd demona: ?id=bebok&yaw=0.4&power=1&cast=3&dist=5&t=2&show=1. &at=0.4: moc cast rzucona 0.4 s przed zrzutem (czas i siła jak w grze). &nof=1 gasi flux, żeby obejrzeć samą rzeźbę. W przeglądarce bez &still=1 obraz żyje. */
import { Vector3 } from 'three';
import { DemonRig } from '../src/world/demons/base.ts';
import { SPECS } from '../src/world/demons/index.ts';
import { Studio } from '../src/world/studio.ts';
import type { DemonId } from '../src/data/types.ts';
const q = new URLSearchParams(location.search), num = (k: string, d: number) => Number(q.get(k) ?? d), id = (q.get('id') ?? 'bebok') as DemonId;
const s = new Studio(document.getElementById('c') as HTMLCanvasElement, 7, num('lamp', 16)); s.yaw = num('yaw', 0.35); s.pitch = num('pitch', 0.06); s.dist = num('dist', 5.2); s.aim.set(num('x', 0), num('y', 1), -2);
const spec = SPECS[id], rig = new DemonRig(id, spec, await DemonRig.load(spec), s.cell); rig.obj.position.set(0, 0, -2); rig.showGoal = num('show', 1); s.scene.add(rig.obj); if (q.get('nof')) { rig.flux.set('#000'); rig.flux2.set('#000'); } s.flux.light(rig.glow.at, rig.flux, 1, 6, 1e9, () => rig.glow.power);
const power = q.get('power'), cast = num('cast', 2), look = new Vector3(num('lx', 1.5), 1.5, 2), every = 3.2;
const at = q.get('at') === null ? null : num('t', 1.6) - num('at', 0), tier = [1, 2, 2, 3][cast];
s.onFrame = (dt, t) => { const since = at !== null ? (t < at ? 99 : t - at) : power === '0' ? 99 : power !== null ? Math.max(0, t - 0.5) : t % every, p = power !== null ? num('power', 0) : since < 0.15 ? since / 0.15 : Math.max(0, 1 - (since - 0.15) / (at !== null ? 0.9 + 0.35 * tier : 1.2)); rig.update(dt, t, { power: p, cast, tier: [1, 2, 2, 3][cast], since, look, near: num('near', 0.7), chosen: false }, s.flux); };
if (q.get('still')) { s.run(num('t', 1.6)); document.title = 'gotowe'; } else { let prev = performance.now(); const f = (n: number) => { s.yaw += 0.003; s.frame(Math.min(0.05, (n - prev) / 1000)); prev = n; requestAnimationFrame(f); }; requestAnimationFrame(f); }
addEventListener('resize', () => s.fit()); Object.assign(window, { s, rig });
