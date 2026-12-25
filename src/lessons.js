/* Las clases. Cada paso dice qué hacer, deja lista la herramienta y puede mostrarlo en la tela con una mano invisible.
   Coordenadas de 0 a 1 desde arriba a la izquierda; el tamaño del pincel es relativo al lado corto de la tela.
   color: número en la paleta (0 blanco … 12 negro). Los textos se traducen en i18n.js. */
var TALLER_LESSONS = (function () {
    'use strict';
    var WHITE = 0, LEMON = 1, CADMIUM = 2, OCHRE = 3, RED = 4, CRIMSON = 5, SIENNA = 6, UMBER = 7, ULTRA = 8, CERULEAN = 9, VIRIDIAN = 10, OLIVE = 11;
    function line(x0, y0, x1, y1, o) { return Object.assign({ pts: [[x0, y0], [(x0 + x1) / 2, (y0 + y1) / 2 - 0.006], [x1, y1]], dur: 1100 }, o || {}); }
    /* una franja de lado a lado, en tantas pasadas como pida la tela; [desde, hasta] de arriba abajo */
    function band(y0, y1, o) { return Object.assign({ band: [y0, y1], dur: 1300 }, o || {}); }
    function petals(cx, cy, r, n, rot, o) {
        var out = [];
        for (var i = 0; i < n; i++) out.push(Object.assign({ ray: [cx, cy, r * 0.32, r, rot + i / n * 2 * Math.PI], dur: 420, wait: 60 }, o || {}));
        return out;
    }
    /* difuminar en círculos sobre un punto */
    function rub(cx, cy) {
        return [0, 1.6, 3.2].map(function (a) { return { tool: 'difuminar', size: 0.17, force: 0.9, spiral: [cx, cy, 0.12, 2.5, a], dur: 1100 }; });
    }
    /* una nube: copetes redondos arriba y una base chata */
    function cloud(cx, cy, w) {
        return [[-0.32, 0, 0.2], [-0.08, -0.16, 0.26], [0.2, -0.08, 0.22], [0.4, 0.03, 0.14]].map(function (p) {
            return { spiral: [cx + p[0] * w, cy + p[1] * w * 0.6, p[2] * w, 1.6, 2.5], size: w * 0.24, dur: 700, wait: 80 };
        }).concat([{ pts: [[cx - w * 0.5, cy + w * 0.12], [cx, cy + w * 0.11], [cx + w * 0.52, cy + w * 0.12]], size: w * 0.16, dur: 700 }]);
    }
    return [
        {
            id: 'mezcla', ground: 'tela', title: 'El verde que no viene en el pomo', about: 'Mezclar sobre la tela, con la pintura fresca.',
            steps: [
                { text: 'Con azul cerúleo, una franja ancha de lado a lado. Sin levantar el dedo.', tool: 'oleo', color: CERULEAN, size: 0.2, load: 0.6,
                    demo: [line(-0.04, 0.4, 1.04, 0.4, { dur: 1800 })] },
                { text: 'Amarillo limón encima, con poca carga y antes de que se asiente. Donde se tocan aparece el verde.', tool: 'oleo', color: LEMON, size: 0.17, load: 0.12,
                    demo: [line(-0.04, 0.5, 1.04, 0.48, { dur: 1800 }), line(1.04, 0.43, -0.04, 0.45, { dur: 1800 })] },
                { text: 'Un toque de rojo cadmio en una punta, y encima Difuminar en círculos: el verde se apaga. Así se hace un verde de hoja y no uno de cartel.', tool: 'oleo', color: RED, size: 0.09, load: 0.05,
                    demo: [line(0.7, 0.44, 0.84, 0.45, { dur: 380 })].concat(rub(0.77, 0.44)) },
                { text: 'Lo mismo con blanco en la otra punta: el verde se aclara. Con cuatro pomos ya tenés diez colores.', tool: 'oleo', color: WHITE, size: 0.09, load: 0.2,
                    demo: [line(0.16, 0.44, 0.3, 0.45, { dur: 420 })].concat(rub(0.23, 0.44)) }
            ]
        },
        {
            id: 'cielo', ground: 'tela', title: 'Un cielo en tres pasadas', about: 'De lo oscuro a lo claro, y las nubes al final.',
            steps: [
                { text: 'Arriba, azul ultramar. El cielo es más oscuro sobre tu cabeza que en el horizonte.', tool: 'oleo', color: ULTRA, size: 0.2, load: 0.6,
                    demo: [band(0, 0.36)] },
                { text: 'Más abajo, cerúleo, pisando apenas el borde del ultramar.', tool: 'oleo', color: CERULEAN, size: 0.2, load: 0.35,
                    demo: [band(0.33, 0.72)] },
                { text: 'Cerca del horizonte, blanco con poca carga sobre el celeste. Ahí hay más aire entre vos y el cielo.', tool: 'oleo', color: WHITE, size: 0.2, load: 0.2,
                    demo: [band(0.64, 1)] },
                { text: 'Con Difuminar, pasá de lado a lado por las uniones hasta que no se vea dónde termina un azul y empieza el otro.', tool: 'difuminar', size: 0.24, force: 0.7,
                    demo: [band(0.24, 0.46, { dur: 900 }), band(0.58, 0.8, { dur: 900 })] },
                { text: 'Las nubes, con blanco bien cargado y toques cortos. Redondas arriba, chatas abajo.', tool: 'oleo', color: WHITE, size: 0.07, load: 0.8,
                    demo: cloud(0.36, 0.5, 0.34).concat(cloud(0.76, 0.28, 0.2)) }
            ]
        },
        {
            id: 'mar', ground: 'tela', title: 'Atardecer en el mar', about: 'El horizonte, el sol y su reflejo.',
            steps: [
                { text: 'El cielo empieza arriba, con rojo cadmio y muy poca carga: que se vea la tela.', tool: 'oleo', color: RED, size: 0.2, load: 0.1,
                    demo: [band(0, 0.36)] },
                { text: 'Seguí hacia abajo con amarillo cadmio, metiéndote en el rojo todavía fresco. El naranja se hace solo.', tool: 'oleo', color: CADMIUM, size: 0.2, load: 0.09,
                    demo: [band(0.2, 0.58)] },
                { text: 'El horizonte manda. Azul ultramar en una línea derecha, un poco más abajo de la mitad, y de ahí hasta el borde.', tool: 'oleo', color: ULTRA, size: 0.14, load: 0.6,
                    demo: [band(0.56, 0.86)] },
                { text: 'El sol, en espiral y desde adentro, con blanco y mucha carga. Lo más claro del cuadro.', tool: 'oleo', color: WHITE, size: 0.05, load: 0.9,
                    demo: [{ spiral: [0.5, 0.4, 0.075, 2.3, 0], dur: 1800 }] },
                { text: 'El reflejo son pinceladas cortas y acostadas, justo debajo del sol, cada una más angosta que la anterior.', tool: 'oleo', color: CADMIUM, size: 0.016, load: 0.9,
                    demo: [[0.61, 0.12], [0.655, 0.085], [0.7, 0.095], [0.745, 0.05], [0.79, 0.055]].map(function (r, i) { return line(0.5 - r[1] + (i % 2) * 0.02, r[0], 0.5 + r[1] + (i % 2) * 0.02, r[0], { dur: 460 }); }) },
                { text: 'La costa, con sombra tostada, de una sola pasada.', tool: 'oleo', color: UMBER, size: 0.17, load: 0.7,
                    demo: [{ pts: [[-0.05, 0.93], [0.3, 0.9], [0.6, 0.95], [1.05, 0.92]], dur: 2000 }] }
            ]
        },
        {
            id: 'pera', ground: 'papel', title: 'Una pera al pastel', about: 'Luz, sombra y difumino sobre papel.',
            steps: [
                { text: 'El volumen antes que el borde: llená la forma con amarillo limón, en círculos. Una bola grande abajo y una chica arriba.', tool: 'pastel', color: LEMON, size: 0.13, force: 0.75,
                    demo: [{ spiral: [0.5, 0.6, 0.18, 4, 0], dur: 3000 }, { spiral: [0.5, 0.36, 0.08, 3, 0], dur: 1500 }, { arc: [0.5, 0.48, 0.09, 0, 6.3], dur: 900 }] },
                { text: 'La luz viene de la izquierda. Verde oliva del lado derecho, siguiendo la curva.', tool: 'pastel', color: OLIVE, size: 0.09, force: 0.65,
                    demo: [{ arc: [0.5, 0.6, 0.2, -1.1, 2.6], dur: 1300 }, { arc: [0.5, 0.6, 0.15, -1.0, 2.4], dur: 1100 }, { arc: [0.5, 0.36, 0.1, -1.3, 2.3], dur: 700 }] },
                { text: 'Con Difuminar, llevá el verde hacia el amarillo. Ahí se vuelve redonda.', tool: 'difuminar', size: 0.13, force: 0.6,
                    demo: [{ tool: 'difuminar', arc: [0.5, 0.6, 0.14, -1.2, 2.9], dur: 900 }, { tool: 'difuminar', arc: [0.5, 0.6, 0.14, 1.7, -2.9], dur: 900 }, { tool: 'difuminar', arc: [0.5, 0.37, 0.07, -1.3, 2.4], dur: 600 }] },
                { text: 'La sombra en la mesa, con ultramar y poca presión. Sin sombra, la pera flota.', tool: 'pastel', color: ULTRA, size: 0.08, force: 0.4,
                    demo: [line(0.46, 0.83, 0.86, 0.81, { dur: 900 }), line(0.84, 0.845, 0.5, 0.86, { dur: 900 })] },
                { text: 'El cabo con sombra tostada, y un toque de blanco donde pega la luz.', tool: 'pastel', color: UMBER, size: 0.025, force: 1,
                    demo: [{ pts: [[0.5, 0.28], [0.51, 0.23], [0.535, 0.18]], dur: 500 }, { color: WHITE, size: 0.05, spiral: [0.44, 0.54, 0.03, 1.5, 0], dur: 500 }] }
            ]
        },
        {
            id: 'relieve', ground: 'tela', title: 'Flores con relieve', about: 'Pintura cargada, un pétalo por pincelada.',
            steps: [
                { text: 'Los tallos primero, con verde viridián y de abajo hacia arriba.', tool: 'oleo', color: VIRIDIAN, size: 0.028, load: 0.9,
                    demo: [{ pts: [[0.47, 0.97], [0.41, 0.72], [0.3, 0.38]], dur: 900 }, { pts: [[0.5, 0.97], [0.52, 0.65], [0.55, 0.24]], dur: 900 }, { pts: [[0.53, 0.97], [0.62, 0.72], [0.76, 0.48]], dur: 900 }] },
                { text: 'Carga al máximo y rojo cadmio. Cada pétalo es una pincelada corta, del centro hacia afuera.', tool: 'oleo', color: RED, size: 0.06, load: 0.85,
                    demo: petals(0.3, 0.36, 0.15, 6, 0.2) },
                { text: 'Las otras dos, en alizarina y en amarillo. No repases: el relieve está en la pincelada que quedó.', tool: 'oleo', color: CRIMSON, size: 0.06, load: 0.85,
                    demo: petals(0.55, 0.22, 0.14, 6, 0.5).concat(petals(0.76, 0.46, 0.13, 6, 0, { color: CADMIUM })) },
                { text: 'El centro, con toques de ocre. Acercá la tela con dos dedos y mirá la pintura de cerca.', tool: 'oleo', color: OCHRE, size: 0.035, load: 1,
                    demo: [{ spiral: [0.3, 0.36, 0.018, 1.2, 0], dur: 350 }, { spiral: [0.55, 0.22, 0.018, 1.2, 0], dur: 350 }, { spiral: [0.76, 0.46, 0.018, 1.2, 0], dur: 350, color: SIENNA }] }
            ]
        }
    ];
}());
if (window.TALLER_CONFIG && window.TALLER_CONFIG.lessons) TALLER_LESSONS = window.TALLER_CONFIG.lessons;
