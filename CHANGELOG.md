# Changelog

## 2.0.1

- The film now repeats the painting exactly. Before, it drifted when the canvas had changed size on screen between strokes, as when a lesson is closed.
- The saved video carries the same signature band as the saved picture.
- Fixed: the name of the place overlapped the undo button on large phones, and the film had black bars.

## 2.0.0

- **Lessons.** Five paintings, step by step. An invisible hand shows each stroke on your own canvas and then clears it so you can try. A link such as `?lesson=mar` opens one directly.
- **The film.** Every stroke is recorded, so a painting can paint itself again and be saved as a video.
- **The canvas comes back.** The painting is kept on the device, relief included, and is there when you return.
- **Zoom** with two fingers or the wheel, to paint details.
- **Eyedropper**, from the canvas or from your photo.
- **Language selector**, keyboard shortcuts, and dialogs that work with the keyboard and screen readers.
- The bristles are the same on every visit, so the film repeats the painting.
- Fixed: undoing a new canvas now brings back its linen or paper; sliders no longer overlap on medium screens; long pigment names fit.

## 1.1.0

- Portuguese interface. The language now comes from a list of tables, so another one is a single table.
- Licence text in the standard form.

## 1.0.0

First public release of the studio that runs at federicorodriguezpaez.com/taller.

- English interface alongside the Spanish original.
- `src/config.js`: name, link, language, reference images and signature.
- One-file build without dependencies, and tests.
