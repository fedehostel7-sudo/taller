# Taller

**Oil and pastel in the browser.** [Paint now](https://federicorodriguezpaez.com/taller/) · [Español](README.es.md)

![A sea and a sun painted in Taller, with the pigment palette below](docs/desktop.png)

Taller is a free painting studio. Open the page on a phone or a computer and paint: no account, no install, nothing sent anywhere. The brush has bristles, wet colours mix on the linen, and blue and yellow give green, because the paint works with pigments and not with light.

It was made by a sculptor, Federico Rodríguez Páez, for people who have never held a brush and for those who teach them. It has been online at [federicorodriguezpaez.com/taller](https://federicorodriguezpaez.com/taller/) since October 2026.

## What it does

- **Oil** with a simulated bristle brush: load, flow and size.
- **Dry pastel** that catches on the grain of the paper.
- **Smudging** for both.
- **13 pigments** with their Colour Index codes, the ones printed on the tube, plus any colour of your own.
- **Linen or paper**, undo and redo, pencil pressure.
- **Paint from a photo**, beside the canvas or faintly over it, to trace. The photo stays on your device.
- **Saves a PNG**, to Photos on a phone and to Downloads on a computer.
- **English and Spanish**, chosen from the browser.

## Put it on your own site

Everything fits in one file of about 200 KB with no external requests.

1. Download [`docs/index.html`](docs/index.html).
2. Upload it to your site.

To embed it in a page:

```html
<iframe src="/taller.html" style="width:100%;height:90vh;border:0" title="Painting studio" allow="web-share"></iframe>
```

To make it yours, edit [`src/config.js`](src/config.js) and build again: name, link, language, reference images and an optional line under each saved painting.

```sh
npm run build   # writes docs/index.html
npm test
```

Node 20 or later. There are no dependencies.

## How it is built

| Folder | What it holds |
|---|---|
| `src/engine/`, `src/shaders.js` | The fluid paint and bristle engine |
| `src/taller.js` | Pastel, smudging, linen and paper, pigments, pressure, undo, saving |
| `src/app.js`, `src/i18n.js` | The interface and its languages |
| `tools/build.mjs` | Joins it all into one page |

It needs WebGL with floating point or half-float textures. When a browser has neither, the page says so.

## What is ours and what is not

The oil engine is [Fluid Paint](https://github.com/dli/paint), by David Li, under the MIT licence. This project adapts it to phones, which often lack full float textures, and adds everything else listed above. The exact files are in [THIRD_PARTY.md](THIRD_PARTY.md).

The code is under the [MIT licence](LICENSE). Federico Rodríguez Páez's sculptures, photographs and the Montepilatus name are not part of this repository or its licence.

## Contributing

Another language is the easiest way to start: it is one table in `src/i18n.js`. See [CONTRIBUTING.md](CONTRIBUTING.md).
