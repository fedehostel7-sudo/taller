<div align="center">

# Taller

**Un taller de óleo y pastel que se abre en el navegador. Gratis, para cualquiera.**

[**Pintar ahora**](https://fedehostel7-sudo.github.io/pleamar/taller.html) · [English](README.md) · [Ponerlo en tu web](#ponerlo-en-tu-web) · [Montepilatus](#de-dónde-viene)

![Un atardecer sobre el mar pintado en el Taller](docs/demo.gif)

</div>

Abrís la página en el teléfono o en la computadora y pintás: sin cuenta, sin instalar nada y sin que tus pinturas ni tus fotos salgan de tu aparato. El pincel tiene cerdas, los colores se mezclan húmedos sobre el lino, y azul con amarillo da verde, porque trabaja con pigmentos y no con luz.

Lo hizo un escultor, Federico Rodríguez Páez, para quien nunca agarró un pincel y para quien enseña. Una escuela, una biblioteca o un museo lo pueden poner en su propia web con un solo archivo. Está en línea desde octubre de 2026.

Esta página describe la versión 2.3.1, la que se abre en los enlaces de acá. El de federicorodriguezpaez.com se actualiza aparte y puede ir una versión atrás; desde la 2.3.1, el número está en el Menú.

## Qué hace

- **Cinco clases**, de un cielo a contraluz a un pasto de hierro. Una mano invisible muestra cada pincelada en tu tela y después te la deja a vos.
- **La película de tu cuadro:** cada pincelada queda anotada, así que el cuadro se vuelve a pintar solo y te queda en un video.
- **Óleo** con pincel de cerdas: carga, fluidez y tamaño.
- **Pastel seco** que se agarra al grano del papel.
- **Difuminado** para los dos.
- **13 colores**, 12 con su código del Colour Index, el que viene impreso en el pomo, y cualquier color propio.
- **Lino o papel**, entre seis y veinte pasos para deshacer, presión del lápiz, acercar con dos dedos y gotero.
- **La tela te espera:** cerrás la página, volvés y el cuadro está donde lo dejaste, con su relieve. El anterior se recupera desde el menú y, si el navegador no puede guardar, la página te avisa.
- **Pintar a partir de una foto**, al lado o transparente sobre la tela, para calcar. La foto no sale de tu aparato.
- **Firmá tu obra** con el dedo o escribiendo tu nombre. La firma queda en el cuadro y en la película.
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

Copiá el enlace de esta tabla y no del navegador: cuando la clase empieza, la dirección ya no lo lleva. Para otro idioma, cambiá el final por `lang=en` o `lang=pt`. Podés escribir tus propias clases en [`src/lessons.js`](src/lessons.js) o [proponer una](https://github.com/fedehostel7-sudo/taller/issues/new?template=lesson.yml) sin programar.

## Ponerlo en tu web

Necesita WebGL, que casi todos los teléfonos y computadoras tienen. Donde falta, el óleo y el pastel no pueden andar y la página lo dice. Por eso hay dos instalaciones.

**Un solo archivo.** Son unos 370 KB y no pide nada afuera. Bajá [`docs/index.html`](docs/index.html) y subilo a tu sitio, o abrilo desde una carpeta, sin conexión. Si falta WebGL, no hay con qué pintar.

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
