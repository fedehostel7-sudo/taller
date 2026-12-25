// Joins src/ into one self-contained page: docs/index.html. No dependencies.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { shaders } from '../src/shaders.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

export function build() {
    const engine = ['wrappedgl', 'utilities', 'rectangle', 'brush', 'simulator'].map((n) => read(`src/engine/${n}.js`)).join('\n');
    const licence = '/*\n' + read('LICENSE').trim() + '\n*/\n';
    const scripts = [
        read('src/config.js'), read('src/i18n.js'), licence + engine,
        'var FRP_SHADERS = ' + JSON.stringify(shaders).replace(/</g, '\\u003c') + ';',
        read('src/taller.js'), read('src/work.js'), read('src/lessons.js'), read('src/app.js')
    ];
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Taller: oil and pastel in the browser</title>
<meta name="description" content="A free painting studio that runs in the browser: wet oil that mixes like pigment, dry pastel on paper grain, smudging, pencil pressure.">
<style>
${read('src/style.css')}</style>
</head>
<body>
${read('src/body.html')}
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
