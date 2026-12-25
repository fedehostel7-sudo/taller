/* Spanish is the source language. To add another, write its table and list it in TABLES. */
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
    var PT = {
        'Tela para pintar': 'Tela para pintar',
        'Deshacer': 'Desfazer',
        'Rehacer': 'Refazer',
        'Guardar': 'Salvar',
        'Pintar a partir de una foto': 'Pintar a partir de uma foto',
        'Tela nueva': 'Tela nova',
        'Quitar el modelo': 'Tirar o modelo',
        'Modelo': 'Modelo',
        'Herramientas': 'Ferramentas',
        'Material': 'Material',
        'Óleo': 'Óleo',
        'Pastel': 'Pastel',
        'Difuminar': 'Esfumar',
        'Colores': 'Cores',
        'Tamaño': 'Tamanho',
        'Carga': 'Carga',
        'Fluidez': 'Fluidez',
        'Presión': 'Pressão',
        'Fuerza': 'Força',
        'Óleo y pastel en el navegador': 'Óleo e pastel no navegador',
        'Taller de pintura': 'Ateliê de pintura',
        'Óleo con cuerpo y pastel seco.': 'Óleo encorpado e pastel seco.',
        'El pincel tiene cerdas y los colores se mezclan húmedos sobre el lino, como en la paleta. Pintá con el dedo, el lápiz o el mouse; lo que pintes, te lo llevás.': 'O pincel tem cerdas e as cores se misturam úmidas sobre o linho, como na paleta. Pinte com o dedo, a caneta ou o mouse; o que você pintar é seu.',
        'Empezar a pintar': 'Começar a pintar',
        'Motor de óleo: Fluid Paint, de David Li (licencia MIT).': 'Motor de óleo: Fluid Paint, de David Li (licença MIT).',
        '¿Sobre qué pintás?': 'Sobre o que você vai pintar?',
        'Lino': 'Linho',
        'Papel': 'Papel',
        'Para óleo: la trama se siente bajo la pintura.': 'Para óleo: a trama se sente sob a tinta.',
        'Para pastel: el color se agarra al grano.': 'Para pastel: a cor se agarra ao grão.',
        'La pintura actual se borra. Si la querés, guardala antes.': 'A pintura atual será apagada. Se quiser guardá-la, salve antes.',
        'Seguir con esta': 'Continuar com esta',
        'Pintar a partir de': 'Pintar a partir de',
        'Una foto o una imagen': 'Uma foto ou uma imagem',
        'Verla transparente sobre la tela, para calcar': 'Ver transparente sobre a tela, para decalcar',
        'Listo': 'Pronto',
        'Tu obra': 'Sua obra',
        'Guardala': 'Salve',
        'Tu pintura': 'Sua pintura',
        'Mantené apretada la imagen y elegí «Guardar en Fotos». En la computadora: botón derecho, «Guardar imagen».': 'Segure a imagem e escolha “Salvar em Fotos”. No computador: botão direito, “Salvar imagem”.',
        'Seguir pintando': 'Continuar pintando',
        'Este navegador no puede mover la pintura': 'Este navegador não consegue mover a tinta',
        'El taller necesita gráficos de punto flotante (WebGL). Probá con Safari o Chrome actualizados, en el teléfono o en la computadora.': 'O ateliê precisa de gráficos de ponto flutuante (WebGL). Tente com Safari ou Chrome atualizados, no celular ou no computador.',
        'Papel de pastel, listo': 'Papel de pastel, pronto',
        'Lino, listo': 'Linho, pronto',
        'El modelo queda arriba, a la derecha': 'O modelo fica no alto, à direita',
        'Guardada en Descargas': 'Salva em Downloads',
        'No se pudo preparar la imagen': 'Não foi possível preparar a imagem',
        'Otro color': 'Outra cor',
        'Color propio': 'Cor própria',
        'Mezcla': 'Mistura',
        'Una foto tuya': 'Uma foto sua',
        'Elegir una foto tuya': 'Escolher uma foto sua',
        'Blanco de titanio': 'Branco de titânio',
        'Amarillo limón': 'Amarelo limão',
        'Amarillo cadmio': 'Amarelo de cádmio',
        'Ocre amarillo': 'Ocre amarelo',
        'Rojo cadmio': 'Vermelho de cádmio',
        'Alizarina': 'Alizarina',
        'Siena tostada': 'Siena queimada',
        'Sombra tostada': 'Sombra queimada',
        'Azul ultramar': 'Azul ultramar',
        'Azul cerúleo': 'Azul cerúleo',
        'Verde viridián': 'Verde viridian',
        'Verde oliva': 'Verde oliva',
        'Negro marfil': 'Preto marfim'
    };
    var TABLES = { en: EN, pt: PT };
    var want = (window.TALLER_CONFIG && window.TALLER_CONFIG.lang) || 'auto';
    if (want === 'auto') want = (navigator.language || 'en').slice(0, 2).toLowerCase();
    if (want !== 'es' && !TABLES[want]) want = 'en';
    var T = TABLES[want] || {};
    document.documentElement.lang = want;

    function t(s) { return T[s] || s; }

    function apply(root) {
        if (want === 'es') return;
        var walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
        while ((n = walk.nextNode())) {
            var s = n.nodeValue.replace(/\s+/g, ' ').trim();
            if (s && T[s]) n.nodeValue = n.nodeValue.replace(/\S[\s\S]*\S|\S/, T[s]);
        }
        root.querySelectorAll('[aria-label],[alt]').forEach(function (e) {
            ['aria-label', 'alt'].forEach(function (k) { var v = e.getAttribute(k); if (v && T[v]) e.setAttribute(k, T[v]); });
        });
    }
    return { t: t, apply: apply, lang: want, TABLES: TABLES };
}());
