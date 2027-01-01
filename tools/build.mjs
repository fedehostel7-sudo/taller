// Joins src/ into one self-contained page: docs/index.html. No dependencies.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { shaders } from '../src/shaders.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
export const version = JSON.parse(read('package.json')).version;

export function build() {
    const engine = ['wrappedgl', 'utilities', 'rectangle', 'brush', 'simulator'].map((n) => read(`src/engine/${n}.js`)).join('\n');
    const licence = '/*\n' + read('LICENSE').trim() + '\n*/\n';
    const scripts = [
        read('src/i18n.js'), licence + engine,
        'var FRP_SHADERS = ' + JSON.stringify(shaders).replace(/</g, '\\u003c') + ';',
        read('src/taller.js'), read('src/work.js'), read('src/lessons.js'), read('src/flat.js'), read('src/metal.js'), read('src/app.js')
    ];
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta property="og:type" content="website">
<meta property="og:title" content="Taller · Federico Rodríguez Páez">
<meta property="og:description" content="Pintá al óleo con el dedo y volvé hierro la pincelada. O grabá la placa y mové la luz.">
<meta property="og:url" content="https://fedehostel7-sudo.github.io/pleamar/taller.html">
<meta property="og:image" content="https://fedehostel7-sudo.github.io/pleamar/docs/taller-social.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Una misma pincelada pasa de pintura a hierro oxidado.">
<meta name="twitter:card" content="summary_large_image">
<title>Taller: oil and pastel in the browser</title>
<meta name="description" content="A free painting studio that runs in the browser: wet oil that mixes like pigment, dry pastel on paper grain, smudging, pencil pressure, and an iron plate to engrave.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%230b0a09'/%3E%3Cpath d='M7 21C6 12 14 6 22 9c6 3 4 13-3 15-6 1-11 1-12-3z' fill='%23c6a24a'/%3E%3C/svg%3E">
<style>
${read('src/style.css')}
${read('src/metal.css')}</style>
</head>
<body>
<noscript>Taller necesita JavaScript. / Taller needs JavaScript. / O Taller precisa de JavaScript.</noscript>
<div id="opening" hidden role="status"><strong>Taller</strong><span></span><button hidden></button></div>
<script>
${read('src/config.js')}
${read('src/opening.js')}
</script>
<div id="workspace" inert style="display:contents;visibility:hidden">
${read('src/body.html').replace('{{VERSION}}', version)}
</div>
${scripts.map((s) => '<script>\n' + s.trim() + '\n</script>').join('\n')}
</body>
</html>
`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    mkdirSync(join(root, 'docs'), { recursive: true });
    const html = build();
    writeFileSync(join(root, 'docs/index.html'), html);
    console.log('docs/index.html', (html.length / 1024).toFixed(0) + ' KB');
}
