# Third-party code

**Fluid Paint**, Copyright (c) 2017 David Li, MIT licence. https://github.com/dli/paint

| Files | State |
|---|---|
| `src/engine/wrappedgl.js`, `utilities.js`, `rectangle.js` | Original, plus a one-line header |
| `src/engine/brush.js`, `simulator.js` | Modified: texture formats chosen per device, fixed bristles in `brush.js`, whose positions are kept relative to the brush, and in `simulator.js` only the wet part of the canvas is simulated |
| Shaders `painting.frag`, `splat.vert`, `brush.vert`, `project.frag`, `updatevelocity.frag` | Modified |
| Shaders `_noise.glsl`, `pastel.*`, `room.frag`, `smudge.frag`, `pack.frag`, `unpack.frag` | New in this project |
| The other shaders in `src/shaders.js` | Original |

`src/taller.js` was written for this project and reuses some constants and short passages of Fluid Paint's `paint.js`.

The direct engraving surface in `src/metal.js` and `src/metal.css` is original to this project. It uses Canvas 2D and does not call the Fluid Paint simulator. The oil mode and the combined offline HTML retain the above notices.
