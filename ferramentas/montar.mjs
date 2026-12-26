// Monta jogo.js e anota no index.html a versão e o peso, para a barra de abertura e a memória do aparelho.
import { build } from 'esbuild'; import { readFileSync, writeFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2021', outfile: 'jogo.js', banner: { js: 'window.__ligou&&window.__ligou();' }, logLevel: 'info' });
await build({ entryPoints: ['src/som/ouvir.js'], bundle: true, minify: true, format: 'iife', target: 'es2021', outfile: 'sons/ouvir.js', logLevel: 'error' });
const js = readFileSync('jogo.js'), v = createHash('sha1').update(js).update(readFileSync('style.css')).digest('hex').slice(0, 10);
let h = readFileSync('index.html', 'utf8'); h = h.replace(/data-versao="[^"]*"/, `data-versao="${v}"`).replace(/data-peso="[^"]*"/, `data-peso="${js.length}"`).replace(/style\.css(\?v=\w+)?"/, `style.css?v=${v}"`); writeFileSync('index.html', h);
