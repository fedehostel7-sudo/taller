import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { build } from '../tools/build.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const ctx = vm.createContext({ window: {}, document: {}, Math, Float32Array, Uint16Array });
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
    assert.ok(!/<script[^>]+src=|<link[^>]+href=/.test(html), 'no external files');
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
        const missing = [...texts, ...labels].filter((s) => !ignore.has(s) && !(s in table));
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
