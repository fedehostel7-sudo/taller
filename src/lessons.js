/* Las clases. Cada paso dice qué hacer, deja lista la herramienta y puede mostrarlo en la tela con una mano invisible.
   Coordenadas de 0 a 1 desde arriba a la izquierda; el tamaño del pincel es relativo al lado corto de la tela.
   color: número en la paleta (0 blanco … 12 negro). Los textos se traducen en i18n.js. */
var TALLER_LESSONS = (function () {
    'use strict';
    var WHITE = 0, LEMON = 1, CADMIUM = 2, OCHRE = 3, RED = 4, CRIMSON = 5, SIENNA = 6, UMBER = 7, ULTRA = 8, CERULEAN = 9;
    function line(x0, y0, x1, y1, o) { return Object.assign({ pts: [[x0, y0], [(x0 + x1) / 2, (y0 + y1) / 2 - 0.006], [x1, y1]], dur: 1100 }, o || {}); }
    /* una franja de lado a lado, en tantas pasadas como pida la tela; [desde, hasta] de arriba abajo */
    function band(y0, y1, o) { return Object.assign({ band: [y0, y1], dur: 1300 }, o || {}); }
    /* destellos: trazos cortos y acostados, más gruesos cuanto más cerca, ninguno igual a otro. [x, y, medio largo] */
    function glints(list, o) {
        return list.map(function (r, i) {
            var s = i % 2 ? -1 : 1, near = Math.max(0, (r[1] - 0.55) / 0.45);
            return Object.assign({ pts: [[r[0] - s * r[2], r[1] + 0.0015 * s], [r[0], r[1] - 0.002], [r[0] + s * r[2], r[1]]], size: 0.0045 + 0.0060 * near + 0.0015 * (i % 3), taper: true }, o || {});
        });
    }
    /* varillas: de abajo hacia arriba, levantando rápido */
    function rods(list, o) {
        return list.map(function (r) { return Object.assign({ pts: [[r[0], r[1]], [(r[0] + r[2]) / 2 + (r[4] || 0), (r[1] + r[3]) / 2], [r[2], r[3]]], dur: 650, wait: 70 }, o || {}); });
    }
    return [
        {
            id: 'contraluz', ground: 'obra', title: 'Contraluz', about: 'Un cielo encendido detrás de algo oscuro.',
            steps: [
                { text: 'Ultramar arriba, de lado a lado, entrando y saliendo de la tela. Lo oscuro va lejos de la luz.', tool: 'oleo', color: ULTRA, size: 0.19, load: 0.5,
                    demo: [band(-0.02, 0.36)] },
                { text: 'Alizarina debajo, pisando el azul mientras está fresco. Donde se tocan sale violeta.', tool: 'oleo', color: CRIMSON, size: 0.17, load: 0.16,
                    demo: [band(0.28, 0.58)] },
                { text: 'Rojo cadmio, pisando la alizarina. El rojo separa el azul del amarillo: si se tocan, ensucian a verde.', tool: 'oleo', color: RED, size: 0.16, load: 0.14,
                    demo: [band(0.52, 0.78)] },
                { text: 'Amarillo cadmio abajo, donde está la luz. Entrecerrá los ojos: lo más claro tiene que estar pegado a lo más negro.', tool: 'oleo', color: CADMIUM, size: 0.16, load: 0.3,
                    demo: [band(0.74, 1.02)] }
            ]
        },
        {
            id: 'verdes', ground: 'tela', title: 'Tres verdes', about: 'El verde se fabrica, y un rojizo lo calma.',
            steps: [
                { text: 'El cielo: cerúleo con poca carga, para que respire la tela, y blanco hacia el horizonte.', tool: 'oleo', color: CERULEAN, size: 0.2, load: 0.13,
                    demo: [band(-0.02, 0.32), band(0.24, 0.45, { color: WHITE, load: 0.2 })] },
                { text: 'Todo el campo en amarillo limón, con poca carga.', tool: 'oleo', color: LEMON, size: 0.17, load: 0.1,
                    demo: [band(0.46, 1.04)] },
                { text: 'Ultramar encima, casi seco, mientras está fresco. Más azul lejos, nada cerca: el verde aparece solo.', tool: 'oleo', color: ULTRA, size: 0.17, load: 0.02,
                    demo: [band(0.44, 0.96, { load: 0.002, size: 0.12 })] },
                { text: 'Difuminar acostado, de lado a lado, hasta que los dos se unan. Tres verdes: uno frío lejos, uno medio, uno claro adelante.', tool: 'difuminar', size: 0.22, force: 0.7,
                    demo: [band(0.46, 1.04, { dur: 800 })] },
                { text: 'Siena adelante, casi sin carga, entrando desde afuera de la tela. El rojizo apaga el verde y deja de parecer un cartel.', tool: 'oleo', color: SIENNA, size: 0.1, load: 0.06,
                    demo: [{ pts: [[-0.12, 0.96], [0.45, 0.93], [1.12, 0.97]], dur: 1500 }, { pts: [[1.14, 0.80], [0.82, 0.812], [0.40, 0.842]], dur: 1100, load: 0.03, size: 0.05, taper: true }] }
            ]
        },
        {
            id: 'mar', ground: 'tela', title: 'Mar de tarde', about: 'El agua devuelve la luz del cielo.',
            steps: [
                { text: 'Alizarina arriba, con poca carga: que se vea la tela.', tool: 'oleo', color: CRIMSON, size: 0.2, load: 0.1,
                    demo: [band(-0.02, 0.34)] },
                { text: 'Amarillo cadmio hasta el horizonte, metiéndote en el rojo fresco. El naranja se hace solo.', tool: 'oleo', color: CADMIUM, size: 0.19, load: 0.11,
                    demo: [band(0.22, 0.525)] },
                { text: 'El mar no es azul puro: es el cielo oscurecido. Alizarina en el horizonte, para que el azul no toque el amarillo, y ultramar hacia abajo.', tool: 'oleo', color: ULTRA, size: 0.15, load: 0.36,
                    demo: [band(0.545, 0.66, { color: CRIMSON, load: 0.2, size: 0.07 }), band(0.605, 1.04, { load: 0.32 }), band(0.55, 1.04, { color: CRIMSON, load: 0.05, size: 0.12 })] },
                { text: 'Rojo cadmio suelto sobre el agua. El color del cielo aparece también abajo.', tool: 'oleo', color: RED, size: 0.02, load: 0.16,
                    demo: glints([[0.08, 0.60, 0.12], [0.83, 0.625, 0.14], [0.20, 0.675, 0.10], [0.94, 0.715, 0.12], [0.05, 0.77, 0.13], [0.79, 0.83, 0.12], [0.22, 0.905, 0.15], [0.93, 0.945, 0.12]], { dur: 520 }) },
                { text: 'El sol toca el horizonte. Su reflejo son trazos cortos que se abren y se separan a medida que vienen hacia vos.', tool: 'oleo', color: CADMIUM, size: 0.03, load: 0.9,
                    demo: [{ spiral: [0.5, 0.505, 0.05, 2.2, 0], dur: 1300, size: 0.045, color: WHITE }, { spiral: [0.5, 0.505, 0.055, 1.2, 0], dur: 700, size: 0.03, load: 0.25 }]
                        .concat(glints([[0.50, 0.562, 0.032], [0.492, 0.580, 0.022], [0.515, 0.597, 0.036], [0.478, 0.614, 0.020], [0.525, 0.633, 0.028], [0.490, 0.655, 0.050], [0.555, 0.676, 0.018], [0.470, 0.694, 0.026],
                            [0.520, 0.718, 0.052], [0.445, 0.742, 0.020], [0.535, 0.764, 0.034], [0.480, 0.792, 0.062], [0.585, 0.815, 0.022], [0.430, 0.842, 0.030], [0.525, 0.868, 0.058], [0.465, 0.905, 0.036], [0.590, 0.925, 0.026], [0.500, 0.962, 0.070]], { dur: 260, wait: 60 })) }
            ]
        },
        {
            id: 'pera', ground: 'papel', title: 'Pera a contraluz', about: 'Un borde duro, otro blando.',
            steps: [
                { text: 'El fondo entero en ultramar, con presión, en dos pasadas. Un fondo oscuro es lo que después enciende la pera.', tool: 'pastel', color: ULTRA, size: 0.2, force: 0.9,
                    demo: [band(-0.03, 0.8, { dur: 800 }), band(-0.09, 0.78, { dur: 800 })] },
                { text: 'La mesa, con sombra tostada y ocre encima, de lado a lado.', tool: 'pastel', color: UMBER, size: 0.17, force: 0.85,
                    demo: [band(0.78, 1.04, { dur: 800 }), band(0.80, 1.04, { dur: 800, color: OCHRE, force: 0.6 })] },
                { text: 'La pera entera en ocre. Llenala en redondo, siguiendo el volumen: una bola grande abajo, una chica arriba y el cuello que las une.', tool: 'pastel', color: OCHRE, size: 0.13, force: 1,
                    demo: [{ spiral: [0.5, 0.64, 0.19, 5, 0], dur: 2200 }, { spiral: [0.5, 0.64, 0.17, 5, 1], dur: 2000 }, { spiral: [0.51, 0.43, 0.075, 3.5, 0], dur: 1000 }, { spiral: [0.51, 0.43, 0.07, 3.5, 1], dur: 1000 }, { pts: [[0.42, 0.44], [0.385, 0.52], [0.34, 0.58]], dur: 500, size: 0.1 }, { pts: [[0.6, 0.44], [0.625, 0.52], [0.66, 0.58]], dur: 500, size: 0.1 }, { spiral: [0.505, 0.52, 0.1, 3.5, 0], dur: 1000 }] },
                { text: 'La luz entra por la izquierda: amarillo limón ahí, y no toques ese borde.', tool: 'pastel', color: LEMON, size: 0.1, force: 0.9,
                    demo: [{ spiral: [0.41, 0.63, 0.1, 3.5, 0], dur: 1300 }, { spiral: [0.47, 0.42, 0.045, 2.5, 0], dur: 700 }, { arc: [0.5, 0.64, 0.19, 2.5, 3.9], dur: 600, size: 0.06 }] },
                { text: 'Siena del lado de la sombra, y Difuminar solo en la unión. Borde duro en la luz, blando en la sombra.', tool: 'pastel', color: SIENNA, size: 0.1, force: 0.85,
                    demo: [{ arc: [0.5, 0.64, 0.19, -1.0, 1.7], dur: 900 }, { arc: [0.5, 0.64, 0.145, -0.9, 1.5], dur: 800 }, { arc: [0.51, 0.43, 0.07, -1.2, 1.3], dur: 600, size: 0.07 }, { arc: [0.5, 0.64, 0.2, -0.5, 1.4], dur: 600, size: 0.05, color: UMBER, force: 0.6 },
                        { tool: 'difuminar', size: 0.15, force: 0.7, arc: [0.5, 0.64, 0.1, -1.5, 2.0], dur: 700 }, { tool: 'difuminar', size: 0.15, force: 0.7, arc: [0.5, 0.64, 0.1, 2.0, -1.5], dur: 700 }, { tool: 'difuminar', size: 0.1, force: 0.6, pts: [[0.53, 0.38], [0.53, 0.46], [0.56, 0.54]], dur: 500 }, { tool: 'difuminar', size: 0.13, force: 0.5, spiral: [0.42, 0.63, 0.07, 2, 0], dur: 700 }] },
                { text: 'La sombra nace pegada a la base y se aclara al irse. El cabo, de un trazo. Un solo toque de blanco, donde la luz pega más.', tool: 'pastel', color: UMBER, size: 0.07, force: 0.95,
                    demo: [{ pts: [[0.38, 0.85], [0.55, 0.862], [0.72, 0.852]], dur: 700 }, { pts: [[0.42, 0.862], [0.62, 0.872], [0.82, 0.862]], dur: 700, force: 0.7 }, { pts: [[0.6, 0.875], [0.8, 0.88], [1.02, 0.872]], dur: 800, force: 0.4 }, { pts: [[0.515, 0.37], [0.515, 0.31], [0.55, 0.25]], dur: 500, size: 0.028, force: 1 }, { pts: [[0.515, 0.37], [0.517, 0.31], [0.55, 0.25]], dur: 500, size: 0.022, force: 1 }, { color: WHITE, spiral: [0.375, 0.59, 0.018, 1.5, 0], dur: 400, size: 0.04, force: 0.95 }] }
            ]
        },
        {
            id: 'varillas', ground: 'tela', title: 'Pasto de hierro', about: 'El gesto y el relieve. No se repasa.',
            steps: [
                { text: 'Un fondo de ocre con poca carga, y blanco encima, arriba, para que tenga aire. Difuminalo acostado.', tool: 'oleo', color: OCHRE, size: 0.2, load: 0.1,
                    demo: [band(0.3, 1.04), band(-0.02, 0.5, { color: WHITE, load: 0.25 }), band(0.25, 0.6, { tool: 'difuminar', size: 0.24, force: 0.75, dur: 700 })] },
                { text: 'Sombra tostada bien cargada. Varillas largas, de abajo hacia arriba, y levantá al final: la punta se afina sola.', tool: 'oleo', color: UMBER, size: 0.019, load: 1,
                    demo: rods([[0.36, 1.03, 0.12, 0.30, -0.04], [0.44, 1.03, 0.25, 0.15, -0.02], [0.47, 1.03, 0.41, 0.05, 0.01], [0.53, 1.03, 0.56, 0.09, -0.01], [0.55, 1.03, 0.72, 0.17, 0.02], [0.63, 1.03, 0.92, 0.34, 0.05], [0.39, 1.03, 0.02, 0.56, -0.06], [0.64, 1.03, 1.0, 0.60, 0.05], [0.50, 1.03, 0.33, 0.34, 0.03], [0.51, 1.03, 0.65, 0.31, -0.03]], { taper: true }) },
                { text: 'Más finas, con ultramar y con siena, cruzando las otras. La pintura se levanta donde se pisan.', tool: 'oleo', color: SIENNA, size: 0.013, load: 1,
                    demo: rods([[0.66, 1.03, 0.22, 0.36, 0.05], [0.34, 1.03, 0.62, 0.20, -0.04], [0.30, 1.03, 0.50, 0.26, -0.03], [0.70, 1.03, 0.36, 0.18, 0.05], [0.42, 1.03, 0.86, 0.46, -0.02], [0.58, 1.03, 0.08, 0.68, -0.02]], { taper: true }).concat(rods([[0.74, 1.03, 0.30, 0.44, 0.04], [0.26, 1.03, 0.70, 0.40, -0.04], [0.46, 1.03, 0.94, 0.70, 0.02], [0.56, 1.03, 0.17, 0.50, 0.01], [0.48, 1.03, 0.79, 0.28, -0.02]], { taper: true, color: ULTRA, size: 0.011 })) },
                { text: 'Tres filos de blanco, finos, donde pega la luz. Después probá «Al hierro», en el menú.', tool: 'oleo', color: WHITE, size: 0.007, load: 1,
                    demo: rods([[0.452, 0.72, 0.414, 0.12, 0.004], [0.612, 0.72, 0.716, 0.23, 0.006], [0.300, 0.70, 0.150, 0.39, -0.010]], { taper: true }) }
            ]
        }
    ];
}());
if (window.TALLER_CONFIG && window.TALLER_CONFIG.lessons) TALLER_LESSONS = window.TALLER_CONFIG.lessons;
