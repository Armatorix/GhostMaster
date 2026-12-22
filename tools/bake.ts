/** Wypala rzeźby do src/models/*.bin. Użycie: node tools/bake.ts [id …] [--draft] */
import { deflateRawSync } from 'node:zlib';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { bake } from '../src/sculpt/mesh.ts';
import type { Sculpt } from '../src/sculpt/clay.ts';

const root = join(import.meta.dirname, '..'), args = process.argv.slice(2), draft = args.includes('--draft'), want = args.filter(a => !a.startsWith('--'));
mkdirSync(join(root, 'src/models'), { recursive: true });
for (const dir of ['demons', 'people']) for (const f of readdirSync(join(root, 'src/sculpt', dir)).filter(f => f.endsWith('.ts') && !f.startsWith('_'))) {
  if (want.length && dir === 'demons' && !want.includes(f.slice(0, -3))) continue;
  // rzeźba z własnym wypalaniem (redukcja siatki): sam plik pilnuje, co i jak zapisać
  const own = join(root, 'src/sculpt', dir, f.slice(0, -3), '_wypal.ts'); if (existsSync(own)) { await import(pathToFileURL(own).href); continue; }
  const mod = await import(pathToFileURL(join(root, 'src/sculpt', dir, f)).href), list: Sculpt[] = mod.sculpts ?? (mod.sculpt ? [mod.sculpt] : []);
  for (const s of list) {
    if (want.length && !want.includes(s.id)) continue;
    const t = performance.now(), b = bake(s, draft ? 1.6 : 1), z = deflateRawSync(b.bytes, { level: 9 }); writeFileSync(join(root, 'src/models', `${s.id}.bin`), z);
    console.log(`${s.id}: ${b.verts} wierzchołków, ${b.tris} trójkątów, ${(z.length / 1024).toFixed(0)} KB, ${((performance.now() - t) / 1000).toFixed(1)} s`);
  }
}
