/*
 * Taller — herramientas, tela y guardado.
 * Copyright (c) 2026 Federico Rodríguez Páez — licencia MIT.
 * El motor de óleo (pincel de cerdas y pintura fluida) es Fluid Paint, de David Li:
 *   Copyright (c) 2017 David Li (http://david.li) — licencia MIT (aviso completo en LICENSE).
 * Sobre ese motor se agregan: pastel seco con grano de papel, difuminado, tela de lino,
 * paleta de pigmentos, presión del lápiz, deshacer y guardado de la obra.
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
    var HISTORY = 6;

    var GROUNDS = {
        tela: { type: 0, amount: 0.32, tint: [0.972, 0.962, 0.938] },
        papel: { type: 1, amount: 0.26, tint: [0.968, 0.955, 0.93] }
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

    function Taller(canvas, shaders, ui) {
        this.canvas = canvas;
        this.ui = ui;
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.mobile = Math.min(window.screen.width, window.screen.height) < 820 || ('ontouchstart' in window && !window.matchMedia('(pointer: fine)').matches);

        var noise = shaders['shaders/_noise.glsl'];
        var paintingFrag = shaders['shaders/painting.frag'].replace('//NOISE//', noise);
        var pastelFrag = shaders['shaders/pastel.frag'].replace('//NOISE//', noise);

        this.paintingProgram = wgl.createProgram(shaders['shaders/painting.vert'], paintingFrag);
        this.saveProgram = wgl.createProgram(shaders['shaders/painting.vert'], '#define SAVE \n' + paintingFrag);
        this.brushProgram = wgl.createProgram(shaders['shaders/brush.vert'], shaders['shaders/brush.frag'], { 'a_position': 0 });
        this.outputProgram = wgl.createProgram(shaders['shaders/fullscreen.vert'], shaders['shaders/output.frag'], { 'a_position': 0 });
        this.pastelProgram = wgl.createProgram(shaders['shaders/pastel.vert'], pastelFrag, { 'a_position': 0 });
        this.smudgeProgram = wgl.createProgram(shaders['shaders/fullscreen.vert'], shaders['shaders/smudge.frag'], { 'a_position': 0 });
        this.roomProgram = wgl.createProgram(shaders['shaders/fullscreen.vert'], shaders['shaders/room.frag'].replace('//NOISE//', noise), { 'a_position': 0 });

        this.quad = wgl.createBuffer();
        wgl.bufferData(this.quad, wgl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, -1, 1, 1]), wgl.STATIC_DRAW);
        this.framebuffer = wgl.createFramebuffer();

        this.layout(true);

        var w = this.paintingRectangle.width, h = this.paintingRectangle.height;
        var maxTex = wgl.getParameter(wgl.MAX_TEXTURE_SIZE);
        var maxPix = this.mobile ? 1.25e6 : 2.6e6;
        var scale = Math.min(this.dpr > 1.2 ? 1.0 : 1.5, Math.sqrt(maxPix / (w * h)));
        this.simW = Math.max(64, Math.min(maxTex, Math.round(w * scale)));
        this.simH = Math.max(64, Math.min(maxTex, Math.round(h * scale)));
        this.groundScale = (this.simW / w) * this.dpr; // texeles por píxel CSS, fijo para que la trama no se mueva

        this.simulator = new Simulator(wgl, shaders, this.simW, this.simH);
        this.brush = new Brush(wgl, shaders, MAX_BRISTLES);
        this.brush.setBristleCount(MAX_BRISTLES);

        this.snapshots = [];
        for (var i = 0; i < HISTORY; i++) {
            var tex = wgl.buildTexture(wgl.RGBA, FRP_GL.paintType, this.simW, this.simH, null, wgl.CLAMP_TO_EDGE, wgl.CLAMP_TO_EDGE, wgl.LINEAR, wgl.LINEAR);
            wgl.framebufferTexture2D(this.framebuffer, wgl.FRAMEBUFFER, wgl.COLOR_ATTACHMENT0, wgl.TEXTURE_2D, tex, 0);
            wgl.clear(wgl.createClearState().bindFramebuffer(this.framebuffer), wgl.COLOR_BUFFER_BIT);
            this.snapshots.push(tex);
        }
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
        this.needsRedraw = true;
        this.needsPresent = true;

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
        this.canvas.width = cw;
        this.canvas.height = ch;

        var st = this.ui.stageRect();
        var m = st.width < 500 ? 10 : 22;
        var availW = Math.max(40, (st.width - 2 * m) * dpr);
        var availH = Math.max(40, (st.height - 2 * m) * dpr);
        if (initial) this.aspect = Math.min(1.6, Math.max(0.62, availW / availH));
        var w = availW, h = w / this.aspect;
        if (h > availH) { h = availH; w = h * this.aspect; }
        w = Math.round(w); h = Math.round(h);
        var left = Math.round(st.left * dpr + (st.width * dpr - w) / 2);
        var topPx = Math.round(st.top * dpr + (st.height * dpr - h) / 2);
        this.paintingRectangle = new Rectangle(left, ch - topPx - h, w, h);

        this.cssRect = { left: left / dpr, top: topPx / dpr, width: w / dpr, height: h / dpr };
        this.projection = ortho(0, cw, 0, ch, -5000, 5000);
        if (this.canvasTexture) wgl.deleteTexture(this.canvasTexture);
        this.canvasTexture = wgl.buildTexture(wgl.RGBA, wgl.UNSIGNED_BYTE, cw, ch, null, wgl.CLAMP_TO_EDGE, wgl.CLAMP_TO_EDGE, wgl.LINEAR, wgl.LINEAR);
        this.drawRoom();
        this.needsRedraw = true;
        if (this.ui.onLayout) this.ui.onLayout(this.cssRect);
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
    Taller.prototype.brushScale = function () { return this.size * this.dpr; };

    Taller.prototype.brushZ = function () {
        var f = this.penActive ? (1.35 - 0.7 * this.pressure) : 1.0;
        return BRUSH_HEIGHT * this.brushScale() * f;
    };

    /* ---------- entrada: dedo, lápiz o mouse ---------- */

    Taller.prototype.eventPos = function (e) {
        return { x: e.clientX * this.dpr, y: this.canvas.height - e.clientY * this.dpr };
    };

    Taller.prototype.bindEvents = function () {
        var self = this, c = this.canvas;
        c.addEventListener('pointerdown', function (e) {
            if (self.pointerId !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
            e.preventDefault();
            if (self.demo) self.stopDemo();
            self.pointerId = e.pointerId;
            try { c.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
            self.penActive = e.pointerType === 'pen';
            self.pressure = self.penActive ? (e.pressure || 0.5) : 0.5;
            var p = self.eventPos(e);
            self.brushX = p.x; self.brushY = p.y;
            self.saveSnapshot();
            self.painting = true;
            self.dirty = true;
            if (self.tool === 'pastel') {
                self.pastelLast = p;
                self.pastelPrev = null;
                self.pastelMoved = false;
            } else if (self.tool === 'difuminar') {
                self.smudgeLast = p;
            } else {
                self.brush.initialize(p.x, p.y, self.brushZ(), self.brushScale());
                self.brushInitialized = true;
            }
            if (self.ui.onStroke) self.ui.onStroke();
        });
        c.addEventListener('pointermove', function (e) {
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
            var events = (e.getCoalescedEvents && self.tool !== 'oleo') ? e.getCoalescedEvents() : [e];
            if (!events || !events.length) events = [e];
            for (var i = 0; i < events.length; i++) {
                var ev = events[i];
                if (self.penActive && ev.pressure) self.pressure = ev.pressure;
                var p = self.eventPos(ev);
                if (self.tool === 'pastel') {
                    var last = self.pastelLast;
                    if (Math.abs(p.x - last.x) + Math.abs(p.y - last.y) >= 1) {
                        self.pastelQueue.push([last.x, last.y, p.x, p.y, self.pastelMoved ? 'mid' : 'first', self.currentPastelPressure()]);
                        self.pastelPrev = last;
                        self.pastelLast = p;
                        self.pastelMoved = true;
                    }
                }
                if (self.tool === 'difuminar' && self.smudgeLast) {
                    var sl = self.smudgeLast;
                    if (Math.abs(p.x - sl.x) + Math.abs(p.y - sl.y) >= 1) {
                        self.smudgeQueue.push([sl.x, sl.y, p.x, p.y, self.penActive ? self.pressure : 0.5]);
                        self.smudgeLast = p;
                    }
                }
                self.brushX = p.x; self.brushY = p.y;
            }
        });
        var end = function (e) {
            if (e.pointerId !== self.pointerId) return;
            if (self.tool === 'pastel' && self.pastelLast) {
                var l = self.pastelLast, pr = self.pastelPrev;
                if (self.pastelMoved && pr) self.pastelQueue.push([pr.x, pr.y, l.x, l.y, 'end', self.currentPastelPressure()]);
                else self.pastelQueue.push([l.x, l.y, l.x, l.y, 'dot', self.currentPastelPressure()]);
            }
            self.pointerId = null;
            self.painting = false;
            self.pastelLast = null;
            self.smudgeLast = null;
            self.needsPresent = true;
        };
        c.addEventListener('pointerup', end);
        c.addEventListener('pointercancel', end);
        c.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && self.pointerId === null) { self.hovering = false; self.needsPresent = true; } });
        c.addEventListener('contextmenu', function (e) { e.preventDefault(); });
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
        var vel = SPLAT_VELOCITY_SCALE * alpha * this.texScale();
        this.simulator.splat(this.brush, Z_THRESHOLD * scale, this.paintingRectangle, color, SPLAT_RADIUS * scale, vel);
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
        var r = this.paintingRectangle, k = this.simW / r.width;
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
        }
        this.smudgeQueue.length = 0;
        this.needsRedraw = true;
    };

    Taller.prototype.drawPastel = function () {
        if (!this.pastelQueue.length) return;
        var r = this.paintingRectangle, k = this.simW / r.width;
        var radius = Math.max(1.5, this.size * this.dpr * 0.5 * k);
        var col = this.color;
        var base = wgl.createDrawState()
            .bindFramebuffer(this.framebuffer)
            .viewport(0, 0, this.simW, this.simH)
            .enable(wgl.BLEND)
            .blendEquation(wgl.FUNC_ADD)
            .blendFuncSeparate(wgl.SRC_ALPHA, wgl.ONE_MINUS_SRC_ALPHA, wgl.ZERO, wgl.ONE)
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
                    .uniform1f('u_tMin', lim[0])
                    .uniform1f('u_tMax', lim[1]);
                wgl.drawArrays(base, wgl.TRIANGLE_STRIP, 0, 4);
            }
        }
        this.pastelQueue.length = 0;
        this.needsRedraw = true;
    };

    /* ---------- cuadro por cuadro ---------- */

    Taller.prototype.update = function () {
        if (this.demo && this.pointerId === null) this.stepDemo();
        var brushTool = this.tool === 'oleo';
        var brushLive = brushTool && this.brushInitialized && (this.painting || this.hovering);

        if (brushLive) {
            this.brush.update(this.brushX, this.brushY, this.brushZ(), this.brushScale());
            this.needsPresent = true;
        }
        if (this.painting && this.tool === 'oleo') this.splatOil();
        this.drawPastel();
        this.drawSmudge();

        if (this.simulator.simulate()) this.needsRedraw = true;

        if (this.needsRedraw) {
            this.renderPainting();
            this.needsPresent = true;
        }
        if (!this.needsPresent) return;

        var out = wgl.createDrawState()
            .viewport(0, 0, this.canvas.width, this.canvas.height)
            .useProgram(this.outputProgram)
            .uniformTexture('u_input', 0, wgl.TEXTURE_2D, this.canvasTexture)
            .vertexAttribPointer(this.quad, 0, 2, wgl.FLOAT, wgl.FALSE, 0, 0);
        wgl.drawArrays(out, wgl.TRIANGLE_STRIP, 0, 4);

        if (brushLive && !this.demo) {
            var bd = wgl.createDrawState()
                .bindFramebuffer(null)
                .viewport(0, 0, this.canvas.width, this.canvas.height)
                .vertexAttribPointer(this.brush.brushTextureCoordinatesBuffer, 0, 2, wgl.FLOAT, wgl.FALSE, 0, 0)
                .useProgram(this.brushProgram)
                .bindIndexBuffer(this.brush.brushIndexBuffer)
                .uniform4f('u_color', 0.55, 0.55, 0.55, 1.0)
                .uniformMatrix4fv('u_projectionViewMatrix', false, this.projection)
                .enable(wgl.DEPTH_TEST)
                .enable(wgl.BLEND)
                .blendFunc(wgl.DST_COLOR, wgl.ZERO)
                .uniformTexture('u_positionsTexture', 0, wgl.TEXTURE_2D, this.brush.positionsTexture);
            wgl.drawElements(bd, wgl.LINES, this.brush.indexCount * this.brush.bristleCount / this.brush.maxBristleCount, wgl.UNSIGNED_SHORT, 0);
        }
        this.needsPresent = brushLive;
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
        if (clip.getArea() <= 0) { this.needsRedraw = false; return; }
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
        this.needsRedraw = false;
    };

    /* ---------- la mano invisible: pinceladas que se pintan solas ---------- */

    Taller.prototype.now = function () { return (window.performance && performance.now) ? performance.now() : Date.now(); };

    Taller.prototype.playDemo = function (strokes, onDone, fit) {
        if (this.demo) this.stopDemo();
        this.demo = {
            strokes: strokes, i: 0, ready: false, started: false, onDone: onDone || null, fit: fit || { y0: 0, ys: 1 },
            saved: { tool: this.tool, color: this.color.slice(), size: this.size, load: this.load, fluidity: this.fluidity }
        };
        this.simulator.fluidity = Math.min(this.fluidity, 0.74);   // la pintura se asienta antes: en teléfonos lentos no humea
    };

    Taller.prototype.stopDemo = function () {
        var d = this.demo;
        if (!d) return;
        this.demo = null;
        this.painting = false;
        this.penActive = false;
        this.tool = d.saved.tool; this.color = d.saved.color; this.size = d.saved.size; this.load = d.saved.load;
        this.fluidity = d.saved.fluidity; this.simulator.fluidity = d.saved.fluidity;
        this.needsPresent = true;
        if (d.onDone) d.onDone();
    };

    /* punto de la pincelada en t (0 a 1): curva suave por los puntos, o un arco */
    Taller.prototype.demoPoint = function (s, t) {
        var r = this.paintingRectangle, W = r.width, H = r.height, x, y;
        var fit = (this.demo && this.demo.fit) || { y0: 0, ys: 1 };
        if (s.spiral) {
            var sp = s.spiral, SR = sp[2] * Math.min(W, H), rr = SR * (0.15 + 0.85 * t), aa = sp[4] + sp[3] * 2 * Math.PI * t;
            x = sp[0] * W + Math.cos(aa) * rr;
            y = (fit.y0 + sp[1] * fit.ys) * H + Math.sin(aa) * rr;
        } else if (s.arc) {
            var R = s.arc[2] * Math.min(W, H), a = s.arc[3] + s.arc[4] * t;
            x = s.arc[0] * W + Math.cos(a) * R;
            y = (fit.y0 + s.arc[1] * fit.ys) * H + Math.sin(a) * R;
        } else {
            var P = s.pts, n = P.length - 1, f = t * n, i = Math.min(n - 1, Math.floor(f)), u = f - i;
            var p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n, i + 2)];
            var u2 = u * u, u3 = u2 * u;
            var cr = function (a0, a1, a2, a3) { return 0.5 * ((2 * a1) + (-a0 + a2) * u + (2 * a0 - 5 * a1 + 4 * a2 - a3) * u2 + (-a0 + 3 * a1 - 3 * a2 + a3) * u3); };
            x = cr(p0[0], p1[0], p2[0], p3[0]) * W;
            y = (fit.y0 + cr(p0[1], p1[1], p2[1], p3[1]) * fit.ys) * H;
        }
        return { x: r.left + x, y: r.bottom + (H - y) };
    };

    /* Avanza por cuadros, no por reloj: en un teléfono lento la bienvenida tarda más, pero sale igual
       que a sesenta cuadros por segundo (la pintura no alcanza a humear entre pasos del pincel). */
    Taller.prototype.stepDemo = function () {
        var d = this.demo, s = d.strokes[d.i], STEP = 1000 / 60;
        if (!s) { this.stopDemo(); return; }
        if (!d.ready) {
            d.ready = true;
            d.waitFrames = Math.round((s.wait || 160) / STEP);
            d.prog = 0;
            d.started = false;
            this.tool = 'oleo';
            this.color = s.color.slice();
            this.load = s.load;
            this.size = Math.max(6, Math.min(80, s.size * Math.min(this.cssRect.width, this.cssRect.height)));
            var L = 0, prev = this.demoPoint(s, 0);
            for (var k = 1; k <= 48; k++) { var q = this.demoPoint(s, k / 48); L += Math.hypot(q.x - prev.x, q.y - prev.y); prev = q; }
            d.len = Math.max(1, L);
        }
        if (d.waitFrames > 0) { d.waitFrames -= 1; return; }
        if (d.started) {
            var maxProg = (0.3 * this.brushScale()) / d.len / 2;
            d.prog = Math.min(1, d.prog + Math.min(STEP / s.dur, maxProg));
        }
        var t = d.prog;
        var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        var p = this.demoPoint(s, e);
        this.penActive = false;   // como un dedo: altura pareja, así el pincel no se abre en flor al apoyar
        this.brushX = p.x; this.brushY = p.y;
        if (!d.started) {
            this.brush.initialize(p.x, p.y, this.brushZ(), this.brushScale());
            this.brushInitialized = true;
            this.painting = true;
            this.dirty = true;
            d.started = true;
        }
        if (t >= 1) {
            this.painting = false;
            d.i += 1;
            d.ready = false;
        }
    };

    /* tela limpia y sin historia (al terminar la bienvenida) */
    Taller.prototype.clearAll = function () {
        this.simulator.clear();
        this.snapshotIndex = 0;
        this.undoing = false;
        this.maxRedoIndex = 0;
        this.dirty = false;
        this.needsRedraw = true;
        if (this.ui.onHistory) this.ui.onHistory(false, false);
    };

    /* ---------- deshacer ---------- */

    Taller.prototype.saveSnapshot = function () {
        if (this.snapshotIndex === HISTORY) {
            this.snapshots.push(this.snapshots.shift());
            this.snapshotIndex -= 1;
        }
        this.undoing = false;
        this.simulator.copyPaintTexture(this.snapshots[this.snapshotIndex]);
        this.snapshotIndex += 1;
        if (this.ui.onHistory) this.ui.onHistory(this.canUndo(), this.canRedo());
    };
    Taller.prototype.canUndo = function () { return this.snapshotIndex >= 1; };
    Taller.prototype.canRedo = function () { return this.undoing && this.snapshotIndex <= this.maxRedoIndex - 1; };
    Taller.prototype.undo = function () {
        if (!this.undoing) {
            this.saveSnapshot();
            this.undoing = true;
            this.snapshotIndex -= 1;
            this.maxRedoIndex = this.snapshotIndex;
        }
        if (this.canUndo()) {
            this.simulator.applyPaintTexture(this.snapshots[this.snapshotIndex - 1]);
            this.snapshotIndex -= 1;
        }
        this.needsRedraw = true;
        if (this.ui.onHistory) this.ui.onHistory(this.canUndo(), this.canRedo());
    };
    Taller.prototype.redo = function () {
        if (this.canRedo()) {
            this.simulator.applyPaintTexture(this.snapshots[this.snapshotIndex + 1]);
            this.snapshotIndex += 1;
        }
        this.needsRedraw = true;
        if (this.ui.onHistory) this.ui.onHistory(this.canUndo(), this.canRedo());
    };

    Taller.prototype.newCanvas = function (groundName) {
        this.saveSnapshot();
        this.simulator.clear();
        this.ground = GROUNDS[groundName] || GROUNDS.tela;
        this.groundName = groundName;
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

    Taller.prototype.exportCanvas = function (band) {
        var w = this.simW, h = this.simH;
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
        var px = new Uint8Array(w * h * 4);
        wgl.readPixels(wgl.createReadState().bindFramebuffer(fb), 0, 0, w, h, wgl.RGBA, wgl.UNSIGNED_BYTE, px);
        wgl.deleteTexture(tex);
        wgl.deleteFramebuffer(fb);

        var bandH = band ? Math.max(44, Math.round(w * 0.075)) : 0;
        var out = document.createElement('canvas');
        out.width = w; out.height = h + bandH;
        var ctx = out.getContext('2d');
        var img = ctx.createImageData(w, h);
        img.data.set(px);
        ctx.putImageData(img, 0, 0);
        if (band) {
            ctx.fillStyle = '#0A0A0A';
            ctx.fillRect(0, h, w, bandH);
            ctx.fillStyle = '#C4A24A';
            ctx.fillRect(0, h, w, Math.max(1, Math.round(bandH * 0.03)));
            var fs = Math.round(bandH * 0.36);
            ctx.textBaseline = 'middle';
            ctx.font = 'italic 400 ' + fs + 'px Fraunces, Georgia, serif';
            ctx.fillStyle = '#E2C57E';
            ctx.textAlign = 'left';
            ctx.fillText(band.left || '', Math.round(bandH * 0.45), h + bandH * 0.53);
            ctx.font = '300 ' + Math.round(fs * 0.78) + 'px Poppins, system-ui, sans-serif';
            ctx.fillStyle = '#A59C8C';
            ctx.textAlign = 'right';
            ctx.fillStyle = '#E2C57E';
            ctx.fillText(band.right || '', w - Math.round(bandH * 0.45), h + bandH * 0.53);
        }
        return out;
    };

    return Taller;
}());
