# One thing to try · Una prueba

Make one stroke in oil or ink. Save the picture and reopen the file. Which brush did you use? Was anything missing?

*Hacé un trazo. Guardá la imagen y volvé a abrirla. Contá si usaste óleo o tinta y qué faltó.*

[Open an issue · Contámelo](https://github.com/fedehostel7-sudo/taller/issues/new) or write to contacto@federicorodriguezpaez.com. Include date, device, browser, language, the last thing you did and what happened. Use invented examples. Leave out names, photos and private links. Say whether I may quote your words anonymously. A public issue is visible to everyone.

*Decime fecha, aparato, navegador, idioma, último paso y qué pasó. Con un ejemplo inventado alcanza. Omití nombres, fotos y enlaces personales. Aclará si puedo citar la devolución sin tu nombre. Lo que pongas en GitHub queda público.*

Thank you. Small, focused changes are the easiest to review.

- **A language:** copy the `EN` table in `src/i18n.js`, translate the values and list it in `TABLES`. The keys are the Spanish originals. `npm test` tells you if a text is missing.
- **A lesson:** add it to `src/lessons.js` with its texts in every table, or describe it in an issue and we will write it with you.
- **Portuguese:** it needs a native reader; corrections are welcome.
- **A bug:** say which device and browser, and what you did just before.
- **Code:** no dependencies and no build step beyond `npm run build`. Run `npm test` and `npm run test:browser`, then paint with oil, pastel and smudge on a phone and a computer before you open the pull request.

Spanish and English are both welcome in issues and pull requests.

For the windowed desktop check, install Playwright and Google Chrome. Run `node tests/browser.cjs --chrome`. Repeat with `--webkit` and with no flag for Chromium Headless Shell.
