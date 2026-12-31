// Paints with real touch and mouse events. Needs Playwright:  node tests/browser.cjs [--webkit] [part of a test name]
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { chromium, webkit, devices } = require('playwright');
const args = process.argv.slice(2), safari = args.includes('--webkit');   // Safari's engine
const file = path.resolve(process.env.TALLER_PAGE || path.join(__dirname, '../docs/index.html')), only = args.find((a) => a[0] !== '-');
const server = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(q.url === '/favicon.ico' ? '' : fs.readFileSync(file)); });
const { defaultBrowserType, ...phone } = devices['iPhone 13'], desk = { viewport: { width: 1280, height: 800 } };
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
let base, browser;

async function open(options, { context, link = '', setup, welcome = false } = {}) {
    context = context || await browser.newContext({ locale: 'es-UY', acceptDownloads: true, ...options });
    const page = await context.newPage();
    page.problems = [];
    page.on('pageerror', (e) => page.problems.push(String(e)));
    page.on('request', (r) => { if (!/^(blob|data):/.test(r.url()) && !r.url().startsWith(base)) page.problems.push('outside request ' + r.url()); });
    if (!welcome) await page.addInitScript(() => { try { localStorage.setItem('taller-welcome', '1'); } catch (e) { /* no storage */ } });
    if (setup) await page.addInitScript(setup);
    await page.goto(base + link);
    await ready(page);
    if (!safari) page.cdp = await context.newCDPSession(page);
    return page;
}
async function ready(p) { await p.waitForFunction(() => window.__tallerUI); await wait(500); }
const strokes = (p) => p.evaluate(() => window.__taller.currentOps().filter((o) => o.p).length);
const settled = (p) => p.waitForFunction(() => !window.__taller.painting && window.__taller.idle > 62, null, { timeout: 60000 });
const calm = (p) => p.waitForFunction(() => !window.__taller.painting);
const strokesOf = (ops) => ops.slice(ops.map((o) => o.t).lastIndexOf('tela') + 1).filter((o) => o.p).length;
async function stored(p, n, key = 'actual') {
    for (let i = 0, got; i < 100; i++) {
        got = await p.evaluate((k) => new Promise((ok) => {
            const q = indexedDB.open('taller', 1);
            q.onsuccess = () => { const g = q.result.transaction('tela').objectStore('tela').get(k); g.onsuccess = () => { q.result.close(); ok(g.result ? g.result.ops.map((o) => ({ t: o.t, p: !!o.p })) : null); }; };
        }), key);
        if (got && strokesOf(got) === n) return;
        await wait(300);
    }
    throw new Error('never stored ' + n + ' strokes in ' + key);
}
async function at(p, u, v, id = 1) { const r = await p.evaluate(() => window.__taller.cssRect); return { x: r.left + u * r.width, y: r.top + v * r.height, id }; }
// Chromium gets real touch. Playwright has none for WebKit, so there the page receives the same pointer events a finger sends.
async function touch(p, type, ...points) {
    if (p.cdp) return p.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
    const down = p.fingers || {}, now = Object.fromEntries(points.map((q) => [q.id, q])), send = [];
    for (const id in down) if (!now[id]) send.push(['pointerup', down[id]]);
    for (const id in now) send.push([down[id] ? 'pointermove' : 'pointerdown', now[id]]);
    p.fingers = now;
    await p.evaluate((all) => new Promise((done) => {
        for (const [name, q] of all) document.elementFromPoint(q.x, q.y).dispatchEvent(new PointerEvent(name, { pointerId: 10 + q.id, pointerType: 'touch', isPrimary: q.id === 1, clientX: q.x, clientY: q.y, bubbles: true, cancelable: true }));
        requestAnimationFrame(done);
    }), send);
}
async function finger(p, from, to, { lift = true, ms = 25 } = {}) {
    const a = await at(p, ...from), b = await at(p, ...to);
    await touch(p, 'touchStart', a);
    for (let i = 1; i <= 8; i++) { await touch(p, 'touchMove', { id: 1, x: a.x + (b.x - a.x) * i / 8, y: a.y + (b.y - a.y) * i / 8 }); await wait(ms); }
    if (lift) { await touch(p, 'touchEnd'); await calm(p); }
}
async function pinch(p, pause) {
    const a = await at(p, .4, .5), b = await at(p, .6, .5, 2);
    await touch(p, 'touchStart', a); await wait(pause);
    await touch(p, 'touchStart', a, b);
    for (let i = 1; i <= 8; i++) await touch(p, 'touchMove', { ...a, x: a.x - i * 7 }, { ...b, x: b.x + i * 7 });
    await touch(p, 'touchEnd');
}
const paint = (p) => p.evaluate(() => { const d = window.__taller.serialize(); let h = 0, n = 0; for (let i = 0; i < d.hi.length; i++) { h = (h * 31 + d.hi[i]) | 0; if (d.hi[i]) n++; } return { h, n }; });
// how much of the way from one side to the other has paint in it
const covered = (p, from, to) => p.evaluate(([a, b]) => { const t = window.__taller, d = t.serialize(); let n = 0; for (let k = 0; k <= 60; k++) { const x = Math.round((a + (b - a) * k / 60) * (d.w - 1)); let full = false; for (let y = 0; y < d.h && !full; y++) full = d.hi[(y * d.w + x) * 4 + 1] > 40; if (full) n++; } return n / 61; }, [from, to]);
// what many phones do: float textures can be read but not drawn to
const halfFloats = () => { const real = WebGLRenderingContext.prototype.texImage2D, made = new WeakSet(), bind = WebGLRenderingContext.prototype.bindTexture, attach = WebGLRenderingContext.prototype.framebufferTexture2D, check = WebGLRenderingContext.prototype.checkFramebufferStatus; let now = null, on = null; WebGLRenderingContext.prototype.bindTexture = function (k, t) { now = t; return bind.call(this, k, t); }; WebGLRenderingContext.prototype.texImage2D = function (...a) { if (now && a[7] === this.FLOAT) made.add(now); return real.apply(this, a); }; WebGLRenderingContext.prototype.framebufferTexture2D = function (...a) { on = a[3]; return attach.apply(this, a); }; WebGLRenderingContext.prototype.checkFramebufferStatus = function (k) { return on && made.has(on) ? this.FRAMEBUFFER_UNSUPPORTED : check.call(this, k); }; };
const text = (p, id) => p.locator('#' + id).textContent();

const tests = {
    async 'phone: paint, save itself, reload, turn to iron'() {
        const p = await open(phone);
        await finger(p, [.2, .3], [.8, .4]); await finger(p, [.2, .6], [.8, .5]);
        await settled(p);
        const before = await paint(p);
        assert.ok(before.n > 5000, 'there is paint on the linen');
        await stored(p, 2);
        await p.reload(); await ready(p);
        assert.equal(await strokes(p), 2);
        const after = await paint(p);
        assert.ok(Math.abs(after.n - before.n) < before.n * 0.01, 'the same paint came back');
        await p.click('#al-hierro');
        await p.waitForFunction(() => window.__taller.iron && window.__taller.iron.at === 1, null, { timeout: 60000 });
        const grey = await p.evaluate(() => { const c = window.__taller.exportCanvas(null), d = c.getContext('2d').getImageData(4, 4, 1, 1).data; return d[0] + d[1] + d[2]; });
        assert.ok(grey < 250, 'bare linen turned to black plate');
        await p.click('#forja-volver');
        assert.equal(await p.evaluate(() => window.__taller.iron), null);
        assert.deepEqual(p.problems, []);
    },
    async 'computer: paint with the mouse and download a large picture'() {
        const p = await open(desk), a = await at(p, .2, .3), b = await at(p, .8, .6);
        await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(b.x, b.y, { steps: 10 }); await p.mouse.up();
        await calm(p);
        await p.click('#guardar');
        const [file] = await Promise.all([p.waitForEvent('download'), p.click('#firma-no')]);
        const png = fs.readFileSync(await file.path());
        assert.equal(Math.max(png.readUInt32BE(16), png.readUInt32BE(20)), 2400);
        assert.deepEqual(p.problems, []);
    },
    async 'a quick flick is painted to its end'() {
        const p = await open(phone), a = await at(p, .2, .5), b = await at(p, .8, .5);
        await p.evaluate(([from, to]) => {   // down, move and up between two frames
            const c = document.getElementById('gl'), send = (type, q) => c.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: q.x, clientY: q.y, bubbles: true }));
            send('pointerdown', from); send('pointermove', { x: (from.x + to.x) / 2, y: from.y - 40 }); send('pointermove', to); send('pointerup', to);
        }, [a, b]);
        const o = await p.evaluate(() => window.__taller.ops.at(-1).p);
        assert.ok(Math.abs(o.at(-3) - .8) < .01, 'it reaches the end');
        assert.ok(Math.max(...o.filter((_, i) => i % 3 === 1)) > .55, 'it follows the curve and not the chord');
        await settled(p);
        assert.ok(await covered(p, .2, .7) > .9, 'and there is paint all along');
    },
    async 'the bristles follow the finger, also where the graphics chip only draws half floats'() {
        for (const setup of [null, halfFloats]) {
            const p = await open(phone, { setup });
            if (setup) assert.notEqual(await p.evaluate(() => window.FRP_GL.brushType), 5126);
            await finger(p, [.2, .5], [.8, .5]); await settled(p);
            assert.ok(await covered(p, .2, .7) > .9, setup ? 'half floats' : 'floats');
        }
    },
    async 'the film repeats the painting'() {
        const p = await open(phone);
        await finger(p, [.2, .3], [.8, .4], { ms: 1 }); await finger(p, [.8, .6], [.2, .5]); await settled(p);
        const off = await p.evaluate(() => new Promise((done) => {
            const t = window.__taller, was = t.serialize().hi, put = t.putPaint;
            t.putPaint = function (x) { const now = t.serialize().hi; let sum = 0; for (let i = 0; i < was.length; i++) sum += Math.abs(was[i] - now[i]); t.putPaint = put; put.call(t, x); done(sum / was.length); };
            t.replay(4);
        }));
        assert.ok(off < .3, 'mean difference ' + off + ' of 255');
    },
    async 'leaving in the middle of a stroke keeps it'() {
        const p = await open(phone);
        await finger(p, [.2, .3], [.8, .3]);
        await finger(p, [.2, .6], [.7, .6], { lift: false });
        await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });   // the person switches to another app
        await stored(p, 2);
        await p.reload(); await ready(p);
        assert.equal(await strokes(p), 2);
    },
    async 'when the browser cannot keep the painting, it says so'() {
        const p = await open(phone, { setup: () => { IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError'); }; } });
        await finger(p, [.2, .3], [.8, .4]);
        await p.waitForFunction(() => document.getElementById('estado-guardado').dataset.storage === 'unavailable', null, { timeout: 60000 });
        assert.match(await text(p, 'toast'), /no pudo guardar tu cuadro/);
        assert.match(await text(p, 'estado-guardado'), /Descargá un PNG/);
        const box = await p.locator('#toast').boundingBox();
        assert.ok(box.x >= 0 && box.x + box.width <= 390, 'the warning fits the screen');
        assert.deepEqual(p.problems, []);
    },
    async 'a slow device never writes an empty canvas over the saved one'() {
        const p = await open(phone), context = p.context();
        await finger(p, [.2, .3], [.8, .4]); await settled(p); await stored(p, 1); await p.close();
        const slow = () => { const get = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, 'oncomplete'); let first = true; Object.defineProperty(IDBTransaction.prototype, 'oncomplete', { set(f) { const late = first && this.mode === 'readonly'; first = false; get.set.call(this, late ? () => setTimeout(f, 4500) : f); } }); };
        const q = await open(null, { context, setup: slow });
        await q.waitForFunction(() => window.__taller.canReplay(), null, { timeout: 20000 });
        assert.equal(await strokes(q), 1);
    },
    async 'the previous painting can be brought back after a new canvas'() {
        const p = await open(phone);
        await finger(p, [.2, .3], [.8, .4]); await finger(p, [.2, .5], [.8, .5]); await settled(p); await stored(p, 2);
        await p.click('#abrir-mas');
        assert.ok(await p.locator('#volver-anterior').isHidden());
        await p.click('#abrir-nueva'); await p.click('#nueva [data-ground="tela"]');
        await stored(p, 2, 'anterior'); await stored(p, 0);
        await p.reload(); await ready(p);
        assert.equal(await strokes(p), 0);
        await p.click('#abrir-mas'); await Promise.all([p.waitForEvent('load'), p.click('#volver-anterior')]); await ready(p);
        assert.equal(await strokes(p), 2);
    },
    async 'undo goes ten steps back, exactly, and redo survives a zoom'() {
        const p = await open(phone), seen = [];
        for (let i = 0; i < 11; i++) { await finger(p, [.2, .06 + i * .08], [.7, .06 + i * .08], { ms: 5 }); if (i === 0) { await settled(p); seen.push(await paint(p)); } }
        for (let i = 0; i < 10; i++) await p.click('#deshacer');
        assert.equal(await strokes(p), 1);
        await wait(300);
        assert.ok(Math.abs((await paint(p)).n - seen[0].n) < seen[0].n * 0.02);
        await p.click('#rehacer');
        await pinch(p, 40);
        assert.ok(await p.evaluate(() => window.__taller.view.z) > 1.5);
        assert.equal(await strokes(p), 2, 'zooming leaves no mark');
        await p.click('#rehacer');
        assert.equal(await strokes(p), 3);
    },
    async 'two unhurried fingers zoom and do not paint'() {
        const p = await open(phone);
        await pinch(p, 700);
        assert.ok(await p.evaluate(() => window.__taller.view.z) > 1.5);
        assert.equal(await strokes(p), 0);
        await finger(p, [.4, .4], [.6, .5]);
        assert.equal(await strokes(p), 1, 'one finger paints again');
    },
    async 'every colour is in sight on a phone and your own stays'() {
        const p = await open(phone);
        const boxes = await p.locator('.sw:not([hidden])').evaluateAll((all) => all.map((b) => b.getBoundingClientRect().toJSON()));
        assert.equal(boxes.length, 15);
        for (const b of boxes) assert.ok(b.left >= 0 && b.right <= 390 && b.width >= 40 && b.height >= 40, JSON.stringify(b));
        for (const viewport of [{ width: 750, height: 342 }, { width: 820, height: 1106 }, { width: 1280, height: 800 }]) {
            await p.setViewportSize(viewport); await wait(200);
            const hidden = await p.evaluate(() => { const pal = document.getElementById('pal').getBoundingClientRect(); return [...document.querySelectorAll('.sw:not([hidden])')].filter((b) => { const r = b.getBoundingClientRect(); return r.right > pal.right + 7 || r.left < pal.left - 7 || r.right > innerWidth || r.bottom > innerHeight; }).length; });
            assert.equal(hidden, 0, 'at ' + viewport.width);
        }
        await p.setViewportSize(phone.viewport);
        await p.locator('.sw.more input').fill('#7a3fa0');
        const mine = await p.evaluate(() => window.__taller.color);
        await p.locator('.sw').nth(2).click();
        await p.reload(); await ready(p);
        await p.click('#color-propio');
        assert.deepEqual(await p.evaluate(() => window.__taller.color), mine);
    },
    async 'the first minute: one line on how, gone with the first stroke'() {
        const p = await open(phone, { welcome: true });
        await p.click('#empezar'); await wait(300);
        assert.equal(await text(p, 'toast'), 'Un dedo pinta. Dos acercan la tela.');
        await finger(p, [.2, .3], [.8, .4]);
        assert.doesNotMatch(await p.locator('#toast').getAttribute('class'), /\bon\b/);
        assert.equal(await strokes(p), 1);
    },
    async 'changing the language keeps the painting'() {
        const p = await open(desk), a = await at(p, .2, .3), b = await at(p, .8, .6);
        await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(b.x, b.y, { steps: 6 }); await p.mouse.up(); await calm(p);
        for (const [lang, word] of [['en', 'Save'], ['pt', 'Salvar'], ['es', 'Guardar']]) {
            await p.click('#abrir-mas'); await p.click('.idiomas [lang=' + lang + ']');
            assert.equal((await text(p, 'guardar')).trim(), word);
        }
        assert.equal(await strokes(p), 1);
    },
    async 'a lesson link opens the lesson'() {
        const p = await open(phone, { link: '?lesson=mar&lang=en' });
        assert.ok(await p.locator('#clase').isVisible());
        assert.match(await text(p, 'clase-n'), /1\/\d/);
        assert.deepEqual(p.problems, []);
    },
    async 'into iron: thin oil leaves no black and white patches, and white pastel still polishes'() {
        // how much of the picture is bright grey, the colour of polished white
        const polished = (p) => p.evaluate(() => { const t = window.__taller; t.setIron(1); const c = t.exportCanvas(null), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; t.setIron(null); let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.min(d[i], d[i + 1], d[i + 2]) > 120 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) < 36) n++; return n / (d.length / 4) * 100; });
        const set = (p, id, v) => p.evaluate(([i, x]) => { const r = document.getElementById(i); r.value = x; r.dispatchEvent(new Event('input')); }, [id, v]);
        const p = await open(phone);
        await p.getByRole('button', { name: 'Rojo cadmio' }).click(); await set(p, 'r-tam', 60); await set(p, 'r-carga', 0);   // red, wide and almost dry
        await finger(p, [.2, .3], [.8, .35]); await finger(p, [.8, .5], [.2, .6]); await settled(p);
        const red = await polished(p); assert.ok(red < 2, 'red has no white patches: ' + red.toFixed(2) + ' %');
        const q = await open(phone);
        await q.click('[data-tool=pastel]'); await q.getByRole('button', { name: 'Blanco de titanio' }).click(); await finger(q, [.2, .3], [.8, .35]); await settled(q);
        const white = await polished(q); assert.ok(white > .4, 'white pastel is polished: ' + white.toFixed(2) + ' %');
        await p.click('[data-tool=pastel]'); await p.getByRole('button', { name: 'Blanco de titanio' }).click(); await finger(p, [.25, .85], [.75, .88]); await settled(p);
        const both = await polished(p); assert.ok(both < red + white + 1, 'one white touch does not bring the patches back to the red: ' + both.toFixed(2) + ' %'); assert.ok(both > red + .2, 'and it is polished itself');
        assert.deepEqual([...p.problems, ...q.problems], []);
    },
    async 'keyboard only: paint, lift, undo and save'() {
        const p = await open(desk);
        const down = () => p.evaluate(() => window.__taller.painting), key = async (k, n = 1) => { for (let i = 0; i < n; i++) { await p.keyboard.press(k); await wait(16); } };
        assert.ok(await p.locator('#marco').isHidden());
        await key('Tab'); assert.equal(await p.evaluate(() => document.activeElement.id), 'gl'); assert.ok(await p.locator('#marco').isVisible(), 'the canvas shows that it has the focus');
        await key('ArrowLeft', 12); assert.equal(await strokes(p), 0, 'moving does not paint');
        await key('Space'); assert.ok(await down()); assert.match(await text(p, 'toast'), /flechas/);
        await key('ArrowRight', 20); await p.waitForFunction(() => window.__taller.rest > 10);
        const n = await p.evaluate(() => window.__taller.op.p.length); await wait(700); assert.equal(await p.evaluate(() => window.__taller.op.p.length), n, 'a brush at rest pours nothing');
        await key('Space'); assert.ok(!(await down())); assert.equal(await strokes(p), 1); await settled(p);
        assert.ok(await covered(p, .33, .6) > .9, 'there is paint along the way');
        await key('ArrowDown', 6); await key('Space'); await key('ArrowLeft', 6); await key('Escape'); assert.ok(!(await down())); assert.equal(await strokes(p), 2, 'Esc lets go and keeps the stroke');
        await key('Control+z'); assert.equal(await strokes(p), 1);
        await key('2'); await key('Space'); await key('ArrowRight', 5); await key('Space'); assert.equal(await p.evaluate(() => window.__taller.ops.at(-1).t), 'pastel');
        await key('Space'); await key('ArrowUp', 3); await key('Tab'); assert.ok(!(await down()), 'leaving the canvas lifts the brush'); assert.ok(await p.locator('#marco').isHidden()); assert.equal(await strokes(p), 3);
        await stored(p, 3);
        await key('Control+s'); assert.ok(await p.locator('#firma').isVisible()); await p.focus('#firma-no');
        const [file] = await Promise.all([p.waitForEvent('download'), p.keyboard.press('Enter')]); assert.match(file.suggestedFilename(), /\.png$/);
        await p.mouse.move(640, 300); await p.mouse.down(); await p.mouse.move(700, 320, { steps: 4 }); await p.mouse.up(); await calm(p); assert.equal(await strokes(p), 4, 'the mouse paints as before'); assert.ok(await p.locator('#marco').isHidden());
        assert.deepEqual(p.problems, []);
    },
    async 'the film repeats what was painted with the keyboard'() {
        const p = await open(desk); await p.keyboard.press('Tab'); await p.keyboard.press('Space');
        for (let i = 0; i < 12; i++) { await p.keyboard.press('ArrowRight'); await wait(i === 6 ? 600 : 20); }
        await p.keyboard.press('Space'); await settled(p);
        const off = await p.evaluate(() => new Promise((done) => {
            const t = window.__taller, was = t.serialize().hi, put = t.putPaint;
            t.putPaint = function (x) { const now = t.serialize().hi; let sum = 0; for (let i = 0; i < was.length; i++) sum += Math.abs(was[i] - now[i]); t.putPaint = put; put.call(t, x); done(sum / was.length); };
            t.replay(4);
        }));
        assert.ok(off < .3, 'mean difference ' + off + ' of 255');
    },
    async 'the links in the README files open each lesson in its language'() {
        for (const [readme, other] of [['README.md', 'es-UY'], ['README.es.md', 'en-GB']]) {
            const links = [...fs.readFileSync(path.join(__dirname, '..', readme), 'utf8').matchAll(/\| ([^|]+) \| <https:[^?]+(\?lesson=[^>]+)>/g)];
            assert.equal(links.length, 5);
            for (const [, , query] of links) {
                const p = await open({ ...phone, locale: other }, { link: query }), id = new URLSearchParams(query).get('lesson');
                assert.ok(await p.locator('#clase').isVisible(), query); assert.equal(await p.getAttribute('html', 'lang'), new URLSearchParams(query).get('lang'));
                assert.equal(await text(p, 'clase-t'), await p.evaluate((i) => TallerI18n.t(TALLER_LESSONS.find((l) => l.id === i).steps[0].text), id), query);
                await p.context().close();
            }
        }
    },
    async 'the way out without WebGL keeps the language'() {
        for (const [locale, link, lang, label] of [['en-GB', '?lang=es', 'es', 'Seguir en Aula con trazo simple'], ['en-GB', '?lang=pt', 'pt', 'Continuar na Aula com traço simples'], ['es-UY', '?lang=en', 'en', 'Go on in the classroom with the simple brush'], ['pt-BR', '', 'pt', 'Continuar na Aula com traço simples']]) {
            const context = await browser.newContext({ ...phone, locale }), p = await context.newPage();
            await p.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; window.TALLER_CONFIG = { simple: 'aula/index.html?modo=trazo' }; });
            await p.goto(base + link);
            assert.equal(await p.locator('#trazo-alternativo').evaluate((a) => a.href), base + 'aula/index.html?modo=trazo&lang=' + lang); assert.equal(await text(p, 'trazo-alternativo'), label);
            await context.close();
        }
    },
    async 'the menu says which version it is'() {
        const p = await open(phone); await p.click('#abrir-mas');
        assert.equal(await text(p, 'version'), 'Taller ' + JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'))).version); assert.ok(await p.locator('#version').isVisible());
    },
    async 'without WebGL the page explains itself'() {
        const context = await browser.newContext({ locale: 'en-GB', ...phone }), p = await context.newPage();
        await p.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
        await p.goto(base);
        assert.ok(await p.locator('#sinsoporte').isVisible());
        assert.ok(await p.locator('#trazo-alternativo').isHidden(), 'no link unless the site offers one');
    }
};

(async () => {
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    base = 'http://127.0.0.1:' + server.address().port + '/';
    browser = safari ? await webkit.launch() : await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    let failed = 0;
    for (const [name, run] of Object.entries(tests)) {
        if (only && !name.includes(only)) continue;
        const from = Date.now();
        try { await run(); console.log('ok     ' + name + ' (' + ((Date.now() - from) / 1000).toFixed(1) + ' s)'); }
        catch (e) { failed += 1; console.log('NOT OK ' + name + '\n       ' + String(e.stack || e).split('\n').slice(0, 6).join('\n       ')); }
        for (const c of browser.contexts()) await c.close();
    }
    await browser.close(); server.close();
    process.exit(failed ? 1 : 0);
})();
