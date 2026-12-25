# Third-party code

**Fluid Paint**, Copyright (c) 2017 David Li, MIT licence. https://github.com/dli/paint

| Files | State |
|---|---|
| `src/engine/wrappedgl.js`, `utilities.js`, `rectangle.js` | Original, plus a one-line header |
| `src/engine/brush.js`, `simulator.js` | Modified: texture formats chosen per device |
| `src/shaders/painting.frag`, `splat.vert` | Modified |
| `src/shaders/_noise.glsl`, `pastel.*`, `room.frag`, `smudge.frag` | New in this project |
| The other files in `src/shaders/` | Original |

`src/taller.js` was written for this project and reuses some constants and short passages of Fluid Paint's `paint.js`.
