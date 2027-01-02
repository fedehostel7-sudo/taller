(function () {
    'use strict';

    var CONFIG = window.TALLER_CONFIG || {};
    var t = TallerI18n.t;
    TallerI18n.apply(document.body);
    var initialRoute = new URLSearchParams(location.search);
    var canEngrave = !CONFIG.host && !!document.createElement('canvas').getContext('2d');
    if (canEngrave && initialRoute.get('metal') === '1' && !initialRoute.has('lesson') && !initialRoute.has('clase')) {
        window.tallerLoaded();
        document.getElementById('workspace').inert = true;
        document.getElementById('workspace').style.visibility = 'hidden';
        TallerMetal.open(true);
        return;
    }
    ['intro-metal','menu-metal','no-metal'].forEach(function (id) {
        var b = document.getElementById(id);
        if (!canEngrave) b.hidden = true;
        else b.onclick = function () { TallerMetal.open(false); };
    });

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

    var pickDone = null, toastT = null;
    function toast(msg, ms) {
        var t = $('toast');
        t.textContent = msg;
        t.classList.toggle('largo', !!ms);
        t.style.bottom = ((sideDock() ? 0 : dock.offsetHeight) + 14) + 'px';
        t.classList.add('on');
        clearTimeout(toastT);
        toastT = setTimeout(function () { t.classList.remove('on'); }, ms || 2400);
    }
    function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } return null; }

    var clase = $('clase'), rotulo = $('rotulo');
    // Read the mode from the actual toolbar so CSS and canvas bounds agree.
    function sideDock() { return getComputedStyle(dock).getPropertyValue('--side').trim() === '1'; }
    function placeStage() {
        clase.style.top = top.offsetHeight + 'px';
        var side = sideDock();
        var t = top.offsetHeight + (clase.hidden ? 0 : clase.offsetHeight + 4), b = side ? 0 : dock.offsetHeight;
        stage.style.right = side ? dock.offsetWidth + 'px' : '0';
        document.documentElement.style.setProperty('--dockH', b + 'px');
        stage.style.top = t + 'px';
        var foot = rotulo.hidden ? 0 : rotulo.offsetHeight;
        stage.style.height = Math.max(80, window.innerHeight - t - b - foot) + 'px';
        rotulo.style.bottom = b + 'px';
        rotulo.style.right = stage.style.right;
    }
    placeStage();

    /* ---------- la escultura: hierro en una capa, espejos en otra que se actualiza con la pintura ---------- */
    var WORK = CONFIG.work || null, hierro = $('hierro'), espejos = $('espejos'), mini = document.createElement('canvas'), working = false;
    if (WORK) {
        rotulo.querySelector('b').textContent = WORK.title;
        rotulo.querySelector('span').textContent = WORK.author || '';
        if (WORK.link) rotulo.href = WORK.link;
        $('opt-obra').querySelector('b').textContent = WORK.title;
        $('opt-obra').hidden = false;
    }
    var pared = null, forge = null;
    if (CONFIG.room) { pared = new Image(); pared.src = CONFIG.room; pared.onload = function () { if (taller) taller.needsPresent = true; }; }
    // A personal suggestion is never part of a canvas until the author confirms it.
    var sharedDevice = new URLSearchParams(location.search).get('shared') === '1';
    var suggest = !sharedDevice && !CONFIG.host && window.top === window.self;
    var nameKey = 'taller:personal-name:1', proposed = '';
    var autorConfirmado = '';
    function readName() {
        if (!suggest) return '';
        try { return (localStorage.getItem(nameKey) || '').trim().slice(0,40); } catch (e) { return ''; }
    }
    function forgetName() {
        try { localStorage.removeItem(nameKey); return !localStorage.getItem(nameKey); } catch (e) { return false; }
    }
    function nameStatus(msg) { $('nameNote').textContent = t(msg); $('nameNote').hidden = false; }
    $('rememberRow').hidden = !suggest;
    $('autor').value = autorConfirmado;

    /* ---------- la firma: la persona la dibuja con el dedo o la escribe; va sobre la obra, abajo ---------- */
    // There is no safe way to attribute an older, device-wide signature to a specific canvas.
    var firma = blankSignature(), firmada = false, capa = $('firma-capa'), atBoundary = new WeakMap();
    function blankSignature() { return { trazos: [], tinta: '#14110f', lado: 'der' }; }
    function currentSignature() {
        return firmada && hayFirma() ? { name: autorConfirmado, ink: firma } : null;
    }
    function restoreSignature(saved) {
        firmada = !!(saved && typeof saved.name === 'string' && saved.ink && Array.isArray(saved.ink.trazos));
        autorConfirmado = firmada ? saved.name : '';
        firma = firmada ? saved.ink : blankSignature();
        $('autor').value = autorConfirmado;
        showFirma();
    }
    // Undo/redo across a canvas boundary swaps signatures only at that boundary.
    function exchangeSignature(boundary) {
        var next = atBoundary.get(boundary);
        atBoundary.set(boundary, currentSignature());
        restoreSignature(next);
    }
    function hayFirma() { return !!(firma.trazos.length || autorConfirmado); }
    function ink(c, trazos, k, dx, dy, grosor, tinta) {
        c.strokeStyle = c.fillStyle = tinta; c.lineCap = c.lineJoin = 'round';
        trazos.forEach(function (s) {
            if (s.length < 2) { c.beginPath(); c.arc(s[0][0] * k + dx, s[0][1] * k + dy, grosor * 0.7, 0, 7); c.fill(); return; }
            var fino = 1, a = s[0];
            for (var i = 1; i < s.length; i++) {
                var b = s[i], paso = Math.hypot(b[0] - a[0], b[1] - a[1]), m = s[i + 1] ? [(b[0] + s[i + 1][0]) / 2, (b[1] + s[i + 1][1]) / 2] : b;
                var de = i === 1 ? a : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
                fino += (Math.max(0.55, 1.25 - paso * 14) - fino) * 0.35;   // rápido, fino; despacio, cargado
                c.lineWidth = grosor * fino;
                c.beginPath(); c.moveTo(de[0] * k + dx, de[1] * k + dy); c.quadraticCurveTo(b[0] * k + dx, b[1] * k + dy, m[0] * k + dx, m[1] * k + dy); c.stroke();
                a = b;
            }
        });
    }
    function drawFirma(c, w, h) {
        if (!firmada || !hayFirma()) return;
        var lado = Math.min(w, h), mx = w * 0.045, my = h * 0.04, maxW = w * 0.34, maxH = lado * 0.11, der = firma.lado !== 'izq';
        var tinta = taller && taller.iron && (!taller.cut || taller.cut < (der ? .8 : .2)) && firma.tinta === '#14110f' ? '#ddd3c2' : firma.tinta;
        c.save();
        if (firma.trazos.length) {
            var x0 = 9, y0 = 9, x1 = -9, y1 = -9;
            firma.trazos.forEach(function (s) { s.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); });
            var k = Math.min(maxW / Math.max(0.05, x1 - x0), maxH / Math.max(0.05, y1 - y0));
            ink(c, firma.trazos, k, (der ? w - mx - (x1 - x0) * k : mx) - x0 * k, h - my - y1 * k, Math.max(1.2, lado * 0.0052), tinta);
        } else {
            var n = autorConfirmado, px = lado * 0.06;
            c.font = 'italic 400 ' + px + 'px Fraunces, Georgia, serif';
            px *= Math.min(1, w * 0.5 / c.measureText(n).width);
            c.font = 'italic 400 ' + px.toFixed(1) + 'px Fraunces, Georgia, serif';
            c.fillStyle = tinta; c.textBaseline = 'alphabetic'; c.textAlign = der ? 'right' : 'left';
            c.fillText(n, der ? w - mx : mx, h - my);
        }
        c.restore();
    }
    function showFirma() {
        var on = firmada && hayFirma() && !!taller;
        capa.hidden = !on;
        $('firmar').classList.toggle('puesta', on);
        if (!on) return;
        var r = taller.cssRect, st = stage.getBoundingClientRect(), k = Math.min(2, window.devicePixelRatio || 1);
        // de cerca se dibuja solo lo que entra en pantalla
        capa.style.left = st.left + 'px'; capa.style.top = st.top + 'px'; capa.style.width = st.width + 'px'; capa.style.height = st.height + 'px';
        capa.width = Math.round(st.width * k); capa.height = Math.round(st.height * k);
        var c = capa.getContext('2d');
        c.setTransform(k, 0, 0, k, (r.left - st.left) * k, (r.top - st.top) * k);
        drawFirma(c, r.width, r.height);
    }
    function sign(on) {
        if (on) { firmada = true; showFirma(); } else restoreSignature(null);
        saveSoon();
    }
    /* la franja de abajo lleva el nombre de quien pintó */
    function band() {
        var s = CONFIG.signature, n = autorConfirmado;
        return s && firmada && n ? { left: n + ' · ' + s.left, right: s.right } : s;
    }
    /* mientras la tela está vacía, los espejos ven la sala; trazo a trazo, ven la pintura */
    var mira = { x: 0, y: 0 };
    function bare() { return taller.iron ? 0 : Math.max(0, 1 - taller.currentOps().filter(function (o) { return o.p; }).length / 4); }
    if (WORK) window.addEventListener('pointermove', function (e) {
        if (!working || forge || taller.painting) return;
        mira.x = e.clientX / window.innerWidth * 2 - 1; mira.y = e.clientY / window.innerHeight * 2 - 1;
        taller.needsPresent = true;
    });
    function workBox() { var k = hierro.width / window.innerWidth; return { x: rect.left * k, y: rect.top * k, w: rect.width * k, h: rect.height * k }; }
    function drawIron() {
        if (!working || !rect) return;
        var k = Math.min(2, window.devicePixelRatio || 1);
        [hierro, espejos].forEach(function (c) { c.width = Math.round(window.innerWidth * k); c.height = Math.round(window.innerHeight * k); });
        ironLit = litNow();
        TallerWork.iron(hierro.getContext('2d'), WORK, workBox(), ironLit);
        if (taller) taller.needsPresent = true;
    }
    /* sobre la chapa negra el hierro de la escultura se aclara, si no desaparece */
    var ironLit = 0;
    function litNow() { return taller && taller.iron ? Math.round(Math.max(0, Math.min(1, taller.iron.at * 1.6 - 0.5)) * 12) / 12 : 0; }
    function drawMirrors() {
        if (!working || !rect || !taller) return;
        if (litNow() !== ironLit) drawIron();
        if (taller.view.z === 1) {   // de cerca, el espejo sigue reflejando la última vista entera
            var r = taller.paintingRectangle;
            mini.width = 420; mini.height = Math.round(420 * r.height / r.width);
            mini.getContext('2d').drawImage($('gl'), r.left, $('gl').height - r.bottom - r.height, r.width, r.height, 0, 0, mini.width, mini.height);
        }
        if (!mini.height || mini.width !== 420) return;
        TallerWork.mirrors(espejos.getContext('2d'), WORK, workBox(), mini, { x: 0, y: 0, w: mini.width, h: mini.height }, { x: forge ? forge.x : mira.x, y: forge ? -forge.y : mira.y, empty: bare(), photo: pared });
    }
    function showWork(on) {
        if (on === working) return;
        working = on;
        hierro.hidden = espejos.hidden = rotulo.hidden = !on;
        if (taller) taller.layout(false);
    }

    function barra() { var no = !taller || !taller.canReplay(); ['ver-pelicula', 'al-hierro'].forEach(function (id) { $(id).classList.toggle('vacia', no); }); }
    function vacia() { if (taller.canReplay()) return false; toast(t('Primero pintá algo')); return true; }
    /* ---------- pintar sin mouse: con la tela enfocada, flechas, Espacio y Esc ---------- */
    var marco = $('marco'), puntero = $('puntero'), tecla = null;   // tecla: dónde está el pincel, de 0 a 1 desde arriba a la izquierda
    function showKeys() {
        marco.hidden = !tecla || !rect;
        if (marco.hidden) return;
        var px = taller ? Math.max(10, taller.size * (taller.tool === 'oleo' ? 1.15 : 1) * rect.width / (taller.baseWidth / taller.dpr)) : 20, st = stage.getBoundingClientRect();
        var x0 = Math.max(rect.left, st.left), y0 = Math.max(rect.top, st.top), x1 = Math.min(rect.left + rect.width, st.right), y1 = Math.min(rect.top + rect.height, st.bottom);
        marco.style.left = x0 + 'px'; marco.style.top = y0 + 'px'; marco.style.width = (x1 - x0) + 'px'; marco.style.height = (y1 - y0) + 'px';
        // de cerca, el pincel no se sale de lo que se ve
        tecla.u = Math.max((x0 - rect.left) / rect.width, Math.min((x1 - rect.left) / rect.width, tecla.u));
        tecla.v = Math.max((y0 - rect.top) / rect.height, Math.min((y1 - rect.top) / rect.height, tecla.v));
        puntero.style.left = (rect.left + tecla.u * rect.width - x0) + 'px'; puntero.style.top = (rect.top + tecla.v * rect.height - y0) + 'px';
        puntero.style.width = puntero.style.height = px + 'px';
        puntero.classList.toggle('abajo', !!taller && taller.pointerId === 'keys');
    }
    function liftKeys(say) {
        if (!taller || taller.pointerId !== 'keys') return false;
        taller.finishStroke();
        if (say) toast(t('Pincel levantado.'));
        showKeys();
        return true;
    }
    function bindKeys() {
        canvas.addEventListener('focus', function () {
            if (!canvas.matches(':focus-visible')) return;
            tecla = tecla || { u: 0.5, v: 0.5 };
            showKeys();
        });
        canvas.addEventListener('blur', function () { liftKeys(false); tecla = null; showKeys(); });
        canvas.addEventListener('pointerdown', function () { if (tecla && taller.pointerId !== 'keys') { tecla = null; showKeys(); } }, true);
        window.addEventListener('blur', function () { liftKeys(false); });
        canvas.addEventListener('keydown', function (e) {
            var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], q;
            if (e.ctrlKey || e.metaKey || e.altKey || taller.film || forge) return;
            if (e.key === 'Escape') { if (liftKeys(true)) e.stopPropagation(); return; }
            if (!d && e.key !== ' ') return;
            e.preventDefault();
            tecla = tecla || { u: 0.5, v: 0.5 };
            if (d) {
                q = e.shiftKey ? 3 : 14;   // píxeles de pantalla por toque
                tecla.u += d[0] * q / rect.width; tecla.v += d[1] * q / rect.height;
                showKeys();
                taller.keyMove(tecla.u, tecla.v);
            } else if (!e.repeat) {
                if (liftKeys(true)) return;
                showKeys();
                if (taller.picking) { pickDone(taller.colorAt(taller.keyPoint(tecla.u, tecla.v))); return; }
                if (taller.keyDown(tecla.u, tecla.v)) { toast(t('Pincel apoyado. Movelo con las flechas.')); showKeys(); }
            }
        });
    }
    var calco = $('calco'), flota = $('flota'), ring = $('ring'), rect = null;
    var HOST = CONFIG.host || null;
    var endThisLesson = function () {}, restoreStep = function () {}, foldAfterStroke = false, preview = null, stopPreview = function () {};
    var ui = {
        aspect: HOST && HOST.aspect,
        signatureState: currentSignature,
        // The other side of a canvas change belongs to that one boundary.
        // Never infer it from the current name, tool or a different painting.
        boundarySignature: function (change) { return atBoundary.get(change) || null; },
        loadBoundary: function (change) {
            if (change.t === 'tela') {
                atBoundary.set(change, change.opposite || null);
                delete change.opposite;
            }
        },
        exchangeSignature: exchangeSignature,
        stageRect: function () { placeStage(); var r = stage.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; },
        onLayout: function (r) {
            rect = r;
            calco.style.left = r.left + 'px'; calco.style.top = r.top + 'px';
            calco.style.width = r.width + 'px'; calco.style.height = r.height + 'px';
            flota.style.top = (r.top + 8) + 'px';
            drawIron();
            showFirma();
            showKeys();
        },
        onGround: function (g) { showWork(!!(g.work && WORK)); },
        onHistory: function (u, r) { $('deshacer').disabled = !u; $('rehacer').disabled = !r; barra(); },
        onStroke: function () {
            if (lesson && $('leer-paso').offsetWidth && $('leer-paso').getAttribute('aria-expanded') === 'true') {
                $('leer-paso').setAttribute('aria-expanded', 'false');
                foldAfterStroke = true; // do not move the canvas under the finger
            }
            if (hinting) { hinting = false; store('taller-pista', '1'); $('toast').classList.remove('on'); } if (flota.classList.contains('big')) flota.classList.remove('big'); },
        onChange: function () {
            if (lesson) {
                // Undoing a stroke can cross a step. Undoing the new canvas
                // returns to an unrelated painting and must dismiss this lesson.
                if (taller.ops[lesson.begin]?.t !== 'tela') endThisLesson();
                else lesson.from = Math.min(lesson.from, taller.ops.length);
            }
            if (foldAfterStroke && !taller.painting) { foldAfterStroke = false; taller.layout(false); }
            saveSoon(); barra();
        },
        onZoom: function (z) {
            $('lupa').hidden = z === 1;
            $('lupa-z').textContent = z.toFixed(1).replace('.', TallerI18n.lang === 'en' ? '.' : ',') + '×';
        },
        onPick: function (ryb) { pickDone(ryb); },
        onLost: function () {
            clearTimeout(saveT); saveT = null;
            if (HOST) { HOST.lost(); return; }
            var back = function () {
                if (document.hidden) return;
                document.removeEventListener('visibilitychange', back);
                var n = 0;
                try { n = +sessionStorage.getItem('taller-vuelta') || 0; sessionStorage.setItem('taller-vuelta', n + 1); } catch (e) { n = 9; }
                if (n < 3) location.reload(); else { $('sinsoporte').hidden = false; }
            };
            document.addEventListener('visibilitychange', back);
            setTimeout(back, 600);
        },
        onFilmTap: function () { if (!clase.hidden) taller.stopFilm(); },
        onFrame: function () { drawMirrors(); if (filming) filming.frame(); }
    };

    var brand = $('brand');
    if (CONFIG.home) brand.href = CONFIG.home; else brand.removeAttribute('href');
    brand.classList.toggle('solo', !CONFIG.home);
    if (CONFIG.name) brand.querySelector('.w').textContent = CONFIG.name;
    brand.querySelector('.s').textContent = CONFIG.place || '';

    /* ---------- arranque del motor ---------- */
    var canvas = $('gl');
    if (CONFIG.simple) {
        var otra = CONFIG.simple;
        try { otra = new URL(CONFIG.simple, document.baseURI); otra.searchParams.set('lang', TallerI18n.lang); if (sharedDevice) otra.searchParams.set('shared', '1'); otra = otra.href; } catch (e) { otra = CONFIG.simple; }   // llega en el mismo idioma
        $('trazo-alternativo').href = otra; $('trazo-alternativo').hidden = false;
    }
    wgl = WrappedGL.create(canvas, { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
    if (!wgl || !Taller.setupFormats(wgl)) {
        window.tallerLoaded();
        if (HOST) { HOST.unsupported(); return; }
        $('sinsoporte').hidden = false;
        dock.style.display = 'none';
        document.querySelectorAll('.top,#gl').forEach(function (e) { e.inert = true; });
        var query=new URLSearchParams(location.search);
        var inkLesson=TALLER_LESSONS.find(function (l) { return l.id===(query.get('lesson') || query.get('clase')); });
        if (CONFIG.simple) $('trazo-alternativo').focus({ preventScroll: true });
        if (inkLesson || !CONFIG.simple) offerPaper(inkLesson);
        return;
    }

    /* ---------- la tela queda guardada en este aparato y vuelve al abrir ---------- */
    /* La base queda abierta: cuando la página se está yendo no hay tiempo de abrirla de nuevo. */
    var DB = {
        db: null,
        open: function () {
            return new Promise(function (ok, no) {
                var q = indexedDB.open('taller', 1);
                q.onupgradeneeded = function () { q.result.createObjectStore('tela'); };
                q.onsuccess = function () {
                    DB.db = q.result;
                    DB.db.onclose = DB.db.onversionchange = function () { try { this.close(); } catch (e) { /* ya estaba */ } DB.db = null; };
                    ok(DB.db);
                };
                q.onerror = q.onblocked = function () { no(q.error); };
            });
        },
        ask: function (db, mode, fn) {
            return new Promise(function (ok, no) {
                var tx = db.transaction('tela', mode), q = fn(tx.objectStore('tela'));
                tx.oncomplete = function () { ok(q && q.result); };
                tx.onerror = tx.onabort = function () { no(tx.error); };
                if (mode === 'readwrite' && tx.commit) tx.commit();
            });
        },
        run: function (mode, fn) {
            // iOS corta la conexión cuando la página estuvo atrás: se abre otra y se prueba una vez más
            if (!DB.db) return DB.open().then(function (db) { return DB.ask(db, mode, fn); });
            return DB.ask(DB.db, mode, fn).catch(function () { DB.db = null; return DB.open().then(function (db) { return DB.ask(db, mode, fn); }); });
        },
        load: function (key) { return DB.run('readonly', function (st) { return st.get(key || 'actual'); }); },
        save: function (d, key) { return DB.run('readwrite', function (st) { if (!leaving || key === 'anterior') return st.put(d, key || 'actual'); }); },
        swap: function (now, before) { return DB.run('readwrite', function (st) { if (before) st.put(before, 'anterior'); else st.delete('anterior'); return st.put(now, 'actual'); }); }
    };
    var taller = null, saveT = null, filming = null, lesson = null;
    var storageWarningShown = false;
    function storageNotice(ok) {
        if (HOST) return;
        if (sharedDevice) {
            $('estado-guardado').textContent = t('Aparato compartido. Descargá antes de cerrar. Recargá entre turnos.');
            $('estado-guardado').dataset.storage = 'shared';
            return;
        }
        var msg = ok ? 'El navegador puede recordar tu cuadro si permite guardar datos. Descargá un PNG antes de cerrar. Tus fotos y pinturas no se suben.' : 'Este navegador no pudo guardar tu cuadro. Descargá un PNG antes de salir.';
        var where = $('estado-guardado');
        where.textContent = t(msg);
        where.dataset.storage = ok ? 'available' : 'unavailable';
        if (ok) storageWarningShown = false;
        else if (!storageWarningShown && taller && taller.canReplay()) {
            toast(t(msg), 8000);
            storageWarningShown = true;
        }
    }
    /* Nada se guarda hasta saber qué había: un teléfono lento no puede pisar el cuadro de ayer con una tela vacía. */
    var known = false, leaving = false, job = null, dirtySince = 0, kept = false;
    function put(copy) {
        if (leaving) return;
        // una lectura vacía de un cuadro pintado es una falla del aparato: no se guarda encima del bueno
        if (wgl.gl.isContextLost() || (copy.ops.some(function (o) { return o.p; }) && taller.canReplay() && !copy.hi.some(Boolean) && !copy.lo.some(Boolean))) { storageNotice(false); return; }
        var slow = setTimeout(function () { storageNotice(false); }, 8000);   // hay navegadores que no contestan ni sí ni no
        DB.save(copy).then(function () {
            clearTimeout(slow);
            storageNotice(true);
            // que el navegador no borre el cuadro para hacer lugar; Firefox lo preguntaría con un cartel
            if (!kept && navigator.storage && navigator.storage.persist && !/firefox/i.test(navigator.userAgent)) { kept = true; navigator.storage.persist().catch(function () { /* queda como estaba */ }); }
        }, function () { clearTimeout(slow); storageNotice(false); });
    }
    function saveNow(whole) {
        clearTimeout(saveT); saveT = null;
        if (sharedDevice || !taller || leaving || taller.lost || wgl.gl.isContextLost()) return;
        if (!known || preview || taller.film || taller.painting) return saveSoon();
        if (HOST) { dirtySince = 0; HOST.changed(taller.canReplay() || taller.canRedo() || (taller.canUndo() && taller.ops.some(function (o) { return !!o.p; }))); return; }
        try {
            if (job) job.drop();
            var mine = job = taller.copyJob(), since = performance.now();
            dirtySince = 0;
            if (whole === true) { job = null; put(mine.rest()); return; }
            // de a franjas y sin apuro: mientras la mano pinta, espera; si no para nunca, sigue igual
            wgl.gl.flush();
            requestAnimationFrame(function slice() {
                if (job !== mine || leaving) return;
                if (taller.lost || wgl.gl.isContextLost()) { job = null; return; }
                try {
                    var copy = null, from = performance.now();
                    if (!taller.painting || from - since > 6000) do copy = mine.step(); while (!copy && performance.now() - from < 5);
                    if (copy) { job = null; put(copy); } else requestAnimationFrame(slice);
                } catch (e) { job = null; storageNotice(false); }
            });
        } catch (e) { job = null; storageNotice(false); }
    }
    /* Se guarda cuando la mano descansa y, si no descansa, igual cada cinco segundos. */
    function saveSoon() {
        var now = performance.now();
        if (!dirtySince) dirtySince = now;
        clearTimeout(saveT);
        saveT = setTimeout(saveNow, now - dirtySince > 5000 ? 60 : 900);
    }
    function goodbye() {
        if (!taller || leaving || taller.lost) return;
        if (clase.classList.contains('viendo')) stopPreview();
        if (taller.painting && !taller.film) taller.finishStroke();
        if (saveT) saveNow(true);
        else if (job) { var j = job; job = null; try { put(j.rest()); } catch (e) { storageNotice(false); } }
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) goodbye(); });
    window.addEventListener('pagehide', goodbye);

    /* El cuadro que estaba antes de una tela nueva no se pierde al cerrar: queda uno, y se vuelve desde el menú. */
    function showPrevious() { $('volver-anterior').hidden = false; }
    function keepPrevious() {
        if (sharedDevice || HOST || !taller.canReplay()) return;
        try { DB.save(taller.serialize(), 'anterior').then(showPrevious, function () { storageNotice(false); }); } catch (e) { storageNotice(false); }
    }
    $('volver-anterior').addEventListener('click', function () {
        if (sharedDevice || !taller || leaving || taller.film) return;
        // Discard the incomplete GPU read before exchanging slots. Never let
        // its next frame overwrite the canvas that the transaction restores.
        leaving = true;
        clearTimeout(saveT); saveT = null;
        if (job) { job.drop(); job = null; }
        function resume() { leaving = false; saveSoon(); }
        DB.load('anterior').then(function (old) {
            if (!old) { $('volver-anterior').hidden = true; resume(); return; }
            return DB.swap(old, taller.canReplay() ? taller.serialize() : null).then(function () { location.reload(); });
        }).catch(function () { resume(); storageNotice(false); });
    });

    var first = new Promise(function (ok) {
        var gaveUp = false;
        function none() { known = true; storageNotice(false); ok(null); }
        if (HOST && HOST.initial) {
            known = true;
            HOST.initial().then(function (state) {
                return state ? Taller.fromClass(state) : null;
            }).then(ok, function () { ok(null); });
            return;
        }
        if (HOST || sharedDevice) { none(); return; }
        setTimeout(function () { gaveUp = true; ok(null); }, 2500);
        setTimeout(function () { known = true; }, 20000);
        try {
            DB.load().then(function (saved) {
                if (gaveUp && saved) late(saved);
                known = true;
                ok(saved);
            }, none);
            DB.load('anterior').then(function (old) { if (old) showPrevious(); }, function () { /* sin cuadro anterior */ });
        } catch (e) { none(); }
    });
    /* El cuadro guardado llegó cuando la tela ya estaba abierta. */
    function late(saved) {
        if (taller && !lesson && !taller.canReplay() && !taller.film && !taller.painting && taller.restore(saved)) {
            if (saved.gs) taller.groundScale = saved.gs;
            showWork(!!(taller.ground.work && WORK)); restoreSignature(saved.signature); barra(); restoreStep(saved.lesson);
            toast(t('Tu cuadro, donde lo dejaste'));
            return;
        }
        DB.save(saved, 'anterior').then(function () { showPrevious(); toast(t('Tu cuadro anterior está en el Menú'), 6000); }, function () { storageNotice(false); });
    }
    /* Cómo se usa, una sola vez y sin decir qué pintar. Se va con la primera pincelada. */
    var hinting = false;
    function hint() {
        if (store('taller-pista') || taller.canReplay()) return;
        hinting = true;
        toast(t(window.matchMedia && window.matchMedia('(pointer: coarse)').matches ? 'Un dedo pinta. Dos acercan la tela.' : 'Pintá con el mouse. La rueda acerca la tela.'), 9000);
    }
    first.then(async function (saved) {
        try { taller = new Taller(canvas, FRP_SHADERS, ui, saved || null); } catch (e) {
            if (!saved) throw e;
            taller = new Taller(canvas, FRP_SHADERS, ui, null);
        }
        // restore() uses the saved operations only when the image was accepted.
        var restored = saved && taller.ops === saved.ops;
        if (HOST && saved && saved.session && restored) {
            try {
                await taller.reopenHistory(saved.session);
                HOST.recovered = true;
                HOST.brush = saved.session.brush;
            } catch (err) { HOST.recovered = false; }
        }
        window.tallerLoaded();
        restoreSignature(restored && saved.signature);
        start(!!(restored && taller.canReplay()), restored && saved.lesson);
    });

    function start(returning, previousLesson) {
    window.__taller = taller;
    // Present again after the compositor has attached the formerly hidden WebGL
    // layer, or resized it on rotation. Reuse the texture without a new stroke or save.
    function presentVisible() {
        if (document.hidden) return;
        requestAnimationFrame(function () {
            taller.needsPresent = true;
            requestAnimationFrame(function () { taller.needsPresent = true; });
        });
    }
    presentVisible();
    document.addEventListener('visibilitychange', presentVisible);
    window.addEventListener('pageshow', presentVisible);
    window.addEventListener('resize', presentVisible);
    bindKeys();
    showWork(!!(taller.ground.work && WORK));
    showFirma();
    barra();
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
    /* gotero: un toque en la tela o en la foto y el pincel toma ese color */
    var gota = $('gotero');
    function picking(on) {
        taller.picking = on;
        gota.setAttribute('aria-pressed', on ? 'true' : 'false');
        document.body.classList.toggle('gotero', on);
        if (on) toast(t(modeloSrc ? 'Tocá un color de la tela o de la foto' : 'Tocá un color de la tela'));
    }
    pickDone = function (ryb) {
        picking(false);
        if (!ryb) return;
        chooseOwn(ryb);
        if (tool === 'difuminar') showTool('oleo');
        if (lesson) saveSoon();
    };
    pal.appendChild(gota);
    gota.addEventListener('click', function () { picking(!taller.picking); });
    var swatches = [];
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
        swatches.push(b);
        if (i === 8) choose(b, ryb, p[0], p[1]);
    });
    var more = document.createElement('div');
    more.className = 'sw more';
    more.title = t('Otro color');
    more.innerHTML = '<svg viewBox="-20 -20 40 40" aria-hidden="true"><path d="' + dabPath(41, 14.5) + '" fill="none" stroke="rgba(226,197,126,.75)" stroke-width="1" stroke-dasharray="2.2 2.4"/><path d="M0 -6v12M-6 0h12" stroke="#E2C57E" stroke-width="1.3" stroke-linecap="round"/></svg><input type="color" aria-label="' + t('Otro color') + '" value="#8a5a9c">';
    pal.appendChild(more);
    more.querySelector('input').addEventListener('input', function (e) {
        chooseOwn(Taller.rgbToRyb(hexToRgb(e.target.value)));
    });
    /* el último color propio queda en la paleta, también en la próxima visita */
    var mine = document.createElement('button'), mineRyb = null;
    mine.className = 'sw';
    mine.id = 'color-propio';
    mine.hidden = true;
    mine.setAttribute('aria-pressed', 'false');
    mine.setAttribute('aria-label', t('Color propio'));
    mine.addEventListener('click', function () { choose(mine, mineRyb, 'Color propio', 'Mezcla'); });
    pal.appendChild(mine);
    function ownColour(ryb) {
        mineRyb = ryb;
        mine.innerHTML = '<svg viewBox="-20 -20 40 40" aria-hidden="true">' + dabSvg(47, cssOf(ryb)) + '</svg>';
        mine.hidden = false;
    }
    function chooseOwn(ryb) {
        ownColour(ryb);
        store('taller-color', JSON.stringify(ryb));
        choose(mine, ryb, 'Color propio', 'Mezcla');
    }
    try {
        var was = JSON.parse(store('taller-color') || 'null');
        if (Array.isArray(was) && was.length === 3 && was.every(function (v) { return v >= 0 && v <= 1; })) ownColour(was);
    } catch (e) { /* sin color guardado */ }

    /* ---------- material y deslizadores ---------- */
    function setRange(r, v) { r.value = v; r.dispatchEvent(new Event('input')); }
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
        cfg[tool].tam = +rTam.value; $('v-tam').textContent = rTam.value; taller.setSize(+rTam.value); showKeys();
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

    /* ventanas: el foco entra, el resto de la página queda quieto y Escape cierra */
    var opener = null, behind = document.querySelectorAll('.top,.dock,#clase,#gl,#flota,#lupa');
    function open(id) {
        var m = $(id);
        if (!document.querySelector('.modal:not([hidden])')) opener = document.activeElement;
        document.querySelectorAll('.modal').forEach(function (o) { o.hidden = o !== m; });
        behind.forEach(function (e) { e.inert = true; });
        picking(false);
        $('toast').classList.remove('on');
        // Enter at the heading on a signing sheet. The erase button may be
        // hidden, and focusing the name would open a keyboard over the pad.
        var f = id === 'firma' ? ($('h-firma').getClientRects().length ? $('h-firma') : m) : Array.from(m.querySelectorAll('button,input,video')).find(function (e) {
            return !e.disabled && e.getClientRects().length;
        });
        if (f) f.focus({ preventScroll: true });
    }
    function close(id) {
        if (id === 'firma') { proposed = ''; $('rememberName').checked = false; $('autor').value = ''; trazo = null; draft = null; }
        $(id).hidden = true;
        if (document.querySelector('.modal:not([hidden])')) return;
        behind.forEach(function (e) { e.inert = false; });
        if (opener && opener.focus) opener.focus({ preventScroll: true });
        opener = null;
    }

    /* ---------- más: clases, película, tela nueva, idioma ---------- */
    $('abrir-mas').addEventListener('click', function () {
        open('mas');
    });
    $('cerrar-mas').addEventListener('click', function () { close('mas'); });
    document.querySelectorAll('.idiomas button').forEach(function (b) {
        b.setAttribute('aria-pressed', b.lang === TallerI18n.lang ? 'true' : 'false');
        b.addEventListener('click', function () {
            // Keep the live canvas, its undo stack and the lesson cursor.
            // Reloading ?lesson= here would save a fresh, empty canvas.
            store('taller-lang', b.lang);
            TallerI18n.change(b.lang, document.body);
            b.parentElement.querySelectorAll('button').forEach(function (item) {
                item.setAttribute('aria-pressed', String(item.lang === b.lang));
            });
            if (lesson) {
                $('clase-n').textContent = t('Paso') + ' ' + (lesson.i + 1) + '/' + lesson.L.steps.length;
                $('clase-t').textContent = t(lesson.L.steps[lesson.i].text);
                stepButton();
            }
            try {
                var u = new URL(location.href);
                u.searchParams.set('lang', b.lang);
                u.searchParams.delete('lesson');
                u.searchParams.delete('clase');
                history.replaceState(history.state, '', u.href);
            } catch (ignore) { /* Local previews may disallow URL changes. */ }
            close('mas');
            placeStage();
            taller.layout(false);
            if (lesson || taller.canReplay()) saveSoon();
        });
    });

    $('abrir-nueva').addEventListener('click', function () {
        document.querySelectorAll('#nueva .opt').forEach(function (o) { o.setAttribute('aria-pressed', o.dataset.ground === taller.groundName ? 'true' : 'false'); });
        $('aviso-borrar').hidden = !taller.dirty;
        open('nueva');
    });
    $('cancelar-nueva').addEventListener('click', function () { close('nueva'); });
    document.querySelectorAll('#nueva .opt').forEach(function (o) {
        o.addEventListener('click', function () {
            keepPrevious();
            if (lesson) endLesson();
            taller.newCanvas(o.dataset.ground);
            sinFirma = false;
            close('nueva');
            showTool(o.dataset.ground === 'papel' ? 'pastel' : 'oleo');
            saveSoon();
            if (o.dataset.ground !== 'obra') toast(t(o.dataset.ground === 'papel' ? 'Papel de pastel, listo' : 'Lino, listo'));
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
    /* el color de un punto de la foto, tal como se la ve en el recuadro */
    function photoColor(e) {
        var im = flota.querySelector('img'), b = im.getBoundingClientRect(), k = document.createElement('canvas'), x;
        k.width = k.height = 1; x = k.getContext('2d');
        var u = (e.clientX - b.left) / b.width, v = (e.clientY - b.top) / b.height, n = Math.max(1, im.naturalWidth / 60);
        x.drawImage(im, Math.min(im.naturalWidth - n, u * im.naturalWidth), Math.min(im.naturalHeight - n, v * im.naturalHeight), n, n, 0, 0, 1, 1);
        var d = x.getImageData(0, 0, 1, 1).data;
        return Taller.rgbToRyb([d[0] / 255, d[1] / 255, d[2] / 255]);
    }
    flota.addEventListener('click', function (e) { if (e.target.closest('.x')) return; if (taller.picking) { try { pickDone(photoColor(e)); } catch (err) { picking(false); } return; } flota.classList.toggle('big'); });
    $('cerrar-flota').addEventListener('click', function () { flota.style.display = 'none'; calco.style.display = 'none'; modeloSrc = null; });

    /* ---------- guardar ---------- */
    var busy = false;
    function fileName(ext) {
        var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
        return (CONFIG.filePrefix || 'taller') + '-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + '.' + (ext || 'png');
    }
    function mostrar(blob, name) {
        if (/^video/.test(blob.type)) { bajar(blob, name); return; }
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
    function guardarEnWeb(blob, name) {
        var file = null;
        try { file = new File([blob], name, { type: blob.type.split(';')[0] }); } catch (e) { file = null; }
        var touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        if (file && touch && navigator.canShare && navigator.share) {
            var ok = false;
            try { ok = navigator.canShare({ files: [file] }); } catch (e) { ok = false; }
            if (ok) {
                return navigator.share({ files: [file] }).catch(function (err) {
                    if (err && err.name === 'AbortError') return;
                    mostrar(blob, name);
                });
            }
        }
        if (!('download' in document.createElement('a'))) { mostrar(blob, name); return Promise.resolve(); }
        bajar(blob, name);
        return Promise.resolve();
    }
    function bajar(blob, name) {
        var url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = name; a.rel = 'noopener';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 8000);
        toast(t('Guardada en Descargas'));
    }
    var sinFirma = false, alFirmar = null;
    $('guardar').addEventListener('click', function () {
        if (busy || taller.film) return;
        if (!firmada && !sinFirma && !forge && taller.canReplay()) { openFirma(true); return; }
        busy = true;
        var done = function () { busy = false; };
        try {
            var cnv = taller.exportCanvas(band(), function (c, w, h) {
                if (!working) { drawFirma(c, w, h); return; }
                var from = document.createElement('canvas'), all = { x: 0, y: 0, w: w, h: h };
                from.width = w; from.height = h; from.getContext('2d').drawImage(c.canvas, 0, 0);
                TallerWork.draw(c, WORK, all, from, all, litNow());
                drawFirma(c, w, h);
            }), name = fileName();
            var job = guardarEnWeb(dataUrlBlob(cnv.toDataURL('image/png')), name);
            Promise.resolve(job).catch(function () { toast(t('No se pudo preparar la imagen')); }).then(done);
        } catch (e) {
            toast(t('No se pudo preparar la imagen'));
            done();
        }
    });
    /* ---------- firmar ---------- */
    var pad = $('firma-pad'), draft = null, trazo = null;
    function paintPad() {
        var r = pad.getBoundingClientRect(), k = Math.min(2, window.devicePixelRatio || 1), c = pad.getContext('2d'), n = $('autor').value.trim();
        pad.width = Math.round(r.width * k); pad.height = Math.round(r.height * k);
        ink(c, draft.trazos, pad.width, 0, 0, 2.6 * k, draft.tinta);
        if (!draft.trazos.length && n) {
            var px = 44 * k;
            c.font = 'italic 400 ' + px + 'px Fraunces, Georgia, serif'; px *= Math.min(1, pad.width * 0.84 / c.measureText(n).width);
            c.font = 'italic 400 ' + px + 'px Fraunces, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = draft.tinta;
            c.fillText(n, pad.width / 2, pad.height / 2);
        }
        var clara = draft.tinta === '#f4efe4' || draft.tinta === '#c4a24a';
        pad.parentNode.classList.toggle('oscuro', clara);
        $('firma-hint').hidden = !!(draft.trazos.length || n);
        $('firma-borrar').hidden = !draft.trazos.length;
        $('firma-ok').disabled = !draft.trazos.length && !n;
        $('firma-ok').style.opacity = $('firma-ok').disabled ? '.4' : '1';
        document.querySelectorAll('[data-tinta]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.tinta === draft.tinta ? 'true' : 'false'); });
        $('firma-lado-t').textContent = t(draft.lado === 'izq' ? 'A la izquierda' : 'A la derecha');
    }
    document.querySelectorAll('[data-tinta]').forEach(function (b) { b.style.background = b.dataset.tinta; b.addEventListener('click', function () { draft.tinta = b.dataset.tinta; paintPad(); }); });
    $('rememberName').onchange = function () {
        if (!suggest || this.checked) return;
        if (!firmada && $('autor').value === proposed) $('autor').value = '';
        proposed = '';
        if (draft) paintPad();
        if (forgetName()) nameStatus('Tu nombre se borró de las sugerencias.');
        else nameStatus('No se pudo borrar el nombre. Para compartir usá el modo de aula.');
    };
    function expireSuggestion() {
        if (proposed && readName() !== proposed) {
            if (!firmada && $('autor').value === proposed) $('autor').value = '';
            $('rememberName').checked = false;
            proposed = '';
            if (draft) paintPad();
        }
    }
    window.addEventListener('storage', expireSuggestion);
    window.addEventListener('pageshow', expireSuggestion);
    document.addEventListener('visibilitychange', expireSuggestion);
    function openFirma(paraGuardar) {
        proposed = readName();
        $('autor').value = firmada ? autorConfirmado : proposed;
        $('rememberName').checked = !!proposed && (!firmada || autorConfirmado === proposed);
        $('nameNote').hidden = true;
        alFirmar = paraGuardar;
        draft = { trazos: firma.trazos.slice(), tinta: firma.tinta, lado: firma.lado };
        $('firma-ok').textContent = t(paraGuardar ? 'Firmar y guardar' : 'Firmar');
        $('firma-no').textContent = t(paraGuardar ? 'Guardar sin firma' : firmada ? 'Sacar la firma' : 'Seguir pintando');
        open('firma');
        paintPad();
    }
    $('firmar').addEventListener('click', function () { openFirma(false); });
    function padPoint(e) { var r = pad.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width]; }
    pad.addEventListener('pointerdown', function (e) { e.preventDefault(); document.activeElement.blur(); try { pad.setPointerCapture(e.pointerId); } catch (err) { /* sigue igual */ } trazo = [padPoint(e)]; draft.trazos.push(trazo); paintPad(); });
    pad.addEventListener('pointermove', function (e) {
        if (!trazo) return;
        (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (q) {
            var p = padPoint(q), l = trazo[trazo.length - 1];
            if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.004) trazo.push(p.map(function (v) { return Math.round(v * 1e4) / 1e4; }));
        });
        paintPad();
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { pad.addEventListener(n, function () { trazo = null; }); });
    $('autor').addEventListener('input', function () { if (draft) paintPad(); });
    $('firma-borrar').addEventListener('click', function () { draft.trazos = []; paintPad(); });
    $('firma-lado').addEventListener('click', function () { draft.lado = draft.lado === 'izq' ? 'der' : 'izq'; paintPad(); });
    $('firma-ok').addEventListener('click', function () {
        autorConfirmado = $('autor').value.trim();
        var failedName = false;
        if (suggest && $('rememberName').checked && autorConfirmado) {
            try { localStorage.setItem(nameKey,autorConfirmado); failedName = readName() !== autorConfirmado; }
            catch (e) { failedName = true; }
        }
        firma = draft;
        sign(true);
        close('firma');
        if (alFirmar) $('guardar').click(); else toast(t('Firmada'));
        if (failedName) toast(t('No se pudo recordar el nombre. La firma es de esta tela.'), 6000);
    });
    $('firma-no').addEventListener('click', function () {
        close('firma');
        if (alFirmar) { sinFirma = true; $('guardar').click(); } else if (firmada) sign(false);
    });

    $('cerrar-resultado').addEventListener('click', function () { close('resultado'); });

    /* ---------- la película: el cuadro se vuelve a pintar solo y queda en un video ---------- */
    var clip = null;
    function videoType() {
        if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return '';
        return ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].filter(function (m) { return MediaRecorder.isTypeSupported(m); })[0] || '';
    }
    function Camera(type) {
        var c = taller.cssRect, k = Math.min(taller.dpr, 1080 / Math.max(c.width, c.height)), even = function (n) { return Math.max(2, Math.round(n / 2) * 2); };
        var out = document.createElement('canvas'), x, rec, parts = [], self = this, sig = band(), ph, bh;
        out.width = even(c.width * Math.max(1, k)); ph = even(c.height * Math.max(1, k));
        bh = sig ? even(Taller.bandHeight(out.width)) : 0;
        out.height = ph + bh;
        x = out.getContext('2d', { alpha: false });
        rec = new MediaRecorder(out.captureStream(30), { mimeType: type, videoBitsPerSecond: 7e6 });
        rec.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); };
        this.frame = function () {
            var r = taller.paintingRectangle;
            x.drawImage(canvas, r.left, canvas.height - r.bottom - r.height, r.width, r.height, 0, 0, out.width, ph);
            if (working) TallerWork.draw(x, WORK, { x: 0, y: 0, w: out.width, h: ph }, mini, { x: 0, y: 0, w: mini.width, h: mini.height }, litNow());
            if (sig) Taller.drawBand(x, out.width, ph, bh, sig);
        };
        this.done = new Promise(function (ok) { rec.onstop = function () { ok(new Blob(parts, { type: rec.mimeType || type })); }; });
        this.stop = function () { if (rec.state !== 'inactive') rec.stop(); return self.done; };
        /* el último plano: la obra colgada en la sala, con la escultura parada al lado */
        this.hang = function () {
            var art = document.createElement('canvas'), w = out.width, h = ph, from = performance.now();
            art.width = w; art.height = h; art.getContext('2d').drawImage(out, 0, 0, w, h, 0, 0, w, h);
            drawFirma(art.getContext('2d'), w, h);
            return new Promise(function (ok) {
                (function step() {
                    var s = (performance.now() - from) / 1000, k = Math.max(0, Math.min(1, (s - 0.7) / 1.9));
                    TallerWork.room(x, w, h, art, k * k * (3 - 2 * k), working ? null : WORK, brand.querySelector('.s').textContent, pared, firmada ? autorConfirmado : '');
                    if (sig) Taller.drawBand(x, w, h, bh, sig);
                    if (s < 5.2) requestAnimationFrame(step); else ok();
                }());
            });
        };
        this.frame();
        rec.start(500);
    }
    function endFilm() { document.body.classList.remove('mirando'); $('cine').hidden = true; behind.forEach(function (e) { e.inert = false; }); }
    $('ver-pelicula').addEventListener('click', function () {
        if (vacia()) return;
        if (clase && !clase.hidden) endLesson();
        var type = videoType(), cam = null;
        document.body.classList.add('mirando');
        behind.forEach(function (e) { if (e !== canvas) e.inert = true; });
        $('cine').hidden = false;
        $('parar').focus({ preventScroll: true });
        /* apunta a unos veinte segundos sin saltearse ninguna pincelada; una obra larga, o un aparato lento, tarda más */
        taller.replay(Math.max(1, Math.min(24, Math.ceil(taller.filmFrames() / 1200))), function (finished) {
            if (!finished) { filming = null; if (cam) cam.stop(); endFilm(); return; }
            filming = null;
            (cam ? cam.hang() : new Promise(function (ok) { setTimeout(ok, 1300); })).then(function () {
                endFilm();
                if (!cam) { toast(t('Así la pintaste')); return; }
                cam.stop().then(function (blob) {
                    if (!blob.size) return;
                    if (clip) URL.revokeObjectURL(clip.url);
                    clip = { blob: blob, url: URL.createObjectURL(blob), ext: /mp4/.test(blob.type) ? 'mp4' : 'webm' };
                    $('video').src = clip.url;
                    open('pelicula');
                });
            });
        });
        if (type) { try { cam = filming = new Camera(type); } catch (e) { cam = filming = null; } }
    });
    /* ---------- al hierro ---------- */

    // Cut through the current painting. The renderer uses the same coordinate for export.
    function setSplit(on) {
        $('splitRow').hidden = !on;
        $('splitToggle').setAttribute('aria-pressed', String(on));
        taller.cut = on ? $('cut').valueAsNumber / 100 : 0;
        $('cut').style.setProperty('--p', (taller.cut * 100) + '%');
        $('cut').setAttribute('aria-valuetext', t('Pintura') + ' ' + $('cut').value + '%, ' + t('Hierro') + ' ' + (100 - $('cut').valueAsNumber) + '%');
        taller.needsRedraw = true;
        showFirma();
    }
    $('splitToggle').onclick = function () {
        if (!forge) return;
        var on = $('splitRow').hidden;
        if (on) {
            forge.t0 = performance.now() - 9000;
            taller.setIron(1, forge.x * .42, forge.y * .42);
            $('cut').value = 50;
        }
        setSplit(on);
        if (on) $('cut').focus({preventScroll:true});
    };
    $('cut').oninput = function () { if (forge) setSplit(true); };
    function tilt(x, y) { if (forge) { forge.tx = Math.max(-1, Math.min(1, x)); forge.ty = Math.max(-1, Math.min(1, y)); } }
    function onTilt(e) {
        if (!forge || e.gamma === null || e.beta === null) return;
        if (forge.beta === undefined) forge.beta = e.beta;
        tilt(e.gamma / 32, (e.beta - forge.beta) / 32);
    }
    function onPoint(e) { if (e.target.closest?.('#forja')) return; if (e.pointerType === 'mouse' || e.buttons) tilt(e.clientX / window.innerWidth * 2 - 1, 1 - e.clientY / window.innerHeight * 2); }
    $('al-hierro').addEventListener('click', function () {
        if (vacia()) return;
        if (clase && !clase.hidden) endLesson();
        taller.zoomReset();
        document.body.classList.add('mirando');
        behind.forEach(function (e) { e.inert = true; });
        $('forja').hidden = false;
        $('forja-volver').focus({ preventScroll: true });
        var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var mine = forge = { t0: performance.now(), tx: 0, ty: 0, x: 0, y: 0 };
        // iPhone pide permiso para saber cómo está inclinado, y solo dentro de un toque
        var D = window.DeviceOrientationEvent;
        if (D && D.requestPermission) D.requestPermission().then(function (r) { if (r === 'granted' && forge === mine) window.addEventListener('deviceorientation', onTilt); }, function () { /* sin permiso, la luz sigue al dedo */ });
        else if (D) window.addEventListener('deviceorientation', onTilt);
        window.addEventListener('pointermove', onPoint);
        (function step() {
            if (forge !== mine) return;
            var at = still ? 1 : Math.min(1, (performance.now() - mine.t0) / 8000), nx = mine.x + (mine.tx - mine.x) * 0.14, ny = mine.y + (mine.ty - mine.y) * 0.14;
            if (at !== mine.at || Math.abs(nx - mine.x) + Math.abs(ny - mine.y) > 0.0015) {
                mine.at = at; mine.x = nx; mine.y = ny;
                taller.setIron(at, nx * 0.42, ny * 0.42);
            }
            requestAnimationFrame(step);
        }());
    });
    $('forja-volver').addEventListener('click', function () {
        forge = null;
        window.removeEventListener('deviceorientation', onTilt);
        window.removeEventListener('pointermove', onPoint);
        taller.setIron(null); setSplit(false);
        $('forja').hidden = true;
        document.body.classList.remove('mirando');
        behind.forEach(function (e) { e.inert = false; });
        $('al-hierro').focus({preventScroll:true});
    });
    $('forja-guardar').addEventListener('click', function () { $('guardar').click(); });

    $('parar').addEventListener('click', function () { taller.stopFilm(); });
    $('guardar-pelicula').addEventListener('click', function () { if (clip) guardarEnWeb(clip.blob, fileName(clip.ext)); });
    $('cerrar-pelicula').addEventListener('click', function () { $('video').pause(); close('pelicula'); });

    /* ---------- clases ---------- */
    var LESSONS = TALLER_LESSONS;
    LESSONS.forEach(function (L) {
        var b = document.createElement('button');
        b.innerHTML = '<b></b><span></span>';
        b.querySelector('b').textContent = t(L.title);
        b.querySelector('span').textContent = t(L.about);
        b.addEventListener('click', function () { startLesson(L); });
        $('lista-clases').appendChild(b);
    });
    function shortSide() { return Math.min(taller.cssRect.width, taller.cssRect.height); }
    function demoOf(st) {
        return (st.demo || []).map(function (d) {
            var c = d.color === undefined ? st.color : d.color;
            return Object.assign({ tool: st.tool, size: st.size, load: st.load, force: st.force }, d, { color: d.mix || (c === undefined ? [0, 0, 0] : PALETA[c][2]) });
        });
    }
    function stepButton() {
        var button = $('leer-paso');
        button.textContent = t('Leer paso') + ' ' + (lesson.i + 1) + '/' + lesson.L.steps.length;
        button.setAttribute('aria-label', button.textContent + '. ' + $('clase-t').textContent);
    }
    $('leer-paso').addEventListener('click', function () {
        this.setAttribute('aria-expanded', String(this.getAttribute('aria-expanded') !== 'true'));
        taller.layout(false);
        saveSoon();
    });
    $('clase-ver').addEventListener('click', function () {
        $('leer-paso').setAttribute('aria-expanded', 'false');
        taller.layout(false);
    });
    function restoreBrush(snapshot) {
            if (swatches[snapshot.color]) swatches[snapshot.color].click();
            else if (Array.isArray(snapshot.custom) && snapshot.custom.length === 3 && snapshot.custom.every(function (x) { return Number.isFinite(x) && x >= 0 && x <= 1; })) {
                ownColour(snapshot.custom); mine.click();
            }
            Object.keys(cfg).forEach(function (key) {
                var size = snapshot.sizes && snapshot.sizes[key];
                if (Number.isFinite(size)) cfg[key].tam = Math.max(+rTam.min, Math.min(+rTam.max, size));
            });
            showTool(Object.hasOwn(cfg, snapshot.tool) ? snapshot.tool : 'oleo');
            [rCarga, rFluidez, rPresion, rFuerza].forEach(function (r, i) {
                if (snapshot.values && Number.isFinite(snapshot.values[i])) setRange(r, snapshot.values[i]);
            });
            if (selected) pal.scrollLeft = selected.offsetLeft - pal.offsetWidth / 2;
    }
    function showStep(snapshot) {
        $('leer-paso').setAttribute('aria-expanded', String(snapshot ? !!snapshot.open : lesson.i === 0));
        if (!snapshot) lesson.from = taller.ops.length;
        var st = lesson.L.steps[lesson.i], last = lesson.i === lesson.L.steps.length - 1;
        $('clase-n').textContent = t('Paso') + ' ' + (lesson.i + 1) + '/' + lesson.L.steps.length;
        $('clase-t').textContent = t(st.text);
        stepButton();
        $('clase-sig').textContent = t(last ? 'Terminar' : 'Siguiente');
        $('clase-ver').hidden = !st.demo;
        clase.hidden = false;
        taller.zoomReset();
        taller.layout(false);
        if (snapshot) {
            restoreBrush(snapshot);
            return;
        }
        if (st.color !== undefined) swatches[st.color].click();
        cfg[st.tool].tam = Math.max(4, Math.min(80, Math.round(st.size * shortSide())));
        showTool(st.tool);
        if (st.load !== undefined) setRange(rCarga, st.load);
        if (st.force !== undefined) setRange(st.tool === 'pastel' ? rPresion : rFuerza, st.force);
        pal.scrollTo({ left: st.color === undefined ? 0 : swatches[st.color].offsetLeft - pal.offsetWidth / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    ui.lessonState = function () {
        if (!lesson || HOST) return null;
        return {
            id: lesson.L.id, i: lesson.i, begin: lesson.begin, from: lesson.from, tool: tool,
            open: $('leer-paso').getAttribute('aria-expanded') === 'true',
            color: swatches.indexOf(selected), custom: selected === mine ? mineRyb.slice() : null,
            sizes: { oleo: cfg.oleo.tam, pastel: cfg.pastel.tam, difuminar: cfg.difuminar.tam },
            values: [rCarga, rFluidez, rPresion, rFuerza].map(function (r) { return +r.value; })
        };
    };
    restoreStep = function (snapshot) {
        if (!snapshot || HOST) return false;
        var L = LESSONS.find(function (entry) { return entry.id === snapshot.id; });
        var begin = taller.ops.map(function (op) { return op.t; }).lastIndexOf('tela');
        if (begin < 0 || begin !== snapshot.begin || !L || !Number.isInteger(snapshot.i) || !L.steps[snapshot.i] ||
            !Number.isInteger(snapshot.from) || snapshot.from <= begin) return false;
        lesson = { L: L, i: snapshot.i, begin: begin, from: Math.min(snapshot.from, taller.ops.length) };
        showStep(snapshot);
        return true;
    };
    function changedSetting() { if (lesson && !taller.film) saveSoon(); }
    dock.addEventListener('input', changedSetting);
    dock.addEventListener('click', function (e) { if (e.target.closest('.sw,.mat')) changedSetting(); });
    function startLesson(L) {
        stopPreview();
        closeAll();
        store('taller-welcome', '1');
        if (taller.dirty) toast(t('Tela nueva. La anterior vuelve con Deshacer'));
        keepPrevious();
        taller.newCanvas(L.ground);
        sinFirma = false;
        lesson = { L: L, i: 0, begin: taller.ops.length - 1 };
        showStep();
        saveSoon();
    }
    endThisLesson = endLesson;
    function endLesson() {
        stopPreview();
        if (taller.film) taller.stopFilm();
        lesson = null;
        saveSoon();
        clase.hidden = true;
        taller.layout(false);
    }
    /* Demonstrations borrow the canvas, including the last 900 ms of stillness.
       Only a completed automatic step becomes part of the painting. */
    function lockDemo(active) {
        clase.classList.toggle('viendo', active);
        [top, dock, flota, $('lupa'), $('leer-paso')].forEach(function (e) { e.inert = active; });
        $('clase-sig').disabled = active;
        $('clase-ver').textContent = t(active ? 'Parar' : 'Mostrame');
    }
    function restoreDemo(item, finished) {
        if (preview !== item) return;
        clearTimeout(item.timer);
        preview = null;
        if (!taller.lost) taller.putPaint(item.paint);
        lockDemo(false);
        if (finished) toast(t('Ahora vos'));
    }
    stopPreview = function () {
        if (!clase.classList.contains('viendo')) return;
        if (taller.film) taller.stopFilm();
        if (preview) restoreDemo(preview, false);
    };
    // Keep the stop gesture available while the final example is paused.
    canvas.addEventListener('pointerdown', function (e) {
        if (!clase.classList.contains('viendo')) return;
        e.stopImmediatePropagation(); e.preventDefault(); stopPreview();
    }, true);
    canvas.addEventListener('keydown', function (e) {
        if (!clase.classList.contains('viendo')) return;
        if (e.key === 'Escape') stopPreview();
        if (e.key !== 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    $('clase-ver').addEventListener('click', function () {
        if (clase.classList.contains('viendo')) { stopPreview(); return; }
        if (!lesson || taller.film || taller.painting) return;
        var item = preview = { paint: taller.keepPaint(), timer: null };
        lockDemo(true);
        taller.playDemo(demoOf(lesson.L.steps[lesson.i]), function (finished) {
            if (finished) item.timer = setTimeout(function () { restoreDemo(item, true); }, 900);
            else restoreDemo(item, false);
        });
    });
    $('clase-sig').addEventListener('click', function () {
        if (taller.painting || taller.film || clase.classList.contains('viendo')) return;
        var next = function () {
            if (!lesson) return;
            if (lesson.i < lesson.L.steps.length - 1) { lesson.i += 1; showStep(); saveSoon(); return; }
            endLesson();
            toast(t('Clase terminada. El cuadro es tuyo'));
        };
        // A demonstration must never become part of the painting without explicit consent.
        if (taller.ops.length > lesson.from || !lesson.L.steps[lesson.i].demo) { next(); return; }
        open('sin-pintar');
        $('pintar-yo').onclick = function () { close('sin-pintar'); };
        $('omitir-ejemplo').onclick = function () { close('sin-pintar'); next(); };
        $('sumar-ejemplo').onclick = function () {
            close('sin-pintar');
            lockDemo(true);
            taller.paintFor(demoOf(lesson.L.steps[lesson.i]), function (finished) {
                lockDemo(false);
                if (finished) next();
            });
        };
    });
    $('clase-x').addEventListener('click', endLesson);
    $('abrir-clases').addEventListener('click', function () { open('clases'); });
    $('cerrar-clases').addEventListener('click', function () { close('clases'); if (!store('taller-welcome')) open('intro'); });

    $('lupa').addEventListener('click', function () { taller.zoomReset(); });

    /* ---------- teclado ---------- */
    var CLOSERS = { 'sin-pintar': 'pintar-yo', 'cambiar-cuadro': 'seguir-cuadro', mas: 'cerrar-mas', nueva: 'cancelar-nueva', modelos: 'cerrar-modelos', resultado: 'cerrar-resultado', pelicula: 'cerrar-pelicula', clases: 'cerrar-clases', intro: 'empezar' };
    function closeAll() { document.querySelectorAll('.modal').forEach(function (m) { if (!m.hidden) { if (m.id === 'intro') welcomeOff(); close(m.id); } }); }
    document.addEventListener('keydown', function (e) {
        var m = document.querySelector('.modal:not([hidden])'), k = e.key.toLowerCase(), cmd = e.ctrlKey || e.metaKey;
        if (k === 'escape') {
            if (m) { if (m.id === 'firma') close('firma'); else if (CLOSERS[m.id]) $(CLOSERS[m.id]).click(); }
            else if (forge) $('forja-volver').click();
            else if (clase.classList.contains('viendo')) stopPreview();
            else if (taller.film) taller.stopFilm();
            else if (taller.picking) picking(false);
            else taller.zoomReset();
            return;
        }
        if (clase.classList.contains('viendo')) { if (cmd && ['s','z','y'].includes(k)) e.preventDefault(); return; }
        if (m || forge || taller.film || taller.painting || e.altKey) return;
        if (cmd && k === 'z') { e.preventDefault(); if (e.shiftKey) taller.redo(); else taller.undo(); return; }
        if (cmd && k === 'y') { e.preventDefault(); taller.redo(); return; }
        if (cmd && k === 's') { e.preventDefault(); $('guardar').click(); return; }
        if (cmd) return;
        if (lesson && ['1', '2', '3'].includes(k)) saveSoon();
        if (k === '1' || k === '2' || k === '3') showTool(['oleo', 'pastel', 'difuminar'][k - 1]);
        else if (k === '[' || k === ']') setRange(rTam, +rTam.value + (k === ']' ? 4 : -4));
        else if (k === 'i') picking(!taller.picking);
        else if (k === '0') taller.zoomReset();
        else if (k === 'n') $('abrir-nueva').click();
    });

    /* ---------- bienvenida: la tela se pinta sola mientras se lee ---------- */
    var greeting = false;
    function welcomeOff() {
        if (greeting) { greeting = false; taller.stopFilm(); taller.clearAll(); }
        store('taller-welcome', '1');
    }
    $('empezar').addEventListener('click', function () { welcomeOff(); close('intro'); hint(); });
    $('intro-clases').addEventListener('click', function () { welcomeOff(); open('clases'); });
    var wanted = new URLSearchParams(location.search).get('lesson') || new URLSearchParams(location.search).get('clase');
    var direct = LESSONS.filter(function (L) { return L.id === wanted; })[0];
    var resumed = restoreStep(previousLesson);
    if (direct) {
        // Consume a deep link once so a normal refresh can reopen saved work.
        try {
            var route = new URL(location.href);
            route.searchParams.delete('lesson');
            route.searchParams.delete('clase');
            history.replaceState(history.state, '', route.href);
        } catch (ignore) { /* A sandboxed preview can still run a lesson. */ }
        if (returning || (resumed && lesson.L.id !== direct.id)) {
            $('seguir-cuadro').onclick = function () { close('cambiar-cuadro'); };
            $('iniciar-clase').onclick = function () { startLesson(direct); };
            open('cambiar-cuadro');
        } else startLesson(direct);
    } else if (returning || resumed) {
        if (!resumed) toast(t('Tu cuadro, donde lo dejaste'));
    } else if (WORK) {
        // sin bienvenida ni consigna: la escultura y la tela
        taller.setGround('obra');
        taller.needsRedraw = true;
        store('taller-welcome', '1');
    } else if (CONFIG.intro !== false && !store('taller-welcome')) {
        open('intro');
        if (!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) { greeting = true; taller.playDemo(DEMO); }
    } else hint();

    window.__tallerUI = { DEMO: DEMO, PALETA: PALETA, saveNow: saveNow };
    if (HOST && HOST.recovered && HOST.brush) restoreBrush(HOST.brush);
    if (HOST) HOST.ready({
        copy: function () {
            return taller.classCopy({
                tool:tool, color:swatches.indexOf(selected), custom:selected === mine ? mineRyb.slice() : null,
                sizes:{ oleo:cfg.oleo.tam, pastel:cfg.pastel.tam, difuminar:cfg.difuminar.tam },
                values:[rCarga,rFluidez,rPresion,rFuerza].map(function(r){return +r.value;})
            });
        },
        busy: function () { return !!(busy || taller.painting || taller.film || document.querySelector('.modal:not([hidden])')); },
        empty: function () { return !taller.canReplay(); },
        reference: setModelo,
        picture: function (done, side) { taller.exportCanvas(band(), drawFirma, side).toBlob(done, 'image/png'); }
    });
    window.addEventListener('resize', placeStage);
    }
}());
