/*
 * Taller — herramientas, tela y guardado.
 * Copyright (c) 2026 Federico Rodríguez Páez — licencia MIT.
 * El motor de óleo (pincel de cerdas y pintura fluida) es Fluid Paint, de David Li:
 *   Copyright (c) 2017 David Li (http://david.li) — licencia MIT (aviso completo en LICENSE).
 * Sobre ese motor se agregan: pastel seco con grano de papel, difuminado, tela de lino,
 * paleta de pigmentos, presión del lápiz, deshacer, acercar, gotero, película de cada obra
 * y guardado, con la tela que vuelve sola al abrir de nuevo.
 */
var FRP_GL = { paintType: 0, brushType: 0, brushFilter: 0, brushData: function (a) { return a; } };
var wgl = null;

var Taller = (function () {
    'use strict';

    var BRUSH_HEIGHT = 2.0;
    var Z_THRESHOLD = 0.13333;
    var SPLAT_VELOCITY_SCALE = 0.14;
    var SPLAT_RADIUS = 0.05;
    var THIN_MIN_ALPHA = 0.002, THIN_MAX_ALPHA = 0.08;
    var THICK_MIN_ALPHA = 0.002, THICK_MAX_ALPHA = 0.025;
    var MIN_BRISTLES = 10, MAX_BRISTLES = 100;

    var NORMAL_SCALE = 7.0, ROUGHNESS = 0.075, F0 = 0.05, SPECULAR_SCALE = 0.5, DIFFUSE_SCALE = 0.15;
    var LIGHT = [0, 1, 1];
    var HISTORY_MIN = 7, HISTORY_MAX = 21, HISTORY_BYTES = 96e6;   // pasos para deshacer: los que entren en unos 96 MB
    var EXPORT_SIDE = 2400;   // lado largo de la obra guardada: veinte centímetros impresos a 300 puntos por pulgada
    var SETTLE = 62;          // cuadros que la pintura sigue viva después de la última pincelada
    var HEIGHT_MAX = 32;      // cuerpo máximo de la pintura que entra en el archivo guardado
    var MAX_ZOOM = 6;
    var COPY_ROWS = 64;       // filas que se leen por cuadro al guardar
    var MAX_POINTS = 400000;  // largo máximo de la película (números guardados)

    var GROUNDS = {
        tela: { type: 0, amount: 0.32, tint: [0.972, 0.962, 0.938] },
        papel: { type: 1, amount: 0.26, tint: [0.968, 0.955, 0.93] },
        obra: { type: 0, amount: 0.32, tint: [0.972, 0.962, 0.938], work: true }   // el mismo lino, con la escultura parada adelante
    };

    /* ---------- color: el modelo de pigmentos del motor (RYB) ---------- */

    var CORNERS = [
        [1, 1, 1], [1, 0, 0], [0.163, 0.373, 0.6], [1, 1, 0],
        [1, 0.5, 0], [0, 0.66, 0.2], [0.5, 0, 0.5], [0.09, 0.075, 0.07]
    ];

    function rybToRgb(p) {
        var x = p[0], y = p[1], z = p[2];
        var w = [
            (1 - x) * (1 - y) * (1 - z), x * (1 - y) * (1 - z), (1 - x) * y * (1 - z), (1 - x) * (1 - y) * z,
            x * (1 - y) * z, (1 - x) * y * z, x * y * (1 - z), x * y * z
        ];
        var out = [0, 0, 0];
        for (var i = 0; i < 8; i++) {
            out[0] += CORNERS[i][0] * w[i];
            out[1] += CORNERS[i][1] * w[i];
            out[2] += CORNERS[i][2] * w[i];
        }
        return out;
    }

    function srgbToLinear(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }

    /* El color que se ve en pantalla sale del modelo de pigmentos; para pedir un color concreto
       se busca el pigmento que más se le parece (búsqueda en grilla y ajuste fino). */
    function rgbToRyb(rgb) {
        var t = [srgbToLinear(rgb[0]), srgbToLinear(rgb[1]), srgbToLinear(rgb[2])];
        function err(p) {
            var c = rybToRgb(p);
            var a = srgbToLinear(c[0]) - t[0], b = srgbToLinear(c[1]) - t[1], d = srgbToLinear(c[2]) - t[2];
            return a * a * 0.3 + b * b * 0.59 + d * d * 0.11;
        }
        var best = [0, 0, 0], bestE = Infinity, N = 16;
        for (var i = 0; i <= N; i++) for (var j = 0; j <= N; j++) for (var k = 0; k <= N; k++) {
            var p = [i / N, j / N, k / N], e = err(p);
            if (e < bestE) { bestE = e; best = p; }
        }
        var step = 1 / N;
        for (var it = 0; it < 6; it++) {
            step *= 0.5;
            for (var axis = 0; axis < 3; axis++) {
                for (var s = -1; s <= 1; s += 2) {
                    var q = best.slice();
                    q[axis] = Math.min(1, Math.max(0, q[axis] + s * step));
                    var eq = err(q);
                    if (eq < bestE) { bestE = eq; best = q; }
                }
            }
        }
        return best;
    }

    function toHalf(val) {
        var f32 = new Float32Array(1), i32 = new Int32Array(f32.buffer);
        f32[0] = val;
        var x = i32[0];
        var bits = (x >> 16) & 0x8000;
        var m = (x >> 12) & 0x07ff;
        var e = (x >> 23) & 0xff;
        if (e < 103) return bits;
        if (e > 142) { bits |= 0x7c00; bits |= ((e === 255) ? 0 : 1) && (x & 0x007fffff); return bits; }
        if (e < 113) { m |= 0x0800; bits |= (m >> (114 - e)) + ((m >> (113 - e)) & 1); return bits; }
        bits |= ((e - 112) << 10) | (m >> 1);
        bits += m & 1;
        return bits;
    }
    function toHalfArray(arr) {
        var out = new Uint16Array(arr.length);
        for (var i = 0; i < arr.length; i++) out[i] = toHalf(arr[i]);
        return out;
    }

    /* Qué texturas de punto flotante acepta este teléfono o computadora. */
    function setupFormats(w) {
        var fl = w.getExtension('OES_texture_float') !== null;
        var flLin = w.getExtension('OES_texture_float_linear') !== null;
        var flRender = fl && w.canRenderToTexture(w.FLOAT);
        var half = w.getExtension('OES_texture_half_float');
        var halfLin = w.getExtension('OES_texture_half_float_linear') !== null;
        var halfRender = half !== null && w.canRenderToTexture(half.HALF_FLOAT_OES);

        if (flRender && flLin) FRP_GL.paintType = w.FLOAT;
        else if (halfRender && halfLin) FRP_GL.paintType = half.HALF_FLOAT_OES;
        else return false;

        if (flRender) {
            FRP_GL.brushType = w.FLOAT;
            FRP_GL.brushFilter = flLin ? w.LINEAR : w.NEAREST;
        } else if (halfRender) {
            FRP_GL.brushType = half.HALF_FLOAT_OES;
            FRP_GL.brushFilter = halfLin ? w.LINEAR : w.NEAREST;
            FRP_GL.brushData = toHalfArray;
        } else {
            return false;
        }
        if (!w.hasHalfFloatTextureSupport() && !(flRender && flLin)) return false;
        return true;
    }

    function ortho(left, right, bottom, top, near, far) {
        var m = new Float32Array(16);
        m[0] = 2 / (right - left); m[5] = 2 / (top - bottom); m[10] = -2 / (far - near);
        m[12] = -(right + left) / (right - left); m[13] = -(top + bottom) / (top - bottom);
        m[14] = -(far + near) / (far - near); m[15] = 1;
        return m;
    }

    function mix(a, b, t) { return (1 - t) * a + t * b; }

    /* ---------- el taller ---------- */

    /* saved: la tela guardada de la visita anterior (o null) */
    function Taller(canvas, shaders, ui, saved) {
        this.canvas = canvas;
        this.ui = ui;
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.mobile = Math.min(window.screen.width, window.screen.height) < 820 || ('ontouchstart' in window && !window.matchMedia('(pointer: fine)').matches);

        var noise = shaders['shaders/_noise.glsl'];
        var paintingFrag = shaders['shaders/painting.frag'].replace('//NOISE//', noise);
        var pastelFrag = shaders['shaders/pastel.frag'].replace('//NOISE//', noise);

        this.paintingProgram = wgl.createProgram(shaders['shaders/painting.vert'], paintingFrag);
        this.saveProgram = wgl.createProgram(shaders['shaders/painting.vert'], '#define SAVE \n' + paintingFrag);
        this.ironSources = [shaders['shaders/painting.vert'], shaders['shaders/iron.frag'].replace('//NOISE//', noise)];   // se arma recién cuando se usa
        this.iron = null;        // { at: avance de 0 a 1, x, y: inclinación }
        this.brushProgram = wgl.createProgram(shaders['shaders/brush.vert'], shaders['shaders/brush.frag'], { 'a_position': 0 });
        this.outputProgram = wgl.createProgram(shaders['shaders/fullscreen.vert'], shaders['shaders/output.frag'], { 'a_position': 0 });
        this.pastelProgram = wgl.createProgram(shaders['shaders/pastel.vert'], pastelFrag, { 'a_position': 0 });
        this.smudgeProgram = wgl.createProgram(shaders['shaders/fullscreen.vert'], shaders['shaders/smudge.frag'], { 'a_position': 0 });
        this.roomProgram = wgl.createProgram(shaders['shaders/fullscreen.vert'], shaders['shaders/room.frag'].replace('//NOISE//', noise), { 'a_position': 0 });

        this.packProgram = wgl.createProgram(shaders['shaders/fullscreen.vert'], shaders['shaders/pack.frag'], { 'a_position': 0 });
        this.unpackProgram = wgl.createProgram(shaders['shaders/fullscreen.vert'], shaders['shaders/unpack.frag'], { 'a_position': 0 });

        this.quad = wgl.createBuffer();
        wgl.bufferData(this.quad, wgl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, -1, 1, 1]), wgl.STATIC_DRAW);
        this.framebuffer = wgl.createFramebuffer();

        this.view = { z: 1, x: 0.5, y: 0.5 };   // acercamiento y punto de la tela que queda en el centro
        if (saved) this.aspect = saved.w / saved.h;
        this.layout(!saved);

        var w = this.paintingRectangle.width, h = this.paintingRectangle.height;
        var maxTex = wgl.getParameter(wgl.MAX_TEXTURE_SIZE);
        var maxPix = this.mobile ? 1.25e6 : 2.6e6;
        var scale = Math.min(this.dpr > 1.2 ? 1.0 : 1.5, Math.sqrt(maxPix / (w * h)));
        this.simW = Math.max(64, Math.min(maxTex, Math.round(w * scale)));
        this.simH = Math.max(64, Math.min(maxTex, Math.round(h * scale)));
        if (saved && Math.max(saved.w, saved.h) <= maxTex) { this.simW = saved.w; this.simH = saved.h; }
        this.groundScale = saved && saved.gs ? saved.gs : (this.simW / w) * this.dpr; // texeles por píxel CSS, fijo para que la trama no se mueva

        this.simulator = new Simulator(wgl, shaders, this.simW, this.simH);
        this.brush = new Brush(wgl, shaders, MAX_BRISTLES);
        this.brush.setBristleCount(MAX_BRISTLES);

        this.snapshots = [];
        // las copias se arman a medida que se pinta, así una visita corta no ocupa memoria de más
        this.history = Math.max(HISTORY_MIN, Math.min(HISTORY_MAX, Math.floor(HISTORY_BYTES / (this.simW * this.simH * (FRP_GL.paintType === wgl.FLOAT ? 16 : 8)))));
        this.idles = [];         // cuánto se había asentado la pintura en cada paso
        this.grounds = [];       // soporte de cada paso de la historia
        this.ops = [];           // la película: cada pincelada, cuadro por cuadro
        this.redoOps = [];
        this.op = null;
        this.film = null;        // reproducción en curso
        this.idle = SETTLE;
        this.snapshotIndex = 0;
        this.undoing = false;
        this.maxRedoIndex = 0;
        this.dirty = false; // hay pintura en la tela

        this.tool = 'oleo';
        this.ground = GROUNDS.tela;
        this.groundName = 'tela';
        this.color = [0.0, 0.0, 0.0];
        this.size = 26;          // píxeles CSS
        this.load = 0.7;         // carga de pintura
        this.fluidity = 0.8;
        this.pastelPressure = 0.6;
        this.smudgeStrength = 0.6;
        this.simulator.fluidity = this.fluidity;

        this.painting = false;
        this.pointerId = null;
        this.pressure = 0.5;
        this.penActive = false;
        this.brushX = 0; this.brushY = 0;
        this.brushInitialized = false;
        this.hovering = false;
        this.pastelQueue = [];
        this.smudgeQueue = [];
        this.smudgeLast = null;
        this.pastelLast = null;
        this.pastelPrev = null;
        this.pastelMoved = false;
        this.path = [];          // por dónde pasó el dedo desde el último cuadro
        this.dirtyArea = null;   // la parte de la tela que cambió desde el último cuadro
        this.needsRedraw = true;
        this.needsPresent = true;

        if (saved) this.restore(saved);
        this.bindEvents();

        var self = this;
        window.addEventListener('resize', function () { self.layout(false); });
        var loop = function () { self.update(); requestAnimationFrame(loop); };
        requestAnimationFrame(loop);
    }

    Taller.rybToRgb = rybToRgb;
    Taller.rgbToRyb = rgbToRyb;
    Taller.setupFormats = setupFormats;
    Taller.GROUNDS = GROUNDS;

    Taller.prototype.layout = function (initial) {
        var dpr = this.dpr;
        var cw = Math.max(1, Math.round(window.innerWidth * dpr));
        var ch = Math.max(1, Math.round(window.innerHeight * dpr));
        var resized = this.canvas.width !== cw || this.canvas.height !== ch;
        if (resized) { this.canvas.width = cw; this.canvas.height = ch; }

        var st = this.ui.stageRect();
        var m = st.width < 500 ? 10 : 22;
        var availW = Math.max(40, (st.width - 2 * m) * dpr);
        var availH = Math.max(40, (st.height - 2 * m) * dpr);
        if (initial) this.aspect = this.ui.aspect || Math.min(1.6, Math.max(0.62, availW / availH));
        var w = availW, h = w / this.aspect;
        if (h > availH) { h = availH; w = h * this.aspect; }
        w = Math.round(w); h = Math.round(h);
        var v = this.view, left, topPx;
        this.baseWidth = w;
        if (v.z > 1) {
            w = Math.round(w * v.z); h = Math.round(h * v.z);
            var sw = st.width * dpr, sh = st.height * dpr, hx = Math.min(0.5, (sw - 2 * m) / 2 / w), hy = Math.min(0.5, (sh - 2 * m) / 2 / h);
            v.x = Math.min(1 - hx, Math.max(hx, v.x));
            v.y = Math.min(1 - hy, Math.max(hy, v.y));
            left = Math.round(st.left * dpr + sw / 2 - v.x * w);
            topPx = Math.round(st.top * dpr + sh / 2 - v.y * h);
        } else {
            v.x = v.y = 0.5;
            left = Math.round(st.left * dpr + (st.width * dpr - w) / 2);
            topPx = Math.round(st.top * dpr + (st.height * dpr - h) / 2);
        }
        this.paintingRectangle = new Rectangle(left, ch - topPx - h, w, h);

        this.cssRect = { left: left / dpr, top: topPx / dpr, width: w / dpr, height: h / dpr };
        this.projection = ortho(0, cw, 0, ch, -5000, 5000);
        if (this.canvasTexture && resized) { wgl.deleteTexture(this.canvasTexture); this.canvasTexture = null; }
        if (!this.canvasTexture) this.canvasTexture = wgl.buildTexture(wgl.RGBA, wgl.UNSIGNED_BYTE, cw, ch, null, wgl.CLAMP_TO_EDGE, wgl.CLAMP_TO_EDGE, wgl.LINEAR, wgl.LINEAR);
        this.drawRoom();
        this.needsRedraw = true;
        if (this.ui.onLayout) this.ui.onLayout(this.cssRect);
    };

    /* Acerca la tela dejando quieto el punto (px, py) de la pantalla, en píxeles CSS; dx, dy la corren. */
    Taller.prototype.zoomTo = function (z, px, py, dx, dy) {
        if (this.film) return;
        z = Math.max(1, Math.min(MAX_ZOOM, z));
        if (z < 1.04) z = 1;
        var st = this.ui.stageRect(), c = this.cssRect;
        var u = (px - c.left) / c.width, v = (py - c.top) / c.height;
        var w = this.baseWidth / this.dpr * z, h = w / this.aspect;
        this.view.x = u - (px + (dx || 0) - (st.left + st.width / 2)) / w;
        this.view.y = v - (py + (dy || 0) - (st.top + st.height / 2)) / h;
        this.view.z = z;
        this.layout(false);
        this.needsPresent = true;
        if (this.ui.onZoom) this.ui.onZoom(z);
    };
    Taller.prototype.zoomReset = function () {
        if (this.view.z === 1) return;
        this.view.z = 1;
        this.layout(false);
        if (this.ui.onZoom) this.ui.onZoom(1);
    };

    Taller.prototype.drawRoom = function () {
        var r = this.paintingRectangle;
        wgl.framebufferTexture2D(this.framebuffer, wgl.FRAMEBUFFER, wgl.COLOR_ATTACHMENT0, wgl.TEXTURE_2D, this.canvasTexture, 0);
        var st = wgl.createDrawState()
            .bindFramebuffer(this.framebuffer)
            .viewport(0, 0, this.canvas.width, this.canvas.height)
            .useProgram(this.roomProgram)
            .uniform4f('u_rect', r.left, r.bottom, r.width, r.height)
            .uniform1f('u_dpr', this.dpr)
            .vertexAttribPointer(this.quad, 0, 2, wgl.FLOAT, wgl.FALSE, 0, 0);
        wgl.drawArrays(st, wgl.TRIANGLE_STRIP, 0, 4);
    };

    Taller.prototype.texScale = function () { return this.simW / this.paintingRectangle.width; };
    /* El pincel apoya en punta y se abre al avanzar (o al quedarse quieto, más despacio). Si las cerdas largas
       tocaran la tela abiertas del todo, saldrían disparadas y dejarían velos alrededor. */
    Taller.prototype.opening = function () {
        if (!this.painting || !this.soft) return 1;
        var t = Math.min(1, this.travel / (1.2 * this.size * this.dpr) + this.dwell / 70);
        return 0.4 + 0.6 * t * (2 - t);
    };
    Taller.prototype.brushScale = function () { return this.size * this.dpr * this.opening() * (this.thin ? Math.min(1, 0.16 + this.pressure) : 1); };

    Taller.prototype.brushZ = function () {
        var f = this.penActive ? (1.35 - 0.7 * this.pressure) : 1.0;
        return BRUSH_HEIGHT * this.brushScale() * f;
    };

    /* ---------- entrada: dedo, lápiz o mouse ---------- */

    Taller.prototype.eventPos = function (e) {
        return { x: e.clientX * this.dpr, y: this.canvas.height - e.clientY * this.dpr };
    };

    /* posición sobre la tela, de 0 a 1 y desde abajo a la izquierda: sirve igual en otra pantalla o con otro acercamiento */
    /* La física del pincel depende del tamaño de la tela en pantalla. La película usa el que había en cada
       pincelada, aunque ahora la tela se vea más grande, más chica o acercada. */
    Taller.prototype.workRect = function () { return (this.film && this.film.rect) || this.paintingRectangle; };
    Taller.prototype.toCanvas = function (p) {
        var r = this.workRect();
        return [(p.x - r.left) / r.width, (p.y - r.bottom) / r.height];
    };
    Taller.prototype.fromCanvas = function (x, y) {
        var r = this.workRect();
        return { x: r.left + x * r.width, y: r.bottom + y * r.height };
    };

    /* ---------- una pincelada: la mano y la película pasan por acá ---------- */

    Taller.prototype.beginStroke = function (p) {
        this.brushX = p.x; this.brushY = p.y;
        this.soft = !this.film || !!this.film.soft;
        this.travel = this.dwell = this.headX = this.headY = 0;
        this.path = [];
        this.lastX = p.x; this.lastY = p.y;
        this.painting = true;
        this.dirty = true;
        this.pastelLast = this.smudgeLast = null;
        if (this.tool === 'pastel') {
            this.pastelLast = p;
            this.pastelPrev = null;
            this.pastelMoved = false;
        } else if (this.tool === 'difuminar') {
            this.smudgeLast = p;
        } else {
            this.brush.initialize(p.x, p.y, this.brushZ(), this.brushScale());
            this.brushInitialized = true;
        }
    };

    /* devuelve si el punto dejó marca (en óleo, lo decide el cuadro) */
    Taller.prototype.moveStroke = function (p) {
        var used = false, last = this.tool === 'pastel' ? this.pastelLast : this.smudgeLast;
        if (this.tool !== 'oleo' && last && (this.film || Math.abs(p.x - last.x) + Math.abs(p.y - last.y) >= 1)) {
            used = true;
            if (this.tool === 'pastel') {
                // en las curvas, cada tramo empieza un poco antes: si no, el borde de afuera queda dentado
                var dir = Math.atan2(p.y - last.y, p.x - last.x), turn = this.pastelMoved ? Math.abs(Math.atan2(Math.sin(dir - this.pastelDir), Math.cos(dir - this.pastelDir))) : 0;
                this.pastelDir = dir;
                this.pastelQueue.push([last.x, last.y, p.x, p.y, this.pastelMoved ? 'mid' : 'first', this.currentPastelPressure(), Math.min(turn, 1)]);
                this.pastelPrev = last;
                this.pastelLast = p;
                this.pastelMoved = true;
            } else {
                this.smudgeQueue.push([last.x, last.y, p.x, p.y, this.penActive ? this.pressure : 0.5]);
                this.smudgeLast = p;
            }
        }
        if (this.tool === 'oleo' && !this.film) { this.path.push([p.x, p.y]); } else { this.brushX = p.x; this.brushY = p.y; }
        return used;
    };

    Taller.prototype.endStroke = function () {
        if (this.tool === 'pastel' && this.pastelLast) {
            var l = this.pastelLast, pr = this.pastelPrev;
            if (this.pastelMoved && pr) this.pastelQueue.push([pr.x, pr.y, l.x, l.y, 'end', this.currentPastelPressure()]);
            else this.pastelQueue.push([l.x, l.y, l.x, l.y, 'dot', this.currentPastelPressure()]);
        }
        this.painting = false;
        this.pastelLast = this.smudgeLast = null;
        this.idle = 0;
        this.needsPresent = true;
    };

    function r5(n) { return Math.round(n * 1e6) / 1e6; }
    Taller.prototype.recordPoint = function () {
        if (!this.op) return;
        var q = this.toCanvas({ x: this.brushX, y: this.brushY });
        if (this.op.p.length > MAX_POINTS) return;
        this.op.p.push(r5(q[0]), r5(q[1]), this.penActive ? Math.round(this.pressure * 1000) / 1000 : 0.5);
    };

    Taller.prototype.startOp = function () {
        var r = this.paintingRectangle;
        this.redoOps = [];
        this.op = {
            t: this.tool, c: this.color.slice(), z: this.size * this.dpr / r.width, a: 1, r: [r.left, r.bottom, r.width, r.height], l: this.load, f: this.fluidity,
            k: this.tool === 'pastel' ? this.pastelPressure : this.smudgeStrength, n: this.penActive ? 1 : 0, g: Math.min(SETTLE, this.idle), p: []
        };
        if (this.tool !== 'oleo') { this.op.q = []; this.moves = 0; } else this.op.u = [];   // cuántos puntos entraron en cada cuadro
        this.recordPoint();
        this.ops.push(this.op);
    };

    /* Volver a un estado guardado frena la pintura que todavía se movía: la última pincelada se asentó solo hasta ahí. */
    Taller.prototype.settledAt = function (idle) {
        var last = this.ops[this.ops.length - 1];
        if (last && last.p && idle < SETTLE) last.s = Math.min(idle, last.s === undefined ? SETTLE : last.s);
        this.idle = SETTLE;
    };

    /* la pincelada en curso se deshace entera (llegó un segundo dedo: era un gesto para acercar) */
    Taller.prototype.cancelStroke = function () {
        if (!this.painting) return;
        this.painting = false;
        this.pastelQueue.length = this.smudgeQueue.length = 0;
        this.pastelLast = this.smudgeLast = null;
        this.simulator.splatAreas = [];
        this.simulator.applyPaintTexture(this.snapshots[this.snapshotIndex - 1]);
        this.snapshotIndex -= 1;
        this.ops.pop();
        this.op = null;
        this.settledAt(this.idles[this.snapshotIndex]);
        // acercar no es pintar: lo que se podía rehacer se sigue pudiendo
        if (this.before) { this.undoing = this.before.undoing; this.maxRedoIndex = this.before.max; this.redoOps = this.before.ops; }
        this.needsRedraw = true;
        if (this.ui.onHistory) this.ui.onHistory(this.canUndo(), this.canRedo());
    };

    /* el pincel toca la tela, con la mano o con el teclado */
    Taller.prototype.press = function (p) {
        this.before = { undoing: this.undoing, max: this.maxRedoIndex, ops: this.redoOps };
        this.saveSnapshot();
        this.strokeStart = Date.now();
        this.beginStroke(p);
        this.startOp();
        if (this.ui.onStroke) this.ui.onStroke();
    };

    Taller.prototype.bindEvents = function () {
        var self = this, c = this.canvas, touches = {}, pinch = null, penAt = 0, start = null, strayed = false;
        function pinchState() {
            var k = Object.keys(touches), a = touches[k[0]], b = touches[k[1]];
            return { d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        }
        c.addEventListener('pointerdown', function (e) {
            if (self.film) { if (self.ui.onFilmTap) self.ui.onFilmTap(); return; }
            if (e.pointerType === 'pen') {
                // el lápiz manda: si la palma llegó antes, lo que haya pintado se borra
                if (self.pointerId !== null) { self.cancelStroke(); self.pointerId = null; }
                touches = {}; pinch = null;
                penAt = Infinity;
            }
            if (e.pointerType === 'touch') {
                if (Date.now() - penAt < 500 || penAt === Infinity) return;
                if (e.isPrimary && self.pointerId === null) { touches = {}; pinch = null; }   // un dedo que se fue sin avisar no traba la tela
                touches[e.pointerId] = { x: e.clientX, y: e.clientY };
                if (Object.keys(touches).length === 2 && (!self.painting || Date.now() - self.strokeStart < 300 || !strayed)) {
                    self.cancelStroke();
                    self.pointerId = null;
                    pinch = pinchState();
                    return;
                }
                if (Object.keys(touches).length > 2 || pinch) return;
            }
            if (self.pointerId !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
            e.preventDefault();
            var p = self.eventPos(e);
            if (self.picking) { if (self.ui.onPick) self.ui.onPick(self.colorAt(p)); return; }
            self.pointerId = e.pointerId;
            try { c.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
            self.penActive = e.pointerType === 'pen';
            self.pressure = self.penActive ? (e.pressure || 0.5) : 0.5;
            start = { x: e.clientX, y: e.clientY };
            strayed = false;   // un dedo apoyado que todavía no se movió puede ser el primero de dos
            self.press(p);
        });
        c.addEventListener('pointermove', function (e) {
            if (touches[e.pointerId]) {
                touches[e.pointerId] = { x: e.clientX, y: e.clientY };
                if (pinch && Object.keys(touches).length === 2) {
                    var n = pinchState();
                    self.zoomTo(self.view.z * n.d / pinch.d, pinch.x, pinch.y, n.x - pinch.x, n.y - pinch.y);
                    pinch = n;
                    return;
                }
            }
            if (self.film) return;
            if (self.pointerId === null) {
                if (e.pointerType === 'mouse') {
                    var hp = self.eventPos(e), pr = self.paintingRectangle;
                    var inside = hp.x >= pr.left && hp.x <= pr.left + pr.width && hp.y >= pr.bottom && hp.y <= pr.bottom + pr.height;
                    self.brushX = hp.x; self.brushY = hp.y;
                    if (!self.brushInitialized) { self.brush.initialize(hp.x, hp.y, self.brushZ(), self.brushScale()); self.brushInitialized = true; }
                    if (inside !== self.hovering) self.needsPresent = true;
                    self.hovering = inside;
                    if (inside) self.needsPresent = true;
                }
                return;
            }
            if (e.pointerId !== self.pointerId) return;
            e.preventDefault();
            if (!strayed && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 9) strayed = true;
            var events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
            if (!events || !events.length) events = [e];
            for (var i = 0; i < events.length; i++) {
                if (self.penActive && events[i].pressure) self.pressure = events[i].pressure;
                if (self.moveStroke(self.eventPos(events[i]))) { self.recordPoint(); self.moves += 1; }
            }
        });
        var end = function (e) {
            if (e.pointerType === 'pen') penAt = Date.now();
            delete touches[e.pointerId];
            if (pinch) { if (!Object.keys(touches).length) pinch = null; return; }
            if (e.pointerId !== self.pointerId) return;
            self.finishStroke();
        };
        c.addEventListener('pointerup', end);
        c.addEventListener('pointercancel', end);
        c.addEventListener('lostpointercapture', end);
        c.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && self.pointerId === null) { self.hovering = false; self.needsPresent = true; } });
        // iOS puede quitarle la memoria gráfica a la página: ahí no se pinta ni se guarda más, y se vuelve a la copia
        c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); self.lost = true; if (self.ui.onLost) self.ui.onLost(); });
        c.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        c.addEventListener('wheel', function (e) {
            e.preventDefault();
            if (self.painting) return;
            if (e.shiftKey || (self.view.z > 1 && !e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY))) {
                self.zoomTo(self.view.z, e.clientX, e.clientY, -(e.deltaX || e.deltaY), 0);
            } else {
                self.zoomTo(self.view.z * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), e.clientX, e.clientY);
            }
        }, { passive: false });
    };

    /* Levantar el dedo, o que la página se vaya a mitad de una pincelada: lo pintado hasta ahí vale. */
    Taller.prototype.finishStroke = function () {
        if (this.pointerId === null) return;
        this.pointerId = null;
        if (this.painting && this.tool === 'oleo' && !this.lost && (this.path.length || this.dwell === 0)) this.followPath(1, 40);
        if (this.op && this.op.q) this.op.q.push(this.moves);
        if (this.op && this.op.u && this.op.u.every(function (n) { return n === 1; })) delete this.op.u;
        this.endStroke();
        this.op = null;
        if (this.ui.onChange) this.ui.onChange();
    };

    /* Pintar con el teclado. El pincel apoyado y quieto no sigue echando pintura: unos cuadros para dejar el toque y espera. */
    var REST = 10;
    Taller.prototype.keyPoint = function (u, v) { var r = this.paintingRectangle; return { x: r.left + u * r.width, y: r.bottom + (1 - v) * r.height }; };
    Taller.prototype.keyDown = function (u, v) {
        if (this.film || this.painting || this.pointerId !== null) return false;
        this.pointerId = 'keys';
        this.penActive = false; this.pressure = 0.5; this.rest = 0;
        this.press(this.keyPoint(u, v));
        return true;
    };
    Taller.prototype.keyMove = function (u, v) {
        if (this.pointerId !== 'keys') return;
        this.rest = 0;
        if (this.moveStroke(this.keyPoint(u, v))) { this.recordPoint(); this.moves += 1; }
    };
    Taller.prototype.waiting = function () { return this.pointerId === 'keys' && this.tool === 'oleo' && !this.path.length && ++this.rest > REST; };

    Taller.prototype.pathLength = function () {
        for (var i = 0, x = this.brushX, y = this.brushY, L = 0; i < this.path.length; i++) { L += Math.hypot(this.path[i][0] - x, this.path[i][1] - y); x = this.path[i][0]; y = this.path[i][1]; }
        return L;
    };
    /* El pincel recorre el camino del dedo, no la recta entre dos cuadros: en un teléfono lento las curvas siguen siendo curvas.
       Un movimiento rápido se parte en tramos de medio pincel: de un salto más largo las cerdas quedan atrás y no pintan. */
    Taller.prototype.followPath = function (steps, most) {
        var pts = [[this.brushX, this.brushY]].concat(this.path), oil = this.painting && this.tool === 'oleo', total = oil ? this.pathLength() : 0;
        var parts = Math.max(1, Math.min(most, Math.ceil(total / steps / (this.size * this.dpr * 0.5)))), all = steps * parts, i = 1, gone = 0, n, want, d;
        this.path = [];
        for (n = 1; n <= all; n++) {
            want = total * n / all;
            while (i < pts.length - 1 && gone + (d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])) < want) { gone += d; i += 1; }
            if (pts.length > 1) {
                d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
                d = n === all || d === 0 ? 1 : Math.min(1, (want - gone) / d);
                this.brushX = pts[i][0] * d + pts[i - 1][0] * (1 - d);
                this.brushY = pts[i][1] * d + pts[i - 1][1] * (1 - d);
            }
            this.advance(n % parts !== 0);
        }
        if (oil && this.op && this.op.u) for (n = 0; n < steps; n++) this.op.u.push(parts);
    };

    /* gotero: el pigmento que hay en ese punto de la tela */
    Taller.prototype.colorAt = function (p) {
        var q = this.toCanvas(p);
        if (q[0] < 0 || q[0] > 1 || q[1] < 0 || q[1] > 1) return null;
        var hi = this.packed(0, Math.min(this.simW - 1, Math.floor(q[0] * this.simW)), Math.min(this.simH - 1, Math.floor(q[1] * this.simH)), 1, 1);
        return [hi[0] / 255, hi[1] / 255, hi[2] / 255];
    };

    /* ---------- guardar la tela entera, con su relieve ---------- */

    /* La pintura es de punto flotante y no todos los teléfonos la dejan leer: se parte en dos imágenes
       comunes, byte alto (part 0) y byte bajo (part 1). */
    Taller.prototype.packTexture = function (part, source) {
        var tex = wgl.buildTexture(wgl.RGBA, wgl.UNSIGNED_BYTE, this.simW, this.simH, null, wgl.CLAMP_TO_EDGE, wgl.CLAMP_TO_EDGE, wgl.NEAREST, wgl.NEAREST);
        wgl.framebufferTexture2D(this.framebuffer, wgl.FRAMEBUFFER, wgl.COLOR_ATTACHMENT0, wgl.TEXTURE_2D, tex, 0);
        var st = wgl.createDrawState()
            .bindFramebuffer(this.framebuffer)
            .viewport(0, 0, this.simW, this.simH)
            .useProgram(this.packProgram)
            .uniformTexture('u_input', 0, wgl.TEXTURE_2D, source || this.simulator.paintTexture)
            .uniform1f('u_part', part)
            .uniform1f('u_heightMax', HEIGHT_MAX)
            .vertexAttribPointer(this.quad, 0, 2, wgl.FLOAT, wgl.FALSE, 0, 0);
        wgl.drawArrays(st, wgl.TRIANGLE_STRIP, 0, 4);
        // WebKit can discard the displayed buffer after this offscreen draw.
        // Present the existing texture again without changing the stroke history.
        this.needsPresent = true;
        return tex;
    };
    Taller.prototype.readTexture = function (tex, x, y, w, h, px) {
        wgl.framebufferTexture2D(this.framebuffer, wgl.FRAMEBUFFER, wgl.COLOR_ATTACHMENT0, wgl.TEXTURE_2D, tex, 0);
        wgl.readPixels(wgl.createReadState().bindFramebuffer(this.framebuffer), x, y, w, h, wgl.RGBA, wgl.UNSIGNED_BYTE, px);
        wgl.framebufferTexture2D(this.framebuffer, wgl.FRAMEBUFFER, wgl.COLOR_ATTACHMENT0, wgl.TEXTURE_2D, this.canvasTexture, 0);
        this.needsPresent = true;
        return px;
    };
    Taller.prototype.packed = function (part, x, y, w, h) {
        var tex = this.packTexture(part), px = this.readTexture(tex, x, y, w, h, new Uint8Array(w * h * 4));
        wgl.deleteTexture(tex);
        return px;
    };

    /* La copia para guardar. Sale entera de una vez con rest(), o de a franjas con step(), para que guardar no frene la mano:
       la tela se congela en la placa de video al empezar y se puede seguir pintando mientras se lee. */
    Taller.prototype.copyJob = function () {
        var self = this, w = this.simW, h = this.simH, tex = [this.packTexture(0), this.packTexture(1)], part = 0, y = 0;
        var d = { v: 1, w: w, h: h, gs: this.groundScale, ground: this.groundName, hi: new Uint8Array(w * h * 4), lo: new Uint8Array(w * h * 4), ops: this.ops.slice() };
        // Freeze lesson and canvas on the same frame, before the incremental read.
        if (this.ui.lessonState) d.lesson = this.ui.lessonState();
        if (this.ui.signatureState) d.signature = this.ui.signatureState();
        function step(rows) {
            var n = Math.min(rows, h - y);
            self.readTexture(tex[part], 0, y, w, n, (part ? d.lo : d.hi).subarray(y * w * 4, (y + n) * w * 4));
            y += n;
            if (y < h) return null;
            wgl.deleteTexture(tex[part]);
            part += 1; y = 0;
            return part === 2 ? d : null;
        }
        return {
            step: function () { return step(COPY_ROWS); },
            rest: function () { var r = null; while (!r) r = step(h); return r; },
            drop: function () { for (; part < 2; part++) wgl.deleteTexture(tex[part]); }
        };
    };
    Taller.prototype.serialize = function () { return this.copyJob().rest(); };

    Taller.prototype.restore = function (d, targetTexture) {
        var self = this, n = d.w * d.h * 4;
        if (d.v !== 1 || d.w !== this.simW || d.h !== this.simH || !d.hi || d.hi.length !== n || !d.lo || d.lo.length !== n) return false;
        var tex = [d.hi, d.lo].map(function (px) {
            return wgl.buildTexture(wgl.RGBA, wgl.UNSIGNED_BYTE, d.w, d.h, px, wgl.CLAMP_TO_EDGE, wgl.CLAMP_TO_EDGE, wgl.NEAREST, wgl.NEAREST);
        });
        (targetTexture ? [targetTexture] : [this.simulator.paintTexture, this.simulator.paintTextureTemp]).forEach(function (target) {
            wgl.framebufferTexture2D(self.framebuffer, wgl.FRAMEBUFFER, wgl.COLOR_ATTACHMENT0, wgl.TEXTURE_2D, target, 0);
            var st = wgl.createDrawState()
                .bindFramebuffer(self.framebuffer)
                .viewport(0, 0, d.w, d.h)
                .useProgram(self.unpackProgram)
                .uniformTexture('u_hi', 0, wgl.TEXTURE_2D, tex[0])
                .uniformTexture('u_lo', 1, wgl.TEXTURE_2D, tex[1])
                .uniform1f('u_heightMax', HEIGHT_MAX)
                .vertexAttribPointer(self.quad, 0, 2, wgl.FLOAT, wgl.FALSE, 0, 0);
            wgl.drawArrays(st, wgl.TRIANGLE_STRIP, 0, 4);
        });
        tex.forEach(function (x) { wgl.deleteTexture(x); });
        if (targetTexture) return true;
        this.setGround(d.ground);
        this.ops = Array.isArray(d.ops) ? d.ops : [];
        this.dirty = this.ops.some(function (o) { return o.p; }) || !this.ops.length;
        this.needsRedraw = true;
        return true;
    };

    Taller.prototype.currentPastelPressure = function () {
        var p = this.pastelPressure;
        if (this.penActive) p = p * (0.45 + 0.85 * this.pressure);
        return Math.max(0.08, Math.min(1, p));
    };

    /* ---------- herramientas ---------- */

    Taller.prototype.splatOil = function () {
        var scale = this.brushScale();
        var bristleT = (this.brush.bristleCount - MIN_BRISTLES) / (MAX_BRISTLES - MIN_BRISTLES);
        var loadT = this.load * (this.penActive ? (0.55 + 0.6 * this.pressure) : 1);
        loadT = Math.max(0, Math.min(1, loadT));
        var alpha = mix(mix(THIN_MIN_ALPHA, THICK_MIN_ALPHA, bristleT), mix(THIN_MAX_ALPHA, THICK_MAX_ALPHA, bristleT), loadT);
        var color = [this.color[0], this.color[1], this.color[2], alpha];
        // al arrancar, las cerdas que salieron disparadas de costado no pintan hasta que el pincel las junta
        var full = this.size * this.dpr, went = this.travel / full, b = this.brush;
        b.reach = this.soft ? full * (0.4 + 0.36 * Math.min(1, went / 1.5 + this.dwell / 120) + 0.08 * Math.min(8, Math.max(0, went - 4))) : 0;
        b.trail = full * 2;
        b.headingX = this.headX; b.headingY = this.headY;
        var r = this.workRect(), vel = SPLAT_VELOCITY_SCALE * alpha * this.simW / r.width;
        this.simulator.splat(this.brush, Z_THRESHOLD * scale, r, color, SPLAT_RADIUS * scale, vel);
    };

    Taller.prototype.copyRegion = function (src, dst, x, y, w, h) {
        wgl.framebufferTexture2D(this.framebuffer, wgl.FRAMEBUFFER, wgl.COLOR_ATTACHMENT0, wgl.TEXTURE_2D, dst, 0);
        var st = wgl.createDrawState()
            .bindFramebuffer(this.framebuffer)
            .viewport(0, 0, this.simW, this.simH)
            .enable(wgl.SCISSOR_TEST)
            .scissor(x, y, w, h)
            .useProgram(this.outputProgram)
            .uniformTexture('u_input', 0, wgl.TEXTURE_2D, src)
            .vertexAttribPointer(this.quad, 0, 2, wgl.FLOAT, wgl.FALSE, 0, 0);
        wgl.drawArrays(st, wgl.TRIANGLE_STRIP, 0, 4);
    };

    Taller.prototype.drawSmudge = function () {
        if (!this.smudgeQueue.length) return;
        var r = this.workRect(), k = this.simW / r.width;
        var radius = Math.max(2, this.size * this.dpr * 0.5 * k);
        for (var i = 0; i < this.smudgeQueue.length; i++) {
            var s = this.smudgeQueue[i];
            var x0 = (s[0] - r.left) * k, y0 = (s[1] - r.bottom) * k, x1 = (s[2] - r.left) * k, y1 = (s[3] - r.bottom) * k;
            var pad = radius + Math.abs(x1 - x0) + Math.abs(y1 - y0) + 3;
            var bx = Math.max(0, Math.floor(Math.min(x0, x1) - pad)), by = Math.max(0, Math.floor(Math.min(y0, y1) - pad));
            var bw = Math.min(this.simW, Math.ceil(Math.max(x0, x1) + pad)) - bx, bh = Math.min(this.simH, Math.ceil(Math.max(y0, y1) + pad)) - by;
            if (bw <= 0 || bh <= 0) continue;
            var paint = this.simulator.paintTexture, temp = this.simulator.paintTextureTemp;
            var strength = (0.25 + 0.65 * this.smudgeStrength) * (this.penActive ? (0.5 + s[4]) : 1);
            this.copyRegion(paint, temp, bx, by, bw, bh);
            wgl.framebufferTexture2D(this.framebuffer, wgl.FRAMEBUFFER, wgl.COLOR_ATTACHMENT0, wgl.TEXTURE_2D, paint, 0);
            var st = wgl.createDrawState()
                .bindFramebuffer(this.framebuffer)
                .viewport(0, 0, this.simW, this.simH)
                .enable(wgl.SCISSOR_TEST)
                .scissor(bx, by, bw, bh)
                .useProgram(this.smudgeProgram)
                .uniformTexture('u_src', 0, wgl.TEXTURE_2D, temp)
                .uniform2f('u_res', this.simW, this.simH)
                .uniform2f('u_p0', x0, y0)
                .uniform2f('u_p1', x1, y1)
                .uniform1f('u_radius', radius)
                .uniform1f('u_strength', Math.min(0.95, strength))
                .vertexAttribPointer(this.quad, 0, 2, wgl.FLOAT, wgl.FALSE, 0, 0);
            wgl.drawArrays(st, wgl.TRIANGLE_STRIP, 0, 4);
            this.copyRegion(paint, temp, bx, by, bw, bh);
            this.touchArea(bx, by, bw, bh);
        }
        this.smudgeQueue.length = 0;
    };

    Taller.prototype.drawPastel = function () {
        if (!this.pastelQueue.length) return;
        var r = this.workRect(), k = this.simW / r.width;
        var radius = Math.max(1.5, this.size * this.dpr * 0.5 * k);
        var col = this.color, white = Math.max(col[0], col[1], col[2]) < 0.08;
        // el blanco no deja pigmento: una traza en el cuerpo, invisible, avisa que ahí hay blanco y no papel
        if (white) wgl.gl.blendColor(0, 0, 0, 0.0016);
        var base = wgl.createDrawState()
            .bindFramebuffer(this.framebuffer)
            .viewport(0, 0, this.simW, this.simH)
            .enable(wgl.BLEND)
            .blendEquation(wgl.FUNC_ADD)
            .blendFuncSeparate(wgl.SRC_ALPHA, wgl.ONE_MINUS_SRC_ALPHA, white ? 0x8003 : wgl.ZERO, wgl.ONE)   // 0x8003: CONSTANT_ALPHA
            .useProgram(this.pastelProgram)
            .vertexAttribPointer(this.quad, 0, 2, wgl.FLOAT, wgl.FALSE, 0, 0)
            .uniform1f('u_radius', radius)
            .uniform2f('u_resolution', this.simW, this.simH)
            .uniform3f('u_color', col[0], col[1], col[2])
            .uniform1f('u_strength', 0.58)
            .uniform1f('u_groundScale', this.groundScale)
            .uniform1f('u_groundType', this.ground.type);
        var LIM = { first: [-1e9, 1], mid: [0, 1], end: [1, 1e9], dot: [-1e9, 1e9] };
        /* el motor alterna dos texturas de pintura; el pastel va a las dos para que no se pierda al alternar */
        var targets = [this.simulator.paintTexture, this.simulator.paintTextureTemp];
        for (var tIdx = 0; tIdx < 2; tIdx++) {
            wgl.framebufferTexture2D(this.framebuffer, wgl.FRAMEBUFFER, wgl.COLOR_ATTACHMENT0, wgl.TEXTURE_2D, targets[tIdx], 0);
            for (var i = 0; i < this.pastelQueue.length; i++) {
                var s = this.pastelQueue[i], lim = LIM[s[4]] || LIM.mid;
                base.uniform2f('u_p0', (s[0] - r.left) * k, (s[1] - r.bottom) * k)
                    .uniform2f('u_p1', (s[2] - r.left) * k, (s[3] - r.bottom) * k)
                    .uniform1f('u_pressure', s[5])
                    .uniform1f('u_tMin', s[4] === 'mid' ? -radius * 0.8 * Math.tan(s[6] / 2) / Math.max(0.5, Math.hypot(s[2] - s[0], s[3] - s[1]) * k) : lim[0])
                    .uniform1f('u_tMax', lim[1]);
                wgl.drawArrays(base, wgl.TRIANGLE_STRIP, 0, 4);
            }
        }
        for (i = 0; i < this.pastelQueue.length; i++) {
            s = this.pastelQueue[i];
            var pad = radius * 1.3 * 1.5 + 2, ax = (Math.min(s[0], s[2]) - r.left) * k - pad, ay = (Math.min(s[1], s[3]) - r.bottom) * k - pad;
            this.touchArea(ax, ay, Math.abs(s[2] - s[0]) * k + 2 * pad, Math.abs(s[3] - s[1]) * k + 2 * pad);
        }
        this.pastelQueue.length = 0;
    };

    /* Anota qué parte de la tela cambió, en texeles: en cada cuadro se vuelve a iluminar solo eso y no la tela entera. */
    Taller.prototype.touchArea = function (x, y, w, h) {
        var a = new Rectangle(x, y, w, h);
        if (this.dirtyArea) this.dirtyArea.includeRectangle(a); else this.dirtyArea = a;
    };

    /* ---------- cuadro por cuadro ---------- */

    /* un paso: el pincel, la mancha y la pintura que se mueve */
    /* light: solo el pincel y su mancha, para los tramos intermedios de un movimiento rápido; la pintura corre una vez por paso */
    Taller.prototype.advance = function (light) {
        var oil = this.tool === 'oleo';
        if (oil && this.painting) {
            var mx = this.brushX - this.lastX, my = this.brushY - this.lastY, md = Math.hypot(mx, my), hn;
            this.travel += md;
            if (md > 0.3) {
                mx = this.headX * 0.6 + mx / md * 0.4; my = this.headY * 0.6 + my / md * 0.4;
                hn = Math.hypot(mx, my) || 1; this.headX = mx / hn; this.headY = my / hn;
            }
            this.dwell += 1;
            this.lastX = this.brushX; this.lastY = this.brushY;
        }
        if (oil && this.brushInitialized && (this.painting || this.hovering)) {
            this.brush.update(this.brushX, this.brushY, this.brushZ(), this.brushScale());
            this.needsPresent = true;
        }
        if (this.painting && oil) {
            this.splatOil();
            this.recordPoint();
        }
        if (light) return;
        if (this.painting && this.op && this.op.q) { this.op.q.push(this.moves); this.moves = 0; }
        this.drawPastel();
        this.drawSmudge();
        if (this.simulator.splatAreas.length) {
            var area = this.simulator.getSimulationArea();
            this.touchArea(area.left, area.bottom, area.width, area.height);
            if (this.lastArea) this.touchArea(this.lastArea.left, this.lastArea.bottom, this.lastArea.width, this.lastArea.height);   // la que salió del área también cambió: el motor alterna dos texturas
            this.lastArea = area;
            this.simulator.simulate();
        } else if (this.lastArea) {
            this.touchArea(this.lastArea.left, this.lastArea.bottom, this.lastArea.width, this.lastArea.height);
            this.lastArea = null;
        }
        if (!this.painting) this.idle += 1;
    };

    /* La pintura corre siempre a sesenta pasos por segundo, en pantallas de 30, 60 o 120. */
    Taller.prototype.steps = function () {
        var now = performance.now(), dt = Math.min(100, now - (this.clock || now - 17)), f = this.film, s;
        this.clock = now;
        if (f) {
            // si el aparato no da abasto, la película va más despacio en lugar de trabarse
            f.lag = (f.lag || 17) * 0.8 + dt * 0.2;
            if (f.lag > 45 && f.speed > 1) { f.speed -= 1; f.lag = 30; } else if (f.lag < 21 && f.speed < f.top) { f.speed += 1; f.lag = 26; }
        }
        if (dt > 12 && dt < 22) { this.debt = 0; return 1; }
        this.debt = (this.debt || 0) + dt * 0.06;
        s = Math.min(2, Math.floor(this.debt + 0.02));
        this.debt = Math.max(0, Math.min(1, this.debt - s));
        return s;
    };

    Taller.prototype.update = function () {
        if (this.lost) return;
        var steps = this.steps(), n;
        if (!steps) return;
        if (this.film) {
            for (n = this.film.speed * steps; n > 0 && this.film; n--) { this.stepFilm(); this.advance(); }
        } else if (!this.waiting()) {
            this.followPath(steps, 8);
        }
        var brushLive = this.tool === 'oleo' && this.brushInitialized && this.painting && !this.picking;   // al levantar, el aro alcanza

        if (this.needsRedraw || this.dirtyArea) {
            this.renderPainting();
            this.needsPresent = true;
        }
        if (!this.needsPresent && !this.film) return;

        var out = wgl.createDrawState()
            .viewport(0, 0, this.canvas.width, this.canvas.height)
            .useProgram(this.outputProgram)
            .uniformTexture('u_input', 0, wgl.TEXTURE_2D, this.canvasTexture)
            .vertexAttribPointer(this.quad, 0, 2, wgl.FLOAT, wgl.FALSE, 0, 0);
        wgl.drawArrays(out, wgl.TRIANGLE_STRIP, 0, 4);

        if (brushLive && !this.film) {
            var bd = wgl.createDrawState()
                .bindFramebuffer(null)
                .viewport(0, 0, this.canvas.width, this.canvas.height)
                .vertexAttribPointer(this.brush.brushTextureCoordinatesBuffer, 0, 2, wgl.FLOAT, wgl.FALSE, 0, 0)
                .useProgram(this.brushProgram)
                .bindIndexBuffer(this.brush.brushIndexBuffer)
                .uniform4f('u_color', 0.55, 0.55, 0.55, 1.0)
                .uniform2f('u_origin', this.brush.positionX, this.brush.positionY)
                .uniform3f('u_reach', this.brushX, this.brushY, this.brushScale() * 1.12)
                .uniformMatrix4fv('u_projectionViewMatrix', false, this.projection)
                .enable(wgl.DEPTH_TEST)
                .enable(wgl.BLEND)
                .blendFunc(wgl.DST_COLOR, wgl.ZERO)
                .uniformTexture('u_positionsTexture', 0, wgl.TEXTURE_2D, this.brush.positionsTexture);
            wgl.drawElements(bd, wgl.LINES, this.brush.indexCount * this.brush.bristleCount / this.brush.maxBristleCount, wgl.UNSIGNED_SHORT, 0);
        }
        this.needsPresent = brushLive;
        if (this.ui.onFrame) this.ui.onFrame();   // la película copia el cuadro acá, mientras todavía está en el lienzo
    };

    Taller.prototype.paintingUniforms = function (state, saving) {
        var g = this.ground;
        return state
            .uniform1f('u_normalScale', NORMAL_SCALE / this.texScale())
            .uniform1f('u_roughness', ROUGHNESS)
            .uniform1f('u_diffuseScale', DIFFUSE_SCALE)
            .uniform1f('u_specularScale', SPECULAR_SCALE)
            .uniform1f('u_F0', F0)
            .uniform3f('u_lightDirection', LIGHT[0], LIGHT[1], LIGHT[2])
            .uniform2f('u_paintingResolution', this.simW, this.simH)
            .uniform1f('u_groundType', g.type)
            .uniform1f('u_groundAmount', g.amount)
            .uniform1f('u_groundScale', this.groundScale)
            .uniform3f('u_groundTint', g.tint[0], g.tint[1], g.tint[2])
            .uniformTexture('u_paintTexture', 0, wgl.TEXTURE_2D, this.simulator.paintTexture);
    };

    Taller.prototype.renderPainting = function () {
        var r = this.paintingRectangle;
        wgl.framebufferTexture2D(this.framebuffer, wgl.FRAMEBUFFER, wgl.COLOR_ATTACHMENT0, wgl.TEXTURE_2D, this.canvasTexture, 0);
        var clip = r.clone().intersectRectangle(new Rectangle(0, 0, this.canvas.width, this.canvas.height));
        var part = this.needsRedraw || this.iron ? null : this.dirtyArea, kx = r.width / this.simW, ky = r.height / this.simH;
        this.dirtyArea = null;
        this.needsRedraw = false;
        // tres texeles de margen: la luz de cada punto depende de sus vecinos
        if (part) {
            var x0 = Math.floor(r.left + (part.left - 3) * kx), y0 = Math.floor(r.bottom + (part.bottom - 3) * ky);
            clip.intersectRectangle(new Rectangle(x0, y0, Math.ceil((part.width + 6) * kx) + 2, Math.ceil((part.height + 6) * ky) + 2));
        }
        if (clip.width <= 0 || clip.height <= 0) return;
        var st = wgl.createDrawState()
            .bindFramebuffer(this.framebuffer)
            .vertexAttribPointer(this.quad, this.paintingProgram.getAttribLocation('a_position'), 2, wgl.FLOAT, false, 0, 0)
            .useProgram(this.paintingProgram)
            .uniform2f('u_paintingPosition', r.left, r.bottom)
            .uniform2f('u_paintingSize', r.width, r.height)
            .viewport(clip.left, clip.bottom, clip.width, clip.height)
            .uniform4f('u_spot', r.left + r.width * 0.5, r.bottom + r.height * 0.74, r.width * 0.95, r.height * 1.05);
        this.paintingUniforms(st, false);
        wgl.drawArrays(st, wgl.TRIANGLE_STRIP, 0, 4);
        if (this.iron) {
            wgl.drawArrays(this.ironState(wgl.createDrawState()
                .bindFramebuffer(this.framebuffer)
                .viewport(clip.left, clip.bottom, clip.width, clip.height), false, r.left, r.bottom, r.width, r.height), wgl.TRIANGLE_STRIP, 0, 4);
        }
    };

    /* ---------- al hierro ---------- */

    Taller.prototype.ironState = function (st, saving, x, y, w, h) {
        var key = saving ? 'ironSave' : 'ironView', src = this.ironSources;
        if (!this[key]) this[key] = wgl.createProgram(src[0], (saving ? '#define SAVE \n' : '') + src[1]);
        return st
            .enable(wgl.BLEND).blendEquation(wgl.FUNC_ADD).blendFuncSeparate(wgl.SRC_ALPHA, wgl.ONE_MINUS_SRC_ALPHA, wgl.ONE, wgl.ONE)
            .vertexAttribPointer(this.quad, this[key].getAttribLocation('a_position'), 2, wgl.FLOAT, false, 0, 0)
            .useProgram(this[key])
            .uniform2f('u_paintingPosition', x, y).uniform2f('u_paintingSize', w, h)
            .uniform2f('u_paintingResolution', this.simW, this.simH)
            .uniform1f('u_groundScale', this.groundScale)
            .uniform1f('u_iron', this.iron.at)
            .uniform1f('u_split', this.cut || 0)
            .uniform2f('u_tilt', this.iron.x, this.iron.y)
            .uniform1f('u_chalk', this.iron.chalk ? 1 : 0)
            .uniform2f('u_seed', this.iron.seed, this.iron.seed * 0.37 + 11)
            .uniformTexture('u_paintTexture', 0, wgl.TEXTURE_2D, this.simulator.paintTexture)
            .uniformTexture('u_chalkTexture', 1, wgl.TEXTURE_2D, this.iron.map);
    };
    Taller.prototype.setIron = function (at, x, y) {
        var was = this.iron, seed = was ? was.seed : 0, o;
        // el óxido depende de cómo se pintó: la misma obra se oxida siempre igual y dos obras, distinto
        if (!was) for (o = 0; o < this.ops.length; o++) if (this.ops[o].p) seed = (seed * 31 + Math.abs(this.ops[o].p[0] * 7919 + this.ops[o].p[1] * 6007 + this.ops[o].z * 9973 + this.ops[o].c[0] * 613 + this.ops[o].c[1] * 419 + this.ops[o].c[2] * 283)) % 997;
        if (at === null) { if (was) wgl.deleteTexture(was.map); this.iron = null; }
        else this.iron = { at: at, x: x || 0, y: y || 0, seed: seed, chalk: was ? was.chalk : this.hasChalk(), map: was ? was.map : this.chalkMap() };
        this.needsRedraw = true;
    };

    /* Hay pastel blanco en la obra. El umbral es el mismo con que se pinta: ver drawPastel. */
    function isChalk(o) { return o.t === 'pastel' && !!o.p && Math.max(o.c[0], o.c[1], o.c[2]) < 0.08; }
    Taller.prototype.hasChalk = function () { return this.currentOps().some(isChalk); };

    /* Por dónde pasó el pastel blanco. Sin esto, un solo trazo blanco devolvía las manchas a los bordes de todo el óleo. */
    Taller.prototype.chalkMap = function () {
        var ops = this.currentOps().filter(isChalk), c = document.createElement('canvas'), g, i, j, p, w, h;
        w = c.width = ops.length ? Math.min(1024, this.simW) : 1; h = c.height = ops.length ? Math.max(1, Math.round(w * this.simH / this.simW)) : 1;
        g = c.getContext('2d');
        g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
        for (i = 0; i < ops.length; i++) {
            p = ops[i].p;
            g.lineWidth = Math.max(3, ops[i].z * w * 1.25);   // el borde del pastel es irregular y sale un poco del radio
            g.beginPath(); g.moveTo(p[0] * w, p[1] * h); g.lineTo(p[0] * w + 0.01, p[1] * h);
            for (j = 3; j < p.length; j += 3) g.lineTo(p[j] * w, p[j + 1] * h);
            g.stroke();
        }
        return wgl.buildTexture(wgl.RGBA, wgl.UNSIGNED_BYTE, w, h, new Uint8Array(g.getImageData(0, 0, w, h).data.buffer), wgl.CLAMP_TO_EDGE, wgl.CLAMP_TO_EDGE, wgl.LINEAR, wgl.LINEAR);
    };

    /* ---------- la mano invisible: pinceladas que se pintan solas ---------- */

    /* La bienvenida y las clases se escriben como curvas; acá pasan al mismo formato que graba la mano.
       Avanza por cuadros, no por reloj: en un teléfono lento tarda más, pero sale igual. */
    Taller.prototype.strokesToOps = function (strokes) {
        var self = this, r = this.paintingRectangle, STEP = 1000 / 60;
        strokes = strokes.reduce(function (all, s) {
            if (!s.band) return all.concat(s);
            // de lado a lado, entrando y saliendo de la tela, en las pasadas que hagan falta para cubrir
            var tall = s.size * Math.min(1, self.aspect), y0 = s.band[0] + tall * 0.3, y1 = Math.max(y0, s.band[1] - tall * 0.3), n = Math.max(1, Math.ceil((y1 - y0) / (tall * 0.62)) + 1);
            for (var i = 0; i < n; i++) {
                var y = n === 1 ? (y0 + y1) / 2 : y0 + (y1 - y0) * i / (n - 1), a = i % 2 ? 1.07 : -0.07;
                all.push(Object.assign({}, s, { pts: [[a, y], [0.5, y - 0.004], [1 - a, y]] }));
            }
            return all;
        }, []);
        return strokes.map(function (s) {
            var tool = s.tool || 'oleo', size = Math.max(2.2 * self.dpr, s.size * Math.min(r.width, r.height));
            var L = 0, prev = self.demoPoint(s, 0), k, q;
            for (k = 1; k <= 48; k++) { q = self.demoPoint(s, k / 48); L += Math.hypot(q[0] - prev[0], (q[1] - prev[1]) / self.aspect); prev = q; }
            var step = Math.min(STEP / s.dur, (tool === 'oleo' ? 0.15 : 0.035) * size / r.width / Math.max(0.001, L));
            var op = {
                t: tool, c: s.color || [0, 0, 0], z: size / r.width, l: s.load === undefined ? 0.7 : s.load, f: 0.74,   // la pintura se asienta antes
                k: s.force === undefined ? 0.6 : s.force, n: s.taper ? 2 : 0, a: 1,   // 2: una varilla, que también se afina
                g: Math.round((s.wait || 160) / STEP), p: []
            };
            for (var t = 0; ; t = Math.min(1, t + step)) {
                q = self.demoPoint(s, t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
                op.p.push(q[0], q[1], s.taper ? 0.12 + 0.75 * Math.pow(1 - t, 0.8) : 0.5);   // como el lápiz: se levanta al final
                if (t >= 1) break;
            }
            return op;
        });
    };

    /* La mano invisible pinta de verdad: queda en la tela, en la película y se deshace de una vez. */
    Taller.prototype.paintFor = function (strokes, onDone) {
        var self = this, r = this.paintingRectangle, id = Date.now(), ops = this.strokesToOps(strokes);
        ops.forEach(function (o, i) { o.h = id; o.r = [r.left, r.bottom, r.width, r.height]; o.g = i ? Math.min(o.g, 6) : Math.min(SETTLE, self.idle); });
        this.saveSnapshot();
        this.redoOps = [];
        this.play(ops, 6, function (finished) {
            if (!finished) {
                self.simulator.splatAreas = [];
                self.simulator.applyPaintTexture(self.snapshots[self.snapshotIndex - 1]);
                self.snapshotIndex -= 1;
                self.needsRedraw = true;
            } else {
                self.ops = self.ops.concat(ops);
                self.dirty = true;
                if (self.ui.onChange) self.ui.onChange();
            }
            if (self.ui.onHistory) self.ui.onHistory(self.canUndo(), self.canRedo());
            if (onDone) onDone(finished);
        });
    };

    /* speed: pasos por cuadro de pantalla. Al terminar o al cortar llama a onDone(true si llegó al final). */
    Taller.prototype.play = function (ops, speed, onDone) {
        if (this.film) this.stopFilm();
        this.zoomReset();
        this.film = {
            ops: ops, i: 0, k: 0, wait: -1, speed: Math.min(4, speed || 1), top: speed || 1, onDone: onDone || null,
            saved: { tool: this.tool, color: this.color.slice(), size: this.size, load: this.load, fluidity: this.fluidity, pastel: this.pastelPressure, smudge: this.smudgeStrength }
        };
        this.op = null;
        this.hovering = false;
    };
    Taller.prototype.playDemo = function (strokes, onDone) { this.play(this.strokesToOps(strokes), 1, onDone); };

    Taller.prototype.stopFilm = function (finished) {
        var d = this.film, s;
        if (!d) return;
        this.film = null;
        this.thin = false;
        this.painting = false;
        this.penActive = false;
        this.pastelLast = this.smudgeLast = null;
        s = d.saved;
        this.tool = s.tool; this.color = s.color; this.size = s.size; this.load = s.load; this.pastelPressure = s.pastel; this.smudgeStrength = s.smudge;
        this.fluidity = s.fluidity; this.simulator.fluidity = s.fluidity;
        this.needsPresent = true;
        if (d.onDone) d.onDone(!!finished);
    };

    Taller.prototype.stepFilm = function () {
        var d = this.film, o = d.ops[d.i];
        if (!o) {
            if (d.cut !== undefined && this.idle >= d.cut) this.simulator.splatAreas = [];
            // la última pincelada termina de asentarse antes de dar por hecha la obra
            if (this.simulator.splatAreas.length === 0) this.stopFilm(true);
            return;
        }
        if (o.t === 'tela') {
            this.simulator.clear();
            this.setGround(o.ground);
            this.needsRedraw = true;
            d.i += 1;
            return;
        }
        if (d.wait < 0) {
            d.wait = o.g;
            if (d.cut !== undefined) d.wait = Math.max(d.wait, d.cut + 1);
        }
        if (d.cut !== undefined && this.idle >= d.cut) {
            this.simulator.splatAreas = [];
            this.simulator.clearTextures([this.simulator.velocityTexture, this.simulator.velocityTextureTemp]);
            d.cut = undefined;
        }
        if (d.wait > 0) {
            d.wait = this.simulator.splatAreas.length || d.i === 0 ? d.wait - 1 : 0;
            if (d.wait > 0) return;
        }
        var n = o.t === 'oleo' ? 1 : 6, len = o.p.length / 3, p;
        if (d.k === 0) {
            d.soft = !!o.a;
            d.rect = o.r ? new Rectangle(o.r[0], o.r[1], o.r[2], o.r[3]) : null;
            this.tool = o.t; this.color = o.c; this.load = o.l; this.simulator.fluidity = o.f;
            this.size = o.z * this.workRect().width / this.dpr;
            if (o.t === 'pastel') this.pastelPressure = o.k; else this.smudgeStrength = o.k;
            this.penActive = !!o.n;
            this.thin = o.n === 2;
            this.pressure = o.p[2];
            this.beginStroke(this.fromCanvas(o.p[0], o.p[1]));
            d.k = 1;
            d.f = 0;
        }
        if (o.u) n = d.f < o.u.length ? o.u[d.f++] : 1;
        if (o.q) {
            // los cuadros sin movimiento solo importan mientras haya pintura asentándose
            while (d.f < o.q.length - 1 && o.q[d.f] === 0 && !this.simulator.splatAreas.length) d.f += 1;
            n = d.f < o.q.length ? o.q[d.f++] : len;
        }
        while (n-- > 0 && d.k < len) {
            this.pressure = o.p[d.k * 3 + 2];
            p = this.fromCanvas(o.p[d.k * 3], o.p[d.k * 3 + 1]);
            this.moveStroke(p);
            d.k += 1;
            if (o.t === 'oleo') { if (n > 0 && d.k < len) this.advance(true); else return; }
        }
        if (o.q ? d.f >= o.q.length : d.k >= len) { this.endStroke(); d.i += 1; d.k = 0; d.wait = -1; d.cut = o.s; }
    };

    /* ---------- la película de la obra ---------- */

    Taller.prototype.setGround = function (name) {
        this.groundName = GROUNDS[name] ? name : 'tela';
        this.ground = GROUNDS[this.groundName];
        if (this.ui.onGround) this.ui.onGround(this.ground);
    };

    /* desde la última tela nueva */
    Taller.prototype.currentOps = function () {
        for (var i = this.ops.length - 1; i >= 0; i--) if (this.ops[i].t === 'tela') return this.ops.slice(i);
        return this.ops.slice();
    };
    Taller.prototype.filmFrames = function () {
        return this.currentOps().reduce(function (n, o) { return n + (o.p ? o.g + (o.q || o.u ? (o.q || o.u).length : o.p.length / (o.t === 'oleo' ? 3 : 18)) : 0); }, SETTLE);
    };
    Taller.prototype.canReplay = function () { return this.currentOps().some(function (o) { return o.p; }); };

    /* Vuelve a pintar la obra desde la tela vacía y al final deja exactamente la que estaba. */
    Taller.prototype.replay = function (speed, onDone) {
        var self = this, ground = this.groundName, keep = this.keepPaint(), ops = this.currentOps();
        if (!ops.length || ops[0].t !== 'tela') ops.unshift({ t: 'tela', ground: ground });
        this.simulator.splatAreas = [];
        this.play(ops, speed, function (finished) {
            self.setGround(ground);
            self.putPaint(keep);
            if (onDone) onDone(finished);
        });
    };

    /* una copia de la pintura para volver a ella */
    Taller.prototype.keepPaint = function () {
        var tex = wgl.buildTexture(wgl.RGBA, FRP_GL.paintType, this.simW, this.simH, null, wgl.CLAMP_TO_EDGE, wgl.CLAMP_TO_EDGE, wgl.LINEAR, wgl.LINEAR);
        this.simulator.copyPaintTexture(tex);
        this.keptIdle = this.idle;
        return tex;
    };
    Taller.prototype.putPaint = function (tex) {
        this.simulator.splatAreas = [];
        this.simulator.applyPaintTexture(tex);
        this.settledAt(this.keptIdle);
        wgl.framebufferTexture2D(this.framebuffer, wgl.FRAMEBUFFER, wgl.COLOR_ATTACHMENT0, wgl.TEXTURE_2D, this.canvasTexture, 0);
        wgl.deleteTexture(tex);
        this.needsRedraw = true;
    };

    /* punto de la pincelada en t (0 a 1): curva suave por los puntos, una espiral o un arco. De 0 a 1 sobre la tela, desde abajo */
    Taller.prototype.demoPoint = function (s, t) {
        var asp = this.aspect, sx = Math.min(1, 1 / asp), sy = Math.min(1, asp), a, R;   // radios relativos al lado corto
        if (s.spiral) {
            a = s.spiral[4] + s.spiral[3] * 2 * Math.PI * t; R = s.spiral[2] * (0.15 + 0.85 * t);
            return [s.spiral[0] + Math.cos(a) * R * sx, 1 - (s.spiral[1] + Math.sin(a) * R * sy)];
        }
        if (s.arc) {
            a = s.arc[3] + s.arc[4] * t; R = s.arc[2];
            return [s.arc[0] + Math.cos(a) * R * sx, 1 - (s.arc[1] + Math.sin(a) * R * sy)];
        }
        if (s.ray) {   // del centro hacia afuera: centro x, centro y, desde, hasta, ángulo
            R = s.ray[2] + (s.ray[3] - s.ray[2]) * t;
            return [s.ray[0] + Math.cos(s.ray[4]) * R * sx, 1 - (s.ray[1] + Math.sin(s.ray[4]) * R * sy)];
        }
        var P = s.pts, n = P.length - 1, f = t * n, i = Math.min(n - 1, Math.floor(f)), u = f - i;
        var p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n, i + 2)], u2 = u * u, u3 = u2 * u;
        var cr = function (a0, a1, a2, a3) { return 0.5 * ((2 * a1) + (-a0 + a2) * u + (2 * a0 - 5 * a1 + 4 * a2 - a3) * u2 + (-a0 + 3 * a1 - 3 * a2 + a3) * u3); };
        return [cr(p0[0], p1[0], p2[0], p3[0]), 1 - cr(p0[1], p1[1], p2[1], p3[1])];
    };

    /* tela limpia y sin historia (al terminar la bienvenida) */
    Taller.prototype.clearAll = function () {
        this.simulator.splatAreas = [];
        this.simulator.clear();
        this.ops = []; this.redoOps = [];
        this.snapshotIndex = 0;
        this.undoing = false;
        this.maxRedoIndex = 0;
        this.dirty = false;
        this.needsRedraw = true;
        if (this.ui.onHistory) this.ui.onHistory(false, false);
    };

    /* ---------- deshacer ---------- */

    Taller.prototype.saveSnapshot = function () {
        if (this.snapshotIndex === this.history) {
            this.snapshots.push(this.snapshots.shift());
            this.grounds.shift();
            this.idles.shift();
            this.snapshotIndex -= 1;
        }
        this.undoing = false;
        if (!this.snapshots[this.snapshotIndex]) this.snapshots[this.snapshotIndex] = wgl.buildTexture(wgl.RGBA, FRP_GL.paintType, this.simW, this.simH, null, wgl.CLAMP_TO_EDGE, wgl.CLAMP_TO_EDGE, wgl.LINEAR, wgl.LINEAR);
        frozen.delete(this.snapshots[this.snapshotIndex]);
        this.simulator.copyPaintTexture(this.snapshots[this.snapshotIndex]);
        this.grounds[this.snapshotIndex] = this.groundName;
        this.idles[this.snapshotIndex] = this.idle;
        this.snapshotIndex += 1;
        if (this.ui.onHistory) this.ui.onHistory(this.canUndo(), this.canRedo());
    };
    Taller.prototype.canUndo = function () { return this.snapshotIndex >= 1; };
    Taller.prototype.canRedo = function () { return this.undoing && this.snapshotIndex <= this.maxRedoIndex - 1; };
    Taller.prototype.undo = function () {
        if (this.film || this.painting || !this.canUndo()) return;
        if (!this.undoing) {
            this.saveSnapshot();
            this.undoing = true;
            this.snapshotIndex -= 1;
            this.maxRedoIndex = this.snapshotIndex;
        }
        if (this.canUndo()) {
            this.simulator.splatAreas = [];
            this.simulator.applyPaintTexture(this.snapshots[this.snapshotIndex - 1]);
            this.setGround(this.grounds[this.snapshotIndex - 1]);
            this.snapshotIndex -= 1;
            if (this.ops.length) {
                var group = [this.ops.pop()];
                while (group[0].h && this.ops.length && this.ops[this.ops.length - 1].h === group[0].h) group.unshift(this.ops.pop());
                if (group[0].t === 'tela' && this.ui.exchangeSignature) this.ui.exchangeSignature(group[0]);
                this.redoOps.push(group);
            }
            this.settledAt(this.idles[this.snapshotIndex]);
        }
        this.needsRedraw = true;
        if (this.ui.onChange) this.ui.onChange();
        if (this.ui.onHistory) this.ui.onHistory(this.canUndo(), this.canRedo());
    };
    Taller.prototype.redo = function () {
        if (this.film || this.painting) return;
        if (this.canRedo()) {
            this.simulator.splatAreas = [];
            this.simulator.applyPaintTexture(this.snapshots[this.snapshotIndex + 1]);
            this.setGround(this.grounds[this.snapshotIndex + 1]);
            this.snapshotIndex += 1;
            if (this.redoOps.length) {
                var group = this.redoOps.pop();
                if (group[0].t === 'tela' && this.ui.exchangeSignature) this.ui.exchangeSignature(group[0]);
                this.ops = this.ops.concat(group);
            }
            this.settledAt(this.idles[this.snapshotIndex]);
        }
        this.needsRedraw = true;
        if (this.ui.onChange) this.ui.onChange();
        if (this.ui.onHistory) this.ui.onHistory(this.canUndo(), this.canRedo());
    };

    Taller.prototype.newCanvas = function (groundName) {
        this.saveSnapshot();
        this.simulator.splatAreas = [];
        this.simulator.clear();
        this.setGround(groundName);
        this.redoOps = [];
        // la película de la obra anterior solo hace falta mientras se pueda volver a ella
        for (var i = this.ops.length - this.history; i > 0; i--) if (this.ops[i].t === 'tela') { this.ops = this.ops.slice(i); break; }
        this.ops.push({ t: 'tela', ground: this.groundName });
        if (this.ui.exchangeSignature) this.ui.exchangeSignature(this.ops[this.ops.length - 1]);
        this.zoomReset();
        this.dirty = false;
        this.needsRedraw = true;
    };

    /* ---------- ajustes ---------- */

    Taller.prototype.setTool = function (t) { this.tool = t; this.hovering = false; this.needsPresent = true; };
    Taller.prototype.setColor = function (ryb) { this.color = ryb.slice(); };
    Taller.prototype.setSize = function (s) { this.size = s; };
    Taller.prototype.setLoad = function (v) { this.load = v; };
    Taller.prototype.setFluidity = function (v) { this.fluidity = v; this.simulator.fluidity = v; };
    Taller.prototype.setPastelPressure = function (v) { this.pastelPressure = v; };
    Taller.prototype.setSmudge = function (v) { this.smudgeStrength = v; };

    /* ---------- la obra en un archivo ---------- */

    /* la firma: una franja negra con hilo de oro, debajo de la obra; igual en la imagen y en el video */
    function bandHeight(w) { return Math.max(44, Math.round(w * 0.075)); }
    function drawBand(ctx, w, y, bandH, band) {
        ctx.fillStyle = '#0A0A0A';
        ctx.fillRect(0, y, w, bandH);
        ctx.fillStyle = '#C4A24A';
        ctx.fillRect(0, y, w, Math.max(1, Math.round(bandH * 0.03)));
        var fs = Math.round(bandH * 0.36);
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#E2C57E';
        ctx.font = 'italic 400 ' + fs + 'px Fraunces, Georgia, serif';
        ctx.textAlign = 'left';
        // en una tela angosta, las dos firmas se achican juntas para no pisarse
        var small = '300 ' + Math.round(fs * 0.78) + 'px Poppins, system-ui, sans-serif', big = ctx.font, L = ctx.measureText(band.left || '').width, R, room = w - bandH * 1.5, k;
        ctx.font = small; R = ctx.measureText(band.right || '').width; k = Math.min(1, room / Math.max(1, L + R));
        ctx.font = big.replace(/[\d.]+px/, (fs * k).toFixed(1) + 'px');
        ctx.fillText(band.left || '', Math.round(bandH * 0.45), y + bandH * 0.53);
        ctx.font = small.replace(/[\d.]+px/, (fs * 0.78 * k).toFixed(1) + 'px');
        ctx.textAlign = 'right';
        ctx.fillText(band.right || '', w - Math.round(bandH * 0.45), y + bandH * 0.53);
    }
    Taller.bandHeight = bandHeight;
    Taller.drawBand = drawBand;

    Taller.prototype.exportCanvas = function (band, over, side) {
        // la luz y la trama se calculan de nuevo a mayor tamaño; no es la foto de la pantalla estirada
        var k = Math.max(1, Math.min(4, (side || EXPORT_SIDE) / Math.max(this.simW, this.simH), wgl.getParameter(wgl.MAX_TEXTURE_SIZE) / Math.max(this.simW, this.simH)));
        var w = Math.round(this.simW * k), h = Math.round(this.simH * k);
        var tex = wgl.buildTexture(wgl.RGBA, wgl.UNSIGNED_BYTE, w, h, null, wgl.CLAMP_TO_EDGE, wgl.CLAMP_TO_EDGE, wgl.NEAREST, wgl.NEAREST);
        var fb = wgl.createFramebuffer();
        wgl.framebufferTexture2D(fb, wgl.FRAMEBUFFER, wgl.COLOR_ATTACHMENT0, wgl.TEXTURE_2D, tex, 0);
        var st = wgl.createDrawState()
            .bindFramebuffer(fb)
            .viewport(0, 0, w, h)
            .vertexAttribPointer(this.quad, this.saveProgram.getAttribLocation('a_position'), 2, wgl.FLOAT, false, 0, 0)
            .useProgram(this.saveProgram)
            .uniform2f('u_paintingPosition', 0, 0)
            .uniform2f('u_paintingSize', w, h);
        this.paintingUniforms(st, true);
        wgl.drawArrays(st, wgl.TRIANGLE_STRIP, 0, 4);
        if (this.iron) wgl.drawArrays(this.ironState(wgl.createDrawState().bindFramebuffer(fb).viewport(0, 0, w, h), true, 0, 0, w, h), wgl.TRIANGLE_STRIP, 0, 4);
        var px = new Uint8Array(w * h * 4);
        wgl.readPixels(wgl.createReadState().bindFramebuffer(fb), 0, 0, w, h, wgl.RGBA, wgl.UNSIGNED_BYTE, px);
        wgl.deleteTexture(tex);
        wgl.deleteFramebuffer(fb);

        var bandH = band ? bandHeight(w) : 0;
        var out = document.createElement('canvas');
        out.width = w; out.height = h + bandH;
        var ctx = out.getContext('2d');
        var img = ctx.createImageData(w, h);
        img.data.set(px);
        ctx.putImageData(img, 0, 0);
        if (over) over(ctx, w, h);
        if (band) drawBand(ctx, w, h, bandH, band);
        return out;
    };

    // An editable class stays in a single tab. Reuse the same two-byte pigment
    // and height encoding as a personal canvas, including the actual undo textures.
    const frozen = new WeakMap();
    async function squeeze(parts) {
        const packed = new Blob(parts).stream().pipeThrough(new CompressionStream('deflate'));
        const compact = await new Response(packed).blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result.split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(compact);
        });
    }
    async function unpackPixels(bytes, w, h) {
        if (!Number.isInteger(w) || !Number.isInteger(h) || w < 64 || h < 64 || w * h > 2650000 ||
            typeof bytes !== 'string' || bytes.length > 6000000) throw Error('Invalid class dimensions');
        const n = w * h * 4, pixels = new Uint8Array(n * 2);
        const buffer = Uint8Array.from(atob(bytes), c => c.charCodeAt(0));
        const input = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
        let offset = 0;
        for (;;) {
            const part = await input.read();
            if (part.done) break;
            if (offset + part.value.length > pixels.length) { await input.cancel(); throw Error('Invalid class texture'); }
            pixels.set(part.value, offset); offset += part.value.length;
        }
        if (offset !== pixels.length) throw Error('Incomplete class texture');
        return { v:1, w, h, hi:pixels.subarray(0,n), lo:pixels.subarray(n) };
    }
    Taller.fromClass = async function (s) {
        if (!s || s.version !== 1 || !Array.isArray(s.ops) || !Array.isArray(s.frames) ||
            s.frames.length > HISTORY_MAX || !Array.isArray(s.redo) || !Number.isInteger(s.at) ||
            s.at < 0 || s.at > s.frames.length || (s.undoing && s.at + s.redo.length + 1 !== s.frames.length) ||
            (!s.undoing && s.at !== s.frames.length) || !Number.isFinite(s.gs) || s.gs <= 0 ||
            !s.ops.every(x => x && (x.t === 'tela' || (Array.isArray(x.p) && x.p.length%3 === 0)))) throw Error('Invalid classroom copy');
        const entry = await unpackPixels(s.surface, s.w, s.h);
        return Object.assign(entry, { gs:s.gs, ground:s.ground, ops:s.ops, signature:s.signature, session:s });
    };
    Taller.prototype.classCopy = async function (brush) {
        if (this.painting || this.film || this.lost || wgl.gl.isContextLost()) throw Error('Busy canvas');
        const s = this.serialize();
        const total = this.undoing ? this.maxRedoIndex + 1 : this.snapshotIndex;
        const saved = {version:1, w:s.w, h:s.h, gs:s.gs, ground:s.ground, ops:s.ops,
            signature:s.signature, brush, at:this.snapshotIndex, undoing:this.undoing,
            redo:this.undoing ? this.redoOps.slice() : [], frames:[]};
        const withName = op => op.t === 'tela' ? {...op, opposite:this.ui.boundarySignature(op)} : op;
        saved.ops = s.ops.map(withName);
        saved.redo = saved.redo.map(group=>group.map(withName));
        const captures = [];
        for (let i = 0; i < total; ++i) {
            const texture = this.snapshots[i];
            let ready = frozen.get(texture);
            if (!ready) {
                const read = part => {
                    const packed = this.packTexture(part,texture);
                    try { return this.readTexture(packed,0,0,s.w,s.h,new Uint8Array(4*s.w*s.h)); }
                    finally { wgl.deleteTexture(packed); }
                };
                ready = squeeze([read(0),read(1)]);
                frozen.set(texture,ready);
                ready.catch(()=>{ if (frozen.get(texture)===ready) frozen.delete(texture); });
            }
            captures.push(ready);
            saved.frames.push({ground:this.grounds[i], idle:this.idles[i]});
        }
        const data = await Promise.all([squeeze([s.hi,s.lo]), ...captures]);
        saved.surface = data[0];
        for (let i=0;i<total;i++) saved.frames[i].texture=data[i+1];
        return saved;
    };
    Taller.prototype.reopenHistory = async function (session) {
        // Decode one frame at a time. Never hold a second full uncompressed
        // undo stack in CPU memory. The editable surface itself stays untouched.
        if (session.frames.length > this.history) throw Error('History budget');
        for (let i=0;i<session.frames.length;i++) {
            const frame = session.frames[i];
            const d = await unpackPixels(frame.texture,this.simW,this.simH);
            const tex = wgl.buildTexture(wgl.RGBA,FRP_GL.paintType,this.simW,this.simH,null,wgl.CLAMP_TO_EDGE,wgl.CLAMP_TO_EDGE,wgl.LINEAR,wgl.LINEAR);
            this.restore(d,tex);
            this.snapshots[i]=tex;
            frozen.set(tex,Promise.resolve(frame.texture));
            this.grounds[i]=frame.ground; this.idles[i]=frame.idle;
        }
        this.ops.forEach(this.ui.loadBoundary);
        session.redo.forEach(group=>group.forEach(this.ui.loadBoundary));
        this.redoOps=session.redo;
        this.snapshotIndex=session.at;
        this.undoing=session.undoing;
        this.maxRedoIndex=session.undoing ? session.frames.length-1 : 0;
        this.needsRedraw=true;
        if (this.ui.onHistory) this.ui.onHistory(this.canUndo(), this.canRedo());
    };


    return Taller;
}());
