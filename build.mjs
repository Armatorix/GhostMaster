import { build, context } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const serve = process.argv.includes('--serve');
const options = {
  entryPoints: ['src/main.ts'], bundle: true, write: false, outdir: 'dist', format: 'iife', target: 'es2022',
  minify: !serve, sourcemap: false, charset: 'utf8', loader: { '.woff2': 'dataurl', '.bin': 'binary' }, logLevel: 'warning',
};

/** Składa grę w jeden plik HTML, który działa też po dwukrotnym kliknięciu. */
async function pack(result) {
  const pick = ext => result.outputFiles.find(f => f.path.endsWith(ext))?.text ?? '';
  const html = (await readFile('src/index.html', 'utf8'))
    .replace('/*STYLE*/', () => pick('.css'))
    .replace('/*SCRIPT*/', () => pick('.js').replaceAll('</script', '<\\/script'));
  return html;
}

if (!serve) {
  const html = await pack(await build(options));
  await mkdir('dist', { recursive: true });
  await writeFile('dist/index.html', html);
  console.log(`dist/index.html: ${(html.length / 1024).toFixed(0)} KB`);
} else {
  const ctx = await context(options), port = Number(process.env.PORT ?? 5173);
  createServer(async (_req, res) => {
    try { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(await pack(await ctx.rebuild())); }
    catch (e) { res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }).end(String(e)); }
  }).listen(port, '127.0.0.1', () => console.log(`Gra czeka na http://localhost:${port} (odśwież stronę po zmianie)`));
}
