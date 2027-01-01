<div align="center">

# Taller

**Un taller de óleo y pastel que se abre en el navegador. Gratis, para cualquiera.**

[**Pintar ahora**](https://fedehostel7-sudo.github.io/pleamar/taller.html?lang=es) · [English](README.md) · [Ponerlo en tu web](#ponerlo-en-tu-web) · [Montepilatus](#de-dónde-viene)

![Un atardecer sobre el mar pintado en el Taller](docs/demo.gif)

</div>

Abrís la página en el teléfono o en la computadora y pintás: sin cuenta, sin instalar nada y sin que tus pinturas ni tus fotos salgan de tu aparato. El pincel tiene cerdas, los colores se mezclan húmedos sobre el lino, y azul con amarillo da verde, porque trabaja con pigmentos y no con luz.

Lo hizo un escultor, Federico Rodríguez Páez, para quien nunca agarró un pincel y para quien enseña. Una escuela, una biblioteca o un museo lo pueden poner en su propia web con un solo archivo. Está en línea desde octubre de 2026.

Esta página describe la versión 2.3.2, la que se abre en los enlaces de acá. El de federicorodriguezpaez.com se actualiza aparte y puede ir una versión atrás. El número figura en el Menú desde la 2.3.1.

## Qué hace

Si avanzás sin pintar, podés saltear el paso o elegir si querés sumar las pinceladas del ejemplo. «Mostrame» es una demostración temporal.

- **Cinco clases**, de un cielo a contraluz a un pasto de hierro. Una mano invisible muestra cada pincelada en tu tela y después te la deja a vos.
- **La película de tu cuadro:** cada pincelada queda anotada, así que el cuadro se vuelve a pintar solo y te queda en un video.
- **Óleo** con pincel de cerdas: carga, fluidez y tamaño.
- **Pastel seco** que se agarra al grano del papel.
- **Difuminado** para los dos.
- **13 colores**, 12 con su código del Colour Index, el que viene impreso en el pomo, y cualquier color propio.
- **Lino o papel**, entre seis y veinte pasos para deshacer, presión del lápiz, acercar con dos dedos y gotero.
- **Retomá el cuadro.** Cuando el navegador puede guardar la tela, conserva también la clase, el paso, el color y los ajustes del pincel. Volvé a abrir esta página en el mismo navegador. El cuadro anterior queda en el menú. Si aparece un aviso de guardado, descargá un PNG.
- **Pintar a partir de una foto**, al lado o transparente sobre la tela, para calcar. La foto no sale de tu aparato.
- **Firmá tu obra** con el dedo o escribiendo tu nombre. Cada tela conserva su firma para la imagen y la película. Los cuadros guardados antes de la versión 2.3.2 se abren sin firma. Volvé a firmarlos antes de exportar.
- **Guarda un PNG** de 2400 píxeles de lado largo, unos 20 cm impresos, en Fotos o en Descargas.
- **Castellano, inglés y portugués**, según el navegador o desde el menú.
- **Sin mouse:** con Tab llegás a la tela, las flechas mueven el pincel, con Mayús más despacio, y Espacio lo apoya y lo levanta. Esc lo suelta. Deshacer es Ctrl+Z y guardar, Ctrl+S, o ⌘ en una Mac.

| Aprender | Pintar | Volver a verla |
|---|---|---|
| ![Una clase: el cielo en tres pasadas](docs/lesson.jpg) | ![El óleo de cerca](docs/zoom.jpg) | ![El cuadro se vuelve a pintar solo](docs/film.jpg) |

**Al hierro.** El cuadro se vuelve metal: el rojo se oxida, el amarillo es latón, el azul es metal azulado y el blanco se pule.

![Tres cuadros vueltos hierro](docs/iron.jpg)

## Para quien enseña

Mandás un enlace y la clase empieza ahí, con la tela limpia:

| Clase | Enlace |
|---|---|
| Contraluz | <https://fedehostel7-sudo.github.io/pleamar/taller.html?lesson=contraluz&lang=es> |
| Tres verdes | <https://fedehostel7-sudo.github.io/pleamar/taller.html?lesson=verdes&lang=es> |
| Mar de tarde | <https://fedehostel7-sudo.github.io/pleamar/taller.html?lesson=mar&lang=es> |
| Pera a contraluz | <https://fedehostel7-sudo.github.io/pleamar/taller.html?lesson=pera&lang=es> |
| Pasto de hierro | <https://fedehostel7-sudo.github.io/pleamar/taller.html?lesson=varillas&lang=es> |

Para compartir una clase copiá su enlace de la tabla. Al empezar, el navegador saca la clase de la dirección. También podés usar `lang=en` o `lang=pt`. En una pantalla baja, tocá **Leer paso** para cerrar o volver a abrir la consigna.

## Ponerlo en tu web

El óleo y el pastel necesitan WebGL. Las dos instalaciones permiten seguir dibujando si falta.

**Un solo archivo.** El archivo no pide nada afuera. Bajá [`docs/index.html`](docs/index.html) y subilo a tu sitio, o abrilo desde una carpeta, sin conexión. Sin WebGL, elegí **Pintar con tinta**. Podés cambiar color y ancho, deshacer, rehacer y guardar un PNG de 1200 × 800. Usá el dedo, el mouse o las flechas y Espacio. Este modo arranca en blanco cada vez. Descargá la imagen antes de cerrar.

**Con el Aula, para escuelas.** Si falta WebGL, ofrece seguir con un trazo simple, en el mismo idioma y sin salir de tu sitio. Bajá [Pleamar](https://github.com/fedehostel7-sudo/pleamar/archive/refs/heads/main.zip), descomprimilo y dejá juntos `taller.html` y la carpeta `aula`. Se suben los dos, o se abre `taller.html` sin conexión. Ya trae `simple: 'aula/index.html?modo=trazo'` en su configuración.

Para cambiarle el nombre, el idioma, las imágenes o la firma, editá [`src/config.js`](src/config.js) y corré `npm run build`.

## De dónde viene

![El patio de Montepilatus, de noche](docs/montepilatus/courtyard.jpg)

Es el taller de [Montepilatus, Paseo de Arte](https://federicorodriguezpaez.com/montepilatus/), llevado a la pantalla.

Montepilatus es un paseo de arte que Federico Rodríguez Páez fundó en Punta del Este, Uruguay, uno de los balnearios más caros de Sudamérica. La entrada fue siempre gratuita. Reúne más de 200 obras de 29 artistas de Uruguay, Argentina, Colombia y Venezuela.

Durante años abrió unas doce horas por día, con té y medialunas en la mesa. Iban señoras mayores a jugar al bridge. Todos los talleres que se hicieron ahí fueron gratuitos. Su fundador prestó además sus espacios a la cultura de otros: los encuentros de lectura de Borges de 2021, y la premiación y la muestra del concurso latinoamericano de pintura Trazos Latinos, en enero de 2026.

| | |
|---|---|
| ![Escultura entre plantas y espejos](docs/montepilatus/gallery.jpg) | ![La sala roja](docs/montepilatus/red-room.jpg) |
| ![El Indio, escultura en hierro](docs/montepilatus/indio.jpg) | ![Ágata, tapiz y hierro en la sala de piedra](docs/montepilatus/stone-room.jpg) |

Una casa recibe a quien puede llegar. Una página llega al resto. Por eso el código es abierto.

[Video del recorrido](https://youtu.be/Ab6-Lx-gupc) · [Cultura en Línea, MEC](https://culturaenlinea.uy/espaco/2068/) · [IberCultura Viva](https://mapa.iberculturaviva.org/espaco/481) · [Instagram](https://www.instagram.com/montepilatus)

## Qué es propio y qué no

El motor de óleo es [Fluid Paint](https://github.com/dli/paint), de David Li, con licencia MIT. Lo demás se hizo para este proyecto; el detalle está en [THIRD_PARTY.md](THIRD_PARTY.md). El código lleva [licencia MIT](LICENSE). Las fotos de `docs/montepilatus/`, las obras que muestran y el nombre Montepilatus quedan fuera de esa licencia: todos los derechos reservados.
