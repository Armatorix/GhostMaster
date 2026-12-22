/**
 * Arkusz klatek mocy w prawdziwej grze, w stałych krokach czasu:
 *   node tools/fx-sheet.mjs <katalog> <moc[,moc…]> [--at 0.1,0.25,0.5,1,1.8,3] [--view room|near|house|close|demon] [--level n] [--room id] [--people 2] [--calm] [--pause 0.5] [--tile 520x340] [--cols 3]
 * „moc” to FxId albo kilka naraz: giggle+plates. Zapisuje <katalog>/<moc>.png i wypisuje szczyt cząstek i wstęg, liczbę wywołań i błędy.
 * --pause s: po s sekundach zatrzymuje czas gry na 1 s i sprawdza, czy obraz efektu stoi. --view house = kadr jak w grze, close = blisko pierwszej osoby, demon = blisko rzucającego.
 */
import { build } from 'esbuild';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DEMONS } from '../src/data/demons.ts';

const raw = process.argv.slice(2), opt = (k, d) => { const i = raw.indexOf(`--${k}`); return i < 0 ? d : raw.splice(i, 2)[1]; }, flag = k => { const i = raw.indexOf(`--${k}`); return i < 0 ? false : (raw.splice(i, 1), true); };
const o = { at: opt('at', '0.1,0.25,0.5,1,1.8,3').split(',').map(Number), view: opt('view', 'room'), level: opt('level', null), room: opt('room', null), people: +opt('people', 2), calm: flag('calm'), pause: opt('pause', null), tile: opt('tile', '520x340').split('x').map(Number), cols: +opt('cols', 3), scale: +opt('scale', 2) }, [out, list] = raw, root = join(import.meta.dirname, '..');
/** Domyślna scena demona: poziom i pokój, w którym ma siedlisko. */
const SPOT = { bebok: [0, 'izba'], utopiec: [0, 'kuchnia'], ognik: [0, 'izba'], klobuk: [0, 'izba'], zmora: [0, 'pokoj1'], mamuna: [2, 'hol'], skarbnik: [2, 'apartament'], planetnik: [0, 'pokoj1'], strzyga: [0, 'pokoj1'], marzanna: [1, 'sala'], bazyliszek: [7, 'salon'], boruta: [5, 'salon'], leszy: [13, 'salon'] };
const find = fx => { for (const d of Object.values(DEMONS)) { const i = d.powers.findIndex(p => p.fx === fx); if (i >= 0) return { demon: d.id, i, fx, scope: d.powers[i].scope, tier: d.powers[i].tier }; } throw new Error(`nie ma mocy ${fx}`); };
const jobs = (list === 'all' ? Object.values(DEMONS).flatMap(d => d.powers.map(p => p.fx)) : list.split(',')).map(j => j.split('+').map(find));

const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright-core');
const res = await build({ entryPoints: [join(root, 'src/main.ts')], bundle: true, write: false, outdir: 'x', format: 'iife', target: 'es2022', loader: { '.bin': 'binary', '.woff2': 'dataurl' }, logLevel: 'error' }), pick = e => res.outputFiles.find(f => f.path.endsWith(e))?.text ?? '';
const dir = await mkdtemp(join(tmpdir(), 'licho-')), page = join(dir, 'i.html'); await mkdir(out, { recursive: true });
await writeFile(page, (await readFile(join(root, 'src/index.html'), 'utf8')).replace('/*STYLE*/', () => pick('.css')).replace('/*SCRIPT*/', () => pick('.js').replaceAll('</script', '<\\/script')));
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
for (const q of ['SIGTERM', 'SIGINT', 'SIGALRM']) process.on(q, () => { void b.close().finally(() => process.exit(1)); });
try {
  const p = await b.newPage({ viewport: { width: o.tile[0] * o.scale, height: o.tile[1] * o.scale }, reducedMotion: o.calm ? 'reduce' : 'no-preference' }), errs = new Set(); p.on('pageerror', e => errs.add(e.message + (e.stack ?? '').split('\n').slice(0, 3).join(' '))); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.add(m.text().slice(0, 1400)); });
  await p.goto(pathToFileURL(page).href); await p.waitForTimeout(300);
  for (const job of jobs) {
    errs.clear(); const lead = job[0], [lv, room] = SPOT[lead.demon];
    const r = await p.evaluate(async ({ job, o, lv, room }) => {
      const L = window.__licho; L.save.data.taught = true; const team = [...new Set(job.map(j => j.demon))]; L.stop = false; const w0 = L.world; w0.__real ??= w0.render.bind(w0); w0.render = w0.__real;
      await L.begin(o.level === null ? lv : +o.level, team); L.stop = true; const n = L.night, sim = n.sim, w = L.world, st = n.scene, f = st.flux; let shoot = false; const real = w.__real; w.tier = 2; w.render = (dt, fl) => { if (shoot) { real(dt, fl); return; } w.time += dt; w.cam.step(dt, fl?.shake ?? 0, w.time); };
      const home = o.room ?? room; for (const d of sim.demons) { d.unlocked = [true, true, true, true]; const free = sim.anchors.filter(a => sim.canInhabit(d.id, a)).sort((x, y) => (y.room === home) - (x.room === home))[0]; if (free) sim.place(d.id, free.id); }
      const a = sim.demon(job[0].demon).anchor, rs = sim.rooms.get(a.room), floorOf = id => sim.nav.rooms.get(id), seat = (q, id, x) => { const R = floorOf(id); q.room = id; q.x = Math.max(R.x + 40, Math.min(R.x + R.w - 40, x)); q.y = sim.anchors.find(z => z.room === id && z.kind !== 'okno' && z.kind !== 'lustro')?.y ?? q.y; q.stairT = 0; sim.stop(q); q.idle = 9; q.mood = 'calm'; };
      const y = id => { const R = floorOf(id); return (sim.level.ground - R.floor); }, folk = sim.people, adj = rs.adj.filter(id => id !== a.room), base = {}; for (const id of [...sim.rooms.keys()]) { const q = folk.find(z => z.room === id && z.stairT === 0); if (q) base[floorOf(id).floor] = q.y; } void y;
      const FH = 180, fy = id => { const k = Object.keys(base)[0]; return base[k] + (Number(k) - floorOf(id).floor) * FH; }, put = () => { const R0 = floorOf(a.room), slots = [0.14, 0.28, 0.42, 0.56, 0.7, 0.84].map(k => R0.x + k * R0.w).filter(x => Math.abs(x - a.x) > (o.view === 'demon' ? 100 : 62)).sort((x, y) => Math.abs(x - a.x) - Math.abs(y - a.x)), xs = [slots.find(x => x > a.x) ?? slots[0], slots.find(x => x < a.x) ?? slots[1], ...slots].filter((x, i, q) => q.indexOf(x) === i); folk.forEach((q, i) => { if (i < o.people) seat(q, a.room, xs[i]); else { const id = adj[(i - o.people) % Math.max(1, adj.length)] ?? a.room, R = floorOf(id); seat(q, id, R.x + R.w * (0.35 + 0.3 * ((i * 0.37) % 1))); } q.y = fy(q.room); }); };
      put(); for (const id of sim.rooms.keys()) sim.rooms.get(id).light = !sim.rooms.get(id).def.unlit;
      const box = id => st.rooms.get(id).box, un = ids => ids.map(box).reduce((q, z) => ({ x0: Math.min(q.x0, z.x0), x1: Math.max(q.x1, z.x1), y0: Math.min(q.y0, z.y0), y1: Math.max(q.y1, z.y1) })), v = o.view === 'house' ? st.house.bounds : (() => { const q = un(o.view === 'near' ? [a.room, ...rs.adj] : [a.room]); return { x0: q.x0 - 0.7, x1: q.x1 + 0.7, y0: q.y0 - 0.5, y1: q.y1 + 0.5 }; })();
      L.world.cam.calm = o.calm; const frame = () => n.frame(1 / 60); w.cam.fit(innerWidth, innerHeight, { l: 0, r: 0, t: 0, b: 0 }, v, true); for (let i = 0; i < 170; i++) frame(); put(); frame();
      const live = []; let clock = 0; if (o.view === 'close') { const h = st.bodies.get(folk[0].def.id).pos; w.cam.fit(innerWidth, innerHeight, { l: 0, r: 0, t: 0, b: 0 }, { x0: h.x - 1.9, x1: h.x + 1.9, y0: h.y - 0.3, y1: h.y + 2.4 }, true); } if (o.view === 'demon') { const h = st.spooks.get(job[0].demon).at; w.cam.fit(innerWidth, innerHeight, { l: 0, r: 0, t: 0, b: 0 }, { x0: h.x - 2.3, x1: h.x + 2.3, y0: h.y - 0.3, y1: h.y + 2.7 }, true); } const m = f.motes, add = m.__add ?? m.add.bind(m); m.__add = add; m.add = q => { live.push({ n: Math.round(q.n), end: clock + (q.life?.[1] ?? 1.6) + (q.delay ?? 0) * 0.5 }); add(q); };
      sim.dread = 1e4; const no = job.map(j => { sim.demon(j.demon).cd = [0, 0, 0, 0]; return sim.cast(j.demon, j.i); }).filter(Boolean);
      const [tw, th] = o.tile, rows = Math.ceil(o.at.length / o.cols), cv = document.createElement('canvas'); cv.width = tw * o.cols; cv.height = th * rows; const c = cv.getContext('2d'), stage = document.getElementById('stage'), over = document.getElementById('over'); c.imageSmoothingQuality = 'high'; let peak = 0, wst = 0, calls = 0, ms = 0;
      const last = Math.max(...o.at), at = [...o.at], slow = []; for (let i = 0; clock < last - 1e-6 && i < 900; i++) {
        clock = (i + 1) / 60; const k = at.findIndex(q => Math.abs(q - clock) < 1 / 120 + 1e-6); const hit = k >= 0; shoot = at.some(q => q >= clock - 1e-3 && q - clock < 0.4); if (hit) { w.r.info.autoReset = false; w.r.info.reset(); } const t0 = performance.now(); frame(); if (hit) { calls = Math.max(calls, w.r.info.render.calls); w.r.info.autoReset = true; } const t1 = performance.now(); if (!hit) ms = Math.max(ms, t1 - t0); else slow.push(Math.round(t1 - t0));
        for (let q = live.length - 1; q >= 0; q--) if (live[q].end < clock) live.splice(q, 1); peak = Math.max(peak, live.reduce((s, q) => s + q.n, 0)); wst = Math.max(wst, f.strands.list.length);
        if (hit) { const X = (k % o.cols) * tw, Y = Math.floor(k / o.cols) * th; c.drawImage(stage, X, Y, tw, th); if (o.view === 'house') c.drawImage(over, X, Y, tw, th); c.font = '600 15px monospace'; c.fillStyle = '#000'; c.fillRect(X, Y, 62, 20); c.fillStyle = '#fff'; c.fillText(`${at[k].toFixed(2)}s`, X + 5, Y + 15); }
      }
      let still = null; if (o.pause !== null) { const grab = () => { shoot = true; const g = w.post.grade.grain; w.post.grade.grain = 0; frame(); w.post.grade.grain = g; shoot = false; const q = document.createElement('canvas'); q.width = 260; q.height = 170; const e = q.getContext('2d', { willReadFrequently: true }); e.drawImage(stage, 0, 0, 260, 170); return e.getImageData(0, 0, 260, 170).data; }; n.speed = 0; for (let i = 0; i < 260; i++) frame(); const clk = f.loops.length + f.jobs.length, A = grab(); for (let i = 0; i < 60; i++) frame(); const B = grab(); let d = 0; for (let i = 0; i < A.length; i += 4) d += Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); still = { roznica: +(d / (A.length * 0.75)).toFixed(2), pracBylo: clk, pracJest: f.loops.length + f.jobs.length }; n.speed = 1; }
      shoot = false; for (let i = 0; i < 60 * 9; i++) { clock += 1 / 60; frame(); } const dirty = [...st.rooms.values()].flatMap(q => { const u = q.cell.u; return [u.lFrost.value, u.lWet.value, u.lGloom.value, u.lPulBc.value.w, u.lPulAc.value.w].some(z => z > 0.001) ? [`${q.id}: szron ${u.lFrost.value.toFixed(2)} mokro ${u.lWet.value.toFixed(2)} mrok ${u.lGloom.value.toFixed(2)} żyły ${u.lPulAc.value.w.toFixed(2)}/${u.lPulBc.value.w.toFixed(2)}`] : []; });
      return { png: cv.toDataURL('image/png'), no, peak, wst, calls, ms: +ms.toFixed(1), slow, still, dirty, left: f.obj.children.length, loops: f.loops.length, jobs: f.jobs.length };
    }, { job, o, lv, room });
    const name = job.map(j => j.fx).join('+'); await writeFile(join(out, `${name}.png`), Buffer.from(r.png.split(',')[1], 'base64'));
    console.log(`${name.padEnd(12)} cząstki ${r.peak}, wstęgi ${r.wst}, wywołania ${r.calls}, najdłuższy krok ${r.ms} ms, zrzuty ${r.slow.join('/')} ms, po 9 s: obiekty ${r.left}, pętle ${r.loops}+${r.jobs}${r.dirty.length ? ` BRUD: ${r.dirty.join('; ')}` : ''}${r.still ? ` pauza: ${JSON.stringify(r.still)}` : ''}${r.no.length ? ` ODRZUCONA: ${r.no}` : ''}${errs.size ? '\n  BŁĘDY: ' + [...errs].slice(0, 4).join('\n  ') : ''}`);
  }
} finally { await b.close(); await rm(dir, { recursive: true, force: true }); }
