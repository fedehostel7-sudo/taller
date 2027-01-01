# Taller

**[Paint now](https://fedehostel7-sudo.github.io/pleamar/taller.html?lang=en)** · [Pintá](https://fedehostel7-sudo.github.io/pleamar/taller.html?lang=es) · [Pinte](https://fedehostel7-sudo.github.io/pleamar/taller.html?lang=pt) · [Castellano](README.es.md) · [Português](#em-português)

Paint in oil with your finger. Turn the stroke to iron, whole or up to the line you choose.

[![One stroke crosses from oil to iron.](docs/taller-social.jpg)](https://fedehostel7-sudo.github.io/pleamar/taller.html?lang=en)

**[Or engrave the iron itself](https://fedehostel7-sudo.github.io/pleamar/taller.html?lang=en&metal=1).** Cut a groove, move the light and save that angle as a 2400 × 1600 PNG.

[<img src="docs/grabado.jpg" width="480" alt="Two sweeping cuts catch the light on a sheet of rusted iron.">](https://fedehostel7-sudo.github.io/pleamar/taller.html?lang=en&metal=1)

[Shared tablet](https://fedehostel7-sudo.github.io/pleamar/taller.html?lang=en&shared=1) · [Download one offline HTML](https://github.com/fedehostel7-sudo/taller/releases/latest/download/taller.html) · [School setup](#put-it-on-your-own-site)

<img src="docs/demo.gif" width="480" alt="Painting a sunset over the sea in Taller.">

On your own device, you can ask Taller to suggest your name. You still sign each canvas yourself. Uncheck the box to forget the suggestion. On a shared device use the link above, save the picture and reload between painters. That link skips saved pictures and names. Close other tabs first.

*Em um tablet compartilhado, abra [uma tela em branco](https://fedehostel7-sudo.github.io/pleamar/taller.html?lang=pt&shared=1). Pinte, toque em **Em ferro → Corte**, salve a imagem e recarregue a página para a próxima pessoa.*

Open the page on a phone or a computer and paint: no account, no install, and your paintings and photos are never uploaded. The brush has bristles, wet colours mix on the linen, and blue and yellow give green, because the paint works with pigments and not with light.

It was made by a sculptor, Federico Rodríguez Páez, for people who have never held a brush and for those who teach them. A school, a library or a museum can put it on its own site with one file. It has been online since October 2026.

This page describes version 2.5.0, the one that opens in the links here. The studio at federicorodriguezpaez.com is updated separately and may be a version behind. The Menu has shown the version since 2.3.1.

### Engraving

Your first mark replaces the example. Use the arrows to move on the focused plate. Space lowers and lifts the tool. Escape cancels a stroke. The tab remembers the plate when storage allows. On [a shared device](https://fedehostel7-sudo.github.io/pleamar/taller.html?lang=en&metal=1&shared=1) download before leaving. The PNG keeps the light you chose. Use **File → Save editable plate** to take the grooves, width and light to a new tab or another computer. Reopen the `.taller.json` file in the same menu. This file stores coordinates, not personal details. Up to 10 MB, 160,000 points and 850 plate lengths.

The plate uses Canvas 2D. `src/metal.js` computes the depth and light response of each groove. Oil painting uses David Li’s MIT-licensed Fluid Paint engine.

## What it does

- **Five lessons**, from mixing a green to a sunset. The demonstration disappears when it ends. If you advance without painting, you can skip the step or explicitly add the sample strokes.
- **The film of your painting:** every stroke is remembered, so the picture paints itself again and you keep the video.
- **Oil** with a simulated bristle brush: load, flow and size.
- **Dry pastel** that catches on the grain of the paper.
- **Smudging** for both.
- **13 colours**, 12 of them with their Colour Index code, the one printed on the tube, plus any colour of your own.
- **Linen or paper**, at least six steps of undo and up to twenty, pencil pressure, two-finger zoom and an eyedropper.
- **Pick up where you left off.** When the browser can save the canvas, it also keeps the active lesson, step, pigment and tool settings. Reopen this page in the same browser. The previous painting is available from the menu. Download a PNG if you see a storage warning.
- **Paint from a photo**, beside the canvas or faintly over it, to trace. The photo stays on your device.
- **Sign your work** with a finger or by typing your name. Each canvas keeps its own signature for the picture and the film. Paintings saved before 2.3.2 open unsigned. Sign them again before exporting.
- **Saves a PNG** 2400 pixels on its long side, about 20 cm in print, to Photos on a phone and to Downloads on a computer.
- **English, Spanish and Portuguese**, chosen from the browser or from the menu.
- **Without a mouse:** Tab to the canvas, move the brush with the arrow keys, more slowly with Shift, and press Space to put it down and to lift it. Esc lets go. Undo is Ctrl+Z and save is Ctrl+S, or ⌘ on a Mac.

| Learn | Paint | Watch it again |
|---|---|---|
| ![A lesson: the sky in three passes](docs/lesson.jpg) | ![Zoomed in on wet oil](docs/zoom.jpg) | ![The painting paints itself again](docs/film.jpg) |

**Into iron.** The painting turns to metal: red rusts, yellow is brass, blue is blue metal, white is polished.

![Three paintings turned to iron](docs/iron.jpg)

## For teachers

Send a link and the class starts there, on a fresh canvas:

| Lesson | Link |
|---|---|
| Against the light | <https://fedehostel7-sudo.github.io/pleamar/taller.html?lesson=contraluz&lang=en> |
| Three greens | <https://fedehostel7-sudo.github.io/pleamar/taller.html?lesson=verdes&lang=en> |
| Afternoon sea | <https://fedehostel7-sudo.github.io/pleamar/taller.html?lesson=mar&lang=en> |
| Pear against the light | <https://fedehostel7-sudo.github.io/pleamar/taller.html?lesson=pera&lang=en> |
| Iron grass | <https://fedehostel7-sudo.github.io/pleamar/taller.html?lesson=varillas&lang=en> |

For a shared device append `&shared=1` to **any** lesson link. [Three greens on a shared tablet](https://fedehostel7-sudo.github.io/pleamar/taller.html?lesson=verdes&lang=en&shared=1). Reopen the original lesson link for each group. Without WebGL each lesson has a short ink study with its own colours and instructions.

To share a lesson, copy a link from the table. The browser removes the lesson from the address when it starts. You can also use `lang=es` or `lang=pt`. On a short screen, tap **Read step** to close or reopen the instruction.

## Put it on your own site

Oil and pastel require WebGL. Both installations offer another way to draw if WebGL is unavailable.

**One file.** The standalone HTML needs no external requests. Without WebGL, choose **Paint with ink** for a flat brush, colour, width, undo, redo and a 1200 × 800 PNG. Use a pointer or the arrow keys and Space. This mode starts with a blank sheet each time. Download before closing.

1. Download [`docs/index.html`](docs/index.html).
2. Upload it to your site, or open it from a folder with no connection.

**With the classroom, for schools.** Without WebGL, the page offers to go on with a simple brush, in the same language. Nothing leaves your site.

1. Download [Pleamar](https://github.com/fedehostel7-sudo/pleamar/archive/refs/heads/main.zip) and unzip it.
2. Keep `taller.html` and the `aula` folder side by side, and upload both, or open `taller.html` with no connection. It already carries `simple: 'aula/index.html?modo=trazo'` in its configuration.

To embed it in a page:

```html
<iframe src="/taller.html" style="width:100%;height:90vh;border:0" title="Painting studio" allow="web-share"></iframe>
```

To make it yours, edit [`src/config.js`](src/config.js) and build again: name, link, language, reference images, your own lessons and an optional line under each saved painting.

```sh
npm run build   # writes docs/index.html
npm test
npm run test:browser   # paints with touch and mouse in a real browser (needs Playwright; add -- --webkit for Safari's engine)
```

Node 20 or later. The studio has no dependencies.

### Your own sculpture on the canvas

`work` puts a drawn piece in front of the linen. The drawing is 1000 units tall and `x = 0` is its axis:

```js
work: {
    title: 'Name of the piece', author: 'Your name', link: 'https://example.org', width: 410,
    bars: [{ width: 13, twin: true, pts: [[0, 0], [128, 290], [161, 540], [102, 994]] }],  // a smooth bar; twin mirrors it
    plates: [[[-15, 225], [15, 225], [15, 994], [-15, 994]]],                              // flat pieces
    mirrors: [[0, 460, 46]]                                                                // x, y, radius
}
```

The mirrors are convex and live: [`src/work.js`](src/work.js) redraws them from the painting on every frame.

`room` takes a photo of your wall, lamp at the top centre, for the last shot of the film. Without it the wall is drawn.

### Inside another page

`host` hands the painting to the page that embeds the studio. Nothing is stored on the device, and the page decides what to keep:

```js
host: {
    aspect: 1.5,                    // proportion of the canvas
    ready(api) {},                  // api.picture(done, side), api.reference(url), api.busy(), api.empty()
    changed(hasPaint) {},           // after each stroke, once the hand rests
    lost() {},                      // the device took the graphics memory away
    unsupported() {}                // no WebGL
}
```

The [Pleamar classroom](https://github.com/fedehostel7-sudo/pleamar) works this way.

## How it is built

| Folder | What it holds |
|---|---|
| `src/engine/`, `src/shaders.js` | The fluid paint and bristle engine |
| `src/taller.js` | Pastel, smudging, linen and paper, pigments, pressure, zoom, undo, recording and replay, saving |
| `src/lessons.js` | The five lessons |
| `src/flat.js` | The standalone ink pad with keyboard and pointer input |
| `src/app.js`, `src/i18n.js` | The interface and its languages |
| `tools/build.mjs` | Joins it all into one page |

The film works because the paint is simulated in fixed steps: replaying the same pointer positions gives back practically the same painting. The canvas is saved as two ordinary images, high byte and low byte, because many phones cannot read floating point textures back.

The oil and pastel engine needs WebGL with floating point or half-float textures. If neither is available, the standalone file offers ink on a 2D canvas. The edition bundled with Pleamar links to the simple brush in the classroom.

## Where it comes from

![The courtyard of Montepilatus at night](docs/montepilatus/courtyard.jpg)

Taller is the workshop of [Montepilatus, Paseo de Arte](https://federicorodriguezpaez.com/montepilatus/), taken to the screen.

Montepilatus is an art walk that Federico Rodríguez Páez founded in Punta del Este, Uruguay, one of the most expensive resorts in South America. Admission has always been free. It gathers more than 200 works by 29 artists from Uruguay, Argentina, Colombia and Venezuela.

For years it was open some twelve hours a day, with tea and croissants on the table. Older neighbours came to play bridge. Every workshop held there was free. Its founder also lent his spaces to other people's culture: the Borges reading meetings of 2021, and the award ceremony and exhibition of the Latin American painting contest Trazos Latinos in January 2026.

| | |
|---|---|
| ![A sculpture among plants and mirrors](docs/montepilatus/gallery.jpg) | ![The red room](docs/montepilatus/red-room.jpg) |
| ![El Indio, iron sculpture](docs/montepilatus/indio.jpg) | ![Agate, tapestry and iron in the stone room](docs/montepilatus/stone-room.jpg) |

A building receives whoever can reach it. A web page reaches the rest. That is why this code is open.

[Video of the walk](https://youtu.be/Ab6-Lx-gupc) · [Ministry of Education and Culture of Uruguay](https://culturaenlinea.uy/espaco/2068/) · [IberCultura Viva](https://mapa.iberculturaviva.org/espaco/481) · [Instagram](https://www.instagram.com/montepilatus)

## What is ours and what is not

The oil engine is [Fluid Paint](https://github.com/dli/paint), by David Li, under the MIT licence. This project adapts it to phones, which often lack full float textures, and adds everything else listed above. The exact files are in [THIRD_PARTY.md](THIRD_PARTY.md).

The code is under the [MIT licence](LICENSE). The photographs in `docs/montepilatus/`, the works they show and the Montepilatus name are not covered by it: all rights reserved.

## Contributing

Another language is the easiest way to start: it is one table in `src/i18n.js`, and the tests tell you what is missing. See [CONTRIBUTING.md](CONTRIBUTING.md).

[Credits for all five photographs](docs/montepilatus/CREDITOS.md)

## Em português

**[Comece pelo ferro](https://fedehostel7-sudo.github.io/pleamar/taller.html?lang=pt&metal=1)**. Faça um traço e mova a luz. A primeira marca substitui o exemplo. Com a placa em foco, use as setas para mover a ponta, Espaço para apoiar e levantar e Esc para cancelar o traço.

- **Salvar PNG** dá uma imagem de 2400 × 1600 com a iluminação escolhida.
- **Arquivo → Salvar placa editável** guarda os sulcos e a luz em `.taller.json`. Escolha **Abrir uma placa** no mesmo menu para continuar em outro aparelho. Um arquivo inválido não substitui a sua peça.
- **Óleo e pastel** abre a pintura. Selecione um material e faça uma pincelada. Toque em **Em ferro** e depois em **Corte**. Deslize a borda para comparar a tinta e o metal.

Para usar o [tablet compartilhado](https://fedehostel7-sudo.github.io/pleamar/taller.html?lang=pt&shared=1), feche outras abas, baixe a obra e recarregue a página entre as pessoas. Para a aula sem internet, leve só `docs/index.html`. O ferro funciona em Canvas 2D. O óleo e o pastel precisam de WebGL. O arquivo também oferece tinta plana.

A simulação a óleo usa Fluid Paint, de David Li. O código usa a licença MIT. As [fotografias](docs/montepilatus/CREDITOS.md) e as obras retratadas ficam fora dessa licença.
