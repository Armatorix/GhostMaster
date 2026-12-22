/**
 * Uruchamia całą grę bez serwera i robi zrzuty: node tools/play.mjs <wynik.png> [--level 0|blok] [--team bebok,utopiec] [--size 1440x860] [--t 6] [--cast 0|1|2|3] [--at 0.35] [--yaw 0] [--zoom 1] [--sel]
 * --t: ile sekund gry minie przed zrzutem, --cast: moc pierwszego demona rzucona na końcu, --at: ile sekund po rzuceniu zrobić zrzut. Wypisuje błędy strony i czas klatki.
 */
import { build } from 'esbuild';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const raw = process.argv.slice(2), opt = (k, d) => { const i = raw.indexOf(`--${k}`); return i < 0 ? d : raw.splice(i, 2)[1]; }, flag = k => { const i = raw.indexOf(`--${k}`); return i < 0 ? false : (raw.splice(i, 1), true); };
/** Poziom po numerze albo po id (np. blok). */
const nr = async v => (/^\d+$/.test(v) ? +v : (await import('../src/data/levels.ts')).LEVELS.findIndex(l => l.id === v));
const o = { level: await nr(opt('level', '0')), team: opt('team', 'bebok,utopiec').split(','), size: opt('size', '1440x860').split('x').map(Number), t: +opt('t', 6), cast: opt('cast', null), at: +opt('at', 0.35), yaw: +opt('yaw', 0), zoom: +opt('zoom', 1), sel: flag('sel') }, out = raw[0], root = join(import.meta.dirname, '..');
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright-core');
const res = await build({ entryPoints: [join(root, 'src/main.ts')], bundle: true, write: false, outdir: 'x', format: 'iife', target: 'es2022', loader: { '.bin': 'binary', '.woff2': 'dataurl' }, logLevel: 'error' }), pick = e => res.outputFiles.find(f => f.path.endsWith(e))?.text ?? '';
const dir = await mkdtemp(join(tmpdir(), 'licho-')), page = join(dir, 'i.html'); await writeFile(page, (await readFile(join(root, 'src/index.html'), 'utf8')).replace('/*STYLE*/', () => pick('.css')).replace('/*SCRIPT*/', () => pick('.js').replaceAll('</script', '<\\/script')));
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const p = await b.newPage({ viewport: { width: o.size[0], height: o.size[1] } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 900)); });
  await p.goto(pathToFileURL(page).href); await p.waitForTimeout(500);
  await p.evaluate(async o => { const L = window.__licho; L.save.data.taught = true; const lv = o.level; await L.begin(lv, o.team); const n = L.night; n.sim.dread = 100; for (const d of n.sim.demons) { d.unlocked = [true, true, true, true]; const free = n.sim.anchors.filter(a => n.sim.canInhabit(d.id, a)).sort((x, y) => n.sim.inRoom(y.room).length - n.sim.inRoom(x.room).length)[0]; if (free) n.sim.place(d.id, free.id); } L.world.cam.reset(true); for (let i = 0; i < 40; i++) L.world.cam.zoom(innerWidth / 2, innerHeight / 2, o.zoom ** (1 / 40)); L.world.cam.orbit(-o.yaw / 0.0042, 0); }, o);
  await p.waitForTimeout(o.t * 1000);
  const ms = await p.evaluate(() => new Promise(r => { let n = 0, a = performance.now(); const f = () => { if (++n === 40) r(((performance.now() - a) / 40).toFixed(1)); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  if (o.cast !== null) { const no = await p.evaluate(o => { const n = window.__licho.night, id = o.team[0]; if (o.sel) n.sel = id; n.sim.dread = 100; n.sim.demon(id).cd = [0, 0, 0, 0]; const room = n.sim.demon(id).anchor.room; const q = n.sim.people.find(p => p.mood !== 'gone' && p.stairT === 0); if (!n.sim.inRoom(room).length && q) { q.room = room; q.x = n.sim.demon(id).anchor.x + 70; q.y = n.sim.demon(id).anchor.room && n.sim.people.find(z => z.room === room)?.y; } return n.sim.cast(id, Number(o.cast)); }, o); if (no) console.log('moc odrzucona:', no); await p.waitForTimeout(o.at * 1000); } else if (o.sel) await p.evaluate(o => { window.__licho.night.sel = o.team[0]; }, o), await p.waitForTimeout(200);
  await p.screenshot({ path: out }); console.log(`zapisano ${out}, klatka ${ms} ms`, errs.length ? '\nBŁĘDY:\n' + [...new Set(errs)].slice(0, 6).join('\n') : 'bez błędów');
} finally { await b.close(); await rm(dir, { recursive: true, force: true }); }
