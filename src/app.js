(function () {
    'use strict';

    var CONFIG = window.TALLER_CONFIG || {};
    var t = TallerI18n.t;
    TallerI18n.apply(document.body);

    /* Pigmentos en el modelo del motor (rojo, azul, amarillo): así se mezclan como pintura real.
       Amarillo y azul dan verde; rojo y amarillo, naranja; rojo y azul, violeta.
       El código es el del Colour Index, el que viene impreso en el pomo. */
    var PALETA = [
        ['Blanco de titanio', 'PW6', [0, 0, 0]],
        ['Amarillo limón', 'PY3', [0, 0, 0.92]],
        ['Amarillo cadmio', 'PY35', [0.3, 0, 1]],
        ['Ocre amarillo', 'PY43', [0.42, 0.22, 0.9]],
        ['Rojo cadmio', 'PR108', [1, 0.05, 0.2]],
        ['Alizarina', 'PR83', [1, 0.42, 0.12]],
        ['Siena tostada', 'PBr7', [0.8, 0.3, 0.8]],
        ['Sombra tostada', 'PBr7', [0.85, 0.65, 0.9]],
        ['Azul ultramar', 'PB29', [0.14, 1, 0]],
        ['Azul cerúleo', 'PB35', [0, 0.72, 0.06]],
        ['Verde viridián', 'PG18', [0, 1, 0.55]],
        ['Verde oliva', 'Mezcla', [0.45, 0.55, 1]],
        ['Negro marfil', 'PBk9', [1, 1, 1]]
    ];

    /* La bienvenida se pinta sola: el mar en dos pasadas húmedas, un sol en espiral, su reflejo en pinceladas
       cortas sobre el agua todavía fresca y la costa. Coordenadas de 0 a 1 sobre la tela; tamaño relativo al lado corto. */
    var DEMO = [
        { pts: [[0.04, 0.47], [0.35, 0.458], [0.66, 0.474], [0.97, 0.461]], color: [0.14, 1, 0], size: 0.095, load: 0.85, dur: 1700, wait: 700 },
        { pts: [[0.96, 0.524], [0.62, 0.535], [0.3, 0.522], [0.03, 0.533]], color: [0, 0.72, 0.06], size: 0.085, load: 0.6, dur: 1500 },
        { spiral: [0.5, 0.22, 0.12, 2.3, 0], color: [0.3, 0, 1], size: 0.055, load: 0.9, dur: 1800 },
        { spiral: [0.5, 0.22, 0.075, 1.8, 1.0], color: [0.8, 0, 1], size: 0.05, load: 0.3, dur: 1000 },
        { pts: [[0.4, 0.455], [0.6, 0.459]], color: [0.45, 0, 1], size: 0.024, load: 0.95, dur: 450 },
        { pts: [[0.435, 0.495], [0.57, 0.498]], color: [0.45, 0, 1], size: 0.022, load: 0.95, dur: 380 },
        { pts: [[0.465, 0.535], [0.54, 0.537]], color: [0.45, 0, 1], size: 0.02, load: 0.95, dur: 300 },
        { pts: [[0.04, 0.634], [0.5, 0.612], [0.97, 0.628]], color: [0.85, 0.65, 0.9], size: 0.055, load: 0.55, dur: 1700 }
    ];

    var $ = function (id) { return document.getElementById(id); };
    var top = document.querySelector('.top'), dock = document.querySelector('.dock'), stage = $('stage');

    function hexToRgb(h) {
        h = h.replace('#', '');
        return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255];
    }
    function cssOf(ryb) {
        var c = Taller.rybToRgb(ryb), t = [0.972, 0.962, 0.938];
        return 'rgb(' + Math.round(c[0] * t[0] * 255) + ',' + Math.round(c[1] * t[1] * 255) + ',' + Math.round(c[2] * t[2] * 255) + ')';
    }

    /* Un toque de pintura recién salida del pomo: borde irregular, brillo húmedo arriba, sombra abajo. */
    function rnd(seed, k) { var x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }
    function f2(p) { return p[0].toFixed(2) + ' ' + p[1].toFixed(2); }
    function dabPath(seed, R) {
        var n = 9, pts = [], stretch = 1 + 0.12 * rnd(seed, 99), rot = rnd(seed, 77) * Math.PI;
        for (var i = 0; i < n; i++) {
            var a = i / n * 2 * Math.PI, r = R * (0.88 + 0.2 * rnd(seed, i));
            var x = Math.cos(a) * r * stretch, y = Math.sin(a) * r;
            pts.push([x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot)]);
        }
        var d = 'M' + f2(pts[0]);
        for (i = 0; i < n; i++) {
            var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
            d += 'C' + f2([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]) + ' ' + f2([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]) + ' ' + f2(p2);
        }
        return d + 'Z';
    }
    function dabSvg(seed, fill) {
        var d = dabPath(seed, 14.5);
        var a = rnd(seed, 5) * 40 - 20;
        return '<path d="' + d + '" transform="translate(1 2.4)" fill="#000" opacity=".42"/>' +
            '<path d="' + d + '" fill="' + fill + '" stroke="rgba(255,255,255,.14)" stroke-width=".7"/>' +
            '<path d="' + d + '" fill="url(#dabLuz)"/>' +
            '<g transform="rotate(' + a.toFixed(1) + ')" fill="none" stroke="#fff" stroke-linecap="round">' +
            '<path d="M-9 -3.5C-6 -8 0 -9.5 5 -7.5" stroke-width="1.6" opacity=".34"/>' +
            '<path d="M-6.5 2C-3 -1.5 2.5 -2 6.5 .5" stroke-width=".9" opacity=".18"/>' +
            '<path d="M-3 7C0 5 3.5 5 6 6.5" stroke-width=".7" opacity=".12"/></g>';
    }

    var toastT = null;
    function toast(msg) {
        var t = $('toast');
        t.textContent = msg;
        t.style.bottom = (dock.offsetHeight + 14) + 'px';
        t.classList.add('on');
        clearTimeout(toastT);
        toastT = setTimeout(function () { t.classList.remove('on'); }, 2400);
    }
    function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } return null; }

    function placeStage() {
        var t = top.offsetHeight, b = dock.offsetHeight;
        stage.style.top = t + 'px';
        stage.style.height = Math.max(80, window.innerHeight - t - b) + 'px';
    }
    placeStage();

    var calco = $('calco'), flota = $('flota'), ring = $('ring'), rect = null;
    var ui = {
        stageRect: function () { placeStage(); var r = stage.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; },
        onLayout: function (r) {
            rect = r;
            calco.style.left = r.left + 'px'; calco.style.top = r.top + 'px';
            calco.style.width = r.width + 'px'; calco.style.height = r.height + 'px';
            flota.style.top = (r.top + 8) + 'px';
        },
        onHistory: function (u, r) { $('deshacer').disabled = !u; $('rehacer').disabled = !r; },
        onStroke: function () { if (flota.classList.contains('big')) flota.classList.remove('big'); }
    };

    var brand = $('brand');
    if (CONFIG.home) brand.href = CONFIG.home;
    if (CONFIG.name) brand.querySelector('.w').textContent = CONFIG.name;
    brand.querySelector('.s').textContent = CONFIG.place || '';

    /* ---------- arranque del motor ---------- */
    var canvas = $('gl');
    wgl = WrappedGL.create(canvas, { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
    if (!wgl || !Taller.setupFormats(wgl)) {
        $('sinsoporte').hidden = false;
        dock.style.display = 'none';
        return;
    }
    var taller = new Taller(canvas, FRP_SHADERS, ui);
    window.__taller = taller;
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { taller.layout(false); });

    /* ---------- paleta ---------- */
    var pal = $('pal'), cur = $('cur'), selected = null;
    function showPigment(name, code, fill) {
        $('pig-name').textContent = name;
        $('pig-code').textContent = code;
        cur.innerHTML = dabSvg(31, fill);
    }
    function choose(btn, ryb, name, code) {
        if (selected) selected.setAttribute('aria-pressed', 'false');
        selected = btn;
        if (btn) btn.setAttribute('aria-pressed', 'true');
        taller.setColor(ryb);
        showPigment(t(name), t(code), cssOf(ryb));
    }
    var NS = 'http://www.w3.org/2000/svg';
    PALETA.forEach(function (p, i) {
        var ryb = p[2];
        var b = document.createElement('button');
        b.className = 'sw';
        b.setAttribute('aria-label', t(p[0]));
        b.title = t(p[0]);
        b.setAttribute('aria-pressed', 'false');
        var svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '-20 -20 40 40');
        svg.setAttribute('aria-hidden', 'true');
        svg.innerHTML = dabSvg(i + 3, cssOf(ryb));
        b.appendChild(svg);
        b.addEventListener('click', function () { choose(b, ryb, p[0], p[1]); });
        pal.appendChild(b);
        if (i === 8) choose(b, ryb, p[0], p[1]);
    });
    var more = document.createElement('div');
    more.className = 'sw more';
    more.title = t('Otro color');
    more.innerHTML = '<svg viewBox="-20 -20 40 40" aria-hidden="true"><path d="' + dabPath(41, 14.5) + '" fill="none" stroke="rgba(226,197,126,.75)" stroke-width="1" stroke-dasharray="2.2 2.4"/><path d="M0 -6v12M-6 0h12" stroke="#E2C57E" stroke-width="1.3" stroke-linecap="round"/></svg><input type="color" aria-label="' + t('Otro color') + '" value="#8a5a9c">';
    pal.appendChild(more);
    more.querySelector('input').addEventListener('input', function (e) {
        var ryb = Taller.rgbToRyb(hexToRgb(e.target.value));
        choose(null, ryb, 'Color propio', 'Mezcla');
    });

    /* ---------- material y deslizadores ---------- */
    var cfg = { oleo: { tam: 26 }, pastel: { tam: 24 }, difuminar: { tam: 30 } };
    var rTam = $('r-tam'), rCarga = $('r-carga'), rFluidez = $('r-fluidez'), rPresion = $('r-presion'), rFuerza = $('r-fuerza');
    function fill(r) { var a = +r.min, b = +r.max; r.style.setProperty('--p', ((r.value - a) / (b - a) * 100).toFixed(1) + '%'); }
    rCarga.value = 0.7; rFluidez.value = 0.8; rPresion.value = 0.6; rFuerza.value = 0.6;
    [rTam, rCarga, rFluidez, rPresion, rFuerza].forEach(function (r) { r.addEventListener('input', function () { fill(r); }); });
    var tool = 'oleo';
    function showTool(t) {
        tool = t;
        document.querySelectorAll('.mat button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.tool === t ? 'true' : 'false'); });
        $('sl-carga').hidden = t !== 'oleo';
        $('sl-fluidez').hidden = t !== 'oleo';
        $('sl-presion').hidden = t !== 'pastel';
        $('sl-fuerza').hidden = t !== 'difuminar';
        rTam.value = cfg[t].tam;
        $('v-tam').textContent = cfg[t].tam;
        [rTam, rCarga, rFluidez, rPresion, rFuerza].forEach(fill);
        taller.setTool(t);
        taller.setSize(cfg[t].tam);
        var off = t === 'difuminar';
        pal.style.opacity = off ? '.3' : '1';
        pal.style.pointerEvents = off ? 'none' : 'auto';
        document.querySelector('.pig').style.opacity = off ? '.3' : '1';
    }
    document.querySelectorAll('.mat button').forEach(function (b) { b.addEventListener('click', function () { showTool(b.dataset.tool); }); });
    var ringT = null;
    function showRing(px) {
        if (!rect) return;
        ring.style.width = ring.style.height = px + 'px';
        ring.style.left = (rect.left + rect.width / 2 - px / 2) + 'px';
        ring.style.top = (rect.top + rect.height / 2 - px / 2) + 'px';
        ring.classList.add('on');
        clearTimeout(ringT);
        ringT = setTimeout(function () { ring.classList.remove('on'); }, 500);
    }
    rTam.addEventListener('input', function () {
        cfg[tool].tam = +rTam.value; $('v-tam').textContent = rTam.value; taller.setSize(+rTam.value);
        showRing(tool === 'oleo' ? rTam.value * 1.15 : +rTam.value);
    });
    rCarga.addEventListener('input', function () { taller.setLoad(+rCarga.value); });
    rFluidez.addEventListener('input', function () { taller.setFluidity(+rFluidez.value); });
    rPresion.addEventListener('input', function () { taller.setPastelPressure(+rPresion.value); });
    rFuerza.addEventListener('input', function () { taller.setSmudge(+rFuerza.value); });
    taller.setLoad(0.7); taller.setFluidity(0.8); taller.setPastelPressure(0.6); taller.setSmudge(0.6);
    showTool('oleo');

    /* ---------- arriba ---------- */
    $('deshacer').addEventListener('click', function () { taller.undo(); });
    $('rehacer').addEventListener('click', function () { taller.redo(); });

    function open(id) { $(id).hidden = false; }
    function close(id) { $(id).hidden = true; }

    $('abrir-nueva').addEventListener('click', function () {
        document.querySelectorAll('#nueva .opt').forEach(function (o) { o.setAttribute('aria-pressed', o.dataset.ground === taller.groundName ? 'true' : 'false'); });
        $('aviso-borrar').hidden = !taller.dirty;
        open('nueva');
    });
    $('cancelar-nueva').addEventListener('click', function () { close('nueva'); });
    document.querySelectorAll('#nueva .opt').forEach(function (o) {
        o.addEventListener('click', function () {
            taller.newCanvas(o.dataset.ground);
            close('nueva');
            if (o.dataset.ground === 'papel') showTool('pastel');
            toast(t(o.dataset.ground === 'papel' ? 'Papel de pastel, listo' : 'Lino, listo'));
        });
    });

    /* ---------- modelos ---------- */
    var grid = $('grid-modelos'), modeloSrc = null;
    function setModelo(src) {
        modeloSrc = src;
        flota.querySelector('img').src = src;
        calco.src = src;
        flota.style.display = 'block';
        calco.style.display = $('calcar').checked ? 'block' : 'none';
    }
    (CONFIG.models || []).forEach(function (m) {
        var b = document.createElement('button');
        b.innerHTML = '<img alt="" loading="lazy" decoding="async">';
        b.querySelector('img').src = m.src;
        b.querySelector('img').alt = m.alt;
        b.addEventListener('click', function () { setModelo(m.src); close('modelos'); toast(t('El modelo queda arriba, a la derecha')); });
        grid.appendChild(b);
    });
    var own = document.createElement('div');
    own.className = 'own';
    own.innerHTML = t('Una foto tuya') + '<input type="file" accept="image/*" aria-label="' + t('Elegir una foto tuya') + '">';
    own.querySelector('input').addEventListener('change', function (e) {
        var f = e.target.files && e.target.files[0];
        if (!f) return;
        setModelo(URL.createObjectURL(f));
        close('modelos');
    });
    grid.appendChild(own);
    $('abrir-modelo').addEventListener('click', function () { open('modelos'); });
    $('cerrar-modelos').addEventListener('click', function () { close('modelos'); });
    $('calcar').addEventListener('change', function () { calco.style.display = (this.checked && modeloSrc) ? 'block' : 'none'; });
    flota.addEventListener('click', function (e) { if (e.target.closest('.x')) return; flota.classList.toggle('big'); });
    $('cerrar-flota').addEventListener('click', function () { flota.style.display = 'none'; calco.style.display = 'none'; modeloSrc = null; });

    /* ---------- guardar ---------- */
    var busy = false;
    function fileName() {
        var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
        return (CONFIG.filePrefix || 'taller') + '-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + '.png';
    }
    function mostrar(blob) {
        $('img-resultado').src = URL.createObjectURL(blob);
        open('resultado');
    }
    function dataUrlBlob(url) {
        var bin = atob(url.split(',')[1]), n = bin.length, u8 = new Uint8Array(n);
        for (var i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
        return new Blob([u8], { type: 'image/png' });
    }
    /* En la web: en el teléfono abre el menú de compartir («Guardar imagen» la manda a Fotos);
       en la computadora se descarga directo. Todo dentro del mismo toque, como pide Safari. */
    function guardarEnWeb(cnv, name) {
        var blob = dataUrlBlob(cnv.toDataURL('image/png'));
        var file = null;
        try { file = new File([blob], name, { type: 'image/png' }); } catch (e) { file = null; }
        var touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        if (file && touch && navigator.canShare && navigator.share) {
            var ok = false;
            try { ok = navigator.canShare({ files: [file] }); } catch (e) { ok = false; }
            if (ok) {
                return navigator.share({ files: [file] }).catch(function (err) {
                    if (err && err.name === 'AbortError') return;
                    mostrar(blob);
                });
            }
        }
        var url = URL.createObjectURL(blob), a = document.createElement('a');
        if (!('download' in a)) { mostrar(blob); return Promise.resolve(); }
        a.href = url; a.download = name; a.rel = 'noopener';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 8000);
        toast(t('Guardada en Descargas'));
        return Promise.resolve();
    }
    $('guardar').addEventListener('click', function () {
        if (busy) return;
        busy = true;
        var done = function () { busy = false; };
        try {
            var cnv = taller.exportCanvas(CONFIG.signature), name = fileName();
            var job = guardarEnWeb(cnv, name);
            Promise.resolve(job).catch(function () { toast(t('No se pudo preparar la imagen')); }).then(done);
        } catch (e) {
            toast(t('No se pudo preparar la imagen'));
            done();
        }
    });
    $('cerrar-resultado').addEventListener('click', function () { close('resultado'); });

    /* ---------- bienvenida: la tela se pinta sola mientras se lee ---------- */
    if (!store('taller-welcome')) {
        open('intro');
        taller.playDemo(DEMO);
    }
    $('empezar').addEventListener('click', function () {
        taller.stopDemo();
        taller.clearAll();
        close('intro');
        store('taller-welcome', '1');
    });

    window.__tallerUI = { DEMO: DEMO, PALETA: PALETA };
    window.addEventListener('resize', placeStage);
}());
