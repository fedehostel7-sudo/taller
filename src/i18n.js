/* Spanish is the source language; this file holds the English. To add a language, add another table. */
var TallerI18n = (function () {
    'use strict';
    var EN = {
        'Tela para pintar': 'Canvas to paint on',
        'Deshacer': 'Undo', 'Rehacer': 'Redo', 'Guardar': 'Save',
        'Pintar a partir de una foto': 'Paint from a photo', 'Tela nueva': 'New canvas',
        'Quitar el modelo': 'Remove the reference', 'Modelo': 'Reference',
        'Herramientas': 'Tools', 'Material': 'Medium',
        'Óleo': 'Oil', 'Pastel': 'Pastel', 'Difuminar': 'Smudge', 'Colores': 'Colours',
        'Tamaño': 'Size', 'Carga': 'Load', 'Fluidez': 'Flow', 'Presión': 'Pressure', 'Fuerza': 'Strength',
        'Óleo y pastel en el navegador': 'Oil and pastel in the browser',
        'Taller de pintura': 'Painting studio',
        'Óleo con cuerpo y pastel seco.': 'Oil with body, and dry pastel.',
        'El pincel tiene cerdas y los colores se mezclan húmedos sobre el lino, como en la paleta. Pintá con el dedo, el lápiz o el mouse; lo que pintes, te lo llevás.':
            'The brush has bristles and the colours mix wet on the linen, as they do on a palette. Paint with a finger, a pencil or the mouse; what you paint is yours to keep.',
        'Empezar a pintar': 'Start painting',
        'Motor de óleo: Fluid Paint, de David Li (licencia MIT).': 'Oil engine: Fluid Paint, by David Li (MIT licence).',
        '¿Sobre qué pintás?': 'What are you painting on?',
        'Lino': 'Linen', 'Papel': 'Paper',
        'Para óleo: la trama se siente bajo la pintura.': 'For oil: you feel the weave under the paint.',
        'Para pastel: el color se agarra al grano.': 'For pastel: the colour holds on to the grain.',
        'La pintura actual se borra. Si la querés, guardala antes.': 'The current painting is erased. Save it first if you want it.',
        'Seguir con esta': 'Keep this one',
        'Pintar a partir de': 'Paint from', 'Una foto o una imagen': 'A photo or an image',
        'Verla transparente sobre la tela, para calcar': 'Show it faintly over the canvas, to trace',
        'Listo': 'Done', 'Tu obra': 'Your painting', 'Guardala': 'Save it', 'Tu pintura': 'Your painting',
        'Mantené apretada la imagen y elegí «Guardar en Fotos». En la computadora: botón derecho, «Guardar imagen».':
            'Press and hold the image and choose “Save to Photos”. On a computer: right click, “Save image”.',
        'Seguir pintando': 'Keep painting',
        'Este navegador no puede mover la pintura': 'This browser cannot move the paint',
        'El taller necesita gráficos de punto flotante (WebGL). Probá con Safari o Chrome actualizados, en el teléfono o en la computadora.':
            'The studio needs floating point graphics (WebGL). Try an up to date Safari or Chrome, on a phone or a computer.',
        'Papel de pastel, listo': 'Pastel paper, ready', 'Lino, listo': 'Linen, ready',
        'El modelo queda arriba, a la derecha': 'The reference stays at the top right',
        'Guardada en Descargas': 'Saved to Downloads', 'No se pudo preparar la imagen': 'The image could not be prepared',
        'Otro color': 'Another colour', 'Color propio': 'Your own colour', 'Mezcla': 'Mix',
        'Una foto tuya': 'A photo of yours', 'Elegir una foto tuya': 'Choose a photo of yours',
        'Blanco de titanio': 'Titanium white', 'Amarillo limón': 'Lemon yellow', 'Amarillo cadmio': 'Cadmium yellow',
        'Ocre amarillo': 'Yellow ochre', 'Rojo cadmio': 'Cadmium red', 'Alizarina': 'Alizarin crimson',
        'Siena tostada': 'Burnt sienna', 'Sombra tostada': 'Burnt umber', 'Azul ultramar': 'Ultramarine blue',
        'Azul cerúleo': 'Cerulean blue', 'Verde viridián': 'Viridian', 'Verde oliva': 'Olive green', 'Negro marfil': 'Ivory black'
    };
    var want = (window.TALLER_CONFIG && window.TALLER_CONFIG.lang) || 'auto';
    if (want === 'auto') want = /^es/i.test(navigator.language || '') ? 'es' : 'en';
    document.documentElement.lang = want;

    function t(s) { return want === 'es' ? s : (EN[s] || s); }

    function apply(root) {
        if (want === 'es') return;
        var walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
        while ((n = walk.nextNode())) {
            var s = n.nodeValue.replace(/\s+/g, ' ').trim();
            if (s && EN[s]) n.nodeValue = n.nodeValue.replace(/\S[\s\S]*\S|\S/, EN[s]);
        }
        root.querySelectorAll('[aria-label],[alt]').forEach(function (e) {
            ['aria-label', 'alt'].forEach(function (k) { var v = e.getAttribute(k); if (v && EN[v]) e.setAttribute(k, EN[v]); });
        });
    }
    return { t: t, apply: apply, lang: want, EN: EN };
}());
