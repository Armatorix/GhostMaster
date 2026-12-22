import { build, context } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const serve = process.argv.includes('--serve');

/** 91 drukowalnych znaków, których nie trzeba uciekać ani w napisie JS, ani w HTML. Dwa znaki niosą 13 bitów, więc modele zajmują 1,23 zamiast 1,33 swojej wielkości. */
const ALFABET = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).filter(c => !'\\"<`'.includes(c)).join('');
function zapisz(bytes) {
  const out = []; let b = 0, n = 0;
  const put = v => out.push(ALFABET[v % 91], ALFABET[(v / 91) | 0]);
  for (const x of bytes) { b |= x << n; n += 8; if (n >= 13) { put(b & 8191); b >>>= 13; n -= 13; } }
  if (n) put(b);
  return out.join('');
}
const modele = {
  name: 'modele',
  setup(b) {
    b.onResolve({ filter: /^modele:odczyt$/ }, () => ({ path: 'odczyt', namespace: 'modele' }));
    b.onLoad({ filter: /.*/, namespace: 'modele' }, () => ({ contents: `
      const A = ${JSON.stringify(ALFABET)}, T = new Uint8Array(128); for (let i = 0; i < 91; i++) T[A.charCodeAt(i)] = i;
      export default (s, len) => { const o = new Uint8Array(len); let b = 0, n = 0, k = 0;
        for (let i = 0; i < s.length; i += 2) { b |= (T[s.charCodeAt(i)] + T[s.charCodeAt(i + 1)] * 91) << n; n += 13; while (n >= 8 && k < len) { o[k++] = b & 255; b >>>= 8; n -= 8; } }
        return o; };` }));
    b.onLoad({ filter: /\.bin$/ }, async a => { const d = await readFile(a.path); return { contents: `import odczyt from 'modele:odczyt'; export default odczyt(${JSON.stringify(zapisz(d))}, ${d.length});` }; });
  },
};
const options = {
  entryPoints: ['src/main.ts'], bundle: true, write: false, outdir: 'dist', format: 'iife', target: 'es2022',
  minify: !serve, sourcemap: false, charset: 'utf8', loader: { '.woff2': 'dataurl', '.bin': 'binary' }, logLevel: 'warning', plugins: serve ? [] : [modele],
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
  console.log(`dist/index.html: ${(Buffer.byteLength(html) / 1048576).toFixed(2)} MB (limit 16)`);
} else {
  const ctx = await context(options), port = Number(process.env.PORT ?? 5173);
  createServer(async (_req, res) => {
    try { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(await pack(await ctx.rebuild())); }
    catch (e) { res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }).end(String(e)); }
  }).listen(port, '127.0.0.1', () => console.log(`Gra czeka na http://localhost:${port} (odśwież stronę po zmianie)`));
}
