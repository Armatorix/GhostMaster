/**
 * Zrzuty podglądów bez serwera: node tools/view.mjs <wejście.ts> <wynik.png> "<parametry>" ["<parametry2>" …] [--size 900x900] [--cols 3]
 * Kilka zestawów parametrów składa się w jeden arkusz. Strona musi ustawić document.title = 'gotowe'.
 */
import { build } from 'esbuild';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const raw = process.argv.slice(2), opt = k => { const i = raw.indexOf(k); return i < 0 ? null : raw.splice(i, 2)[1]; }, size = (opt('--size') ?? '800x800').split('x').map(Number), cols = Number(opt('--cols') ?? 0), [entry, out, ...sets] = raw; if (!sets.length) sets.push('');
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright-core');
const res = await build({ entryPoints: [entry], bundle: true, write: false, format: 'esm', target: 'es2022', loader: { '.bin': 'binary', '.woff2': 'dataurl' }, logLevel: 'error' });
const dir = await mkdtemp(join(tmpdir(), 'licho-')), page = join(dir, 'i.html'); await writeFile(page, (await readFile(join(import.meta.dirname, 'view.html'), 'utf8')).replace('<script>/*SCRIPT*/', () => `<script type="module">${res.outputFiles[0].text.replaceAll('</script', '<\\/script')}`));
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const shots = [], ctx = await b.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 1 });
  for (const q of sets) { const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 1500)); }); await p.goto(`${pathToFileURL(page)}?still=1&${q}`); await p.waitForFunction(() => document.title === 'gotowe', null, { timeout: 45000 }).catch(() => errs.push('limit czasu')); shots.push((await p.screenshot()).toString('base64')); if (errs.length) console.log(`[${q}]`, [...new Set(errs)].slice(0, 4).join('\n')); await p.close(); }
  if (shots.length === 1) await writeFile(out, Buffer.from(shots[0], 'base64'));
  else { const c = cols || Math.min(3, shots.length), k = Math.min(1, 1800 / (c * size[0])), p = await b.newPage({ viewport: { width: Math.round(c * size[0] * k), height: Math.round(Math.ceil(shots.length / c) * size[1] * k) } }); await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${c},1fr);background:#000">${shots.map(s => `<img style="width:100%;display:block" src="data:image/png;base64,${s}">`).join('')}`); await p.screenshot({ path: out }); }
  console.log('zapisano', out);
} finally { await b.close(); await rm(dir, { recursive: true, force: true }); }
