/** Mierzy koszt klatki na GPU po wyłączeniu kolejnych elementów: node tools/perf.mjs [poziom] [demony] */
import { build } from 'esbuild';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const level = /^\d+$/.test(process.argv[2] ?? '0') ? +(process.argv[2] ?? 0) : (await import('../src/data/levels.ts')).LEVELS.findIndex(l => l.id === process.argv[2]), team = (process.argv[3] ?? 'bebok,utopiec').split(','), root = join(import.meta.dirname, '..'), { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright-core');
const res = await build({ entryPoints: [join(root, 'src/main.ts')], bundle: true, write: false, outdir: 'x', format: 'iife', target: 'es2022', loader: { '.bin': 'binary', '.woff2': 'dataurl' }, logLevel: 'error' }), pick = e => res.outputFiles.find(f => f.path.endsWith(e))?.text ?? '';
const dir = await mkdtemp(join(tmpdir(), 'licho-')), page = join(dir, 'i.html'); await writeFile(page, (await readFile(join(root, 'src/index.html'), 'utf8')).replace('/*STYLE*/', () => pick('.css')).replace('/*SCRIPT*/', () => pick('.js').replaceAll('</script', '<\\/script')));
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 860 } }); p.on('pageerror', e => console.log('błąd', e.message)); await p.goto(pathToFileURL(page).href); await p.waitForTimeout(400);
  console.log(await p.evaluate(async ({ level, team }) => {
    const L = window.__licho; L.save.data.taught = true; await L.begin(level, team); const n = L.night, w = L.world; for (const d of n.sim.demons) { const a = n.sim.anchors.find(a => n.sim.canInhabit(d.id, a)); if (a) n.sim.place(d.id, a.id); } await new Promise(r => setTimeout(r, 3500)); L.stop = true; const gl = w.r.getContext(), px = new Uint8Array(4), out = [];
    const cost = name => { const once = () => { w.post.render(w.scene, w.cam.cam, n.scene.flux); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }; for (let i = 0; i < 4; i++) once(); const a = performance.now(); for (let i = 0; i < 14; i++) once(); out.push(`${name.padEnd(26)} ${((performance.now() - a) / 14).toFixed(1)} ms`); };
    w.r.info.autoReset = false; w.r.info.reset(); w.post.render(w.scene, w.cam.cam, n.scene.flux); out.push(`wywołania ${w.r.info.render.calls}, trójkąty ${(w.r.info.render.triangles / 1000) | 0} tys.`); w.r.info.autoReset = true; cost('pełna klatka'); const sm = w.r.shadowMap; sm.enabled = true; w.moon.castShadow = false; cost('bez cieni'); w.moon.castShadow = true;
    const lights = []; n.scene.flux.obj.traverse(o => o.isPointLight && lights.push(o)); lights.forEach(l => (l.visible = false)); cost('bez świateł duchów'); lights.forEach(l => (l.visible = true)); const sk = []; w.scene.traverse(o => o.isSkinnedMesh && sk.push(o)); sk.forEach(o => (o.visible = false)); cost('bez postaci'); sk.forEach(o => (o.visible = true)); n.scene.flux.obj.visible = false; cost('bez fluxu'); n.scene.flux.obj.visible = true; n.scene.house.obj.visible = false; cost('bez domu'); n.scene.house.obj.visible = true; w.post.size(1440, 860, 0.5, 0); cost('bez MSAA'); return out.join('\n');
  }, { level, team }));
} finally { await b.close(); await rm(dir, { recursive: true, force: true }); }
