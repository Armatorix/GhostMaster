/**
 * Koszt klatki odporny na zajęty komputer: warianty idą na przemian po 6 klatek na jeden odczyt, liczy się minimum i dolny kwartyl.
 * node tools/rite-perf.mjs [poziom] [demony] [ile rund, domyślnie 24]
 * Zmienna LICHO_PATCH jak w rite-sheet.mjs: podmiana tekstu źródeł na czas pomiaru. Gdy łatka czyta `globalThis.__wariant`, narzędzie mierzy na przemian oba warianty materiałów.
 */
import { build } from 'esbuild';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const level = +(process.argv[2] ?? 0), team = (process.argv[3] ?? 'bebok,utopiec').split(','), rounds = Math.min(60, +(process.argv[4] ?? 24)), root = join(import.meta.dirname, '..'), { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright-core');
const patch = JSON.parse(process.env.LICHO_PATCH ?? '[]'), plug = { name: 'latka', setup(b) { if (patch.length) b.onLoad({ filter: /\.ts$/ }, async a => { const mine = patch.filter(q => a.path.endsWith(q[0])); if (!mine.length) return; let c = await readFile(a.path, 'utf8'); for (const [, x, y] of mine) { if (!c.includes(x)) throw new Error(`łatka nie pasuje: ${x}`); c = c.replaceAll(x, () => y); } return { contents: c, loader: 'ts' }; }); } };
const res = await build({ entryPoints: [join(root, 'src/main.ts')], bundle: true, write: false, outdir: 'x', format: 'iife', target: 'es2022', loader: { '.bin': 'binary', '.woff2': 'dataurl' }, logLevel: 'error', plugins: [plug] }), pick = e => res.outputFiles.find(f => f.path.endsWith(e))?.text ?? '';
const dir = await mkdtemp(join(tmpdir(), 'licho-')), page = join(dir, 'i.html'); await writeFile(page, (await readFile(join(root, 'src/index.html'), 'utf8')).replace('/*STYLE*/', () => pick('.css')).replace('/*SCRIPT*/', () => pick('.js').replaceAll('</script', '<\\/script')));
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), limit = setTimeout(() => b.close(), 80000);
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 860 } }); p.on('pageerror', e => console.log('błąd', e.message)); await p.goto(pathToFileURL(page).href); await p.waitForTimeout(400);
  console.log(await p.evaluate(async ({ level, team, rounds, two }) => {
    const L = window.__licho; L.save.data.taught = true; await L.begin(level, team); const n = L.night, w = L.world, f = n.scene.flux, post = w.post; for (const d of n.sim.demons) { const a = n.sim.anchors.find(a => n.sim.canInhabit(d.id, a)); if (a) n.sim.place(d.id, a.id); } await new Promise(r => setTimeout(r, 3500)); L.stop = true;
    const gl = w.r.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), nop = () => {}, sk = []; w.scene.traverse(o => o.isSkinnedMesh && sk.push(o)); const moon = w.moon.shadow, out = [];
    const hide = (o, v) => { o.visible = v; }, V = [
      ['pełna klatka (średnio)', nop, nop], ['klatka z odświeżeniem cienia', () => { post.frame = 0; }, nop], ['klatka bez odświeżenia', () => { post.frame = 1; }, nop],
      ['bez echa', () => { post.remember = nop; }, () => { delete post.remember; }], ['bez warstwy fluxu', () => hide(f.obj, false), () => hide(f.obj, true)], ['bez domu', () => hide(n.scene.house.obj, false), () => hide(n.scene.house.obj, true)], ['bez postaci', () => sk.forEach(o => hide(o, false)), () => sk.forEach(o => hide(o, true))], ['sam obraz (pusta scena)', () => hide(n.scene.obj, false), () => hide(n.scene.obj, true)]];
    const run = (list, k) => { const t = list.map(() => []); for (let i = 0; i < k; i++) list.forEach(([, on, off], j) => { on(); post.render(w.scene, w.cam.cam, f); sync(); const a = performance.now(); for (let q = 0; q < 6; q++) { on(); post.render(w.scene, w.cam.cam, f); } sync(); const d = (performance.now() - a) / 6; off(); if (i > 1) t[j].push(d); }); return t.map(q => q.sort((a, b) => a - b)); };
    w.r.info.autoReset = false; w.r.info.reset(); post.frame = 1; post.render(w.scene, w.cam.cam, f); out.push(`poziom ${level}, ${team}: wywołania ${w.r.info.render.calls} (bez cieni), trójkąty ${(w.r.info.render.triangles / 1000) | 0} tys., mapa cieni ${moon.mapSize.x}`); w.r.info.autoReset = true;
    const ab = v => { globalThis.__wariant = v; w.scene.traverse(o => { for (const m of [o.material].flat()) if (m) m.needsUpdate = true; }); }, half = () => { for (let i = 0; i < 2; i++) { post.render(w.scene, w.cam.cam, f); sync(); } };
    const row = (name, q) => out.push(`${name.padEnd(32)} min ${q[0].toFixed(1).padStart(5)}   kwartyl ${q[(q.length / 4) | 0].toFixed(1).padStart(5)} ms`);
    if (two) { const t = run([['A', () => { if (globalThis.__wariant !== false) { ab(false); half(); } }, nop], ['B', () => { if (globalThis.__wariant !== true) { ab(true); half(); } }, nop]], rounds); row('wariant A (jak jest)', t[0]); row('wariant B (łatka)', t[1]); return out.join('\n'); }
    run(V, rounds).forEach((q, j) => row(V[j][0], q));
    for (const tier of [1, 0]) { w.tier = tier; w.size(1440, 860); row(`tier ${tier}`, run([V[0]], rounds)[0]); } return out.join('\n');
  }, { level, team, rounds, two: JSON.stringify(patch).includes('__wariant') }));
} finally { clearTimeout(limit); await b.close(); await rm(dir, { recursive: true, force: true }); }
