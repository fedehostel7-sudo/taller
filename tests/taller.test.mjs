import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { build, version } from '../tools/build.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const ctx = vm.createContext({ window: {}, document: {}, Math, Object, Float32Array, Uint16Array });
vm.runInContext(read('src/taller.js') + ';this.T = Taller;', ctx);
const { rybToRgb, rgbToRyb } = ctx.T;

test('pigments mix like paint', () => {
    const [r, g, b] = rybToRgb([0, 1, 1]);              // blue + yellow
    assert.ok(g > r && g > b, 'blue and yellow give green');
    const o = rybToRgb([1, 0, 1]);                      // red + yellow
    assert.ok(o[0] > o[1] && o[1] > o[2], 'red and yellow give orange');
    assert.ok(rybToRgb([0, 0, 0]).every((c) => c === 1), 'no pigment is white');
    assert.ok(rybToRgb([1, 1, 1]).every((c) => c < 0.1), 'every pigment is near black');
});

test('any screen colour finds a valid pigment', () => {
    for (const c of [[1, 1, 1], [0, 0, 0], [0.54, 0.35, 0.61], [0.9, 0.1, 0.1]]) {
        const p = rgbToRyb(c);
        assert.equal(p.length, 3);
        assert.ok(p.every((v) => v >= 0 && v <= 1), String(p));
    }
});

test('the page is self-contained and keeps the licence', () => {
    const html = build();
    assert.ok(!/<script[^>]+src=|<link[^>]+href="(?!data:)/.test(html), 'no external files');
    assert.match(html, /Copyright \(c\) 2017 David Li/);
    assert.match(html, /Copyright \(c\) 2026 Federico Rodríguez Páez/);
});

test('every interface text exists in every language', () => {
    const c = vm.createContext({ window: { TALLER_CONFIG: { lang: 'en' } }, navigator: {}, document: { documentElement: {} } });
    vm.runInContext(read('src/i18n.js') + ';this.I = TallerI18n;', c);
    const body = read('src/body.html').replace(/<noscript>[\s\S]*?<\/noscript>/, '').replace(/<svg[\s\S]*?<\/svg>/g, '');
    const texts = [...body.matchAll(/>([^<>]*[A-Za-zÁ-ú][^<>]*)</g)].map((m) => m[1].replace(/\s+/g, ' ').trim());
    const labels = [...body.matchAll(/(?:aria-label|alt)="([^"]+)"/g)].map((m) => m[1]);
    const ignore = new Set(['Taller', 'Montepilatus', 'PB29']);
    for (const [lang, table] of Object.entries(c.I.TABLES)) {
        const missing = [...texts, ...labels].filter((s) => !ignore.has(s) && !/\{\{VERSION\}\}/.test(s) && !(s in table));
        assert.equal(missing.join(' | '), '', lang);
        assert.equal(Object.keys(table).length, Object.keys(c.I.TABLES.en).length, lang);
    }
});

test('the browser language picks the interface', () => {
    const pick = (language, lang = 'auto') => {
        const c = vm.createContext({ window: { TALLER_CONFIG: { lang } }, navigator: { language }, document: { documentElement: {} } });
        vm.runInContext(read('src/i18n.js') + ';this.I = TallerI18n;', c);
        return c.I;
    };
    assert.equal(pick('es-UY').lang, 'es');
    assert.equal(pick('pt-BR').t('Guardar'), 'Salvar');
    assert.equal(pick('en-GB').t('Guardar'), 'Save');
    assert.equal(pick('fr-FR').lang, 'en');
    assert.equal(pick('fr-FR', 'es').t('Guardar'), 'Guardar');
});

test('every lesson can be painted and is translated', () => {
    const c = vm.createContext({ window: { TALLER_CONFIG: { lang: 'en' } }, navigator: {}, document: { documentElement: {} }, Math, Object });
    vm.runInContext(read('src/i18n.js') + read('src/lessons.js') + ';this.I = TallerI18n;this.L = TALLER_LESSONS;', c);
    const canvas = Object.assign(Object.create(ctx.T.prototype), { paintingRectangle: { width: 800, height: 500 }, aspect: 1.6, dpr: 1 });
    assert.equal(new Set(c.L.map((l) => l.id)).size, c.L.length, 'ids are unique');
    for (const lesson of c.L) {
        assert.ok(['tela', 'papel', 'obra'].includes(lesson.ground), lesson.id);
        for (const text of [lesson.title, lesson.about, ...lesson.steps.map((s) => s.text)]) {
            for (const [lang, table] of Object.entries(c.I.TABLES)) assert.ok(table[text], lang + ': ' + text);
        }
        for (const step of lesson.steps) {
            const ops = canvas.strokesToOps(step.demo.map((d) => ({ tool: step.tool, size: step.size, load: step.load, color: [0, 0, 0], ...d })));
            assert.ok(ops.length >= 1 && ops.every((o) => o.p.length >= 6 && o.p.length % 3 === 0 && o.p.every(Number.isFinite)), lesson.id);
        }
    }
});

test('the film starts at the last new canvas', () => {
    const stroke = { t: 'oleo', g: 3, p: [0, 0, 0.5, 1, 1, 0.5] };
    const s = Object.assign(Object.create(ctx.T.prototype), { ops: [stroke, { t: 'tela', ground: 'papel' }] });
    assert.equal(s.canReplay(), false, 'an empty canvas has no film');
    s.ops.push(stroke, stroke);
    assert.equal(s.currentOps().length, 3);
    assert.equal(s.canReplay(), true);
});

test('the lessons have whole links, in the language of each README', () => {
    const c = vm.createContext({ window: { TALLER_CONFIG: { lang: 'en' } }, navigator: {}, document: { documentElement: {} }, Math, Object });
    vm.runInContext(read('src/i18n.js') + read('src/lessons.js') + ';this.L = TALLER_LESSONS;', c);
    const home = JSON.parse(read('package.json')).homepage;
    for (const [file, lang] of [['README.md', 'en'], ['README.es.md', 'es']]) {
        const links = [...read(file).matchAll(/<(https:[^>]+lesson=[^>]+)>/g)].map((m) => m[1]);
        assert.deepEqual(links, Array.from(c.L, (l) => `${home}?lesson=${l.id}&lang=${lang}`), file);
    }
});

test('the README files, the package and the page speak of the same version', () => {
    assert.match(build(), new RegExp('<span id="version">Taller ' + version.replaceAll('.', '\\.') + '</span>'));
    assert.ok(read('README.md').includes('version ' + version + ',')); assert.ok(read('README.es.md').includes('versión ' + version + ','));
    assert.ok(read('CHANGELOG.md').startsWith('# Changelog\n\n## ' + version + '\n'));
});

test('white pastel is known by what was painted', () => {
    const has = (...ops) => Object.assign(Object.create(ctx.T.prototype), { ops }).hasChalk();
    const white = { t: 'pastel', c: [0, 0, 0], p: [0, 0, 1] };
    assert.equal(has({ t: 'oleo', c: [0, 0, 0], p: [0, 0, 1] }), false);
    assert.equal(has({ ...white, c: [1, 0, 0] }), false);
    assert.equal(has(white), true);
    assert.equal(has(white, { t: 'tela', ground: 'tela' }), false, 'it stays on the canvas before');
});

test('a sculpture stands on the canvas only when it is configured', () => {
    const page = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8');
    assert.match(page, /work: null/);
    assert.match(page, /TallerWork\.iron/);
});
