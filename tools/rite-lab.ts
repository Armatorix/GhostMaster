/** Czas kompilacji shaderów, jeden po drugim: node tools/view.mjs tools/rite-lab.ts OUT.png "". Wynik jest na obrazku i w tytule strony. */
import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderer, WebGLRenderTarget } from 'three';
import { Flux } from '../src/world/flux.ts';
import { rites } from '../src/world/fx/rites.ts';
import { DemonRig } from '../src/world/demons/base.ts';
import { SPECS } from '../src/world/demons/index.ts';
import { Cell } from '../src/world/cell.ts';
const r = new WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement }), cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1), rt = new WebGLRenderTarget(64, 64), px = new Uint8Array(4), out: string[] = [];
const time = (name: string, s: Scene) => { const a = performance.now(); r.setRenderTarget(rt); r.render(s, cam); r.readRenderTargetPixels(rt, 0, 0, 1, 1, px); out.push(`${name}: ${(performance.now() - a).toFixed(0)} ms`); };
const f = new Flux(false); rites.ambient(f, [], 0); f.burst({ kind: 'dot', n: 1, at: f.obj.position }); f.step(0.001, 0.001);
const seen = new Set<string>(); const mats: [string, ShaderMaterial][] = []; f.obj.traverse(o => { const m = (o as Mesh).material; if (m instanceof ShaderMaterial && !seen.has(m.fragmentShader)) { seen.add(m.fragmentShader); mats.push([m.fragmentShader.slice(-90).replace(/\s+/g, ' '), m]); } });
time('pusto', new Scene()); for (const [n, m] of mats) { const s = new Scene(), q = new Mesh(new PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); time(n, s); }
const d = new DemonRig('bebok', SPECS.bebok, await DemonRig.load(SPECS.bebok), new Cell()); d.show = 1; d.obj.visible = true; for (const [n, l] of [['ciało', d.built.meshes], ['aura', d.built.auras]] as const) { const s = new Scene(); for (const m of [...d.built.meshes, ...d.built.auras]) { m.visible = (l as unknown[]).includes(m); m.layers.set(0); } s.add(d.obj); time(n, s); }
document.body.innerHTML = `<pre style="color:#cde;font:15px monospace;white-space:pre-wrap;padding:12px">${out.map(q => q.replace(/</g, '&lt;')).join('\n')}</pre>`; document.title = 'gotowe';
