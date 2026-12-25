/* A sculpture that stands on the canvas while the paint goes behind it. Its lines come from TALLER_CONFIG.work;
   its mirrors reflect whatever is being painted.
   Una escultura parada sobre la tela: la pintura pasa por detrás y sus espejos reflejan lo que se va pintando. */
var TallerWork = (function () {
    'use strict';

    /* lo que ve un espejo convexo parado en la sala: la pared, dos ventanas, la lámpara y el piso que se curva */
    var hall = null, hallPhoto = null;
    function around(photo) {
        if (hall && hallPhoto === !!(photo && photo.naturalWidth)) return hall;
        hallPhoto = !!(photo && photo.naturalWidth);
        hall = document.createElement('canvas'); hall.width = hall.height = 240;
        var c = hall.getContext('2d'), g, i;
        c.save(); c.filter = 'blur(0.6px)'; wall(c, 240, 190, photo, 0.62); c.restore();
        c.fillStyle = 'rgba(8,8,10,.35)'; c.fillRect(0, 0, 240, 240);
        [[34, 62, 40, 88], [80, 58, 34, 92]].forEach(function (w) {
            g = c.createLinearGradient(0, w[1], 0, w[1] + w[3]); g.addColorStop(0, '#f4f9ff'); g.addColorStop(1, '#a9c3dc');
            c.fillStyle = g; c.beginPath(); c.moveTo(w[0], w[1] + 7); c.quadraticCurveTo(w[0] + w[2] / 2, w[1] - 3, w[0] + w[2], w[1] + 2); c.lineTo(w[0] + w[2] + 2, w[1] + w[3]); c.quadraticCurveTo(w[0] + w[2] / 2, w[1] + w[3] + 6, w[0] - 4, w[1] + w[3] + 2); c.fill();
            c.strokeStyle = '#1c1815'; c.lineWidth = 3; c.beginPath(); c.moveTo(w[0] + w[2] / 2, w[1]); c.lineTo(w[0] + w[2] / 2, w[1] + w[3] + 4); c.moveTo(w[0], w[1] + w[3] * 0.45); c.lineTo(w[0] + w[2], w[1] + w[3] * 0.43); c.stroke();
        });
        c.fillStyle = '#33241a'; c.beginPath(); c.moveTo(0, 176); c.quadraticCurveTo(120, 146, 240, 176); c.lineTo(240, 240); c.lineTo(0, 240); c.fill();
        c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1.6;
        for (i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(120 + i * 15, 161 + i * i * 0.35); c.lineTo(120 + i * 46, 240); c.stroke(); }
        g = c.createLinearGradient(40, 170, 90, 240); g.addColorStop(0, 'rgba(214,232,250,.55)'); g.addColorStop(1, 'rgba(214,232,250,0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(44, 172); c.lineTo(112, 163); c.lineTo(132, 240); c.lineTo(20, 240); c.fill();
        return hall;
    }

    /* The drawing is 1000 units tall, x = 0 is its axis. Here is where it stands on a canvas of that size. */
    function place(W, box) {
        var h = Math.min(box.h * 0.88, box.w * 0.9 * 1000 / (W.width || 400)), k = h / 1000;
        return { k: k, x: box.x + box.w / 2, y: box.y + box.h * 0.955 - h };
    }

    /* smooth line through the points */
    function trace(c, pts, side) {
        c.moveTo(pts[0][0] * side, pts[0][1]);
        for (var i = 0; i < pts.length - 1; i++) {
            var a = pts[i - 1] || pts[i], b = pts[i], d = pts[i + 1], e = pts[i + 2] || d;
            c.bezierCurveTo((b[0] + (d[0] - a[0]) / 6) * side, b[1] + (d[1] - a[1]) / 6, (d[0] - (e[0] - b[0]) / 6) * side, d[1] - (e[1] - b[1]) / 6, d[0] * side, d[1]);
        }
    }

    function shapes(c, W, paint) {
        (W.bars || []).forEach(function (b) {
            (b.twin ? [1, -1] : [1]).forEach(function (side) {
                c.beginPath();
                trace(c, b.pts, side);
                paint('bar', b.width);
            });
        });
        (W.plates || []).forEach(function (p) {
            c.beginPath();
            p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); });
            c.closePath();
            paint('plate');
        });
    }

    /* grano y manchas de óxido: una textura chica que se repite sobre el hierro */
    var grain = null;
    function rusty() {
        if (grain) return grain;
        var c, i, r = 7;
        function rnd() { r = (r * 16807) % 2147483647; return r / 2147483647; }
        grain = document.createElement('canvas'); grain.width = grain.height = 96; c = grain.getContext('2d');
        for (i = 0; i < 900; i++) {
            c.fillStyle = ['rgba(176,92,38,.34)', 'rgba(14,9,7,.5)', 'rgba(226,190,140,.22)', 'rgba(92,46,24,.5)'][i % 4];
            c.beginPath(); c.arc(rnd() * 96, rnd() * 96, 0.4 + rnd() * rnd() * 2.6, 0, 7); c.fill();
        }
        return grain;
    }
    /* cordón de soldadura: escamas una arriba de otra, a lo largo de (dx, dy) */
    function weld(c, x, y, dx, dy, r) {
        for (var i = -3; i <= 3; i++) {
            var px = x + dx * i * r * 0.5, py = y + dy * i * r * 0.5, g = c.createRadialGradient(px - r * 0.35, py - r * 0.4, 0, px, py, r);
            g.addColorStop(0, '#d9cdbd'); g.addColorStop(0.35, '#8b7a68'); g.addColorStop(0.8, '#3a2a20'); g.addColorStop(1, '#120d0a');
            c.fillStyle = g; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill();
        }
    }

    /* El hierro tiene bulto: canto oscuro, cuerpo, luz de arriba a la izquierda, óxido y soldadura en cada unión. */
    function iron(c, W, box, lit) {   // lit: de 0 a 1, cuánto se aclara cuando el fondo es chapa oscura
        var p = place(W, box), half = (W.width || 400) / 2 + 14, layer = document.createElement('canvas'), d;
        lit = lit || 0;
        layer.width = Math.max(2, Math.ceil(half * 2 * p.k)); layer.height = Math.max(2, Math.ceil(1024 * p.k));
        d = layer.getContext('2d');
        d.translate(half * p.k, 12 * p.k); d.scale(p.k, p.k);
        d.lineCap = 'round'; d.lineJoin = 'round';
        function tone(a, b) { return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * lit); }).join(',') + ')'; }
        function pass(color, wide, dx, dy, flat) {
            d.save(); d.translate(dx, dy); d.strokeStyle = color;
            shapes(d, W, function (kind, width) {
                if (kind === 'bar') { d.lineWidth = width * wide; d.stroke(); return; }
                if (flat) { d.fillStyle = color; d.fill(); }
            });
            d.restore();
        }
        pass(tone([15, 11, 9], [14, 14, 16]), 1.06, 0, 0, true);
        // las chapas: la cara, con la luz que cruza de izquierda a derecha
        d.save();
        shapes(d, W, function (kind) {
            if (kind !== 'plate') return;
            var g = d.createLinearGradient(-17, 0, 17, 0);
            g.addColorStop(0, tone([148, 106, 74], [150, 154, 162])); g.addColorStop(0.16, tone([92, 58, 38], [86, 89, 96]));
            g.addColorStop(0.62, tone([60, 38, 26], [54, 56, 62])); g.addColorStop(0.86, tone([30, 20, 15], [24, 25, 28])); g.addColorStop(1, tone([84, 56, 38], [118, 121, 128]));
            d.fillStyle = g; d.fill();
            d.strokeStyle = 'rgba(255,222,180,' + (0.28 + 0.3 * lit) + ')'; d.lineWidth = 1.4; d.stroke();
        });
        d.restore();
        pass(tone([66, 42, 29], [52, 54, 59]), 0.80, -0.6, -0.5);
        pass(tone([128, 84, 55], [104, 107, 114]), 0.46, -1.5, -1.0);
        pass(tone([232, 190, 146], [255, 253, 246]), 0.15, -2.6, -1.6);
        d.globalCompositeOperation = 'source-atop';
        d.globalAlpha = 0.85 - 0.60 * lit;
        d.fillStyle = d.createPattern(rusty(), 'repeat');
        d.fillRect(-half, -12, half * 2, 1024);
        d.globalAlpha = 1; d.globalCompositeOperation = 'source-over';
        (W.bars || []).forEach(function (b, i) {
            if (!i) return;
            [b.pts[0], b.pts[b.pts.length - 1]].forEach(function (q) { (b.twin ? [1, -1] : [1]).forEach(function (side) { weld(d, q[0] * side, q[1], 0.25 * side, 0.97, b.width * 0.46); }); });
        });
        c.save();
        c.beginPath(); c.rect(box.x, box.y, box.w, box.h); c.clip();
        c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 12 * p.k; c.shadowOffsetX = 9 * p.k; c.shadowOffsetY = 11 * p.k;
        c.drawImage(layer, p.x - half * p.k, p.y - 12 * p.k);
        c.restore();
    }

    /* A convex mirror: rings that take in more of the canvas the closer they are to the rim, left and right swapped.
       look: from -1 to 1, where the viewer stands; the reflection slides with it. */
    function mirrors(c, W, box, src, from, look) {
        var p = place(W, box), RINGS = 12, sx = from.w / box.w, sy = from.h / box.h, lx = look ? look.x : 0, ly = look ? look.y : 0;
        (W.mirrors || []).forEach(function (m) {
            var x = p.x + m[0] * p.k, y = p.y + m[1] * p.k, r = m[2] * p.k, i, t, f, g, rim;
            c.save();
            c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
            c.fillStyle = '#4c4a47'; c.fillRect(x - r, y - r, 2 * r, 2 * r);
            for (i = RINGS; i > 0; i--) {
                t = i / RINGS; f = box.w * 0.46 * (0.45 * t + 0.55 * t * t * t);
                c.save();
                c.beginPath(); c.arc(x, y, r * t, 0, 7); c.clip();
                c.translate(x, y); c.scale(-1, 1);
                // lo que cae fuera de la tela se dobla hacia adentro
                var cx = Math.max(box.x + f, Math.min(box.x + box.w - f, x + lx * box.w * 0.42 * (1.15 - t))), cy = Math.max(box.y + f, Math.min(box.y + box.h - f, y + ly * box.w * 0.42 * (1.15 - t)));
                c.drawImage(src, from.x + (cx - f - box.x) * sx, from.y + (cy - f - box.y) * sy, 2 * f * sx, 2 * f * sy, -r * t, -r * t, 2 * r * t, 2 * r * t);
                c.restore();
            }
            if (look && look.empty > 0) {
                c.save(); c.globalAlpha = look.empty;
                c.drawImage(around(look.photo), x - r * (1.18 + 0.17 * lx), y - r * (1.18 + 0.17 * ly), r * 2.36, r * 2.36);
                c.restore();
            }
            g = c.createLinearGradient(x - r * 0.7, y - r, x + r * 0.6, y + r);
            g.addColorStop(0, 'rgba(255,255,255,.30)'); g.addColorStop(0.32, 'rgba(255,255,255,.04)');
            g.addColorStop(0.62, 'rgba(10,16,24,.12)'); g.addColorStop(1, 'rgba(10,16,24,.5)');
            c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
            // la lámpara, que corre por el vidrio
            var hx = x - r * (0.42 + 0.34 * lx), hy = y - r * (0.52 + 0.30 * ly);
            g = c.createRadialGradient(hx, hy, 0, hx, hy, r * 0.34);
            g.addColorStop(0, 'rgba(255,246,226,.95)'); g.addColorStop(0.22, 'rgba(255,236,200,.55)'); g.addColorStop(1, 'rgba(255,226,180,0)');
            c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
            // la sombra del aro sobre el vidrio
            g = c.createRadialGradient(x, y, r * 0.78, x, y, r);
            g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)');
            c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
            c.restore();
            rim = c.createLinearGradient(x - r, y - r, x + r, y + r);
            rim.addColorStop(0, '#d8c3a6'); rim.addColorStop(0.3, '#6d4c36'); rim.addColorStop(0.7, '#20150f'); rim.addColorStop(1, '#8a6a4e');
            c.lineWidth = Math.max(1.4, r * 0.11); c.strokeStyle = rim;
            c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
        });
    }

    /* La pared de la sala. photo: una foto con la lámpara arriba y al medio; sin foto, se dibuja. lamp: a qué altura del ancho cae la luz. */
    function wall(c, w, h, photo, lamp) {
        var at = w * (lamp === undefined ? 0.5 : lamp), g, s;
        if (photo && photo.complete && photo.naturalWidth) {
            s = Math.max(2 * Math.max(at, w - at) / photo.naturalWidth, h / photo.naturalHeight);
            c.drawImage(photo, at - photo.naturalWidth * s / 2, 0, photo.naturalWidth * s, photo.naturalHeight * s);
            return;
        }
        g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a2622'); g.addColorStop(1, '#3a342d');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        g = c.createRadialGradient(at, 0, 0, at, h * 0.2, w * 0.8);
        g.addColorStop(0, 'rgba(255,214,150,.75)'); g.addColorStop(0.45, 'rgba(255,206,146,.2)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
    }

    /* La sala: la pared, el piso, la obra colgada que se aleja (k de 0 a 1), la escultura parada al lado y la chapita. */
    function room(c, w, h, art, k, W, place, photo, who) {
        var floor = h * 0.83, s = 1 - k * (W ? 0.46 : 0.32), aw = w * s, ah = h * s, ax = (w - aw) * (W ? 0.5 - 0.39 * k : 0.5), ay = (h - ah) * 0.5 * (1 - k) + h * (W ? 0.13 : 0.09) * k, g;
        ay = Math.min(ay, (floor - ah - h * 0.07) * k + (h - ah) * (1 - k));
        c.save(); c.beginPath(); c.rect(0, 0, w, floor); c.clip(); wall(c, w, floor, photo, W ? 0.34 : 0.5); c.restore();
        g = c.createLinearGradient(0, floor * 0.6, 0, floor); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)');
        c.fillStyle = g; c.fillRect(0, 0, w, floor);
        // el piso, con el reflejo de lo que tiene encima
        g = c.createLinearGradient(0, floor, 0, h); g.addColorStop(0, '#15130f'); g.addColorStop(1, '#2a2620');
        c.fillStyle = g; c.fillRect(0, floor, w, h - floor);
        function mirror(alpha, draw) {
            c.save(); c.globalAlpha = alpha; c.beginPath(); c.rect(0, floor, w, h - floor); c.clip();
            c.translate(0, 2 * floor); c.scale(1, -1); draw(); c.restore();
        }
        mirror(0.16 * k, function () { c.drawImage(art, ax, ay, aw, ah); });
        // la obra: bastidor, sombra del lado de abajo y la luz de la lámpara que la baña
        c.save(); c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = w * 0.045 * k; c.shadowOffsetY = w * 0.026 * k;
        c.fillStyle = '#0e0c0a'; c.fillRect(ax - w * 0.006 * k, ay - w * 0.006 * k, aw + w * 0.012 * k, ah + w * 0.012 * k); c.restore();
        c.drawImage(art, ax, ay, aw, ah);
        g = c.createLinearGradient(0, ay, 0, ay + ah); g.addColorStop(0, 'rgba(255,206,130,' + 0.16 * k + ')'); g.addColorStop(0.4, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + 0.24 * k + ')');
        c.fillStyle = g; c.fillRect(ax, ay, aw, ah);
        if (W) {
            var bw = w * 0.35, box = { x: w - bw - w * 0.012, y: h * 0.18, w: bw, h: h * 0.735 }, side = document.createElement('canvas'), foot;
            side.width = w; side.height = h;
            iron(side.getContext('2d'), W, box, 0); mirrors(side.getContext('2d'), W, box, art, { x: 0, y: 0, w: w, h: h });
            foot = box.y + box.h * 0.955;
            c.save(); c.globalAlpha = Math.max(0, Math.min(1, k * 2.2 - 1));
            // apoyada: sombra corta y pegada al pie
            g = c.createRadialGradient(0, 0, 0, 0, 0, bw * 0.42); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
            c.save(); c.translate(box.x + bw / 2, foot + h * 0.003); c.scale(1, 0.13); c.fillStyle = g; c.fillRect(-bw, -bw, 2 * bw, 2 * bw); c.restore();
            c.save(); c.globalAlpha *= 0.16; c.beginPath(); c.rect(0, foot, w, h - foot); c.clip(); c.translate(0, 2 * foot); c.scale(1, -1); c.drawImage(side, 0, 0); c.restore();
            c.drawImage(side, 0, 0);
            c.restore();
        }
        if (place || who) {
            c.save(); c.globalAlpha = Math.max(0, k * 3 - 2);
            var f = Math.max(9, w * 0.020), year = new Date().getFullYear(), rows = [who || place, who && place ? place + ', ' + year : String(year)], pw, px, py = ay + ah + h * 0.02;
            c.font = '600 ' + f + 'px Poppins, Helvetica, sans-serif'; pw = c.measureText(rows[0]).width;
            c.font = '400 ' + f * 0.82 + 'px Poppins, Helvetica, sans-serif'; pw = Math.min(aw, Math.max(pw, c.measureText(rows[1]).width) + f * 1.8);
            px = ax + aw - pw;
            c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = f * 0.5; c.shadowOffsetY = f * 0.2;
            g = c.createLinearGradient(px, py, px + pw, py + f * 3); g.addColorStop(0, '#e6cc8e'); g.addColorStop(0.5, '#b8924a'); g.addColorStop(1, '#d9ba75');
            c.fillStyle = g; c.fillRect(px, py, pw, f * 3.1);
            c.shadowColor = 'transparent'; c.fillStyle = '#1b140c'; c.textBaseline = 'middle'; c.textAlign = 'left';
            c.font = '600 ' + f + 'px Poppins, Helvetica, sans-serif'; c.fillText(rows[0], px + f * 0.9, py + f * 1.05, pw - f * 1.8);
            c.font = '400 ' + f * 0.82 + 'px Poppins, Helvetica, sans-serif'; c.fillText(rows[1], px + f * 0.9, py + f * 2.2, pw - f * 1.8);
            c.restore();
        }
    }

    return {
        room: room, wall: wall, iron: iron, mirrors: mirrors,
        draw: function (c, W, box, src, from, lit, look) { iron(c, W, box, lit); mirrors(c, W, box, src, from, look); }
    };
}());
