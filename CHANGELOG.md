# Changelog

## 2.5.0

- Save the editable plate as a local .taller.json file. Reopen it on a different device, undo marks and change the lighting.
- Engrave an iron plate with touch, a stylus, a mouse or arrow keys. Change the light, undo, redo and export a 2400 × 1600 PNG. Open `?metal=1` directly, even without WebGL.
- Remember the plate in this tab when possible. `shared=1` leaves existing plates alone and starts fresh. Oil, pastel, ink and all five lesson links remain available.
- The classroom host can now recover the texture and undo history of a canvas. The oil simulator retains David Li’s MIT credit.
- Cut a painting between pigment and iron. Slide the boundary and save the same cut in the PNG.
- An optional name suggestion belongs to this browser. Only signing attaches it to the current canvas. Classroom links with `shared=1` skip name suggestions and saved paintings.
- Focus the signing dialog heading even when there are no marks to erase. Pass shared mode on to the classroom fallback.
- Each lesson link also opens a guided ink study on devices without WebGL.
- Added full desktop Chrome to the browser checks alongside Chromium Headless Shell and WebKit.

## 2.3.2

- On a device without WebGL the standalone file offers a 2D ink pad. Lessons ask before adding example paint. The tool panel stays clear of the canvas on short landscape screens.
- The canvas is presented again after loading and autosave so it stays visible before the first touch on WebKit.
- Signatures follow their own painting, including on undo and redo. Older canvases need to be signed again.
- Restoring the previous painting cancels pending reads so they cannot overwrite the restored canvas.
- A lesson demonstration can be stopped until the example disappears. It can no longer replace the next painting.
- A single tap of oil leaves paint even between frames. This includes the keyboard.
- The saved canvas carries the lesson, step, pigment and tool settings. A lesson can resume after a reload.
- Small screens open the first instruction and let you fold it. A localized loading screen hides inactive tools.
- Direct links from each README open in its language.

## 2.3.1

- **Into iron without stains.** The thin rim of an oil stroke was taken for white pastel and turned into black and white patches. White pastel is now looked for only where a white pastel went, so a white touch does not bring the patches back.
- **Paint without a mouse.** Tab to the canvas, arrow keys to move the brush, Space to put it down and lift it, Esc to let go. A brush at rest does not keep pouring paint.
- Without WebGL, the link to the classroom keeps your language.
- Whole links to the five lessons in both README files, and the two ways to install the studio.
- The version is in the Menu, and the project page leads to the studio it describes.

## 2.3.0

One version again: the fixes that had only reached the Pleamar room are now here.

- **The brush keeps up.** Only the wet part of the canvas is simulated and lit in each frame, so each frame takes less work.
- **The brush follows your finger.** A quick stroke used to leave a stain at its start and nothing else. Now it is painted to its end, and curves stay curves on a slow phone.
- **Oil on more phones.** Where the graphics chip draws only half floats, the bristles stayed behind and oil did not paint. Now they follow.
- **Your work stays.** It is saved while you paint and when you switch to another app in the middle of a stroke. A slow phone no longer writes an empty canvas over yesterday's painting. The painting before a new canvas is one tap away in the menu.
- **It tells you when it cannot save.** If the browser refuses to keep the painting, a notice says so and asks you to download it.
- **More undo.** Up to twenty steps, as memory allows. Zooming no longer empties redo.
- **Two fingers never paint.** The second one can arrive late.
- **Every colour in sight** on a phone, upright or sideways, and on a tablet, and your last own colour stays on the palette.
- **Larger pictures.** 2400 pixels on the long side, with light and weave drawn at that size.
- One line on how it works, on the first visit, gone with the first stroke.
- Changing the language keeps the painting. A lesson link asks before it replaces saved work.
- `simple` in the configuration offers a link to devices without WebGL, and `host` lets another page embed the studio and keep the painting itself.
- Tests that paint in Chrome and in Safari's engine, with touch and mouse.

## 2.2.1

- `intro: false` opens straight on the blank canvas.

## 2.2.0

- **Sign your work.** Draw a signature with your finger or type your name, pick the ink and the corner. It stays in the saved picture, on the last shot of the film and on the band below. Save offers it the first time; saving unsigned is one tap.
- **Built for the thumb.** Sign, into iron, save, film and menu are a labelled bar at the bottom of the screen; undo and redo stay on top. Dialogs open from the bottom edge on phones.

## 2.1.0

- **A sculpture on the canvas.** Set `work` in the configuration and the first screen is your piece, standing on blank linen, with no instructions. The paint goes behind it and its mirrors reflect what you paint. It is also in the saved picture and in the film.
- **Into iron.** The painting turns to metal: grooves become weld, thin edges rust, the thickest paint polishes to a mirror, bare canvas is black plate. Each colour picks its metal: red rusts, yellow is brass, blue is blue metal, white is polished. No two paintings rust alike. Tilt the phone and the light moves.
- Five new lessons, on contrast, mixed greens, reflections, edges and gesture. Old lesson links open the studio.
- The film ends with the painting hanging in the gallery, on a photo of your own wall if you set `room`, with the painter's name on the plaque.
- Smudge drags wet oil in strands and keeps its grooves.
- The brush lands clean. Stray bristles no longer leave smoke around the start of a stroke.
- The painting survives when the phone takes the graphics memory away from the page.
- A lesson never ends on an empty canvas: the invisible hand paints the steps you skip.
- The paint moves at the same speed on 30, 60 and 120 Hz screens.
- A pencil always wins over the palm resting on the screen.
- A layout for phones held sideways.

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
